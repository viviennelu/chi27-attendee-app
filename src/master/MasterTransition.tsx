import React, {
  createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';
import {
  AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View,
  type StyleProp, type ViewStyle,
} from 'react-native';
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

type MotionRole = 'static' | 'incoming' | 'outgoing';
type NativeTransition = Omit<FigmaTransition, 'easing'> & {
  matchLayers?: boolean;
  easing?: {
    type: string;
    easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number };
    easingFunctionSpring?: { mass: number; stiffness: number; damping: number; initialVelocity: number };
  };
};

const emptyLayers: readonly MotionLayer[] = [];
const isVisible = (l: MotionLayer) => l.visible !== false;
const pathName = (l: MotionLayer) => l.motionKey || l.matchKey || l.path || l.name;
const normalizedPath = (l: MotionLayer) => pathName(l).replace(/turntable|drawing card/gi, 'print stage');
const isDrawing = (l: MotionLayer) => /turntable|drawing card/i.test(pathName(l) + '/' + l.name);

function contentIdentity(layer: MotionLayer) {
  return layer.contentKey ?? JSON.stringify([
    layer.type, layer.ref, layer.asset, layer.text, layer.fill, layer.color, layer.stroke,
    layer.font, layer.fontSize, layer.fontWeight, layer.strokeWidth, layer.radius,
  ]);
}

function resolveBindings(layers: readonly MotionLayer[], values?: MasterVariables): readonly MotionLayer[] {
  if (!values) return layers;
  return layers.map(layer => {
    if (!layer.bindings && !layer.visibilityBindings) return layer;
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

interface Pair {
  from: MotionLayer;
  to: MotionLayer;
  sameArt: boolean;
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
    const pair = { from: a, to: b, sameArt: contentIdentity(a) === contentIdentity(b) };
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

type MotionContextValue = {
  role: Exclude<MotionRole, 'static'>;
  progress: Animated.Value;
  matches: Matches;
  lastSwipe: boolean;
};
const MotionContext = createContext<MotionContextValue | null>(null);
type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>['style'];

/** The outgoing smart-animation stage must have a transparent root background. */
export function useMasterMotionRole(): MotionRole {
  return useContext(MotionContext)?.role ?? 'static';
}

const between = (progress: Animated.Value, a: number, b: number, clamp = false) =>
  Math.abs(a - b) < 0.00001 ? b : progress.interpolate({
    inputRange: [0, 1], outputRange: [a, b], extrapolate: clamp ? 'clamp' : 'extend',
  });

function angleTravel(start = 0, end = 0) {
  const distance = end - start;
  const delta = ((distance + 180) % 360 + 360) % 360 - 180;
  return Math.abs(delta + 180) < 0.0001 && distance > 0 ? 180 : delta;
}

function angle(progress: Animated.Value, start = 0, end = 0) {
  const delta = angleTravel(start, end);
  return Math.abs(delta) < 0.0001 ? `${start}deg` : progress.interpolate({
    inputRange: [0, 1], outputRange: [`${start}deg`, `${start + delta}deg`],
  });
}

const hasPose = (l: MotionLayer) => l.perspective !== undefined || l.rotateX !== undefined ||
  l.rotateY !== undefined || l.rotateZ !== undefined || l.translateZ !== undefined;

// RN has no translateZ view transform. A plane at z projects at scale p/(p-z)
// with camera distance p-z, giving the same centered perspective projection.
const cameraDistance = (l: MotionLayer) => Math.max(1, (l.perspective ?? 900) - (l.translateZ ?? 0));
const depthScale = (l: MotionLayer) => hasPose(l) ? (l.perspective ?? 900) / cameraDistance(l) : 1;
const facesCamera = (x: number, y: number) =>
  Math.cos(x * Math.PI / 180) * Math.cos(y * Math.PI / 180) >= -0.0000001;

function staticPose(layer: MotionLayer): AnimatedViewStyle | undefined {
  if (!hasPose(layer)) return undefined;
  const size = depthScale(layer);
  return {
    backfaceVisibility: layer.backfaceVisible === false ? 'hidden' : 'visible',
    opacity: layer.backfaceVisible === false && !facesCamera(layer.rotateX ?? 0, layer.rotateY ?? 0) ? 0 : layer.opacity,
    transform: [
      { rotate: `${layer.rotation ?? 0}deg` }, { scale: size }, { perspective: cameraDistance(layer) },
      { rotateZ: `${layer.rotateZ ?? 0}deg` }, { rotateY: `${layer.rotateY ?? 0}deg` },
      { rotateX: `${layer.rotateX ?? 0}deg` },
    ],
  };
}

function samePose(a: MotionLayer, b: MotionLayer) {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h &&
    (a.opacity ?? 1) === (b.opacity ?? 1) && (a.rotation ?? 0) === (b.rotation ?? 0) &&
    a.rotateX === b.rotateX && a.rotateY === b.rotateY && a.rotateZ === b.rotateZ &&
    a.translateZ === b.translateZ && a.perspective === b.perspective && a.backfaceVisible === b.backfaceVisible;
}

// Some native renderers only cull the back of a planar view at rest. Hide the
// opposite print across every 90-degree crossing while the native driver runs.
function faceOpacity(progress: Animated.Value, from: MotionLayer, to: MotionLayer, start: number, end: number) {
  if (from.backfaceVisible !== false && to.backfaceVisible !== false) return between(progress, start, end, true);
  const x = from.rotateX ?? 0, y = from.rotateY ?? 0;
  const dx = angleTravel(x, to.rotateX), dy = angleTravel(y, to.rotateY);
  const stops = new Set([0, 1]);
  for (const [begin, change] of [[x, dx], [y, dy]]) {
    if (Math.abs(change) < 0.0001) continue;
    const low = Math.min(begin, begin + change), high = Math.max(begin, begin + change);
    for (let edge = 90 + 180 * Math.ceil((low - 90) / 180); edge <= high; edge += 180) {
      const cross = (edge - begin) / change;
      // Width is below one display pixel when the print is this close to edge-on.
      stops.add(Math.max(0, cross - 0.00015));
      stops.add(Math.min(1, cross + 0.00015));
    }
  }
  const inputRange = [...stops].sort((a, b) => a - b);
  const outputRange = inputRange.map(t =>
    facesCamera(x + t * dx, y + t * dy) ? start + (end - start) * t : 0);
  if (outputRange.every(val => val === outputRange[0])) return outputRange[0];
  return progress.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
}

function layerStyle(
  context: MotionContextValue, layer: MotionLayer, pair: Pair | undefined,
): AnimatedViewStyle | null {
  const { progress, role, lastSwipe } = context;
  const entering = role === 'incoming';
  const baseOpacity = layer.opacity ?? 1;
  if (!pair) {
    if (!entering && lastSwipe && /next in stack|exposed deck edge/i.test(pathName(layer))) return null;
    if (!entering && lastSwipe && isDrawing(layer) && !hasPose(layer)) {
      // Figma's finish pose is fully outside the clipped viewport. Some exports omit it.
      return {
        opacity: between(progress, baseOpacity, 0.02, true),
        transform: [
          { translateX: between(progress, 0, -530) },
          { translateY: between(progress, 0, -56) },
          { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-9deg'] }) },
        ],
      };
    }
    return [
      staticPose(layer),
      { opacity: faceOpacity(progress, layer, layer, entering ? 0 : baseOpacity, entering ? baseOpacity : 0) },
    ];
  }
  if (!entering && pair.sameArt) return null;
  const { from, to } = pair;
  if (pair.sameArt && samePose(from, to)) return staticPose(to);
  const cx = (l: MotionLayer) => l.x + l.w / 2;
  const cy = (l: MotionLayer) => l.y + l.h / 2;
  const base = entering ? to : from;
  const bw = Math.max(base.w, 0.001), bh = Math.max(base.h, 0.001);
  const is3d = hasPose(from) || hasPose(to);
  const aScale = depthScale(from), bScale = depthScale(to);
  return {
    backfaceVisibility: base.backfaceVisible === false ? 'hidden' : undefined,
    opacity: faceOpacity(progress, from, to, entering && !pair.sameArt ? 0 : (from.opacity ?? 1), entering ? (to.opacity ?? 1) : 0),
    transform: [
      { translateX: between(progress, cx(from) - cx(base), cx(to) - cx(base)) },
      { translateY: between(progress, cy(from) - cy(base), cy(to) - cy(base)) },
      { rotate: angle(progress, from.rotation, to.rotation) },
      { scaleX: between(progress, aScale * Math.max(from.w, 0.001) / bw, bScale * Math.max(to.w, 0.001) / bw) },
      { scaleY: between(progress, aScale * Math.max(from.h, 0.001) / bh, bScale * Math.max(to.h, 0.001) / bh) },
      ...(is3d ? [
        { perspective: between(progress, cameraDistance(from), cameraDistance(to)) },
        { rotateZ: angle(progress, from.rotateZ, to.rotateZ) },
        { rotateY: angle(progress, from.rotateY, to.rotateY) },
        { rotateX: angle(progress, from.rotateX, to.rotateX) },
      ] : []),
    ],
  };
}

export interface MasterMotionLayerProps {
  layer: MotionLayer;
  index?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  pointerEvents?: 'none' | 'auto' | 'box-none' | 'box-only';
  participates?: boolean;
}

export function MasterMotionLayer({ layer, style, children, pointerEvents = 'none', participates = true }: MasterMotionLayerProps) {
  const transitionContext = useContext(MotionContext);
  const context = participates ? transitionContext : null;
  const pair = context?.matches[context.role].get(layer.id);
  const motion = useMemo(() => context ? layerStyle(context, layer, pair) : staticPose(layer), [context, layer, pair]);
  if (motion === null) return null;
  return <Animated.View pointerEvents={pointerEvents} style={[style, motion]}>{children}</Animated.View>;
}

/** Figma supplies seconds and bezier control points, including optional spring parameters. */
export function transitionEasing(transition: NativeTransition) {
  const e = transition.easing;
  if (e?.easingFunctionCubicBezier) {
    const { x1, y1, x2, y2 } = e.easingFunctionCubicBezier;
    return Easing.bezier(x1, y1, x2, y2);
  }
  if (e?.easingFunctionSpring) {
    const { mass, stiffness, damping, initialVelocity } = e.easingFunctionSpring;
    if (mass > 0 && stiffness > 0 && damping >= 0) {
      const w = Math.sqrt(stiffness / mass);
      const decay = damping / (2 * mass);
      const seconds = Math.max(0.001, transition.duration ?? 0.3);
      return (fraction: number) => {
        if (fraction <= 0 || fraction >= 1) return fraction;
        const t = fraction * seconds;
        if (Math.abs(decay - w) < 0.0001) {
          return 1 - Math.exp(-decay * t) * (1 + (decay - initialVelocity) * t);
        }
        if (decay < w) {
          const wd = Math.sqrt(w * w - decay * decay);
          return 1 - Math.exp(-decay * t) * (Math.cos(wd * t) + (decay - initialVelocity) / wd * Math.sin(wd * t));
        }
        const split = Math.sqrt(decay * decay - w * w);
        const r1 = -decay + split, r2 = -decay - split;
        const c = (-initialVelocity - r2) / (r1 - r2);
        return 1 - c * Math.exp(r1 * t) - (1 - c) * Math.exp(r2 * t);
      };
    }
  }
  switch (e?.type) {
    case 'LINEAR': return Easing.linear;
    case 'EASE_IN': return Easing.bezier(0.42, 0, 1, 1);
    case 'EASE_OUT': return Easing.bezier(0, 0, 0.58, 1);
    case 'EASE_IN_BACK': return Easing.in(Easing.back(1.7));
    case 'EASE_OUT_BACK': return Easing.out(Easing.back(1.7));
    case 'EASE_IN_AND_OUT_BACK': return Easing.inOut(Easing.back(1.7));
    case 'BOUNCY': return Easing.out(Easing.elastic(1.05));
    case 'QUICK': return Easing.bezier(0.15, 0.95, 0.3, 1);
    case 'GENTLE': return Easing.bezier(0.25, 0.8, 0.35, 1);
    case 'SLOW': return Easing.bezier(0.3, 0, 0.2, 1);
    default: return Easing.bezier(0.42, 0, 0.58, 1);
  }
}

interface Snapshot {
  key: string;
  children: ReactNode;
  layers: readonly MotionLayer[];
}
interface Entry {
  key: string;
  sequence: number;
  from?: Snapshot;
  transition?: NativeTransition;
  progress: Animated.Value;
}

function screenMotion(
  transition: NativeTransition, progress: Animated.Value, entering: boolean,
  width: number, height: number,
): AnimatedViewStyle {
  const { type, direction } = transition;
  if (!['MOVE_IN', 'MOVE_OUT', 'PUSH', 'SLIDE_IN', 'SLIDE_OUT'].includes(type)) {
    // The destination is opaque underneath a single dissolving source. Never expose the window.
    return entering ? {} : { opacity: between(progress, 1, 0, true) };
  }
  const vertical = direction === 'TOP' || direction === 'BOTTOM';
  const sign = direction === 'RIGHT' || direction === 'BOTTOM' ? 1 : -1;
  const distance = sign * (vertical ? height : width);
  const otherAmount = type.startsWith('SLIDE') ? 0.3 : 0;
  const amount = type === 'PUSH' ? 1
    : type.endsWith('_IN') ? (entering ? 1 : otherAmount) : (entering ? otherAmount : 1);
  const offset = entering ? between(progress, -distance * amount, 0) : between(progress, 0, distance * amount);
  return { transform: [vertical ? { translateY: offset } : { translateX: offset }] };
}

export interface MasterTransitionProps {
  sceneKey: string;
  sceneName?: string;
  transition?: NativeTransition | null;
  width: number;
  height: number;
  layers?: readonly MotionLayer[];
  values?: MasterVariables;
  children: ReactNode;
  onSettled?: (sceneKey: string) => void;
  reducedMotion?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function MasterTransition({
  sceneKey, sceneName, transition, width, height, layers: sourceLayers = emptyLayers, values,
  children, onSettled, reducedMotion, style,
}: MasterTransitionProps) {
  const layers = useMemo(() => resolveBindings(sourceLayers, values), [sourceLayers, values]);
  const [systemReduced, setSystemReduced] = useState(false);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (live) setSystemReduced(value); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => { live = false; sub.remove(); };
  }, []);
  const reduce = reducedMotion ?? systemReduced;
  const current = useRef<Snapshot>({ key: sceneKey, children, layers });
  const settled = useRef(onSettled);
  const notified = useRef(-1);
  const [entry, setEntry] = useState<Entry>(() => ({
    key: sceneKey, sequence: 0, progress: new Animated.Value(1),
  }));
  // Install both endpoints before painting the destination. A navigation during a transition
  // discards its old outgoing snapshot and cancels its completion callback in the effect below.
  if (entry.key !== sceneKey) {
    const plays = !!transition && transition.type !== 'INSTANT' && (transition.duration ?? 0) > 0 && !reduce;
    setEntry({
      key: sceneKey, sequence: entry.sequence + 1, from: plays ? current.current : undefined,
      transition: plays ? transition : undefined, progress: new Animated.Value(plays ? 0 : 1),
    });
  }
  useLayoutEffect(() => {
    current.current = { key: sceneKey, children, layers };
    settled.current = onSettled;
  });
  useLayoutEffect(() => {
    if (entry.key !== sceneKey) return;
    if (!entry.from || !entry.transition) {
      if (notified.current !== entry.sequence) {
        notified.current = entry.sequence;
        settled.current?.(entry.key);
      }
      return;
    }
    const complete = () => setEntry(old => old === entry ? { ...entry, from: undefined, transition: undefined } : old);
    if (reduce) { complete(); return; }
    let live = true;
    const animation = Animated.timing(entry.progress, {
      toValue: 1,
      duration: Math.round((entry.transition.duration ?? 0) * 1000),
      easing: transitionEasing(entry.transition),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    animation.start(({ finished }) => { if (live && finished) complete(); });
    return () => { live = false; animation.stop(); };
  }, [entry, sceneKey, reduce]);

  const from = entry.from, t = entry.transition;
  const smart = t?.type === 'SMART_ANIMATE' && !!from?.layers.length && !!layers.length;
  const matches = useMemo(() => smart && from ? matchMotionLayers(from.layers, layers) : undefined, [smart, from, layers]);
  const lastSwipe = /finish from artwork|finish from card back/i.test(sceneName ?? '')
    || /(?:328:22553|328:22615|270:10794|323:12033)(?:$|[^0-9])/.test(sceneKey);
  const contexts = useMemo(() => matches ? {
    incoming: { role: 'incoming' as const, matches, progress: entry.progress, lastSwipe },
    outgoing: { role: 'outgoing' as const, matches, progress: entry.progress, lastSwipe },
  } : undefined, [matches, entry.progress, lastSwipe]);
  const [size, setSize] = useState({ width, height });
  const incomingMotion = from && t && !smart ? screenMotion(t, entry.progress, true, size.width, size.height) : undefined;
  const outgoingMotion = from && t && !smart ? screenMotion(t, entry.progress, false, size.width, size.height) : undefined;
  const incomingOnTop = t?.type === 'MOVE_IN' || t?.type === 'SLIDE_IN';
  // Figma CHANGE_TO inside a gallery only changes the little foil surface or the card.
  // Keep the current screen mounted across these swaps, including its images and scroll offset.
  const incomingFrameKey = sceneKey.split('/')[0];
  const fromFrame = from?.key.split('/')[0];
  const outgoingFrameKey = fromFrame === incomingFrameKey ? 'motion-source/' + from?.key : fromFrame;
  return (
    <View style={[styles.stage, style]} onLayout={event => {
      const { width: w, height: h } = event.nativeEvent.layout;
      if (w > 0 && h > 0) setSize(old => old.width === w && old.height === h ? old : { width: w, height: h });
    }}>
      <Animated.View key={incomingFrameKey} style={[StyleSheet.absoluteFill, incomingOnTop && styles.front, incomingMotion]}>
        <MotionContext.Provider value={contexts?.incoming ?? null}>{children}</MotionContext.Provider>
      </Animated.View>
      {from && (
        <Animated.View key={outgoingFrameKey} pointerEvents="none" accessible={false} accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, outgoingMotion]}>
          <MotionContext.Provider value={contexts?.outgoing ?? null}>{from.children}</MotionContext.Provider>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignSelf: 'stretch', overflow: 'hidden' },
  front: { zIndex: 1 },
});

export default MasterTransition;
