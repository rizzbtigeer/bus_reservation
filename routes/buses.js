// routes/buses.js

const express  = require('express');
const { body } = require('express-validator');
const router   = express.Router();

const busController      = require('../controllers/busController');
const { protect, adminOnly } = require('../middleware/auth')

const busRules = [
  body('busNumber').trim().notEmpty().withMessage('Bus number is required.'),
  body('name').trim().notEmpty().withMessage('Bus name is required.'),
  body('totalSeats').isInt({ min: 1, max: 100 }).withMessage('Total seats must be 1–100.'),
];

// GET /api/buses        – public
router.get('/', busController.getAllBuses);

// GET /api/buses/:id    – public
router.get('/:id', busController.getBusById);

// POST /api/buses       – admin only
router.post('/',    protect, adminOnly, busRules, busController.createBus);

// PUT /api/buses/:id    – admin only
router.put('/:id',  protect, adminOnly, busController.updateBus);

// DELETE /api/buses/:id – admin only
router.delete('/:id', protect, adminOnly, busController.deleteBus);

module.exports = router;
