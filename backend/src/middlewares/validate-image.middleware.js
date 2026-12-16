
import { fileTypeFromBuffer } from 'file-type';

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
};

export async function validateImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Image file is required.',
      });
    }

    const detectedType = await fileTypeFromBuffer(req.file.buffer);

    if (
      !detectedType ||
      !Object.hasOwn(
        ALLOWED_IMAGE_TYPES,
        detectedType.mime
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image format. Only JPG, JPEG and PNG are supported.',
      });
    }

    req.file.detectedMimeType = detectedType.mime;
    req.file.detectedExtension = ALLOWED_IMAGE_TYPES[detectedType.mime];

    next();
  } catch (error) {
    next(error);
  }
}
