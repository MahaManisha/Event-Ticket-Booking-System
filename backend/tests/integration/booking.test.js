require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');

let adminToken;
let userToken;
let otherUserToken;
let adminUser;
let normalUser;
let otherUser;

const futureDate = (daysAhead = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString();
};

const pastDate = (daysAgo = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
};

const createEvent = async (overrides = {}) => {
  const payload = {
    eventCode: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: 'Tech Conference 2026',
    description: 'Annual technology conference',
    venue: 'Convention Center',
    category: 'Conference',
    date: futureDate(10),
    ticketPrice: 100,
    totalSeats: 10,
    availableSeats: 10,
    createdBy: adminUser._id,
    ...overrides,
  };
  return Event.create(payload);
};

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration_test_secret_key';
  process.env.JWT_EXPIRES_IN = '1h';

  if (!process.env.TEST_MONGO_URI) {
    throw new Error('TEST_MONGO_URI is required for Booking integration tests');
  }

  await mongoose.connect(process.env.TEST_MONGO_URI);
  if (mongoose.connection.name !== 'eventora_test') {
    await mongoose.disconnect();
    throw new Error(
      `Refusing to run tests on database "${mongoose.connection.name}". Expected "eventora_test".`
    );
  }
}, 30000);

beforeEach(async () => {
  const dbName = mongoose.connection.name;
  if (dbName === 'eventora' || dbName === 'placementpilot') {
    throw new Error(`Refusing destructive cleanup on protected database "${dbName}".`);
  }

  await Booking.deleteMany({});
  await Event.deleteMany({});
  await User.deleteMany({});

  await request(app).post('/api/auth/register').send({
    name: 'Admin User',
    email: 'admin@eventora.test',
    password: 'Password123',
  });
  adminUser = await User.findOneAndUpdate(
    { email: 'admin@eventora.test' },
    { role: 'admin' },
    { new: true }
  );
  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@eventora.test',
    password: 'Password123',
  });
  adminToken = adminLogin.body.token;

  const userReg = await request(app).post('/api/auth/register').send({
    name: 'Normal User',
    email: 'user@eventora.test',
    password: 'Password123',
  });
  userToken = userReg.body.token;
  normalUser = await User.findOne({ email: 'user@eventora.test' });

  const otherReg = await request(app).post('/api/auth/register').send({
    name: 'Other User',
    email: 'other@eventora.test',
    password: 'Password123',
  });
  otherUserToken = otherReg.body.token;
  otherUser = await User.findOne({ email: 'other@eventora.test' });
});

afterAll(async () => {
  const dbName = mongoose.connection.name;
  if (dbName === 'eventora_test') {
    await Booking.deleteMany({});
    await Event.deleteMany({});
    await User.deleteMany({});
  }
  await mongoose.disconnect();
});

describe('Booking Management API (Integration)', () => {
  describe('POST /api/events/:id/book', () => {
    test('successfully books tickets, calculates totalPrice, and reduces availableSeats', async () => {
      const event = await createEvent({ ticketPrice: 75, totalSeats: 20, availableSeats: 20 });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toBeDefined();
      expect(res.body.booking.quantity).toBe(3);
      expect(res.body.booking.totalPrice).toBe(225);
      expect(res.body.booking.status).toBe('confirmed');
      expect(String(res.body.booking.user)).toBe(String(normalUser._id));
      expect(String(res.body.booking.event)).toBe(String(event._id));

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(17);
    });

    test('rejects unauthenticated booking', async () => {
      const event = await createEvent();

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .send({ quantity: 2 });

      expect(res.status).toBe(401);
    });

    test('rejects missing event', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();

      const res = await request(app)
        .post(`/api/events/${nonExistentId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 2 });

      expect(res.status).toBe(404);
    });

    test('rejects invalid event ID', async () => {
      const res = await request(app)
        .post('/api/events/invalid-id/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 2 });

      expect(res.status).toBe(400);
    });

    test('rejects missing or invalid quantity', async () => {
      const event = await createEvent();

      const missingRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({});
      expect(missingRes.status).toBe(400);

      const stringRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 'abc' });
      expect(stringRes.status).toBe(400);
    });

    test('rejects decimal quantity', async () => {
      const event = await createEvent();

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 2.5 });

      expect(res.status).toBe(400);
    });

    test('rejects zero and negative quantity', async () => {
      const event = await createEvent();

      const zeroRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 0 });
      expect(zeroRes.status).toBe(400);

      const negRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: -3 });
      expect(negRes.status).toBe(400);
    });

    test('rejects booking when insufficient seats are available', async () => {
      const event = await createEvent({ totalSeats: 5, availableSeats: 2 });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 3 });

      expect(res.status).toBe(400);
      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(2);
      const bookingsCount = await Booking.countDocuments({});
      expect(bookingsCount).toBe(0);
    });

    test('rejects booking 1 ticket when event has 0 available seats', async () => {
      const event = await createEvent({ totalSeats: 5, availableSeats: 0 });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/insufficient seats/i);

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(0);

      const bookingsCount = await Booking.countDocuments({});
      expect(bookingsCount).toBe(0);
    });

    test('rejects booking for past events', async () => {
      const event = await createEvent({ date: pastDate(2) });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(400);
    });

    test('prevents overselling under concurrent booking attempts', async () => {
      const event = await createEvent({ totalSeats: 5, availableSeats: 5 });

      const requests = Array.from({ length: 5 }, (_, idx) =>
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${idx % 2 === 0 ? userToken : otherUserToken}`)
          .send({ quantity: 2 })
      );

      const responses = await Promise.all(requests);
      const successes = responses.filter((r) => r.status === 201);
      const failures = responses.filter((r) => r.status === 400);

      // 5 seats total, each request wants 2 seats -> at most 2 can succeed (4 seats), 3 must fail
      expect(successes.length).toBe(2);
      expect(failures.length).toBe(3);

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(1);
    });
  });

  describe('GET /api/bookings/me', () => {
    test('returns only the logged-in user bookings with event details', async () => {
      const event1 = await createEvent({ name: 'Concert A', ticketPrice: 50 });
      const event2 = await createEvent({ name: 'Concert B', ticketPrice: 80 });

      await request(app)
        .post(`/api/events/${event1._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 2 });

      await request(app)
        .post(`/api/events/${event2._id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ quantity: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.bookings)).toBe(true);
      expect(res.body.bookings.length).toBe(1);
      expect(res.body.bookings[0].quantity).toBe(2);
      expect(res.body.bookings[0].totalPrice).toBe(100);
      expect(res.body.bookings[0].event).toBeDefined();
      expect(res.body.bookings[0].event.name).toBe('Concert A');
    });

    test('returns empty array when user has no bookings', async () => {
      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toEqual([]);
    });

    test('rejects unauthenticated request', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    test('cancels booking and restores available seats', async () => {
      const event = await createEvent({ totalSeats: 10, availableSeats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 4 });

      const bookingId = bookRes.body.booking._id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(10);
    });

    test('rejects cancellation by non-owner', async () => {
      const event = await createEvent({ totalSeats: 10, availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 2 });

      const bookingId = bookRes.body.booking._id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(cancelRes.status).toBe(403);

      const persistedBooking = await Booking.findById(bookingId);
      expect(persistedBooking.status).toBe('confirmed');

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(8);

      const otherBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherBookingsRes.status).toBe(200);
      expect(otherBookingsRes.body.bookings).toEqual([]);
    });

    test('rejects unknown booking ID', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .post(`/api/bookings/${fakeId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(404);
    });

    test('rejects invalid booking ID format', async () => {
      const res = await request(app)
        .post('/api/bookings/not-an-id/cancel')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
    });

    test('rejects already-cancelled booking and does not restore seats twice', async () => {
      const event = await createEvent({ totalSeats: 10, availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 3 });

      const bookingId = bookRes.body.booking._id;

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(secondCancel.status).toBe(400);

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(10);
    });

    test('rejects cancellation after event has started', async () => {
      const event = await createEvent({ date: futureDate(5), totalSeats: 10, availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 2 });

      const bookingId = bookRes.body.booking._id;

      // Simulate event having started
      await Event.findByIdAndUpdate(event._id, { date: pastDate(1) });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(8);
    });

    test('never allows availableSeats to exceed totalSeats on cancellation', async () => {
      const event = await createEvent({ totalSeats: 5, availableSeats: 5 });
      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 3 });

      const bookingId = bookRes.body.booking._id;

      // Artificially set availableSeats to 4 so restoring 3 would exceed totalSeats (5)
      await Event.findByIdAndUpdate(event._id, { availableSeats: 4 });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(5);
    });

    test('rejects unauthenticated cancellation', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app).post(`/api/bookings/${fakeId}/cancel`);
      expect(res.status).toBe(401);
    });

    test('handles concurrent cancellation requests for the same booking without double-restoring seats', async () => {
      const event = await createEvent({ totalSeats: 10, availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 4 });

      const bookingId = bookRes.body.booking._id;

      const cancelRequests = Array.from({ length: 3 }, () =>
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`)
      );

      const responses = await Promise.all(cancelRequests);
      const successes = responses.filter((r) => r.status === 200);
      const failures = responses.filter((r) => r.status === 400);

      expect(successes.length).toBe(1);
      expect(failures.length).toBe(2);

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(10);
    });

    test('rolls back booking status if seat restoration fails during cancellation', async () => {
      const event = await createEvent({ totalSeats: 10, availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 3 });

      const bookingId = bookRes.body.booking._id;

      const spy = jest
        .spyOn(Event, 'findByIdAndUpdate')
        .mockRejectedValueOnce(new Error('Simulated seat restoration failure'));

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      spy.mockRestore();

      expect(cancelRes.status).toBe(500);

      const persistedBooking = await Booking.findById(bookingId);
      expect(persistedBooking.status).toBe('confirmed');

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(7);
    });
  });

  describe('Transaction rollback on booking creation failure', () => {
    test('rolls back seat decrement if Booking.create fails', async () => {
      const event = await createEvent({ totalSeats: 10, availableSeats: 10 });

      const spy = jest
        .spyOn(Booking, 'create')
        .mockRejectedValueOnce(new Error('Simulated booking persistence failure'));

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 4 });

      spy.mockRestore();

      expect(res.status).toBe(500);

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.availableSeats).toBe(10);

      const bookingsCount = await Booking.countDocuments({});
      expect(bookingsCount).toBe(0);
    });
  });
});
