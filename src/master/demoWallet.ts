import type { MasterValue, MasterVariables } from './runtime';

const wallet = 'VariableID:328:12215';
const grantVersion = 'demoWalletGrantVersion';
const previousGrant = 2500;
const currentVersion = 2;
const packThresholds = [500, 700, 900, 1100, 1300];

/** Rebase the original demo grant once. Receipts, prepaid draws, check-ins, and day earnings stay with the attendee. */
export function restoreMasterVariables(defaults: MasterVariables, saved?: unknown): MasterVariables {
  const previous = saved && typeof saved === 'object' && !Array.isArray(saved)
    ? saved as MasterVariables : {};
  const initial = Number(defaults[wallet]);
  const stored = previous[wallet];
  const hasBalance = typeof stored === 'number' && Number.isFinite(stored);
  const wasLegacy = hasBalance && previous[grantVersion] !== currentVersion;
  const available = Math.max(0, hasBalance ? stored + (wasLegacy ? initial - previousGrant : 0) : initial);
  const firstTier = Math.min(available, packThresholds[0]);
  const rail = available < 500 ? available * 0.12 : 60 + (available - 500) * 0.3;
  const variables: Record<string, MasterValue> = {
    ...defaults, ...previous, [grantVersion]: currentVersion, [wallet]: available,
    'VariableID:328:12219': 500 - firstTier,
    'VariableID:328:12220': Math.max(0.01, firstTier * 206 / 500),
    'VariableID:328:12221': Math.max(0.01, firstTier * 300 / 500),
    'VariableID:335:9524': Math.max(0.01, Math.min(180, rail)),
  };
  for (const [index, threshold] of packThresholds.entries()) {
    const affordable = available >= threshold;
    variables['VariableID:335:' + (9519 + index)] = affordable;
    variables['VariableID:335:' + (10307 + index)] = affordable;
  }
  return variables;
}
