require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const promoteToAdmin = async (email) => {
  if (!email) {
    console.error('Usage: node src/utils/promoteAdmin.js <user-email>');
    process.exit(1);
  }

  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('Error: MONGODB_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOneAndUpdate(
      { email: normalizedEmail },
      { role: 'admin' },
      { new: true }
    );

    if (!user) {
      console.error(`User with email "${normalizedEmail}" not found.`);
      process.exitCode = 1;
    } else {
      console.log(`Successfully promoted ${user.email} to admin.`);
    }
  } catch (err) {
    console.error('Failed to promote user:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

promoteToAdmin(process.argv[2]);
