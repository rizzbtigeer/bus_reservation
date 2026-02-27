// controllers/bookingController.js
// ─────────────────────────────────────────────────────────────────
// Core booking logic: seat selection, booking creation, history,
// and cancellation. Uses a database transaction for seat booking
// to prevent race conditions (double-booking the same seat).
// ─────────────────────────────────────────────────────────────────

const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { sequelize, Booking, Trip, Bus, Route, User } = require('../models');

// ── Helper: generate a readable booking reference ─────────────────
const generateRef = () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BKG-${date}-${rand}`;
};

// ── POST /api/bookings ────────────────────────────────────────────
/**
 * Create a booking for a specific seat on a trip.
 * Body: { tripId, seatNumber, passengerName, passengerAge? }
 *
 * The entire operation runs inside a Sequelize transaction so that:
 *  1. Seat availability is checked under a row-level lock (FOR UPDATE).
 *  2. The trip's availableSeats is decremented atomically.
 * This prevents two concurrent requests from booking the same seat.
 */
exports.createBooking = async (req, res) => {
  const t = await sequelize.transaction(); // begin transaction

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      await t.rollback();
      return res.status(400).json({ errors: errors.array() });
    }

    const { tripId, seatNumber, passengerName, passengerAge } = req.body;

    // Lock the trip row for the duration of this transaction
    const trip = await Trip.findByPk(tripId, {
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!trip) {
      await t.rollback();
      return res.status(404).json({ message: 'Trip not found.' });
    }

    if (trip.status !== 'scheduled') {
      await t.rollback();
      return res.status(400).json({ message: `Cannot book a trip with status: ${trip.status}.` });
    }

    if (trip.availableSeats <= 0) {
      await t.rollback();
      return res.status(400).json({ message: 'No seats available on this trip.' });
    }

    // Check if the exact seat is already taken
    const seatTaken = await Booking.findOne({
      where: { tripId, seatNumber, status: 'confirmed' },
      transaction: t,
    });

    if (seatTaken) {
      await t.rollback();
      return res.status(409).json({ message: `Seat ${seatNumber} is already booked.` });
    }

    // Create the booking record
    const booking = await Booking.create({
      bookingReference: generateRef(),
      userId: req.user.id,
      tripId,
      seatNumber,
      passengerName,
      passengerAge,
      pricePaid: trip.fare,
      status: 'confirmed',
    }, { transaction: t });

    // Decrement available seat count on the trip
    await trip.decrement('availableSeats', { by: 1, transaction: t });

    await t.commit(); // all good – persist changes

    // Reload with associations for a rich response
    const fullBooking = await Booking.findByPk(booking.id, {
      include: [
        {
          model: Trip,
          as: 'trip',
          include: [
            { model: Bus,   as: 'bus'   },
            { model: Route, as: 'route' },
          ],
        },
      ],
    });

    res.status(201).json({
      message: 'Booking confirmed!',
      booking: fullBooking,
    });
  } catch (error) {
    await t.rollback();
    console.error('Create booking error:', error);
    res.status(500).json({ message: 'Booking failed. Please try again.' });
  }
};

// ── GET /api/bookings/my ──────────────────────────────────────────
/**
 * Return all bookings for the currently logged-in user, newest first.
 * Optionally filter by status: ?status=confirmed|cancelled|completed
 */
exports.getMyBookings = async (req, res) => {
  try {
    const where = { userId: req.user.id };
    if (req.query.status) where.status = req.query.status;

    const bookings = await Booking.findAll({
      where,
      include: [
        {
          model: Trip,
          as: 'trip',
          include: [
            { model: Bus,   as: 'bus'   },
            { model: Route, as: 'route' },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    res.json({ count: bookings.length, bookings });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ message: 'Failed to retrieve bookings.' });
  }
};

// ── GET /api/bookings/:id ─────────────────────────────────────────
/**
 * Get a single booking by ID.
 * Users can only see their own; admins can see any.
 */
exports.getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, {
      include: [
        {
          model: Trip,
          as: 'trip',
          include: [
            { model: Bus,   as: 'bus'   },
            { model: Route, as: 'route' },
          ],
        },
        { model: User, as: 'user', attributes: { exclude: ['password'] } },
      ],
    });

    if (!booking) return res.status(404).json({ message: 'Booking not found.' });

    // Non-admin users may only access their own bookings
    if (req.user.role !== 'admin' && booking.userId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    res.json({ booking });
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve booking.' });
  }
};

// ── POST /api/bookings/:id/cancel ─────────────────────────────────
/**
 * Cancel a confirmed booking and restore the seat to the trip.
 * Body: { cancellationReason? }
 * Business rule: cannot cancel if the trip has already departed.
 */
exports.cancelBooking = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const booking = await Booking.findByPk(req.params.id, { transaction: t });
    if (!booking) {
      await t.rollback();
      return res.status(404).json({ message: 'Booking not found.' });
    }

    // Ownership check
    if (req.user.role !== 'admin' && booking.userId !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Access denied.' });
    }

    if (booking.status !== 'confirmed') {
      await t.rollback();
      return res.status(400).json({ message: `Booking is already ${booking.status}.` });
    }

    // Prevent cancellation of departed trips
    const trip = await Trip.findByPk(booking.tripId, { transaction: t });
    if (trip && new Date(trip.departureTime) < new Date()) {
      await t.rollback();
      return res.status(400).json({ message: 'Cannot cancel a booking for a trip that has already departed.' });
    }

    // Mark booking as cancelled
    await booking.update({
      status: 'cancelled',
      cancellationReason: req.body.cancellationReason || null,
      cancelledAt: new Date(),
    }, { transaction: t });

    // Restore the seat to the trip
    if (trip) {
      await trip.increment('availableSeats', { by: 1, transaction: t });
    }

    await t.commit();
    res.json({ message: 'Booking cancelled successfully.', booking });
  } catch (error) {
    await t.rollback();
    console.error('Cancel booking error:', error);
    res.status(500).json({ message: 'Failed to cancel booking.' });
  }
};

// ── GET /api/bookings  (admin only) ───────────────────────────────
/** Admin: view all bookings across all users. */
exports.getAllBookings = async (req, res) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.tripId) where.tripId = req.query.tripId;

    const bookings = await Booking.findAll({
      where,
      include: [
        { model: User, as: 'user', attributes: { exclude: ['password'] } },
        {
          model: Trip,
          as: 'trip',
          include: [
            { model: Bus,   as: 'bus'   },
            { model: Route, as: 'route' },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    res.json({ count: bookings.length, bookings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve bookings.' });
  }
};
