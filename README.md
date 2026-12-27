# flight
# SkyFinder – React + Node.js + Express + SQLite

## Requirements
Install Node.js LTS from https://nodejs.org/.

## Run on Windows / VS Code

1. Extract the project and open the SkyFinder folder.
2. Open Terminal.
3. Install packages:

   npm install
   npm install --prefix server
   npm install --prefix client

4. Start both servers:

   npm run dev

5. Open http://localhost:5173

Frontend: React + Vite (5173)
Backend: Express (5000)
Health: http://localhost:5000/api/health

## Demo walkthrough

1. Click Login / Register.
2. Create an account using name, email and password.
3. Search Hyderabad to Bengaluru for 2027-01-15.
4. Select a flight.
5. Enter passenger phone and confirm booking.
6. Open My Bookings.
7. Logout and log in again.

## API endpoints

- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me
- GET /api/locations
- GET /api/flights
- POST /api/bookings
- GET /api/bookings

## Database

SQLite database is automatically created at:
server/skyfinder.db

Tables:
- users
- flights
- bookings

Passwords are stored as bcrypt hashes.
JWT protects booking and booking-history APIs.

## Security note

Set a strong JWT_SECRET environment variable before deployment.

This is an educational demo. Flight information is sample data.
There is no live airline integration, payment processing or ticket issuance.
