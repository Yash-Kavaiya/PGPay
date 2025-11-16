const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { body, query, param } = require('express-validator');
const authMiddleware = require('../middleware/auth');

// Validation middleware
const createBookingValidation = [
  body('userId').isUUID().withMessage('Valid user ID is required'),
  body('propertyId').isUUID().withMessage('Valid property ID is required'),
  body('roomId').isUUID().withMessage('Valid room ID is required'),
  body('checkInDate').isDate().withMessage('Valid check-in date is required'),
  body('checkOutDate').isDate().withMessage('Valid check-out date is required')
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.checkInDate)) {
        throw new Error('Check-out date must be after check-in date');
      }
      return true;
    }),
  body('numberOfGuests').isInt({ min: 1 }).withMessage('Number of guests must be at least 1'),
  body('primaryGuestName').notEmpty().withMessage('Primary guest name is required'),
  body('primaryGuestPhone').isMobilePhone().withMessage('Valid phone number is required'),
  body('primaryGuestEmail').isEmail().withMessage('Valid email is required'),
  body('termsAccepted').equals('true').withMessage('You must accept terms and conditions')
];

const updateStatusValidation = [
  param('id').isUUID().withMessage('Valid booking ID is required'),
  body('status').isIn(['pending', 'confirmed', 'checked_in', 'checked_out', 'completed', 'cancelled', 'no_show'])
    .withMessage('Invalid status'),
  body('userId').isUUID().withMessage('Valid user ID is required')
];

const searchValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sortBy').optional().isIn(['createdAt', 'checkInDate', 'checkOutDate', 'totalAmount'])
    .withMessage('Invalid sort field'),
  query('sortOrder').optional().isIn(['ASC', 'DESC']).withMessage('Sort order must be ASC or DESC')
];

/**
 * @route   POST /api/bookings
 * @desc    Create a new booking
 * @access  Private
 */
router.post('/',
  authMiddleware,
  createBookingValidation,
  bookingController.createBooking
);

/**
 * @route   GET /api/bookings/:id
 * @desc    Get booking details by ID
 * @access  Private
 */
router.get('/:id',
  authMiddleware,
  param('id').isUUID(),
  bookingController.getBookingDetails
);

/**
 * @route   GET /api/bookings
 * @desc    Search and filter bookings
 * @access  Private
 */
router.get('/',
  authMiddleware,
  searchValidation,
  bookingController.searchBookings
);

/**
 * @route   PATCH /api/bookings/:id/status
 * @desc    Update booking status
 * @access  Private
 */
router.patch('/:id/status',
  authMiddleware,
  updateStatusValidation,
  bookingController.updateBookingStatus
);

/**
 * @route   POST /api/bookings/:id/cancel
 * @desc    Cancel a booking
 * @access  Private
 */
router.post('/:id/cancel',
  authMiddleware,
  param('id').isUUID(),
  body('reason').notEmpty().withMessage('Cancellation reason is required'),
  body('cancelledBy').isUUID().withMessage('Valid user ID is required'),
  bookingController.cancelBooking
);

/**
 * @route   GET /api/bookings/analytics/summary
 * @desc    Get booking analytics and reports
 * @access  Private (Admin only)
 */
router.get('/analytics/summary',
  authMiddleware,
  query('startDate').optional().isDate(),
  query('endDate').optional().isDate(),
  bookingController.getBookingAnalytics
);

/**
 * @route   POST /api/bookings/:id/extend
 * @desc    Extend booking checkout date
 * @access  Private
 */
router.post('/:id/extend',
  authMiddleware,
  param('id').isUUID(),
  body('newCheckOutDate').isDate().withMessage('Valid new check-out date is required'),
  async (req, res) => {
    // Extension logic would be implemented here
    res.status(501).json({ message: 'Extension feature coming soon' });
  }
);

/**
 * @route   POST /api/bookings/:id/check-in
 * @desc    Mark booking as checked in
 * @access  Private
 */
router.post('/:id/check-in',
  authMiddleware,
  param('id').isUUID(),
  async (req, res) => {
    try {
      const result = await bookingController.updateBookingStatus(
        { params: req.params, body: { ...req.body, status: 'checked_in' } },
        res
      );
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * @route   POST /api/bookings/:id/check-out
 * @desc    Mark booking as checked out
 * @access  Private
 */
router.post('/:id/check-out',
  authMiddleware,
  param('id').isUUID(),
  async (req, res) => {
    try {
      const result = await bookingController.updateBookingStatus(
        { params: req.params, body: { ...req.body, status: 'checked_out' } },
        res
      );
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * @route   GET /api/bookings/:id/invoice
 * @desc    Generate and download booking invoice
 * @access  Private
 */
router.get('/:id/invoice',
  authMiddleware,
  param('id').isUUID(),
  async (req, res) => {
    // Invoice generation logic would be implemented here
    res.status(501).json({ message: 'Invoice generation coming soon' });
  }
);

module.exports = router;
