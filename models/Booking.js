// models/Booking.js
// ─────────────────────────────────────────────────────────────────
// Records a user's reservation for one or more seats on a Trip.
// Each Booking maps to exactly one seat; multiple seats = multiple
// Booking rows sharing the same bookingReference.
// ─────────────────────────────────────────────────────────────────

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Booking = sequelize.define('Booking', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },

  // Human-readable reference shown on the ticket, e.g. "BKG-20240501-8F3A"
  bookingReference: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true,
  },

  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  tripId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  // Seat label stored as a string (e.g. "A1", "B3") for flexibility
  seatNumber: {
    type: DataTypes.STRING(5),
    allowNull: false,
  },

  // Passenger details (may differ from account holder)
  passengerName: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },

  passengerAge: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },

  // Price paid at time of booking (snapshot in case fare changes later)
  pricePaid: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },

  status: {
    type: DataTypes.ENUM('confirmed', 'cancelled', 'completed'),
    defaultValue: 'confirmed',
  },

  // Populated when a booking is cancelled – useful for audit & refunds
  cancellationReason: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

  cancelledAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'bookings',
  timestamps: true,
});

module.exports = Booking;
