import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'check' | 'left' | 'right' | 'search' | 'building' | 'warn' | 'plus' | 'pen' | 'down' | 'x' | 'spark'
  | 'menu' | 'qr' | 'calendar' | 'people' | 'cards';

type Props = { name: IconName; size?: number; color?: string };

/** Line icons used across the app (24 × 24 grid, stroke style). */
export default function Icon({ name, size = 20, color = 'currentColor' }: Props) {
  const s = { stroke: color, fill: 'none' as const, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  let body: React.ReactNode;
  switch (name) {
    case 'check': body = <Path d="M5 12.5l4.5 4.5L19 7.5" {...s} strokeWidth={3} />; break;
    case 'left': body = <Path d="M15 5l-7 7 7 7" {...s} strokeWidth={2.4} />; break;
    case 'right': body = <Path d="M5 12h14M13 6l6 6-6 6" {...s} strokeWidth={2.4} />; break;
    case 'search': body = <><Circle cx={11} cy={11} r={6.5} {...s} strokeWidth={2.2} /><Path d="M16 16l4.5 4.5" {...s} strokeWidth={2.2} /></>; break;
    case 'building': body = <Path d="M4 21V6l8-3 8 3v15M4 21h16M9 21v-4h6v4M8 9h.01M12 9h.01M16 9h.01M8 13h.01M12 13h.01M16 13h.01" {...s} strokeWidth={2} />; break;
    case 'warn': body = <><Circle cx={12} cy={12} r={9} {...s} strokeWidth={2.4} /><Path d="M12 7.5v5.5M12 16.5h.01" {...s} strokeWidth={2.4} /></>; break;
    case 'plus': body = <Path d="M12 5v14M5 12h14" {...s} strokeWidth={2.4} />; break;
    case 'pen': body = <Path d="M4 20h4L19 9l-4-4L4 16v4z" {...s} strokeWidth={2.2} />; break;
    case 'down': body = <Path d="M6 9l6 6 6-6" {...s} strokeWidth={2.4} />; break;
    case 'x': body = <Path d="M6 6l12 12M18 6L6 18" {...s} strokeWidth={2.4} />; break;
    case 'spark': body = <><Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" {...s} strokeWidth={2} /><Path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" {...s} strokeWidth={2} /></>; break;
    case 'menu': body = <Path d="M5 7h14M5 12h14M5 17h14" {...s} strokeWidth={2.2} />; break;
    case 'qr': body = <><Rect x={4} y={4} width={6} height={6} rx={1} {...s} strokeWidth={2} /><Rect x={14} y={4} width={6} height={6} rx={1} {...s} strokeWidth={2} /><Rect x={4} y={14} width={6} height={6} rx={1} {...s} strokeWidth={2} /><Path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" {...s} strokeWidth={2} /></>; break;
    case 'calendar': body = <><Rect x={4} y={5} width={16} height={15} rx={3} {...s} strokeWidth={2} /><Path d="M8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 17h2" {...s} strokeWidth={2} /></>; break;
    case 'people': body = <><Circle cx={9} cy={8} r={3.2} {...s} strokeWidth={2} /><Circle cx={16.5} cy={9} r={2.6} {...s} strokeWidth={2} /><Path d="M3.5 19c.6-3.4 2.8-5 5.5-5s4.9 1.6 5.5 5M14.5 14.2c3 0 5 1.6 5.6 4.8" {...s} strokeWidth={2} /></>; break;
    case 'cards': body = <><Rect x={8} y={5} width={11} height={15} rx={2} {...s} strokeWidth={2} /><Path d="M8 7.5 5.6 8.3a1.5 1.5 0 0 0-1 1.9l3 8.8" {...s} strokeWidth={2} /></>; break;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {body}
    </Svg>
  );
}
