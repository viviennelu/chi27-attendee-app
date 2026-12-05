import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { isDecorativeTimer, waypointDirection } from './decorativeTimers.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';
import { scrollIdentity } from './scrollIdentity.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));
const maps = Object.values(scenes).filter(s => s.scrolls?.some(l => l.name === 'Scrollable recommendations'));

test('map waypoints keep their local artwork without switching the active scene between rest and float', () => {
  for (const scene of maps) {
    const marker = scene.hotspots.find(h => h.reactions.some(isDecorativeTimer));
    assert.ok(marker, scene.name);
    const artwork = scene.layers.filter(l => l.instancePath?.includes(marker.id));
    assert.equal(artwork.length, 2);
    assert.equal(waypointDirection(artwork), marker.x > scene.width / 2 ? 1 : -1);
    const timer = marker.reactions.find(isDecorativeTimer);
    const floating = scenes[timer.actions[0].destinationId];
    assert.ok(floating.reactions.some(isDecorativeTimer), 'return to rest is also decorative');
    assert.equal(isDecorativeTimer({ ...timer, trigger: { type: 'ON_CLICK' } }), false);
    for (const step of scene.reactions) assert.equal(isDecorativeTimer(step), false);
  }
  const firstFloor = scenes['315:46514'];
  const markerLabel = firstFloor.layers.find(l => l.motionKey?.includes('/Arrow artwork/') && l.type === 'text');
  assert.equal(markerLabel.text, '03');
  assert.equal(markerLabel.color, '#4385ff');
  const chevrons = firstFloor.layers.find(l => l.name === 'Luminous arrowheads');
  assert.equal(markerLabel.x + markerLabel.w, chevrons.x);
});

test('scroll identity follows the recommendations through every walking pose and floor change', () => {
  const keysByContent = new Map();
  for (const scene of maps) {
    const list = scene.scrolls.find(l => l.name === 'Scrollable recommendations');
    const text = scene.layers.filter(l => l.scrollId === list.id && l.type === 'text').map(l => l.text).join('|');
    const key = scrollIdentity(scene, list);
    if (keysByContent.has(text)) assert.equal(key, keysByContent.get(text), scene.name);
    keysByContent.set(text, key);
  }
  assert.equal(keysByContent.size, 2);
  assert.equal(new Set(keysByContent.values()).size, 2);
  const gallery = scenes['328:15712'], list = gallery.scrolls[0];
  assert.equal(scrollIdentity(gallery, list), gallery.id + '/' + list.id);
});
