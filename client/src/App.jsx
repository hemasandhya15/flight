import React, { useEffect, useState } from "react";

const money = n => "₹" + Number(n).toLocaleString("en-IN");

async function api(url, opt = {}) {
  const token = localStorage.getItem("skyfinder_token");

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: "Bearer " + token } : {}),
    ...(opt.headers || {})
  };

  const r = await fetch(url, { ...opt, headers });
  const d = await r.json();

  if (!r.ok) throw Error(d.message || "Request failed");
  return d;
}

export default function App() {
  const [cities, C] = useState([]);
  const [src, S] = useState("Hyderabad");
  const [dst, D] = useState("Bengaluru");
  const [date, T] = useState("2027-01-15");
  const [flights, F] = useState([]);
  const [searched, Q] = useState(false);
  const [max, M] = useState(10000);
  const [air, A] = useState("");
  const [stop, H] = useState("");
  const [sort, O] = useState("price");
  const [chosen, B] = useState(null);
  const [seats, N] = useState(1);
  const [name, U] = useState("");
  const [phone, P] = useState("");
  const [bookings, G] = useState([]);
  const [confirm, V] = useState(null);
  const [msg, Z] = useState("");

  const [user, SetUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("skyfinder_user") || "null");
    } catch {
      return null;
    }
  });

  const [authMode, AuthMode] = useState("login");
  const [authOpen, AuthOpen] = useState(false);
  const [authName, AN] = useState("");
  const [authEmail, AE] = useState("");
  const [authPassword, AP] = useState("");
  const [pendingFlight, Pending] = useState(null);

  useEffect(() => {
    api("/api/locations")
      .then(C)
      .catch(e => Z(e.message));
  }, []);

  useEffect(() => {
    if (user) loadBookings();
  }, [user]);

  async function loadBookings() {
    try {
      G(await api("/api/bookings"));
    } catch (e) {
      Z(e.message);
    }
  }

  async function search(e) {
    e?.preventDefault();

    try {
      const p = new URLSearchParams({
        source: src,
        destination: dst,
        travel_date: date,
        max_price: max,
        sort
      });

      if (air) p.set("airline", air);
      if (stop !== "") p.set("stops", stop);

      F(await api("/api/flights?" + p));
      Q(true);
      B(null);
    } catch (e) {
      Z(e.message);
    }
  }

  async function authenticate(e) {
    e.preventDefault();

    try {
      const data = await api(
        "/api/auth/" +
          (authMode === "register" ? "register" : "login"),
        {
          method: "POST",
          body: JSON.stringify({
            name: authName,
            email: authEmail,
            password: authPassword
          })
        }
      );

      localStorage.setItem("skyfinder_token", data.token);
      localStorage.setItem("skyfinder_user", JSON.stringify(data.user));

      SetUser(data.user);
      AuthOpen(false);

      AP("");
      AE("");
      AN("");
      Z(data.message);

      if (pendingFlight) {
        B(pendingFlight);
        Pending(null);
      }
    } catch (e) {
      Z(e.message);
    }
  }

  function logout() {
    localStorage.removeItem("skyfinder_token");
    localStorage.removeItem("skyfinder_user");

    SetUser(null);
    G([]);
    B(null);
    Z("You have been logged out");
  }

  async function book(e) {
    e.preventDefault();

    try {
      const passengerName =
        (name.trim() || user?.name?.trim() || "");

      const passengerPhone = phone.replace(/\D/g, "");

      if (passengerName.length < 2) {
        Z("Please enter a valid passenger name (at least 2 characters)");
        return;
      }

      if (
        passengerPhone.length < 10 ||
        passengerPhone.length > 15
      ) {
        Z("Please enter a valid phone number with 10 to 15 digits");
        return;
      }

      const result = await api("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          flight_id: chosen.id,
          passenger_name: passengerName,
          passenger_phone: passengerPhone,
          seats: Number(seats)
        })
      });

      V(result);
      B(null);
      await loadBookings();
    } catch (e) {
      Z(e.message);
    }
  }

  function selectFlight(f) {
    if (!user) {
      Pending(f);
      AuthMode("login");
      AuthOpen(true);
      return;
    }

    B(f);
  }

  return (
    <>
      <header>
        <a className="logo" href="#">✈ SkyFinder</a>

        <nav>
          <a href="#search">Search flights</a>

          {user && <a href="#mybookings">My bookings</a>}

          {user ? (
            <>
              <span className="welcome">
                Hi, {user.name.split(" ")[0]}
              </span>

              <button className="navbtn" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <button
              className="navbtn"
              onClick={() => {
                AuthMode("login");
                AuthOpen(true);
              }}
            >
              Login / Register
            </button>
          )}

          <b>DEMO MODE</b>
        </nav>
      </header>

      <main>
        <section className="hero">
          <small>YOUR JOURNEY STARTS HERE</small>
          <h1>
            Explore more.<br />
            <em>Worry less.</em>
          </h1>
          <p>
            Compare flights, find a fare that fits, and get ready for take-off.
          </p>
          <span className="plane">✈</span>
        </section>

        <section className="panel" id="search">
          <small>PLAN YOUR TRIP</small>
          <h2>Where would you like to go?</h2>

          <form className="search" onSubmit={search}>
            <label>
              FROM
              <select value={src} onChange={e => S(e.target.value)}>
                {cities.map(c => <option key={c}>{c}</option>)}
              </select>
            </label>

            <button
              type="button"
              className="swap"
              onClick={() => {
                S(dst);
                D(src);
              }}
            >
              ⇄
            </button>

            <label>
              TO
              <select value={dst} onChange={e => D(e.target.value)}>
                {cities.map(c => <option key={c}>{c}</option>)}
              </select>
            </label>

            <label>
              TRAVEL DATE
              <input
                type="date"
                value={date}
                onChange={e => T(e.target.value)}
              />
            </label>

            <button className="primary">Search flights →</button>
          </form>

          <p className="muted">
            Fictional sample flights for demonstration; no live airline inventory.
          </p>
        </section>

        {searched && (
          <section className="results">
            <div className="heading">
              <div>
                <small>AVAILABLE OPTIONS</small>
                <h2>{src} to {dst}</h2>
                <p className="muted">
                  {flights.length} flight option(s) · {date}
                </p>
              </div>

              <label>
                Sort
                <select
                  value={sort}
                  onChange={e => {
                    O(e.target.value);
                    setTimeout(search, 0);
                  }}
                >
                  <option value="price">Lowest price</option>
                  <option value="departure">Departure</option>
                  <option value="duration">Duration</option>
                </select>
              </label>
            </div>

            <div className="filters">
              <label>
                Max price: {money(max)}
                <input
                  type="range"
                  min="2000"
                  max="10000"
                  step="100"
                  value={max}
                  onChange={e => M(+e.target.value)}
                  onMouseUp={search}
                />
              </label>

              <label>
                Airline
                <select
                  value={air}
                  onChange={e => {
                    A(e.target.value);
                    setTimeout(search, 0);
                  }}
                >
                  <option value="">All airlines</option>
                  {[...new Set(flights.map(f => f.airline))].map(a => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>

              <label>
                Stops
                <select
                  value={stop}
                  onChange={e => {
                    H(e.target.value);
                    setTimeout(search, 0);
                  }}
                >
                  <option value="">Any</option>
                  <option value="0">Non-stop</option>
                  <option value="1">1 stop</option>
                </select>
              </label>

              <button
                className="link"
                onClick={() => {
                  M(10000);
                  A("");
                  H("");
                  O("price");
                  setTimeout(search, 0);
                }}
              >
                Clear filters
              </button>
            </div>

            <div className="flightlist">
              {flights.length ? (
                flights.map(f => (
                  <article className="flight" key={f.id}>
                    <div>
                      <b>{f.airline}</b>
                      <small>{f.flight_number}</small>
                    </div>

                    <div>
                      <strong>{f.departure_time}</strong>
                      <small>{f.source}</small>
                    </div>

                    <div>
                      <small>
                        {f.duration} · {f.stops ? "1 stop" : "Non-stop"}
                      </small>
                      <strong>{f.arrival_time}</strong>
                      <small>{f.destination}</small>
                    </div>

                    <div className="fare">
                      {money(f.price)}
                      <small>per passenger</small>
                    </div>

                    <button
                      className="primary"
                      onClick={() => selectFlight(f)}
                    >
                      Select
                    </button>
                  </article>
                ))
              ) : (
                <p className="empty">
                  No matching flights. Try clearing filters.
                </p>
              )}
            </div>
          </section>
        )}

        {chosen && (
          <section className="panel booking">
            <button className="link" onClick={() => B(null)}>
              ← Back to results
            </button>

            <small>PASSENGER DETAILS</small>
            <h2>Complete your booking</h2>

            <p className="selected">
              <b>{chosen.airline} · {chosen.flight_number}</b>
              <br />
              {chosen.source} {chosen.departure_time} → {chosen.destination} {chosen.arrival_time}
              <br />
              {chosen.travel_date} · {money(chosen.price)} per passenger
            </p>

            <form className="passenger" onSubmit={book}>
              <label>
                Passenger name
                <input
                  value={name || user?.name || ""}
                  onChange={e => U(e.target.value)}
                  required
                  minLength="2"
                  placeholder="Rahul Sharma"
                />
              </label>

              <label>
                Account email
                <input value={user.email} readOnly />
              </label>

              <label>
                Phone
                <input
                  value={phone}
                  onChange={e => P(e.target.value)}
                  required
                  minLength="10"
                  maxLength="15"
                  placeholder="9876543210"
                />
              </label>

              <label>
                Seats
                <select
                  value={seats}
                  onChange={e => N(e.target.value)}
                >
                  {[1, 2, 3, 4, 5, 6].map(n => (
                    <option value={n} key={n}>{n}</option>
                  ))}
                </select>
              </label>

              <div className="total">
                Total demo fare
                <b>{money(chosen.price * seats)}</b>
              </div>

              <button className="primary wide">
                Confirm demo booking
              </button>
            </form>
          </section>
        )}

        {user && (
          <section className="results" id="mybookings">
            <small>YOUR TRIPS</small>
            <h2>My bookings</h2>
            <p className="muted">
              Bookings made with your SkyFinder account.
            </p>

            {bookings.length ? (
              bookings.map(b => (
                <article className="bookingrow" key={b.id}>
                  <div>
                    <b>{b.source} → {b.destination}</b>
                    <small>
                      {b.airline} · {b.travel_date} · {b.passenger_name}
                    </small>
                  </div>

                  <div>
                    <b className="ref">{b.booking_reference}</b>
                    <small>{money(b.total_amount)} · Confirmed</small>
                  </div>
                </article>
              ))
            ) : (
              <p className="empty">
                You don't have any bookings yet.
              </p>
            )}
          </section>
        )}
      </main>

      <footer>
        ✈ SkyFinder
        <span>Educational demo · Not a real ticketing service</span>
      </footer>

      {authOpen && (
        <div className="overlay">
          <div className="dialog authdialog">
            <button
              className="close"
              onClick={() => AuthOpen(false)}
            >
              ×
            </button>

            <div className="authlogo">✈</div>
            <small>WELCOME TO SKYFINDER</small>

            <h2>
              {authMode === "login"
                ? "Login to your account"
                : "Create your account"}
            </h2>

            <p className="muted">
              {authMode === "login"
                ? "Access your trips and manage bookings."
                : "Register to book flights and track your trips."}
            </p>

            <form className="authform" onSubmit={authenticate}>
              {authMode === "register" && (
                <label>
                  Full name
                  <input
                    value={authName}
                    onChange={e => AN(e.target.value)}
                    required
                    minLength="2"
                    placeholder="Your full name"
                  />
                </label>
              )}

              <label>
                Email address
                <input
                  type="email"
                  value={authEmail}
                  onChange={e => AE(e.target.value)}
                  required
                  placeholder="you@example.com"
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={authPassword}
                  onChange={e => AP(e.target.value)}
                  required
                  minLength="6"
                  placeholder="At least 6 characters"
                />
              </label>

              <button className="primary wide">
                {authMode === "login" ? "Login" : "Create account"}
              </button>
            </form>

            <p className="switchauth">
              {authMode === "login"
                ? "New to SkyFinder?"
                : "Already registered?"}

              {" "}

              <button
                className="link"
                onClick={() =>
                  AuthMode(authMode === "login" ? "register" : "login")
                }
              >
                {authMode === "login"
                  ? "Create an account"
                  : "Login"}
              </button>
            </p>
          </div>
        </div>
      )}

      {confirm && (
        <div className="overlay">
          <div className="dialog">
            <div className="check">✓</div>
            <small>BOOKING CONFIRMED</small>
            <h2>Your trip is taking shape!</h2>
            <p>Your demo booking reference</p>
            <h2 className="ref">{confirm.booking_reference}</h2>
            <h3>{money(confirm.total_amount)}</h3>
            <button
              className="primary wide"
              onClick={() => V(null)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {msg && (
        <button className="toast" onClick={() => Z("")}>
          {msg} ×
        </button>
      )}
    </>
  );
}
