import type { MasterLayer } from './MasterScene';
import type { InteractiveMasterScene } from './projectVariants';
import type { MasterVariables } from './runtime';
import { getPackInventory } from './packDraw.ts';

type Design = { title: string; illustration: string; foil?: string };
const galleryTile = /(?:^|\/)Design (\d\d)(?:\/|$)/;
const copies = (n: number) => n === 1 ? '1 copy' : n + ' copies';

/** Keep the original binder tile styling when a draw unlocks any of the 20 designs. */
export function createGalleryProjection(scenes: Readonly<Record<string, InteractiveMasterScene>>) {
  const reference = scenes['328:15712'];
  const tile = (id: string) => reference.layers.filter(l => l.motionKey?.split('/').includes('Design ' + id));
  const ownedTile = tile('01');
  const lockedTile = tile('11');
  const designs = new Map<number, Design>();
  for (const scene of Object.values(scenes)) {
    if (scene.name !== 'Side=Front') continue;
    const id = Number.parseInt(scene.layers.find(l => l.name === 'Catalogue number')?.text ?? '', 10);
    const illustration = scene.layers.find(l => l.name === 'Full-bleed illustration')?.asset;
    const title = scene.layers.find(l => l.name === 'Card title')?.text;
    if (id && illustration && title) designs.set(id, { illustration, title: title.replace(/\s+/g, ' '),
      foil: scene.layers.find(l => l.name === 'Foil rule')?.asset });
  }

  function changeTile(root: MasterLayer, number: string, count: number, design: Design): MasterLayer[] {
    const [model, ...details] = count > 0 ? ownedTile : lockedTile;
    const dx = root.x - model.x, dy = root.y - model.y;
    return [{ ...root, fill: model.fill, stroke: model.stroke }, ...details.map(l => {
      const layer: MasterLayer = { ...l, id: root.id + '/' + l.name, motionKey: root.motionKey + '/' + l.name,
        x: l.x + dx, y: l.y + dy, instancePath: root.instancePath, scrollId: root.scrollId,
        clip: l.clip && { ...l.clip, x: l.clip.x + dx, y: l.clip.y + dy } };
      switch (l.name) {
        case 'Number': return { ...layer, text: number + '/20 · CHI 2027' };
        case 'Printed image': return { ...layer, asset: design.illustration };
        case 'Title': return count ? { ...layer, text: design.title } : layer;
        case 'Copies': return { ...layer, text: copies(count), bindings: undefined };
        case 'Foil rule': return { ...layer, asset: design.foil ?? l.asset };
        default: return layer;
      }
    })];
  }

  return function populateGallery<S extends InteractiveMasterScene>(scene: S, variables: MasterVariables): S {
    const detail = scene.name.match(/Card details.*Design=(\d\d)$/);
    if (detail) {
      const { owned, ready, ticket } = getPackInventory(variables)[Number(detail[1]) - 1];
      const text = owned + ' earned · ' + ready + (ticket ? ' ready · ' + ticket + ' in ticket' : ' ready for pickup');
      return { ...scene, layers: scene.layers.map(l => l.name === 'Quantities' ? { ...l, text, bindings: undefined } : l) };
    }
    if (!scene.layers.some(l => l.name === 'Collection progress')) return scene;
    const inventory = getPackInventory(variables);
    const discovered = inventory.filter(c => c.owned > 0).length;
    const ownedTotal = inventory.reduce((n, c) => n + c.owned, 0);
    const readyTotal = inventory.reduce((n, c) => n + c.ready, 0);
    const ticketTotal = inventory.reduce((n, c) => n + c.ticket, 0);
    const previousOwned = new Set(scene.layers.filter(l => l.name === 'Printed image')
      .map(l => l.motionKey?.match(galleryTile)?.[1]));
    return { ...scene, layers: scene.layers.flatMap(l => {
      const number = l.motionKey?.match(galleryTile)?.[1];
      if (number) {
        const id = Number(number), count = inventory[id - 1].owned;
        if (previousOwned.has(number) !== (count > 0)) {
          return l.name === 'Design ' + number ? changeTile(l, number, count, designs.get(id)!) : [];
        }
        return l.name === 'Copies' ? [{ ...l, text: copies(count), bindings: undefined }] : [l];
      }
      if (l.name === 'Collection progress') return [{ ...l, text: discovered + ' of 20 designs collected' }];
      if (l.name === 'Copies') return [{ ...l, text: copies(ownedTotal) + ' earned', bindings: undefined }];
      if (l.motionKey?.endsWith('Pickup/Label')) {
        if (variables['VariableID:236:3245'] === true) return [{ ...l, text: 'View active ticket · ' + ticketTotal + (ticketTotal === 1 ? ' card' : ' cards'), bindings: undefined }];
        if (readyTotal > 0) return [{ ...l, text: readyTotal + (readyTotal === 1 ? ' physical copy' : ' physical copies') + ' ready for pickup', bindings: undefined }];
      }
      return [l];
    }) };
  };
}
