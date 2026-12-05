/*
 * Font files live in assets/fonts (copied from @expo-google-fonts, SIL Open Font License).
 * They must not be loaded straight from node_modules: the web export would put them under
 * dist/assets/node_modules/, and Vercel does not deploy folders named node_modules, so the
 * fonts would 404 on the deployed site.
 */
export const appFonts = {
  Inter_400Regular: require('../assets/fonts/Inter_400Regular.ttf'),
  Inter_500Medium: require('../assets/fonts/Inter_500Medium.ttf'),
  Inter_600SemiBold: require('../assets/fonts/Inter_600SemiBold.ttf'),
  Inter_700Bold: require('../assets/fonts/Inter_700Bold.ttf'),
  Inter_800ExtraBold: require('../assets/fonts/Inter_800ExtraBold.ttf'),
  Rubik_400Regular: require('../assets/fonts/Rubik_400Regular.ttf'),
  Rubik_500Medium: require('../assets/fonts/Rubik_500Medium.ttf'),
  Rubik_600SemiBold: require('../assets/fonts/Rubik_600SemiBold.ttf'),
  Rubik_700Bold: require('../assets/fonts/Rubik_700Bold.ttf'),
  Rubik_900Black: require('../assets/fonts/Rubik_900Black.ttf'),
  IBMPlexMono_500Medium: require('../assets/fonts/IBMPlexMono_500Medium.ttf'),
  IBMPlexMono_700Bold: require('../assets/fonts/IBMPlexMono_700Bold.ttf'),
  BarlowCondensed_800ExtraBold: require('../assets/fonts/BarlowCondensed_800ExtraBold.ttf'),
  BarlowCondensed_800ExtraBold_Italic: require('../assets/fonts/BarlowCondensed_800ExtraBold_Italic.ttf'),
  DMSans_500Medium: require('../assets/fonts/DMSans_500Medium.ttf'),
  SpaceMono_700Bold: require('../assets/fonts/SpaceMono_700Bold.ttf'),
};
