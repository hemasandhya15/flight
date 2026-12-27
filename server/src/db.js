const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database(
  path.join(__dirname, "..", "skyfinder.db")
);

const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (error) {
      if (error) reject(error);
      else resolve({
        id: this.lastID,
        changes: this.changes
      });
    });
  });

const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) reject(error);
      else resolve(rows);
    });
  });

const get = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) reject(error);
      else resolve(row);
    });
  });

async function init() {
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS flights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      airline TEXT,
      flight_number TEXT,
      source TEXT,
      destination TEXT,
      departure_time TEXT,
      arrival_time TEXT,
      duration TEXT,
      stops INTEGER,
      price REAL,
      travel_date TEXT,
      seats_available INTEGER
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_reference TEXT UNIQUE,
      flight_id INTEGER,
      user_id INTEGER,
      passenger_name TEXT,
      passenger_email TEXT,
      passenger_phone TEXT,
      seats INTEGER,
      total_amount REAL,
      booked_at TEXT,
      FOREIGN KEY(flight_id) REFERENCES flights(id),
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Upgrade an earlier demo database without deleting bookings.
  const cols = await all("PRAGMA table_info(bookings)");

  if (!cols.some(c => c.name === "user_id")) {
    await run("ALTER TABLE bookings ADD COLUMN user_id INTEGER");
  }

  const count = await get("SELECT COUNT(*) n FROM flights");

  if (count.n === 0) {
    const data = [
      ["IndiGo", "6E-204", "Hyderabad", "Bengaluru", "06:10", "07:25", "1h 15m", 0, 4299, "2027-01-15", 18],
      ["Air India", "AI-516", "Hyderabad", "Bengaluru", "08:40", "10:00", "1h 20m", 0, 5199, "2027-01-15", 12],
      ["Akasa Air", "QP-1402", "Hyderabad", "Bengaluru", "11:20", "12:40", "1h 20m", 0, 3899, "2027-01-15", 9],
      ["IndiGo", "6E-738", "Hyderabad", "Bengaluru", "16:15", "17:35", "1h 20m", 0, 4799, "2027-01-15", 15],
      ["Air India Express", "IX-2874", "Hyderabad", "Bengaluru", "19:30", "21:05", "1h 35m", 1, 3599, "2027-01-15", 7],
      ["IndiGo", "6E-602", "Bengaluru", "Hyderabad", "07:00", "08:15", "1h 15m", 0, 4199, "2027-01-15", 20],
      ["Air India", "AI-541", "Delhi", "Mumbai", "09:10", "11:20", "2h 10m", 0, 6499, "2027-01-15", 14],
      ["Akasa Air", "QP-1120", "Mumbai", "Goa", "13:45", "15:00", "1h 15m", 0, 3299, "2027-01-15", 11],
      ["IndiGo", "6E-311", "Chennai", "Hyderabad", "17:25", "18:40", "1h 15m", 0, 3999, "2027-01-15", 16]
    ];

    for (const flight of data) {
      await run(
        `INSERT INTO flights
        (airline, flight_number, source, destination,
        departure_time, arrival_time, duration, stops,
        price, travel_date, seats_available)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        flight
      );
    }
  }
}

module.exports = {
  db,
  run,
  all,
  get,
  init
};
