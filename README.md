# 🚌 Bus Booking System – Backend API

A RESTful backend for a bus booking system built with **Node.js**, **Express**, **MySQL**, and **Sequelize ORM**.

---

## Tech Stack

| Layer        | Technology              |
|--------------|-------------------------|
| Runtime      | Node.js                 |
| Framework    | Express.js              |
| Database     | MySQL 8+                |
| ORM          | Sequelize 6             |
| Auth         | JWT (jsonwebtoken)      |
| Passwords    | bcryptjs                |
| Validation   | express-validator       |

---

## Project Structure

```
bus-booking-backend/
├── server.js               # Entry point
├── .env.example            # Environment variable template
├── config/
│   └── database.js         # Sequelize / MySQL connection
├── models/
│   ├── index.js            # Associations
│   ├── User.js
│   ├── Bus.js
│   ├── Route.js
│   ├── Trip.js
│   └── Booking.js
├── middleware/
│   └── auth.js             # JWT protect + adminOnly
├── controllers/
│   ├── authController.js
│   ├── busController.js
│   ├── routeController.js
│   ├── tripController.js
│   └── bookingController.js
└── routes/
    ├── auth.js
    ├── buses.js
    ├── routes.js
    ├── trips.js
    └── bookings.js
```

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your MySQL credentials and JWT secret

# 3. Create the MySQL database
mysql -u root -p -e "CREATE DATABASE bus_booking_db;"

# 4. Start (tables are auto-created on first run)
npm run dev      # development (nodemon)
npm start        # production
```

---

## API Reference

### Authentication

| Method | Endpoint             | Auth     | Description          |
|--------|----------------------|----------|----------------------|
| POST   | `/api/auth/register` | Public   | Register new user    |
| POST   | `/api/auth/login`    | Public   | Login & get JWT      |
| GET    | `/api/auth/profile`  | User/Admin | Get own profile   |

**Register body:**
```json
{ "name": "John Doe", "email": "john@example.com", "password": "secret123" }
```

**Login response:**
```json
{ "token": "<jwt>", "user": { "id": 1, "role": "user" } }
```

Send the token in every subsequent request:
```
Authorization: Bearer <token>
```

---

### Buses

| Method | Endpoint          | Auth  | Description           |
|--------|-------------------|-------|-----------------------|
| GET    | `/api/buses`      | Public | List all buses       |
| GET    | `/api/buses/:id`  | Public | Get bus by ID        |
| POST   | `/api/buses`      | Admin  | Add a new bus        |
| PUT    | `/api/buses/:id`  | Admin  | Update bus           |
| DELETE | `/api/buses/:id`  | Admin  | Deactivate bus       |

**Create bus body:**
```json
{
  "busNumber": "BUS-001",
  "name": "Express Deluxe",
  "busType": "deluxe",
  "totalSeats": 40,
  "amenities": ["AC", "WiFi", "USB Charging"]
}
```

---

### Routes

| Method | Endpoint           | Auth  | Description             |
|--------|--------------------|-------|-------------------------|
| GET    | `/api/routes`      | Public | List routes (filter: ?source=&destination=) |
| GET    | `/api/routes/:id`  | Public | Get route by ID         |
| POST   | `/api/routes`      | Admin  | Create a route          |
| PUT    | `/api/routes/:id`  | Admin  | Update route            |
| DELETE | `/api/routes/:id`  | Admin  | Deactivate route        |

**Create route body:**
```json
{
  "source": "Lagos",
  "destination": "Abuja",
  "distanceKm": 760,
  "estimatedDurationMin": 480,
  "baseFare": 8500.00
}
```

---

### Trips

| Method | Endpoint              | Auth  | Description               |
|--------|-----------------------|-------|---------------------------|
| GET    | `/api/trips/search`   | Public | Search trips by date/route |
| GET    | `/api/trips`          | Admin  | List all trips            |
| GET    | `/api/trips/:id`      | Public | Get trip + booked seats   |
| POST   | `/api/trips`          | Admin  | Schedule a new trip       |
| PUT    | `/api/trips/:id`      | Admin  | Update trip               |
| DELETE | `/api/trips/:id`      | Admin  | Cancel trip               |

**Search trips:**
```
GET /api/trips/search?source=Lagos&destination=Abuja&date=2024-06-10
```

**Schedule trip body:**
```json
{
  "busId": 1,
  "routeId": 1,
  "departureTime": "2024-06-10T07:00:00.000Z",
  "arrivalTime": "2024-06-10T15:00:00.000Z",
  "fare": 9000.00
}
```

---

### Bookings

| Method | Endpoint                    | Auth      | Description                 |
|--------|-----------------------------|-----------|-----------------------------|
| POST   | `/api/bookings`             | User/Admin | Book a seat                |
| GET    | `/api/bookings/my`          | User/Admin | My bookings (filter: ?status=) |
| GET    | `/api/bookings`             | Admin      | All bookings               |
| GET    | `/api/bookings/:id`         | Owner/Admin | Get booking details       |
| POST   | `/api/bookings/:id/cancel`  | Owner/Admin | Cancel a booking          |

**Create booking body:**
```json
{
  "tripId": 1,
  "seatNumber": "A3",
  "passengerName": "John Doe",
  "passengerAge": 30
}
```

**Cancel booking body:**
```json
{ "cancellationReason": "Change of plans" }
```

---

## Data Model

```
User ──< Booking >── Trip >── Route
                      │
                     Bus
```

- A **User** can have many **Bookings**
- A **Booking** belongs to one **Trip** and one **User**
- A **Trip** belongs to one **Bus** and one **Route**
- **availableSeats** on Trip is decremented/incremented atomically using DB transactions

---

## Security Notes

- Passwords hashed with bcrypt (cost factor 12)
- JWT tokens expire in 7 days (configurable via `JWT_EXPIRES_IN`)
- Seat booking uses Sequelize transactions with `LOCK.UPDATE` to prevent race conditions
- Passwords excluded from all API responses
- Admin-only routes protected by middleware

---

## Adding a Payment Gateway Later

When you're ready to integrate payments:

1. Create `models/Payment.js` – link to `bookingId`, store `transactionId`, `amount`, `status`, `provider`
2. Create `controllers/paymentController.js` – handle webhook callbacks from your gateway
3. Update `createBooking` to set initial status `'pending_payment'` and confirm only after payment webhook
