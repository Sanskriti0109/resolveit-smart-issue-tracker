import User from '../models/User.js';
import { AppError, asyncHandler, signToken } from '../utils/helpers.js';

const sendAuth = (res, status, user) =>
  res.status(status).json({ success: true, data: { token: signToken(user._id), user } });

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body ?? {}; // role is never read: new accounts are always "user"
  const user = await User.create({ name, email, password });
  sendAuth(res, 201, user);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw new AppError('Email and password are required', 400);
  }
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  // Same message for wrong email or wrong password, so attackers can't tell which was wrong
  if (!user || !(await user.matchPassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }
  sendAuth(res, 200, user);
});

export const me = (req, res) => res.json({ success: true, data: { user: req.user } });