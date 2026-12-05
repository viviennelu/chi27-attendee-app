import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { demoFriend, savedFriendCard, snapshotFriendCard } from './friendProfile.ts';
import { prepareFriendScene } from './friendScenes.ts';
import { hydrateMasterScenes } from './sceneManifest.ts';

const require = createRequire(import.meta.url);
const scenes = hydrateMasterScenes(require('./generated/scenes.json'));

test('a collected card restores the other attendee’s own visible answers and customization', () => {
  const answers = { ...demoFriend, name: 'Sam Rivera', pron: 'custom', pronC: 'ey/em',
    card: 'lilac', av: { c: 'yellow', a: 'beanie' }, topics: [], custom: ['Playtesting'],
    affKind: 'private', aff: 'Former affiliation', role: 'Graduate student', roleOther: 'Past custom role',
    twoRoles: false, role2: 'Old second role', fun: 'Ask me about clay controllers.', pts: 924, step: 5 };
  const restored = savedFriendCard(snapshotFriendCard(answers));
  assert.deepEqual(restored, { ...demoFriend, name: answers.name, pron: 'custom', pronC: 'ey/em',
    card: 'lilac', av: answers.av, topics: [], custom: ['Playtesting'], affKind: 'private', aff: '',
    role: answers.role, role2: '', roleOther: '', fun: answers.fun });
});

test('older or unreadable demo saves can still open their original sample friend', () => {
  for (const value of [undefined, '{}', 'broken', JSON.stringify({ ...demoFriend, av: null }),
    JSON.stringify({ ...demoFriend, topics: [false] })]) {
    assert.equal(savedFriendCard(value), demoFriend);
  }
});

test('all six scan poses keep the viewer and their friend distinct and identify the matched friend', () => {
  const poses = Object.values(scenes).filter(s => /^Connection animation [1-6]$/.test(s.name));
  assert.equal(poses.length, 6);
  for (const s of poses) {
    const { layers } = prepareFriendScene(s, 'Sam Rivera');
    assert.deepEqual(layers.filter(l => l.asset?.startsWith('connection-avatar/')).map(l => l.asset),
      ['connection-avatar/self', 'connection-avatar/friend']);
    assert.ok(!layers.some(l => l.text === 'A' || l.text === 'J'));
    if (s.name.endsWith('6')) assert.ok(layers.some(l => l.text === 'You’ve connected with Sam Rivera'));
  }
});
