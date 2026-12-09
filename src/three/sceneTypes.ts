import type * as THREE from 'three';
import type { HeroInput } from './heroInput';
import type { ThemeMode } from './palette';

/** What every part of the scene gets on each frame. */
export interface FrameInfo {
  /** Seconds since the last frame, capped so a hiccup never causes a big jump. 0 = just redraw. */
  dt: number;
  camera: THREE.PerspectiveCamera;
  /** Size of the canvas in CSS pixels. */
  width: number;
  height: number;
  /** Device pixels drawn per CSS pixel (lowered automatically on slow devices). */
  pixelRatio: number;
  input: HeroInput;
}

/** One part of the scene: the globe, the wave ribbon or the background dust. */
export interface SceneLayer {
  object: THREE.Object3D;
  update(frame: FrameInfo): void;
  setMode(mode: ThemeMode): void;
  resize?(width: number, height: number): void;
  dispose(): void;
}
