// models/Bus.js
// ─────────────────────────────────────────────────────────────────
// Represents a physical bus in the fleet.
// Each bus has a fixed total number of seats; available seats are
// tracked dynamically per Trip (see Trip model).
// ─────────────────────────────────────────────────────────────────

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Bus = sequelize.define('Bus', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },

  // Registration / plate number – must be unique across the fleet
  busNumber: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
  },

  // Friendly name shown to passengers, e.g. "Express Deluxe"
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },

  busType: {
    type: DataTypes.ENUM('standard', 'deluxe', 'sleeper', 'mini'),
    defaultValue: 'standard',
  },

  totalSeats: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1, max: 100 },
  },

  amenities: {
    // Store as JSON array, e.g. ["AC", "WiFi", "USB Charging"]
    type: DataTypes.JSON,
    defaultValue: [],
  },

  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'buses',
  timestamps: true,
});

module.exports = Bus;
