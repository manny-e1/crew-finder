import multer from 'multer';
import { Readable } from 'stream';
import cloudinaryV2 from '../config/cloudinary.js';
import { ErrorResponse } from './errorResponse.js';

const uploadParser = multer({
  storage: multer.memoryStorage(),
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

function hasValidImageSignature(file) {
  const bytes = file.buffer;
  if (file.mimetype === 'image/jpeg') {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }
  if (file.mimetype === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  return false;
}

function uploadToCloudinary(file) {
  return new Promise((resolve, reject) => {
    const cloudinaryStream = cloudinaryV2.uploader.upload_stream(
      {
        folder: 'crew finder',
        resource_type: 'image',
        transformation: [{ width: 500, height: 500, crop: 'limit' }],
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url || !result?.public_id) {
          return reject(new Error('Image upload did not return a Cloudinary URL'));
        }
        file.path = result.secure_url;
        file.cloudinaryPublicId = result.public_id;
        resolve();
      }
    );
    cloudinaryStream.on('error', reject);

    Readable.from([file.buffer]).pipe(cloudinaryStream);
  });
}

async function uploadVerifiedImages(req, next) {
  const files = Object.values(req.files || {}).flat();
  if (files.some((file) => !hasValidImageSignature(file))) {
    return next(
      new ErrorResponse('The uploaded file is not a valid JPG or PNG image', 400)
    );
  }

  const uploadedFiles = [];
  try {
    for (const file of files) {
      await uploadToCloudinary(file);
      uploadedFiles.push(file);
    }
    return next();
  } catch (error) {
    await Promise.all(
      uploadedFiles.map((file) =>
        Promise.resolve()
          .then(() => cloudinaryV2.uploader.destroy(file.cloudinaryPublicId))
          .catch(() => undefined)
      )
    );
    return next(error);
  }
}

const upload = {
  fields: (fields) => (req, res, next) => {
    uploadParser.fields(fields)(req, res, (error) => {
      if (error) return next(error);
      return uploadVerifiedImages(req, next).catch(next);
    });
  },
};

export default upload;
