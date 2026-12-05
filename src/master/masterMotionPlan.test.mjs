import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { opaqueBackdrop, planSmartPaint, stableLayerKeys } from './masterMotionPlan.ts';
import { projectMasterScene } from './projectVariants.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));
const transition = { type: 'SMART_ANIMATE', duration: .2 };
const plan = (a, b) => planSmartPaint(a.layers, b.layers, null, transition, false);
const retained = layout => layout.layers.filter(l => l.id.startsWith('$old/'));

test('switching quest floors fades the old map over a fully painted destination', () => {
  const first = scenes['315:46514'], second = scenes['315:46727'];
  for (const [from, to] of [[first, second], [second, first]]) {
    const next = to.layers.find(l => l.motionKey === '$stage');
    const layout = plan(from, to), track = layout.tracks.get(next.id);
    assert.equal(track.pair.sameArt, false);
    assert.ok(opaqueBackdrop(next));
    const old = '$old/' + track.pair.from.id;
    assert.ok(layout.layers.findIndex(l => l.id === old) > layout.layers.indexOf(next));
  }
});

test('the typing greeting keeps one avatar and one line of text for all authored increments', () => {
  const ids = ['315:58115','315:58123','315:58131','315:58139','315:58147','315:58155','315:58163','315:58171','315:58179'];
  for (let i = 1; i < ids.length; i++) {
    const a = scenes[ids[i - 1]], b = scenes[ids[i]], layout = plan(a, b);
    assert.deepEqual(retained(layout), []);
    assert.equal(layout.layers.length, 2);
    assert.deepEqual([...stableLayerKeys(a.layers).values()], [...layout.keys.values()]);
    const text = layout.layers.find(layer => layer.name === 'bubble-text');
    assert.equal(layout.tracks.get(text.id).pair.from.text, a.layers.find(layer => layer.name === 'bubble-text').text);
  }
});

test('the pack seal moves its existing layers and the fifth swipe retains the summary artwork', () => {
  const opened = plan(scenes['328:16149'], scenes['328:16171']);
  assert.equal(retained(opened).length, 0);
  assert.ok(opened.tracks.size > 0 && opened.tracks.size < opened.layers.length);
  for (const source of ['328:22553', '328:22615']) {
    const summary = plan(scenes[source], scenes['328:20261']);
    const ghosts = retained(summary);
    assert.ok(ghosts.length <= 3);
    assert.equal(ghosts.filter(layer => layer.asset?.startsWith('p3d')).length, 2);
    assert.ok(ghosts.filter(layer => layer.asset?.startsWith('p3d')).every(layer => layer.x + layer.w < 0));
  }
});

test('all 20 Gallery flips preserve both mounted print identities when projecting the back variant', () => {
  const details = Object.values(scenes).filter(s => s.id.startsWith('328:') && s.name.includes('Card details'));
  assert.equal(details.length, 20);
  for (const a of details) {
    const host = a.instances.find(i => i.name.includes('tap to turn'));
    const back = Object.values(scenes).find(s => s.componentSetId === host.componentSetId && s.name === 'Side=Back');
    const b = projectMasterScene(a, { [host.id]: back.id }, scenes);
    const layout = plan(a, b), previousKeys = stableLayerKeys(a.layers);
    const printedBack = b.layers.find(l => l.name === 'Back print');
    assert.equal(printedBack.type, 'ref');
    const template = scenes[printedBack.ref];
    assert.ok(template.layers.some(l => l.name === 'Type seal'));
    assert.equal(template.layers.find(l => l.name === 'Collection number').text,
      printedBack.asset.slice('p3d-back-'.length) + ' / 20');
    for (const face of b.layers.filter(l => l.asset?.startsWith('p3d'))) {
      const pair = layout.tracks.get(face.id).pair;
      assert.equal(pair.from.asset, face.asset);
      assert.equal(layout.keys.get(face.id), previousKeys.get(pair.from.id));
      assert.equal(Math.abs(pair.to.rotateY - pair.from.rotateY), 180);
    }
  }
});

test('the rare backdrop fades at its original paint depth, below the retained card and labels', () => {
  const layout = plan(scenes['328:22914'], scenes['328:22961']);
  const glow = layout.layers.findIndex(l => l.id.startsWith('$old/') && l.name === 'Luminous field');
  const print = layout.layers.findIndex(l => l.asset?.startsWith('p3d'));
  assert.ok(glow >= 0 && glow < print);
  assert.ok(retained(layout).length < 4);
});
