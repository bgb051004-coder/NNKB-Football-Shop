import assert from 'node:assert/strict';
import sharp from 'sharp';
import test from 'node:test';
import { createSearchViews } from './visual-search-view.service.js';

test('a customer photo becomes two opaque upright JPEG views', async () => {
  const photo = await sharp({ create: { width: 400, height: 200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .png()
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const views = await createSearchViews(photo, { mimeType: 'image/png', filename: 'query.png' });
  assert.equal(views.length, 2);
  const [whole, center] = await Promise.all(views.map(({ buffer }) => sharp(buffer).metadata()));
  assert.deepEqual([whole.format, whole.width, whole.height], ['jpeg', 200, 400]);
  assert.deepEqual([center.width, center.height], [120, 240]);
  const { channels } = await sharp(views[0].buffer).stats();
  assert.ok(channels.every(({ min }) => min >= 254));
});

test('an unreadable photo is passed on unchanged', async () => {
  const buffer = Buffer.from('not an image');
  assert.deepEqual(await createSearchViews(buffer, { mimeType: 'image/png', filename: 'query.png' }), [{ buffer, mimeType: 'image/png', filename: 'query.png' }]);
});
