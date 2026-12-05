// Per-weight imports so only the weights we use are bundled.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from './src/components/Toast';
import EditScreen from './src/screens/EditScreen';
import HandoffScreen from './src/screens/HandoffScreen';
import HomeScreen from './src/screens/HomeScreen';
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
    case 'handoff': screen = <HandoffScreen />; break;
    default: screen = <HomeScreen />;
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
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold,
    Rubik_400Regular, Rubik_500Medium, Rubik_700Bold,
  });
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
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
