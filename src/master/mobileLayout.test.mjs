import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { adaptMobileScene, isEventDetailsScene } from './mobileLayout.ts';
import { attendedSessionScene, checkInScene, eventNoteFields, hydrateMasterScenes } from './sceneManifest.ts';
import { prepareFriendScene, friendTileAsset } from './friendScenes.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));
const at = (id, height) => adaptMobileScene(scenes[id], height);
const named = (nodes, name) => nodes.find(n => n.name === name);
const close = (a, b) => assert.ok(Math.abs(a - b) < .01, `${a} differs from ${b}`);

test('event details fit the viewport while entry artwork starts below it', () => {
  for (const scene of Object.values(scenes).filter(isEventDetailsScene)) {
    for (const height of [420, 598, 720, 960]) {
      const fitted = adaptMobileScene(scene, height);
      const sheet = fitted.layers[0];
      assert.equal(fitted.height, height);
      assert.equal(sheet.w, scene.width);
      if (scene.layers[0].y >= scene.height) close(sheet.y, height);
      else {
        assert.ok(sheet.y >= 0);
        close(sheet.y + sheet.h, height);
        assert.ok(fitted.hotspots.every(h => h.y >= 0 && h.y + h.h <= height));
      }
    }
  }
});

test('check-in and attended notes fit both fields and the return button in one viewport', () => {
  for (const [id, height] of [checkInScene, attendedSessionScene].flatMap(id =>
    [420, 566, 720, 844, 960].map(height => [id, height]))) {
    const scene = at(id, height);
    const fields = eventNoteFields.map(field => scene.layers.find(layer => layer.id === field.boxId));
    const done = named(scene.hotspots, 'Save & return to schedule');
    assert.equal(scene.height, height);
    assert.ok(scene.layers.every(layer => layer.y >= 0 && layer.y + layer.h <= height));
    assert.ok(fields[0].y + fields[0].h < fields[1].y);
    assert.ok(fields[1].y + fields[1].h < done.y && done.y + done.h <= height);
  }
});

test('Friends fits the viewport and keeps Add more friends visible and tappable', () => {
  for (const height of [300, 566, 720, 844, 960]) {
    const friends = adaptMobileScene(prepareFriendScene(scenes['315:57457'], 'Alex Morgan'), height);
    const button = named(friends.layers, 'Add more friends');
    const target = named(friends.hotspots, 'Add more friends');
    const friend = named(friends.hotspots, 'Alex Morgan — open personal card');
    const tile = friends.layers.find(layer => layer.asset === friendTileAsset);
    assert.deepEqual([tile.x, tile.y, tile.w, tile.h], [friend.x, friend.y, friend.w, friend.h]);
    assert.equal(friends.height, height);
    assert.ok(friend.y + friend.h < button.y);
    assert.ok(button.y + button.h < height);
    assert.deepEqual([button.x, button.y, button.w, button.h], [target.x, target.y, target.w, target.h]);
  }
});

test('the friend confirmation keeps the status and Done button around a scrollable profile and meeting', () => {
  for (const height of [420, 566, 720, 844, 960]) {
    const confirmation = adaptMobileScene(prepareFriendScene(scenes['315:57437'], 'Alex Morgan'), height);
    const status = named(confirmation.layers, 'Added status');
    const target = named(confirmation.hotspots, 'Done');
    const button = confirmation.layers.find(layer => layer.name === 'Done' && layer.type === 'rect');
    assert.equal(confirmation.height, height);
    assert.ok(confirmation.layers.every(layer => layer.y >= 0 && layer.y + layer.h <= height));
    assert.ok(status.y + status.h < target.y - 100);
    assert.equal(confirmation.friendMeeting.place, 'Animals & Nature · Exhibit Hall');
    assert.deepEqual([button.x, button.y, button.w, button.h], [target.x, target.y, target.w, target.h]);
  }
});

test('original dimensions are unchanged and Home keeps its reading and navigation controls at phone width', () => {
  for (const height of [598, 693, 812, 944]) {
    const source = scenes['315:44860'];
    assert.equal(adaptMobileScene(source, 844), source);
    const home = at(source.id, height);
    assert.equal(home.height, height);
    const schedule = named(home.layers, 'schedule-card');
    const points = named(home.hotspots, 'Points bar · View Gallery');
    const robot = named(home.layers, 'mini-avatar');
    const sourceRobot = named(source.layers, 'mini-avatar');
    const arrow = named(home.layers, 'Visible map gesture arrow');
    const qr = named(home.layers, 'QR bottom glass'), target = named(home.hotspots, qr.name);
    assert.equal(schedule.w, 386);
    assert.equal(points.w, 350);
    assert.ok(points.y + points.h <= robot.y);
    close(robot.w / robot.h, sourceRobot.w / sourceRobot.h);
    assert.ok(robot.h >= 100);
    assert.ok(arrow.y + arrow.h < qr.y);
    assert.ok(qr.y + qr.h <= height);
    assert.deepEqual([qr.x, qr.y, qr.w, qr.h], [target.x, target.y, target.w, target.h]);
    const wave = named(home.layers, 'CHI wave footer');
    close(wave.y + wave.h, height);
    assert.equal(wave.w, 390);
    assert.equal(named(home.layers, 'Continuous Pittsburgh skyline and arch bridge').w, 390);
  }
});

test('the venue map keeps visual markers aligned with hit areas while the recommendation list changes height', () => {
  const map = at('315:45185', 675), base = scenes[map.id];
  const scroll = map.scrolls[0], original = base.scrolls[0];
  close(scroll.y + scroll.h, 675);
  const row = map.hotspots.find(n => n.scrollId === scroll.id && n.name === 'Recommendation 1');
  const source = base.hotspots.find(n => n.id === row.id);
  assert.equal(row.w, source.w);
  assert.equal(row.h, source.h);
  close(row.y - scroll.y, source.y - original.y);
  const robot = named(map.layers, 'Journey avatar'), src = named(base.layers, 'Journey avatar');
  close(robot.w / robot.h, src.w / src.h);
  const toggle = named(map.hotspots, 'Venue overview eye toggle');
  assert.deepEqual([toggle.x, toggle.y, toggle.w, toggle.h],
    [named(map.layers, toggle.name)].flatMap(n => [n.x, n.y, n.w, n.h]));
  assert.ok(scroll.contentH > scroll.h);
});

test('Gallery uses available height for the binder and preserves the final row and bottom action', () => {
  const source = scenes['328:15712'];
  for (const height of [595, 735, 962]) {
    const gallery = at(source.id, height), binder = gallery.scrolls[0];
    assert.equal(binder.y, 195);
    close(binder.y + binder.h, height - 101);
    assert.equal(binder.contentH, source.scrolls[0].contentH);
    const footer = named(gallery.layers, 'Footer glass tray');
    close(footer.y + footer.h, height);
    const last = named(gallery.hotspots, 'Design 20');
    assert.equal(last.y, named(source.hotspots, last.name).y);
    assert.ok(last.y + last.h <= binder.y + binder.contentH);
    assert.equal(last.scrollId, binder.id);
  }
});

test('room and stair artwork includes its optical padding on every floor and walking frame', () => {
  const stairName = 'Stairs and elevator enclosure';
  const west = named(scenes['315:46514'].layers, stairName);
  const east = named(scenes['315:46727'].layers, stairName);
  // The scene edge clips opposite sides of the stair glow on these two floors.
  assert.notEqual(west.asset, east.asset);
  const observed = new Map();
  for (const scene of Object.values(scenes)) {
    const blocks = scene.layers.filter(l => l.type === 'image' && (
      l.name === stairName || /^Map fixed \/ \d+ \/ Rectangle$/.test(l.name) ||
      (scene.name.startsWith('Venue overview') && /^(Exhibit Hall|Room [A-G])$/.test(l.name))
    ));
    for (const layer of blocks) {
      if (!observed.has(layer.asset)) {
        const png = readFileSync(new URL(`../../assets/master/${layer.asset}.png`, import.meta.url));
        observed.set(layer.asset, [png.readUInt32BE(16), png.readUInt32BE(20)]);
      }
      assert.deepEqual(observed.get(layer.asset), [Math.ceil(layer.w), Math.ceil(layer.h)], scene.name);
      if (layer.w === west.w && layer.h === west.h) {
        assert.equal(layer.asset, layer.x === 0 ? east.asset : west.asset, scene.name);
      }
    }
  }
});

test('personal card fills below the tabs, scanner stays square and event sheets open from the correct bottom edge', () => {
  for (const h of [582, 696, 918]) {
    const card = at('315:56181', h);
    const panel = card.layers.find(n => n.id === '315:56194');
    close(panel.y + panel.h, h - 30);
    const scanner = at('315:56161', h);
    const frame = named(scanner.layers, 'Camera viewfinder');
    const hint = named(scanner.layers, 'Position a CHI QR code inside the frame');
    close(frame.w, frame.h);
    assert.ok(frame.y > 158 && frame.y + frame.h < hint.y);
    assert.ok(hint.y + hint.h < named(scanner.hotspots, 'Test event QR').y);
    const entered = at('315:55446', h), waiting = at('315:55478', h);
    close(entered.layers[0].y + entered.layers[0].h, entered.height);
    close(waiting.layers[0].y, waiting.height);
  }
});
