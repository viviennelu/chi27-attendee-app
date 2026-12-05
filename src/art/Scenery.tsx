import React from 'react';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { hash } from '../state/profile';

/** Pittsburgh skyline and bridge, from the team's home screen (viewBox 390 × 288). */
export function Skyline({ width }: { width: number }) {
  return (
    <Svg width={width} height={(width * 288) / 390} viewBox="0 0 390 288" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id="skg" x1="0" y1="129" x2="0" y2="256" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#C9C9ED" />
          <Stop offset="1" stopColor="#A0A6D0" />
        </LinearGradient>
      </Defs>
      <Path opacity={0.35} d="M0 160C43.3 120.9 86.7 119.1 130 154.7C173.3 190.2 216.7 184.9 260 138.7C303.3 92.4 346.7 94.2 390 144V288H0Z" fill="#B3B3D5" />
      <Path
        d="M0 256V187.1H18V168.9H37V191.4H48V155.1H70V143.5H82V155.1H94V197.9H108V174.7H128V158H145V174.7H157V194.3H169V147.9H179V137H194V129H207V137H218V147.9H230V185.6H244V162.4H260V139.9H279V162.4H292V194.3H305V168.2H324V153.7H340V168.2H350V188.5H365V147.9H383V188.5H390V256H0Z"
        fill="url(#skg)"
        fillOpacity={0.64}
        stroke="#A1A7CF"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <G fill="none" stroke="#EDB347" strokeLinejoin="round">
        <Path d="M-12 235.7H402M-12 241.1H402" strokeWidth={3} />
        <Path d="M-10 234.7C26.7 179.9 63.3 179.9 100 234.7C163.3 158.6 226.7 158.6 290 234.7C326.7 179.9 363.3 179.9 400 234.7" strokeWidth={5} />
        <Path d="M-10 234.7C26.7 187 63.3 187 100 234.7C163.3 167.1 226.7 167.1 290 234.7C326.7 187 363.3 187 400 234.7" strokeWidth={1.5} />
        <Path
          d="M10 234.7V209.1M30 234.7V193.1M50 234.7V193.1M70 234.7V206.9M120 234.7V213.3M140 234.7V192M160 234.7V176M180 234.7V167.5M195 234.7V164.3M210 234.7V167.5M230 234.7V176M250 234.7V192M270 234.7V213.3M310 234.7V206.9M330 234.7V193.1M350 234.7V193.1M370 234.7V209.1"
          strokeWidth={2.5}
        />
        <Path d="M100 230.4V256M290 230.4V256" strokeWidth={6} />
      </G>
    </Svg>
  );
}

/** The CHI wave (yellow, pink, navy) that anchors the bottom of welcome and home. */
export function FooterWave({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 390 254" preserveAspectRatio="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id="fwg" x1="0" y1="30.7" x2="0" y2="254" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#32679A" />
          <Stop offset="1" stopColor="#203E70" />
        </LinearGradient>
      </Defs>
      <Path d="M0 29.4C43.3 16.9 91.7 22.3 145 45.5C198.3 68.6 280 58.8 390 16V254H0Z" fill="#F5AE25" />
      <Path d="M0 57.5C50 32.5 100 32.1 150 56.1C200 80.2 280 61.5 390 0V254H0Z" fill="#E47CAB" />
      <Path d="M0 81.5C50 55.7 100 53 150 73.5C200 94 280 79.8 390 30.7V254H0Z" fill="url(#fwg)" />
    </Svg>
  );
}

/** Glowing ring platform the robot stands on (viewBox 204 × 72). */
export function Platform({ width }: { width: number }) {
  return (
    <Svg width={width} height={(width * 72) / 204} viewBox="0 0 204 72" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id="plg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#EFECFF" />
          <Stop offset="1" stopColor="#9997DC" />
        </LinearGradient>
      </Defs>
      <Ellipse cx={102} cy={41} rx={94} ry={24} fill="#BEB1FF" opacity={0.35} />
      <G fill="url(#plg)" stroke="#F0F1FF" strokeWidth={1.5}>
        <Ellipse cx={102} cy={39} rx={90} ry={21} />
        <Ellipse cx={102} cy={33} rx={90} ry={21} />
        <Ellipse cx={102} cy={32} rx={72} ry={16} />
        <Ellipse cx={102} cy={32.5} rx={54} ry={11.5} />
      </G>
    </Svg>
  );
}

/** Placeholder QR pattern seeded by the attendee's name and card number. Real QR sharing arrives at CHI. */
export function QrPlaceholder({ seed, size }: { seed: string; size: number }) {
  const ink = '#25366B';
  const cells: React.ReactNode[] = [];
  let x = hash(seed || 'chi');
  for (let i = 0; i < 21; i++)
    for (let j = 0; j < 21; j++) {
      if ((i < 8 && j < 8) || (i < 8 && j > 12) || (i > 12 && j < 8)) continue;
      x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
      x ^= i * 31 + j * 17;
      if (x % 3 === 0) cells.push(<Rect key={`${i}-${j}`} x={j} y={i} width={1} height={1} fill={ink} />);
    }
  const finder = (a: number, b: number) => (
    <G key={`f${a}${b}`}>
      <Rect x={a} y={b} width={7} height={7} fill={ink} />
      <Rect x={a + 1} y={b + 1} width={5} height={5} fill="#fff" />
      <Rect x={a + 2} y={b + 2} width={3} height={3} fill={ink} />
    </G>
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 21 21">
      {cells}
      {finder(0, 0)}
      {finder(14, 0)}
      {finder(0, 14)}
    </Svg>
  );
}
