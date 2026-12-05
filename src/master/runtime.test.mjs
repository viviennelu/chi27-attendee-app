import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { projectMasterScene } from './projectVariants.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';
import {
  activeMasterFrame, applyMasterActions, backMasterState, createMasterState,
  evaluateValue, matchesTrigger, scheduleMasterTimers, transitionDurationMs,
} from './runtime.ts';

const value = (type, v) => ({ type, resolvedType: type, value: v });
const variable = (id, resolvedType) => ({ type: 'VARIABLE_ALIAS', resolvedType, value: { type: 'VARIABLE_ALIAS', id } });
const expression = (resolvedType, expressionFunction, ...expressionArguments) => ({
  type: 'EXPRESSION', resolvedType, value: { expressionFunction, expressionArguments },
});
const node = (navigation, destinationId) => ({ type: 'NODE', navigation, destinationId });
const set = (variableId, variableValue) => ({ type: 'SET_VARIABLE', variableId, variableValue });

test('the exported attendee journey credits check-in once, opens two prepaid packs and collects their copies', () => {
  const read = file => JSON.parse(readFileSync(new URL('./generated/' + file, import.meta.url), 'utf8'));
  const scenes = hydrateMasterScenes(read('scenes.json'));
  const defaults = read('variables.json');
  let state = createMasterState('315:58115', defaults);
  const valueOf = id => state.variables['VariableID:' + id];
  const viewport = () => projectMasterScene(scenes[activeMasterFrame(state)], state.variants, scenes);
  function fire(name, trigger = 'ON_CLICK') {
    const page = viewport();
    const owner = name === null ? page : page.hotspots.find(h => h.name === name
      && (h.visibilityBindings ?? []).every(id => state.variables[id] !== false)
      && (!h.bindings?.visible || state.variables[h.bindings.visible] !== false)
      && h.reactions.some(r => r.trigger?.type === trigger && r.actions?.length));
    const reaction = owner?.reactions.find(r => r.trigger?.type === trigger && r.actions?.length);
    assert.ok(reaction, `${page.name} needs ${trigger} on ${name ?? 'frame'}`);
    state = applyMasterActions(state, reaction.actions, { sourceNodeId: owner.id, changeTargets: owner.changeTargets,
      instanceId: owner.instancePath?.at(-1), expectedNavigationVersion: state.navigationVersion,
      resolveFrame: id => scenes[id]?.id });
  }
  function automaticUntil(expected) {
    const seen = new Set();
    while (activeMasterFrame(state) !== expected) {
      assert.ok(!seen.has(activeMasterFrame(state)), 'Unexpected automatic cycle on ' + viewport().name);
      seen.add(activeMasterFrame(state));
      fire(null, 'AFTER_TIMEOUT');
    }
    return seen;
  }
  const wallet = () => valueOf('328:12215');
  automaticUntil('315:44860');
  const openingBalance = wallet();
  fire(null, 'ON_DRAG');
  automaticUntil('315:45185');
  fire('Venue overview eye toggle');
  assert.equal(activeMasterFrame(state), '315:46019');
  fire('Venue overview eye toggle');
  fire('Map upward chevrons');
  fire('Schedule bottom glass');
  for (let attempt = 0; attempt < 2; attempt++) {
    fire('Check in — event card hotspot');
    fire('Simulate scan');
    assert.equal(activeMasterFrame(state), '315:57340');
    assert.equal(wallet(), openingBalance + 50);
    fire('Save & return to schedule');
    assert.equal(activeMasterFrame(state), '315:45619');
  }
  fire('‹');
  fire('Points bar · View Gallery');
  const baselineCopies = valueOf('335:9464');
  const baselineReady = valueOf('335:9465');
  fire('Packs');
  fire(null, 'AFTER_TIMEOUT');
  fire('Bundle choice · 2');
  assert.equal(valueOf('334:9464'), 700);
  assert.equal(wallet(), openingBalance + 50);
  for (let pack = 1; pack <= 2; pack++) {
    if (pack === 1) fire('Pack interaction');
    assert.equal(activeMasterFrame(state), '328:16127');
    automaticUntil('328:20382');
    assert.equal(wallet(), openingBalance + 50 - 700);
    assert.equal(valueOf('334:9465'), 2 - pack);
    for (const front of ['328:20382', '328:20868', '328:21366', '328:21802', '328:22238']) {
      const animation = automaticUntil(front);
      if (front === '328:21802') assert.ok(animation.has('328:22716') && animation.has('328:22838'), 'Ultra Rare anticipation and foil impact');
      if (front === '328:22238') assert.ok(animation.has('328:22961') && animation.has('328:23107'), 'Legendary anticipation and foil impact');
      if (front === '328:22238' && pack === 2) {
        fire('Tap or drag the card');
        automaticUntil('328:22365');
        fire('View pack summary · tap');
      } else {
        fire('Tap or drag the card', 'ON_DRAG');
      }
    }
    automaticUntil('328:20261');
    fire('Go to Gallery');
    assert.equal(valueOf('335:9464'), baselineCopies + 5 * pack);
    assert.equal(valueOf('335:9465'), baselineReady + 5 * pack);
    if (pack === 1) fire('Packs');
  }
  const toCollect = valueOf('335:9465');
  fire('Pickup');
  fire('Create ticket');
  fire('Check status');
  assert.equal(valueOf('335:9465'), 0);
  assert.equal(valueOf('335:9466'), toCollect);
  fire('Return gallery');
  assert.match(viewport().name, /gallery/i);
  assert.equal(wallet(), openingBalance + 50 - 700);
  fire('Back');
  fire('QR bottom glass');
  for (let attempt = 0; attempt < 2; attempt++) {
    fire('Test attendee QR');
    automaticUntil('315:57437');
    assert.equal(wallet(), openingBalance + 100 - 700);
    fire('Done');
    if (attempt === 0) fire('Add more friends');
  }
});

test('a confirmed pack changes the balance once, evaluates labels in order, and rejects stale taps', () => {
  const wallet = variable('wallet', 'FLOAT');
  const opened = variable('opened', 'BOOLEAN');
  const eligible = expression('BOOLEAN', 'AND', expression('BOOLEAN', 'NOT', opened),
    expression('BOOLEAN', 'GREATER_THAN_OR_EQUAL', wallet, value('FLOAT', 700)));
  const actions = [{ type: 'CONDITIONAL', conditionalBlocks: [
    { condition: eligible, actions: [
      set('wallet', expression('FLOAT', 'SUBTRACTION', wallet, value('FLOAT', 700))),
      set('label', expression('STRING', 'ADDITION', wallet, value('STRING', ' points available'))),
      set('opened', value('BOOLEAN', true)), node('NAVIGATE', 'opening'),
    ] },
    { actions: [node('NAVIGATE', 'resume')] },
  ] }];
  const initial = createMasterState('gallery', { wallet: 2500, opened: false });
  const result = applyMasterActions(initial, actions, { expectedNavigationVersion: 0 });
  assert.deepEqual(result.variables, { wallet: 1800, opened: true, label: '1800 points available' });
  assert.equal(result.frameId, 'opening');
  assert.equal(initial.variables.wallet, 2500);
  assert.equal(applyMasterActions(result, actions, { expectedNavigationVersion: 0 }), result);
  const resumed = applyMasterActions(result, actions);
  assert.equal(resumed.frameId, 'resume');
  assert.equal(resumed.variables.wallet, 1800);
});

test('opening, swapping, closing and returning preserve the right base and overlay stack', () => {
  const home = createMasterState('home');
  const sheet = applyMasterActions(home, [node('OVERLAY', 'entry'), node('SWAP', 'sheet')]);
  assert.equal(sheet.frameId, 'home');
  assert.equal(activeMasterFrame(sheet), 'sheet');
  assert.deepEqual(sheet.history, []);
  const details = applyMasterActions(sheet, [node('NAVIGATE', 'details')]);
  assert.equal(activeMasterFrame(details), 'details');
  const previous = backMasterState(details);
  assert.equal(activeMasterFrame(previous), 'sheet');
  assert.equal(activeMasterFrame(applyMasterActions(previous, [{ type: 'CLOSE' }])), 'home');
  assert.equal(backMasterState(home), home);
});

test('instance changes and scroll requests do not navigate or interfere with another instance', () => {
  const state = createMasterState('home');
  const updated = applyMasterActions(state, [node('CHANGE_TO', 'wave'), node('SCROLL_TO', 'avatar-anchor')],
    { instanceId: 'home-avatar', sourceNodeId: 'hand' });
  assert.deepEqual(updated.variants, { 'home-avatar': 'wave' });
  assert.equal(updated.scrollRequest.nodeId, 'avatar-anchor');
  assert.equal(updated.navigationVersion, 0);
  assert.equal(activeMasterFrame(updated), 'home');
  const repeated = applyMasterActions(updated, [node('SCROLL_TO', 'avatar-anchor')]);
  assert.equal(repeated.scrollRequest.sequence, 2);
  assert.equal(applyMasterActions(updated, [node('NAVIGATE', 'missing')], { resolveFrame: () => undefined }), updated);
});

test('missing arithmetic data cannot corrupt the last valid balance', () => {
  const state = createMasterState('gallery', { wallet: 500 });
  assert.equal(evaluateValue(expression('FLOAT', 'DIVISION', value('FLOAT', 5), value('FLOAT', 0)), {}), undefined);
  const update = set('wallet', expression('FLOAT', 'ADDITION', variable('missing', 'FLOAT'), value('FLOAT', 1)));
  assert.equal(applyMasterActions(state, [update]), state);
  assert.equal(matchesTrigger({ type: 'ON_DRAG' }, { type: 'tap' }), false);
  assert.equal(matchesTrigger({ type: 'ON_KEY_DOWN', keyCodes: [39] }, { type: 'key', keyCode: 39 }), true);
});

test('automatic steps wait for entry motion and are canceled when the player leaves', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fired = [];
  const entries = [
    { id: 'early', trigger: { type: 'AFTER_TIMEOUT', timeout: 0.01 } },
    { id: 'tap', trigger: { type: 'ON_CLICK' } },
    { id: 'late', trigger: { type: 'AFTER_TIMEOUT', timeout: 0.5 } },
  ];
  const cancel = scheduleMasterTimers(entries, entry => fired.push(entry.id),
    transitionDurationMs({ type: 'SMART_ANIMATE', duration: 0.185 }));
  t.mock.timers.tick(194);
  assert.deepEqual(fired, []);
  t.mock.timers.tick(1);
  assert.deepEqual(fired, ['early']);
  cancel();
  t.mock.timers.tick(1000);
  assert.deepEqual(fired, ['early']);
});
