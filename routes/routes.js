// routes/routes.js  (Route management)

const express  = require('express');
const { body } = require('express-validator');
const router   = express.Router();

const routeController        = require('../controllers/routeController');
const { protect, adminOnly } = require('../middleware/auth');

const routeRules = [
  body('source').trim().notEmpty().withMessage('Source city is required.'),
  body('destination').trim().notEmpty().withMessage('Destination city is required.'),
  body('baseFare').isFloat({ min: 0 }).withMessage('Base fare must be a positive number.'),
];

router.get('/',     routeController.getAllRoutes);
router.get('/:id',  routeController.getRouteById);
router.post('/',    protect, adminOnly, routeRules, routeController.createRoute);
router.put('/:id',  protect, adminOnly, routeController.updateRoute);
router.delete('/:id', protect, adminOnly, routeController.deleteRoute);

module.exports = router;
