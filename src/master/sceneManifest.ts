import type { InteractiveMasterScene, MasterHotspot } from './projectVariants';
import type { FigmaAction, FigmaReaction } from './runtime';

type ActionBlock = NonNullable<FigmaAction['conditionalBlocks']>[number];
type PackedAction = Omit<FigmaAction, 'conditionalBlocks'> & {
  conditionalBlocks?: readonly (Omit<ActionBlock, 'actions'> & { actions: readonly number[] })[];
};
type PackedReaction = Omit<FigmaReaction, 'action' | 'actions'> & {
  action?: number | null;
  actions?: readonly number[];
};
type PackedOwner = { reactions: readonly number[] };
type PackedHotspot = Omit<MasterHotspot, 'reactions'> & PackedOwner;
type PackedScene = Omit<InteractiveMasterScene, 'reactions' | 'hotspots'> & PackedOwner & {
  hotspots: readonly PackedHotspot[];
};

interface PackedMasterManifest {
  format: 'chi-master-scenes-v1';
  scenes: Record<string, PackedScene>;
  reactions: readonly PackedReaction[];
  actions: readonly PackedAction[];
}

type HydratedScene = InteractiveMasterScene & { reactions: readonly FigmaReaction[] };

const drawerLinks = [
  { layerId: '315:45598', name: 'My Cards', destinationId: '328:15712' },
  { layerId: '315:45600', name: 'Profile', destinationId: '315:56181' },
];

/** Restore shared, read-only action graphs. Layer, artwork, and instance data stay in place. */
export function hydrateMasterScenes(manifest: PackedMasterManifest): Record<string, HydratedScene> {
  if (manifest.format !== 'chi-master-scenes-v1') throw new Error('Unrecognized master scene format');
  const actions: FigmaAction[] = [];
  function actionAt(index: number): FigmaAction {
    const action = actions[index];
    if (!action) throw new Error(`Missing master action ${index}`);
    return action;
  }
  for (const packed of manifest.actions) {
    const { conditionalBlocks, ...action } = packed;
    if (conditionalBlocks) {
      actions.push({ ...action, conditionalBlocks: conditionalBlocks.map(block => ({
        ...block, actions: block.actions.map(actionAt),
      })) });
    } else {
      actions.push(action);
    }
  }

  const reactions = manifest.reactions.map(packed => {
    const { action, actions: sequence, ...rest } = packed;
    const reaction: FigmaReaction = rest;
    if (action !== undefined) reaction.action = action === null ? null : actionAt(action);
    if (sequence) reaction.actions = sequence.map(actionAt);
    return reaction;
  });
  function hydrateOwner<T extends PackedOwner>(owner: T) {
    return { ...owner, reactions: owner.reactions.map(index => {
      const reaction = reactions[index];
      if (!reaction) throw new Error(`Missing master reaction ${index}`);
      return reaction;
    }) };
  }

  const scenes: Record<string, HydratedScene> = {};
  for (const [id, scene] of Object.entries(manifest.scenes)) {
    const [background, ...content] = scene.layers;
    const layers = background?.type === 'rect' && content.some(layer => layer.text === 'EVENT DETAILS')
      ? [{ ...background, squareBottomCorners: true }, ...content]
      : scene.layers;
    const hotspots: MasterHotspot[] = scene.hotspots.map(hydrateOwner);
    if (id === '315:45589') {
      for (const { layerId, name, destinationId } of drawerLinks) {
        const row = layers.find(layer => layer.id === layerId);
        if (!row) continue;
        const { x, y, w, h } = row;
        hotspots.push({
          id: layerId, name, x, y, w, h,
          reactions: [{
            trigger: { type: 'ON_CLICK' },
            actions: [{
              type: 'NODE', navigation: 'NAVIGATE', destinationId,
              transition: { type: 'DISSOLVE', duration: 0.2, easing: { type: 'EASE_IN_AND_OUT' } },
            }],
          }],
        });
      }
    }
    scenes[id] = { ...hydrateOwner(scene), layers, hotspots };
  }
  return scenes;
}
