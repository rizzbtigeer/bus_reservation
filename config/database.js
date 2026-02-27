// config/database.js
// ─────────────────────────────────────────────────────────────────
// Sequelize instance connected to MySQL.
// Uses environment variables so credentials are never hard-coded.
// ─────────────────────────────────────────────────────────────────

const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,      // Database name
  process.env.DB_USER,      // MySQL username
  process.env.DB_PASSWORD,  // MySQL password
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',

    // Connection pool settings – tune based on expected load
    pool: {
      max: 10,    // Maximum number of connections in pool
      min: 0,     // Minimum number of connections in pool
      acquire: 30000, // Max ms to wait before throwing error
      idle: 10000     // Max ms a connection can be idle before release
    },

    // Disable Sequelize query logging in production
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
  }
);

module.exports = sequelize;
