import { ApiError } from '../utils/ApiError.js';

const errorHandler = (err, req, res, next) => {
  console.error(err);

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Joi validation error
  if (err.isJoi) {
    return res.status(400).json({ error: 'Validation failed', details: err.details });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Duplicate field value' });
  }

  // Default
  return res.status(500).json({ error: 'Internal Server Error' });
};

export default errorHandler;
