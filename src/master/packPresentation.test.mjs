import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { cardRarity, settlePackInventory } from './packDraw.ts';
import { populatePackPresentation } from './packPresentation.ts';
import { activeMasterFrame, applyMasterActions, createMasterState, reactionActions } from './runtime.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));
const defaults = require('./generated/variables.json');
const frame = n => '328:' + n;
const fronts = [20382, 20868, 21366, 21802, 22238].map(frame);
const backs = [20505, 20995, 21493, 21929, 22365].map(frame);

test('every slot reveals the actual design with its own rarity motion, back, and summary link', () => {
  // Exercise ordinary-to-rare, rare-to-rare, and a duplicate within one pack.
  for (const deal of [[20, 15, 15, 11, 5], [17, 20, 9, 2, 18], [9, 5, 20, 18, 19]]) {
    const count = 'VariableID:335:9463';
    const purchased = settlePackInventory(defaults, { ...defaults, [count]: defaults[count] + 1 }, () => deal);
    let state = createMasterState(frame(20231), purchased);
    const view = () => populatePackPresentation(scenes[activeMasterFrame(state)], state.variables, scenes);
    function fire(trigger, name) {
      const scene = view();
      const owner = name ? scene.hotspots.find(h => h.name === name) : scene;
      const reaction = owner?.reactions.find(r => r.trigger?.type === trigger);
      assert.ok(reaction, scene.name + ' ' + trigger + ' ' + name);
      state = applyMasterActions(state, reactionActions(reaction));
    }
    function until(id) {
      const path = [];
      while (activeMasterFrame(state) !== id) {
        const current = activeMasterFrame(state);
        assert.ok(!path.includes(current), 'Cycle at ' + current);
        path.push(current);
        fire('AFTER_TIMEOUT');
      }
      return path;
    }
    for (const [i, design] of deal.entries()) {
      const rarity = cardRarity(design);
      const path = until(fronts[i]);
      assert.equal(path.includes(frame(22716)), rarity === 'Ultra Rare');
      assert.equal(path.includes(frame(23107)), rarity === 'Legendary');
      const number = String(design).padStart(2, '0');
      assert.equal(view().layers.find(l => l.name === 'Front print').asset, 'p3d-front-' + number);
      assert.equal(view().layers.find(l => l.name === 'Slot rarity').text, rarity.toUpperCase());
      assert.equal(view().layers.find(l => l.name === 'Slot index').text, 'CARD 0' + (i + 1) + ' / 05');
      assert.equal(view().layers.some(l => l.name === 'Next in stack'), i < 4);
      fire('ON_CLICK', 'Tap or drag the card');
      until(backs[i]);
      const reverse = view().layers.find(l => l.name === 'Back print');
      assert.equal(reverse.asset, 'p3d-back-' + number);
      assert.ok(scenes[reverse.ref].layers.some(l => l.text === number + ' / 20'));
      fire('ON_DRAG', 'Tap or drag the card');
    }
    until(frame(20261));
    const summary = view();
    const thumbnails = summary.layers.filter(l => /^Award \d+$/.test(l.name));
    assert.deepEqual(thumbnails.map(l => l.asset), deal.map(id => 'p3d-front-' + String(id).padStart(2, '0')));
    const inspections = summary.hotspots.filter(h => /^Inspect \d+$/.test(h.name));
    assert.equal(inspections.length, 5);
    for (const [index, hit] of inspections.entries()) {
      const inspected = applyMasterActions(state, reactionActions(hit.reactions[0]));
      assert.equal(scenes[activeMasterFrame(inspected)].layers.find(l => l.name === 'Front print').asset,
        thumbnails[index].asset);
    }
  }
});

test('leaving a rare reveal and resuming later keeps the deal, slot and award', () => {
  const deal = [20, 3, 12, 2, 7];
  let draws = 0;
  let state = createMasterState('315:44860', defaults);
  const view = () => populatePackPresentation(scenes[activeMasterFrame(state)], state.variables, scenes);
  function fire(name) {
    const scene = view(), owner = name ? scene.hotspots.find(h => h.name === name) : scene;
    const reaction = owner.reactions.find(r => r.trigger?.type === (name ? 'ON_CLICK' : 'AFTER_TIMEOUT'));
    state = applyMasterActions(state, reactionActions(reaction), { drawPack: () => { draws++; return deal; } });
  }
  for (const action of ['Points bar · View Gallery', 'Packs', 'Bundle choice · 1', 'Pack interaction']) fire(action);
  for (let i = 0; i < 10 && activeMasterFrame(state) !== frame(22961); i++) fire();
  assert.equal(activeMasterFrame(state), frame(22961));
  fire('Save and close');
  state = createMasterState('315:44860', JSON.parse(JSON.stringify(state.variables)));
  for (const action of ['Points bar · View Gallery', 'Packs', 'Resume by touching pack']) fire(action);
  assert.equal(activeMasterFrame(state), fronts[0]);
  assert.equal(view().layers.find(l => l.name === 'Front print').asset, 'p3d-front-20');
  fire('Instant reveal');
  assert.deepEqual(view().hotspots.filter(h => h.name.startsWith('Inspect')).map(h => h.name),
    deal.map(id => 'Inspect ' + id));
  assert.equal(draws, 1);
});
