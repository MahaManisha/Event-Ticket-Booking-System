const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');

const createHttpError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const ensureValidObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError('Invalid event ID format', 400);
  }
};

const handleDuplicateKeyError = (err) => {
  if (err && err.code === 11000) {
    throw createHttpError('An event with this eventCode already exists', 409);
  }
  throw err;
};

const buildEventSearchQuery = ({ name, venue, category, startDate, endDate, minPrice, maxPrice }) => {
  const query = {};

  if (name) {
    query.name = new RegExp(name.trim(), 'i');
  }
  if (venue) {
    query.venue = new RegExp(venue.trim(), 'i');
  }
  if (category) {
    query.category = category;
  }
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    query.ticketPrice = {};
    if (minPrice !== undefined) query.ticketPrice.$gte = Number(minPrice);
    if (maxPrice !== undefined) query.ticketPrice.$lte = Number(maxPrice);
  }

  return query;
};

const createEvent = async (data, userId) => {
  try {
    const event = await Event.create({
      ...data,
      availableSeats: data.totalSeats,
      createdBy: userId,
    });
    return event;
  } catch (err) {
    handleDuplicateKeyError(err);
  }
};

const getUpcomingEvents = async () => {
  return Event.find({ date: { $gte: new Date() } }).sort({ date: 1 });
};

const getEventById = async (id) => {
  ensureValidObjectId(id);
  const event = await Event.findById(id);
  if (!event) {
    throw createHttpError('Event not found', 404);
  }
  return event;
};

const updateEvent = async (id, updates) => {
  ensureValidObjectId(id);
  const allowedFields = [
    'eventCode',
    'name',
    'description',
    'venue',
    'category',
    'date',
    'ticketPrice',
    'imageUrl',
  ];
  const sanitizedUpdates = {};
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      sanitizedUpdates[field] = updates[field];
    }
  }

  try {
    if (updates.totalSeats !== undefined) {
      const newTotal = updates.totalSeats;
      if (typeof newTotal !== 'number' || !Number.isInteger(newTotal) || newTotal < 1) {
        throw createHttpError('Total seats must be a positive integer', 400);
      }

      const session = await mongoose.startSession();
      let updatedEvent;
      try {
        await session.withTransaction(async () => {
          const existing = await Event.findById(id).session(session);
          if (!existing) {
            throw createHttpError('Event not found', 404);
          }

          const bookedSeats = existing.totalSeats - existing.availableSeats;
          if (newTotal < bookedSeats) {
            throw createHttpError(
              `Total seats cannot be less than booked seats (${bookedSeats})`,
              400
            );
          }

          sanitizedUpdates.totalSeats = newTotal;
          sanitizedUpdates.availableSeats = newTotal - bookedSeats;

          updatedEvent = await Event.findByIdAndUpdate(id, sanitizedUpdates, {
            returnDocument: 'after',
            runValidators: true,
            session,
          });
        });
        return updatedEvent;
      } finally {
        await session.endSession();
      }
    }

    const event = await Event.findByIdAndUpdate(id, sanitizedUpdates, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!event) {
      throw createHttpError('Event not found', 404);
    }
    return event;
  } catch (err) {
    handleDuplicateKeyError(err);
  }
};

const deleteEvent = async (id) => {
  ensureValidObjectId(id);
  const hasBookings = await Booking.exists({ event: id });
  if (hasBookings) {
    throw createHttpError('Cannot delete event with existing bookings', 400);
  }
  const event = await Event.findByIdAndDelete(id);
  if (!event) {
    throw createHttpError('Event not found', 404);
  }
  return event;
};

const addSeats = async (id, seats) => {
  ensureValidObjectId(id);
  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { totalSeats: seats, availableSeats: seats } },
    { new: true, runValidators: true }
  );
  if (!event) {
    throw createHttpError('Event not found', 404);
  }
  return event;
};

const searchEvents = async (filters) => {
  const query = buildEventSearchQuery(filters);
  return Event.find(query).sort({ date: 1 });
};

module.exports = {
  buildEventSearchQuery,
  createEvent,
  getUpcomingEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  addSeats,
  searchEvents,
};
