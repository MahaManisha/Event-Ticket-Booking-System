const adminAnalyticsService = require('../services/adminAnalyticsService');

const getDashboardAnalytics = async (req, res, next) => {
  try {
    const data = await adminAnalyticsService.getDashboardAnalytics();
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
};

const getEventBookings = async (req, res, next) => {
  try {
    const data = await adminAnalyticsService.getEventBookingsForAdmin(req.params.id);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
};

const getCustomers = async (req, res, next) => {
  try {
    const users = await adminAnalyticsService.getCustomersForAdmin();
    res.status(200).json({ users });
  } catch (err) {
    next(err);
  }
};

const getCustomerBookings = async (req, res, next) => {
  try {
    const data = await adminAnalyticsService.getCustomerBookingsForAdmin(req.params.id);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboardAnalytics,
  getEventBookings,
  getCustomers,
  getCustomerBookings,
};
