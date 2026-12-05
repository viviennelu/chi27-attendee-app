import type { MasterLayer } from './MasterScene';
import type { InteractiveMasterScene } from './projectVariants';
import type { FigmaReaction, MasterVariables } from './runtime';
import { homeQuestSheetTransition } from './bottomSheetMotion.ts';

const monday = '315:44860';
const tuesday = '315:57467';
const selectedDayKey = 'homeScheduleDay';
const days = [
  { name: 'Monday', event: '315:55446' },
  { name: 'Tuesday', event: 'event-human-ai-interaction' },
  { name: 'Wednesday', event: '315:55494' },
  { name: 'Thursday', event: '315:55558' },
  { name: 'Friday', event: '315:55590' },
] as const;

type Scene = InteractiveMasterScene & { reactions: readonly FigmaReaction[] };
const left = (index: number) => 106 + index * 47;
const isPicker = (layer: MasterLayer) => layer.motionKey?.startsWith('week-date-picker/');
// Use the category hues from the map recommendations. The label shares the
// bubble's hue in a stronger shade on the white card.
const categoryColors: Record<string, { bubble: string; label: string }> = {
  Paper: { bubble: '#9cbdff', label: '#9dbef9' },
  Poster: { bubble: '#a8d9a8', label: '#32734c' },
  Panel: { bubble: '#ffd970', label: '#8a610d' },
  'Meet-Up': { bubble: '#bd91eb', label: '#7946a6' },
  Demo: { bubble: '#f2ab5e', label: '#a55213' },
};

/** The demo already has two Home layouts. The selected date survives returning to either layout. */
export function populateHomeSchedule<S extends Scene>(scene: S, variables: MasterVariables, scenes: Readonly<Record<string, S>>): S {
  if (scene.id !== monday && scene.id !== tuesday) return scene;
  const saved = variables[selectedDayKey];
  const index = typeof saved === 'number' && Number.isInteger(saved) && days[saved] ? saved
    : scene.id === tuesday || variables['VariableID:328:12218'] === 1 ? 1 : 0;
  const day = days[index], template = scenes[index === 0 ? monday : tuesday];
  const detail = scenes[day.event];
  // Event sheets keep title, format and room together before the presenter and time.
  const fields = detail.layers.flatMap(l => l.text ? [l.text] : []);
  const pos = fields.indexOf('Research image placeholder');
  const [title, format, room, , time] = fields.slice(pos + 1);
  const type = format.split(' · ')[0];
  const palette = categoryColors[type];
  const mondayLabel = scenes[monday].layers.find(l => l.id === '315:45081')!;
  const layers = template.layers.filter(l => !isPicker(l)).map(l => {
    if (l.id === '315:45081' || l.id === '315:57688') {
      return { ...mondayLabel, id: l.id, text: type, w: 110, color: palette?.label ?? mondayLabel.color };
    }
    if ((l.id === '315:45061' || l.id === '315:57668') && palette) return { ...l, fill: palette.bubble };
    if (index < 2) return l;
    switch (l.id) {
      // Two title lines fit above the shared category baseline, with a 2px gap.
      case '315:57670': return { ...l, text: title, x: mondayLabel.x, y: mondayLabel.y - 32, w: 175, h: 30,
        fontSize: 14, lineHeight: 15, verticalAlign: 'center' };
      case '315:57671': return { ...l, text: time.replace(/^Session time: /, ''), w: 70 };
      case '315:57672': return { ...l, text: room, w: 74 };
      default: return l;
    }
  });
  const header = template.layers.find(l => l.motionKey === 'week-date-picker/title')!;
  const label = template.layers.find(l => l.motionKey === 'week-date-picker/day-tue/label')!;
  layers.push({ ...header, x: 24, w: 342, text: day.name + ', May ' + (10 + index) },
    { id: 'home-day-highlight', name: 'Selected day', motionKey: 'Home/Selected day', type: 'day-highlight',
      x: left(index) - 20, y: 126, w: 40, h: 28, fill: '#2D4897' },
    ...days.map(({ name }, i) => ({
      ...label, id: 'home-day-label-' + i, motionKey: 'Home/Day/' + name, text: name.slice(0, 3),
      x: left(i) - 22, y: 126, w: 44, h: 28, verticalAlign: 'center',
      color: i === index ? '#ffffff' : '#2b2b2b', fontWeight: i === index ? 700 : 400,
    })));
  const hotspots = template.hotspots.filter(h => h.name !== 'day-tue').map(h => {
    if (h.id !== '315:45060' && h.id !== '315:57667') return h;
    return { ...h, name: index === 0 ? 'Home suggestion — ' + title : title,
      reactions: [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: day.event,
        navigation: 'OVERLAY', transition: homeQuestSheetTransition }] }] };
  });
  for (const [i, { name }] of days.entries()) {
    hotspots.push({
      id: 'home-day-' + i, name, x: left(i) - 22, y: 118, w: 44, h: 44, selected: i === index,
      reactions: [{ trigger: { type: 'ON_CLICK' }, actions: [
        { type: 'SET_VARIABLE', variableId: selectedDayKey, variableValue: { value: i } },
        // These legacy values select the prototype's Home return path and check-in account.
        { type: 'SET_VARIABLE', variableId: 'VariableID:328:12218', variableValue: { value: i === 0 ? 0 : 1 } },
        { type: 'SET_VARIABLE', variableId: 'VariableID:328:12222', variableValue: { value: i > 0 } },
        { type: 'NODE', navigation: 'SWAP', destinationId: i === 0 ? monday : tuesday },
      ] }],
    });
  }
  return { ...template, id: scene.id, layers, hotspots };
}
