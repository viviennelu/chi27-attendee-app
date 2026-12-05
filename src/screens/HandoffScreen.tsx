/*
 * Handoff from onboarding into the team's app flow (their "Welcome — typing 0" frames):
 * the card fades away, the robot flies out of the card to centre stage, types
 * "I’m ready to explore CHI 2027!", then walks off to the right into the Monday home screen.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Robot, { ROBOT_RATIO } from '../art/Robot';
import AttendeeCard from '../components/AttendeeCard';
import { useReducedMotion } from '../components/Screen';
import { useStore } from '../state/store';
import { C, F } from '../theme';

const MSG = 'I’m ready to explore CHI 2027!';

export default function HandoffScreen() {
  const { p, ui, setUi, navigate, toast } = useStore();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const root = useRef<ViewInstance>(null);
  const [box, setBox] = useState<{ ox: number; oy: number; w: number; h: number } | null>(null);
  const [typed, setTyped] = useState('');
  const [bob, setBob] = useState(false);

  const bg = useRef(new Animated.Value(0)).current;
  const ghost = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const sc = useRef(new Animated.Value(1)).current;
  const done = useRef(false);

  const goHome = useCallback(() => {
    if (done.current) return;
    done.current = true;
    setUi({ enterAnim: true });
    navigate('home', 'none');
    setTimeout(() => toast('Card Holder unlocked · +50 points'), 700);
  }, [navigate, setUi, toast]);

  // Geometry of the team frame (390 × 844), scaled to this screen.
  const k = box ? box.w / 390 : 1;
  const robotW = 395.6 * k;
  const robotL = -2.8 * k;
  const robotT = box ? (370 / 844) * box.h : 0;

  useEffect(() => {
    if (!box) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));

    Animated.timing(bg, { toValue: 1, duration: 500, useNativeDriver: false }).start();
    Animated.timing(ghost, { toValue: 0, duration: 450, useNativeDriver: true }).start();

    if (reduced) {
      setTyped(MSG);
      later(goHome, 1500);
      return () => timers.forEach(clearTimeout);
    }

    // Fly the robot from where it sat on the card.
    const f = ui.flip;
    if (f) {
      const rh = robotW * ROBOT_RATIO;
      const fx = f.x - box.ox;
      const fy = f.y - box.oy;
      tx.setValue(fx + f.w / 2 - (robotL + robotW / 2));
      ty.setValue(fy + f.h / 2 - (robotT + rh / 2));
      sc.setValue(f.w / robotW);
      const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
      Animated.parallel([
        Animated.timing(tx, { toValue: 0, duration: 750, easing: ease, useNativeDriver: true }),
        Animated.timing(ty, { toValue: 0, duration: 750, easing: ease, useNativeDriver: true }),
        Animated.timing(sc, { toValue: 1, duration: 750, easing: ease, useNativeDriver: true }),
      ]).start();
    }

    // Type two characters every 120 ms, bobbing with each beat (matches the team's frames).
    let i = 0;
    const step = () => {
      i = Math.min(MSG.length, i + 2);
      setTyped(MSG.slice(0, i));
      setBob((b) => !b);
      if (i < MSG.length) later(step, 120);
      else {
        setBob(false);
        later(() => {
          Animated.timing(tx, { toValue: box.w + 20, duration: 650, easing: Easing.bezier(0.42, 0, 0.58, 1), useNativeDriver: true }).start();
          later(goHome, 770);
        }, 900);
      }
    };
    later(step, f ? 900 : 300);
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box]);

  const card = ui.cardRect && box ? { left: ui.cardRect.x - box.ox, top: ui.cardRect.y - box.oy, width: ui.cardRect.w } : null;

  return (
    <Animated.View
      ref={root}
      onLayout={() =>
        root.current?.measureInWindow((ox, oy, w, h) => {
          if (!box) setBox({ ox, oy, w, h });
        })
      }
      style={[s.root, { backgroundColor: bg.interpolate({ inputRange: [0, 1], outputRange: [C.bg, '#FFFFFF'] }) }]}
    >
      {card && (
        <Animated.View
          pointerEvents="none"
          style={[s.ghost, card, { opacity: ghost, transform: [{ scale: ghost.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}
        >
          <AttendeeCard p={p} hideRobot />
        </Animated.View>
      )}
      <Pressable accessibilityRole="button" onPress={goHome} style={[s.skip, { top: insets.top + 8 }]} hitSlop={8}>
        <Text style={s.skipText}>Skip</Text>
      </Pressable>
      {box && (
        <>
          <Text style={[s.typed, { top: (145 / 844) * box.h }]} accessibilityLiveRegion="polite" accessibilityLabel={MSG}>
            {typed}
            {typed.length < MSG.length && <Text style={{ color: C.teamInk }}>|</Text>}
          </Text>
          <Animated.View
            style={[
              s.robot,
              {
                left: robotL,
                top: robotT,
                width: robotW,
                transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }],
              },
            ]}
          >
            <View style={{ transform: [{ translateY: bob ? -5 : 0 }] }}>
              <Robot color={p.av.c} accessory={p.av.a} name={p.name} width={robotW} />
            </View>
          </Animated.View>
        </>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  ghost: { position: 'absolute', zIndex: 1 },
  skip: { position: 'absolute', right: 20, zIndex: 3, minHeight: 44, justifyContent: 'center' },
  skipText: { fontFamily: F.semibold, fontSize: 14, color: C.muted, textDecorationLine: 'underline' },
  typed: { position: 'absolute', left: 20, right: 20, textAlign: 'center', fontFamily: F.display, fontSize: 30, lineHeight: 38, color: C.teamInk, minHeight: 76 },
  robot: { position: 'absolute', zIndex: 2 },
});
