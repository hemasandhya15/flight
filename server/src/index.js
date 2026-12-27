const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");

const { init, all, get, run } = require("./db");
const { jwt, JWT_SECRET, requireAuth } = require("./auth");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    database: "SQLite"
  });
});

// REGISTER
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (
      !name ||
      name.trim().length < 2 ||
      !email ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      !password ||
      password.length < 6
    ) {
      return res.status(400).json({
        message:
          "Enter a name, valid email and password (at least 6 characters)"
      });
    }

    const normalized = email.trim().toLowerCase();

    const existing = await get(
      "SELECT id FROM users WHERE email = ?",
      [normalized]
    );

    if (existing) {
      return res.status(409).json({
        message: "An account with this email already exists"
      });
    }

    const hash = await bcrypt.hash(password, 10);

    const result = await run(
      `INSERT INTO users
      (name, email, password_hash, created_at)
      VALUES (?, ?, ?, ?)`,
      [
        name.trim(),
        normalized,
        hash,
        new Date().toISOString()
      ]
    );

    const user = {
      id: result.id,
      name: name.trim(),
      email: normalized
    };

    const token = jwt.sign(user, JWT_SECRET, {
      expiresIn: "7d"
    });

    res.status(201).json({
      message: "Account created successfully",
      token,
      user
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// LOGIN
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        message: "Enter your email and password"
      });
    }

    const row = await get(
      "SELECT * FROM users WHERE email = ?",
      [email.trim().toLowerCase()]
    );

    if (
      !row ||
      !(await bcrypt.compare(password, row.password_hash))
    ) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const user = {
      id: row.id,
      name: row.name,
      email: row.email
    };

    const token = jwt.sign(user, JWT_SECRET, {
      expiresIn: "7d"
    });

    res.json({
      message: "Login successful",
      token,
      user
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// CURRENT USER
app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({
    user: req.user
  });
});

// LOCATIONS
app.get("/api/locations", async (req, res) => {
  try {
    const rows = await all(`
      SELECT source city FROM flights
      UNION
      SELECT destination city FROM flights
      ORDER BY city
    `);

    res.json(rows.map(row => row.city));
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// SEARCH FLIGHTS
app.get("/api/flights", async (req, res) => {
  try {
    const {
      source,
      destination,
      travel_date,
      max_price,
      airline,
      stops,
      sort = "price"
    } = req.query;

    if (!source || !destination || !travel_date) {
      return res.status(400).json({
        message: "source, destination and travel_date are required"
      });
    }

    if (source.toLowerCase() === destination.toLowerCase()) {
      return res.status(400).json({
        message: "Choose different cities"
      });
    }

    let sql = `
      SELECT * FROM flights
      WHERE lower(source) = lower(?)
      AND lower(destination) = lower(?)
      AND travel_date = ?
    `;

    const params = [source, destination, travel_date];

    if (max_price) {
      sql += " AND price <= ?";
      params.push(Number(max_price));
    }

    if (airline) {
      sql += " AND airline = ?";
      params.push(airline);
    }

    if (stops !== undefined && stops !== "") {
      sql += " AND stops = ?";
      params.push(Number(stops));
    }

    const allowedSorts = {
      departure: "departure_time",
      duration: "duration",
      price: "price"
    };

    sql += " ORDER BY " +
      (allowedSorts[sort] || "price") + " ASC";

    res.json(await all(sql, params));
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// CREATE BOOKING
app.post("/api/bookings", requireAuth, async (req, res) => {
  try {
    const {
      flight_id,
      passenger_name,
      passenger_phone,
      seats
    } = req.body;

    const n = Number(seats);

    if (
      !flight_id ||
      !passenger_name ||
      passenger_name.trim().length < 2 ||
      !passenger_phone ||
      !/^[0-9]{10,15}$/.test(String(passenger_phone)) ||
      !Number.isInteger(n) ||
      n < 1 ||
      n > 6
    ) {
      return res.status(400).json({
        message:
          "Enter a valid passenger name, a 10–15 digit phone number and 1–6 seats"
      });
    }

    const flight = await get(
      "SELECT * FROM flights WHERE id = ?",
      [flight_id]
    );

    if (!flight) {
      return res.status(404).json({
        message: "Flight not found"
      });
    }

    if (flight.seats_available < n) {
      return res.status(409).json({
        message: "Not enough seats"
      });
    }

    const reference =
      "SKY" +
      Date.now().toString().slice(-10) +
      String(flight.id).padStart(2, "0");

    const total = flight.price * n;

    await run(
      "UPDATE flights SET seats_available = seats_available - ? WHERE id = ?",
      [n, flight.id]
    );

    await run(
      `INSERT INTO bookings
      (booking_reference, flight_id, user_id, passenger_name,
      passenger_email, passenger_phone, seats, total_amount, booked_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        reference,
        flight.id,
        req.user.id,
        passenger_name.trim(),
        req.user.email,
        passenger_phone,
        n,
        total,
        new Date().toISOString()
      ]
    );

    res.status(201).json({
      booking_reference: reference,
      total_amount: total,
      message: "Demo booking confirmed"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// USER BOOKINGS
app.get("/api/bookings", requireAuth, async (req, res) => {
  try {
    const rows = await all(
      `SELECT b.*, f.airline, f.flight_number, f.source,
      f.destination, f.travel_date, f.departure_time, f.arrival_time
      FROM bookings b
      JOIN flights f ON b.flight_id = f.id
      WHERE b.user_id = ?
      ORDER BY b.id DESC`,
      [req.user.id]
    );

    res.json(rows);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// SERVE REACT BUILD
const path = require("path");

const dist = path.join(__dirname, "../../client/dist");

app.use(express.static(dist));

app.get("*", (req, res) => {
  res.sendFile(path.join(dist, "index.html"));
});

// START SERVER
init()
  .then(() => {
    app.listen(process.env.PORT || 5000, () => {
      console.log(
        "SkyFinder server running on port " +
        (process.env.PORT || 5000)
      );
    });
  })
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
