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
    scenes[id] = { ...hydrateOwner(scene), hotspots: scene.hotspots.map(hydrateOwner) };
  }
  return scenes;
}
