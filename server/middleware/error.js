import { AppError } from '../utils/helpers.js';

export const notFound = (req, res, next) =>
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

export const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message;

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path === '_id' ? 'id' : err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    message = 'Email is already registered';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Invalid or expired token';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON in request body';
  } else if (!err.statusCode) {
    console.error(err); // full details only in the server console
    status = 500;
    message = 'Something went wrong on the server';
  }

  res.status(status).json({ success: false, message });
};