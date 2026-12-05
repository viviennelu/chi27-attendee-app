import { Asset } from 'expo-asset';
import { Image, Platform } from 'react-native';
import { masterAssets } from './assets';

// These are the resting screens where the player decides when to open or swipe.
// Decode only the upcoming pack/card while the current artwork is on display.
const upcoming: Record<string, readonly string[]> = {
  '335:9526': ['328:15714', '328:20263', '328:20323'],
  '328:15714': ['328:20263', '328:20323'],
  '328:20382': ['328:20745', '328:20807'],
  '328:20868': ['328:21243', '328:21305'],
  '328:21366': ['328:22677', '328:21741'],
  '328:21802': ['328:22914', '328:22177'],
};
const warmed = new Set<string>();

interface ArtScene { layers: readonly { asset?: string }[] }
export function warmUpcomingPackArt(sceneId: string, scenes: Record<string, ArtScene>) {
  for (const id of upcoming[sceneId] ?? []) {
    for (const layer of scenes[id].layers) {
      if (!layer.asset || warmed.has(layer.asset)) continue;
      const key = layer.asset, source = masterAssets[key];
      if (!source || (typeof source === 'object' && 'xml' in source)) continue;
      const uri = Asset.fromModule(source).uri;
      // Native release builds can use already-bundled drawable identifiers.
      if (!uri || (Platform.OS !== 'web' && !/^https?:\/\//i.test(uri))) continue;
      warmed.add(key);
      void Image.prefetch(uri).then(ok => { if (!ok) warmed.delete(key); }, () => warmed.delete(key));
    }
  }
}
