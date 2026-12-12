require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../../src/models/User');
const { ensureAdminExists } = require('../../src/utils/adminBootstrap');

beforeAll(async () => {
  if (!process.env.TEST_MONGO_URI) {
    throw new Error('TEST_MONGO_URI is required for adminBootstrap tests');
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
    throw new Error(`Refusing cleanup on protected database "${dbName}".`);
  }
  await User.deleteMany({});
  delete process.env.ADMIN_NAME;
  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_PASSWORD;
});

afterAll(async () => {
  if (mongoose.connection.name === 'eventora_test') {
    await User.deleteMany({});
  }
  await mongoose.disconnect();
});

describe('Admin Bootstrap (ensureAdminExists)', () => {
  test('creates an admin account with hashed password when configured admin does not exist', async () => {
    process.env.ADMIN_NAME = 'Default Admin';
    process.env.ADMIN_EMAIL = 'admin@eventora.test';
    process.env.ADMIN_PASSWORD = 'AdminPassword123';

    const result = await ensureAdminExists();
    expect(result.created).toBe(true);

    const admin = await User.findOne({ email: 'admin@eventora.test' }).select('+password');
    expect(admin).toBeDefined();
    expect(admin.name).toBe('Default Admin');
    expect(admin.role).toBe('admin');
    expect(admin.password).not.toBe('AdminPassword123');
    const isMatch = await bcrypt.compare('AdminPassword123', admin.password);
    expect(isMatch).toBe(true);
  });

  test('is idempotent and does not duplicate or reset password on repeated calls', async () => {
    process.env.ADMIN_NAME = 'Default Admin';
    process.env.ADMIN_EMAIL = 'admin@eventora.test';
    process.env.ADMIN_PASSWORD = 'AdminPassword123';

    await ensureAdminExists();
    const firstAdmin = await User.findOne({ email: 'admin@eventora.test' });

    process.env.ADMIN_PASSWORD = 'DifferentPassword999';
    const secondResult = await ensureAdminExists();
    expect(secondResult.created).toBe(false);

    const count = await User.countDocuments({ email: 'admin@eventora.test' });
    expect(count).toBe(1);

    const secondAdmin = await User.findOne({ email: 'admin@eventora.test' });
    expect(secondAdmin.password).toBe(firstAdmin.password);
  });

  test('skips safely when environment variables are missing', async () => {
    const result = await ensureAdminExists();
    expect(result.created).toBe(false);
    expect(result.skipped).toBe(true);
    expect(await User.countDocuments({})).toBe(0);
  });

  test('does not modify unrelated user accounts', async () => {
    const otherUser = await User.create({
      name: 'Regular User',
      email: 'user@eventora.test',
      password: 'UserPass123',
      role: 'user',
    });

    process.env.ADMIN_NAME = 'Default Admin';
    process.env.ADMIN_EMAIL = 'admin@eventora.test';
    process.env.ADMIN_PASSWORD = 'AdminPassword123';

    await ensureAdminExists();

    const reloaded = await User.findById(otherUser._id).select('+password');
    expect(reloaded.role).toBe('user');
    expect(reloaded.password).toBe(otherUser.password);
  });
});
