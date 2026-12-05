import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { isDecorativeTimer, waypointDirection } from './decorativeTimers.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';
import { scrollIdentity } from './scrollIdentity.ts';
import { adaptMobileScene } from './mobileLayout.ts';

const require = createRequire(import.meta.url);
const manifest = require('./generated/scenes.json');
const scenes = hydrateMasterScenes(manifest);
const maps = Object.values(scenes).filter(s => s.scrolls?.some(l => l.name === 'Scrollable recommendations'));

test('numbered map stops scale as one vector in every stationary and walking pose', () => {
  const colors = new Set(), numbers = new Set();
  for (const source of Object.values(manifest.scenes)) {
    const scene = scenes[source.id];
    const short = adaptMobileScene(scene, 630);
    for (const [i, shape] of source.layers.entries()) {
      if (!['a1qdoah7dzi4vf', 'a1q00wk41xbothk'].includes(shape.asset)) continue;
      const label = source.layers[i + 1], pin = scene.layers.find(l => l.id === shape.id);
      assert.equal(pin.type, 'map-pin', scene.name);
      assert.equal(pin.text, label.text);
      assert.equal(pin.color, label.color);
      assert.deepEqual([pin.x, pin.y, pin.w, pin.h], [shape.clip.x, shape.clip.y, shape.clip.w, shape.clip.h]);
      assert.equal(pin.clip, undefined);
      assert.equal(pin.asset, undefined);
      assert.ok(!scene.layers.some(l => l.id === label.id));
      const resized = short.layers.find(l => l.id === pin.id);
      assert.ok(Math.abs(resized.w / resized.h - pin.w / pin.h) < .00001);
      colors.add(pin.color); numbers.add(pin.text);
    }
  }
  assert.deepEqual([...colors].sort(), ['#30458e', '#ffa500']);
  assert.deepEqual([...numbers].sort(), ['01', '02', '03', '04']);
});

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
