import multer from 'multer';
import type { NextFunction, Request } from 'express';
import { randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import os from 'os';
import cloudinaryV2 from '../config/cloudinary.js';
import { ErrorResponse } from './errorResponse.js';

const uploadParser = multer({
  storage: multer.diskStorage({
    destination: (req, file, callback) => callback(null, os.tmpdir()),
    filename: (req, file, callback) =>
      callback(null, randomBytes(16).toString('hex')),
  }),
  limits: {
    files: 11,
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    const extension = file.originalname.split('.').pop()?.toLowerCase();
    const allowedTypes: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
    };

    if (!extension || !allowedTypes[extension] || allowedTypes[extension] !== file.mimetype) {
      return callback(new ErrorResponse('Only JPG and PNG images are allowed', 400));
    }

    return callback(null, true);
  },
});

type UploadedImage = Express.Multer.File & {
  tempPath: string;
  cloudinaryPublicId?: string;
};

async function hasValidImageSignature(file: UploadedImage) {
  const handle = await fs.open(file.tempPath, 'r');
  const bytes = Buffer.alloc(8);
  let bytesRead;
  try {
    ({ bytesRead } = await handle.read(bytes, 0, bytes.length, 0));
  } finally {
    await handle.close();
  }

  if (file.mimetype === 'image/jpeg') {
    return (
      bytesRead >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }
  if (file.mimetype === 'image/png') {
    return (
      bytesRead >= 8 &&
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

function uploadToCloudinary(file: UploadedImage) {
  return cloudinaryV2.uploader
    .upload(file.tempPath, {
      folder: 'crew finder',
      resource_type: 'image',
      transformation: [{ width: 500, height: 500, crop: 'limit' }],
    })
    .then((result) => {
      if (!result?.secure_url || !result?.public_id) {
        throw new Error('Image upload did not return a Cloudinary URL');
      }
      file.path = result.secure_url;
      file.cloudinaryPublicId = result.public_id;
    });
}

async function uploadVerifiedImages(req: Request, next: NextFunction) {
  const files = Object.values(
    (req.files || {}) as Record<string, UploadedImage[]>
  ).flat();
  files.forEach((file) => {
    file.tempPath = file.path;
  });
  const uploadedFiles: UploadedImage[] = [];
  let uploadError;
  try {
    for (const file of files) {
      if (!(await hasValidImageSignature(file))) {
        throw new ErrorResponse(
          'The uploaded file is not a valid JPG or PNG image',
          400
        );
      }
    }
    for (const file of files) {
      await uploadToCloudinary(file);
      uploadedFiles.push(file);
    }
  } catch (error) {
    uploadError = error;
    await Promise.all(
      uploadedFiles.map((file) =>
        Promise.resolve()
          .then(() =>
            file.cloudinaryPublicId
              ? cloudinaryV2.uploader.destroy(file.cloudinaryPublicId)
              : undefined
          )
          .catch(() => undefined)
      )
    );
  }
  await Promise.all(
    files.map((file) => fs.unlink(file.tempPath).catch(() => undefined))
  );
  return uploadError ? next(uploadError) : next();
}

const upload = {
  fields: (fields: Array<{ name: string; maxCount?: number }>) =>
    (req: Request, res, next: NextFunction) => {
    uploadParser.fields(fields)(req, res, (error) => {
      if (error) return next(error);
      return uploadVerifiedImages(req, next).catch(next);
    });
  },
};

export default upload;
