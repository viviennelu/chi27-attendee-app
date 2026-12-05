import React, { createContext, memo, useContext, useMemo, type ReactNode } from 'react';
import type { Profile } from '../state/profile';
import Robot from './Robot';

interface Appearance {
  appearance: Profile['av'];
  name: string;
}

const AvatarContext = createContext<Appearance>({
  appearance: { c: 'navy', a: 'headphones' },
  name: '',
});

export function MasterAvatarProvider({ appearance, name, children }: Appearance & { children: ReactNode }) {
  const value = useMemo(() => ({ appearance, name }), [appearance, name]);
  return <AvatarContext.Provider value={value}>{children}</AvatarContext.Provider>;
}

// The intro and idle poses are tight crops of the same 172 × 243 source canvas.
// Map poses retain the whole canvas. The parent layer owns their position and motion.
export const MasterAvatar = memo(function MasterAvatar({ layer, width, height }: {
  layer: { name: string }; width: number; height: number;
}) {
  const { appearance, name } = useContext(AvatarContext);
  return <Robot color={appearance.c} accessory={appearance.a} name={name}
    width={width} height={height} cropped={layer.name === 'mini-avatar'} />;
});
