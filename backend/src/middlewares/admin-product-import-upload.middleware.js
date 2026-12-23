import multer from 'multer';
import { AppError } from '../utils/app-error.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    const extension = file.originalname?.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'json', 'xml'].includes(extension)) {
      callback(new AppError(400, 'INVALID_IMPORT_FILE_TYPE', 'Only XLSX, JSON and XML import files are supported.'));
      return;
    }
    callback(null, true);
  },
});

export const uploadProductImportFile = upload.single('file');
