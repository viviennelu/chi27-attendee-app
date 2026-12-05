import type { MasterSceneData, MasterScroll } from './MasterScene';

// The map export copies the same recommendations into each walking pose. Keep
// a scroll position per actual list, including when the route crosses floors.
export function scrollIdentity(scene: Pick<MasterSceneData, 'id' | 'name'>, scroll: Pick<MasterScroll, 'id' | 'name'>) {
  if (scroll.name === 'Scrollable recommendations') {
    return scene.name.startsWith('Side Quest') ? 'map/quest-recommendations' : 'map/suggested-recommendations';
  }
  return scene.id + '/' + scroll.id;
}
