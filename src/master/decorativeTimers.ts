import { reactionActions, type FigmaReaction } from './runtime.ts';

// Each pair of arrow variants shares a silhouette. The mounted instance supplies
// the floor number and color shown on that map.
const loopVariants = new Set([
  '315:46491', '315:46497', '315:46504', '315:46509', '315:46987', '315:46992', // map arrows
  '101:1484', '101:1486', // resting avatar
  '323:12278', '323:12280', '323:12282', // foil button
]);

export function isDecorativeTimer(reaction: FigmaReaction) {
  if (reaction.trigger?.type !== 'AFTER_TIMEOUT') return false;
  const actions = reactionActions(reaction);
  return actions.length === 1 && actions[0].navigation === 'CHANGE_TO'
    && loopVariants.has(actions[0].destinationId ?? '');
}

/** The arrow and its label share one cropped artwork group, hence one animation clock. */
export function waypointDirection(group: readonly { name: string; motionKey?: string; rotation?: number }[]) {
  const arrow = group.find(layer => layer.name === 'Luminous arrowheads');
  if (!arrow || !group.every(layer => layer.motionKey?.includes('/Arrow artwork/'))) return 0;
  return Math.cos((arrow.rotation ?? 0) * Math.PI / 180) < 0 ? -1 : 1;
}
