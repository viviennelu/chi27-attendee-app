import { robotCanvas, robotCrop } from '../art/robotGeometry.ts';
import type { Rect } from '../state/store';

export const entranceTiming = { cover: 210, greeting: 590, depart: 1740, done: 2500 };

/** All inputs are window coordinates. Only the source includes the SVG's transparent margins. */
export function entrancePoses(source: Rect | null, home: Rect, viewport: Rect) {
  const local = (r: Rect) => ({ ...r, x: r.x - viewport.x, y: r.y - viewport.y });
  const landing = local(home);
  const h = Math.min(440, viewport.h * .55, viewport.w * 1.08);
  const w = h * robotCrop.w / robotCrop.h;
  const greeting = { x: (viewport.w - w) / 2, y: (viewport.h - h) * .68, w, h };
  let start = greeting;
  if (source && Object.values(source).every(Number.isFinite) && source.w > 0 && source.h > 0) {
    const crop = local({
      x: source.x + source.w * robotCrop.x / robotCanvas.w,
      y: source.y + source.h * robotCrop.y / robotCanvas.h,
      w: source.w * robotCrop.w / robotCanvas.w, h: source.h * robotCrop.h / robotCanvas.h,
    });
    if (crop.x + crop.w > 0 && crop.x < viewport.w && crop.y + crop.h > 0 && crop.y < viewport.h) start = crop;
  }
  return { start, greeting, landing };
}

// Smoothstep has zero speed at both ends. A single sampled curve drives all four
// transform channels on the compositor and native driver, including the pause for reading.
function travel(from: number, to: number, landing: boolean) {
  return Array.from({ length: 17 }, (_, i) => {
    const t = i / 16, eased = t * t * (3 - 2 * t);
    return { at: (from + t * (to - from)) / entranceTiming.done, fraction: eased, landing };
  });
}
export const entrancePath = [
  ...travel(0, entranceTiming.greeting, false),
  ...travel(entranceTiming.depart, entranceTiming.done, true),
];

export function entranceTransforms(poses: ReturnType<typeof entrancePoses>) {
  const { start, greeting, landing } = poses;
  const transform = (r: Rect) => ({
    x: r.x + r.w / 2 - greeting.x - greeting.w / 2,
    y: r.y + r.h / 2 - greeting.y - greeting.h / 2,
    sx: r.w / greeting.w, sy: r.h / greeting.h,
  });
  const card = transform(start), end = transform(landing);
  return entrancePath.map(({ at, fraction, landing: arriving }) => {
    const target = arriving ? end : card, weight = arriving ? fraction : 1 - fraction;
    return { offset: at, x: target.x * weight, y: target.y * weight,
      sx: 1 + (target.sx - 1) * weight, sy: 1 + (target.sy - 1) * weight };
  });
}

type Keys = ReturnType<typeof entranceTransforms>;
export type EntranceTrack = { keys: Keys; base: Rect };

function sample(keys: Keys, offset: number) {
  const i = keys.findIndex(key => key.offset >= offset);
  if (i <= 0) return i === 0 ? keys[0] : keys[keys.length - 1];
  const a = keys[i - 1], b = keys[i], fraction = (offset - a.offset) / (b.offset - a.offset);
  const mix = (start: number, end: number) => start + (end - start) * fraction;
  return { offset, x: mix(a.x, b.x), y: mix(a.y, b.y), sx: mix(a.sx, b.sx), sy: mix(a.sy, b.sy) };
}

// A phone can resize its viewport as its browser bars collapse. Keep the last
// painted window position and blend into the resized path over the next 160 ms.
export function retargetEntrance(previous: EntranceTrack, next: EntranceTrack, elapsed: number) {
  const offset = elapsed / entranceTiming.done;
  if (offset <= 0 || offset >= 1) return next.keys;
  const old = sample(previous.keys, offset), a = previous.base, b = next.base;
  const current = { offset,
    x: a.x + a.w / 2 + old.x - b.x - b.w / 2, y: a.y + a.h / 2 + old.y - b.y - b.h / 2,
    sx: old.sx * a.w / b.w, sy: old.sy * a.h / b.h,
  };
  const resume = Math.min(1, offset + 160 / entranceTiming.done);
  return [...next.keys.filter(key => key.offset < offset), current, { ...sample(next.keys, resume), offset: resume },
    ...next.keys.filter(key => key.offset > resume)];
}
