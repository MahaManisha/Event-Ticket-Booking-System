const mongoose = require('mongoose');
const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');

const createHttpError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const getDashboardAnalytics = async () => {
  const now = new Date();

  const [registeredUsers, events, bookingStatsAgg] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Event.find({}).sort({ date: 1 }).lean(),
    Booking.aggregate([
      {
        $group: {
          _id: '$event',
          totalBookings: { $sum: 1 },
          confirmedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
          },
          cancelledBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
          confirmedTicketsBooked: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$quantity', 0] },
          },
        },
      },
    ]),
  ]);

  const statsByEventId = new Map(
    bookingStatsAgg.map((row) => [row._id.toString(), row])
  );

  let upcomingEvents = 0;
  let totalCapacity = 0;
  let availableSeats = 0;
  let totalBookings = 0;
  let confirmedBookings = 0;

  const eventOverview = events.map((ev) => {
    if (new Date(ev.date) > now) upcomingEvents += 1;
    totalCapacity += ev.totalSeats || 0;
    availableSeats += ev.availableSeats || 0;

    const agg = statsByEventId.get(ev._id.toString());
    const evTotalBookings = agg?.totalBookings || 0;
    const evConfirmedBookings = agg?.confirmedBookings || 0;
    const evCancelledBookings = agg?.cancelledBookings || 0;
    const evConfirmedTickets = agg?.confirmedTicketsBooked || 0;

    totalBookings += evTotalBookings;
    confirmedBookings += evConfirmedBookings;

    return {
      _id: ev._id,
      name: ev.name,
      eventCode: ev.eventCode,
      category: ev.category,
      date: ev.date,
      totalSeats: ev.totalSeats,
      availableSeats: ev.availableSeats,
      totalBookings: evTotalBookings,
      confirmedBookings: evConfirmedBookings,
      cancelledBookings: evCancelledBookings,
      confirmedTicketsBooked: evConfirmedTickets,
    };
  });

  return {
    stats: {
      totalEvents: events.length,
      upcomingEvents,
      registeredUsers,
      totalBookings,
      confirmedBookings,
      totalCapacity,
      availableSeats,
    },
    eventOverview,
  };
};

const getEventBookingsForAdmin = async (eventId) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw createHttpError('Invalid event ID format', 400);
  }

  const event = await Event.findById(eventId).lean();
  if (!event) {
    throw createHttpError('Event not found', 404);
  }

  const bookings = await Booking.find({ event: eventId })
    .populate('user', 'name email')
    .sort({ bookingDate: -1 })
    .lean();

  const formattedBookings = bookings.map((b) => ({
    _id: b._id,
    bookingReference: b._id.toString().slice(-8).toUpperCase(),
    customerName: b.user?.name || 'Unknown Customer',
    customerEmail: b.user?.email || 'N/A',
    quantity: b.quantity,
    totalPrice: b.totalPrice,
    bookingDate: b.bookingDate || b.createdAt,
    status: b.status,
  }));

  return {
    event: {
      _id: event._id,
      name: event.name,
      eventCode: event.eventCode,
      category: event.category,
    },
    bookings: formattedBookings,
  };
};

const getCustomersForAdmin = async () => {
  const [customers, bookingStatsAgg] = await Promise.all([
    User.find({ role: 'user' }).select('name email createdAt').sort({ createdAt: -1 }).lean(),
    Booking.aggregate([
      {
        $group: {
          _id: '$user',
          totalBookings: { $sum: 1 },
          confirmedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
          },
          cancelledBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const statsByUserId = new Map(
    bookingStatsAgg.map((row) => [row._id.toString(), row])
  );

  return customers.map((c) => {
    const agg = statsByUserId.get(c._id.toString());
    return {
      _id: c._id,
      name: c.name,
      email: c.email,
      createdAt: c.createdAt,
      totalBookings: agg?.totalBookings || 0,
      confirmedBookings: agg?.confirmedBookings || 0,
      cancelledBookings: agg?.cancelledBookings || 0,
    };
  });
};

const getCustomerBookingsForAdmin = async (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw createHttpError('Invalid user ID format', 400);
  }

  const customer = await User.findById(userId).select('name email role createdAt').lean();
  if (!customer) {
    throw createHttpError('Customer not found', 404);
  }

  const bookings = await Booking.find({ user: userId })
    .populate('event', 'name eventCode category date venue')
    .sort({ bookingDate: -1 })
    .lean();

  const formattedBookings = bookings.map((b) => ({
    _id: b._id,
    bookingReference: b._id.toString().slice(-8).toUpperCase(),
    eventName: b.event?.name || 'Deleted Event',
    eventCode: b.event?.eventCode || 'N/A',
    eventCategory: b.event?.category || 'N/A',
    quantity: b.quantity,
    totalPrice: b.totalPrice,
    bookingDate: b.bookingDate || b.createdAt,
    status: b.status,
  }));

  return {
    customer: {
      _id: customer._id,
      name: customer.name,
      email: customer.email,
      createdAt: customer.createdAt,
    },
    bookings: formattedBookings,
  };
};

module.exports = {
  getDashboardAnalytics,
  getEventBookingsForAdmin,
  getCustomersForAdmin,
  getCustomerBookingsForAdmin,
};
