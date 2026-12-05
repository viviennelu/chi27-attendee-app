import type { MasterLayer } from './MasterScene';
import type { InteractiveMasterScene } from './projectVariants';
import type { FigmaAction, FigmaReaction } from './runtime';

export const pickupTicketCode = 'VariableID:335:9635';
type Scene = InteractiveMasterScene & { reactions: readonly FigmaReaction[] };
const activeForReady: Readonly<Record<string, string>> = {
  '328:16109': '328:16111',
  '328:16115': '328:16117',
  '328:16121': '328:16123',
};
const receipts = ['328:16113', '328:16119', '328:16125'];
const handoverLabels = new Set(['VariableID:335:9475', 'VariableID:335:9476', 'VariableID:335:9538']);

// Reserve the same copies as the original Create Ticket action, in the same
// interaction that opens the QR. Revisiting an active ticket bypasses this step.
function prepareGalleryPickup(action: FigmaAction, scenes: Record<string, Scene>): FigmaAction {
  if (action.conditionalBlocks) return {
    ...action, conditionalBlocks: action.conditionalBlocks.map(block => ({
      ...block, actions: block.actions.map(nested => prepareGalleryPickup(nested, scenes)),
    })),
  };
  const ready = action.destinationId;
  if (action.navigation !== 'OVERLAY' || !ready || !activeForReady[ready]) return action;
  const active = activeForReady[ready];
  const create = scenes[ready].hotspots.find(h => h.name === 'Create ticket')
    ?.reactions.find(r => r.trigger?.type === 'ON_CLICK')?.actions;
  if (!create) throw new Error('Missing pickup reservation on ' + ready);
  function openTicket(step: FigmaAction): FigmaAction {
    if (step.navigation === 'CHANGE_TO') return { ...action, destinationId: active };
    if (!step.conditionalBlocks) return step;
    return { ...step, conditionalBlocks: step.conditionalBlocks.map(block => ({
      ...block, actions: block.actions.filter(item => !item.variableId || !handoverLabels.has(item.variableId)).map(openTicket),
    })) };
  }
  return { type: 'CONDITIONAL', conditionalBlocks: [{ actions: create.map(openTicket) }] };
}

function pickupScreen(scene: Scene, booth: readonly MasterLayer[], collected: boolean): Scene {
  const back = scene.hotspots.find(h => h.name === 'Back')!;
  const rect = (id: string, x: number, y: number, w: number, h: number, radius: number): MasterLayer =>
    ({ id, name: id, type: 'rect', x, y, w, h, radius, fill: '#FFFFFF', stroke: '#D5DFED', strokeWidth: 1 });
  const title: MasterLayer = {
    id: 'pickup-title', name: 'Physical pickup', type: 'text', text: 'Physical pickup', x: 76, y: 36,
    w: 280, h: 38, font: 'Rubik', fontWeight: 700, fontSize: 26, color: '#1F2B4A',
  };
  const location = booth.find(l => l.name === 'Location')!;
  const hours = booth.find(l => l.name === 'Hours')!;
  return {
    ...scene, instances: [], scrolls: [], reactions: [],
    layers: [
      ...scene.layers.filter(l => l.name === 'Conference surface'),
      rect('pickup-back-surface', 22, 28, 44, 44, 22),
      { id: 'pickup-back-icon', name: 'Back arrow', type: 'image', asset: 'navigation-back',
        x: 32, y: 38, w: 24, h: 24 },
      title,
      rect('pickup-booth', 24, 106, 342, 85, 18),
      { ...location, id: 'pickup-location', x: 44, y: 125, clip: undefined, instancePath: undefined },
      { ...hours, id: 'pickup-hours', x: 44, y: 153, clip: undefined, instancePath: undefined },
      ...(collected ? [
        { ...title, id: 'pickup-collected', name: 'Collected', text: 'Collected', x: 24, y: 355, w: 342, h: 46, align: 'center' },
        ...scene.layers.filter(l => l.name === 'Complete').map(l =>
          ({ ...l, y: 410, x: 24, w: 342, align: 'center', clip: undefined, instancePath: undefined })),
      ] : [
        { id: 'pickup-ticket-qr', name: 'Pickup QR code', type: 'pickup-qr' as const,
          x: 30, y: 352.5, w: 330, h: 330, bindings: { text: pickupTicketCode } },
      ]),
    ],
    hotspots: [{ ...back, name: 'Back to Gallery', x: 16, y: 22, w: 56, h: 56, clip: undefined, instancePath: undefined }],
  };
}

export function configurePickup(scenes: Record<string, Scene>): void {
  const booth = scenes['328:16115']?.layers;
  if (!booth) return;
  for (const scene of Object.values(scenes)) {
    if (!scene.hotspots.some(h => h.name === 'Pickup')) continue;
    scenes[scene.id] = { ...scene, hotspots: scene.hotspots.map(h => h.name === 'Pickup' ? {
      ...h, reactions: h.reactions.map(r => ({
        ...r, actions: r.actions?.map(a => prepareGalleryPickup(a, scenes)),
      })),
    } : h) };
  }
  for (const id of [...Object.values(activeForReady), ...receipts]) {
    scenes[id] = pickupScreen(scenes[id], booth, receipts.includes(id));
  }
}
