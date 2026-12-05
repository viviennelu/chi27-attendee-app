import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { hydrateMasterScenes } from './sceneManifest.ts';
import { projectMasterScene } from './projectVariants.ts';
import { adaptPackScene } from './packLayout.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));
const layer = (scene, name) => scene.layers.find(l => l.name === name);
const near = (actual, expected, tolerance = 0.01) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} should be within ${tolerance} of ${expected}`);

test('phone-sized print fronts and backs stay aligned with the hit area through a Gallery flip', () => {
  for (const scene of Object.values(scenes).filter(s => s.name.includes('CHI / Card details'))) {
    const host = scene.instances.find(n => n.name === 'Card · tap to turn');
    const back = Object.values(scenes).find(s => s.componentSetId === host.componentSetId && s.name === 'Side=Back');
    for (const source of [scene, projectMasterScene(scene, { [host.id]: back.id }, scenes)]) {
      for (const height of [620, 690, 970]) {
        const fitted = adaptPackScene(source, height);
        const front = layer(fitted, 'Front print'), back = layer(fitted, 'Back print');
        const hit = fitted.hotspots.find(h => h.name === 'Turn the card');
        near(front.w / front.h, layer(source, 'Front print').w / layer(source, 'Front print').h);
        near(front.x, back.x); near(front.y, back.y); near(front.w, hit.w); near(front.y, hit.y);
        near(front.x + front.w / 2, 195);
        assert.ok(front.y > layer(fitted, 'Edition index').y + 14);
        assert.ok(front.y + front.h < layer(fitted, 'Flip affordance').y);
        assert.equal(front.clip.h, height);
      }
    }
  }
});

test('both special reveals settle on the same scaled print as the subsequent stable draw', () => {
  for (const height of [620, 695, 960]) {
    for (const [a, b] of [['328:22876', '328:21802'], ['328:23153', '328:22238']]) {
      const rare = adaptPackScene(scenes[a], height);
      const drawn = adaptPackScene(scenes[b], height);
      const print = layer(drawn, 'Front print');
      for (const prop of ['x', 'y', 'w', 'h']) near(layer(rare, 'Front print')[prop], print[prop], 1);
      const tap = drawn.hotspots.find(h => h.name === 'Tap or drag the card');
      near(tap.w, print.w); near(tap.y, print.y);
      assert.ok(print.y > layer(rare, 'Slot index').y + 14);
      assert.ok(print.y + print.h < layer(rare, 'Rarity name').y);
    }
  }
});

test('all bundle choices and their actions fit on one screen at phone heights and in landscape', () => {
  const source = scenes['335:9526'];
  for (const height of [190, 220, 320, 390, 499, 500, 568, 620, 692.25, 812, 844, 960]) {
    const fitted = adaptPackScene(source, height);
    near(fitted.height, height);
    assert.equal(fitted.scrolls?.length ?? 0, 0);
    const keep = fitted.hotspots.find(h => h.name === 'Keep saving');
    const pay = layer(fitted, 'Payment timing');
    for (const h of fitted.hotspots) {
      assert.ok(h.y >= 0 && h.y + h.h <= height + .01 && h.x >= 0 && h.x + h.w <= 390.01);
      assert.equal(h.scrollId, undefined);
      assert.equal(h.reactions, source.hotspots.find(a => a.id === h.id).reactions);
    }
    let last;
    for (const n of [1, 2, 3]) {
      const name = 'Bundle choice · ' + n;
      const card = layer(fitted, name), hit = fitted.hotspots.find(h => h.name === name);
      for (const key of ['x', 'y', 'w', 'h']) near(hit[key], card[key]);
      assert.ok(pay.y + pay.h <= card.y + .01 && card.y + card.h <= keep.y + .01);
      if (last) assert.ok(last.y + last.h <= card.y || last.x + last.w <= card.x);
      for (const child of fitted.layers.filter(l => l.motionKey?.startsWith(name + '/'))) {
        assert.ok(child.x >= card.x - .01 && child.x + child.w <= card.x + card.w + .01);
        assert.ok(child.y >= card.y - .01 && child.y + child.h <= card.y + card.h + .01);
        if (child.clip) {
          for (const key of ['x', 'y', 'w', 'h']) near(child.clip[key], child[key]);
        }
      }
      last = card;
    }
  }
});

test('short screens scroll awards while the Gallery button stays reachable', () => {
  for (const [id, button, item] of [
    ['328:22553', 'Go to Gallery', 'Inspect 8'],
    ['328:22615', 'Go to Gallery', 'Inspect 8'],
    ['328:20261', 'Go to Gallery', 'Inspect 8'],
  ]) {
    const fitted = adaptPackScene(scenes[id], 620);
    const [scroll] = fitted.scrolls;
    const action = fitted.hotspots.find(s => s.name === button);
    const tile = fitted.hotspots.find(s => s.name === item);
    assert.equal(tile.scrollId, scroll.id);
    assert.equal(layer(fitted, item).scrollId, scroll.id);
    assert.equal(action.scrollId, undefined);
    assert.ok(scroll.y + scroll.h <= action.y && action.y + action.h <= fitted.height);
    assert.ok(tile.y + tile.h <= scroll.y + scroll.contentH);
    assert.equal(adaptPackScene(scenes[id], 844), scenes[id]);
  }
});

test('a landscape-height window keeps artwork usable in the scrolling page', () => {
  const adapted = adaptPackScene(scenes['328:20382'], 310);
  const print = layer(adapted, 'Front print');
  assert.ok(adapted.height > 310 && print.h > 220);
  assert.ok(print.y > layer(adapted, 'Slot index').y + 14);
  assert.ok(print.y + print.h < layer(adapted, 'Gesture guidance').y);
});
