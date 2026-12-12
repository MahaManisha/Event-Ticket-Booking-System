require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');

let adminToken;
let userToken;
let adminUser;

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

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration_test_secret_key';
  process.env.JWT_EXPIRES_IN = '1h';

  if (!process.env.TEST_MONGO_URI) {
    throw new Error('TEST_MONGO_URI is required for Event integration tests');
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
  await User.deleteMany({});
  await Event.deleteMany({});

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
});

afterAll(async () => {
  const dbName = mongoose.connection.name;
  if (dbName === 'eventora_test') {
    await User.deleteMany({});
    await Event.deleteMany({});
  }
  await mongoose.disconnect();
});

const validEventPayload = (overrides = {}) => ({
  eventCode: 'EVT-1001',
  name: 'Summer Rock Fest',
  description: 'Live rock concert under the stars',
  venue: 'Grand Arena',
  category: 'Concert',
  date: futureDate(15),
  ticketPrice: 75,
  totalSeats: 200,
  imageUrl: 'https://example.com/rock.jpg',
  ...overrides,
});

describe('Event Management API (Integration)', () => {
  describe('POST /api/events', () => {
    test('allows admin to create an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload());

      expect(res.status).toBe(201);
      expect(res.body.event).toEqual(
        expect.objectContaining({
          eventCode: 'EVT-1001',
          name: 'Summer Rock Fest',
          totalSeats: 200,
          availableSeats: 200,
          createdBy: adminUser._id.toString(),
        })
      );
    });

    test('forbids normal user from creating an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validEventPayload());

      expect(res.status).toBe(403);
    });

    test('rejects missing required fields', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Incomplete Event' });

      expect(res.status).toBe(400);
    });

    test('rejects invalid event date', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ date: 'not-a-date' }));

      expect(res.status).toBe(400);
    });

    test('rejects negative ticket price', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ ticketPrice: -10 }));

      expect(res.status).toBe(400);
    });

    test('rejects invalid seat count', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ totalSeats: 0 }));

      expect(res.status).toBe(400);
    });

    test('rejects duplicate eventCode', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload());

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload({ name: 'Another Event' }));

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/eventCode|already exists/i);
    });
  });

  describe('GET /api/events', () => {
    test('returns upcoming events and excludes past events', async () => {
      await Event.create([
        {
          ...validEventPayload({ eventCode: 'EVT-PAST', date: pastDate(5) }),
          availableSeats: 200,
          createdBy: adminUser._id,
        },
        {
          ...validEventPayload({ eventCode: 'EVT-FUTURE', date: futureDate(5) }),
          availableSeats: 200,
          createdBy: adminUser._id,
        },
      ]);

      const res = await request(app).get('/api/events');
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('EVT-FUTURE');
    });

    test('handles empty event collection', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(200);
      expect(res.body.events).toEqual([]);
    });
  });

  describe('GET /api/events/:id', () => {
    test('returns event details for valid ID', async () => {
      const created = await Event.create({
        ...validEventPayload(),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app).get(`/api/events/${created._id}`);
      expect(res.status).toBe(200);
      expect(res.body.event.eventCode).toBe('EVT-1001');
    });

    test('returns 404 for nonexistent event ID', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app).get(`/api/events/${fakeId}`);
      expect(res.status).toBe(404);
    });

    test('returns 400 for invalid event ID format', async () => {
      const res = await request(app).get('/api/events/invalid-id-123');
      expect(res.status).toBe(400);
    });

    test('increases totalSeats and adjusts availableSeats while preserving bookedSeats', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAP-101',
          name: 'Capacity Event',
          description: 'Test capacity',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 200,
        });

      const eventId = created.body.event._id;
      await Event.findByIdAndUpdate(eventId, { availableSeats: 120 }); // 80 booked

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 250 });

      expect(res.status).toBe(200);
      expect(res.body.event.totalSeats).toBe(250);
      expect(res.body.event.availableSeats).toBe(170);
    });

    test('decreases totalSeats and adjusts availableSeats while preserving bookedSeats', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAP-102',
          name: 'Capacity Event 2',
          description: 'Test capacity',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 200,
        });

      const eventId = created.body.event._id;
      await Event.findByIdAndUpdate(eventId, { availableSeats: 120 }); // 80 booked

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 150 });

      expect(res.status).toBe(200);
      expect(res.body.event.totalSeats).toBe(150);
      expect(res.body.event.availableSeats).toBe(70);
    });

    test('rejects reducing totalSeats below bookedSeats', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAP-103',
          name: 'Capacity Event 3',
          description: 'Test capacity',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 200,
        });

      const eventId = created.body.event._id;
      await Event.findByIdAndUpdate(eventId, { availableSeats: 120 }); // 80 booked

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 70 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/booked/i);

      const unchanged = await Event.findById(eventId);
      expect(unchanged.totalSeats).toBe(200);
      expect(unchanged.availableSeats).toBe(120);
    });

    test('rejects zero, negative, and decimal totalSeats on update', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAP-104',
          name: 'Capacity Event 4',
          description: 'Test capacity',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 50,
        });

      const eventId = created.body.event._id;

      for (const badSeats of [0, -10, 12.5]) {
        const res = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ totalSeats: badSeats });
        expect(res.status).toBe(400);
      }
    });
  });

  describe('PUT /api/events/:id', () => {
    test('allows admin to update event', async () => {
      const created = await Event.create({
        ...validEventPayload(),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .put(`/api/events/${created._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Rock Fest', ticketPrice: 90 });

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe('Updated Rock Fest');
      expect(res.body.event.ticketPrice).toBe(90);
    });

    test('forbids normal user from updating event', async () => {
      const created = await Event.create({
        ...validEventPayload(),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .put(`/api/events/${created._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });

      expect(res.status).toBe(403);
    });

    test('rejects updating eventCode to a duplicate code', async () => {
      await Event.create({
        ...validEventPayload({ eventCode: 'EVT-A' }),
        availableSeats: 200,
        createdBy: adminUser._id,
      });
      const second = await Event.create({
        ...validEventPayload({ eventCode: 'EVT-B' }),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .put(`/api/events/${second._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-A' });

      expect(res.status).toBe(409);
    });

    test('rejects invalid update data', async () => {
      const created = await Event.create({
        ...validEventPayload(),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .put(`/api/events/${created._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: -5 });

      expect(res.status).toBe(400);
    });

    test('increases totalSeats and adjusts availableSeats while preserving bookedSeats', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAP-101',
          name: 'Capacity Event',
          description: 'Test capacity',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 200,
        });

      const eventId = created.body.event._id;
      await Event.findByIdAndUpdate(eventId, { availableSeats: 120 }); // 80 booked

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 250 });

      expect(res.status).toBe(200);
      expect(res.body.event.totalSeats).toBe(250);
      expect(res.body.event.availableSeats).toBe(170);
    });

    test('decreases totalSeats and adjusts availableSeats while preserving bookedSeats', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAP-102',
          name: 'Capacity Event 2',
          description: 'Test capacity',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 200,
        });

      const eventId = created.body.event._id;
      await Event.findByIdAndUpdate(eventId, { availableSeats: 120 }); // 80 booked

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 150 });

      expect(res.status).toBe(200);
      expect(res.body.event.totalSeats).toBe(150);
      expect(res.body.event.availableSeats).toBe(70);
    });

    test('rejects reducing totalSeats below bookedSeats', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAP-103',
          name: 'Capacity Event 3',
          description: 'Test capacity',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 200,
        });

      const eventId = created.body.event._id;
      await Event.findByIdAndUpdate(eventId, { availableSeats: 120 }); // 80 booked

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 70 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/booked/i);

      const unchanged = await Event.findById(eventId);
      expect(unchanged.totalSeats).toBe(200);
      expect(unchanged.availableSeats).toBe(120);
    });

    test('rejects zero, negative, and decimal totalSeats on update', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAP-104',
          name: 'Capacity Event 4',
          description: 'Test capacity',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 50,
        });

      const eventId = created.body.event._id;

      for (const badSeats of [0, -10, 12.5]) {
        const res = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ totalSeats: badSeats });
        expect(res.status).toBe(400);
      }
    });
  });

  describe('DELETE /api/events/:id', () => {
    test('allows admin to delete event', async () => {
      const created = await Event.create({
        ...validEventPayload(),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .delete(`/api/events/${created._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const found = await Event.findById(created._id);
      expect(found).toBeNull();
    });

    test('forbids normal user from deleting event', async () => {
      const created = await Event.create({
        ...validEventPayload(),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .delete(`/api/events/${created._id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });

    test('returns 404 when deleting nonexistent event', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .delete(`/api/events/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });

    test('rejects deleting an event that has existing bookings', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BOOKED-EVT-1',
          name: 'Booked Event',
          description: 'Has bookings',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 20,
        });

      const eventId = created.body.event._id;

      await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 2 });

      const delRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(400);
      expect(delRes.body.message).toMatch(/existing bookings/i);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    test('increases totalSeats and availableSeats while preserving booked seats', async () => {
      const created = await Event.create({
        ...validEventPayload({ totalSeats: 100 }),
        availableSeats: 80, // 20 already booked
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .post(`/api/events/${created._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.totalSeats).toBe(150);
      expect(res.body.event.availableSeats).toBe(130);
    });

    test('rejects zero or negative seats', async () => {
      const created = await Event.create({
        ...validEventPayload(),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .post(`/api/events/${created._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });

      expect(res.status).toBe(400);
    });

    test('rejects decimal seat values', async () => {
      const created = await Event.create({
        ...validEventPayload(),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .post(`/api/events/${created._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 12.5 });

      expect(res.status).toBe(400);
    });

    test('forbids normal user from adding seats', async () => {
      const created = await Event.create({
        ...validEventPayload(),
        availableSeats: 200,
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .post(`/api/events/${created._id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 25 });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await Event.create([
        {
          ...validEventPayload({
            eventCode: 'EVT-S1',
            name: 'Jazz Night',
            venue: 'Blue Note Hall',
            category: 'Concert',
            date: futureDate(5),
            ticketPrice: 50,
          }),
          availableSeats: 100,
          createdBy: adminUser._id,
        },
        {
          ...validEventPayload({
            eventCode: 'EVT-S2',
            name: 'Tech Summit',
            venue: 'Convention Center',
            category: 'Conference',
            date: futureDate(20),
            ticketPrice: 150,
          }),
          availableSeats: 300,
          createdBy: adminUser._id,
        },
        {
          ...validEventPayload({
            eventCode: 'EVT-S3',
            name: 'City Marathon',
            venue: 'Central Park',
            category: 'Sports',
            date: futureDate(30),
            ticketPrice: 30,
          }),
          availableSeats: 500,
          createdBy: adminUser._id,
        },
      ]);
    });

    test('searches by event name', async () => {
      const res = await request(app).get('/api/events/search?name=Jazz');
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('EVT-S1');
    });

    test('searches by venue', async () => {
      const res = await request(app).get('/api/events/search?venue=Convention');
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('EVT-S2');
    });

    test('filters by category', async () => {
      const res = await request(app).get('/api/events/search?category=Sports');
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('EVT-S3');
    });

    test('filters by date range', async () => {
      const start = futureDate(10);
      const end = futureDate(25);
      const res = await request(app).get(`/api/events/search?startDate=${start}&endDate=${end}`);
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('EVT-S2');
    });

    test('filters by price range', async () => {
      const res = await request(app).get('/api/events/search?minPrice=40&maxPrice=100');
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('EVT-S1');
    });

    test('combines multiple filters', async () => {
      const res = await request(app).get(
        '/api/events/search?category=Conference&minPrice=100&venue=Convention'
      );
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('EVT-S2');
    });
  });

  describe('Admin-only authorization (401 unauthenticated)', () => {
    test('rejects unauthenticated requests to all admin event endpoints', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'AUTH-CHK-1',
          name: 'Auth Check Event',
          description: 'Protected',
          venue: 'Main Hall',
          category: 'Concert',
          date: futureDate(10),
          ticketPrice: 50,
          totalSeats: 20,
        });
      const eventId = created.body.event._id;

      const postRes = await request(app).post('/api/events').send({ name: 'Unauth' });
      expect(postRes.status).toBe(401);

      const putRes = await request(app).put(`/api/events/${eventId}`).send({ name: 'Unauth' });
      expect(putRes.status).toBe(401);

      const delRes = await request(app).delete(`/api/events/${eventId}`);
      expect(delRes.status).toBe(401);

      const seatsRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .send({ seats: 5 });
      expect(seatsRes.status).toBe(401);

      const unchanged = await Event.findById(eventId);
      expect(unchanged.name).toBe('Auth Check Event');
      expect(unchanged.totalSeats).toBe(20);
    });
  });
});
