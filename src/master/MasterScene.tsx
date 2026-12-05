import React, { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Image, Platform, ScrollView, StyleSheet, Text, View,
  type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import Svg, { Ellipse, Rect, SvgXml } from 'react-native-svg';
import { masterAssets } from './assets';
import { PickupQr } from './PickupQr';
import { MasterMotionLayer, stableLayerKeys, useMasterMotionRole, useMasterPaint, type LayerTrack } from './MasterTransition';
import { MasterAvatar } from '../art/MasterAvatar';
import { MapLocationPin, ScheduleBubble } from './NumberedMarkers';
import { ConnectionAvatar, isConnectionAvatar } from './ConnectionAvatars';
import { friendTileAsset } from './friendScenes';
import { FriendCardDetail, FriendCardTile } from './FriendCards';
import { isMasterAvatarLayer } from './masterMotionPlan';
import MyChiCard, { MY_CHI_CARD_SCENE, myChiCardLayers } from './MyChiCard';
import { DecorativeMotion, FloatingWaypoint } from './DecorativeMotion';
import { waypointDirection } from './decorativeTimers';
import { scrollIdentity } from './scrollIdentity';
import type { MasterVariables } from './runtime';

export type MasterValues = MasterVariables;
export interface MasterBounds { x: number; y: number; w: number; h: number }
export interface MasterClip extends MasterBounds { radius?: number }

export interface MasterLayer extends MasterBounds {
  id: string;
  name: string;
  type: 'text' | 'image' | 'map-pin' | 'schedule-bubble' | 'pickup-qr' | 'day-highlight' | 'rect' | 'ellipse' | 'ref';
  motionKey?: string;
  path?: string;
  contentKey?: string;
  opacity?: number;
  rotation?: number;
  rotateX?: number;
  rotateY?: number;
  rotateZ?: number;
  translateZ?: number;
  perspective?: number;
  backfaceVisible?: boolean;
  visible?: boolean;
  widthScale?: number;
  text?: string;
  font?: string;
  fontSize?: number;
  fontWeight?: string | number;
  italic?: boolean;
  align?: string;
  verticalAlign?: string;
  lineHeight?: number;
  letterSpacing?: number;
  color?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  radius?: number;
  squareBottomCorners?: boolean;
  asset?: string;
  ref?: string;
  clip?: MasterClip;
  scrollId?: string;
  instancePath?: readonly string[];
  bindings?: { text?: string; visible?: string; width?: string };
  visibilityBindings?: readonly string[];
}

export interface MasterScroll extends MasterBounds {
  id: string;
  name: string;
  contentW: number;
  contentH: number;
  direction: 'VERTICAL' | 'HORIZONTAL' | 'BOTH';
}

export interface MasterInstance extends MasterBounds {
  id: string;
  name: string;
  componentSetId: string;
  initialVariant: string;
  instancePath?: readonly string[];
}

export interface MasterSceneData {
  id: string;
  name: string;
  width: number;
  height: number;
  background?: string;
  layers: readonly MasterLayer[];
  scrolls?: readonly MasterScroll[];
  instances?: readonly MasterInstance[];
  componentSetId?: string;
  friendMeeting?: { place: string; time: string };
}

export interface MasterScrollRequest {
  scrollId: string;
  x?: number;
  y?: number;
  animated?: boolean;
  token?: number | string;
}

export interface MasterScrollPosition { x: number; y: number; requestToken?: number | string }

export interface MasterSceneProps {
  scene: MasterSceneData;
  values: MasterValues;
  templates?: Readonly<Record<string, MasterSceneData>>;
  scrollRequest?: MasterScrollRequest;
  /** A host-owned cache; clear entries on navigation that requests a scroll reset. */
  scrollOffsets?: Map<string, MasterScrollPosition>;
  /** Content uses original scene coordinates, including interactive hit targets. */
  renderScrollOverlay?: (scroll: MasterScroll) => ReactNode;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

type LayerRun =
  | { kind: 'clip'; clip?: MasterClip; layers: MasterLayer[] }
  | { kind: 'scroll'; scroll: MasterScroll; layers: MasterLayer[] };

const EMPTY: readonly MasterScroll[] = [];
const EMPTY_TEMPLATES: Readonly<Record<string, MasterSceneData>> = {};
const s = StyleSheet.create({
  scene: { position: 'relative', overflow: 'hidden' },
  crop: { position: 'absolute', overflow: 'hidden' },
  origin: { position: 'absolute' },
});

function sameClip(a?: MasterClip, b?: MasterClip) {
  return a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h &&
    (a.radius ?? 0) === (b.radius ?? 0));
}

// Consecutive descendants of one Figma clipping frame share a single native clip.
function groupLayers(layers: readonly MasterLayer[], scrolls: readonly MasterScroll[]): LayerRun[] {
  const runs: LayerRun[] = [];
  const viewports = new Map(scrolls.map(scroll => [scroll.id, scroll]));
  const scrolling = new Map<string, Extract<LayerRun, { kind: 'scroll' }>>();
  for (const layer of layers) {
    const viewport = layer.scrollId ? viewports.get(layer.scrollId) : undefined;
    if (viewport) {
      let run = scrolling.get(viewport.id);
      if (!run) {
        run = { kind: 'scroll', scroll: viewport, layers: [] };
        scrolling.set(viewport.id, run);
        runs.push(run);
      }
      run.layers.push(layer);
    } else {
      const last = runs[runs.length - 1];
      if (last?.kind === 'clip' && sameClip(last.clip, layer.clip)) last.layers.push(layer);
      else runs.push({ kind: 'clip', clip: layer.clip, layers: [layer] });
    }
  }
  for (const scroll of scrolls) {
    if (!scrolling.has(scroll.id)) runs.push({ kind: 'scroll', scroll, layers: [] });
  }
  return runs;
}

function bounds(b: MasterBounds): ViewStyle {
  return { position: 'absolute', left: b.x, top: b.y, width: Math.max(0, b.w), height: Math.max(0, b.h) };
}

function fontWeight(value?: string | number): number {
  if (typeof value === 'number') return value;
  const weight = value?.toLowerCase().replace(/[\s_-]+/g, '') ?? '';
  const n = Number.parseInt(weight, 10);
  if (Number.isFinite(n)) return n;
  if (/black|heavy|extrabold/.test(weight)) return 800;
  if (/semibold|demibold/.test(weight)) return 600;
  if (weight.includes('bold')) return 700;
  if (weight.includes('medium')) return 500;
  if (weight.includes('light')) return 300;
  return 400;
}

function typography(layer: MasterLayer): TextStyle {
  const font = layer.font || 'Inter';
  const weight = fontWeight(layer.fontWeight ?? font.split(/[_\s-]/).slice(1).join(''));
  // Loaded Google font files are distinct families in Expo. Adding a second native
  // fontWeight to these names makes Android fall back to its system face.
  let family = font;
  let nativeItalic = !!layer.italic;
  let nativeWeight: TextStyle['fontWeight'];
  if (/^inter(?:$|[\s_-])/i.test(font)) {
    family = weight >= 750 ? 'Inter_800ExtraBold' : weight >= 650 ? 'Inter_700Bold'
      : weight >= 550 ? 'Inter_600SemiBold' : weight >= 450 ? 'Inter_500Medium' : 'Inter_400Regular';
  } else if (/^rubik(?:$|[\s_-])/i.test(font)) {
    family = weight >= 850 ? 'Rubik_900Black' : weight >= 650 ? 'Rubik_700Bold'
      : weight >= 550 ? 'Rubik_600SemiBold' : weight >= 450 ? 'Rubik_500Medium' : 'Rubik_400Regular';
  } else if (font === 'IBM Plex Mono') {
    family = weight >= 600 ? 'IBMPlexMono_700Bold' : 'IBMPlexMono_500Medium';
  } else if (font === 'Barlow Condensed') {
    family = nativeItalic ? 'BarlowCondensed_800ExtraBold_Italic' : 'BarlowCondensed_800ExtraBold';
    nativeItalic = false;
  } else if (font === 'DM Sans') {
    family = 'DMSans_500Medium';
  } else if (font === 'Space Mono') {
    family = 'SpaceMono_700Bold';
  } else {
    if (/mono|courier|consolas/i.test(font)) family = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
    nativeWeight = Math.max(100, Math.min(900, Math.round(weight / 100) * 100)) as TextStyle['fontWeight'];
  }
  const align = layer.align?.toLowerCase();
  return {
    fontFamily: family, fontWeight: nativeWeight, fontStyle: nativeItalic ? 'italic' : 'normal',
    fontSize: layer.fontSize ?? 14, lineHeight: layer.lineHeight, letterSpacing: layer.letterSpacing,
    color: layer.color ?? layer.fill ?? '#000000',
    textAlign: align === 'right' || align === 'center' || align === 'justify' ? align : 'left',
    includeFontPadding: false,
  };
}

function boundValue(values: MasterValues, id: string | undefined) {
  return id === undefined ? undefined : values[id];
}

function layerVisible(layer: MasterLayer, values: MasterValues) {
  const setting = boundValue(values, layer.bindings?.visible);
  return (setting === undefined ? layer.visible !== false : Boolean(setting)) &&
    !layer.visibilityBindings?.some(id => values[id] === false || values[id] === 0);
}

interface DrawContext {
  values: MasterValues;
  templates: Readonly<Record<string, MasterSceneData>>;
  ancestors: readonly string[];
}

function TypedGreeting({ previous, text, duration }: { previous: string; text: string; duration: number }) {
  const from = previous.replace(/\|$/, ''), to = text.replace(/\|$/, '');
  const [count, setCount] = useState(from.length);
  useEffect(() => {
    let index = from.length;
    if (index >= to.length) return;
    const timer = setInterval(() => {
      setCount(++index);
      if (index >= to.length) clearInterval(timer);
    }, Math.max(16, Math.floor(duration / (to.length - from.length))));
    return () => clearInterval(timer);
  }, [from, to, duration]);
  return <>{to.slice(0, count)}{count < to.length || text.endsWith('|') ? '|' : ''}</>;
}

const Leaf = memo(function Leaf({ layer, track, context }: {
  layer: MasterLayer; track?: LayerTrack; context: DrawContext;
}) {
  const { values, templates, ancestors } = context;
  if (!layerVisible(layer, values)) return null;
  const variableWidth = boundValue(values, layer.bindings?.width);
  const width = typeof variableWidth === 'number' && Number.isFinite(variableWidth)
    ? Math.max(0, variableWidth * (layer.widthScale ?? 1)) : layer.w;
  if (!(width > 0 && layer.h > 0)) return null;

  const layout: ViewStyle = {
    ...bounds({ ...layer, w: width }), opacity: layer.opacity,
    transform: layer.rotation ? [{ rotate: layer.rotation + 'deg' }] : undefined,
  };
  let content: ReactNode;
  switch (layer.type) {
    case 'pickup-qr': {
      const reference = boundValue(values, layer.bindings?.text);
      if (typeof reference !== 'string' || !reference) return null;
      content = <PickupQr reference={reference} size={width} />;
      break;
    }
    case 'schedule-bubble': {
      if (!layer.text || !layer.fill || !layer.color) return null;
      content = <ScheduleBubble number={layer.text} fill={layer.fill} color={layer.color} width={width} height={layer.h} />;
      break;
    }
    case 'day-highlight': {
      content = <Svg testID="home-selected-day-highlight" width={width} height={layer.h} viewBox="0 0 40 28">
        <Rect width={40} height={28} rx={14} fill={layer.fill} />
      </Svg>;
      break;
    }
    case 'map-pin': {
      if (!layer.text || !layer.color) return null;
      content = <MapLocationPin number={layer.text} color={layer.color} width={width} height={layer.h} />;
      break;
    }
    case 'text': {
      const value = boundValue(values, layer.bindings?.text);
      const display = value === undefined || typeof value === 'object' ? layer.text ?? '' : String(value);
      const prior = track?.pair?.from.text;
      const typing = layer.name === 'bubble-text' && track?.pair?.sameArt && track.context.role === 'incoming' && prior !== undefined && prior !== display;
      const align = layer.verticalAlign?.toLowerCase();
      Object.assign(layout, { overflow: 'hidden', justifyContent: align === 'center' ? 'center' : align === 'bottom' ? 'flex-end' : 'flex-start' });
      content = (
        <Text allowFontScaling={false} style={typography(layer)}>{typing
          ? <TypedGreeting key={display} previous={prior} text={display} duration={(track.context.transition.duration ?? .12) * 1000} />
          : display}</Text>
      );
      break;
    }
    case 'image': {
      if (layer.asset === friendTileAsset) {
        content = <FriendCardTile bounds={{ x: 0, y: 0, w: width, h: layer.h }} />;
        break;
      }
      if (isConnectionAvatar(layer)) {
        content = <ConnectionAvatar layer={layer} width={width} />;
        break;
      }
      if (isMasterAvatarLayer(layer)) {
        content = <MasterAvatar layer={layer} width={width} height={layer.h} />;
        break;
      }
      const asset = layer.asset ? masterAssets[layer.asset] : undefined;
      if (asset === undefined) return null;
      content = typeof asset === 'object' && 'xml' in asset
        ? <SvgXml testID={'master-vector-' + layer.asset} xml={asset.xml} width={width} height={layer.h} preserveAspectRatio="none" />
        // RN Web otherwise removes even cached artwork while its load effect runs on remount.
        : <Image accessible={false} fadeDuration={0} source={asset} defaultSource={Platform.OS === 'web' ? asset : undefined} resizeMode="stretch"
            style={{ width, height: layer.h }} />;
      break;
    }
    case 'ellipse': {
      const stroke = layer.stroke ? Math.max(0, layer.strokeWidth ?? 0) : 0;
      if (Platform.OS === 'web') {
        Object.assign(layout, { backgroundColor: layer.fill, borderColor: layer.stroke, borderWidth: stroke, borderRadius: '50%' });
        break;
      }
      content = (
        <Svg width={width} height={layer.h}>
          <Ellipse cx={width / 2} cy={layer.h / 2} rx={Math.max(0, (width - stroke) / 2)}
            ry={Math.max(0, (layer.h - stroke) / 2)} fill={layer.fill ?? 'none'}
            stroke={layer.stroke ?? 'none'} strokeWidth={stroke} />
        </Svg>
      );
      break;
    }
    case 'ref': {
      const key = layer.ref ?? layer.asset;
      const template = key ? templates[key] : undefined;
      if (!template || ancestors.includes(template.id) || template.width <= 0 || template.height <= 0) return null;
      const scaled: ViewStyle = {
        position: 'absolute', left: (width - template.width) / 2, top: (layer.h - template.height) / 2,
        borderRadius: layer.name === 'Back print' ? template.layers[0]?.radius : undefined,
        transform: [{ scaleX: width / template.width }, { scaleY: layer.h / template.height }],
      };
      content = <SceneBody scene={template} context={{ ...context, ancestors: [...ancestors, template.id] }}
        style={scaled} />;
      break;
    }
    default:
      Object.assign(layout, { backgroundColor: layer.fill, borderColor: layer.stroke,
        borderWidth: layer.stroke ? layer.strokeWidth ?? 0 : 0, borderRadius: layer.radius ?? 0 });
      if (layer.squareBottomCorners) {
        Object.assign(layout, { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 });
      }
  }
  if (layer.name === 'Traveling spectrum' || layer.motionKey?.endsWith('Journey avatar/mini-avatar')) {
    content = <DecorativeMotion layer={layer} sceneId={ancestors[0]}>{content}</DecorativeMotion>;
  }
  return <MasterMotionLayer layer={layer} track={track} style={layout}>{content}</MasterMotionLayer>;
});

interface LayerPaint {
  keys: ReadonlyMap<string, string>; tracks?: ReadonlyMap<string, LayerTrack>;
}

function CroppedLayers({ run, context, sceneW, sceneH, paint }: {
  run: Extract<LayerRun, { kind: 'clip' }>; context: DrawContext; sceneW: number; sceneH: number;
  paint: LayerPaint;
}) {
  const nodes = run.layers.map(layer => <Leaf key={paint.keys.get(layer.id) ?? layer.id} layer={layer}
    track={paint.tracks?.get(layer.id)} context={context} />);
  const clip = run.clip;
  if (!clip) return <>{nodes}</>;
  if (clip.w <= 0 || clip.h <= 0) return null;
  const style = [s.crop, bounds(clip), { borderRadius: clip.radius ?? 0 }];
  const body = <View style={[s.origin, { left: -clip.x, top: -clip.y, width: sceneW, height: sceneH }]}>{nodes}</View>;
  const direction = waypointDirection(run.layers);
  return direction
    ? <FloatingWaypoint direction={direction} width={clip.w} style={style}>{body}</FloatingWaypoint>
    : <View pointerEvents="none" style={style}>{body}</View>;
}

type ViewportProps = Pick<MasterSceneProps, 'scrollRequest' | 'scrollOffsets' | 'renderScrollOverlay'> & {
  run: Extract<LayerRun, { kind: 'scroll' }>; context: DrawContext; scene: MasterSceneData;
  paint: LayerPaint;
};

function Viewport({ run, scene, context, paint, renderScrollOverlay, scrollRequest, scrollOffsets }: ViewportProps) {
  const { scroll } = run;
  const vertical = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const horizontal = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const nested = scroll.direction === 'BOTH';
  const isHorizontal = scroll.direction === 'HORIZONTAL';
  const width = Math.max(scroll.w, scroll.contentW);
  const height = Math.max(scroll.h, scroll.contentH);
  const fullW = Math.max(scene.width, scroll.x + width);
  const fullH = Math.max(scene.height, scroll.y + height);
  const groups = useMemo(() => groupLayers(run.layers, EMPTY), [run.layers]);
  const role = useMasterMotionRole();
  const cacheKey = scrollIdentity(scene, scroll);
  const initial = useRef(scrollOffsets?.get(cacheKey));
  const requestId = scrollRequest?.scrollId;
  const requestToken = scrollRequest?.token;
  const requestX = scrollRequest?.x;
  const requestY = scrollRequest?.y;
  const animateRequest = scrollRequest?.animated;
  useEffect(() => {
    if (role === 'outgoing') return;
    const stored = scrollOffsets?.get(cacheKey);
    const requested = requestId === scroll.id &&
      (requestToken === undefined || stored?.requestToken !== requestToken);
    const restore = initial.current;
    initial.current = undefined;
    if (!requested && !restore) return;
    const frame = requestAnimationFrame(() => {
      const x = requested ? requestX ?? 0 : restore?.x ?? 0;
      const y = requested ? requestY ?? 0 : restore?.y ?? 0;
      const animated = requested && (animateRequest ?? true);
      if (isHorizontal || nested) horizontal.current?.scrollTo({ x, y: 0, animated });
      if (!isHorizontal) vertical.current?.scrollTo({ x: 0, y, animated });
      if (requested) scrollOffsets?.set(cacheKey, { x, y, requestToken });
    });
    return () => cancelAnimationFrame(frame);
  }, [requestId, requestToken, requestX, requestY, animateRequest, scroll.id, nested, isHorizontal,
    scrollOffsets, cacheKey, role]);
  function remember(event: NativeSyntheticEvent<NativeScrollEvent>, axis: 'x' | 'y') {
    if (!scrollOffsets || role === 'outgoing') return;
    const old = scrollOffsets.get(cacheKey) ?? { x: 0, y: 0 };
    scrollOffsets.set(cacheKey, { ...old, [axis]: event.nativeEvent.contentOffset[axis] });
  }

  const body = (
    <View pointerEvents="box-none" style={[s.origin, { left: -scroll.x, top: -scroll.y, width: fullW, height: fullH }]}>
      {groups.map((group, i) => group.kind === 'clip' &&
        <CroppedLayers key={i} run={group} context={context} sceneW={fullW} sceneH={fullH} paint={paint} />)}
      {renderScrollOverlay?.(scroll)}
    </View>
  );
  const content = { width, height };
  const frameStyle = bounds(scroll);
  if (nested) return (
    <ScrollView ref={vertical} style={frameStyle} nestedScrollEnabled directionalLockEnabled
      scrollEventThrottle={16} onScroll={scrollOffsets ? event => remember(event, 'y') : undefined}
      contentContainerStyle={{ width: scroll.w, height }}>
      <ScrollView ref={horizontal} horizontal nestedScrollEnabled directionalLockEnabled
        scrollEventThrottle={16} onScroll={scrollOffsets ? event => remember(event, 'x') : undefined}
        style={{ width: scroll.w, height }} contentContainerStyle={content}>{body}</ScrollView>
    </ScrollView>
  );
  return <ScrollView ref={isHorizontal ? horizontal : vertical} horizontal={isHorizontal}
    scrollEventThrottle={16} onScroll={scrollOffsets ? event => remember(event, isHorizontal ? 'x' : 'y') : undefined}
    style={frameStyle} contentContainerStyle={content} directionalLockEnabled>{body}</ScrollView>;
}

type SceneBodyProps = Pick<MasterSceneProps, 'scene' | 'style' | 'children' | 'renderScrollOverlay' | 'scrollRequest' | 'scrollOffsets'> &
  { context: DrawContext; motionPlan?: ReturnType<typeof useMasterPaint> };

function SceneBody({ scene, context, motionPlan, renderScrollOverlay, scrollRequest, scrollOffsets, style, children }: SceneBodyProps) {
  const visual = (motionPlan?.layers ?? scene.layers) as readonly MasterLayer[];
  const groups = useMemo(() => groupLayers(myChiCardLayers(scene.id, visual), scene.scrolls ?? EMPTY), [scene.id, visual, scene.scrolls]);
  const paint = useMemo<LayerPaint>(() => motionPlan ?? { keys: stableLayerKeys(visual) }, [motionPlan, visual]);
  const friendStatus = scene.friendMeeting && scene.layers.find(l => l.id === '315:57439');
  const friendDone = scene.friendMeeting && scene.layers.find(l => l.id === '315:57455');
  return (
    <View pointerEvents="box-none" style={[s.scene, { width: scene.width, height: scene.height }, style,
      { backgroundColor: scene.background }]}>
      {groups.map((group, i) => group.kind === 'scroll'
        ? <Viewport key={scrollIdentity(scene, group.scroll)} run={group} scene={scene} context={context} paint={paint}
            renderScrollOverlay={renderScrollOverlay} scrollRequest={scrollRequest} scrollOffsets={scrollOffsets} />
        : <CroppedLayers key={'clip:' + i} run={group} context={context} paint={paint}
            sceneW={scene.width} sceneH={scene.height} />)}
      {scene.id === MY_CHI_CARD_SCENE && <MyChiCard />}
      {scene.friendMeeting && friendStatus && friendDone && <FriendCardDetail meeting={scene.friendMeeting}
        top={friendStatus.y + friendStatus.h + 2} bottom={scene.height - friendDone.y + 4} />}
      {children}
    </View>
  );
}

/** Intrinsic Figma coordinates. The screen host applies one scale to visuals and gestures together. */
export const MasterScene = memo(function MasterScene({ scene, values, templates = EMPTY_TEMPLATES, ...rest }: MasterSceneProps) {
  const motionPlan = useMasterPaint();
  const context = useMemo<DrawContext>(() => ({
    values, templates, ancestors: [scene.id],
  }), [values, templates, scene.id]);
  return <SceneBody {...rest} scene={scene} context={context} motionPlan={motionPlan} />;
});
