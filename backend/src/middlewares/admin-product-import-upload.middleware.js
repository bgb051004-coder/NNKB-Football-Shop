import multer from 'multer';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    const extension = file.originalname?.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'json', 'xml'].includes(extension)) {
      callback(new Error('Only XLSX, JSON and XML import files are supported.'));
      return;
    }
    callback(null, true);
  },
});

export const uploadProductImportFile = upload.single('file');
