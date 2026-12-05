import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from './src/components/Toast';
import { appFonts } from './src/fonts';
import EditScreen from './src/screens/EditScreen';
import MasterScreen from './src/master/MasterScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import StepScreen from './src/screens/StepScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import { StoreProvider, useStore } from './src/state/store';
import { C } from './src/theme';

function Root() {
  const { p } = useStore();
  const light = p.screen === 'welcome';
  let screen: React.ReactNode;
  switch (p.screen) {
    case 'welcome': screen = <WelcomeScreen />; break;
    case 'step': screen = <StepScreen />; break;
    case 'profile': screen = <ProfileScreen />; break;
    case 'edit': screen = <EditScreen />; break;
    default: screen = <MasterScreen />;
  }
  return (
    <View style={s.app}>
      <StatusBar style={light ? 'light' : 'dark'} />
      {/* key: each screen mounts fresh so its entrance animation and local search state reset. */}
      <View key={p.screen} style={{ flex: 1 }}>{screen}</View>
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
  // On the web build, keep a phone-width column centred in the browser.
  stage: { flex: 1, backgroundColor: Platform.OS === 'web' ? '#EEEDF7' : C.bg, alignItems: 'center' },
  app: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 430 : undefined, backgroundColor: C.bg, overflow: 'hidden' },
});
