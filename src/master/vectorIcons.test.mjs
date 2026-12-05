import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { collectionVectorIcons } from './collectionVectorIcons.ts';
import { homeVectorIcons } from './homeVectorIcons.ts';
import { venueVectorIcons } from './venueVectorIcons.ts';

test('interface vectors cannot fall back to the exported bitmap or embed one in an SVG', () => {
  const registry = readFileSync(new URL('./assets.ts', import.meta.url), 'utf8');
  const seen = new Set();
  for (const group of [homeVectorIcons, venueVectorIcons, collectionVectorIcons]) {
    for (const [key, { xml }] of Object.entries(group)) {
      assert.ok(!seen.has(key), 'One definition for ' + key);
      seen.add(key);
      assert.match(xml, /<svg\b[^>]*\bviewBox=/, key);
      assert.doesNotMatch(xml, /<image\b|data:image\//i, key);
      assert.ok(!registry.includes('/' + key + '.png'), 'A PNG shadows ' + key);
    }
  }
});
