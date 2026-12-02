const multer = require('multer');
const AppError = require('../utils/AppError');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 }, // 2 MB, one file
}).single('image');

const uploadImage = (req, res, next) => {
  upload(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('Image must be 2 MB or smaller', 413));
      }
      return next(new AppError('Invalid upload. Send one file in a field named "image"', 400));
    }
    if (!req.file) {
      return next(new AppError('No image uploaded. Send it in a field named "image"', 400));
    }
    next();
  });
};

module.exports = { uploadImage };