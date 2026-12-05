import type { MasterValue, MasterVariables } from './runtime';

const cardsKey = 'packDraw/cards';
const newKey = 'packDraw/new';
const inventoryKey = 'packDraw/inventory';
const packCount = 'VariableID:335:9463';
const ticketActive = 'VariableID:236:3245';

// Two hundred equally likely outcomes express all the published per-design
// probabilities exactly, including the 2.5% rate for each Ultra Rare design.
const tiers = [
  { rarity: 'Common', first: 1, last: 8, weight: 16 },
  { rarity: 'Uncommon', first: 9, last: 14, weight: 8 },
  { rarity: 'Ultra Rare', first: 15, last: 18, weight: 5 },
  { rarity: 'Legendary', first: 19, last: 20, weight: 2 },
] as const;
const outcomes = tiers.flatMap(tier => Array.from({ length: (tier.last - tier.first + 1) * tier.weight },
  (_, index) => tier.first + Math.floor(index / tier.weight)));

export const cardRarity = (id: number) => tiers.find(tier => id <= tier.last)!.rarity;
export const drawPack = (random = Math.random): number[] =>
  Array.from({ length: 5 }, () => outcomes[Math.floor(random() * outcomes.length)]);

export function getActivePack(variables: MasterVariables): readonly number[] | undefined {
  const stored = variables[cardsKey];
  if (typeof stored !== 'string') return undefined;
  const cards = stored.split(',').map(Number);
  return cards.length === 5 && cards.every(id => Number.isInteger(id) && id >= 1 && id <= 20) ? cards : undefined;
}

export function getPackNewFlags(variables: MasterVariables): readonly boolean[] | undefined {
  const stored = variables[newKey];
  if (typeof stored !== 'string' || !/^[01](,[01]){4}$/.test(stored)) return undefined;
  return stored.split(',').map(flag => flag === '1');
}

interface Copies { owned: number; ready: number; ticket: number }
const validCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const figmaKey = (number: number) => 'VariableID:335:' + number;

// The original demo tracked six designs individually. Six more of its 14
// initial copies were digital-only, one each for 02, 04, 05, 06, 09 and 10.
const tracked = [1, 3, 7, 8, 16, 19];
const initialDigital = new Set([2, 4, 5, 6, 9, 10]);
const ownedKeys = (index: number) => 9477 + index * 7;

export function getPackInventory(variables: MasterVariables): Copies[] {
  const stored = variables[inventoryKey];
  if (typeof stored === 'string') {
    try {
      const rows = JSON.parse(stored);
      if (Array.isArray(rows) && rows.length === 20 && rows.every(row => row && validCount(row.owned)
        && validCount(row.ready) && validCount(row.ticket) && row.ready + row.ticket <= row.owned)) return rows;
    } catch { /* Recover old wallets from their numeric counters. */ }
  }
  return Array.from({ length: 20 }, (_, i) => {
    const id = i + 1;
    const index = tracked.indexOf(id);
    if (index < 0) return { owned: initialDigital.has(id) ? 1 : 0, ready: 0, ticket: 0 };
    const base = ownedKeys(index);
    const count = (key: number) => {
      const value = variables[figmaKey(key)];
      return validCount(value) ? value : 0;
    };
    return { owned: count(base), ready: count(base + 1), ticket: count(9539 + index) };
  });
}

// Settle the inventory at the same atomic boundary as the authored charge or
// pickup. A view transition, stale timer, or reopening an existing ticket
// leaves the saved deal and the attendee's copies alone.
export function settlePackInventory(before: MasterVariables, after: MasterVariables, draw = drawPack): MasterVariables {
  if (before === after) return after;
  const previousCount = before[packCount];
  const purchased = validCount(previousCount) && after[packCount] === previousCount + 1;
  const reserved = before[ticketActive] === false && after[ticketActive] === true;
  const collected = before[ticketActive] === true && after[ticketActive] === false;
  if (!purchased && !reserved && !collected) return after;

  const inventory = getPackInventory(before);
  const result: Record<string, MasterValue> = { ...after };
  if (purchased) {
    const cards = draw();
    const discoveries = cards.map(id => {
      const count = inventory[id - 1];
      const first = count.owned === 0;
      count.owned++;
      count.ready++;
      return first ? 1 : 0;
    });
    result[cardsKey] = cards.join(',');
    result[newKey] = discoveries.join(',');
    // Earning cards while a ticket is pending does not issue a staff receipt.
    for (const number of [9475, 9476, 9538]) {
      const key = figmaKey(number);
      if (before[key] !== undefined) result[key] = before[key];
    }
  }
  if (reserved) {
    for (const count of inventory) {
      count.ticket = count.ready;
      count.ready = 0;
    }
  } else if (collected) {
    for (const count of inventory) count.ticket = 0;
  }
  result[inventoryKey] = JSON.stringify(inventory);
  // Existing Figma interactions still consult these six numeric counters
  // when choosing a pickup state. Keep them in sync with the full collection.
  for (const [index, id] of tracked.entries()) {
    const count = inventory[id - 1], base = ownedKeys(index);
    result[figmaKey(base)] = count.owned;
    result[figmaKey(base + 1)] = count.ready;
    if (reserved) result[figmaKey(base + 2)] = count.ticket;
    result[figmaKey(9539 + index)] = count.ticket;
    result[figmaKey(base + 3)] = 'Copies · ' + count.owned;
    result[figmaKey(base + 4)] = '×' + count.ready;
    result[figmaKey(base + 5)] = '×' + result[figmaKey(base + 2)];
    result[figmaKey(base + 6)] = count.owned + ' earned · ' + count.ready + ' ready · ' + count.ticket + ' in ticket';
  }
  return result;
}
