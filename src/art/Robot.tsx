import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { type Accessory, BODY, type BodyColor } from '../data';
import { initials } from '../state/profile';
import { F } from '../theme';
import { robotCanvas, robotCrop } from './robotGeometry';

const O = '#3D3D3D';
const Y = '#FFD65A';
const HEAD = '#FFF9EE';
const BAND =
  'M48.7 74.3C51.7 66.9 56.9 60.5 63.5 56C70.1 51.6 78 49.2 86 49.2C94 49.2 101.9 51.6 108.5 56C115.1 60.5 120.3 66.9 123.3 74.3';

const st = (w = 2.5) => ({ stroke: O, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

/** Native aspect ratio of the robot artwork (viewBox 172 × 243). */
export const ROBOT_RATIO = robotCanvas.h / robotCanvas.w;

type Props = {
  color: BodyColor;
  accessory: Accessory;
  name?: string;
  width: number;
  height?: number;
  cropped?: boolean;
  shadow?: boolean;
};

/** The team's robot mascot, customisable by body colour and accessory, with initials on the chest. */
export default function Robot({ color, accessory, name = '', width, height = width * ROBOT_RATIO, cropped = false, shadow = true }: Props) {
  const b = BODY[color] ?? BODY.navy;
  const light = color === 'yellow' || color === 'pink' || color === 'mint' || color === 'lilac';
  const ini = initials(name);
  const hat = accessory === 'beanie';

  return (
    <Svg
      width={width}
      height={height}
      viewBox={cropped ? `${robotCrop.x} ${robotCrop.y} ${robotCrop.w} ${robotCrop.h}` : `0 0 ${robotCanvas.w} ${robotCanvas.h}`}
      preserveAspectRatio="none"
      accessibilityRole="image"
      accessibilityLabel={`Robot avatar${ini ? ' with initials ' + ini : ''}`}
    >
      {shadow && <Ellipse cx={86} cy={230.1} rx={43} ry={8.6} fill="#000" fillOpacity={0.12} />}
      <Rect x={68.8} y={174.4} width={12.9} height={48.6} rx={6.45} fill={b} {...st()} />
      <Rect x={90.3} y={174.4} width={12.9} height={48.6} rx={6.45} fill={b} {...st()} />
      <Ellipse cx={71.7} cy={225.8} rx={11.5} ry={5.7} fill={Y} {...st()} />
      <Ellipse cx={100.3} cy={225.8} rx={11.5} ry={5.7} fill={Y} {...st()} />
      <Path d="M61.6 140.1L40.1 168.7M110.4 140.1L131.9 168.7" fill="none" {...st(8)} />
      <Path d="M61.6 140.1L40.1 168.7M110.4 140.1L131.9 168.7" fill="none" stroke="#FFE7A0" strokeWidth={4.5} strokeLinecap="round" />
      <Rect x={60.2} y={125.8} width={51.6} height={60} rx={20} fill={b} {...st()} />
      {!!ini && (
        <SvgText x={86} y={161} textAnchor="middle" fontFamily={F.display} fontWeight="700" fontSize={14} fill={light ? '#25366B' : '#fff'}>
          {ini}
        </SvgText>
      )}
      {!hat && (
        <G>
          <Path d="M60.2 58.6L44.4 24.3M111.8 58.6L127.6 24.3" fill="none" {...st()} />
          <Circle cx={42.3} cy={18.6} r={7.2} fill={Y} {...st()} />
          <Circle cx={129.7} cy={18.6} r={7.2} fill={Y} {...st()} />
          <Path d="M86 20V14.3" {...st(2)} />
          <Circle cx={86} cy={12.9} r={2.3} fill={O} />
          <Rect x={77.4} y={20} width={17.2} height={12.9} rx={3.6} fill={HEAD} {...st(2)} />
          <Circle cx={82.3} cy={26.4} r={1.6} fill={O} />
          <Circle cx={89.7} cy={26.4} r={1.6} fill={O} />
          <Rect x={74.5} y={32.9} width={22.9} height={14.3} rx={4.3} fill={HEAD} {...st(2)} />
          <Rect x={76.7} y={45.7} width={7.2} height={7.1} rx={2.1} fill={Y} {...st(2)} />
          <Rect x={88.2} y={45.7} width={7.2} height={7.1} rx={2.1} fill={Y} {...st(2)} />
        </G>
      )}
      <Circle cx={86} cy={88.6} r={37.3} fill={HEAD} {...st()} />
      <Circle cx={73.1} cy={91.5} r={3.7} fill={O} />
      <Circle cx={98.9} cy={91.5} r={3.7} fill={O} />
      <Path d="M74.5 102.9C82.2 109.6 89.8 109.6 97.5 102.9" fill="none" {...st()} />
      {accessory === 'headphones' && (
        <G>
          <Rect x={40.1} y={77.2} width={12.9} height={18.6} rx={5} fill={b} {...st()} />
          <Rect x={119} y={77.2} width={12.9} height={18.6} rx={5} fill={b} {...st()} />
          <Path d={BAND} fill="none" {...st(8)} />
          <Path d={BAND} fill="none" stroke={b} strokeWidth={4} strokeLinecap="round" />
        </G>
      )}
      {accessory === 'glasses' && (
        <G>
          <Circle cx={73.1} cy={91.5} r={8.5} fill="rgba(255,255,255,0.35)" {...st()} />
          <Circle cx={98.9} cy={91.5} r={8.5} fill="rgba(255,255,255,0.35)" {...st()} />
          <Path d="M81.6 91.5h8.8" {...st()} />
        </G>
      )}
      {hat && (
        <G>
          <Path d="M48.2 80a37.8 36 0 0 1 75.6 0z" fill="#EC81AA" {...st()} />
          <Path d="M46.5 80h79" {...st(7)} />
          <Path d="M46.5 80h79" stroke="#F7BCD3" strokeWidth={3.5} strokeLinecap="round" />
          <Circle cx={86} cy={42} r={7} fill={Y} {...st()} />
        </G>
      )}
    </Svg>
  );
}
