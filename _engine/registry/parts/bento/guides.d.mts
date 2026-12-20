// Types for guides.mjs, so a TypeScript app can import the plain-JS file.
import type { GridStack } from "gridstack";
export function attachGuides(grid: GridStack, gridEl: HTMLElement, prefix?: string, per?: number): {
  cells: () => { cw: number; ch: number };
  clear: () => void;
};
