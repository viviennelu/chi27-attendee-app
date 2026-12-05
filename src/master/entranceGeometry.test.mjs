import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { robotCanvas, robotCrop } from '../art/robotGeometry.ts';
import { entrancePoses, entranceTransforms, entranceTiming, retargetEntrance } from './entranceGeometry.ts';
import { adaptMobileScene } from './mobileLayout.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));
const home = scenes['315:44860'];

function painted(greeting, key) {
  const w = greeting.w * key.sx, h = greeting.h * key.sy;
  return { x: greeting.x + (greeting.w - w) / 2 + key.x, y: greeting.y + (greeting.h - h) / 2 + key.y, w, h };
}

function close(actual, expected) {
  for (const key of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(actual[key] - expected[key]) < .001, key);
}

test('the first painted frame matches the card artwork; the last matches adapted Home on each phone', () => {
  for (const [w, h] of [[320,568], [375,667], [390,844], [360,896], [430,932]]) {
    const viewport = { x: 20, y: 31, w, h };
    const source = { x: viewport.x + (w - 104) / 2, y: viewport.y + h * .27, w: 104, h: 104 * robotCanvas.h / robotCanvas.w };
    const scale = w / home.width;
    const actor = adaptMobileScene(home, h / scale).layers.find(layer => layer.motionKey === 'Journey avatar/mini-avatar');
    const destination = { x: actor.x * scale, y: actor.y * scale, w: actor.w * scale, h: actor.h * scale };
    const poses = entrancePoses(source, { ...destination, x: destination.x + viewport.x, y: destination.y + viewport.y }, viewport);
    const keys = entranceTransforms(poses);
    const expectedSource = {
      x: source.x - viewport.x + source.w * robotCrop.x / robotCanvas.w,
      y: source.y - viewport.y + source.h * robotCrop.y / robotCanvas.h,
      w: source.w * robotCrop.w / robotCanvas.w, h: source.h * robotCrop.h / robotCanvas.h,
    };
    close(painted(poses.greeting, keys[0]), expectedSource);
    close(painted(poses.greeting, keys.at(-1)), destination);
    for (const frame of keys) {
      const pose = painted(poses.greeting, frame);
      assert.ok(pose.x >= 0 && pose.y >= 0 && pose.x + pose.w <= w && pose.y + pose.h <= h);
    }
    const atTime = ms => keys.find(key => key.offset === ms / entranceTiming.done);
    close(painted(poses.greeting, atTime(entranceTiming.greeting)), poses.greeting);
    close(painted(poses.greeting, atTime(entranceTiming.depart)), poses.greeting);
  }
});

test('an unavailable or fully scrolled-off profile avatar starts at a visible greeting pose', () => {
  const viewport = { x: 150, y: 40, w: 390, h: 844 };
  const destination = { x: 290, y: 500, w: 90, h: 197 };
  for (const source of [null, { x: 290, y: -180, w: 104, h: 147 }, { x: NaN, y: 90, w: 104, h: 147 }]) {
    const poses = entrancePoses(source, destination, viewport);
    close(poses.start, poses.greeting);
  }
});

test('resizing during the greeting keeps its painted position and still reaches the resized Home pose', () => {
  const first = entrancePoses(null, { x: 130, y: 380, w: 88, h: 192 }, { x: 0, y: 0, w: 390, h: 844 });
  const next = entrancePoses(null, { x: 110, y: 340, w: 86, h: 186 }, { x: 0, y: 0, w: 370, h: 730 });
  const elapsed = 1100;
  const keys = retargetEntrance({ keys: entranceTransforms(first), base: first.greeting },
    { keys: entranceTransforms(next), base: next.greeting }, elapsed);
  close(painted(next.greeting, keys.find(key => key.offset === elapsed / entranceTiming.done)), first.greeting);
  close(painted(next.greeting, keys.at(-1)), next.landing);
});
