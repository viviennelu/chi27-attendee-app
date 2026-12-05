import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { populateHomeSchedule } from './homeSchedule.ts';
import { adaptMobileScene } from './mobileLayout.ts';
import { hydrateMasterScenes, populateSchedule } from './sceneManifest.ts';
import { activeMasterFrame, applyMasterActions, createMasterState, reactionActions } from './runtime.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));
const defaults = require('./generated/variables.json');
const mondayHome = '315:44860';
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const titles = ['Patient-Centered AI', 'Human–AI Interaction', 'Digital Healthcare UX',
  'Designing for Digital Privacy', 'Exploring Embodied Play'];
const button = (scene, name) => scene.hotspots.find(h => h.name === name);
const tap = (state, target) => applyMasterActions(state, reactionActions(target.reactions[0]));
const home = state => populateHomeSchedule(scenes[state.frameId], state.variables, scenes);

test('each weekday is reachable directly, with exactly one vector highlight and a finger-sized target', () => {
  for (let from = 0; from < 5; from++) {
    for (let to = 0; to < 5; to++) {
      const start = createMasterState(mondayHome, { ...defaults, homeScheduleDay: from });
      const state = tap(start, button(home(start), days[to]));
      for (const h of [568, 844, 960]) {
        const view = adaptMobileScene(home(state), h);
        assert.equal(view.layers.find(l => l.motionKey === 'week-date-picker/title').text, days[to] + ', May ' + (10 + to));
        const targets = view.hotspots.filter(h => h.selected !== undefined);
        assert.equal(targets.length, 5);
        const selected = targets.filter(h => h.selected);
        assert.equal(selected.length, 1);
        assert.equal(selected[0].name, days[to]);
        assert.ok(selected[0].w >= 44 && selected[0].h >= 44);
        const pills = view.layers.filter(l => l.type === 'day-highlight');
        assert.equal(pills.length, 1);
        assert.equal(pills[0].x + pills[0].w / 2, selected[0].x + selected[0].w / 2);
        assert.ok(!view.layers.some(l => l.asset === 'a1qznprg1t4dwms'));
      }
    }
  }
});

test('all five category labels share the Paper baseline and have a matching topic bubble', () => {
  const categories = [
    ['Paper', '#9cbdff', '#9dbef9'], ['Poster', '#a8d9a8', '#32734c'],
    ['Panel', '#ffd970', '#8a610d'], ['Meet-Up', '#bd91eb', '#7946a6'], ['Demo', '#f2ab5e', '#a55213'],
  ];
  for (const height of [568, 844, 960]) {
    let monday;
    for (const [day, [name, fill, color]] of categories.entries()) {
      const state = createMasterState(mondayHome, { ...defaults, homeScheduleDay: day });
      const { layers } = adaptMobileScene(home(state), height);
      const label = layers.find(l => l.text === name);
      const bubble = layers.find(l => l.type === 'schedule-bubble');
      assert.equal(bubble.text, '01');
      assert.equal(bubble.fill, fill);
      assert.equal(label.color, color);
      const geometry = [label.x, label.y, label.h, label.font, label.fontWeight, label.fontSize, label.lineHeight];
      if (day === 0) monday = geometry;
      assert.deepEqual(geometry, monday);
      const title = layers.find(l => l.text === titles[day]);
      assert.ok(title.y + title.h <= label.y, 'Space above ' + name);
    }
  }
});

test('each suggestion opens the matching event, saves its room and time, and retains its day on Home', () => {
  let state = createMasterState(mondayHome, defaults);
  for (const [i, name] of days.entries()) {
    state = tap(state, button(home(state), name));
    const view = home(state), title = titles[i];
    assert.ok(view.layers.some(l => l.text === title));
    state = tap(state, button(view, i === 0 ? 'Home suggestion — ' + title : title));
    const detail = scenes[activeMasterFrame(state)];
    assert.equal(state.lastTransition.type, 'BOTTOM_SHEET');
    assert.ok(detail.layers.some(l => l.text === title));
    const time = detail.layers.find(l => l.text?.startsWith('Session time: ')).text.slice(14);
    assert.ok(view.layers.some(l => l.text === time));
    state = tap(state, button(detail, 'Add button'));
    state = tap(state, button(detail, '×'));
    assert.equal(state.overlays.length, 0);
    assert.equal(button(home(state), name).selected, true);
    state = tap(state, button(home(state), 'Schedule bottom glass'));
    const itinerary = populateSchedule(scenes[activeMasterFrame(state)], state.variables, scenes);
    assert.ok(button(itinerary, title));
    state = tap(state, button(itinerary, '‹'));
    assert.equal(button(home(state), name).selected, true);
    const reload = createMasterState(mondayHome, JSON.parse(JSON.stringify(state.variables)));
    assert.equal(button(home(reload), name).selected, true);
  }
});
