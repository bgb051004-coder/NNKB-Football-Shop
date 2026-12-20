import multer from 'multer';

export const uploadProductImages = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 10,
    fields: 10,
    fieldSize: 64 * 1024,
  },
}).array('images', 10);