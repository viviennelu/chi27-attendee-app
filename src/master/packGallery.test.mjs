import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { getPackInventory } from './packDraw.ts';
import { createGalleryProjection } from './packGallery.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';

const require = createRequire(import.meta.url);
const defaults = require('./generated/variables.json');
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));
const gallery = createGalleryProjection(scenes);
const originals = Object.values(scenes).filter(s => s.layers.some(l => l.name === 'Collection progress'));
const read = (view, n, name) => view.layers.find(l => l.name === name && l.motionKey?.includes('/Design ' + n + '/'));

test('every binder state follows the saved inventory when a previously hidden design is dealt twice', () => {
  const inventory = getPackInventory(defaults);
  inventory[19] = { owned: 2, ready: 1, ticket: 1 };
  const vars = { ...defaults, 'packDraw/inventory': JSON.stringify(inventory) };
  for (const scene of originals.filter(s => s.name !== 'State=Empty collection')) {
    const view = gallery(scene, vars);
    assert.equal(read(view, '20', 'Copies').text, '2 copies');
    assert.equal(read(view, '20', 'Title').text, 'SEE YOU AT CHI');
    assert.ok(read(view, '20', 'Printed image').asset);
    assert.equal(read(view, '16', 'Title').text, 'Undiscovered');
    assert.equal(view.layers.find(l => l.name === 'Collection progress').text, '11 of 20 designs collected');
    const thumb = read(view, '20', 'Printed image'), hit = view.hotspots.find(h => h.name === 'Design 20');
    assert.equal(thumb.scrollId, hit.scrollId);
    for (const key of ['x', 'y', 'w', 'h']) assert.equal(thumb[key], hit[key]);
    const detail = scenes[hit.reactions[0].actions[0].destinationId];
    assert.equal(gallery(detail, vars).layers.find(l => l.name === 'Quantities').text, '2 earned · 1 ready · 1 in ticket');
  }
});
