import type { InteractiveMasterScene, MasterHotspot } from './projectVariants';
import type { MasterLayer } from './MasterScene';
import type { FigmaAction, FigmaReaction, MasterVariables } from './runtime';
import { configurePickup } from './pickup.ts';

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

const pinArtwork = new Set(['a1qdoah7dzi4vf', 'a1q00wk41xbothk']);

// Each exported pin is a bitmap followed by a separate numeral. Keep their
// shared frame as the vector's viewport, so no stationary mask clips a moving pin.
function numberedMarkers(layers: readonly MasterLayer[]): readonly MasterLayer[] {
  const isScheduleBubble = (l: MasterLayer) => l.type === 'rect' && l.name === 'Frame'
    && /^(?:Home suggestion|Scrollable recommendations\/Recommendation )/.test(l.motionKey ?? '');
  if (!layers.some(l => (l.asset && pinArtwork.has(l.asset)) || isScheduleBubble(l))) return layers;
  const result: MasterLayer[] = [];
  for (let i = 0; i < layers.length; i++) {
    const shape = layers[i], label = layers[i + 1];
    const parent = shape.motionKey?.replace(/\/Vector$/, '');
    if (isScheduleBubble(shape) && label?.type === 'text' && /^\d+$/.test(label.text ?? '')
        && label.motionKey === shape.motionKey + '/' + label.text) {
      result.push({ ...shape, type: 'schedule-bubble', text: label.text, color: label.color });
      i++;
    } else if (shape.asset && pinArtwork.has(shape.asset) && shape.clip && label?.type === 'text' &&
        label.text && label.color && label.motionKey === parent + '/' + label.text) {
      const { x, y, w, h } = shape.clip;
      const name = parent + '/' + label.text;
      result.push({ id: shape.id, type: 'map-pin', name, motionKey: name, text: label.text, color: label.color, x, y, w, h });
      i++;
    } else {
      result.push(shape);
    }
  }
  return result;
}

const drawerLinks = [
  { layerId: '315:45598', name: 'My Cards', destinationId: '328:15712' },
  { layerId: '315:45600', name: 'Profile', destinationId: '315:56181' },
  { layerId: '315:45602', name: 'Settings', destinationId: 'settings' },
];

const settingsScene: HydratedScene = {
  id: 'settings', name: 'Settings', width: 390, height: 844, background: '#F3F7FF',
  layers: [
    { id: 'settings-back-label', name: 'Back', type: 'text', text: '‹', x: 24, y: 38, w: 40, h: 44,
      font: 'Rubik', fontSize: 34, color: '#283D66' },
    { id: 'settings-title', name: 'Settings', type: 'text', text: 'Settings', x: 68, y: 45, w: 298, h: 38,
      font: 'Rubik', fontSize: 28, fontWeight: 700, color: '#283D66' },
    { id: 'settings-restart-help', name: 'Restart help', type: 'text', x: 24, y: 110, w: 342, h: 52,
      text: 'Start over with a new survey and attendee profile.', font: 'Rubik', fontSize: 16, color: '#283D66' },
    { id: 'settings-restart-background', name: 'Restart button', type: 'rect', x: 24, y: 174, w: 342, h: 54,
      fill: '#30458E', radius: 27 },
    { id: 'settings-restart-label', name: 'Restart Experience', type: 'text', text: 'Restart Experience',
      x: 24, y: 174, w: 342, h: 54, font: 'Rubik', fontSize: 16, fontWeight: 600,
      align: 'center', verticalAlign: 'center', color: '#FFFFFF' },
  ],
  hotspots: [
    { id: 'settings-back', name: 'Back', x: 16, y: 36, w: 48, h: 48,
      reactions: [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }] },
    { id: 'settings-restart', name: 'Restart Experience', x: 24, y: 174, w: 342, h: 54,
      reactions: [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'RESTART_EXPERIENCE' }] }] },
  ],
  reactions: [],
};

const scheduleScene = '315:45619';
export const checkInScene = '315:57340';
export const attendedSessionScene = 'attended-session-notes';
const eventCheckInFlag = 'VariableID:328:12223';
const checkedInTitle = 'checkedInSessionTitle';
const checkedInRoom = 'checkedInSessionRoom';
const checkedInTime = 'checkedInSessionTime';
const attendancePrefix = 'attendedSession/';
const demoSession = { title: 'Animals & Nature', room: 'Exhibit Hall · Room 01', time: '' };
export const eventNoteFields = [
  { boxId: '315:57352', placeholderId: '315:57353', key: 'eventCheckInNotes', label: 'My event notes', placeholder: 'Capture a takeaway…' },
  { boxId: '315:57355', placeholderId: '315:57356', key: 'eventCheckInQuestions', label: 'Questions for the presenter', placeholder: 'What would you like to ask?' },
] as const;
const scheduleTitle = 'savedSessionTitle';
const scheduleRoom = 'savedSessionRoom';
const scheduleTime = 'savedSessionTime';
const savedSessionPrefix = 'savedSession/';
const savedButtonPrefix = 'savedSessionButton/';
const tuesdayEventId = 'event-human-ai-interaction';

function tuesdayEventScene(scenes: PackedMasterManifest['scenes']): PackedScene {
  const template = scenes['315:55446'];
  const home = scenes['315:57467'];
  const homeText = (id: string) => home.layers.find(layer => layer.id === id)?.text;
  const title = homeText('315:57670') ?? 'Human–AI Interaction';
  const replacements: Readonly<Record<string, string>> = {
    '315:55453': title,
    '315:55455': homeText('315:57688') ?? 'Poster',
    '315:55456': homeText('315:57672') ?? 'Exhibit Hall',
    '315:55458': 'Session time: ' + (homeText('315:57671') ?? '10:15 AM'),
    '315:55459': 'Session details to be confirmed.',
  };
  return {
    ...template, id: tuesdayEventId, name: 'Event sheet — ' + title,
    layers: template.layers.map(layer => {
      if (layer.id === '315:55454') return { ...layer, fill: '#c2ebc9' };
      return replacements[layer.id] ? { ...layer, text: replacements[layer.id] } : layer;
    }),
  };
}

const eastMapScenes = new Set(['315:45693', '315:50640', '315:51063']);
const eastMapLabelWidths: Readonly<Record<string, number>> = {
  'Room 308': 132,
  'Room 307': 126,
  'Room 305': 82,
  'Room 301': 112,
  'Spirit of Pittsburgh Ballroom': 167,
  Restrooms: 82,
};

export function scheduleDisplayValues(variables: MasterVariables): MasterVariables {
  const sessions = savedSessions(variables);
  return sessions.length ? {
    ...variables,
    ...Object.fromEntries(sessions.map(({ title }) => [savedButtonPrefix + title, '✓ Added to Schedule'])),
  } : variables;
}

function savedSessions(variables: MasterVariables) {
  const sessions = new Map<string, { title: string; room: string; time: string }>();
  const legacyTitle = variables[scheduleTitle];
  const legacyRoom = variables[scheduleRoom];
  const legacyTime = variables[scheduleTime];
  if (typeof legacyTitle === 'string' && typeof legacyRoom === 'string' && typeof legacyTime === 'string') {
    sessions.set(legacyTitle, { title: legacyTitle, room: legacyRoom, time: legacyTime });
  }
  for (const [key, value] of Object.entries(variables)) {
    if (!key.startsWith(savedSessionPrefix) || typeof value !== 'string') continue;
    const [room, time] = value.split('\n');
    if (!room || !time) continue;
    const title = key.slice(savedSessionPrefix.length);
    sessions.set(title, { title, room, time });
  }
  return [...sessions.values()];
}

export function withScheduledCheckIn(actions: readonly FigmaAction[], variables: MasterVariables): readonly FigmaAction[] {
  if (!actions.some(action => action.destinationId === checkInScene)) return actions;
  const saved = savedSessions(variables);
  const attended = attendedSessions(variables);
  const session = saved.find(item => !attended.some(entry => entry.title === item.title)) ?? saved[0] ?? demoSession;
  return [
    ...eventNoteFields.flatMap(field => {
      const value = variables[field.key];
      const key = eventNoteKey(variables, field.key);
      return attended.length === 1 && typeof variables[attendancePrefix + attended[0].title] !== 'string'
        && typeof value === 'string' && variables[key] === undefined
        ? [{ type: 'SET_VARIABLE', variableId: key, variableValue: { value } }] : [];
    }),
    ...attended.flatMap(item => typeof variables[attendancePrefix + item.title] !== 'string' ? [recordAttendance(item)] : []),
    recordAttendance(session),
    ...selectAttendedSession(session),
    ...actions,
    ...(variables[eventCheckInFlag] === true && !attended.some(item => item.title === session.title)
      ? [{ type: 'SET_VARIABLE', variableId: 'VariableID:328:30214', variableValue: { value: 'Event check-in recorded' } }]
      : []),
  ];
}

function recordAttendance(session: typeof demoSession): FigmaAction {
  return { type: 'SET_VARIABLE', variableId: attendancePrefix + session.title, variableValue: { value: session.room + '\n' + session.time } };
}

function selectAttendedSession(session: typeof demoSession): FigmaAction[] {
  return [
    { type: 'SET_VARIABLE', variableId: checkedInTitle, variableValue: { value: session.title } },
    { type: 'SET_VARIABLE', variableId: checkedInRoom, variableValue: { value: session.room } },
    { type: 'SET_VARIABLE', variableId: checkedInTime, variableValue: { value: session.time } },
  ];
}

export function eventNoteKey(variables: MasterVariables, key: string): string {
  return key + '/' + (variables[checkedInTitle] ?? demoSession.title);
}

export function eventNoteValue(variables: MasterVariables, key: string): string {
  const title = variables[checkedInTitle] ?? demoSession.title;
  const value = variables[eventNoteKey(variables, key)]
    ?? (variables[attendancePrefix + title] === undefined ? variables[key] : undefined);
  return typeof value === 'string' ? value : '';
}

function attendedSessions(variables: MasterVariables) {
  const sessions = Object.entries(variables).flatMap(([key, value]) => {
    if (!key.startsWith(attendancePrefix) || typeof value !== 'string') return [];
    const [room, time = ''] = value.split('\n');
    return [{ title: key.slice(attendancePrefix.length), room, time }];
  });
  if (sessions.length || variables[eventCheckInFlag] !== true) return sessions;
  const title = variables[checkedInTitle], room = variables[checkedInRoom], time = variables[checkedInTime];
  return [typeof title === 'string' && typeof room === 'string' && typeof time === 'string'
    ? { title, room, time } : demoSession];
}

function scheduleDetailId(title: string, room: string, time: string) {
  return 'schedule-detail/' + JSON.stringify([title, room, time]);
}

export function populateSchedule<S extends HydratedScene>(
  scene: S, variables: MasterVariables, scenes: Readonly<Record<string, HydratedScene>>,
): S {
  if (scene.id !== scheduleScene) return scene;
  const attended = scenes[attendedSessionScene] ? attendedSessions(variables) : [];
  const sessions = savedSessions(variables).filter(session => !attended.some(entry => entry.title === session.title));
  const scrollId = 'my-schedule-sessions';
  const scrollTop = 144;
  const isCardLayer = (layer: S['layers'][number]) => layer.y >= 214;
  const cardLayers = scene.layers.filter(isCardLayer);
  const cardHotspots = scene.hotspots.filter(hotspot => hotspot.y >= 214);
  const cardStride = 174;
  const attendedTop = 214 + sessions.length * cardStride;
  const attendedCardTop = (index: number) => attendedTop + 56 + index * 100;
  return {
    ...scene,
    layers: [
      ...scene.layers.filter(layer => !isCardLayer(layer)).map(layer => {
        if (layer.id === '315:45623') return { ...layer, scrollId };
        if (layer.id === '315:45624') return { ...layer, scrollId, text: 'Saved sessions · ' + sessions.length };
        return layer;
      }),
      ...sessions.flatMap(({ title, room, time }, index) => cardLayers.map(layer => ({
        ...layer,
        id: layer.id + '/' + title,
        motionKey: layer.motionKey ? layer.motionKey + '/' + title : undefined,
        scrollId,
        y: layer.y + index * cardStride,
        text: layer.id === '315:45628' ? title : layer.id === '315:45629' ? room : layer.id === '315:45630' ? time : layer.text,
      }))),
      { id: 'attended-bar', name: 'Attended Sessions', scrollId, type: 'rect',
        x: 24, y: attendedTop, w: 342, h: 42, radius: 21, fill: '#D9E9FB' },
      { id: 'attended-heading', name: 'Attended Sessions', scrollId, type: 'text',
        x: 44, y: attendedTop + 10, w: 302, h: 22, text: 'Attended Sessions · ' + attended.length,
        color: '#263D66', font: 'Rubik', fontSize: 16, fontWeight: 500 },
      ...attended.flatMap(({ title, room, time }, index) => [
        { id: 'attended-card/' + title, name: 'Attended event', scrollId, type: 'rect' as const,
          x: 24, y: attendedCardTop(index), w: 342, h: 88, radius: 18, fill: '#FFFFFF' },
        { id: 'attended-title/' + title, name: title, scrollId, type: 'text' as const,
          x: 42, y: attendedCardTop(index) + 10, w: 306, h: 42, text: title,
          color: '#263D66', font: 'Rubik', fontSize: 18, fontWeight: 600 },
        { id: 'attended-subtitle/' + title, name: 'Open notes', scrollId, type: 'text' as const,
          x: 42, y: attendedCardTop(index) + 56, w: 306, h: 22, text: time ? room + ' · ' + time + '  ›' : 'View notes and questions  ›',
          color: '#263D66', font: 'Rubik', fontSize: 14 },
      ]),
    ],
    hotspots: [
      ...scene.hotspots.filter(hotspot => hotspot.y < 214),
      ...sessions.flatMap(({ title, room, time }, index) => {
        const destinationId = scheduleDetailId(title, room, time);
        if (!scenes[destinationId]) return [];
        return cardHotspots.map(hotspot => ({
          ...hotspot, id: hotspot.id + '/' + title, name: title, y: hotspot.y + index * cardStride, scrollId,
          reactions: [{
            trigger: { type: 'ON_CLICK' },
            actions: [{ type: 'NODE', navigation: 'OVERLAY', destinationId }],
          }],
        }));
      }),
      ...attended.map((session, index) => ({
        id: 'attended-card/' + session.title, name: session.title + ', view notes and questions', scrollId,
        x: 24, y: attendedCardTop(index), w: 342, h: 88,
        reactions: [{ trigger: { type: 'ON_CLICK' }, actions: [...selectAttendedSession(session), {
          type: 'NODE', navigation: 'NAVIGATE', destinationId: attendedSessionScene,
        }] }],
      })),
    ],
    scrolls: [{
      id: scrollId, name: 'Schedule sessions', direction: 'VERTICAL', x: 0, y: scrollTop,
      w: scene.width, h: scene.height - scrollTop, contentW: scene.width,
      contentH: attendedTop - scrollTop + 58 + attended.length * 100,
    }],
  };
}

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
  function hydrateOwner<T extends PackedOwner>(owner: T): Omit<T, 'reactions'> & { reactions: FigmaReaction[] } {
    return { ...owner, reactions: owner.reactions.map(index => {
      const reaction = reactions[index];
      if (!reaction) throw new Error(`Missing master reaction ${index}`);
      return reaction;
    }) };
  }

  // Match each 3D back face to its editable print, including the vector type seal.
  // The parent face keeps the flip, perspective and position of the original.
  const cardBacks = new Map<string, string>();
  for (const print of Object.values(manifest.scenes)) {
    if (print.name !== 'Side=Back' || !print.layers.some(l => l.name === 'Type seal')) continue;
    const number = print.layers.find(l => l.name === 'Collection number')?.text?.split(' / ')[0];
    if (number) cardBacks.set('p3d-back-' + number, print.id);
  }
  const scenes: Record<string, HydratedScene> = { [settingsScene.id]: settingsScene };
  for (const [id, scene] of Object.entries({ ...manifest.scenes, [tuesdayEventId]: tuesdayEventScene(manifest.scenes) })) {
    const venueLayers = numberedMarkers(scene.layers).map(layer => {
      const print = layer.asset && cardBacks.get(layer.asset);
      return print ? { ...layer, type: 'ref' as const, ref: print } : layer;
    });
    const [background, ...content] = venueLayers;
    let layers = background?.type === 'rect' && content.some(layer => layer.text === 'EVENT DETAILS')
      ? [{ ...background, squareBottomCorners: true }, ...content]
      : venueLayers;
    if (scene.scrolls?.some(scroll => scroll.name === 'Scrollable recommendations')) {
      layers = layers.map(layer => {
        if (layer.text?.trim() !== 'Pittsburgh Ballroom  ›' || !layer.clip) return layer;
        const width = 144;
        const right = layer.clip.x + layer.clip.w - 12;
        return { ...layer, x: right - width, w: width, align: 'right' };
      });
    }
    if (id === checkInScene) {
      layers = layers.filter(layer => !eventNoteFields.some(field => field.placeholderId === layer.id)).map(layer => {
        if (layer.id === '315:57347') return { ...layer, h: 44, fontSize: 19, bindings: { text: checkedInTitle } };
        if (layer.id === '315:57348') return { ...layer, y: 333, bindings: { text: checkedInRoom } };
        return layer;
      });
    }
    if (/^Home —/.test(scene.name)) {
      layers = layers.flatMap(layer => layer.name === 'CHI wave footer' ? [{
        id: layer.id + '/gold-fill', name: 'Gold below the bridge', type: 'rect' as const,
        x: 0, y: 632, w: scene.width, h: scene.height - 632, fill: '#F5AE25',
      }, layer] : [layer]);
    }
    // Legacy entrance frames also contain the selected weekday behind the robot.
    if (layers.some(layer => layer.asset === 'a1qznprg1t4dwms')) {
      layers = layers.map(layer => layer.asset === 'a1qznprg1t4dwms'
        ? { ...layer, type: 'day-highlight', asset: undefined, fill: '#2D4897' } : layer);
    }
    if (eastMapScenes.has(id)) {
      layers = layers.map(layer => {
        const width = layer.type === 'text' && layer.text ? eastMapLabelWidths[layer.text] : undefined;
        const x = layer.text === 'Spirit of Pittsburgh Ballroom' ? layer.x + 15 : layer.x;
        return width ? { ...layer, x, w: width, h: Math.max(layer.h, 21) } : layer;
      });
    }
    if (scene.layers.some(layer => layer.asset === 'auz91fd1r83nqd')) {
      layers = layers.map(layer => {
        switch (layer.asset) {
          case 'asz2yp414dh69m':
            return { ...layer, asset: 'ag1thdrsa64n3' };
          default:
            return layer.name === '03' && layer.text === '02'
              ? { ...layer, text: '03', color: '#4385ff', w: 24 }
              : layer;
        }
      });
    }
    if (id === scheduleScene) {
      layers = layers.map(layer => {
        switch (layer.id) {
          case '315:45628': return { ...layer, y: 224, h: 42, fontSize: 17 };
          default: return layer;
        }
      });
    }
    const text = layers.flatMap(layer => layer.text ? [layer.text] : []);
    const imageCaption = text.indexOf('Research image placeholder');
    const [title, , room, , time] = imageCaption < 0 ? [] : text.slice(imageCaption + 1);
    if (title) {
      layers = layers.map(layer => layer.text === '＋ Add to Schedule'
        ? { ...layer, bindings: { text: savedButtonPrefix + title } }
        : layer);
    }
    const hotspots: MasterHotspot[] = scene.hotspots.map(hydrateOwner).map(hotspot => {
      if (id === checkInScene && hotspot.name === 'Save & return to schedule') {
        return {
          ...hotspot,
          reactions: hotspot.reactions.map(reaction => ({
            trigger: reaction.trigger,
            actions: [
              ...(reaction.actions ?? (reaction.action ? [reaction.action] : [])),
              { type: 'NODE', navigation: 'SCROLL_TO', destinationId: 'attended-heading' },
            ],
          })),
        };
      }
      if (!title || !room || !time) return hotspot;
      return {
        ...hotspot,
        reactions: hotspot.reactions.map(reaction => {
          const add = reaction.action ?? reaction.actions?.[0];
          if (add?.destinationId !== '315:45573') return reaction;
          return {
            trigger: reaction.trigger,
            actions: [{
              type: 'SET_VARIABLE', variableId: savedSessionPrefix + title,
              variableValue: { value: room + '\n' + time.replace(/^Session time: /, '') },
            }],
          };
        }),
      };
    });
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
    if (background?.type === 'rect' && background.y <= 194 && title && room && time
      && hotspots.some(hotspot => hotspot.name === 'Add button')) {
      const detailId = scheduleDetailId(title, room, time.replace(/^Session time: /, ''));
      const offset = 194 - background.y;
      if (!scenes[detailId] || offset === 0) {
        scenes[detailId] = {
          ...scenes[id], id: detailId, name: 'Event sheet — ' + title, background: '#1420334d',
          layers: layers.map(layer => ({ ...layer, y: layer.y + offset })),
          hotspots: hotspots.map(hotspot => ({
            ...hotspot, y: hotspot.y + offset,
            reactions: hotspot.name === '×'
              ? [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'CLOSE' }] }]
              : hotspot.reactions,
          })),
        };
      }
    }
  }
  const checkIn = scenes[checkInScene];
  if (checkIn) {
    scenes[attendedSessionScene] = {
      ...checkIn, id: attendedSessionScene, name: 'Attended session notes',
      layers: checkIn.layers.flatMap(layer => {
        if (layer.id === '328:30216') return [];
        if (layer.id === '315:57342') return [{ ...layer, text: 'Attended session' }];
        if (layer.id === '315:57345') return [{ ...layer, text: 'Session notes' }];
        return [layer];
      }),
      hotspots: checkIn.hotspots.map(hotspot => ({
        ...hotspot, reactions: [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }],
      })),
    };
  }
  configurePickup(scenes);
  return scenes;
}
