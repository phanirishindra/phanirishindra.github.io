/** Small maths helpers shared by the 3D scene and the scroll effects. */

/** Where the 3D camera sits (distance from the centre of the scene) and how wide it sees. */
export const CAMERA_Z = 9;
export const CAMERA_FOV = 42;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

/**
 * Moves `current` part of the way toward `target`. The bigger `speed` is, the
 * faster it catches up. Using the frame time `dt` keeps the motion the same on
 * a 60 Hz and a 144 Hz screen.
 */
export function damp(current: number, target: number, speed: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-speed * dt));
}

/** Starts fast and slows down at the end: 0 -> 0, 1 -> 1. */
export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
