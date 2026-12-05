import type { MasterBounds, MasterClip, MasterLayer, MasterScroll } from './MasterScene';
import type { InteractiveMasterScene } from './projectVariants';

type Node = MasterBounds & Pick<MasterLayer, 'name' | 'clip' | 'motionKey' | 'scrollId' | 'fontSize' |
  'lineHeight' | 'letterSpacing' | 'radius' | 'strokeWidth' | 'perspective' | 'translateZ'>;
type Placement = { scale: number; dx: number; dy: number; scrollId?: string };
const width = 390, originalHeight = 844;
export const bundleChoiceSceneId = '335:9526';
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

/** The same three offers stay on screen while browser chrome or orientation changes. */
function fitBundleChoices<T extends InteractiveMasterScene>(scene: T, height: number): T {
  if (height === originalHeight) return scene;
  const landscape = height < 500;
  // In landscape, three columns make use of the width. Shrink the whole composition
  // only when the usable height is smaller than its header, choices and footer.
  const scale = landscape ? Math.min(1, height / 270) : 1;
  const available = height / scale;
  const delta = Math.max(0, available - originalHeight);
  const footer = landscape ? available - 46 : Math.min(683 + delta * .7, available - 64);
  const gap = clamp(8 + (available - 500) * .06, 8, 18);
  const footerGap = clamp(12 + (available - 510) * .1, 12, 36);
  const top = landscape ? 124 + (available - 270) * .2 : 233 + delta * .28;
  const row = landscape ? Math.min(138, footer - 8 - top)
    : Math.min(126, (footer - footerGap - top - 2 * gap) / 3);

  function place<N extends Node>(node: N): N {
    if (fullPage(node)) return { ...node, h: height };
    const path = node.motionKey ?? node.name;
    const choice = /^Bundle choice · ([123])(?:\/(.*))?$/.exec(path);
    let frame: Partial<MasterLayer> = {};
    if (choice) {
      const index = Number(choice[1]) - 1, part = choice[2];
      if (landscape) {
        const x = 16 + index * 122, w = 114;
        if (!part) frame = { x, y: top, w, h: row };
        else if (part === 'Quantity') frame = { x, y: top + row * .06, w, h: 22, fontSize: 17, align: 'center' };
        else if (part === 'Contents') frame = { x, y: top + row * .30, w, h: 17, align: 'center' };
        else if (part === 'Cost') frame = { x, y: top + row * .51, w, h: 21, fontSize: 16, align: 'center' };
        else frame = { x: x + (w - node.w) / 2, y: top + row - 23, h: 19 };
      } else {
        const y = top + index * (row + gap);
        const first = Math.min(27, (row - 49) / 2);
        const second = Math.min(69, row - 28);
        if (!part) frame = { y, h: row };
        else if (part === 'Quantity' || part === 'Cost') frame = { y: y + first };
        else frame = { y: y + second + (part === 'Contents' ? 1 : 0) };
      }
    } else if (path === 'Keep saving' || path === 'Keep saving/Label') {
      frame = path === 'Keep saving' ? { y: footer, h: landscape ? 40 : 50 }
        : { y: footer + (landscape ? 10 : 15) };
    } else if (landscape) {
      switch (path) {
        case 'Edition • CHI 2027': frame = { y: 3 }; break;
        case 'Screen title': frame = { y: 18, h: 28, fontSize: 23, lineHeight: 28 }; break;
        case 'Back': frame = { y: 1 }; break;
        case 'Back/Label': frame = { y: 13 }; break;
        case 'Balance · home glass': frame = { y: 46, h: 66 }; break;
        case 'Balance heading': frame = { y: 54, h: 16, fontSize: 12 }; break;
        case 'Wallet · available points': frame = { y: 70, h: 25, fontSize: 21 }; break;
        case 'Cards per pack': frame = { y: 56, h: 21, fontSize: 17 }; break;
        case 'Per pack': frame = { y: 77, h: 15 }; break;
        case 'Payment timing': frame = { y: 101, h: 20 }; break;
      }
    }
    const fitted = { ...node, ...frame };
    // The exported Select and Locked labels clip to their own pill rectangles.
    if (node.clip) fitted.clip = { ...node.clip, x: fitted.x, y: fitted.y, w: fitted.w, h: fitted.h };
    return apply(fitted, { scale, dx: width * (1 - scale) / 2, dy: 0 }, height);
  }
  return { ...scene, height, layers: scene.layers.map(place), hotspots: scene.hotspots.map(place),
    instances: scene.instances?.map(place) };
}

export function adaptPackScene<T extends InteractiveMasterScene>(scene: T, height: number): T | undefined {
  const { name } = scene;
  const summary = name === 'CHI / Pack reveal / State=Summary' || name.includes('Finish from ');
  if (scene.id === bundleChoiceSceneId) return fitBundleChoices(scene, height);
  const opening = /^O\d/.test(name);
  const draw = /^(D\d|Ultra Rare ·|Legendary ·)/.test(name);
  const detail = name.includes('CHI / Card details');
  const packState = name === 'Digital pack · More points needed' || name.startsWith('CHI / Pack states /');
  if (scene.width !== width || scene.height !== originalHeight || !(summary || opening || draw || detail || packState)) return;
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
  const bodyTop = 181, bodyBottom = 758;
  const footerTop = height - 80;
  const shortList = summary && footerTop - 8 < bodyBottom;
  const scrollId = 'mobile-pack-summary';
  const viewport: MasterScroll = { id: scrollId, name: 'Collected cards',
    x: 0, y: bodyTop, w: width, h: Math.max(1, footerTop - bodyTop - 8),
    contentW: width, contentH: bodyBottom - bodyTop, direction: 'VERTICAL' };

  function position(node: Node): Placement {
    if (fullPage(node)) return unchanged;
    if (summary) {
      // The two outgoing card prints in the final swipe retain the same pose as the draw.
      if (/^(Front print|Back print|Contact shadow)$/.test(node.name)) return art;
      if (node.y >= 764) return shift(footerTop - 764);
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
