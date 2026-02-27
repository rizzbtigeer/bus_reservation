// models/index.js
// ─────────────────────────────────────────────────────────────────
// Central file that imports all models and defines their
// associations (foreign keys + eager-loading aliases).
// Import THIS file (not individual model files) in controllers.
// ─────────────────────────────────────────────────────────────────

const sequelize = require('../config/database');
const User    = require('./User');
const Bus     = require('./Bus');
const Route   = require('./Route');
const Trip    = require('./Trip');
const Booking = require('./Booking');

// ── Associations ─────────────────────────────────────────────────

// A Trip belongs to one Bus and one Route
Trip.belongsTo(Bus,   { foreignKey: 'busId',   as: 'bus' });
Trip.belongsTo(Route, { foreignKey: 'routeId', as: 'route' });
Bus.hasMany(Trip,   { foreignKey: 'busId',   as: 'trips' });
Route.hasMany(Trip, { foreignKey: 'routeId', as: 'trips' });

// A Booking belongs to one User and one Trip
Booking.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Booking.belongsTo(Trip, { foreignKey: 'tripId', as: 'trip' });
User.hasMany(Booking,   { foreignKey: 'userId', as: 'bookings' });
Trip.hasMany(Booking,   { foreignKey: 'tripId', as: 'bookings' });

module.exports = { sequelize, User, Bus, Route, Trip, Booking };
