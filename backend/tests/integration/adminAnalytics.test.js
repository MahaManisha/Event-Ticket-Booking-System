require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');

let adminToken;
let userToken;
let adminUser;
let customer1;
let customer2;

const futureDate = (daysAhead = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString();
};

const pastDate = (daysAgo = 5) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
};

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration_test_secret_key';
  process.env.JWT_EXPIRES_IN = '1h';

  if (!process.env.TEST_MONGO_URI) {
    throw new Error('TEST_MONGO_URI is required for Admin Analytics integration tests');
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

  const reg1 = await request(app).post('/api/auth/register').send({
    name: 'Alice Customer',
    email: 'alice@eventora.test',
    password: 'Password123',
  });
  userToken = reg1.body.token;
  customer1 = reg1.body.user;

  const reg2 = await request(app).post('/api/auth/register').send({
    name: 'Bob Customer',
    email: 'bob@eventora.test',
    password: 'Password123',
  });
  customer2 = reg2.body.user;
});

afterAll(async () => {
  if (mongoose.connection.name === 'eventora_test') {
    await Booking.deleteMany({});
    await Event.deleteMany({});
    await User.deleteMany({});
  }
  await mongoose.disconnect();
});

describe('Admin Analytics & Booking Overview API (Integration)', () => {
  describe('Authorization', () => {
    test('rejects unauthenticated requests with 401', async () => {
      const res1 = await request(app).get('/api/admin/analytics/dashboard');
      expect(res1.status).toBe(401);

      const fakeId = new mongoose.Types.ObjectId();
      const res2 = await request(app).get(`/api/admin/events/${fakeId}/bookings`);
      expect(res2.status).toBe(401);
    });

    test('rejects normal customer requests with 403', async () => {
      const res1 = await request(app)
        .get('/api/admin/analytics/dashboard')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res1.status).toBe(403);

      const fakeId = new mongoose.Types.ObjectId();
      const res2 = await request(app)
        .get(`/api/admin/events/${fakeId}/bookings`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res2.status).toBe(403);
    });
  });

  describe('GET /api/admin/analytics/dashboard', () => {
    test('returns accurate KPIs excluding admins from registeredUsers and counting confirmed/cancelled bookings properly', async () => {
      const event1 = await Event.create({
        eventCode: 'EVT-A1',
        name: 'Jazz Concert',
        description: 'Live jazz',
        venue: 'Main Hall',
        category: 'Concert',
        date: futureDate(10),
        ticketPrice: 50,
        totalSeats: 100,
        availableSeats: 95,
        createdBy: adminUser._id,
      });

      const event2 = await Event.create({
        eventCode: 'EVT-A2',
        name: 'Past Workshop',
        description: 'Old workshop',
        venue: 'Room B',
        category: 'Workshop',
        date: pastDate(3),
        ticketPrice: 20,
        totalSeats: 40,
        availableSeats: 40,
        createdBy: adminUser._id,
      });

      await Booking.create([
        {
          user: customer1._id,
          event: event1._id,
          quantity: 3,
          totalPrice: 150,
          status: 'confirmed',
        },
        {
          user: customer2._id,
          event: event1._id,
          quantity: 2,
          totalPrice: 100,
          status: 'confirmed',
        },
        {
          user: customer1._id,
          event: event1._id,
          quantity: 4,
          totalPrice: 200,
          status: 'cancelled',
        },
      ]);

      const res = await request(app)
        .get('/api/admin/analytics/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.stats).toEqual({
        totalEvents: 2,
        upcomingEvents: 1,
        registeredUsers: 2, // excludes adminUser
        totalBookings: 3, // confirmed + cancelled
        confirmedBookings: 2,
        totalCapacity: 140,
        availableSeats: 135,
      });

      const evt1Overview = res.body.eventOverview.find((e) => e.eventCode === 'EVT-A1');
      expect(evt1Overview).toEqual(
        expect.objectContaining({
          name: 'Jazz Concert',
          eventCode: 'EVT-A1',
          category: 'Concert',
          totalBookings: 3,
          confirmedBookings: 2,
          cancelledBookings: 1,
          confirmedTicketsBooked: 5, // 3 + 2, excludes 4 cancelled
          availableSeats: 95,
        })
      );

      const evt2Overview = res.body.eventOverview.find((e) => e.eventCode === 'EVT-A2');
      expect(evt2Overview).toEqual(
        expect.objectContaining({
          totalBookings: 0,
          confirmedBookings: 0,
          cancelledBookings: 0,
          confirmedTicketsBooked: 0,
        })
      );
    });
  });

  describe('GET /api/admin/events/:id/bookings', () => {
    test('returns customer booking details for selected event without sensitive fields', async () => {
      const event = await Event.create({
        eventCode: 'EVT-B1',
        name: 'Tech Conf',
        description: 'Annual conf',
        venue: 'Center',
        category: 'Conference',
        date: futureDate(12),
        ticketPrice: 100,
        totalSeats: 200,
        availableSeats: 198,
        createdBy: adminUser._id,
      });

      await Booking.create({
        user: customer1._id,
        event: event._id,
        quantity: 2,
        totalPrice: 200,
        status: 'confirmed',
      });

      const res = await request(app)
        .get(`/api/admin/events/${event._id}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe('Tech Conf');
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toEqual(
        expect.objectContaining({
          customerName: 'Alice Customer',
          customerEmail: 'alice@eventora.test',
          quantity: 2,
          totalPrice: 200,
          status: 'confirmed',
        })
      );
      expect(res.body.bookings[0].bookingReference).toBeDefined();
      expect(res.body.bookings[0].password).toBeUndefined();
    });

    test('returns empty array when event has no bookings', async () => {
      const event = await Event.create({
        eventCode: 'EVT-EMPTY',
        name: 'Empty Event',
        description: 'No bookings yet',
        venue: 'Hall',
        category: 'Other',
        date: futureDate(5),
        ticketPrice: 10,
        totalSeats: 50,
        availableSeats: 50,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .get(`/api/admin/events/${event._id}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toEqual([]);
    });

    test('returns 400 for invalid event ID and 404 for nonexistent event', async () => {
      const badRes = await request(app)
        .get('/api/admin/events/invalid-id/bookings')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(badRes.status).toBe(400);

      const fakeId = new mongoose.Types.ObjectId();
      const notFoundRes = await request(app)
        .get(`/api/admin/events/${fakeId}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(notFoundRes.status).toBe(404);
    });
  });

  describe('GET /api/admin/users', () => {
    test('rejects unauthenticated (401) and normal customer (403) requests', async () => {
      const res401 = await request(app).get('/api/admin/users');
      expect(res401.status).toBe(401);

      const res403 = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res403.status).toBe(403);
    });

    test('lists customer accounts excluding admins with accurate booking counts and no sensitive fields', async () => {
      const event = await Event.create({
        eventCode: 'EVT-U1',
        name: 'User Test Event',
        description: 'Desc',
        venue: 'Hall',
        category: 'Concert',
        date: futureDate(5),
        ticketPrice: 50,
        totalSeats: 100,
        availableSeats: 95,
        createdBy: adminUser._id,
      });

      await Booking.create([
        { user: customer1._id, event: event._id, quantity: 2, totalPrice: 100, status: 'confirmed' },
        { user: customer1._id, event: event._id, quantity: 1, totalPrice: 50, status: 'cancelled' },
      ]);

      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.users).toHaveLength(2); // Alice and Bob, excluding Admin
      const alice = res.body.users.find((u) => u.email === 'alice@eventora.test');
      expect(alice).toEqual(
        expect.objectContaining({
          name: 'Alice Customer',
          email: 'alice@eventora.test',
          totalBookings: 2,
          confirmedBookings: 1,
          cancelledBookings: 1,
        })
      );
      expect(alice.password).toBeUndefined();
    });
  });

  describe('GET /api/admin/users/:id/bookings', () => {
    test('returns all bookings for a customer across events and handles empty/invalid/404', async () => {
      const event = await Event.create({
        eventCode: 'EVT-UB1',
        name: 'Customer History Event',
        description: 'Desc',
        venue: 'Arena',
        category: 'Sports',
        date: futureDate(7),
        ticketPrice: 40,
        totalSeats: 100,
        availableSeats: 98,
        createdBy: adminUser._id,
      });

      await Booking.create({
        user: customer1._id,
        event: event._id,
        quantity: 2,
        totalPrice: 80,
        status: 'confirmed',
      });

      const res = await request(app)
        .get(`/api/admin/users/${customer1._id}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.customer.email).toBe('alice@eventora.test');
      expect(res.body.customer.password).toBeUndefined();
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toEqual(
        expect.objectContaining({
          eventName: 'Customer History Event',
          eventCode: 'EVT-UB1',
          quantity: 2,
          totalPrice: 80,
          status: 'confirmed',
        })
      );

      const emptyRes = await request(app)
        .get(`/api/admin/users/${customer2._id}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(emptyRes.status).toBe(200);
      expect(emptyRes.body.bookings).toEqual([]);

      const badRes = await request(app)
        .get('/api/admin/users/bad-id/bookings')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(badRes.status).toBe(400);

      const fakeId = new mongoose.Types.ObjectId();
      const notFoundRes = await request(app)
        .get(`/api/admin/users/${fakeId}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(notFoundRes.status).toBe(404);
    });
  });
});
