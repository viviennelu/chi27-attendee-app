import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { withNavigationControls } from './navigationControls.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';
import { adaptMobileScene } from './mobileLayout.ts';
import { resolveBindings } from './masterMotionPlan.ts';

const read = name => JSON.parse(readFileSync(new URL('./generated/' + name, import.meta.url), 'utf8'));
const scenes = hydrateMasterScenes(read('scenes.json'));
const defaults = read('variables.json');

test('Back and Close keep one vector and the original action on compact and full-height screens', () => {
  for (const [id, action, accessible, asset] of [
    ['328:15712', 'Back', 'Back to home', 'navigation-dismiss-button'],
    ['335:9526', 'Back', 'Back to gallery', 'navigation-dismiss-button'],
    ['328:16069', 'Close card', 'Close card details', 'navigation-dismiss-button'],
    ['328:15714', 'Exit', 'Close pack and return home', 'navigation-back-button'],
    ['315:45619', '‹', 'Back to home', 'navigation-back-button'],
    ['328:20382', 'Save and close', 'Save and close pack', 'navigation-dismiss-button'],
  ]) {
    for (const [height, scale] of [[350, 1], [600, 320 / 390], [844, 1]]) {
      const before = adaptMobileScene(scenes[id], height);
      const after = withNavigationControls(before, scale);
      const original = before.hotspots.find(h => h.name === action);
      const target = after.hotspots.find(h => h.id === original.id);
      assert.equal(target.reactions, original.reactions);
      assert.equal(target.accessibilityLabel, accessible);
      assert.ok(target.w * scale >= 44 && target.h * scale >= 44);
      const icons = after.layers.filter(l => l.asset === asset);
      assert.equal(icons.length, 1);
      assert.equal(icons[0].x + icons[0].w / 2 > after.width / 2, asset === 'navigation-dismiss-button');
      assert.ok(!after.layers.some(l => l.asset === 'gzsk6x21bglexi' || l.text === '‹' || l.text === '×' || l.text === 'Close'));
    }
  }
});

test('summary keeps its wide Gallery exit and shows the Next pack label with the prepaid action', () => {
  for (const id of ['328:22553', '328:22615', '328:20261']) {
    for (const height of [625, 844]) {
      const before = adaptMobileScene(scenes[id], height);
      const after = withNavigationControls(before);
      const exit = after.hotspots.find(h => h.name === 'Go to Gallery');
      assert.ok(exit.w >= 330 && exit.h >= 50);
      assert.equal(after.layers.filter(l => l.asset === 'navigation-back-on-blue').length, 1);
      const next = after.layers.find(l => l.name === 'Open next prepaid pack');
      const label = after.layers.find(l => l.text === 'Next pack');
      assert.deepEqual(label.bindings, next.bindings);
      if (id === '328:20261') {
        const action = after.hotspots.find(h => h.name === 'Open next prepaid pack');
        assert.deepEqual(action.bindings, next.bindings);
        assert.equal(action.reactions, before.hotspots.find(h => h.id === action.id).reactions);
      }
      assert.equal(label.x, next.x);
      assert.equal(label.y, next.y);
      assert.equal(defaults[next.bindings.visible], false);
      assert.equal(resolveBindings([label], defaults)[0].visible, false);
      assert.equal(resolveBindings([label], { [next.bindings.visible]: true })[0].visible, true);
    }
  }
});
