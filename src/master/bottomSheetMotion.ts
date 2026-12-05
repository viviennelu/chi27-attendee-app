import type { FigmaTransition } from './runtime';

export const homeQuestSheetTransition: FigmaTransition = {
  type: 'BOTTOM_SHEET', duration: .36, easing: { type: 'EASE_OUT' },
};

/** The top edge starts exactly at the visible bottom, even when sheet content can scroll. */
export function bottomSheetTravel(sheetTop: number, viewportHeight: number, sceneHeight: number) {
  return Math.max(0, Math.min(viewportHeight, sceneHeight) - sheetTop);
}
