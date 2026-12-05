import { Asset } from 'expo-asset';
import { Image, Platform } from 'react-native';
import { masterAssets } from './assets';

const warmed = new Set<string>();
const wrapper = ['aalirr11pasjy3', 'a1pxou8w11n0nq4', 'aw7mv1rxwb3sl', 'aj24vigt9eqpq', 'p3d-sealed'];

function warm(key: string) {
  if (warmed.has(key)) return;
  const source = masterAssets[key];
  if (!source || (typeof source === 'object' && 'xml' in source)) return;
  const uri = Asset.fromModule(source).uri;
  if (!uri || (Platform.OS !== 'web' && !/^https?:\/\//i.test(uri))) return;
  warmed.add(key);
  void Image.prefetch(uri).then(ok => { if (!ok) warmed.delete(key); }, () => warmed.delete(key));
}

export function warmUpcomingPackArt(sceneId: string, cards: readonly number[] | undefined) {
  if (sceneId === '335:9526' || sceneId === '328:15714') {
    wrapper.forEach(warm);
    return;
  }
  for (const design of cards ?? []) {
    warm('p3d-front-' + String(design).padStart(2, '0'));
    if (design >= 19) warm('p3d-gold');
    else if (design >= 15) warm('p3d-silver');
  }
}
