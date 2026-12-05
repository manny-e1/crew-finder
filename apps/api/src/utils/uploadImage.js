import multer from 'multer';
import cloudinaryV2 from '../config/cloudinary.js';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import { ErrorResponse } from './errorResponse.js';

const storage = new CloudinaryStorage({
  cloudinary: cloudinaryV2,
  folder: 'crew finder',
  allowedFormats: ['jpg', 'png', 'jpeg'],
  transformation: [
    {
      width: 500,
      height: 500,
      crop: 'limit',
    },
  ],
});

const upload = multer({
  storage,
  limits: {
    files: 11,
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    const extension = file.originalname.split('.').pop()?.toLowerCase();
    const allowedTypes = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
    };

    if (!allowedTypes[extension] || allowedTypes[extension] !== file.mimetype) {
      return callback(new ErrorResponse('Only JPG and PNG images are allowed', 400));
    }

    return callback(null, true);
  },
});

export default upload;
