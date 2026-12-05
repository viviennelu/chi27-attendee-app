import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { restoreMasterVariables } from './demoWallet.ts';
import { projectMasterScene } from './projectVariants.ts';
import { attendedSessionScene, checkInScene, eventNoteFields, eventNoteKey, eventNoteValue, hydrateMasterScenes, populateSchedule, withScheduledCheckIn } from './sceneManifest.ts';
import {
  activeMasterFrame, applyMasterActions, backMasterState, createMasterState,
  evaluateValue, isAutomaticMapStep, matchesTrigger, reactionActions, scheduleMasterTimers, transitionDurationMs,
} from './runtime.ts';

const value = (type, v) => ({ type, resolvedType: type, value: v });
const variable = (id, resolvedType) => ({ type: 'VARIABLE_ALIAS', resolvedType, value: { type: 'VARIABLE_ALIAS', id } });
const expression = (resolvedType, expressionFunction, ...expressionArguments) => ({
  type: 'EXPRESSION', resolvedType, value: { expressionFunction, expressionArguments },
});
const node = (navigation, destinationId) => ({ type: 'NODE', navigation, destinationId });
const set = (variableId, variableValue) => ({ type: 'SET_VARIABLE', variableId, variableValue });
const readMasterData = file => JSON.parse(readFileSync(new URL('./generated/' + file, import.meta.url), 'utf8'));

test('checked-in event notes survive reload and reopen from Attended Sessions without granting points', () => {
  const scenes = hydrateMasterScenes(readMasterData('scenes.json'));
  const defaults = restoreMasterVariables(readMasterData('variables.json'));
  const schedule = scenes['315:45619'];
  const press = (state, hotspot) => applyMasterActions(state, withScheduledCheckIn(reactionActions(hotspot.reactions[0]), state.variables));
  assert.equal(populateSchedule(schedule, defaults, scenes).hotspots.some(h => h.id.startsWith('attended-card/')), false);

  const scanner = scenes['315:56161'];
  const saved = {
    ...defaults,
    'savedSession/Patient-Centered AI': 'Room 321\n11:15 AM',
    'savedSession/Human–AI Interaction': 'Exhibit Hall\n10:15 AM',
  };
  let state = press(createMasterState(scanner.id, saved), scanner.hotspots.find(h => h.name === 'Test event QR'));
  assert.equal(activeMasterFrame(state), checkInScene);
  assert.equal(state.variables.checkedInSessionTitle, 'Patient-Centered AI');
  assert.equal(state.variables.checkedInSessionRoom, 'Room 321');
  const entries = ['Try a different study design.\nCompare results.', 'How did you recruit participants?'];
  state = applyMasterActions(state, eventNoteFields.map((field, index) =>
    set(eventNoteKey(state.variables, field.key), { value: entries[index] })));
  state = press(state, scenes[checkInScene].hotspots.find(h => h.name === 'Save & return to schedule'));
  assert.equal(activeMasterFrame(state), schedule.id);
  assert.equal(state.scrollRequest?.nodeId, 'attended-heading');

  const restored = restoreMasterVariables(defaults, JSON.parse(JSON.stringify(state.variables)));
  const page = populateSchedule(schedule, restored, scenes);
  assert.equal(page.layers.find(l => l.id === 'attended-heading').text, 'Attended Sessions · 1');
  assert.equal(page.layers.find(l => l.id === 'attended-title/Patient-Centered AI').text, 'Patient-Centered AI');
  assert.equal(page.layers.find(l => l.id === '315:45624').text, 'Saved sessions · 1');
  assert.ok(!page.layers.some(l => l.id === '315:45628/Patient-Centered AI'));
  assert.ok(page.layers.some(l => l.id === '315:45628/Human–AI Interaction'));
  for (const id of ['315:45623', '315:45624', '315:45628/Human–AI Interaction', 'attended-heading']) {
    assert.equal(page.layers.find(l => l.id === id).scrollId, page.scrolls[0].id);
  }
  const reopened = press(createMasterState(schedule.id, restored), page.hotspots.find(h => h.id === 'attended-card/Patient-Centered AI'));
  assert.equal(activeMasterFrame(reopened), attendedSessionScene);
  assert.deepEqual(eventNoteFields.map(field => eventNoteValue(reopened.variables, field.key)), entries);
  assert.equal(reopened.variables['VariableID:328:12215'], state.variables['VariableID:328:12215']);
  assert.equal(activeMasterFrame(press(reopened, scenes[attendedSessionScene].hotspots[0])), schedule.id);

  const next = press(createMasterState(scanner.id, restored), scanner.hotspots.find(h => h.name === 'Test event QR'));
  assert.equal(next.variables.checkedInSessionTitle, 'Human–AI Interaction');
  assert.equal(eventNoteValue(next.variables, eventNoteFields[0].key), '');
  const nextPage = populateSchedule(schedule, next.variables, scenes);
  assert.equal(nextPage.layers.find(l => l.id === 'attended-heading').text, 'Attended Sessions · 2');
  assert.equal(nextPage.layers.find(l => l.id === '315:45624').text, 'Saved sessions · 0');
});

test('Back after either stair walk returns to the previous floor and never replays an animation frame', () => {
  const scenes = hydrateMasterScenes(readMasterData('scenes.json'));
  for (const [from, to] of [['315:46514', '315:46727'], ['315:46727', '315:46514']]) {
    const departure = scenes[from].hotspots.flatMap(h => h.reactions).find(r => r.trigger?.type === 'ON_CLICK'
      && reactionActions(r).some(a => a.navigation === 'NAVIGATE' && scenes[a.destinationId]
        && isAutomaticMapStep(scenes[a.destinationId])));
    assert.ok(departure);
    const travel = (state, r) => applyMasterActions(state, reactionActions(r),
      { rememberCurrentRoute: !isAutomaticMapStep(scenes[state.frameId]) });
    let state = travel(createMasterState(from), departure);
    const visited = new Set();
    while (isAutomaticMapStep(scenes[state.frameId])) {
      assert.ok(!visited.has(state.frameId));
      visited.add(state.frameId);
      const tick = scenes[state.frameId].reactions.find(r => r.trigger?.type === 'AFTER_TIMEOUT');
      const backedOut = backMasterState(state);
      assert.equal(backedOut.frameId, from);
      assert.equal(applyMasterActions(backedOut, reactionActions(tick),
        { expectedNavigationVersion: state.navigationVersion }), backedOut);
      state = travel(state, tick);
    }
    assert.equal(state.frameId, to);
    assert.deepEqual(state.history.map(route => route.frameId), [from]);
    assert.equal(backMasterState(state).frameId, from);
  }
});

test('the exported attendee journey credits check-in once, opens two prepaid packs and reserves their copies for pickup', () => {
  const scenes = hydrateMasterScenes(readMasterData('scenes.json'));
  const defaults = restoreMasterVariables(readMasterData('variables.json'));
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
  assert.equal(openingBalance, 750);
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
  const previousReceipt = valueOf('335:9476');
  fire('Pickup');
  assert.deepEqual(viewport().hotspots.map(h => h.name), ['Back to Gallery']);
  assert.ok(viewport().layers.some(l => l.type === 'pickup-qr'));
  assert.equal(valueOf('335:9474'), toCollect + ' cards reserved in this ticket');
  const ticket = valueOf('335:9635');
  assert.match(ticket, /^CHI-\d+$/);
  fire('Back to Gallery');
  assert.match(viewport().name, /gallery/i);
  fire('Pickup');
  assert.equal(valueOf('335:9635'), ticket);
  fire('Back to Gallery');
  assert.equal(valueOf('335:9466'), toCollect);
  assert.equal(valueOf('236:3245'), true, 'the ticket remains pending pickup');
  assert.equal(valueOf('335:9476'), previousReceipt);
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

test('fresh and migrated demo wallets can buy two packs for 700 and carry their remaining entitlement', () => {
  const scenes = hydrateMasterScenes(readMasterData('scenes.json'));
  const defaults = readMasterData('variables.json');
  const wallet = 'VariableID:328:12215', rail = 'VariableID:335:9524', prepaid = 'VariableID:334:9465';
  const funded = restoreMasterVariables(defaults);
  const restored = restoreMasterVariables(defaults, { ...defaults, [wallet]: 2500 });
  assert.deepEqual(funded, restored);
  assert.equal(funded[wallet], 750);
  assert.equal(funded[rail], 135);
  const offer = scenes['335:9526'];
  for (const tier of [1, 2, 3]) {
    const control = offer.hotspots.find(h => h.name === 'Bundle choice · ' + tier);
    const label = offer.layers.find(l => l.motionKey === control.name + '/Affordable state/Select');
    assert.equal(funded[control.bindings.visible], tier <= 2);
    assert.equal(funded[label.bindings.visible], tier <= 2);
  }
  function buyTwo(variables) {
    let state = createMasterState(offer.id, variables);
    for (const [id, name] of [[offer.id, 'Bundle choice · 2'], ['328:15714', 'Pack interaction'], ['328:16127', null]]) {
      assert.equal(activeMasterFrame(state), id);
      const owner = name ? scenes[id].hotspots.find(h => h.name === name) : scenes[id];
      const interaction = owner.reactions.find(r => r.trigger.type === (name ? 'ON_CLICK' : 'AFTER_TIMEOUT'));
      state = applyMasterActions(state, interaction.actions, owner);
    }
    return state.variables;
  }
  for (const initial of [funded, restored]) {
    const paid = buyTwo(initial);
    assert.equal(paid[wallet], 50);
    assert.ok(Math.abs(paid[rail] - 6) < .0001);
    assert.equal(paid[prepaid], 1);
    assert.equal(restoreMasterVariables(defaults, paid)[wallet], 50);
  }
  // An old install actually spent 700 from its 2,500 grant and still has an unopened pack.
  const oldPurchase = buyTwo({ ...defaults, [wallet]: 2500 });
  const migrated = restoreMasterVariables(defaults, oldPurchase);
  assert.equal(migrated[wallet], 50);
  assert.equal(migrated[prepaid], oldPurchase[prepaid]);
  assert.equal(migrated['VariableID:236:3243'], oldPurchase['VariableID:236:3243']);
  const oldEarned = { ...oldPurchase, [wallet]: 1850, 'VariableID:328:12216': 90, 'VariableID:328:12223': true };
  const earned = restoreMasterVariables(defaults, oldEarned);
  assert.equal(earned[wallet], 100);
  assert.equal(earned['VariableID:328:12216'], 90);
  assert.equal(earned['VariableID:328:12223'], true);
  assert.deepEqual(restoreMasterVariables(defaults, earned), earned);
  const exhausted = restoreMasterVariables(defaults, { ...oldPurchase, [wallet]: 1000 });
  assert.equal(exhausted[wallet], 0);
  assert.equal(exhausted[rail], 0.01);
  assert.equal(exhausted[prepaid], 1);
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
