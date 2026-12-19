const errorMiddleware = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.name === 'CastError' || err.name === 'ValidationError') {
    statusCode = 400;
    message = err.name === 'CastError' ? 'Invalid resource identifier' : err.message;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'A record with that value already exists';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired token';
  }

  res.status(statusCode).json({ success: false, message });
};

module.exports = errorMiddleware;
