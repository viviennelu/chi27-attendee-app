import type { MasterBounds, MasterClip, MasterLayer, MasterScroll } from './MasterScene';
import type { InteractiveMasterScene } from './projectVariants';

type Node = MasterBounds & Pick<MasterLayer, 'name' | 'clip' | 'motionKey' | 'scrollId' | 'fontSize' |
  'lineHeight' | 'letterSpacing' | 'radius' | 'strokeWidth' | 'perspective' | 'translateZ'>;
type Placement = { scale: number; dx: number; dy: number; scrollId?: string };
const width = 390, originalHeight = 844;
const unchanged: Placement = { scale: 1, dx: 0, dy: 0 };
const fullPage = (b: MasterBounds) => b.x === 0 && b.y === 0 && b.w === width && b.h === originalHeight;
const shift = (dy: number): Placement => ({ ...unchanged, dy });
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function apply<T extends Node>(node: T, position: Placement, height: number): T {
  const { scale, dx, dy, scrollId } = position;
  function move<B extends MasterBounds>(b: B): B {
    if (fullPage(b)) return { ...b, h: scrollId ? Math.max(height, originalHeight) : height };
    return { ...b, x: b.x * scale + dx, y: b.y * scale + dy, w: b.w * scale, h: b.h * scale };
  }
  const result = move(node);
  if (scrollId) result.scrollId = scrollId;
  if (node.clip) {
    const clip: MasterClip = move(node.clip);
    result.clip = clip.radius === undefined ? clip : { ...clip, radius: clip.radius * scale };
  }
  if (scale !== 1) {
    for (const metric of ['fontSize', 'lineHeight', 'letterSpacing', 'radius', 'strokeWidth', 'perspective', 'translateZ'] as const) {
      if (node[metric] !== undefined) result[metric] = node[metric] * scale;
    }
  }
  return result;
}

/** Keep the whole moving print, its lighting, both faces and touch targets on one coordinate system. */
function artPlacement(height: number, center: number, halfHeight: number, top: number, bottom: number): Placement {
  const cy = center + (height - originalHeight) / 2;
  const scale = clamp(Math.min(cy - top, bottom - cy) / halfHeight, 0.05, 1);
  return { scale, dx: (1 - scale) * width / 2, dy: cy - center * scale };
}

export function adaptPackScene<T extends InteractiveMasterScene>(scene: T, height: number): T | undefined {
  const { name } = scene;
  const summary = name === 'CHI / Pack reveal / State=Summary' || name.includes('Finish from ');
  const choices = name === 'Digital packs · Choose a bundle';
  const opening = /^O\d/.test(name);
  const draw = /^(D\d|Ultra Rare ·|Legendary ·)/.test(name);
  const detail = name.includes('CHI / Card details');
  const packState = name === 'Digital pack · More points needed' || name.startsWith('CHI / Pack states /');
  if (scene.width !== width || scene.height !== originalHeight || !(summary || choices || opening || draw || detail || packState)) return;
  // When the phone rotates, keep type and artwork readable in the host's scrolling stage.
  height = Math.max(560, height);
  if (height === originalHeight) return scene;

  const delta = height - originalHeight;
  const headerShift = clamp(delta * .15, -24, 0);
  // Collapse excess space around the footer first. Keep the final resting button above the safe edge.
  const footerY = (y: number) => y + (delta < 0
    ? delta + Math.min(48, -delta * .3) * clamp((814 - y) / 165, 0, 1)
    : delta * .75);
  const pack = opening || packState;
  const center = pack ? 374 : detail ? 403 : 411.5;
  const art = artPlacement(height, center, pack ? 202 : detail ? 225 : 242,
    (pack ? 123 : 158) + headerShift, footerY(pack ? 624 : detail ? 650 : 662) - 8);

  // Dense collections retain full-size tiles and full-width buttons when browser chrome
  // shortens the viewport. Only the region between the header and footer scrolls.
  const bodyTop = choices ? 223 : 181;
  const bodyBottom = choices ? 655 : 758;
  const footerTop = choices
    ? Math.min(683 + Math.max(0, delta) * .7, height - 74)
    : height - 80;
  const shortList = (summary || choices) && footerTop - 8 < bodyBottom;
  const scrollId = choices ? 'mobile-bundle-options' : 'mobile-pack-summary';
  const viewport: MasterScroll = { id: scrollId, name: choices ? 'Pack choices' : 'Collected cards',
    x: 0, y: bodyTop, w: width, h: Math.max(1, footerTop - bodyTop - 8),
    contentW: width, contentH: bodyBottom - bodyTop, direction: 'VERTICAL' };

  function position(node: Node): Placement {
    if (fullPage(node)) return unchanged;
    if (summary || choices) {
      // The two outgoing card prints in the final swipe retain the same pose as the draw.
      if (summary && /^(Front print|Back print|Contact shadow)$/.test(node.name)) return art;
      if (node.y >= (choices ? 683 : 764)) return shift(footerTop - (choices ? 683 : 764));
      if (node.y >= bodyTop) return shortList ? { ...unchanged, scrollId } : shift(Math.max(0, delta) * .28);
      return unchanged;
    }
    const path = node.motionKey ?? node.name;
    const moving = /Collectible pack|Deck card|Foil body|Tear strip|Opening seam glint|Cobalt bloom|Pack interaction|Resume by touching pack|Perspective\/|Drawing card|Turntable|Light orbit|Luminous field|Foil glint|Foil contact ring|Ambient light|Contact shadow|Next in stack|Front print|Back print|Turn the card|Turn card|Printed face|Card · tap to turn|Tap or drag the card|Exposed deck edge|Tap exposed edge|Awarded print/i.test(path);
    if (moving) return art;
    if (node.y >= 615) return shift(footerY(node.y) - node.y);
    return node.y >= 98 ? shift(headerShift) : unchanged;
  }

  const place = <N extends Node>(node: N) => apply(node, position(node), height);
  return { ...scene, height, layers: scene.layers.map(place), hotspots: scene.hotspots.map(place),
    instances: scene.instances?.map(place), scrolls: shortList ? [...(scene.scrolls ?? []), viewport] : scene.scrolls };
}
