import type { InteractiveMasterScene } from './projectVariants';
import type { MasterLayer, MasterSceneData } from './MasterScene';

export const friendsScene = '315:57457';
export const friendDetailScene = '315:57437';
export const friendTileAsset = 'connect/saved-card';

export function prepareFriendScene<T extends InteractiveMasterScene>(scene: T, friendName: string): T {
  if (scene.id === friendsScene) {
    const target = scene.hotspots.find(h => h.id === '315:57460');
    if (!target) return scene;
    const bounds = { x: 24, y: 110, w: 342, h: 140 };
    const tile: MasterLayer = { ...bounds, id: 'connect-friend-tile', name: 'Saved attendee card',
      type: 'image', asset: friendTileAsset };
    return { ...scene,
      layers: [...scene.layers.filter(l => !l.motionKey?.startsWith(target.motionKey + '/')), tile],
      hotspots: scene.hotspots.map(h => h === target ? { ...h, ...bounds, name: friendName + ' — open personal card' } : h),
    };
  }
  if (scene.id === friendDetailScene) {
    const text = (id: string) => scene.layers.find(l => l.id === id)?.text ?? '';
    return { ...scene,
      friendMeeting: { place: text('315:57453'), time: text('315:57454') },
      // The shared attendee card and meeting block form one scrollable body.
      layers: scene.layers.filter(l => !l.motionKey?.startsWith('Alex’s personal CHI Card') && !l.motionKey?.startsWith('Meeting context')),
    };
  }
  return prepareConnectionScene(scene, friendName);
}

// Keep both robots moving along the original orbit paths.
function prepareConnectionScene<T extends MasterSceneData>(scene: T, friendName: string): T {
  if (!/^Connection animation [1-6]$/.test(scene.name)) return scene;
  const layers = scene.layers
    .filter(layer => layer.motionKey !== 'Your avatar/J' && layer.motionKey !== 'Alex avatar/A')
    .map(layer => {
      const owner = layer.motionKey === 'Your avatar' ? 'self' : layer.motionKey === 'Alex avatar' ? 'friend' : undefined;
      if (owner) return { ...layer, type: 'image' as const, asset: 'connection-avatar/' + owner };
      if (layer.text === 'You’ve connected with Alex Morgan') return { ...layer, text: 'You’ve connected with ' + friendName };
      return layer;
    });
  return { ...scene, layers };
}
