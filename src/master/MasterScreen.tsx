import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler, PanResponder, Platform, Pressable, ScrollView, StyleSheet, TextInput, View,
  type LayoutChangeEvent, type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MasterAvatarProvider } from '../art/MasterAvatar';
import { useReducedMotion } from '../components/Screen';
import { useStore, type Rect } from '../state/store';
import { MasterScene, type MasterBounds, type MasterSceneData, type MasterScroll, type MasterScrollPosition, type MasterScrollRequest } from './MasterScene';
import { BottomSheetEntrance, MasterTransition } from './MasterTransition';
import { myChiCardLayers } from './MyChiCard';
import { FriendProfileContext, useFriendProfile } from './FriendProfileContext';
import { demoFriend, savedFriendCard, savedFriendCardKey, snapshotFriendCard } from './friendProfile';
import { prepareFriendScene } from './friendScenes';
import { populateHomeSchedule } from './homeSchedule';
import { warmUpcomingPackArt } from './packArtwork';
import { drawPack, getActivePack } from './packDraw';
import { createGalleryProjection } from './packGallery';
import { populatePackPresentation } from './packPresentation';
import { bundleChoiceSceneId } from './packLayout';
import { projectMasterScene } from './projectVariants';
import { adaptMobileScene, isEventDetailsScene } from './mobileLayout';
import { withNavigationControls } from './navigationControls';
import { attendedSessionScene, checkInScene, eventNoteFields, eventNoteKey, eventNoteValue, hydrateMasterScenes, populateSchedule, scheduleDisplayValues, withScheduledCheckIn } from './sceneManifest';
import { restoreMasterVariables } from './demoWallet';
import { isDecorativeTimer, MasterReducedMotion } from './DecorativeMotion';
import {
  activeMasterFrame, applyMasterActions, backMasterState, createMasterState, isAutomaticMapStep, matchesTrigger, reactionActions,
  timerDelayMs, transitionDurationMs, type FigmaReaction, type MasterInput, type MasterState, type MasterVariables,
} from './runtime';

type Hotspot = MasterBounds & {
  id: string; name: string; reactions: readonly FigmaReaction[]; scrollId?: string; motionKey?: string;
  clip?: MasterBounds; instancePath?: readonly string[]; changeTargets?: Readonly<Record<string, string>>;
  visible?: boolean; bindings?: { visible?: string }; visibilityBindings?: readonly string[];
  selected?: boolean; accessibilityLabel?: string;
};
type Scene = MasterSceneData & { hotspots: readonly Hotspot[]; reactions: readonly FigmaReaction[] };
const scenes: Record<string, Scene> = hydrateMasterScenes(require('./generated/scenes.json'));
const populateGallery = createGalleryProjection(scenes);
const defaults = require('./generated/variables.json') as MasterVariables;
const HOME = '315:44860';
const noop = () => {};

type Fire = (reaction: FigmaReaction, source?: Hotspot) => void;
const handles = (reaction: FigmaReaction, input: MasterInput) =>
  reactionActions(reaction).length > 0 && matchesTrigger(reaction.trigger, input);
function ReactionTimer({ delay, fire }: { delay: number; fire: () => void }) {
  const latest = useRef(fire);
  latest.current = fire;
  useEffect(() => {
    const timeout = setTimeout(() => latest.current(), delay);
    return () => clearTimeout(timeout);
    // Navigation or changing the component's target mounts a new timer.
    // Motion elsewhere in the same scene must not restart this one.
  }, []);
  return null;
}

function visible(hotspot: Hotspot, values: MasterVariables) {
  const bound = hotspot.bindings?.visible;
  return (bound ? values[bound] !== false : hotspot.visible !== false)
    && (hotspot.visibilityBindings ?? []).every(id => values[id] !== false);
}

function hit(box: MasterBounds, x: number, y: number) {
  return x >= box.x && y >= box.y && x < box.x + box.w && y < box.y + box.h;
}

function isUpwardSwipe(dx: number, dy: number) {
  return -dy >= 13 && -dy > Math.abs(dx);
}

function tapBounds(h: Hotspot): MasterBounds {
  if (!h.clip) return h;
  const x = Math.max(h.x, h.clip.x), y = Math.max(h.y, h.clip.y);
  return { x, y, w: Math.max(0, Math.min(h.x + h.w, h.clip.x + h.clip.w) - x),
    h: Math.max(0, Math.min(h.y + h.h, h.clip.y + h.clip.h) - y) };
}

interface EntrancePreparation {
  preparingEntrance?: boolean;
  onHomePose?: (pose: Rect) => void;
}

export default function MasterScreen(preparation: EntrancePreparation) {
  const { p } = useStore();
  const storageKey = 'chi27-master-v1/' + p.no;
  const [state, setState] = useState<MasterState | null>(null);
  useEffect(() => {
    let mounted = true;
    async function restore() {
      let variables = restoreMasterVariables(defaults);
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) variables = restoreMasterVariables(defaults, JSON.parse(raw));
      } catch { /* Invalid local data starts a new conference wallet. */ }
      if (mounted) setState(createMasterState(HOME, variables));
    }
    void restore();
    return () => { mounted = false; };
  }, [storageKey]);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    if (!state) return;
    const encoded = JSON.stringify(state.variables);
    writes.current = writes.current.then(() => AsyncStorage.setItem(storageKey, encoded)).catch(noop);
  }, [state?.variables, storageKey]);
  const encodedFriend = state?.variables[savedFriendCardKey];
  const friend = useMemo(() => savedFriendCard(encodedFriend), [encodedFriend]);
  if (!state) return <View style={s.stage} />;
  return <MasterAvatarProvider appearance={p.av} name={p.name}>
    <FriendProfileContext.Provider value={friend}>
      <MasterPlayer state={state} setState={setState} {...preparation} />
    </FriendProfileContext.Provider>
  </MasterAvatarProvider>;
}

function MasterPlayer({ state, setState, preparingEntrance, onHomePose }: EntrancePreparation & {
  state: MasterState; setState: React.Dispatch<React.SetStateAction<MasterState | null>>;
}) {
  const { restart, editingFromHome } = useStore();
  const friendName = useFriendProfile().name;
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const root = useRef<ViewInstance>(null);
  const scrollOffsets = useRef(new Map<string, MasterScrollPosition>()).current;
  const pageScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const pageOffsets = useRef(new Map<string, number>()).current;
  const scrollY = useRef(0);
  const origin = useRef({ x: 0, y: 0 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setSize(prev => prev.w === w && prev.h === h ? prev : { w, h });
    root.current?.measureInWindow((x, y) => { origin.current = { x, y }; });
  }, []);
  const raw = scenes[activeMasterFrame(state)];
  const displayValues = useMemo(() => scheduleDisplayValues(state.variables), [state.variables]);
  // Use the same available column as onboarding. A short browser window changes
  // the space between controls, never the aspect ratio of the art or the text.
  const columnWidth = size.w > 600 ? Math.min(430, size.w) : size.w;
  const scale = columnWidth / raw.width;
  const viewportHeight = scale > 0 ? size.h / scale : raw.height;
  const layoutScene = useCallback((frame: Scene) => {
    const home = populateHomeSchedule(frame, state.variables, scenes);
    const populated = populateSchedule(home, state.variables, scenes);
    const projected = projectMasterScene(populated, state.variants, scenes) as Scene;
    const collection = populateGallery(projected, state.variables);
    const pack = populatePackPresentation(collection, state.variables, scenes);
    return withNavigationControls(adaptMobileScene(prepareFriendScene(pack, friendName), viewportHeight), scale);
  }, [state.variables, state.variants, viewportHeight, friendName, scale]);
  const scene = useMemo(() => layoutScene(raw), [raw, layoutScene]);
  const homeAvatar = preparingEntrance && scene.id === HOME
    ? scene.layers.find(layer => layer.motionKey === 'Journey avatar/mini-avatar') : undefined;
  const renderedScene = useMemo(() => homeAvatar
    ? { ...scene, layers: scene.layers.filter(layer => layer !== homeAvatar) } : scene, [homeAvatar, scene]);
  useLayoutEffect(() => {
    if (!homeAvatar || !scale || !onHomePose) return;
    let active = true;
    root.current?.measureInWindow((x, y, w, h) => {
      if (!active || !w || !h) return;
      onHomePose({
        x: x + (size.w - scene.width * scale) / 2 + homeAvatar.x * scale,
        y: y + homeAvatar.y * scale - scrollY.current,
        w: homeAvatar.w * scale, h: homeAvatar.h * scale,
      });
    });
    return () => { active = false; };
  }, [homeAvatar, scale, size.w, size.h, scene.width, onHomePose]);
  const underlays = useMemo(() => state.overlays.length
    ? [state.frameId, ...state.overlays.slice(0, -1)].map(id => layoutScene(scenes[id])) : [],
  [state.frameId, state.overlays, layoutScene]);
  const contentHeight = scene.height * scale;
  const scrollRoom = Math.max(0, contentHeight - size.h);
  useLayoutEffect(() => {
    const y = Math.min(scrollRoom, pageOffsets.get(scene.id) ?? 0);
    if (Math.abs(scrollY.current - y) > 0.5) pageScroll.current?.scrollTo({ y, animated: false });
    scrollY.current = y;
  }, [scene.id, scrollRoom, pageOffsets]);
  useEffect(() => {
    if (!raw.name.startsWith('D') && !raw.name.startsWith('O1') && raw.id !== '335:9526') return;
    warmUpcomingPackArt(raw.id, getActivePack(state.variables));
  }, [raw, state.variables]);
  const taps = useMemo(() => scene.hotspots.filter(h => visible(h, state.variables)), [scene, state.variables]);
  const version = state.navigationVersion;
  const rememberCurrentRoute = !isAutomaticMapStep(raw);
  const fire: Fire = useCallback((reaction, source) => {
    const actions = reactionActions(reaction);
    if (actions.length === 1 && actions[0].type === 'RESTART_EXPERIENCE') {
      restart();
      return;
    }
    // Only the simulated attendee QR supplies Alex's questionnaire; event scans and
    // opening a previously collected card must never overwrite a saved profile.
    const scanActions = source?.id === '315:56179' ? [...actions, {
      type: 'SET_VARIABLE', variableId: savedFriendCardKey,
      variableValue: { type: 'STRING', resolvedType: 'STRING', value: snapshotFriendCard(demoFriend) },
    }] : actions;
    // React can replay a state updater. A confirmed tap gets exactly one deal.
    let dealt: number[] | undefined;
    setState(prev => prev && applyMasterActions(prev, withScheduledCheckIn(scanActions, prev.variables), {
      drawPack: () => (dealt ??= drawPack()),
      expectedNavigationVersion: version, sourceNodeId: source?.id, rememberCurrentRoute,
      instanceId: source?.instancePath?.[source.instancePath.length - 1],
      changeTargets: source?.changeTargets, resolveFrame: id => scenes[id]?.id,
    }));
  }, [version, setState, rememberCurrentRoute, restart]);
  const input = useCallback((value: MasterInput) => {
    const page = scene.reactions.find(r => handles(r, value));
    if (page) { fire(page); return true; }
    for (let i = taps.length - 1; i >= 0; i--) {
      const reaction = taps[i].reactions.find(r => handles(r, value));
      if (reaction) { fire(reaction, taps[i]); return true; }
    }
    return false;
  }, [scene, taps, fire]);
  useEffect(() => {
    if (editingFromHome) return;
    const goBack = () => {
      if (input({ type: 'key', keyCode: 27 })) return true;
      if (!state.history.length && !state.overlays.length) return false;
      setState(prev => prev && backMasterState(prev));
      return true;
    };
    const handler = BackHandler.addEventListener('hardwareBackPress', goBack);
    const keydown = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return;
      const used = e.key === 'Escape' ? goBack() : input({ type: 'key', keyCode: e.keyCode });
      if (used) e.preventDefault();
    };
    if (Platform.OS === 'web') window.addEventListener('keydown', keydown);
    return () => {
      handler.remove();
      if (Platform.OS === 'web') window.removeEventListener('keydown', keydown);
    };
  }, [editingFromHome, input, setState, state.history, state.overlays]);

  const drag = useRef<{ reaction: FigmaReaction; source?: Hotspot } | null>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const mapExitArrow = taps.find(h => h.name === 'Map upward chevrons');
  const mapPanelTop = scene.layers.find(layer => layer.asset === 'a1vx66i5bxx25r')?.y ?? scene.height;
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponderCapture: ({ nativeEvent }) => {
      root.current?.measureInWindow((x, y) => { origin.current = { x, y }; });
      const touch = nativeEvent.touches?.[0] ?? nativeEvent;
      dragStart.current = { x: touch.pageX, y: touch.pageY };
      return false;
    },
    onMoveShouldSetPanResponderCapture: ({ nativeEvent }) => {
      const start = dragStart.current;
      if (!scale || !start) return false;
      const dx = nativeEvent.pageX - start.x;
      const dy = nativeEvent.pageY - start.y;
      if (Math.hypot(dx, dy) < 13) return false;
      const x = (start.x - origin.current.x - (size.w - scene.width * scale) / 2) / scale;
      const y = (start.y - origin.current.y + scrollY.current) / scale;
      if (mapExitArrow) {
        if (x < 0 || x >= scene.width || y < 0 || y >= mapPanelTop
          || scene.scrolls?.some(scroll => hit(scroll, x, y))) return false;
        const reaction = mapExitArrow.reactions.find(r => handles(r, { type: 'drag' }));
        if (!reaction || !isUpwardSwipe(dx, dy)) return false;
        drag.current = { reaction, source: mapExitArrow };
        return true;
      }
      if (scrollRoom > 1 && Math.abs(dy) > Math.abs(dx)) return false;
      for (let i = taps.length - 1; i >= 0; i--) {
        const h = taps[i];
        const reaction = h.reactions.find(r => handles(r, { type: 'drag' }));
        if (reaction && !h.scrollId && hit(tapBounds(h), x, y)) {
          drag.current = { reaction, source: h };
          return true;
        }
      }
      if (scene.scrolls?.some(s => hit(s, x, y))) return false;
      const reaction = scene.reactions.find(r => handles(r, { type: 'drag' }));
      if (!reaction) return false;
      drag.current = { reaction };
      return true;
    },
    onPanResponderRelease: ({ nativeEvent }) => {
      const start = dragStart.current;
      if (drag.current && (!mapExitArrow || (start
        && isUpwardSwipe(nativeEvent.pageX - start.x, nativeEvent.pageY - start.y)))) {
        fire(drag.current.reaction, drag.current.source);
      }
      drag.current = null;
      dragStart.current = null;
    },
    onPanResponderTerminate: () => {
      drag.current = null;
      dragStart.current = null;
    },
  }), [scene, scale, scrollRoom, size.w, taps, fire, mapExitArrow, mapPanelTop]);

  function controls(scroll?: MasterScroll) {
    return taps.filter(h => h.scrollId === scroll?.id).map(h => {
      let action = h.reactions.find(r => handles(r, { type: 'tap' }));
      if (!action) return null;
      // On Home the source arrow scrolls to an avatar on a fixed canvas. Give the
      // same visible entry point the venue transition authored for the Home swipe.
      if (!scene.scrolls?.length && reactionActions(action).every(a => a.navigation === 'SCROLL_TO')
        && (h.name === 'CHI wave footer' || h.motionKey?.includes('Visible map gesture arrow'))) {
        action = scene.reactions.find(r => handles(r, { type: 'drag' })) ?? action;
      }
      const activation = action;
      const b = tapBounds(h);
      if (b.w <= 0 || b.h <= 0) return null;
      return <Pressable key={h.id} testID={'master-action-' + h.id} accessibilityRole="button" accessibilityLabel={h.accessibilityLabel ?? h.name}
        aria-pressed={h.selected}
        accessibilityState={h.selected === undefined ? undefined : { selected: h.selected }}
        onPress={() => fire(activation, h)} style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }} />;
    });
  }
  const pageClick = scene.reactions.find(r => handles(r, { type: 'tap' }));
  const entryDelay = transitionDurationMs(state.lastTransition, reduced);
  const timers = [{ id: scene.id, reactions: scene.reactions, source: undefined as Hotspot | undefined },
    ...taps.map(h => ({ id: h.id, reactions: h.reactions, source: h }))].flatMap(owner =>
    owner.reactions.flatMap((reaction, i) => {
      const delay = timerDelayMs(reaction.trigger);
      if (delay === null) return [];
      if (isDecorativeTimer(reaction)) return [];
      const key = [version, owner.id, i, JSON.stringify(reactionActions(reaction))].join('/');
      return <ReactionTimer key={key} delay={entryDelay + delay} fire={() => fire(reaction, owner.source)} />;
    }));
  let scrollRequest: MasterScrollRequest | undefined;
  if (state.scrollRequest) {
    const target = [...scene.layers, ...taps].find(node => node.id === state.scrollRequest?.nodeId);
    const viewport = scene.scrolls?.find(s => s.id === target?.scrollId || s.id === state.scrollRequest?.nodeId);
    if (viewport) scrollRequest = { scrollId: viewport.id, y: Math.max(0,(target?.y ?? viewport.y) - viewport.y),
      x: Math.max(0,(target?.x ?? viewport.x) - viewport.x), animated: !reduced, token: state.scrollRequest.sequence };
  }
  const sheetTransition = state.lastTransition?.type === 'BOTTOM_SHEET' && underlays.length
    ? state.lastTransition : null;
  const sheetBase = sheetTransition ? underlays[underlays.length - 1] : undefined;
  const stage = sheetBase ?? renderedScene;
  const componentKey = (stage.instances ?? []).map(i => state.variants[i.id] ?? '').join('|');
  const stageKey = stage.id + '/' + componentKey;
  const sheetContent = useMemo(() => sheetTransition ? { ...renderedScene, background: 'transparent' } : renderedScene,
    [renderedScene, sheetTransition]);
  const activeContent = <MasterScene scene={sheetContent} values={displayValues} templates={scenes} scrollRequest={scrollRequest}
    renderScrollOverlay={controls} scrollOffsets={scrollOffsets}>
    {pageClick && <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button"
      accessibilityLabel={scene.name} onPress={() => fire(pageClick)} />}
    {controls()}
    {(scene.id === checkInScene || scene.id === attendedSessionScene) && eventNoteFields.map(field => {
      const box = scene.layers.find(layer => layer.id === field.boxId);
      if (!box) return null;
      const key = eventNoteKey(state.variables, field.key);
      const fieldScale = box.w / 342;
      return <TextInput key={field.key} testID={field.key} accessibilityLabel={field.label}
        multiline textAlignVertical="top" placeholder={field.placeholder} placeholderTextColor="#526583"
        value={eventNoteValue(state.variables, field.key)}
        onChangeText={text => setState(prev => prev && applyMasterActions(prev, [{
          type: 'SET_VARIABLE', variableId: key, variableValue: { value: text },
        }], { expectedNavigationVersion: version }))}
        style={[s.eventNoteInput, {
          left: box.x + 12 * fieldScale, top: box.y + 10 * fieldScale,
          width: box.w - 24 * fieldScale, height: box.h - 20 * fieldScale,
          // iOS Safari zooms the page when a focused editor is smaller than 16px.
          fontSize: Platform.OS === 'web' ? Math.max(16, 14 * fieldScale) : 14 * fieldScale,
          padding: 4 * fieldScale,
        }]} />;
    })}
  </MasterScene>;
  return <MasterReducedMotion.Provider value={reduced}><View style={[s.stage, {
    paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right,
  }]}>
    <View ref={root} testID={'master-screen-' + scene.id} style={s.stage} onLayout={onLayout} {...pan.panHandlers}>
      <ScrollView ref={pageScroll} style={s.page} nestedScrollEnabled bounces={false}
        contentInsetAdjustmentBehavior="never" disableScrollViewPanResponder keyboardShouldPersistTaps="handled"
        scrollEnabled={scene.id !== bundleChoiceSceneId && !isEventDetailsScene(scene) && (Platform.OS === 'web' || scrollRoom > 1)}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16} onScroll={event => {
          scrollY.current = event.nativeEvent.contentOffset.y;
          pageOffsets.set(scene.id, scrollY.current);
        }}>
        {scale > 0 && <View style={{ width: size.w, height: contentHeight, overflow: 'hidden' }}>
          <View testID="master-layout" style={{
            position: 'absolute', width: scene.width, height: scene.height,
            left: (size.w - scene.width) / 2, top: (contentHeight - scene.height) / 2, transform: [{ scale }],
          }}>
            {underlays.filter(underlay => underlay !== sheetBase).map((underlay, i) =>
              <View key={i + '/' + underlay.id} style={StyleSheet.absoluteFill} pointerEvents="none"
                accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <MasterScene scene={underlay} values={displayValues} templates={scenes} scrollOffsets={scrollOffsets} />
              </View>)}
            <View style={StyleSheet.absoluteFill} pointerEvents={sheetBase ? 'none' : 'box-none'}
              accessibilityElementsHidden={!!sheetBase} importantForAccessibility={sheetBase ? 'no-hide-descendants' : 'auto'}>
            <MasterTransition sceneKey={stageKey} sceneName={stage.name} transition={sheetBase ? null : state.lastTransition}
              width={stage.width} height={stage.height} layers={myChiCardLayers(stage.id, stage.layers)}
              reducedMotion={reduced} values={displayValues}>
              {sheetBase ? <MasterScene scene={sheetBase} values={displayValues} templates={scenes} scrollOffsets={scrollOffsets} />
                : activeContent}
            </MasterTransition>
            </View>
            {sheetTransition && <BottomSheetEntrance key={scene.id} top={renderedScene.layers[0].y}
              viewportHeight={viewportHeight} sceneHeight={scene.height} scrim={scene.background ?? 'transparent'}
              reduced={reduced} transition={sheetTransition}>{activeContent}</BottomSheetEntrance>}
            {timers}
          </View>
        </View>}
      </ScrollView>
    </View>
  </View></MasterReducedMotion.Provider>;
}

const s = StyleSheet.create({
  stage: { flex: 1, backgroundColor: '#fff', overflow: 'hidden' },
  page: { flex: 1 },
  eventNoteInput: {
    position: 'absolute', fontFamily: 'Rubik_400Regular', color: '#263D66',
  },
});
