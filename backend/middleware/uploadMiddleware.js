import multer from 'multer';
import path from 'path';
import { ApiError } from '../utils/ApiError.js';

const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

const MATERIAL_MIME_TYPES = [
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'application/zip',
  'video/mp4',
  'video/webm',
  'image/jpeg',
  'image/png',
  'image/webp',
];

const MATERIAL_EXTENSIONS = [
  '.pdf', '.ppt', '.pptx', '.doc', '.docx', '.txt', '.md', '.zip', '.mp4', '.webm', '.jpg', '.jpeg', '.png', '.webp',
];

const storage = multer.memoryStorage();

export const uploadImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!IMAGE_MIME_TYPES.includes(file.mimetype) || !IMAGE_EXTENSIONS.includes(ext)) {
      return cb(new ApiError(400, 'Only JPEG, PNG, and WebP images up to 5 MB are allowed'));
    }
    cb(null, true);
  },
});

export const uploadMaterial = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!MATERIAL_MIME_TYPES.includes(file.mimetype) || !MATERIAL_EXTENSIONS.includes(ext)) {
      return cb(new ApiError(400, 'Unsupported file type or extension'));
    }
    cb(null, true);
  },
});
