// server.js
// ─────────────────────────────────────────────────────────────────
// Application entry point.
//
// Start the server:
//   1. Copy .env.example → .env and fill in your values
//   2. npm install
//   3. node server.js  (or: npm run dev  for auto-reload with nodemon)
// ─────────────────────────────────────────────────────────────────

require('dotenv').config(); // Load .env before anything else

const express = require('express');
const cors    = require('cors');

const { sequelize } = require('./models'); // also runs associations

// ── Route handlers ────────────────────────────────────────────────
const authRoutes    = require('./routes/auth');
const busRoutes     = require('./routes/buses');
const routeRoutes   = require('./routes/routes');
const tripRoutes    = require('./routes/trips');
const bookingRoutes = require('./routes/bookings');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Global Middleware ─────────────────────────────────────────────

// Enable CORS – in production restrict to your frontend domain
app.use(cors());

// Parse incoming JSON bodies (max 10kb)
app.use(express.json({ limit: '10kb' }));

// ── API Routes ────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/buses',    busRoutes);
app.use('/api/routes',   routeRoutes);
app.use('/api/trips',    tripRoutes);
app.use('/api/bookings', bookingRoutes);

// ── Health check ──────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── 404 handler ───────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// ── Global error handler ──────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'An unexpected error occurred.',
  });
});

// ── Database sync & server start ─────────────────────────────────
(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL connected successfully.');

    // alter: true updates existing tables without dropping data.
    // In production, use proper migrations instead (Sequelize CLI).
    await sequelize.sync({ alter: true });
    console.log('✅ Database synced.');

    app.listen(PORT, () => {
      console.log(`🚌 Bus Booking API running on http://localhost:${PORT}`);
      console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
})();
