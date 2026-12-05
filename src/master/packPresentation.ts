import type { MasterLayer } from './MasterScene';
import type { InteractiveMasterScene } from './projectVariants';
import type { FigmaAction, FigmaReaction, MasterVariables } from './runtime';
import { cardRarity, getActivePack, getPackNewFlags } from './packDraw.ts';

type Scene = InteractiveMasterScene & { reactions: readonly FigmaReaction[] };
type Library = Readonly<Record<string, Scene>>;
type Rarity = ReturnType<typeof cardRarity>;
const cursor = 'VariableID:270:10852';
const frame = (id: number) => '328:' + id;
const twoDigits = (id: number) => String(id).padStart(2, '0');

// The five authored sets have distinct controls; only the reveal choreography
// is shared. The final slot always finishes the pack instead of showing a deck edge.
const slots = [
  { entry: 20263, front: 20382, toBack: 20441, toFront: 20622, away: 20687 },
  { entry: 20745, front: 20868, toBack: 20929, toFront: 21116, away: 21183 },
  { entry: 21243, front: 21366, toBack: 21427, toFront: 21614, away: 21681 },
  { entry: 20263, front: 21802, toBack: 21863, toFront: 22050, away: 22117 },
  { entry: 20263, front: 22238, toBack: 22299, toFront: 22486, away: 22553 },
];
const approachFrom = [20231, ...slots.slice(0, 4).map(s => s.away)].map(frame);
const authoredEntry = [20263, 20745, 21243, 22677, 22914].map(frame);
const theme = {
  Common: { ink: '#294270', stars: '★', style: 20382 },
  Uncommon: { ink: '#32734c', stars: '★★', style: 20382 },
  'Ultra Rare': { ink: '#2067a4', stars: '★★★', style: 21802 },
  Legendary: { ink: '#715016', stars: '★★★★', style: 22238 },
};
const summaryFrames = new Set([20261, 22553, 22615].map(frame));

function changeReactions(reactions: readonly FigmaReaction[], change: (action: FigmaAction) => FigmaAction) {
  function visit(action: FigmaAction): FigmaAction {
    return action.conditionalBlocks ? { ...action, conditionalBlocks: action.conditionalBlocks.map(block => ({
      ...block, actions: block.actions.map(visit),
    })) } : change(action);
  }
  return reactions.map(r => r.actions ? { ...r, actions: r.actions.map(visit) }
    : r.action ? { ...r, action: visit(r.action) } : r);
}

function revealEntry(slot: number, rarity: Rarity) {
  return rarity === 'Legendary' ? 22914 : rarity === 'Ultra Rare' ? 22677 : slots[slot].entry;
}

function routeIntoSlot(action: FigmaAction, slot: number, rarity: Rarity): FigmaAction {
  if (action.variableId === cursor) return { ...action, variableValue: { value: slot + 1 } };
  if (action.navigation !== 'NAVIGATE' || action.destinationId !== authoredEntry[slot]) return action;
  const duration = rarity === 'Legendary' ? .34 : rarity === 'Ultra Rare' ? .26 : .09;
  return { ...action, destinationId: frame(revealEntry(slot, rarity)), transition: { type: 'DISSOLVE', ...action.transition, duration } };
}

function cardDetailId(design: number) { return frame(16069 + 2 * (design - 1)); }

function printLayer(layer: MasterLayer, design: number, scenes: Library): MasterLayer {
  if (layer.name !== 'Front print' && (layer.name !== 'Back print' || !layer.asset?.startsWith('p3d-back-'))) return layer;
  const print = scenes[cardDetailId(design)].layers.find(l => l.name === layer.name)!;
  return { ...layer, asset: print.asset, contentKey: print.contentKey, type: print.type, ref: print.ref };
}

function summary(scene: Scene, pack: readonly number[], flags: readonly boolean[] | undefined, scenes: Library): Scene {
  const awards = scene.layers.filter(l => /^Award \d+$/.test(l.name));
  const roots = new Map(awards.map((l, index) => [l.id, pack[index]]));
  const fresh = flags?.filter(Boolean).length;
  let badge = 0, inspect = 0;
  return {
    ...scene,
    layers: scene.layers.flatMap((l): MasterLayer[] => {
      const design = roots.get(l.id);
      if (design) {
        const asset = 'p3d-front-' + twoDigits(design);
        return [{ ...l, name: 'Award ' + design, type: 'image', asset, contentKey: asset }];
      }
      if (l.instancePath?.some(id => roots.has(id)) || l.name.startsWith('Repeat · ')) return [];
      if (l.name === 'Award status') {
        const text = fresh === undefined ? 'Saved to your collection' :
          fresh + ' new ' + (fresh === 1 ? 'design' : 'designs') + ' · ' + (5 - fresh) + (fresh === 4 ? ' duplicate' : ' duplicates');
        return [{ ...l, text, bindings: undefined }];
      }
      if (l.name === 'New label' || l.name === 'Duplicate label') {
        return [{ ...l, text: l.name === 'New label' ? 'CARDS 01–02' : 'CARDS 03–05', bindings: undefined }];
      }
      if (l.name === 'Rarity badge') {
        const rarity = cardRarity(pack[badge++]);
        return [{ ...l, text: rarity.toUpperCase() + '   ' + theme[rarity].stars, color: theme[rarity].ink }];
      }
      return [printLayer(l, pack[4], scenes)];
    }),
    hotspots: scene.hotspots.filter(h => !roots.has(h.id)).map(h => {
      if (!/^Inspect \d+$/.test(h.name)) return h;
      const design = pack[inspect++];
      return { ...h, name: 'Inspect ' + design, reactions: changeReactions(h.reactions,
        a => a.navigation === 'OVERLAY' ? { ...a, destinationId: cardDetailId(design) } : a) };
    }),
  };
}

export function populatePackPresentation<S extends Scene>(scene: S, variables: MasterVariables, scenes: Library): S {
  const handoff = summaryFrames.has(scene.id);
  const start = approachFrom.indexOf(scene.id);
  const draw = /^D([1-5])\./.exec(scene.name);
  const special = /^(Ultra Rare|Legendary) · /.exec(scene.name);
  if (!handoff && start < 0 && !draw && !special) return scene;
  const pack = getActivePack(variables);
  if (!pack) return scene;
  const flags = getPackNewFlags(variables);
  if (handoff) return summary(scene, pack, flags, scenes) as S;

  const isEntry = slots.some(s => scene.id === frame(s.entry));
  const stored = Number(variables[cursor]);
  // A shared anticipation (or sealed-back) frame can be entered at any slot.
  const logical = (special || isEntry) && stored >= 1 && stored <= 5 ? stored
    : draw ? Number(draw[1]) : special?.[1] === 'Legendary' ? 5 : 4;
  const slot = logical - 1, design = pack[slot];
  const rarity = cardRarity(design), look = theme[rarity];
  const nextRarity = start >= 0 ? cardRarity(pack[start]) : undefined;
  function actions(a: FigmaAction): FigmaAction {
    if (nextRarity) return routeIntoSlot(a, start, nextRarity);
    if (!special && !isEntry) return a;
    if (a.variableId === cursor) return { ...a, variableValue: { value: logical } };
    if (!a.destinationId || a.navigation !== 'NAVIGATE') return a;
    const source = special ? slots[special[1] === 'Legendary' ? 4 : 3] : slots[Number(draw![1]) - 1];
    for (const phase of ['front', 'toFront', 'toBack', 'away'] as const) {
      if (a.destinationId === frame(source[phase])) return { ...a, destinationId: frame(slots[slot][phase]) };
    }
    return a;
  }
  if (!draw && !special) return { ...scene, reactions: changeReactions(scene.reactions, actions) };
  const style = scenes[frame(look.style)].layers;
  return {
    ...scene,
    layers: scene.layers.flatMap((l): MasterLayer[] => {
      if (l.name === 'Slot index') return [{ ...l, text: 'CARD ' + twoDigits(logical) + ' / 05' }];
      if (l.name === 'Slot rarity') return [{ ...l, text: special ? rarity + '  ' + look.stars : rarity.toUpperCase(), color: look.ink }];
      if (l.name === 'Earned status') return [{ ...l, text: flags ? (flags[slot] ? 'New design' : 'Duplicate · +1 copy') : rarity, color: look.ink }];
      if (l.name === 'Skip label') return [{ ...l, text: slot === 4 ? 'View pack' : 'Reveal all' }];
      if (/^Progress \d$/.test(l.name)) return [{ ...l, fill: Number(l.name.slice(-1)) <= slot ? look.ink : '#cdd6e6' }];
      if (l.name === 'Stage atmosphere' || l.name === 'Ambient light') {
        return [{ ...l, asset: style.find(s => s.name === l.name)?.asset ?? l.asset }];
      }
      if (slot === 4 && (l.name === 'Next in stack' || l.name === 'Exposed deck edge' || l.name === 'Advance mark')) return [];
      return [printLayer(l, design, scenes)];
    }),
    reactions: changeReactions(scene.reactions, actions),
    hotspots: scene.hotspots.filter(h => h.name !== 'Awarded print').map(h => ({
      ...h, reactions: changeReactions(h.reactions, actions),
    })),
  };
}
