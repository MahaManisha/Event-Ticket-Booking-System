require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const User = require('../../src/models/User');

let mongoServer;

beforeAll(async () => {
  process.env.JWT_SECRET = 'integration_test_secret_key';
  process.env.JWT_EXPIRES_IN = '1h';
  if (process.env.TEST_MONGO_URI) {
    await mongoose.connect(process.env.TEST_MONGO_URI);
    if (mongoose.connection.name !== 'eventora_test') {
      await mongoose.disconnect();
      throw new Error(
        `Refusing to run tests on database "${mongoose.connection.name}". Expected "eventora_test".`
      );
    }
  } else {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }
}, 30000);

afterEach(async () => {
  const dbName = mongoose.connection.name;
  if (dbName === 'eventora' || dbName === 'placementpilot') {
    throw new Error(`Refusing destructive cleanup on protected database "${dbName}".`);
  }
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Authentication & Authorization API (Integration)', () => {
  describe('POST /api/auth/register', () => {
    test('registers a new user, hashes password, and defaults role to user', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test User',
        email: 'Test@Example.com',
        password: 'SecurePass123',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeDefined();
      expect(res.body.user).toEqual(
        expect.objectContaining({
          name: 'Test User',
          email: 'test@example.com',
          role: 'user',
        })
      );
      expect(res.body.user.password).toBeUndefined();

      const dbUser = await User.findOne({ email: 'test@example.com' }).select('+password');
      expect(dbUser).not.toBeNull();
      expect(dbUser.password).not.toBe('SecurePass123');
      expect(dbUser.password.startsWith('$2')).toBe(true);
    });

    test('prevents public registration from assigning admin role', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'SecurePass123',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    test('rejects missing required fields', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'missing@example.com',
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBeDefined();
    });

    test('rejects invalid email format', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Bad Email',
        email: 'not-an-email',
        password: 'SecurePass123',
      });

      expect(res.status).toBe(400);
    });

    test('rejects duplicate email addresses', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'dup@example.com',
        password: 'SecurePass123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'dup@example.com',
        password: 'SecurePass123',
      });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already exists|registered/i);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login@example.com',
        password: 'SecurePass123',
      });
    });

    test('logs in with valid credentials and returns JWT + safe user', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'SecurePass123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user).toEqual(
        expect.objectContaining({
          email: 'login@example.com',
          role: 'user',
        })
      );
      expect(res.body.user.password).toBeUndefined();
    });

    test('rejects incorrect password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'WrongPassword123',
      });

      expect(res.status).toBe(401);
      expect(res.body.token).toBeUndefined();
    });

    test('rejects unknown email', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'SecurePass123',
      });

      expect(res.status).toBe(401);
      expect(res.body.token).toBeUndefined();
    });
  });

  describe('GET /api/auth/me', () => {
    test('returns authenticated user profile for valid JWT', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Me User',
        email: 'me@example.com',
        password: 'SecurePass123',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${regRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toEqual(
        expect.objectContaining({
          name: 'Me User',
          email: 'me@example.com',
          role: 'user',
        })
      );
      expect(res.body.user.password).toBeUndefined();
    });

    test('returns 401 when JWT is missing', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    test('returns 401 when JWT is invalid', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here');
      expect(res.status).toBe(401);
    });

    test('returns 401 when JWT is expired', async () => {
      const expiredToken = jwt.sign(
        { id: new mongoose.Types.ObjectId().toString(), role: 'user' },
        process.env.JWT_SECRET,
        { expiresIn: '-1s' }
      );

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(res.status).toBe(401);
    });
  });

  describe('Role-Based Authorization (Admin)', () => {
    test('denies normal user access to admin-only route', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Normal User',
        email: 'normal@example.com',
        password: 'SecurePass123',
      });

      const res = await request(app)
        .get('/api/auth/admin-check')
        .set('Authorization', `Bearer ${regRes.body.token}`);

      expect(res.status).toBe(403);
    });

    test('allows admin user access to admin-only route', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'SecurePass123',
      });

      await User.findOneAndUpdate({ email: 'admin@example.com' }, { role: 'admin' });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'admin@example.com',
        password: 'SecurePass123',
      });

      const res = await request(app)
        .get('/api/auth/admin-check')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/admin/i);
    });
  });
});
