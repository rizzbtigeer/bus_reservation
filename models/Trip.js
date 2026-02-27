// models/Trip.js
// ─────────────────────────────────────────────────────────────────
// A Trip is a scheduled departure of a specific Bus on a specific
// Route. It tracks real-time seat availability.
// ─────────────────────────────────────────────────────────────────

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Trip = sequelize.define('Trip', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },

  // Foreign keys are added via associations in models/index.js
  busId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  routeId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  departureTime: {
    type: DataTypes.DATE,
    allowNull: false,
  },

  arrivalTime: {
    type: DataTypes.DATE,
    allowNull: false,
  },

  // Override the route's baseFare if needed (e.g. peak pricing)
  fare: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },

  // Mirrors bus.totalSeats; decremented when seats are booked
  availableSeats: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  status: {
    type: DataTypes.ENUM('scheduled', 'in_progress', 'completed', 'cancelled'),
    defaultValue: 'scheduled',
  },
}, {
  tableName: 'trips',
  timestamps: true,
});

module.exports = Trip;
