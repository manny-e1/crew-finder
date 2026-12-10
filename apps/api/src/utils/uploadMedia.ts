import multer from 'multer';
import type { NextFunction, Request, Response } from 'express';
import { randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import os from 'os';
import cloudinaryV2 from '../config/cloudinary.js';
import { ErrorResponse } from './errorResponse.js';

export type MediaCategory = 'video' | 'audio';

export interface StoredMedia {
  url: string;
  publicId: string;
  thumbnailUrl?: string;
  durationSec?: number;
  bytes?: number;
  format?: string;
}

export interface MediaStore {
  upload: (filePath: string) => Promise<StoredMedia>;
  destroy: (publicId: string) => Promise<unknown>;
}

export interface ReceivedMedia extends StoredMedia {
  format: string;
  bytes: number;
}

const MEDIA_FOLDER = 'crew finder/media';

const rules: Record<MediaCategory, { maxBytes: number; types: Record<string, string[]> }> = {
  video: {
    maxBytes: 50 * 1024 * 1024,
    types: {
      mp4: ['video/mp4'],
      webm: ['video/webm'],
      mov: ['video/quicktime'],
    },
  },
  audio: {
    maxBytes: 10 * 1024 * 1024,
    types: {
      mp3: ['audio/mpeg', 'audio/mp3'],
      m4a: ['audio/mp4', 'audio/x-m4a', 'audio/m4a'],
      wav: ['audio/wav', 'audio/x-wav', 'audio/wave'],
      ogg: ['audio/ogg', 'application/ogg'],
    },
  },
};

const defaultStore: MediaStore = {
  async upload(filePath) {
    const result = await cloudinaryV2.uploader.upload(filePath, {
      folder: MEDIA_FOLDER,
      resource_type: 'video',
    });
    if (!result?.secure_url || !result?.public_id) {
      throw new Error('Media upload did not return a Cloudinary URL');
    }
    return {
      url: result.secure_url,
      publicId: result.public_id,
      thumbnailUrl: result.is_audio
        ? undefined
        : result.secure_url
            .replace('/upload/', '/upload/so_0,f_jpg/')
            .replace(/\.[a-z0-9]+$/i, '.jpg'),
      durationSec:
        typeof result.duration === 'number' ? Math.round(result.duration) : undefined,
      bytes: result.bytes,
      format: result.format,
    };
  },
  destroy: (publicId) =>
    cloudinaryV2.uploader.destroy(publicId, { resource_type: 'video' }),
};

let store: MediaStore | null = null;

export function setMediaStore(next: MediaStore | null) {
  store = next;
}

export function isMediaConfigured() {
  return Boolean(
    store ||
      (process.env.CLOUD_NAME && process.env.API_KEY && process.env.API_SECRET)
  );
}

export function getMediaStore(): MediaStore {
  return store ?? defaultStore;
}

function extensionOf(name: string) {
  return name.includes('.') ? name.split('.').pop()!.toLowerCase() : undefined;
}

function hasValidSignature(extension: string, bytes: Buffer) {
  switch (extension) {
    case 'mp4':
    case 'mov':
    case 'm4a':
      return bytes.length >= 8 && bytes.toString('latin1', 4, 8) === 'ftyp';
    case 'webm':
      return (
        bytes.length >= 4 &&
        bytes[0] === 0x1a &&
        bytes[1] === 0x45 &&
        bytes[2] === 0xdf &&
        bytes[3] === 0xa3
      );
    case 'mp3':
      return (
        (bytes.length >= 3 && bytes.toString('latin1', 0, 3) === 'ID3') ||
        (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
      );
    case 'wav':
      return (
        bytes.length >= 12 &&
        bytes.toString('latin1', 0, 4) === 'RIFF' &&
        bytes.toString('latin1', 8, 12) === 'WAVE'
      );
    case 'ogg':
      return bytes.length >= 4 && bytes.toString('latin1', 0, 4) === 'OggS';
    default:
      return false;
  }
}

async function readHead(filePath: string) {
  const handle = await fs.open(filePath, 'r');
  const bytes = Buffer.alloc(12);
  try {
    const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
    return bytes.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

function buildParser(category: MediaCategory) {
  const { maxBytes, types } = rules[category];
  return multer({
    storage: multer.diskStorage({
      destination: (req, file, callback) => callback(null, os.tmpdir()),
      filename: (req, file, callback) =>
        callback(null, randomBytes(16).toString('hex')),
    }),
    limits: { files: 1, fileSize: maxBytes },
    fileFilter: (req, file, callback) => {
      const extension = extensionOf(file.originalname);
      if (!extension || !types[extension]?.includes(file.mimetype)) {
        const allowed = Object.keys(types).join(', ');
        return callback(new ErrorResponse(`Only ${allowed} files are allowed`, 400));
      }
      return callback(null, true);
    },
  }).single('file');
}

async function processUpload(
  category: MediaCategory,
  req: Request,
  res: Response
) {
  const file = req.file;
  if (!file) throw new ErrorResponse('A file is required', 400);
  try {
    const extension = extensionOf(file.originalname)!;
    if (!hasValidSignature(extension, await readHead(file.path))) {
      throw new ErrorResponse(
        `The uploaded file is not a valid ${category} file`,
        400
      );
    }
    const stored = await getMediaStore().upload(file.path);
    const received: ReceivedMedia = {
      ...stored,
      format: stored.format ?? extension,
      bytes: stored.bytes ?? file.size,
    };
    res.locals.media = received;
  } finally {
    await fs.unlink(file.path).catch(() => undefined);
  }
}

export function receiveMedia(category: MediaCategory) {
  const parser = buildParser(category);
  return (req: Request, res: Response, next: NextFunction) => {
    if (!isMediaConfigured()) {
      return next(new ErrorResponse('Media uploads are not configured', 503));
    }
    parser(req, res, (error) => {
      if (error) return next(error);
      return processUpload(category, req, res).then(() => next(), next);
    });
  };
}
