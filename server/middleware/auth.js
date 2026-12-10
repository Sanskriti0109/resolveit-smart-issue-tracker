import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/helpers.js';

// Must be logged in: reads "Authorization: Bearer <token>"
export const protect = asyncHandler(async (req, res, next) => {
  const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
  const token = match?.[1];
  if (!token) throw new AppError('Authentication required', 401);

  const { id } = jwt.verify(token, process.env.JWT_SECRET); // throws if invalid or expired
  const user = await User.findById(id);
  if (!user) throw new AppError('User no longer exists', 401);

  req.user = user;
  next();
});

// Must be an admin (always used after protect)
export const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return next(new AppError('Admin access required', 403));
  next();
};