import type { MasterBounds, MasterClip, MasterLayer, MasterScroll } from './MasterScene';
import type { InteractiveMasterScene } from './projectVariants';
import { adaptPackScene } from './packLayout.ts';
import { attendedSessionScene, checkInScene } from './sceneManifest.ts';

type LayoutNode = MasterBounds & {
  name: string; id: string; motionKey?: string; scrollId?: string; clip?: MasterClip;
};
type Placement = { dy?: number; scale?: number; height?: number };
interface Layout { height: number; place: (node: LayoutNode) => Placement }
const still: Placement = {};
const baseHeight = 844;
const baseWidth = 390;
const fullHeight = (n: MasterBounds) => n.y === 0 && n.h === baseHeight;

export function isEventDetailsScene(scene: InteractiveMasterScene): boolean {
  return scene.layers.some(layer => layer.text === 'EVENT DETAILS');
}

function placeBounds(bounds: MasterBounds, { dy = 0, scale = 1, height }: Placement) {
  return {
    x: (bounds.x - baseWidth / 2) * scale + baseWidth / 2, y: bounds.y * scale + dy,
    w: bounds.w * scale, h: height ?? bounds.h * scale,
  };
}

function placeNode<T extends LayoutNode>(node: T, layout: Layout): T {
  const placement = fullHeight(node) ? { height: layout.height } : layout.place(node);
  const { clip } = node;
  const stageClip = clip && fullHeight(clip);
  if (placement === still && !stageClip) return node;
  const result = { ...node, ...placeBounds(node, placement) };
  if (clip) {
    const newClip = stageClip ? { ...clip, h: layout.height }
      : { ...clip, ...placeBounds(clip, { scale: placement.scale, dy: placement.dy }) };
    if (newClip.radius && placement.scale && !stageClip) newClip.radius *= placement.scale;
    result.clip = newClip;
  }
  if (placement.scale !== undefined && placement.scale !== 1) {
    const layer = result as T & MasterLayer;
    for (const key of ['fontSize', 'lineHeight', 'letterSpacing', 'radius', 'strokeWidth', 'perspective', 'translateZ'] as const) {
      if (layer[key] !== undefined) layer[key] *= placement.scale;
    }
    if (layer.bindings?.width) layer.widthScale = (layer.widthScale ?? 1) * placement.scale;
  }
  return result;
}

function homeLayout(h: number): Layout {
  const height = Math.max(566, h);
  const delta = height - baseHeight;
  const topShift = Math.max(-24, Math.min(0, delta * .18));
  // The skyline spans the phone. The avatar, platform and gesture arrow form one
  // illustration in the flexible gap between the schedule and the bottom controls.
  const tighten = Math.min(1, Math.max(0, (756 - height) / 140));
  const footerShift = delta + 18 * tighten;
  const start = 385 + topShift - 30 * tighten, end = 716 + footerShift;
  const scale = Math.min(1, (end - start) / 331);
  const hero = { scale, dy: (start + end) / 2 - (385 + 716) / 2 * scale };
  const waveTop = 590 * scale + hero.dy;
  const skylineDy = 650 * scale + hero.dy - 650;
  return { height, place(node) {
    const path = node.motionKey ?? node.name;
    if (path.startsWith('Continuous Pittsburgh skyline')) return { dy: skylineDy };
    if (path === 'Gold below the bridge') return { dy: skylineDy, height: height - node.y - skylineDy };
    if (path.startsWith('CHI wave footer')) return { dy: waveTop - 590, height: height - waveTop };
    if (/Journey avatar|Journey platform|Visible map gesture arrow/.test(path)) return hero;
    if (path === 'Blue bottom edge') return { dy: delta };
    if (/bottom glass|Unified icon — (?:Friends|QR|Schedule)/.test(path)) return { dy: footerShift };
    if (path.includes('Unified icon — Menu')) return still;
    return { dy: topShift };
  } };
}

function mapLayout(h: number, list: MasterScroll): Layout {
  const height = Math.max(500, h);
  // Keep the route, rooms, arrows and their hotspots in a single map coordinate
  // system. Small displays reserve space for the list; tall displays show more rows.
  const scale = Math.min(1, height / baseHeight);
  const panelTop = 550 * scale;
  const dy = panelTop - 550;
  return { height, place(node) {
    if (node.id === list.id) return { dy, height: height - list.y - dy };
    if (node.scrollId === list.id) return { dy };
    if (node.y === 550 && node.w === baseWidth && node.h === 294) {
      return { dy, height: height - panelTop };
    }
    if (node.y >= 570) return { dy };
    return { scale };
  } };
}

function listLayout(h: number, list: MasterScroll): Layout {
  const bottom = list.y + list.h;
  const height = Math.max(h, baseHeight - list.h + 92);
  const delta = height - baseHeight;
  return { height, place(node) {
    if (node.id === list.id) return { height: list.h + delta };
    if (node.scrollId === list.id) return still;
    return node.y >= bottom - 1 ? { dy: delta } : still;
  } };
}

function scannerLayout(h: number): Layout {
  const height = Math.max(h, 582);
  const delta = height - baseHeight;
  // The scanner's square and instructions share the gap between the tabs and
  // the action buttons. Keep the viewfinder square and the labels readable.
  const shift = delta < 0 ? delta : delta / 2;
  const bottom = 526 + shift;
  const size = Math.min(300, bottom - 174);
  return { height, place(node) {
    if (node.y >= 580) return { dy: delta };
    if (node.name === 'Camera viewfinder') return { scale: size / 300, dy: bottom - node.y * size / 300 - size };
    if (node.y >= 500) return { dy: shift };
    return still;
  } };
}

function venueLayout(scene: InteractiveMasterScene, h: number): Layout {
  const pickupQr = scene.layers.find(layer => layer.type === 'pickup-qr');
  if (pickupQr) {
    const boothBottom = 191;
    const height = Math.max(400, h);
    const size = Math.min(pickupQr.w, height - boothBottom - 32);
    const scale = size / pickupQr.w;
    return { height, place: n => n.id === pickupQr.id
      ? { scale, dy: (height + boothBottom - size) / 2 - pickupQr.y * scale }
      : still };
  }
  if (scene.layers.some(l => l.name === 'Continuous Pittsburgh skyline and arch bridge')) return homeLayout(h);
  if (scene.id === '315:57457') {
    const scale = Math.min(1, h / 380);
    return { height: h, place: node => /add more friends/i.test(node.name)
      ? { scale, dy: h - baseHeight * scale }
      : { scale } };
  }
  if (scene.id === '315:57437') {
    const bottomMargin = h < 700 ? 20 : 44;
    const doneTop = h - bottomMargin - 50;
    return { height: h, place: node => node.name === 'Done' ? { dy: doneTop - 750 }
      : { dy: h < 520 ? -24 : 0 } };
  }
  if (scene.id === attendedSessionScene || scene.id === checkInScene) {
    const scale = Math.min(1, h / baseHeight);
    return { height: h, place: () => ({ scale, dy: (h - baseHeight * scale) / 2 }) };
  }
  if (scene.id === '315:45375') {
    // This intermediate frame is one composed zoom between Home and the map.
    // It must share their viewport throughout the transition.
    const scale = Math.min(1, h / baseHeight);
    return { height: h, place: () => ({ scale, dy: (h - baseHeight * scale) / 2 }) };
  }
  const list = scene.scrolls?.[0];
  if (list?.name === 'Scrollable recommendations') return mapLayout(h, list);
  if (list) return listLayout(h, list);
  if (/^Welcome —/.test(scene.name)) {
    const scale = Math.min(1, h / baseHeight);
    return { height: h, place: n => n.name === 'bubble-text' ? { dy: (h - baseHeight) * .25 }
      : { scale, dy: h - baseHeight * scale } };
  }
  if (scene.id === '315:56181') {
    return { height: h, place: n => n.id === '315:56194' ? { height: Math.max(0, h - n.y - 30) } : still };
  }
  if (scene.layers.some(l => l.name === 'Camera viewfinder')) return scannerLayout(h);
  if (isEventDetailsScene(scene)) {
    const sheet = scene.layers[0];
    const scale = Math.min(1, h / sheet.h);
    const top = sheet.y >= baseHeight ? h : h - sheet.h * scale;
    return { height: h, place: node => node.id === sheet.id
      ? { dy: top - sheet.y, height: sheet.h * scale }
      : { scale, dy: top - sheet.y * scale } };
  }
  if (scene.name.startsWith('Import My Schedule — ')) {
    const height = Math.max(h, 330);
    return { height, place: () => ({ dy: height - baseHeight }) };
  }
  if (/venue overview/i.test(scene.name)) {
    const height = Math.max(490, h), delta = height - baseHeight;
    const twoFloors = scene.name.includes('Shared');
    const top = twoFloors ? 90 : 150, bottom = twoFloors ? 720 : 680;
    const scale = Math.min(1, (bottom - top + delta) / (bottom - top));
    const map = { scale, dy: top * (1 - scale) + Math.max(0, delta / 2) };
    return { height, place: n => {
      if (twoFloors && /^(Floor 0[12] (architectural )?map)/.test(n.motionKey ?? n.name)) return map;
      return n.y >= 715 ? { dy: delta } : n.y >= top ? map : still;
    } };
  }
  if (/^Connection animation/.test(scene.name)) return { height: h, place: () => ({ dy: (h - baseHeight) / 2 }) };
  // Content-heavy forms retain their width and natural reading order and can
  // scroll on short phones. Sparse lists, drawers and backdrops fill the viewport.
  const last = scene.layers.reduce((end, n) => fullHeight(n) ? end : Math.max(end, n.y + n.h), 0);
  const height = Math.max(h, Math.min(baseHeight, last + 14));
  return { height, place: n => n.y >= 730 ? { dy: Math.max(0, height - baseHeight) } : still };
}

/** Reflow a projected phone frame in 390-wide logical units; leave nested templates at their authored size. */
export function adaptMobileScene<T extends InteractiveMasterScene>(scene: T, viewportHeight: number): T {
  if (scene.width !== baseWidth || scene.height !== baseHeight || !(viewportHeight > 0)
    || !Number.isFinite(viewportHeight) || Math.abs(viewportHeight - baseHeight) < .01) return scene;
  const pack = adaptPackScene(scene, viewportHeight);
  if (pack) return pack;
  const layout = venueLayout(scene, viewportHeight);
  return { ...scene, height: layout.height, layers: scene.layers.map(n => placeNode(n, layout)),
    hotspots: scene.hotspots.map(n => placeNode(n, layout)),
    instances: scene.instances?.map(n => placeNode(n, layout)), scrolls: scene.scrolls?.map(n => placeNode(n, layout)) };
}
