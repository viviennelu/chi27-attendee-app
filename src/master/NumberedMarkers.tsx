import React from 'react';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

// Original Figma outline in its 39 × 51 export coordinate system.
const pinOutline = 'M19.5 47.5C14.5 38.5 1.5 28.5 1.5 19.5C1.5 17.1362 1.96558 14.7956 2.87017 12.6117C3.77475 10.4278 5.10062 8.44353 6.77208 6.77208C8.44353 5.10062 10.4278 3.77475 12.6117 2.87017C14.7956 1.96558 17.1362 1.5 19.5 1.5C21.8638 1.5 24.2044 1.96558 26.3883 2.87017C28.5722 3.77475 30.5565 5.10062 32.2279 6.77208C33.8994 8.44353 35.2253 10.4278 36.1298 12.6117C37.0344 14.7956 37.5 17.1362 37.5 19.5C37.5 28.5 24.5 38.5 19.5 47.5Z';

// Rubik Bold outlines in the font's original 1,000 units per em. Keeping the
// digits inside the SVG makes the complete pin scale and animate as one mark.
const digits: Record<string, { advance: number; path: string }> = {
  '0': { advance: 680, path: 'M339 10Q267 10 214.5 -10.5 162 -31 127 -67 92 -103 74 -151 56 -199 53 -254 52 -281 51.5 -315.5 51 -350 51.5 -385.5 52 -421 53 -449 56 -504 74.5 -551.5 93 -599 128.5 -634.5 164 -670 216.5 -690 269 -710 339 -710 410 -710 462.5 -690 515 -670 550 -634.5 585 -599 604 -551.5 623 -504 626 -449 627 -421 627.5 -385.5 628 -350 627.5 -315.5 627 -281 626 -254 623 -199 604.5 -151 586 -103 551.5 -67 517 -31 464.5 -10.5 412 10 339 10ZM339 -135Q391 -135 414.5 -168.5 438 -202 439 -259 441 -288 441.5 -320 442 -352 441.5 -384 441 -416 439 -443 438 -498 414.5 -532 391 -566 339 -567 288 -566 264.5 -532 241 -498 239 -443 239 -416 238.5 -384 238 -352 238.5 -320 239 -288 239 -259 241 -202 265 -168.5 289 -135 339 -135Z' },
  '1': { advance: 497, path: 'M277 0Q267 0 259.5 -7.5 252 -15 252 -25L252 -501 115 -396Q106 -389 96.5 -391 87 -393 80 -402L21 -479Q15 -488 16.5 -498.5 18 -509 28 -515L258 -693Q264 -697 269.5 -698.5 275 -700 282 -700L407 -700Q418 -700 425 -693 432 -686 432 -675L432 -25Q432 -15 425 -7.5 418 0 407 0Z' },
  '2': { advance: 650, path: 'M67 0Q56 0 48.5 -7.5 41 -15 41 -25L41 -96Q41 -103 45 -117.5 49 -132 66 -145L170 -247Q250 -308 301.5 -350.5 353 -393 378 -426 403 -459 403 -488 403 -522 385.5 -544.5 368 -567 325 -567 296 -567 277 -554.5 258 -542 247.5 -522 237 -502 233 -481 229 -468 219.5 -463 210 -458 199 -458L74 -458Q65 -458 59 -464 53 -470 53 -479 54 -527 73.5 -569.5 93 -612 128.5 -644 164 -676 213.5 -694.5 263 -713 325 -713 410 -713 469.5 -685.5 529 -658 560 -609.5 591 -561 591 -496 591 -447 569.5 -404.5 548 -362 508.5 -323.5 469 -285 415 -244L323 -151 580 -151Q591 -151 598.5 -144 606 -137 606 -126L606 -25Q606 -15 598.5 -7.5 591 0 580 0Z' },
  '3': { advance: 659, path: 'M325 10Q248 10 192.5 -8.5 137 -27 102 -56.5 67 -86 50 -119.5 33 -153 32 -184 32 -193 38.5 -199 45 -205 54 -205L185 -205Q196 -205 203 -200.5 210 -196 216 -186 224 -167 239.5 -155 255 -143 277 -138.5 299 -134 325 -134 376 -134 404.5 -157.5 433 -181 433 -222 433 -265 406 -283.5 379 -302 329 -302L218 -302Q207 -302 200 -309 193 -316 193 -327L193 -383Q193 -395 198 -404 203 -413 209 -417L373 -556 95 -556Q85 -556 77.5 -563 70 -570 70 -581L70 -675Q70 -686 77.5 -693 85 -700 95 -700L555 -700Q566 -700 573.5 -693 581 -686 581 -675L581 -590Q581 -579 576 -570.5 571 -562 565 -557L413 -416 420 -414Q478 -407 522.5 -384 567 -361 593 -318.5 619 -276 619 -211 619 -143 580.5 -93.5 542 -44 476 -17 410 10 325 10Z' },
  '4': { advance: 683, path: 'M389 0Q379 0 371.5 -7.5 364 -15 364 -25L364 -138 53 -138Q43 -138 35.5 -145 28 -152 28 -163L28 -258Q28 -267 31.5 -274.5 35 -282 39 -289L330 -683Q343 -700 367 -700L513 -700Q523 -700 530.5 -693 538 -686 538 -675L538 -287 626 -287Q638 -287 645 -279.5 652 -272 652 -262L652 -163Q652 -152 644.5 -145 637 -138 627 -138L538 -138 538 -25Q538 -15 530.5 -7.5 523 0 513 0ZM200 -280L368 -280 368 -516Z' },
};
type Props = { number: string; color: string; width: number; height: number };

function MarkerNumber({ number, color, x, baseline, size }: Pick<Props, 'number' | 'color'> & {
  x: number; baseline: number; size: number;
}) {
  const glyphs = Array.from(number, digit => digits[digit]);
  const scale = size / 1000;
  if (!glyphs.every(Boolean)) {
    return <SvgText x={x} y={baseline} textAnchor="middle" fontFamily="Rubik_700Bold" fontSize={size} fill={color}>{number}</SvgText>;
  }
  const labelWidth = glyphs.reduce((sum, glyph) => sum + glyph.advance, 0);
  let offset = 0;
  return <G transform={`translate(${x - labelWidth * scale / 2} ${baseline}) scale(${scale})`} fill={color}>
    {glyphs.map((glyph, i) => {
      const origin = offset;
      offset += glyph.advance;
      return <Path key={i} transform={`translate(${origin} 0)`} d={glyph.path} />;
    })}
  </G>;
}

export function ScheduleBubble({ number, color, fill, width, height }: Props & { fill: string }) {
  return <Svg width={width} height={height} viewBox="0 0 25 25" testID={'schedule-bubble-' + number}
    accessibilityRole="image" accessibilityLabel={'Stop ' + number}>
    <Circle cx={12.5} cy={12.5} r={12.5} fill={fill} />
    <MarkerNumber number={number} color={color} x={12.5} baseline={16.35} size={11} />
  </Svg>;
}

export function MapLocationPin({ number, color, width, height }: Props) {
  return <Svg width={width} height={height} viewBox="0 0 42 52" preserveAspectRatio="xMidYMid meet"
    testID={'map-location-pin-' + number} accessibilityRole="image" accessibilityLabel={'Location ' + number}>
    <Path d={pinOutline} transform="translate(1.5 .5)" fill="#fff" stroke={color} strokeWidth={3} />
    <MarkerNumber number={number} color={color} x={21} baseline={24.1} size={14} />
  </Svg>;
}
