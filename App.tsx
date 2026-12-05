import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from './src/components/Toast';
import { useReducedMotion } from './src/components/Screen';
import { appFonts } from './src/fonts';
import EditScreen from './src/screens/EditScreen';
import MasterScreen from './src/master/MasterScreen';
import HomeEntrance from './src/master/HomeEntrance';
import ProfileScreen from './src/screens/ProfileScreen';
import StepScreen from './src/screens/StepScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import { StoreProvider, useStore, type Rect } from './src/state/store';
import { C } from './src/theme';

function equalBounds(a: Rect | null, b: Rect) {
  return a?.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
}

function Root() {
  const { p, ui, editingFromHome, setUi, navigate } = useStore();
  const root = useRef<ViewInstance>(null);
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [viewport, setViewport] = useState<Rect | null>(null);
  const [homePose, setHomePose] = useState<Rect | null>(null);
  const [covered, setCovered] = useState(false);
  const atHome = p.screen === 'home' || p.screen === 'handoff';
  const entering = atHome && ui.enterAnim;

  const measureViewport = useCallback(() => {
    root.current?.measureInWindow((x, y, w, h) => {
      if (!(w > 0 && h > 0)) return;
      const rect = { x, y, w, h };
      setViewport(old => equalBounds(old, rect) ? old : rect);
    });
  }, []);
  useLayoutEffect(() => {
    if (entering) measureViewport();
  }, [entering, width, height, measureViewport]);
  const enter = useCallback((source: Rect | null) => {
    setHomePose(null);
    setCovered(false);
    setUi({ flip: source, enterAnim: true });
    navigate('home', 'none');
  }, [setUi, navigate]);
  const receivePose = useCallback((rect: Rect) => {
    setHomePose(old => equalBounds(old, rect) ? old : rect);
  }, []);
  const uncoverHome = useCallback(() => setCovered(true), []);
  const finish = useCallback(() => setUi({ enterAnim: false, flip: null }), [setUi]);
  useLayoutEffect(() => {
    if (entering && homePose && reduced) finish();
  }, [entering, homePose, reduced, finish]);
  const showEntrance = entering && !!viewport && !!homePose && !reduced;

  return (
    <View ref={root} collapsable={false} style={s.app} onLayout={measureViewport}>
      <StatusBar style={p.screen === 'welcome' ? 'light' : 'dark'} />
      {p.screen === 'welcome' && <WelcomeScreen />}
      {p.screen === 'step' && <StepScreen />}
      {(atHome || editingFromHome) && <View style={[StyleSheet.absoluteFill, editingFromHome && s.hidden]} pointerEvents={entering ? 'none' : 'auto'}
        accessibilityElementsHidden={entering} importantForAccessibility={entering ? 'no-hide-descendants' : 'auto'}>
        <MasterScreen preparingEntrance={entering} onHomePose={receivePose} />
      </View>}
      {p.screen === 'edit' && <EditScreen />}
      {/* Keep the actual, possibly scrolled card visible until Home is measured.
          The overlay takes over its robot on the same render that hides the original. */}
      {(p.screen === 'profile' || (entering && !covered)) &&
        <View style={StyleSheet.absoluteFill} pointerEvents={entering ? 'none' : 'auto'}
          accessibilityElementsHidden={entering} importantForAccessibility={entering ? 'no-hide-descendants' : 'auto'}>
          <ProfileScreen onEnter={enter} hideRobot={showEntrance} />
        </View>}
      {showEntrance && <HomeEntrance source={ui.flip} viewport={viewport} home={homePose}
        onCovered={uncoverHome} onDone={finish} />}
      <Toast />
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  // If a font ever fails to load, show the app with system fonts rather than a blank screen.
  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <SafeAreaProvider>
      <View style={s.stage}>
        <StoreProvider>
          <Root />
        </StoreProvider>
      </View>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  hidden: { display: 'none' },
  // On the web build, keep a phone-width column centred in the browser.
  stage: { flex: 1, backgroundColor: Platform.OS === 'web' ? '#EEEDF7' : C.bg, alignItems: 'center' },
  app: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 430 : undefined, backgroundColor: C.bg, overflow: 'hidden' },
});
