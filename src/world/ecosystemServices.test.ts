import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ECOSYSTEM_SERVICES } from './ecosystemServices';
import { OPTIMIZED_MEDIA } from '../utils/optimizedMedia';

test('ECOSYSTEM_SERVICES defines all 8 divisions with valid public assets and lauls.in copy', () => {
  assert.equal(ECOSYSTEM_SERVICES.length, 8);

  const ids = new Set<string>();
  for (const item of ECOSYSTEM_SERVICES) {
    assert.ok(!ids.has(item.id), `Duplicate service id: ${item.id}`);
    ids.add(item.id);
    assert.ok(item.title.length > 0);
    assert.ok(item.overview.length > 40);
    assert.ok(item.capabilities.length >= 3);
    assert.ok(item.metrics.length >= 3);
    assert.ok(item.sustainabilityNote.length > 20);

    const directPath = path.resolve(
      process.cwd(),
      'public',
      item.imageUrl.replace(/^\//, '')
    );
    const optimized = OPTIMIZED_MEDIA[item.imageUrl];
    const hasOptimized =
      optimized &&
      optimized.webp.length > 0 &&
      optimized.webp.every((variant) =>
        fs.existsSync(path.resolve(process.cwd(), 'public', variant.src.replace(/^\//, '')))
      );

    assert.ok(
      fs.existsSync(directPath) || hasOptimized,
      `Missing image asset or optimized variants: ${item.imageUrl}`
    );
  }
});
