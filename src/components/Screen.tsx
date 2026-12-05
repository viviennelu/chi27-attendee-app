import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import type { NavDir } from '../state/store';
import { C } from '../theme';

/** Respects the OS "reduce motion" setting. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

/** Full-screen container with a short directional entrance (slide + fade). */
export default function Screen({ dir, children, style }: { dir: NavDir; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(dir === 'none' || reduced ? 1 : 0)).current;
  useEffect(() => {
    if (dir === 'none' || reduced) { t.setValue(1); return; }
    const animation = Animated.timing(t, { toValue: 1, duration: dir === 'up' ? 400 : 340, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [t, dir, reduced]);
  const from = dir === 'fwd' ? 28 : dir === 'bwd' ? -28 : 0;
  const transform =
    dir === 'up'
      ? [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }]
      : [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }];
  return <Animated.View style={[s.screen, { opacity: t, transform }, style]}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
});
