import assert from 'node:assert/strict';
import test from 'node:test';
import { projectMasterScene } from './projectVariants.ts';
import { applyMasterActions, createMasterState, reactionActions } from './runtime.ts';

const change = id => ({ type: 'NODE', navigation: 'CHANGE_TO', destinationId: id });
const go = id => ({ type: 'NODE', navigation: 'NAVIGATE', destinationId: id });
const tap = (...actions) => ({ trigger: { type: 'ON_CLICK' }, actions });
const tick = (...actions) => ({ trigger: { type: 'AFTER_TIMEOUT', timeout: .6 }, actions });
const box = (id, x, y, w, h) => ({ id, name: id, x, y, w, h });
const layer = (id, x, y, w, h, options = {}) => ({ ...box(id, x, y, w, h), type: 'rect', ...options });
const instance = (id, x, y, w, h, set, initial, options = {}) => ({
  ...box(id, x, y, w, h), componentSetId: set, initialVariant: initial, ...options,
});
const scene = (id, width, height, options) => ({
  id, name: id, width, height, layers: [], hotspots: [], instances: [], scrolls: [], reactions: [], ...options,
});

const outerSet = 'card', innerSet = 'stamp';
const a = instance('A', 20, 40, 100, 80, outerSet, 'front', { visibilityBindings: ['gallery'] });
const b = instance('B', 160, 40, 100, 80, outerSet, 'front');
const customKey = { trigger: { type: 'ON_KEY_DOWN', keyCodes: [27] }, actions: [go('home')] };
const source = scene('gallery', 390, 844, {
  instances: [a, b], reactions: [tap(go('page'))],
  layers: [layer('before', 0, 0, 1, 1),
    layer('a-front', 20, 40, 100, 80, { instancePath: ['A'], clip: { x: 20, y: 40, w: 100, h: 80 } }),
    layer('b-front', 160, 40, 100, 80, { instancePath: ['B'] }), layer('after', 350, 600, 2, 2)],
  hotspots: [{ ...a, instancePath: ['A'], reactions: [tick(change('back')), tap(go('old')), customKey] }],
});
const back = scene('back', 50, 40, {
  componentSetId: outerSet, background: '#fff', reactions: [tick(change('front')), tap(go('new'))],
  layers: [
    layer('type', 2, 3, 4, 5, { type: 'text', fontSize: 10, lineHeight: 12, radius: 1,
      bindings: { width: 'points' }, visibilityBindings: ['text-visible'] }),
    layer('ink', -5, 4, 40, 2, { scrollId: 'scroll' }),
    layer('stamp-ink', 8, 8, 5, 5, { instancePath: ['stamp'] }),
  ],
  instances: [instance('stamp', 8, 8, 5, 5, innerSet, 'stamp-1')],
  scrolls: [{ ...box('scroll', 0, 2, 50, 20), contentW: 50, contentH: 60, direction: 'VERTICAL' }],
  hotspots: [
    { ...box('stamp-btn', 8, 8, 5, 5), instancePath: ['stamp'], reactions: [tap(change('stamp-2'))],
      changeTargets: { 'stamp-2': 'stamp' } },
    { ...box('scroll-btn', 0, 2, 4, 5), reactions: [tap({ type: 'CONDITIONAL', conditionalBlocks: [
      { actions: [{ type: 'NODE', navigation: 'SCROLL_TO', destinationId: 'ink' }] },
    ] })] },
  ],
});
const library = { gallery: source, front: scene('front', 50, 40, {
  componentSetId: outerSet, reactions: [tick(change('back')), tap(go('old'))],
}), back, 'stamp-2': scene('stamp-2', 5, 5, { componentSetId: innerSet,
  layers: [layer('stamp-on', 0, 0, 5, 5)], reactions: [tap(change('front'))] }) };

test('initial and unavailable variants preserve authored screen data and identities', () => {
  for (const selection of [{}, { A: 'front' }, { A: 'missing' }, { A: 'stamp-2' }]) {
    assert.equal(projectMasterScene(source, selection, library), source);
  }
});

test('painting, clipping, typography, width, scroll and reactions follow only their host', () => {
  const view = projectMasterScene(source, { A: 'back' }, library);
  assert.deepEqual(view.layers.map(n => n.id), ['before', 'A::back-surface', 'A::type', 'A::ink', 'A::stamp-ink', 'b-front', 'after']);
  assert.equal(view.layers[5], source.layers[2]);
  assert.equal(view.reactions, source.reactions);
  const text = view.layers[2];
  assert.deepEqual([text.x, text.y, text.w, text.h, text.fontSize, text.lineHeight, text.radius, text.widthScale], [24, 46, 8, 10, 20, 24, 2, 2]);
  assert.deepEqual(text.visibilityBindings, ['gallery', 'text-visible']);
  assert.deepEqual(text.clip, { x: 20, y: 40, w: 100, h: 80 });
  assert.equal(view.layers[3].scrollId, 'A::scroll');
  assert.deepEqual([view.scrolls[0].id, view.scrolls[0].y, view.scrolls[0].contentH], ['A::scroll', 44, 120]);
  const control = view.hotspots.find(h => h.id === 'A::scroll-btn');
  assert.equal(control.reactions[0].actions[0].conditionalBlocks[0].actions[0].destinationId, 'A::ink');
  const rootHit = view.hotspots[0];
  assert.deepEqual(rootHit.reactions.map(r => r.actions[0].destinationId), ['front', 'new', 'home']);
  assert.deepEqual(rootHit.changeTargets, { front: 'A' });
});

test('a nested control can change its own instance and later return its ancestor to the initial state', () => {
  let state = { ...createMasterState('gallery'), variants: { A: 'back' } };
  let view = projectMasterScene(source, state.variants, library);
  const innerControl = view.hotspots.find(h => h.id === 'A::stamp-btn');
  state = applyMasterActions(state, reactionActions(innerControl.reactions[0]), innerControl);
  assert.equal(state.variants['A::stamp'], 'stamp-2');
  view = projectMasterScene(source, state.variants, library);
  assert.ok(view.layers.find(n => n.id === 'A::stamp::stamp-on'));
  assert.ok(!view.layers.find(n => n.id === 'A::stamp-ink'));
  const innerRoot = view.hotspots.find(h => h.id === 'A::stamp');
  assert.equal(innerRoot.changeTargets.front, 'A');
  state = applyMasterActions(state, reactionActions(innerRoot.reactions[0]), innerRoot);
  assert.equal(state.variants.A, 'front');
  assert.equal(projectMasterScene(source, state.variants, library), source);
});
