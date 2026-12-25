
import { randomUUID } from 'node:crypto';
import {
  copyFile,
  constants as fsConstants,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const backendDirectory = resolve(currentDirectory, '../..');

export const STORAGE_DIRECTORY = resolve(backendDirectory, 'storage');

export const PRODUCT_IMAGE_DIRECTORY = resolve(
  STORAGE_DIRECTORY,
  'products'
);

const STAGING_DIRECTORY = resolve(STORAGE_DIRECTORY, '.staging');
const PENDING_DIRECTORY = resolve(STORAGE_DIRECTORY, 'pending');

const ALLOWED_EXTENSIONS = new Set(['jpg', 'png']);

const UUID_FILE_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$/i;

function resolveStoragePath(storageKey) {
  if (
    typeof storageKey !== 'string'
    || !storageKey
    || storageKey.includes('\\')
    || storageKey.startsWith('/')
    || storageKey.includes('\0')
  ) {
    throw new Error('Invalid image storage key.');
  }

  const absolutePath = resolve(STORAGE_DIRECTORY, storageKey);
  const allowedPrefix = `${STORAGE_DIRECTORY}${sep}`;

  if (!absolutePath.startsWith(allowedPrefix)) {
    throw new Error('Image storage path is outside the storage directory.');
  }

  return absolutePath;
}

function assertImageKey(storageKey, allowedDirectories) {
  if (typeof storageKey !== 'string') {
    throw new Error('Invalid image storage key.');
  }

  const parts = storageKey.split('/');

  if (
    parts.length !== 2
    || !allowedDirectories.includes(parts[0])
    || !UUID_FILE_PATTERN.test(parts[1])
  ) {
    throw new Error('Invalid image storage key.');
  }

  return resolveStoragePath(storageKey);
}

function assertStagingKey(stagingKey) {
  if (
    typeof stagingKey !== 'string'
    || !stagingKey.startsWith('.staging/')
  ) {
    throw new Error('Invalid staging image key.');
  }

  return assertImageKey(stagingKey, ['.staging']);
}

export async function saveStagedImage(buffer, extension) {
  if (!Buffer.isBuffer(buffer)) {
    throw new Error('Image data must be a Buffer.');
  }

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new Error('Unsupported image extension.');
  }

  await mkdir(STAGING_DIRECTORY, { recursive: true });

  const fileName = `${randomUUID()}.${extension}`;
  const storageKey = `.staging/${fileName}`;

  await writeFile(resolveStoragePath(storageKey), buffer, {
    flag: 'wx',
  });

  return storageKey;
}

export async function finalizeStagedImage(
  stagingKey,
  { pendingReplacement = false } = {}
) {
  const sourcePath = assertStagingKey(stagingKey);
  const extension = stagingKey.split('.').pop().toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new Error('Unsupported image extension.');
  }

  const destinationDirectory = pendingReplacement
    ? PENDING_DIRECTORY
    : PRODUCT_IMAGE_DIRECTORY;

  await mkdir(destinationDirectory, { recursive: true });

  const fileName = `${randomUUID()}.${extension}`;

  const destinationKey = pendingReplacement
    ? `pending/${fileName}`
    : `products/${fileName}`;

  await rename(
    sourcePath,
    resolveStoragePath(destinationKey)
  );

  return destinationKey;
}

export async function deleteStoredImage(storageKey) {
  const absolutePath = assertImageKey(
    storageKey,
    ['products', 'pending']
  );

  await rm(absolutePath, { force: true });
}

// Best effort: the database no longer points at this file, so a failure only leaves an unused file.
export async function deleteTryOnImage(imageUrl) {
  try {
    await deleteStoredImage(getProductImageStorageKey(imageUrl));
  } catch (error) {
    console.error('Unused try-on image could not be deleted.', { errorName: error?.name ?? 'Error' });
  }
}

export async function deleteStagedImage(stagingKey) {
  const absolutePath = assertStagingKey(stagingKey);

  await rm(absolutePath, { force: true });
}

export async function readStoredImage(storageKey) {
  const absolutePath = assertImageKey(storageKey, ['products', 'pending']);
  const buffer = await readFile(absolutePath);
  const extension = storageKey.split('.').pop().toLowerCase();

  return {
    buffer,
    filename: storageKey.split('/').pop(),
    mimeType: extension === 'png' ? 'image/png' : 'image/jpeg',
  };
}

export async function copyPendingImageToProducts(pendingKey) {
  const sourcePath = assertImageKey(pendingKey, ['pending']);
  const extension = pendingKey.split('.').pop().toLowerCase();
  const fileName = `${randomUUID()}.${extension}`;
  const productKey = `products/${fileName}`;
  const destinationPath = assertImageKey(productKey, ['products']);

  await mkdir(PRODUCT_IMAGE_DIRECTORY, { recursive: true });

  await copyFile(sourcePath, destinationPath, fsConstants.COPYFILE_EXCL);

  return productKey;
}

export function getProductImageStorageKey(imageUrl) {
  const prefix = '/uploads/products/';

  if (typeof imageUrl !== 'string' || !imageUrl.startsWith(prefix)) {
    throw new Error('Invalid product image URL.');
  }

  const fileName = decodeURIComponent(imageUrl.slice(prefix.length));
  const storageKey = `products/${fileName}`;
  assertImageKey(storageKey, ['products']);

  return storageKey;
}

export async function listStoredImageKeys(directory) {
  if (!['products', 'pending'].includes(directory)) {
    throw new Error('Invalid image storage directory.');
  }

  const directoryPath = resolveStoragePath(directory);
  let entries;

  try {
    entries = await readdir(directoryPath, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  return entries
    .filter((entry) => entry.isFile() && UUID_FILE_PATTERN.test(entry.name))
    .map((entry) => `${directory}/${entry.name}`);
}

export async function cleanupStagedImages() {
  let entries;

  try {
    entries = await readdir(STAGING_DIRECTORY, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }

  const staleFiles = entries
    .filter((entry) => entry.isFile() && UUID_FILE_PATTERN.test(entry.name))
    .map((entry) => `.staging/${entry.name}`);

  await Promise.all(staleFiles.map(deleteStagedImage));
}

export function getImagePublicUrl(storageKey) {
  const absolutePath = assertImageKey(storageKey, ['products']);

  if (!absolutePath.startsWith(`${PRODUCT_IMAGE_DIRECTORY}${sep}`)) {
    throw new Error('Image is outside the public product directory.');
  }

  return `/uploads/${storageKey
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')}`;
}
