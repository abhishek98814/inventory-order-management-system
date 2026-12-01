const AppError = require('../utils/AppError');

// Runs when no route matched the URL
const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message;

  if (err.code === '23505') {          // unique violation (duplicate email/sku)
    statusCode = 409;
    message = 'A record with this value already exists';
  } else if (err.code === '23514') {   // check constraint (e.g. negative stock)
    statusCode = 409;
    message = 'Request violates a data constraint';
  } else if (err.code === '23503') {   // foreign key violation
    statusCode = 400;
    message = 'Referenced record does not exist';
  } else if (err.code === '22P02') {   // invalid input syntax (e.g. id = "abc")
    statusCode = 400;
    message = 'Invalid input';
  }

  // Unexpected bug: log it privately, show the client a generic message
  if (statusCode === 500 && !err.isOperational) {
    console.error(err);
    message = 'Internal server error';
  }

  res.status(statusCode).json({
    status: 'error',
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };