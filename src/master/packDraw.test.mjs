import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { drawPack, getActivePack, getPackInventory, getPackNewFlags } from './packDraw.ts';
import { restoreMasterVariables } from './demoWallet.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';
import { activeMasterFrame, applyMasterActions, createMasterState, reactionActions } from './runtime.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));
const defaults = restoreMasterVariables(require('./generated/variables.json'));
const confirm = '328:16127', gallery = '328:15712';
const charge = scenes[confirm].reactions.find(r => r.trigger.type === 'AFTER_TIMEOUT').actions;
const open = (state, drawPack) => applyMasterActions(state, charge,
  { expectedNavigationVersion: state.navigationVersion, drawPack });
const tap = (state, name) => applyMasterActions(state,
  reactionActions(scenes[activeMasterFrame(state)].hotspots.find(h => h.name === name).reactions[0]));
const prepaid = 'VariableID:334:9465', wallet = 'VariableID:328:12215';

test('each slot has the advertised probability for every design and duplicates are possible', () => {
  const counts = Array(20).fill(0);
  for (let bucket = 0; bucket < 200; bucket++) {
    const cards = drawPack(() => (bucket + .5) / 200);
    assert.equal(cards.length, 5);
    assert.ok(cards.every(id => id === cards[0]));
    counts[cards[0] - 1]++;
  }
  assert.deepEqual(counts, [...Array(8).fill(16), ...Array(6).fill(8), ...Array(4).fill(5), 2, 2]);
  const samples = [0, .64, .88, .98, .999];
  assert.deepEqual(drawPack(() => samples.shift()), [1, 9, 15, 19, 20]);
});

test('charge, award, resume, pickup and prepaid opening use the same persisted per-design counts', () => {
  let state = createMasterState(confirm, { ...defaults, 'VariableID:334:9463': 2, 'VariableID:334:9464': 700 });
  const baseline = getPackInventory(state.variables);
  const total = (rows, field) => rows.reduce((sum, row) => sum + row[field], 0);
  assert.equal(total(baseline, 'owned'), 14);
  const first = [20, 20, 2, 12, 3];
  state = open(state, () => first);
  assert.deepEqual(getActivePack(state.variables), first);
  assert.deepEqual(getPackNewFlags(state.variables), [true, false, false, true, false]);
  const inventory = getPackInventory(state.variables);
  assert.deepEqual(inventory[19], { owned: 2, ready: 2, ticket: 0 });
  assert.deepEqual(inventory[7], baseline[7], 'the original scripted awards are gone');
  assert.deepEqual(inventory[1], { owned: 2, ready: 1, ticket: 0 });
  assert.equal(total(inventory, 'owned'), 19);
  assert.equal(state.variables[wallet], 50);
  assert.equal(state.variables[prepaid], 1);
  const saved = restoreMasterVariables(defaults, JSON.parse(JSON.stringify(state.variables)));
  state = open(createMasterState(confirm, saved), () => assert.fail('a resumed pack must not reroll'));
  assert.equal(activeMasterFrame(state), '328:20257');
  assert.deepEqual(getActivePack(state.variables), first);
  state = tap(createMasterState(gallery, state.variables), 'Pickup');
  const reserved = getPackInventory(state.variables);
  assert.deepEqual(reserved[19], { owned: 2, ready: 0, ticket: 2 });
  assert.equal(total(reserved, 'ready'), 0);
  assert.equal(total(reserved, 'ticket'), 10);
  state = tap(state, 'Back to Gallery');
  const instant = scenes['328:20382'].hotspots.find(h => h.name === 'Instant reveal');
  state = applyMasterActions(createMasterState('328:20382', state.variables), reactionActions(instant.reactions[0]));
  state = tap(state, 'Open next prepaid pack');
  const second = [12, 1, 15, 1, 18];
  state = open(state, () => second);
  const after = getPackInventory(state.variables);
  assert.deepEqual(getActivePack(state.variables), second);
  assert.deepEqual(getPackNewFlags(state.variables), [false, false, true, false, true]);
  assert.equal(state.variables[wallet], 50);
  assert.equal(state.variables[prepaid], 0);
  assert.deepEqual(after[19], reserved[19]);
  assert.deepEqual(after[11], { owned: 2, ready: 1, ticket: 1 });
  assert.equal(total(after, 'owned'), 24);
  assert.equal(total(after, 'ready'), 5);
  assert.equal(total(after, 'ticket'), 10);
  assert.equal(state.variables['VariableID:335:9476'], defaults['VariableID:335:9476']);
});

test('an unaffordable confirmation never deals and old attendee collections retain earlier awards', () => {
  const blocked = open(createMasterState(confirm, { ...defaults, [wallet]: 0 }), () => assert.fail('unpaid draw'));
  assert.equal(getActivePack(blocked.variables), undefined);
  const saved = { ...defaults, 'VariableID:335:9477': 4, 'VariableID:335:9478': 2,
    'VariableID:335:9539': 1, 'VariableID:335:9505': 2, 'VariableID:335:9506': 2 };
  const previous = getPackInventory(saved);
  assert.deepEqual(previous[0], { owned: 4, ready: 2, ticket: 1 });
  assert.deepEqual(previous[15], { owned: 2, ready: 2, ticket: 0 });
  assert.equal(previous[9].owned, 1);
});
