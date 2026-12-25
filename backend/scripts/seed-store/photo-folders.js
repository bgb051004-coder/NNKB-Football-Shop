import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { STORAGE_DIRECTORY } from '../../src/services/image-storage.service.js';

export const PHOTO_DIRECTORY = join(STORAGE_DIRECTORY, 'product-photos');

export async function ensurePhotoFolders(productCodes) {
  for (const code of productCodes) {
    if (!/^[A-Za-z0-9-]+$/.test(code)) continue;
    await mkdir(join(PHOTO_DIRECTORY, code), { recursive: true });
  }
}
