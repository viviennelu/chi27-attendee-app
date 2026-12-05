import React, { memo, useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { toQR } from 'toqr';

export const PickupQr = memo(function PickupQr({ reference, size }: { reference: string; size: number }) {
  const { path, box } = useMemo(() => {
    const modules = toQR(reference);
    const width = Math.sqrt(modules.length);
    const runs: string[] = [];
    for (let y = 0; y < width; y++) {
      for (let x = 0; x < width;) {
        if (!modules[y * width + x]) { x++; continue; }
        const start = x;
        while (x < width && modules[y * width + x]) x++;
        runs.push(`M${start + 4} ${y + 4}h${x - start}v1H${start + 4}Z`);
      }
    }
    return { path: runs.join(''), box: width + 8 };
  }, [reference]);
  return <Svg testID="pickup-staff-qr" accessibilityLabel={'Pickup ticket ' + reference}
    width={size} height={size} viewBox={`0 0 ${box} ${box}`}>
    <Rect width={box} height={box} fill="white" />
    <Path d={path} fill="#1F2B4A" />
  </Svg>;
});
