import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Robot, { ROBOT_RATIO } from '../art/Robot';
import { FooterWave, Platform } from '../art/Scenery';
import Screen, { useReducedMotion } from '../components/Screen';
import { Button } from '../components/ui';
import { useStore } from '../state/store';
import { F } from '../theme';

const BANNER = require('../../assets/chi2027-banner.png');
const BANNER_H = 200;
const BANNER_W = BANNER_H * (2560 / 400);
const FOOT_H = 190;

/** The one vibrant moment: the official CHI ’27 banner pans slowly from logo to skyline. */
function Banner({ width, reduced }: { width: number; reduced: boolean }) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!width || reduced) return;
    const end = -(BANNER_W - width);
    const ease = Easing.inOut(Easing.ease);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(3600),
        Animated.timing(x, { toValue: end, duration: 9600, easing: ease, useNativeDriver: true }),
        Animated.delay(5400),
        Animated.timing(x, { toValue: 0, duration: 9600, easing: ease, useNativeDriver: true }),
        Animated.delay(1800),
      ]),
    );
    const start = setTimeout(() => loop.start(), 1500);
    return () => {
      clearTimeout(start);
      loop.stop();
    };
  }, [width, reduced, x]);
  return (
    <View style={s.hero} accessible accessibilityRole="image" accessibilityLabel="CHI ’27: the conference logo over the Pittsburgh skyline and bridges">
      <Animated.Image source={BANNER} style={{ width: BANNER_W, height: BANNER_H, transform: [{ translateX: x }] }} />
    </View>
  );
}

export default function WelcomeScreen() {
  const { ui, navigate } = useStore();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const [sceneH, setSceneH] = useState(0);
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: -6, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float, reduced]);

  // Robot as big as the space allows (up to 238 pt), standing on its platform above the wave.
  const footH = FOOT_H + insets.bottom;
  const robotW = Math.max(120, Math.min(238, (sceneH - (footH - 74) - 16) / ROBOT_RATIO));
  const platW = robotW * 1.1;

  return (
    <Screen dir={ui.dir} style={s.screen}>
      <View style={{ height: insets.top, backgroundColor: '#2A4170' }} />
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <Banner width={w} reduced={reduced} />
      </View>
      <View style={s.panel}>
        <Text accessibilityRole="header" style={s.h1}>Welcome to CHI ’27</Text>
        <Text style={s.sub}>Let’s make your attendee card.</Text>
      </View>
      <View style={s.scene} onLayout={(e) => setSceneH(e.nativeEvent.layout.height)}>
        <View style={[s.foot, { height: footH }]}>
          <FooterWave width={w || 390} height={footH} />
        </View>
        {sceneH > 0 && (
          <View style={[s.botWrap, { bottom: footH - 74, width: robotW }]}>
            <View style={{ position: 'absolute', left: (robotW - platW) / 2, bottom: (-24 * robotW) / 238 }}>
              <Platform width={platW} />
            </View>
            <Animated.View style={{ transform: [{ translateY: float }] }}>
              <Robot color="navy" accessory="headphones" width={robotW} shadow={false} />
            </Animated.View>
          </View>
        )}
        <View style={[s.cta, { bottom: 18 + insets.bottom }]}>
          <Button kind="yellow" title="Let’s get started" icon="right" onPress={() => navigate('step', 'fwd', { step: 1 })} />
        </View>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  screen: { backgroundColor: '#fff', overflow: 'hidden' },
  hero: { height: BANNER_H, overflow: 'hidden', backgroundColor: '#2A4170' },
  panel: { paddingTop: 22, paddingHorizontal: 26, alignItems: 'center' },
  h1: { fontFamily: F.display, fontSize: 30, lineHeight: 33, color: '#293F68', textAlign: 'center', letterSpacing: -0.4, marginBottom: 4 },
  sub: { fontFamily: F.regular, fontSize: 15, lineHeight: 22, color: '#3D4D6B', textAlign: 'center' },
  scene: { flex: 1 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  botWrap: { position: 'absolute', alignSelf: 'center' },
  cta: { position: 'absolute', left: 22, right: 22 },
});
