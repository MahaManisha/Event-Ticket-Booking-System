const express = require('express');
const adminAnalyticsController = require('../controllers/adminAnalyticsController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/analytics/dashboard', adminAnalyticsController.getDashboardAnalytics);
router.get('/events/:id/bookings', adminAnalyticsController.getEventBookings);
router.get('/users', adminAnalyticsController.getCustomers);
router.get('/users/:id/bookings', adminAnalyticsController.getCustomerBookings);

module.exports = router;
