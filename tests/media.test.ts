import test from 'node:test';
import assert from 'node:assert/strict';
import { imageCacheControl, imageEtag } from '../src/modules/media/http';

test('published images are cached immutably and hidden ones are not', () => {
  assert.equal(imageCacheControl(true), 'public, max-age=31536000, immutable');
  assert.equal(imageCacheControl(false), 'private, no-store');
});

test('the etag quotes the checksum and disappears without one', () => {
  assert.equal(imageEtag('abc123'), '"abc123"');
  assert.equal(imageEtag(null), null);
});
