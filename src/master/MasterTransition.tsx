import React, {
  createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';
import {
  AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View,
  type StyleProp, type ViewStyle,
} from 'react-native';
import type { MasterVariables } from './runtime';
import { bottomSheetTravel } from './bottomSheetMotion';

import {
  isDrawing, opaqueBackdrop, pathName, planSmartPaint, resolveBindings, samePose,
  type LayerTrack, type MotionContextValue, type MotionLayer, type MotionRole, type NativeTransition, type PaintPlan, type Pair,
} from './masterMotionPlan';
export { stableLayerKeys, matchMotionLayers, planSmartPaint, type MotionLayer, type LayerTrack } from './masterMotionPlan';

const emptyLayers: readonly MotionLayer[] = [];
const PaintContext = createContext<PaintPlan | null>(null);
export const useMasterPaint = () => useContext(PaintContext);
const ScreenRole = createContext<MotionRole>('static');
export const useMasterMotionRole = () => useContext(ScreenRole);
type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>['style'];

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
      { opacity: faceOpacity(progress, layer, layer, entering && !opaqueBackdrop(layer) ? 0 : baseOpacity, entering ? baseOpacity : 0) },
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
    opacity: faceOpacity(progress, from, to, entering && !pair.sameArt && !opaqueBackdrop(to) ? 0 : (from.opacity ?? 1), entering ? (to.opacity ?? 1) : 0),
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
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  pointerEvents?: 'none' | 'auto' | 'box-none' | 'box-only';
  track?: LayerTrack;
}

const webCompositor = Platform.OS === 'web' && typeof Element !== 'undefined' &&
  typeof Element.prototype.animate === 'function';

function cssEasing(t: NativeTransition) {
  const e = t.easing, bezier = e?.easingFunctionCubicBezier;
  if (bezier) return `cubic-bezier(${bezier.x1},${bezier.y1},${bezier.x2},${bezier.y2})`;
  if (e?.easingFunctionSpring || ['GENTLE','QUICK','BOUNCY','SLOW'].includes(e?.type ?? '')) {
    const curve = transitionEasing(t);
    const stops = Array.from({ length: 25 }, (_, i) => Number(curve(i / 24).toFixed(4))).join(',');
    if (typeof CSS !== 'undefined' && CSS.supports('animation-timing-function', 'linear(0, 1)')) return 'linear(' + stops + ')';
  }
  switch (e?.type) {
    case 'LINEAR': return 'linear';
    case 'EASE_IN': return 'ease-in';
    case 'EASE_OUT': return 'ease-out';
    case 'EASE_IN_BACK': return 'cubic-bezier(.6,-.28,.735,.045)';
    case 'EASE_OUT_BACK': return 'cubic-bezier(.175,.885,.32,1.275)';
    case 'EASE_IN_AND_OUT_BACK': return 'cubic-bezier(.68,-.55,.265,1.55)';
    default: return 'ease-in-out';
  }
}

function webLayerFrames(layer: MotionLayer, track: LayerTrack): Keyframe[] {
  const entering = track.context.role === 'incoming';
  const a = track.pair?.from ?? layer, b = track.pair?.to ?? layer;
  const base = entering ? b : a, pose = hasPose(a) || hasPose(b);
  const result = [a, b].map((p, i) => {
    const dx = p.x + p.w / 2 - base.x - base.w / 2, dy = p.y + p.h / 2 - base.y - base.h / 2;
    const scale = depthScale(p);
    const rot = (v?: number, w?: number) => (v ?? 0) + (i ? angleTravel(v, w) : 0);
    let transform = `translate(${dx}px,${dy}px) rotate(${rot(a.rotation,b.rotation)}deg) scale(${scale * Math.max(.001,p.w) / Math.max(.001,base.w)},${scale * Math.max(.001,p.h) / Math.max(.001,base.h)})`;
    if (pose) transform += ` perspective(${cameraDistance(p)}px) rotateZ(${rot(a.rotateZ,b.rotateZ)}deg) rotateY(${rot(a.rotateY,b.rotateY)}deg) rotateX(${rot(a.rotateX,b.rotateX)}deg)`;
    const opacity = entering && i === 0 && !track.pair?.sameArt && !opaqueBackdrop(b) ? 0 : !entering && i === 1 ? 0 : p.opacity ?? 1;
    return { transform, opacity };
  });
  return result;
}

function useCompositor(frames: Keyframe[] | undefined, transition?: NativeTransition) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  useLayoutEffect(() => {
    const element = ref.current as unknown as HTMLElement | null;
    if (!webCompositor || !element || !frames || !transition) return;
    const animation = element.animate(frames, {
      duration: Math.max(1, Math.round((transition.duration ?? 0) * 1000)), easing: cssEasing(transition), fill: 'both',
    });
    return () => animation.cancel();
  }, [frames, transition]);
  return ref;
}

const scrimFrames = [{ opacity: 0 }, { opacity: 1 }];

/** A single moving plane carries both the artwork and its touch targets. */
export function BottomSheetEntrance({ top, viewportHeight, sceneHeight, scrim, transition, reduced, children }: {
  top: number; viewportHeight: number; sceneHeight: number; scrim: string;
  transition: NativeTransition; reduced: boolean; children: ReactNode;
}) {
  const progress = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const distance = bottomSheetTravel(top, viewportHeight, sceneHeight);
  // Browser chrome can resize the viewport during the entrance. Keep the opening
  // offset while the card's final layout continues to follow the viewport.
  const [sheetFrames] = useState(() => [{ transform: `translateY(${distance}px)` }, { transform: 'translateY(0px)' }]);
  const backdropRef = useCompositor(reduced ? undefined : scrimFrames, transition);
  const cardRef = useCompositor(reduced ? undefined : sheetFrames, transition);
  useLayoutEffect(() => {
    if (webCompositor || reduced) { progress.setValue(1); return; }
    const move = Animated.timing(progress, {
      toValue: 1, duration: (transition.duration ?? 0) * 1000,
      easing: transitionEasing(transition), useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    move.start();
    return () => move.stop();
  }, [progress, reduced, transition]);
  return <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
    <Animated.View testID="event-sheet-scrim" ref={backdropRef} pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: scrim, opacity: webCompositor || reduced ? 1 : progress }]} />
    <Animated.View testID="event-sheet-panel" ref={cardRef} pointerEvents="box-none" style={{
      position: 'absolute', top, bottom: 0, left: 0, right: 0,
      transform: webCompositor || reduced ? undefined : [{ translateY: between(progress, distance, 0) }],
    }}>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: -top, height: sceneHeight, left: 0, right: 0 }}>
        {children}
      </View>
    </Animated.View>
  </View>;
}

export function MasterMotionLayer({ layer, style, children, pointerEvents = 'none', track }: MasterMotionLayerProps) {
  const motion = useMemo(() => !webCompositor && track ? layerStyle(track.context, layer, track.pair) : staticPose(layer), [track, layer]);
  const frames = useMemo(() => webCompositor && track && !(track.pair?.sameArt && samePose(track.pair.from, track.pair.to))
    ? webLayerFrames(layer, track) : undefined, [track, layer]);
  const ref = useCompositor(frames, track?.context.transition);
  if (motion === null) return null;
  if (webCompositor) return <View ref={ref} pointerEvents={pointerEvents}
    style={[style, motion as StyleProp<ViewStyle>]}>{children}</View>;
  return <Animated.View ref={ref} pointerEvents={pointerEvents} style={[style, motion]}>{children}</Animated.View>;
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
  plane: number;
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

function ScreenPlane({ children, outgoing = false, front = false, transition, progress, width, height }: {
  children: ReactNode; outgoing?: boolean; front?: boolean; transition?: NativeTransition;
  progress: Animated.Value; width: number; height: number;
}) {
  const entering = !outgoing;
  const style = useMemo(() => transition && !webCompositor
    ? screenMotion(transition, progress, entering, width, height) : undefined,
  [transition, progress, entering, width, height]);
  const frames = useMemo(() => {
    if (!webCompositor || !transition) return undefined;
    const { type, direction } = transition;
    if (!['MOVE_IN', 'MOVE_OUT', 'PUSH', 'SLIDE_IN', 'SLIDE_OUT'].includes(type)) {
      return entering ? undefined : [{ opacity: 1 }, { opacity: 0 }];
    }
    const vertical = direction === 'TOP' || direction === 'BOTTOM';
    const sign = direction === 'RIGHT' || direction === 'BOTTOM' ? 1 : -1;
    const secondary = type.startsWith('SLIDE') ? .3 : 0;
    const factor = type === 'PUSH' ? 1 : type.endsWith('_IN') ? (entering ? 1 : secondary) : (entering ? secondary : 1);
    const d = sign * (vertical ? height : width) * factor;
    return (entering ? [-d, 0] : [0, d]).map(v => ({ transform: `translate${vertical ? 'Y' : 'X'}(${v}px)` }));
  }, [transition, entering, width, height]);
  const ref = useCompositor(frames, transition);
  return <Animated.View ref={ref} pointerEvents={outgoing ? 'none' : 'box-none'} accessible={false}
    accessibilityElementsHidden={outgoing} importantForAccessibility={outgoing ? 'no-hide-descendants' : 'auto'}
    style={[StyleSheet.absoluteFill, front && styles.front, style]}>
    <ScreenRole.Provider value={outgoing ? 'outgoing' : 'static'}>{children}</ScreenRole.Provider>
  </Animated.View>;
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
    key: sceneKey, sequence: 0, plane: 0, progress: new Animated.Value(1),
  }));
  // Install both endpoints before painting the destination. A navigation during a transition
  // discards its old outgoing snapshot and cancels its completion callback in the effect below.
  if (entry.key !== sceneKey) {
    const plays = !!transition && transition.type !== 'INSTANT' && (transition.duration ?? 0) > 0 && !reduce;
    const needsTwoPlanes = plays && (transition.type !== 'SMART_ANIMATE' || !current.current.layers.length || !layers.length);
    setEntry({
      key: sceneKey, sequence: entry.sequence + 1, from: plays ? current.current : undefined,
      plane: needsTwoPlanes ? 1 - entry.plane : entry.plane,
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
    if (webCompositor) {
      // The compositing thread advances transforms even when the JS thread is busy.
      // React only installs the starting pose and removes retained artwork at the end.
      const timeout = setTimeout(complete, Math.round((entry.transition.duration ?? 0) * 1000));
      return () => clearTimeout(timeout);
    }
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
  const lastSwipe = /finish from artwork|finish from card back/i.test(sceneName ?? '')
    || /(?:328:22553|328:22615|270:10794|323:12033)(?:$|[^0-9])/.test(sceneKey);
  const paint = useMemo(() => smart && from && t ? planSmartPaint(from.layers, layers, entry.progress, t, lastSwipe) : null,
    [smart, from, layers, entry.progress, t, lastSwipe]);
  const incomingOnTop = t?.type === 'MOVE_IN' || t?.type === 'SLIDE_IN';
  return (
    <View style={[styles.stage, style]}>
      <ScreenPlane key={entry.plane} progress={entry.progress} transition={smart ? undefined : t} width={width} height={height} front={incomingOnTop}>
        <PaintContext.Provider value={paint}>{children}</PaintContext.Provider>
      </ScreenPlane>
      {from && !smart && <ScreenPlane key={1 - entry.plane} outgoing progress={entry.progress} transition={t} width={width} height={height}>
        <PaintContext.Provider value={null}>{from.children}</PaintContext.Provider>
      </ScreenPlane>}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignSelf: 'stretch', overflow: 'hidden' },
  front: { zIndex: 1 },
});

export default MasterTransition;
