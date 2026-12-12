const bookingService = require('../services/bookingService');

const bookTickets = async (req, res, next) => {
  try {
    const booking = await bookingService.bookTickets(
      req.user._id,
      req.params.id,
      req.body.quantity
    );
    return res.status(201).json({
      message: 'Booking confirmed',
      booking,
    });
  } catch (err) {
    return next(err);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await bookingService.getUserBookings(req.user._id);
    return res.status(200).json({ bookings });
  } catch (err) {
    return next(err);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.cancelBooking(req.user._id, req.params.id);
    return res.status(200).json({
      message: 'Booking cancelled',
      booking,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking,
};
