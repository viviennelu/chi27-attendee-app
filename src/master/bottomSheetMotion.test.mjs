import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { bottomSheetTravel, homeQuestSheetTransition } from './bottomSheetMotion.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';
import { adaptMobileScene } from './mobileLayout.ts';
import { populateHomeSchedule } from './homeSchedule.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));

test('every Home recommendation opens its settled card as one bottom sheet over that Home', () => {
  const targets = new Set();
  for (let day = 0; day < 5; day++) {
    const home = populateHomeSchedule(scenes['315:44860'], { homeScheduleDay: day }, scenes);
    const tile = home.hotspots.find(h => h.motionKey?.startsWith('Home suggestion'));
    assert.ok(tile, home.name);
    const open = tile.reactions.flatMap(r => r.actions ?? []).find(a => a.navigation === 'OVERLAY');
    assert.deepEqual(open.transition, homeQuestSheetTransition);
    const detail = scenes[open.destinationId];
    targets.add(detail.id);
    assert.ok(detail.layers.some(l => l.text === 'EVENT DETAILS'));
    assert.ok(detail.layers[0].y < detail.height);
    assert.ok(!detail.reactions.some(r => r.trigger?.type === 'AFTER_TIMEOUT'));
    for (const height of [420, 582, 650, 844, 960]) {
      const adapted = adaptMobileScene(detail, height);
      const cardTop = adapted.layers[0].y;
      assert.equal(cardTop + bottomSheetTravel(cardTop, height, adapted.height), height);
      const close = adapted.hotspots.find(h => h.name === '×');
      assert.ok(close.y >= cardTop && close.y + close.h <= height);
    }
  }
  assert.equal(targets.size, 5);
});
