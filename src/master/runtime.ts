import { settlePackInventory } from './packDraw.ts';

/** An interpreter for the native Figma reactions exported with the master screens. */
export type MasterColor = { r: number; g: number; b: number; a?: number };
export type MasterValue = string | number | boolean | MasterColor;
export type MasterVariables = Readonly<Record<string, MasterValue>>;

export interface FigmaValue {
  type?: string;
  resolvedType?: string;
  value?: MasterValue | { type: string; id: string } | {
    expressionFunction: string;
    expressionArguments: readonly FigmaValue[];
  };
}

export interface FigmaTransition {
  type: string;
  duration?: number;
  direction?: string;
  easing?: { type: string };
}

export interface FigmaAction {
  type: string;
  destinationId?: string | null;
  navigation?: string;
  transition?: FigmaTransition | null;
  variableId?: string | null;
  variableValue?: FigmaValue;
  conditionalBlocks?: readonly { condition?: FigmaValue; actions: readonly FigmaAction[] }[];
  resetScrollPosition?: boolean;
  resetInteractiveComponents?: boolean;
  overlayRelativePosition?: { x: number; y: number };
}

export interface FigmaTrigger {
  type: string;
  timeout?: number;
  keyCodes?: readonly number[];
}

export interface FigmaReaction {
  trigger: FigmaTrigger | null;
  actions?: readonly FigmaAction[];
  /** Older Figma files may store a single action instead. */
  action?: FigmaAction | null;
}

type Route = { frameId: string; overlays: readonly string[] };

export interface MasterState extends Route {
  variables: MasterVariables;
  history: readonly Route[];
  /** Keyed by the visible instance's id, so two copies can change independently. */
  variants: Readonly<Record<string, string>>;
  navigationVersion: number;
  lastTransition: FigmaTransition | null;
  scrollRequest: { nodeId: string; sequence: number; transition: FigmaTransition | null } | null;
}

export interface ActionContext {
  /** A purchase's single deal, shared across any React state update replay. */
  drawPack?: () => number[];
  /** Transient frames animate between visits without adding a Back destination. */
  rememberCurrentRoute?: boolean;
  sourceNodeId?: string;
  instanceId?: string;
  /** The exporter identifies the owner separately for each destination in nested variants. */
  changeTargets?: Readonly<Record<string, string>>;
  /** Supply the version captured when a gesture or timeout was armed. */
  expectedNavigationVersion?: number;
  /** Optional lookup for destinations renamed or excluded during export. */
  resolveFrame?: (figmaId: string) => string | undefined;
}

export function createMasterState(frameId: string, defaults: MasterVariables = {}): MasterState {
  return {
    frameId, variables: { ...defaults }, history: [], overlays: [], variants: {},
    navigationVersion: 0, lastTransition: null, scrollRequest: null,
  };
}

export function activeMasterFrame(state: Route): string {
  return state.overlays[state.overlays.length - 1] ?? state.frameId;
}

export function reactionActions(reaction: FigmaReaction): readonly FigmaAction[] {
  return reaction.actions ?? (reaction.action ? [reaction.action] : []);
}

/** A walking map frame advances on its own. A floor with only a floating marker stays visitable. */
export function isAutomaticMapStep(frame: {
  scrolls?: readonly { name: string }[]; reactions?: readonly FigmaReaction[];
}): boolean {
  return frame.scrolls?.some(scroll => scroll.name === 'Scrollable recommendations') === true
    && frame.reactions?.some(r => r.trigger?.type === 'AFTER_TIMEOUT'
      && reactionActions(r).some(a => a.type === 'NODE' && a.navigation === 'NAVIGATE')) === true;
}

/** Unresolved aliases and invalid arithmetic must not overwrite an existing wallet or flag. */
export function evaluateValue(data: FigmaValue | undefined, variables: MasterVariables): MasterValue | undefined {
  const v = data?.value;
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'object') return v;
  if ('r' in v) return v;
  if ('id' in v) return variables[v.id];

  const [left, right] = v.expressionArguments.map(argument => evaluateValue(argument, variables));
  if (left === undefined) return undefined;
  switch (v.expressionFunction) {
    case 'NOT': return !left;
    case 'NEGATE': return typeof left === 'number' ? -left : undefined;
    case 'AND': return left === true && right === true;
    case 'OR': return left === true || right === true;
  }
  if (right === undefined) return undefined;
  switch (v.expressionFunction) {
    case 'EQUALS': return left === right;
    case 'NOT_EQUAL': return left !== right;
    case 'ADDITION':
      if (data?.resolvedType === 'STRING' || typeof left === 'string' || typeof right === 'string') {
        return String(left) + String(right);
      }
  }
  if (typeof left !== 'number' || typeof right !== 'number') return undefined;
  switch (v.expressionFunction) {
    case 'ADDITION': return left + right;
    case 'SUBTRACTION': return left - right;
    case 'MULTIPLICATION': return left * right;
    case 'DIVISION': return right === 0 ? undefined : left / right;
    case 'LESS_THAN': return left < right;
    case 'LESS_THAN_OR_EQUAL': return left <= right;
    case 'GREATER_THAN': return left > right;
    case 'GREATER_THAN_OR_EQUAL': return left >= right;
    default: return undefined;
  }
}

function navigate(state: MasterState, action: FigmaAction, context: ActionContext): MasterState {
  const id = action.destinationId;
  if (!id) return state;
  const transition = action.transition ?? null;
  if (action.navigation === 'SCROLL_TO') {
    return { ...state, scrollRequest: { nodeId: id, sequence: (state.scrollRequest?.sequence ?? 0) + 1, transition } };
  }
  if (action.navigation === 'CHANGE_TO') {
    const instance = context.changeTargets?.[id] ?? context.instanceId ?? context.sourceNodeId;
    if (!instance || state.variants[instance] === id) return state;
    return { ...state, variants: { ...state.variants, [instance]: id }, lastTransition: transition };
  }

  const frame = context.resolveFrame ? context.resolveFrame(id) : id;
  if (!frame) return state;
  const next = { ...state, navigationVersion: state.navigationVersion + 1, lastTransition: transition, scrollRequest: null };
  switch (action.navigation) {
    case 'OVERLAY': return { ...next, overlays: [...state.overlays, frame] };
    case 'SWAP':
      return state.overlays.length
        ? { ...next, overlays: [...state.overlays.slice(0, -1), frame] }
        : { ...next, frameId: frame };
    case 'NAVIGATE': {
      const previous: Route = { frameId: state.frameId, overlays: state.overlays };
      const sameRoute = frame === state.frameId && !state.overlays.length;
      const history = sameRoute || context.rememberCurrentRoute === false ? state.history : [...state.history, previous];
      return { ...next, frameId: frame, overlays: [], history };
    }
    default: return state;
  }
}

export function backMasterState(state: MasterState): MasterState {
  const next = { ...state, navigationVersion: state.navigationVersion + 1, lastTransition: null, scrollRequest: null };
  if (state.overlays.length) return { ...next, overlays: state.overlays.slice(0, -1) };
  const previous = state.history[state.history.length - 1];
  return previous ? { ...next, ...previous, history: state.history.slice(0, -1) } : state;
}

/** Run an interaction atomically in source order, including writes observed by later conditions. */
export function applyMasterActions(
  initial: MasterState, actions: readonly FigmaAction[], context: ActionContext = {},
): MasterState {
  if (context.expectedNavigationVersion !== undefined && context.expectedNavigationVersion !== initial.navigationVersion) return initial;
  let state = initial;
  let writable: Record<string, MasterValue> | undefined;
  function run(list: readonly FigmaAction[]) {
    for (const action of list) {
      switch (action.type) {
        case 'SET_VARIABLE': {
          const id = action.variableId;
          const value = evaluateValue(action.variableValue, state.variables);
          if (!id || value === undefined || (typeof value === 'number' && !Number.isFinite(value)) || state.variables[id] === value) break;
          if (!writable) {
            writable = { ...state.variables };
            state = { ...state, variables: writable };
          }
          writable[id] = value;
          break;
        }
        case 'CONDITIONAL': {
          const branch = action.conditionalBlocks?.find(block => !block.condition || evaluateValue(block.condition, state.variables) === true);
          if (branch) run(branch.actions);
          break;
        }
        case 'NODE': state = navigate(state, action, context); break;
        case 'CLOSE': if (state.overlays.length) state = backMasterState(state); break;
        case 'BACK': state = backMasterState(state); break;
      }
    }
  }
  run(actions);
  const variables = settlePackInventory(initial.variables, state.variables, context.drawPack);
  return variables === state.variables ? state : { ...state, variables };
}

export type MasterInput =
  | { type: 'tap' | 'drag' | 'timeout' }
  | { type: 'key'; keyCode: number; heldCodes?: readonly number[] };

export function matchesTrigger(trigger: FigmaTrigger | null | undefined, input: MasterInput): boolean {
  if (!trigger) return false;
  switch (input.type) {
    case 'tap': return trigger.type === 'ON_CLICK';
    case 'drag': return trigger.type === 'ON_DRAG';
    case 'timeout': return trigger.type === 'AFTER_TIMEOUT';
    case 'key': {
      const keys = trigger.keyCodes ?? [];
      return trigger.type === 'ON_KEY_DOWN' && keys.includes(input.keyCode)
        && keys.every(key => key === input.keyCode || input.heldCodes?.includes(key));
    }
  }
}

export function timerDelayMs(trigger: FigmaTrigger | null | undefined): number | null {
  if (trigger?.type !== 'AFTER_TIMEOUT' || !Number.isFinite(trigger.timeout)) return null;
  return Math.max(0, Math.round(trigger.timeout! * 1000));
}

export function transitionDurationMs(transition: FigmaTransition | null | undefined, reducedMotion = false): number {
  return reducedMotion || !Number.isFinite(transition?.duration) ? 0 : Math.max(0, Math.round(transition!.duration! * 1000));
}

/** Arm visible reactions on entry. Dispose on navigation, overlay changes, unmount or pause. */
export function scheduleMasterTimers<T extends { trigger: FigmaTrigger | null }>(
  entries: readonly T[], fire: (entry: T) => void, entranceDurationMs = 0,
): () => void {
  let active = true;
  const handles: ReturnType<typeof setTimeout>[] = [];
  for (const entry of entries) {
    const delay = timerDelayMs(entry.trigger);
    if (delay !== null) handles.push(setTimeout(() => { if (active) fire(entry); }, Math.max(0, entranceDurationMs) + delay));
  }
  return () => {
    active = false;
    handles.forEach(clearTimeout);
  };
}
