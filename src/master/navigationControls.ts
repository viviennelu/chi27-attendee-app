import type { MasterBounds, MasterLayer } from './MasterScene';
import type { InteractiveMasterScene, MasterHotspot } from './projectVariants';

const ink = '#29407A';
const arrow = 'M19 12H5m6.5-6.5L5 12l6.5 6.5';
const cross = 'M6 6l12 12M18 6L6 18';

function symbol(path: string, color = ink, withSurface = false) {
  const size = withSurface ? 40 : 24;
  const surface = withSurface ? '<circle cx="20" cy="20" r="19.25" fill="#FFFFFF" stroke="#D5DFED" stroke-width="1.5"/>' : '';
  const move = withSurface ? ' transform="translate(8 8)"' : '';
  return { xml: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${surface}<path d="${path}"${move} fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>` };
}

export const navigationVectorIcons = {
  'navigation-back': symbol(arrow),
  'navigation-back-on-blue': symbol(arrow, '#FFFFFF'),
  'navigation-back-button': symbol(arrow, ink, true),
  'navigation-dismiss-button': symbol(cross, ink, true),
};

const controlText = /^(?:‹(?:\s*Home)?|×|Back|Close|(?:Back|Return) to (?:gallery|pack)|Go to Gallery)$/i;
const controlName = /^(?:‹|×|Back(?: to Home)?|Close(?: card| bottom)?|Exit(?: to home)?|Save and close|Return gallery|Go to Gallery)$/i;

function within(box: MasterBounds, x: number, y: number) {
  return box.x <= x && x <= box.x + box.w && box.y <= y && y <= box.y + box.h;
}

function destination(scene: InteractiveMasterScene, label: string, target: string) {
  if (target === 'Save and close') return 'Save and close pack';
  if (target === 'Close card') return 'Close card details';
  if (target === 'Exit' || target === 'Exit to home') return 'Close pack and return home';
  if (scene.name === 'Draw probabilities') return target === 'Close' ? 'Close draw probabilities' : 'Return to pack';
  if (/gallery/i.test(label)) return 'Return to gallery';
  if (/home/i.test(label) || scene.name.includes('Gallery') || scene.name.includes('Empty collection')
      || scene.name.startsWith('My Schedule') || scene.id === '315:56181') return 'Back to home';
  if (scene.name.includes('bundle') || scene.layers.some(l => l.text === 'Collection ticket' || l.text === 'Physical pickup')) return 'Back to gallery';
  if (label === '×') return /Import My Schedule/.test(scene.name) ? 'Close schedule import' : 'Close event details';
  if (scene.id === '315:57340' || scene.id === '315:50844' || scene.id === 'attended-session-notes') return 'Back to schedule';
  return 'Go back';
}

// Apply after mobile reflow and instance projection. A short phone can scale
// an entire event sheet; its final touch target still needs a full 44 points.
export function withNavigationControls<T extends InteractiveMasterScene>(scene: T, scale = 1): T {
  const labels = scene.layers.filter(l => l.type === 'text' && controlText.test(l.text ?? ''));
  if (!labels.length) return scene;
  const candidates = scene.hotspots.filter(h => controlName.test(h.name));
  const visuals = new Map<string, MasterLayer[]>();
  const targets = new Map<string, MasterHotspot>();
  const surfaces = new Set<string>();
  const targetSize = scale > 0 ? Math.max(44, 44 / scale) : 44;
  const nextPack = scene.layers.find(l => l.type === 'rect' && l.name === 'Open next prepaid pack');
  if (nextPack) {
    // The original action and plate share a visibility binding. Keep the label
    // in that same state when the last prepaid pack is used.
    visuals.set(nextPack.id, [nextPack, { ...nextPack, id: nextPack.id + '/label', name: 'Next pack label',
      motionKey: nextPack.motionKey + '/Label', type: 'text', text: 'Next pack', font: 'Rubik',
      fontSize: 15, fontWeight: 600, color: ink, align: 'center', verticalAlign: 'center' }]);
  }

  for (const label of labels) {
    const copy = label.text!;
    const path = label.motionKey ?? label.name;
    const parent = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    const hit = candidates.find(h => h.id === label.id || h.motionKey === path || (parent && h.motionKey === parent))
      ?? candidates.find(h => within(h, label.x + label.w / 2, label.y + label.h / 2));
    const box = hit ?? label;
    const cy = box.y + box.h / 2;
    const summary = copy === 'Go to Gallery';
    const inHeader = cy < scene.height / 2;
    const wideHeader = box.w > 100 && inHeader;
    const rightHeader = box.w > 64 && box.x > scene.width / 2 && inHeader;
    const cx = wideHeader ? box.x + 16 : rightHeader ? box.x + box.w - 22 : box.x + box.w / 2;
    const close = inHeader ? cx > scene.width / 2 : copy === '×' || copy === 'Close';

    const icon: MasterLayer = { ...label, type: 'image', text: undefined, bindings: undefined,
      name: summary ? 'Gallery arrow' : close ? 'Dismiss icon' : 'Back arrow',
      asset: summary ? 'navigation-back-on-blue' : close ? 'navigation-dismiss-button' : 'navigation-back-button',
      clip: undefined, x: cx - (summary ? 43 : 20), y: cy - (summary ? 12 : 20),
      w: summary ? 24 : 40, h: summary ? 24 : 40 };
    if (summary) {
      visuals.set(label.id, [{ ...icon, id: label.id + '/arrow', motionKey: path + '/arrow' },
        { ...label, text: 'Gallery', align: 'left', x: cx - 11, w: 76 }]);
    } else {
      visuals.set(label.id, [icon]);
      // Some Figma instances export a separate glossy plate, others only a
      // label. Replace exactly the plate belonging to this control.
      for (const l of scene.layers) {
        if ((l.type === 'rect' || l.type === 'image') && (l.id === hit?.id || (parent && l.motionKey === parent))) surfaces.add(l.id);
      }
    }
    if (hit) targets.set(hit.id, { ...hit,
      ...(summary ? {} : { x: Math.max(0, Math.min(scene.width - targetSize, cx - targetSize / 2)),
        y: Math.max(0, cy - targetSize / 2), w: targetSize, h: targetSize, clip: undefined }),
      accessibilityLabel: summary ? 'Go to Gallery' : destination(scene, copy, hit.name),
    });
  }
  return { ...scene, layers: scene.layers.flatMap(l => surfaces.has(l.id) ? [] : (visuals.get(l.id) ?? [l])),
    hotspots: scene.hotspots.map(h => targets.get(h.id) ?? h) };
}
