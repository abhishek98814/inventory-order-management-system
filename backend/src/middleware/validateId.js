const AppError = require('../utils/AppError');

const MAX_INT = 2147483647;

const validateId = (req, res, next, value) => {
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > MAX_INT) {
    return next(new AppError('Invalid id', 400));
  }
  next();
};

module.exports = validateId;
