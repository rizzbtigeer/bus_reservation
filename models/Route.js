// models/Route.js
// ─────────────────────────────────────────────────────────────────
// Defines a source → destination corridor with a base fare.
// Actual scheduled departures are stored in the Trip model.
// ─────────────────────────────────────────────────────────────────

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Route = sequelize.define('Route', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },

  source: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },

  destination: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },

  // Distance in kilometres (used for display / fare calculation)
  distanceKm: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },

  // Estimated travel time in minutes
  estimatedDurationMin: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },

  // Base ticket price for this route (actual trip price may vary)
  baseFare: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },

  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'routes',
  timestamps: true,
});

module.exports = Route;
