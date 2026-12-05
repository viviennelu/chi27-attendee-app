import type { MasterBounds, MasterClip, MasterInstance, MasterLayer, MasterSceneData, MasterScroll } from './MasterScene';
import type { FigmaAction, FigmaReaction } from './runtime';

interface OwnedNode extends MasterBounds {
  id: string;
  name: string;
  instancePath?: readonly string[];
  rotation?: number;
  clip?: MasterClip;
  scrollId?: string;
  opacity?: number;
  visible?: boolean;
  visibilityBindings?: readonly string[];
  bindings?: { visible?: string };
  motionKey?: string;
}

export interface MasterHotspot extends OwnedNode {
  accessibilityLabel?: string;
  selected?: boolean;
  reactions: readonly FigmaReaction[];
  changeTargets?: Readonly<Record<string, string>>;
}

type Instance = MasterInstance & OwnedNode;
type Scroll = MasterScroll & OwnedNode & { parentScrollId?: string };

export interface InteractiveMasterScene extends MasterSceneData {
  reactions?: readonly FigmaReaction[];
  hotspots: readonly MasterHotspot[];
  instances?: readonly Instance[];
  scrolls?: readonly Scroll[];
}

type SceneLibrary = Readonly<Record<string, InteractiveMasterScene>>;

function belongsTo(node: { id: string; instancePath?: readonly string[] }, host: string) {
  return node.id === host || node.instancePath?.includes(host) === true;
}

/** Replace a subtree at its original paint or interaction order. Siblings retain identity. */
function replaceNodes<T>(nodes: readonly T[], owns: (node: T) => boolean, replacement: readonly T[]): T[] {
  const first = nodes.findIndex(owns);
  if (first < 0) return [...nodes, ...replacement];
  return [...nodes.slice(0, first), ...replacement, ...nodes.slice(first).filter(node => !owns(node))];
}

function intersect(a?: MasterClip, b?: MasterClip): MasterClip | undefined {
  if (!a || !b) return a ?? b;
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  const result: MasterClip = { x, y, w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y) };
  for (const edge of [a, b]) {
    if (edge.radius && Math.abs(edge.x - x) < .05 && Math.abs(edge.y - y) < .05
      && Math.abs(edge.w - result.w) < .05 && Math.abs(edge.h - result.h) < .05) {
      result.radius = Math.max(result.radius ?? 0, edge.radius);
    }
  }
  return result;
}

function placeVariant(scene: InteractiveMasterScene, host: Instance, variant: InteractiveMasterScene, library: SceneLibrary) {
  const sx = host.w / variant.width, sy = host.h / variant.height;
  const angle = (host.rotation ?? 0) * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const owned = (node: OwnedNode) => belongsTo(node, host.id);
  const hostHit = scene.hotspots.find(n => n.id === host.id);
  const hostLayer = scene.layers.find(n => n.id === host.id);
  const hostPath = [...(host.instancePath ?? []), host.id];
  const prefix = hostHit?.motionKey ?? hostLayer?.motionKey ?? host.name;
  const scope = (id: string) => id === variant.id ? host.id : `${host.id}::${id}`;
  const ancestorVisibility = [...(host.visibilityBindings ?? hostHit?.visibilityBindings ?? []),
    ...(host.bindings?.visible ? [host.bindings.visible] : [])];

  function bounds(n: MasterBounds, axisAligned = false): MasterBounds {
    const dx = (n.x + n.w / 2) * sx - host.w / 2, dy = (n.y + n.h / 2) * sy - host.h / 2;
    const cx = host.x + host.w / 2 + dx * cos - dy * sin;
    const cy = host.y + host.h / 2 + dx * sin + dy * cos;
    const w = axisAligned ? Math.abs(n.w * sx * cos) + Math.abs(n.h * sy * sin) : n.w * sx;
    const h = axisAligned ? Math.abs(n.w * sx * sin) + Math.abs(n.h * sy * cos) : n.h * sy;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }

  const outerClip = host.clip ?? hostHit?.clip;
  const hostBox = intersect(outerClip, bounds({ x: 0, y: 0, w: variant.width, h: variant.height }, true))!;
  // The export preserves clipping on the original instance's children. Carry that
  // edge through a variant change (especially the spectrum sliding under a foil seal).
  const childMask = scene.layers.find(n => n.id !== host.id && n.instancePath?.at(-1) === host.id
    && n.clip && Math.abs(n.clip.x - hostBox.x) < .05 && Math.abs(n.clip.y - hostBox.y) < .05
    && Math.abs(n.clip.w - hostBox.w) < .05 && Math.abs(n.clip.h - hostBox.h) < .05)?.clip;
  if (childMask?.radius) hostBox.radius = childMask.radius;

  function place<T extends OwnedNode>(n: T): T {
    const clip = childMask && n.motionKey !== '$stage' ? hostBox : outerClip;
    const localClip: MasterClip | undefined = n.clip && bounds(n.clip, true);
    if (localClip && n.clip?.radius) localClip.radius = n.clip.radius * Math.min(sx, sy);
    return {
      ...n, ...bounds(n), id: scope(n.id), rotation: (n.rotation ?? 0) + (host.rotation ?? 0),
      opacity: (n.opacity ?? 1) * (host.opacity ?? hostHit?.opacity ?? 1),
      clip: intersect(clip, localClip),
      scrollId: n.scrollId ? scope(n.scrollId) : host.scrollId ?? hostHit?.scrollId,
      visibilityBindings: [...ancestorVisibility, ...(n.visibilityBindings ?? [])],
      instancePath: [...hostPath, ...(n.instancePath ?? []).map(scope)],
      motionKey: n.motionKey === '$stage' ? prefix : `${prefix}/${n.motionKey ?? n.name}`,
    };
  }

  function localAction(a: FigmaAction): FigmaAction {
    if (a.navigation === 'SCROLL_TO' && a.destinationId) return { ...a, destinationId: scope(a.destinationId) };
    if (a.conditionalBlocks) return { ...a, conditionalBlocks: a.conditionalBlocks.map(b => ({ ...b, actions: b.actions.map(localAction) })) };
    return a;
  }

  function placeHotspot(h: MasterHotspot): MasterHotspot {
    const targets = Object.fromEntries(Object.entries(h.changeTargets ?? {}).map(([key, owner]) => [key, scope(owner)]));
    const reactions = h.reactions.map(r => ({ ...r, actions: (r.actions ?? (r.action ? [r.action] : [])).map(localAction) }));
    return { ...place(h), reactions, changeTargets: targets };
  }

  const layers: MasterLayer[] = variant.layers.map(layer => {
    const result = place(layer);
    if (layer.fontSize !== undefined) result.fontSize = layer.fontSize * sy;
    if (layer.lineHeight !== undefined) result.lineHeight = layer.lineHeight * sy;
    if (layer.letterSpacing !== undefined) result.letterSpacing = layer.letterSpacing * sx;
    if (layer.strokeWidth !== undefined) result.strokeWidth = layer.strokeWidth * Math.min(sx, sy);
    if (layer.radius !== undefined) result.radius = layer.radius * Math.min(sx, sy);
    if (layer.bindings?.width) result.widthScale = (layer.widthScale ?? 1) * sx;
    return result;
  });
  if (variant.background) {
    layers.unshift(place<MasterLayer>({ id: `${variant.id}-surface`, name: variant.name, type: 'rect',
      x: 0, y: 0, w: variant.width, h: variant.height, fill: variant.background, radius: hostLayer?.radius, motionKey: '$stage' }));
  }

  const hotspots = variant.hotspots.map(placeHotspot);
  const reactions = variant.reactions ?? [];
  // Keep authored host actions (e.g. navigation on a particular copy). The donor owns
  // variant changes and timers. An instance's old timeout must not survive its swap.
  const inheritedReactions = library[host.initialVariant]?.reactions;
  const inheritedSignatures = new Set(inheritedReactions?.map(reactionSignature));
  const custom = (hostHit?.reactions ?? []).filter(r => {
    if (r.trigger?.type === 'AFTER_TIMEOUT') return false;
    const actions = r.actions ?? (r.action ? [r.action] : []);
    if (!actions.length) return false;
    return inheritedReactions ? !inheritedSignatures.has(reactionSignature(r)) : !hasVariantAction(actions);
  });
  if (reactions.length || custom.length) {
    const root = placeHotspot({ id: variant.id, name: host.name, x: 0, y: 0, w: variant.width, h: variant.height, reactions, motionKey: '$stage' });
    const customTriggers = new Set(custom.map(r => JSON.stringify(r.trigger)));
    root.reactions = [...root.reactions.filter(r => !customTriggers.has(JSON.stringify(r.trigger))), ...custom];
    root.changeTargets = { ...root.changeTargets, ...hostHit?.changeTargets };
    hotspots.unshift(root);
  }

  // Reactions on the donor's root and nested controls can target an ancestor's set.
  // Fill missing ownership maps after namespacing; destination ids are library ids.
  const nested = (variant.instances ?? []).map(place);
  const instanceById = new Map([...(scene.instances ?? []), ...nested].map(n => [n.id, n]));
  for (const hit of hotspots) {
    const targets = { ...hit.changeTargets };
    visitChanges(hit.reactions.flatMap(r => r.actions ?? []), destination => {
      if (targets[destination]) return;
      const setId = library[destination]?.componentSetId;
      const owner = setId && [...(hit.instancePath ?? [])].reverse().find(id => instanceById.get(id)?.componentSetId === setId);
      targets[destination] = owner || host.id;
    });
    hit.changeTargets = targets;
  }

  const scrolls = (variant.scrolls ?? []).map(s => ({ ...place(s), ...bounds(s, true),
    contentW: s.contentW * sx, contentH: s.contentH * sy,
    parentScrollId: s.parentScrollId ? scope(s.parentScrollId) : host.scrollId,
  }));
  return {
    ...scene,
    layers: replaceNodes(scene.layers, owned, layers),
    hotspots: replaceNodes(scene.hotspots, owned, hotspots),
    instances: replaceNodes(scene.instances ?? [], owned, [host, ...nested]),
    scrolls: replaceNodes(scene.scrolls ?? [], owned, scrolls),
  };
}

function visitChanges(actions: readonly FigmaAction[], visit: (id: string) => void) {
  for (const a of actions) {
    if (a.navigation === 'CHANGE_TO' && a.destinationId) visit(a.destinationId);
    for (const b of a.conditionalBlocks ?? []) visitChanges(b.actions, visit);
  }
}

function hasVariantAction(actions: readonly FigmaAction[]) {
  let found = false;
  visitChanges(actions, () => { found = true; });
  return found;
}

function reactionSignature(r: FigmaReaction) {
  return JSON.stringify([r.trigger, r.actions ?? (r.action ? [r.action] : [])]);
}

/** Expand active component variants in screen coordinates, retaining the initial instance artwork
 * and overrides until a change actually occurs. Runtime state remains keyed by the host instance.
 */
export function projectMasterScene<S extends InteractiveMasterScene>(
  scene: S, variants: Readonly<Record<string, string>>, scenes: SceneLibrary,
): S {
  if (!Object.keys(variants).length || !scene.instances?.length) return scene;
  let result: InteractiveMasterScene = scene;
  const applied = new Set<string>();
  // Export order is parent before child. Swapping a parent replaces its child instance ids;
  // the next pass therefore resolves nested overrides in their new stable namespace.
  for (;;) {
    const host = result.instances?.find(inst => {
      if (applied.has(inst.id)) return false;
      const target = variants[inst.id];
      if (!target || target === inst.initialVariant) return false;
      const donor = scenes[target];
      return !!donor && donor.width > 0 && donor.height > 0 && donor.componentSetId === inst.componentSetId;
    });
    if (!host) break;
    applied.add(host.id);
    result = placeVariant(result, host, scenes[variants[host.id]], scenes);
  }
  return result as S;
}
