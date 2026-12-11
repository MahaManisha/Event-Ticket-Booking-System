const jwt = require('jsonwebtoken');
const User = require('../models/User');

const createHttpError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const generateToken = (user) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw createHttpError('JWT_SECRET is not configured', 500);
  }
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw createHttpError('Email is already registered', 409);
  }

  // Always force role to 'user' on public registration
  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role: 'user',
  });

  const token = generateToken(user);
  return { user: user.toJSON(), token };
};

const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw createHttpError('Invalid email or password', 401);
  }

  const token = generateToken(user);
  return { user: user.toJSON(), token };
};

module.exports = {
  generateToken,
  registerUser,
  loginUser,
};
