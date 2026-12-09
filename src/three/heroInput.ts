/**
 * Live values shared between the page (mouse and scroll listeners) and the 3D scene.
 *
 * It is a plain object that both sides read and write directly. Changing it
 * never re-renders React, which keeps the animation smooth.
 */
export interface HeroInput {
  /** Mouse position over the hero: -1 at the left edge, 1 at the right edge. */
  pointerX: number;
  /** Mouse position over the hero: -1 at the bottom edge, 1 at the top edge. */
  pointerY: number;
  /** True while the mouse is over the hero section. */
  pointerInside: boolean;
  /** 0 while the hero is fully on screen, 1 once it has scrolled out of view. */
  scroll: number;
  /** True while the visitor is dragging the globe. */
  dragging: boolean;
  /** How far the mouse moved (in pixels) since the scene last read these values. */
  dragX: number;
  dragY: number;
  /** Written by the scene: true while the mouse is over the globe. */
  overGlobe: boolean;
  /** Called by the scene when `overGlobe` changes, so the page can change the cursor. */
  onGlobeHover?: (over: boolean) => void;
}

export function createHeroInput(): HeroInput {
  return {
    pointerX: 0,
    pointerY: 0,
    pointerInside: false,
    scroll: 0,
    dragging: false,
    dragX: 0,
    dragY: 0,
    overGlobe: false,
  };
}
