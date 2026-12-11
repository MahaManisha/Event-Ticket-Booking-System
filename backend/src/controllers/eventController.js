const { validationResult } = require('express-validator');
const eventService = require('../services/eventService');

const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
    return false;
  }
  return true;
};

const createEvent = async (req, res, next) => {
  try {
    if (!handleValidation(req, res)) return;
    const event = await eventService.createEvent(req.body, req.user._id);
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
};

const getUpcomingEvents = async (req, res, next) => {
  try {
    const events = await eventService.getUpcomingEvents();
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
};

const getEventById = async (req, res, next) => {
  try {
    const event = await eventService.getEventById(req.params.id);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    if (!handleValidation(req, res)) return;
    const event = await eventService.updateEvent(req.params.id, req.body);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    await eventService.deleteEvent(req.params.id);
    res.status(200).json({ message: 'Event deleted successfully' });
  } catch (err) {
    next(err);
  }
};

const addSeats = async (req, res, next) => {
  try {
    if (!handleValidation(req, res)) return;
    const event = await eventService.addSeats(req.params.id, req.body.seats);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
};

const searchEvents = async (req, res, next) => {
  try {
    const events = await eventService.searchEvents(req.query);
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createEvent,
  getUpcomingEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  addSeats,
  searchEvents,
};
