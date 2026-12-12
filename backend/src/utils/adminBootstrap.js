const User = require('../models/User');

/**
 * Idempotently ensures the configured default admin account exists.
 * Reads ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD from process.env.
 * Never logs passwords or resets an existing admin's password.
 */
const ensureAdminExists = async () => {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    console.warn('Admin bootstrap skipped: ADMIN_NAME, ADMIN_EMAIL, or ADMIN_PASSWORD not set.');
    return { created: false, skipped: true };
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return { created: false, skipped: false };
  }

  await User.create({
    name,
    email,
    password,
    role: 'admin',
  });

  console.log(`Default admin account created for ${email}`);
  return { created: true, skipped: false };
};

module.exports = { ensureAdminExists };
