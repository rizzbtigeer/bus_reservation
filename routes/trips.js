// routes/trips.js

const express  = require('express');
const { body } = require('express-validator');
const router   = express.Router();

const tripController         = require('../controllers/tripController');
const { protect, adminOnly } = require('../middleware/auth');

const tripRules = [
  body('busId').isInt().withMessage('Valid busId required.'),
  body('routeId').isInt().withMessage('Valid routeId required.'),
  body('departureTime').isISO8601().withMessage('Valid departure time required.'),
  body('arrivalTime').isISO8601().withMessage('Valid arrival time required.'),
  body('fare').isFloat({ min: 0 }).withMessage('Fare must be a positive number.'),
];

// GET /api/trips/search?source=X&destination=Y&date=YYYY-MM-DD
router.get('/search', tripController.searchTrips);

router.get('/',       protect, adminOnly, tripController.getAllTrips);
router.get('/:id',    tripController.getTripById);
router.post('/',      protect, adminOnly, tripRules, tripController.createTrip);
router.put('/:id',    protect, adminOnly, tripController.updateTrip);
router.delete('/:id', protect, adminOnly, tripController.cancelTrip);

module.exports = router;
