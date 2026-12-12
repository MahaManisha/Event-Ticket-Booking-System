const express = require('express');
const { body } = require('express-validator');
const eventController = require('../controllers/eventController');
const bookingController = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { EVENT_CATEGORIES } = require('../models/Event');

const router = express.Router();

const createEventValidation = [
  body('eventCode').trim().notEmpty().withMessage('Event code is required'),
  body('name').trim().notEmpty().withMessage('Event name is required'),
  body('description').trim().notEmpty().withMessage('Event description is required'),
  body('venue').trim().notEmpty().withMessage('Venue is required'),
  body('category')
    .isIn(EVENT_CATEGORIES)
    .withMessage(`Category must be one of: ${EVENT_CATEGORIES.join(', ')}`),
  body('date').isISO8601().withMessage('Valid event date is required'),
  body('ticketPrice')
    .isFloat({ min: 0 })
    .withMessage('Ticket price must be a non-negative number'),
  body('totalSeats')
    .isInt({ min: 1 })
    .withMessage('Total seats must be a positive integer'),
];

const updateEventValidation = [
  body('eventCode').optional().trim().notEmpty().withMessage('Event code cannot be empty'),
  body('name').optional().trim().notEmpty().withMessage('Event name cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('venue').optional().trim().notEmpty().withMessage('Venue cannot be empty'),
  body('category')
    .optional()
    .isIn(EVENT_CATEGORIES)
    .withMessage(`Category must be one of: ${EVENT_CATEGORIES.join(', ')}`),
  body('date').optional().isISO8601().withMessage('Valid event date is required'),
  body('ticketPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Ticket price must be a non-negative number'),
  body('totalSeats')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Total seats must be a positive integer'),
];

const addSeatsValidation = [
  body('seats')
    .isInt({ min: 1 })
    .withMessage('Seats must be a positive integer'),
];

// Public routes (search must come before :id)
router.get('/search', eventController.searchEvents);
router.get('/', eventController.getUpcomingEvents);
router.get('/:id', eventController.getEventById);

// Authenticated user booking route
router.post('/:id/book', authenticate, bookingController.bookTickets);

// Admin-only routes
router.post('/', authenticate, authorize('admin'), createEventValidation, eventController.createEvent);
router.put('/:id', authenticate, authorize('admin'), updateEventValidation, eventController.updateEvent);
router.delete('/:id', authenticate, authorize('admin'), eventController.deleteEvent);
router.post(
  '/:id/add-seats',
  authenticate,
  authorize('admin'),
  addSeatsValidation,
  eventController.addSeats
);

module.exports = router;
