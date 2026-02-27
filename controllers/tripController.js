// controllers/tripController.js
// ─────────────────────────────────────────────────────────────────
// Manages scheduled Trips (a Bus assigned to a Route on a date).
// The search endpoint is the primary way passengers find available trips.
// ─────────────────────────────────────────────────────────────────

const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { Trip, Bus, Route, Booking } = require('../models');

// ── GET /api/trips/search ─────────────────────────────────────────
/**
 * Search for available trips.
 * Query params: source, destination, date (YYYY-MM-DD)
 *
 * Example: GET /api/trips/search?source=Lagos&destination=Abuja&date=2024-06-10
 */
exports.searchTrips = async (req, res) => {
  try {
    const { source, destination, date } = req.query;
    if (!source || !destination || !date) {
      return res.status(400).json({ message: 'source, destination, and date are required.' });
    }

    // Build a date range spanning the entire requested day
    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const endOfDay   = new Date(`${date}T23:59:59.999Z`);

    const trips = await Trip.findAll({
      where: {
        status: 'scheduled',
        availableSeats: { [Op.gt]: 0 },       // only show trips with seats
        departureTime:  { [Op.between]: [startOfDay, endOfDay] },
      },
      include: [
        {
          model: Route,
          as: 'route',
          where: {
            source:      { [Op.like]: `%${source}%` },
            destination: { [Op.like]: `%${destination}%` },
            isActive: true,
          },
        },
        { model: Bus, as: 'bus', where: { isActive: true } },
      ],
      order: [['departureTime', 'ASC']],
    });

    res.json({ count: trips.length, trips });
  } catch (error) {
    console.error('Search trips error:', error);
    res.status(500).json({ message: 'Failed to search trips.' });
  }
};

// ── GET /api/trips ────────────────────────────────────────────────
/** List all trips (admin view). */
exports.getAllTrips = async (req, res) => {
  try {
    const trips = await Trip.findAll({
      include: [
        { model: Bus,   as: 'bus'   },
        { model: Route, as: 'route' },
      ],
      order: [['departureTime', 'DESC']],
    });
    res.json({ count: trips.length, trips });
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve trips.' });
  }
};

// ── GET /api/trips/:id ────────────────────────────────────────────
/** Get a single trip with its bus, route, and booked seats. */
exports.getTripById = async (req, res) => {
  try {
    const trip = await Trip.findByPk(req.params.id, {
      include: [
        { model: Bus,   as: 'bus'   },
        { model: Route, as: 'route' },
        {
          model: Booking,
          as: 'bookings',
          where: { status: 'confirmed' },
          required: false,            // LEFT JOIN – show trip even with no bookings
          attributes: ['seatNumber'], // only expose seat labels, not passenger PII
        },
      ],
    });

    if (!trip) return res.status(404).json({ message: 'Trip not found.' });
    res.json({ trip });
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve trip.' });
  }
};

// ── POST /api/trips  (admin only) ─────────────────────────────────
/**
 * Schedule a new trip.
 * Body: { busId, routeId, departureTime, arrivalTime, fare }
 * availableSeats is auto-set from the bus's totalSeats.
 */
exports.createTrip = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { busId, routeId, departureTime, arrivalTime, fare } = req.body;

    // Verify referenced bus and route exist
    const bus   = await Bus.findByPk(busId);
    const route = await Route.findByPk(routeId);
    if (!bus)   return res.status(404).json({ message: 'Bus not found.' });
    if (!route) return res.status(404).json({ message: 'Route not found.' });

    const trip = await Trip.create({
      busId,
      routeId,
      departureTime,
      arrivalTime,
      fare,
      availableSeats: bus.totalSeats, // start fully available
    });

    res.status(201).json({ message: 'Trip scheduled successfully.', trip });
  } catch (error) {
    console.error('Create trip error:', error);
    res.status(500).json({ message: 'Failed to schedule trip.' });
  }
};

// ── PUT /api/trips/:id  (admin only) ─────────────────────────────
exports.updateTrip = async (req, res) => {
  try {
    const trip = await Trip.findByPk(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found.' });

    await trip.update(req.body);
    res.json({ message: 'Trip updated successfully.', trip });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update trip.' });
  }
};

// ── DELETE /api/trips/:id  (admin only) ──────────────────────────
/** Cancel a trip (soft delete). */
exports.cancelTrip = async (req, res) => {
  try {
    const trip = await Trip.findByPk(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found.' });

    await trip.update({ status: 'cancelled' });
    res.json({ message: 'Trip cancelled successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to cancel trip.' });
  }
};
