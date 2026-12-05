import React, { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import type { MasterLayer } from './MasterScene';
import { reactionActions, type FigmaReaction } from './runtime';

export const MasterReducedMotion = createContext(false);

// These two Figma components play indefinitely, independently of navigation.
// Keep their clocks on their own layers rather than rebuilding a screen per tick.
const decorativeVariants = new Set(['101:1484', '101:1486', '323:12278', '323:12280', '323:12282']);
export function isDecorativeTimer(reaction: FigmaReaction) {
  const actions = reactionActions(reaction);
  return actions.length === 1 && actions[0].navigation === 'CHANGE_TO'
    && decorativeVariants.has(actions[0].destinationId ?? '');
}

type Kind = 'avatar' | 'foil';
const foilDuration = 3285;
const foilStart = 880 / foilDuration;
const foilEnd = 3240 / foilDuration;
const foilTravel = 566 / 200;
const avatarTravel = 5 / 205.14;
const bobTimes = Array.from({ length: 17 }, (_, i) => i / 16);
const bobPositions = bobTimes.map(t => (Math.cos(2 * Math.PI * t) - 1) / 2);

const webStyle = (duration: number, timing: string, frames: Record<string, object>) => ({
  position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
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
}) : undefined;

function NativeLoop({ kind, distance, children }: { kind: Kind; distance: number; children: ReactNode }) {
  const clock = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    clock.setValue(0);
    const playback = Animated.loop(Animated.timing(clock, {
      toValue: 1, duration: kind === 'foil' ? foilDuration : 2400,
      easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    }));
    playback.start();
    return () => playback.stop();
  }, [clock, kind]);
  const transform = useMemo(() => kind === 'foil'
    ? [{ translateX: clock.interpolate({ inputRange: [0, foilStart, foilEnd, 1], outputRange: [0, 0, distance, distance] }) }]
    : [{ translateY: clock.interpolate({ inputRange: bobTimes, outputRange: bobPositions.map(t => t * distance) }) }],
  [clock, kind, distance]);
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform }]}>{children}</Animated.View>;
}

export function DecorativeMotion({ layer, sceneId, children }: { layer: MasterLayer; sceneId: string; children: ReactNode }) {
  const reduced = useContext(MasterReducedMotion);
  const foil = layer.name === 'Traveling spectrum';
  // The greeting frames already animate the avatar's vertical pose explicitly.
  // Only repeat the small breathing motion in the resting Home scenes.
  const rest = sceneId === '315:44860' || sceneId === '315:57467' || sceneId === '315:44756';
  if (reduced || (!foil && !rest)) return <>{children}</>;
  const kind = foil ? 'foil' : 'avatar';
  return web ? <View pointerEvents="none" style={web[kind]}>{children}</View>
    : <NativeLoop kind={kind} distance={foil ? layer.w * foilTravel : layer.h * avatarTravel}>{children}</NativeLoop>;
}
