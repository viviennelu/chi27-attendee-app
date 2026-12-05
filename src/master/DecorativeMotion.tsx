import React, { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { MasterLayer } from './MasterScene';
export { isDecorativeTimer } from './decorativeTimers';

export const MasterReducedMotion = createContext(false);

type Kind = 'avatar' | 'foil' | 'waypointLeft' | 'waypointRight';
const foilDuration = 3285;
const foilStart = 880 / foilDuration;
const foilEnd = 3240 / foilDuration;
const foilTravel = 566 / 200;
const avatarTravel = 5 / 205.14;
const bobTimes = Array.from({ length: 17 }, (_, i) => i / 16);
const bobPositions = bobTimes.map(t => (Math.cos(2 * Math.PI * t) - 1) / 2);
const waypointTravel = 7 / 77;
// The marker rests for 100 ms at each end of a 650 ms move.
const waypointTimes = [0, 1 / 15, .5, 8.5 / 15, 1];
const waypointStops = [0, 0, 1, 1, 0];
const waypointWeb = (sign: number) => webStyle(1500, 'ease-in-out', {
  '0%, 6.6667%, 100%': { transform: 'translateX(0)' },
  '50%, 56.6667%': { transform: 'translateX(' + (100 * waypointTravel * sign) + '%)' },
});

const webStyle = (duration: number, timing: string, frames: Record<string, object>) => ({
  animationDuration: duration + 'ms', animationIterationCount: 'infinite',
  animationTimingFunction: timing, animationKeyframes: frames, willChange: 'transform',
}) as ViewStyle;

// StyleSheet.create lets React Native Web emit reusable CSS keyframes.
const web = Platform.OS === 'web' ? StyleSheet.create({
  avatar: webStyle(2400, 'ease-in-out', {
    '0%, 100%': { transform: 'translateY(0)' },
    '50%': { transform: 'translateY(' + (-100 * avatarTravel) + '%)' },
  }),
  foil: webStyle(foilDuration, 'linear', {
    ['0%, ' + (100 * foilStart) + '%']: { transform: 'translateX(0)' },
    [(100 * foilEnd) + '%, 100%']: { transform: 'translateX(' + (100 * foilTravel) + '%)' },
  }),
  waypointLeft: waypointWeb(-1),
  waypointRight: waypointWeb(1),
}) : undefined;

function NativeLoop({ kind, distance, style, children }: { kind: Kind; distance: number; style: StyleProp<ViewStyle>; children: ReactNode }) {
  const clock = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    clock.setValue(0);
    const playback = Animated.loop(Animated.timing(clock, {
      toValue: 1, duration: kind === 'foil' ? foilDuration : kind === 'avatar' ? 2400 : 1500,
      easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    }));
    playback.start();
    return () => playback.stop();
  }, [clock, kind]);
  const transform = useMemo(() => kind === 'foil'
    ? [{ translateX: clock.interpolate({ inputRange: [0, foilStart, foilEnd, 1], outputRange: [0, 0, distance, distance] }) }]
    : kind === 'avatar' ? [{ translateY: clock.interpolate({ inputRange: bobTimes, outputRange: bobPositions.map(t => t * distance) }) }]
    : [{ translateX: clock.interpolate({ inputRange: waypointTimes, outputRange: waypointStops.map(t => t * distance) }) }],
  [clock, kind, distance]);
  return <Animated.View pointerEvents="none" style={[style, { transform }]}>{children}</Animated.View>;
}

export function FloatingWaypoint({ direction, width, style, children }: {
  direction: -1 | 1; width: number; style: StyleProp<ViewStyle>; children: ReactNode;
}) {
  const reduced = useContext(MasterReducedMotion);
  if (reduced) return <View pointerEvents="none" style={style}>{children}</View>;
  const kind = direction < 0 ? 'waypointLeft' : 'waypointRight';
  return web ? <View pointerEvents="none" style={[style, web[kind]]}>{children}</View>
    : <NativeLoop kind={kind} distance={direction * width * waypointTravel} style={style}>{children}</NativeLoop>;
}

export function DecorativeMotion({ layer, sceneId, children }: { layer: MasterLayer; sceneId: string; children: ReactNode }) {
  const reduced = useContext(MasterReducedMotion);
  const foil = layer.name === 'Traveling spectrum';
  // The greeting frames already animate the avatar's vertical pose explicitly.
  // Only repeat the small breathing motion in the resting Home scenes.
  const rest = sceneId === '315:44860' || sceneId === '315:57467' || sceneId === '315:44756';
  if (reduced || (!foil && !rest)) return <>{children}</>;
  const kind = foil ? 'foil' : 'avatar';
  return web ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, web[kind]]}>{children}</View>
    : <NativeLoop kind={kind} style={StyleSheet.absoluteFill} distance={foil ? layer.w * foilTravel : layer.h * avatarTravel}>{children}</NativeLoop>;
}
