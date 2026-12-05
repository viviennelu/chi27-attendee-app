import type { Animated } from 'react-native';
import type { FigmaTransition, MasterVariables } from './runtime';

/** Coordinates refer to the unscaled Figma frame. The stage scales the entire result once. */
export interface MotionLayer {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  type?: string;
  motionKey?: string;
  matchKey?: string;
  path?: string;
  rotation?: number;
  rotateX?: number;
  rotateY?: number;
  rotateZ?: number;
  translateZ?: number;
  perspective?: number;
  backfaceVisible?: boolean;
  opacity?: number;
  visible?: boolean;
  scrollId?: string;
  bindings?: { visible?: string; text?: string; width?: string };
  visibilityBindings?: readonly string[];
  widthScale?: number;
  asset?: unknown;
  ref?: string;
  text?: string;
  color?: unknown;
  fill?: unknown;
  stroke?: unknown;
  font?: string;
  fontSize?: number;
  fontWeight?: string | number;
  strokeWidth?: number;
  radius?: number;
  contentKey?: string;
}

export type MotionRole = 'static' | 'incoming' | 'outgoing';
export type NativeTransition = Omit<FigmaTransition, 'easing'> & {
  matchLayers?: boolean;
  easing?: {
    type: string;
    easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number };
    easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number };
  };
};

const isVisible = (l: MotionLayer) => l.visible !== false;
export const pathName = (l: MotionLayer) => l.motionKey || l.matchKey || l.path || l.name;
const normalizedPath = (l: MotionLayer) => pathName(l)
  .replace(/^Pack summary · handoff\//, 'View/')
  .replace(/^.*?Perspective\/(Front print|Back print)$/, 'Perspective/$1')
  .replace(/turntable|drawing card/gi, 'print stage');
export const isDrawing = (l: MotionLayer) => /turntable|drawing card/i.test(pathName(l) + '/' + l.name);
export const opaqueBackdrop = (l: MotionLayer) => (l.opacity ?? 1) >= .999 &&
  (l.motionKey === '$stage' || /^(stage|conference surface|background)$/i.test(l.name)) && l.w >= 300 && l.h >= 500;

function contentIdentity(layer: MotionLayer) {
  if (isMasterAvatarLayer(layer)) return 'attendee-avatar/' + layer.name;
  return layer.contentKey ?? JSON.stringify([
    layer.type, layer.ref, layer.asset, layer.text, layer.fill, layer.color, layer.stroke,
    layer.font, layer.fontSize, layer.fontWeight, layer.strokeWidth, layer.radius,
  ]);
}

// The Figma poses reference different gray exports. All those poses now display
// one live profile avatar, so keep its view when the source export changes.
export function isMasterAvatarLayer(layer: MotionLayer) {
  return layer.type === 'image' && (layer.name === 'mini-avatar' || layer.name === 'Journey avatar');
}

export function resolveBindings(layers: readonly MotionLayer[], values?: MasterVariables): readonly MotionLayer[] {
  if (!values) return layers;
  return layers.map(layer => {
    if (!layer.bindings && !layer.visibilityBindings?.length) return layer;
    const bound = layer.bindings;
    const visible = bound?.visible ? values[bound.visible] : undefined;
    const width = bound?.width ? values[bound.width] : undefined;
    const text = bound?.text ? values[bound.text] : undefined;
    return {
      ...layer,
      visible: (visible === undefined ? layer.visible !== false : Boolean(visible))
        && !layer.visibilityBindings?.some(id => values[id] === false || values[id] === 0),
      w: typeof width === 'number' && Number.isFinite(width) ? Math.max(0, width * (layer.widthScale ?? 1)) : layer.w,
      text: text !== undefined && typeof text !== 'object' ? String(text) : layer.text,
    };
  });
}

export interface Pair {
  from: MotionLayer;
  to: MotionLayer;
  sameArt: boolean;
}
function typingContinuation(a: MotionLayer, b: MotionLayer) {
  return a.type === 'text' && b.type === 'text' && /bubble-text/.test(pathName(b)) &&
    (b.text ?? '').replace(/\|$/, '').startsWith((a.text ?? '').replace(/\|$/, ''));
}
interface Matches {
  incoming: Map<string, Pair>;
  outgoing: Map<string, Pair>;
}

/** Repeated siblings are paired in paint order. The secondary name match must be unambiguous. */
export function matchMotionLayers(from: readonly MotionLayer[], to: readonly MotionLayer[]): Matches {
  const incoming = new Map<string, Pair>();
  const outgoing = new Map<string, Pair>();
  const older = from.filter(isVisible);
  const newer = to.filter(isVisible);
  const link = (a: MotionLayer, b: MotionLayer) => {
    const pair = { from: a, to: b, sameArt: a === b || contentIdentity(a) === contentIdentity(b) || typingContinuation(a, b) };
    incoming.set(b.id, pair);
    outgoing.set(a.id, pair);
  };
  const buckets = new Map<string, MotionLayer[]>();
  for (const layer of older) {
    const key = normalizedPath(layer);
    const queue = buckets.get(key);
    if (queue) queue.push(layer);
    else buckets.set(key, [layer]);
  }
  for (const layer of newer) {
    const other = buckets.get(normalizedPath(layer))?.shift();
    if (other) link(other, layer);
  }
  const oldNames = new Map<string, MotionLayer[]>();
  const newNames = new Map<string, MotionLayer[]>();
  function add(map: Map<string, MotionLayer[]>, layer: MotionLayer) {
    const key = layer.name.replace(/^(turntable|drawing card)$/i, 'print stage') + '/' + (layer.type ?? '');
    const bucket = map.get(key);
    if (bucket) bucket.push(layer);
    else map.set(key, [layer]);
  }
  for (const l of older) if (!outgoing.has(l.id)) add(oldNames, l);
  for (const l of newer) if (!incoming.has(l.id)) add(newNames, l);
  for (const [key, bucket] of newNames) {
    const source = oldNames.get(key);
    if (bucket.length === 1 && source?.length === 1) link(source[0], bucket[0]);
  }
  return { incoming, outgoing };
}

export type MotionContextValue = {
  role: Exclude<MotionRole, 'static'>;
  progress: Animated.Value;
  lastSwipe: boolean;
  transition: NativeTransition;
};
export interface LayerTrack {
  context: MotionContextValue;
  pair?: Pair;
}
export interface PaintPlan {
  layers: readonly MotionLayer[];
  keys: ReadonlyMap<string, string>;
  tracks: ReadonlyMap<string, LayerTrack>;
}
// Documents duplicate semantic names for repeated siblings. Their ordinal is
// local to that name, so inserting a different layer does not re-key the screen.
export function stableLayerKeys(layers: readonly MotionLayer[]) {
  const keys = new Map<string, string>(), counts = new Map<string, number>();
  for (const layer of layers) {
    const name = normalizedPath(layer) + '/' + layer.type;
    const ordinal = counts.get(name) ?? 0;
    counts.set(name, ordinal + 1);
    const art = isMasterAvatarLayer(layer) ? 'attendee-avatar' :
      layer.type === 'image' ? layer.asset : layer.type === 'ref' ? layer.ref : '';
    keys.set(layer.id, name + '/' + ordinal + '/' + (art ?? ''));
  }
  return keys;
}

export function samePose(a: MotionLayer, b: MotionLayer) {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h &&
    (a.opacity ?? 1) === (b.opacity ?? 1) && (a.rotation ?? 0) === (b.rotation ?? 0) &&
    a.rotateX === b.rotateX && a.rotateY === b.rotateY && a.rotateZ === b.rotateZ &&
    a.translateZ === b.translateZ && a.perspective === b.perspective && a.backfaceVisible === b.backfaceVisible;
}

export function planSmartPaint(
  previous: readonly MotionLayer[], next: readonly MotionLayer[],
  progress: Animated.Value, transition: NativeTransition, lastSwipe: boolean,
): PaintPlan {
  const matches = matchMotionLayers(previous, next);
  const incoming = { role: 'incoming' as const, progress, transition, lastSwipe };
  const outgoing = { ...incoming, role: 'outgoing' as const };
  const keys = stableLayerKeys(next), oldKeys = stableLayerKeys(previous);
  const tracks = new Map<string, LayerTrack>();
  const before = new Map<string, MotionLayer[]>(), after = new Map<string, MotionLayer>();
  let pending: MotionLayer[] = [];
  const newScroll = new Map<string, string>();
  for (const p of matches.incoming.values()) {
    if (p.from.scrollId && p.to.scrollId) newScroll.set(p.from.scrollId, p.to.scrollId);
  }
  for (const layer of previous) {
    if (!isVisible(layer)) continue;
    const pair = matches.outgoing.get(layer.id);
    if (pair && pending.length) { before.set(pair.to.id, pending); pending = []; }
    if (pair?.sameArt || (layer.opacity ?? 1) <= 0 ||
      (lastSwipe && !pair && /next in stack|exposed deck edge/i.test(pathName(layer)))) continue;
    // A separate view only exists for pixels that genuinely disappear. Put it
    // at its original depth, never over the entire foreground and its controls.
    const ghost = { ...layer, id: '$old/' + layer.id, bindings: undefined, visibilityBindings: undefined,
      scrollId: layer.scrollId ? newScroll.get(layer.scrollId) ?? layer.scrollId : undefined };
    const oldKey = oldKeys.get(layer.id)!;
    keys.set(ghost.id, oldKey === (pair && keys.get(pair.to.id)) ? '$old/' + oldKey : oldKey);
    tracks.set(ghost.id, { context: outgoing, pair });
    if (pair) after.set(pair.to.id, ghost);
    else pending.push(ghost);
  }
  const layers: MotionLayer[] = [];
  for (const layer of next) {
    const prior = before.get(layer.id);
    if (prior) layers.push(...prior);
    const pair = matches.incoming.get(layer.id);
    if (isVisible(layer) && (!pair || !pair.sameArt || !samePose(pair.from, pair.to) ||
      (pair.from.text !== pair.to.text && typingContinuation(pair.from, pair.to)))) {
      tracks.set(layer.id, { context: incoming, pair });
    }
    layers.push(layer);
    const old = after.get(layer.id);
    if (old) layers.push(old);
  }
  layers.push(...pending);
  return { layers, keys, tracks };
}
