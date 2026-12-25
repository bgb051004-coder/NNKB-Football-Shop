import multer from 'multer';

const receive = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 11,
    fields: 16,
    fieldSize: 64 * 1024,
  },
}).fields([
  { name: 'images', maxCount: 10 },
  { name: 'tryOnImage', maxCount: 1 },
]);

// req.files stays the list of product photos; the try-on cut-out goes to req.tryOnFile.
export function uploadProductImages(req, res, next) {
  receive(req, res, (error) => {
    if (error) return next(error);
    const files = req.files ?? {};
    req.files = files.images ?? [];
    req.tryOnFile = files.tryOnImage?.[0] ?? null;
    return next();
  });
}
