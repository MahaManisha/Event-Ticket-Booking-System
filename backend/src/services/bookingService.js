const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Event = require('../models/Event');

const createHttpError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const validateQuantity = (quantity) => {
  if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1) {
    throw createHttpError('Quantity must be a whole number greater than or equal to 1', 400);
  }
  return quantity;
};

const calculateTotalPrice = (ticketPrice, quantity) => {
  return Math.round(ticketPrice * quantity * 100) / 100;
};

const bookTickets = async (userId, eventId, quantity) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw createHttpError('Invalid event ID format', 400);
  }

  const validQty = validateQuantity(quantity);
  const session = await mongoose.startSession();
  let createdBooking;

  try {
    await session.withTransaction(async () => {
      const now = new Date();

      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: eventId,
          date: { $gt: now },
          availableSeats: { $gte: validQty },
        },
        { $inc: { availableSeats: -validQty } },
        { returnDocument: 'after', session }
      );

      if (!updatedEvent) {
        const existingEvent = await Event.findById(eventId).session(session);
        if (!existingEvent) {
          throw createHttpError('Event not found', 404);
        }
        if (new Date(existingEvent.date) <= now) {
          throw createHttpError('Cannot book tickets for a past event', 400);
        }
        throw createHttpError('Insufficient seats available', 400);
      }

      const totalPrice = calculateTotalPrice(updatedEvent.ticketPrice, validQty);

      const [booking] = await Booking.create(
        [
          {
            user: userId,
            event: eventId,
            quantity: validQty,
            totalPrice,
            status: 'confirmed',
          },
        ],
        { session }
      );

      createdBooking = booking;
    });

    return createdBooking;
  } finally {
    await session.endSession();
  }
};

const getUserBookings = async (userId) => {
  return Booking.find({ user: userId })
    .populate(
      'event',
      'eventCode name venue category date ticketPrice totalSeats availableSeats imageUrl'
    )
    .sort({ bookingDate: -1 });
};

const cancelBooking = async (userId, bookingId) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw createHttpError('Invalid booking ID format', 400);
  }

  const session = await mongoose.startSession();
  let cancelledBooking;

  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findById(bookingId).session(session);
      if (!booking) {
        throw createHttpError('Booking not found', 404);
      }

      if (String(booking.user) !== String(userId)) {
        throw createHttpError('Forbidden: you can only cancel your own bookings', 403);
      }

      if (booking.status === 'cancelled') {
        throw createHttpError('Booking is already cancelled', 400);
      }

      const event = await Event.findById(booking.event).session(session);
      if (event && new Date(event.date) <= new Date()) {
        throw createHttpError('Cannot cancel booking after the event has started', 400);
      }

      const updatedBooking = await Booking.findOneAndUpdate(
        { _id: bookingId, status: 'confirmed' },
        { $set: { status: 'cancelled' } },
        { returnDocument: 'after', session }
      );

      if (!updatedBooking) {
        throw createHttpError('Booking is already cancelled', 400);
      }

      if (event) {
        await Event.findByIdAndUpdate(
          booking.event,
          [
            {
              $set: {
                availableSeats: {
                  $min: ['$totalSeats', { $add: ['$availableSeats', booking.quantity] }],
                },
              },
            },
          ],
          { returnDocument: 'after', updatePipeline: true, session }
        );
      }

      cancelledBooking = updatedBooking;
    });

    return cancelledBooking;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  validateQuantity,
  calculateTotalPrice,
  bookTickets,
  getUserBookings,
  cancelBooking,
};
