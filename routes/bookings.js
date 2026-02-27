// routes/bookings.js

const express  = require('express');
const { body } = require('express-validator');
const router   = express.Router();

const bookingController      = require('../controllers/bookingController');
const { protect, adminOnly } = require('../middleware/auth');

const bookingRules = [
  body('tripId').isInt().withMessage('Valid tripId required.'),
  body('seatNumber').trim().notEmpty().withMessage('Seat number is required.'),
  body('passengerName').trim().notEmpty().withMessage('Passenger name is required.'),
];

// All booking routes require a valid JWT
router.use(protect);

// POST /api/bookings            – create a booking
router.post('/', bookingRules, bookingController.createBooking);

// GET  /api/bookings/my         – logged-in user's own bookings
router.get('/my', bookingController.getMyBookings);

// GET  /api/bookings            – admin: all bookings
router.get('/', adminOnly, bookingController.getAllBookings);

// GET  /api/bookings/:id        – single booking (owner or admin)
router.get('/:id', bookingController.getBookingById);

// POST /api/bookings/:id/cancel – cancel a booking
router.post('/:id/cancel', bookingController.cancelBooking);

module.exports = router;
