import * as THREE from 'three';
import { createNetworkGlobe } from './NetworkGlobe';
import { createWaveRibbon } from './WaveRibbon';
import { createStarfield } from './Starfield';
import type { HeroInput } from './heroInput';
import type { ThemeMode } from './palette';
import type { FrameInfo, SceneLayer } from './sceneTypes';
import { CAMERA_FOV, CAMERA_Z, damp } from '../utils/math';

/*
 * Runs the 3D hero: creates the WebGL canvas, draws the scene every frame
 * while it is "active", and keeps it light on a laptop:
 * - never draws more than 1.5 pixels per CSS pixel,
 * - lowers the resolution by itself if the frame rate drops,
 * - stops drawing completely when it is not active (off screen, tab hidden, paused).
 */

const MAX_PIXEL_RATIO = 1.5;
const MIN_PIXEL_RATIO = 0.75;

export interface HeroEngine {
  /** Start (true) or stop (false) drawing frames. */
  setActive(active: boolean): void;
  setMode(mode: ThemeMode): void;
  /** Stop everything and free the graphics memory. */
  dispose(): void;
}

interface EngineCallbacks {
  /** The first frames are on screen. */
  onReady: () => void;
  /** This device can't run the scene smoothly (or the graphics chip reset): show the static picture. */
  onFail: () => void;
}

export function createHeroEngine(
  host: HTMLElement,
  input: HeroInput,
  mode: ThemeMode,
  callbacks: EngineCallbacks
): HeroEngine {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    depth: false,
    stencil: false,
    powerPreference: 'default',
  });
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = 'hero-3d__gl';
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 60);
  camera.position.set(0, 0, CAMERA_Z);
  const layers: SceneLayer[] = [createStarfield(), createWaveRibbon(), createNetworkGlobe()];
  layers.forEach((layer) => {
    layer.setMode(mode);
    scene.add(layer.object);
  });

  const maxPixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const frame: FrameInfo = { dt: 0, camera, width: 0, height: 0, pixelRatio: maxPixelRatio, input };
  const rig = { x: 0, y: 0, scroll: 0 };
  const lookAt = new THREE.Vector3();
  const quality = { frames: 0, time: 0, warmup: 2, slow: 0, fast: 0, crawling: 0, raises: 0 };
  let running = false;
  let disposed = false;
  let rafId = 0;
  let lastTime = 0;
  let framesDrawn = 0;

  function applySize() {
    renderer.setPixelRatio(frame.pixelRatio);
    renderer.setSize(frame.width, frame.height, false);
    camera.aspect = frame.width / frame.height;
    camera.updateProjectionMatrix();
    layers.forEach((layer) => layer.resize?.(frame.width, frame.height));
  }

  /** The camera drifts with the mouse (parallax) and pulls back as the hero scrolls away. */
  function moveCamera(dt: number) {
    rig.x = damp(rig.x, input.pointerInside ? input.pointerX : 0, 2.2, dt);
    rig.y = damp(rig.y, input.pointerInside ? input.pointerY : 0, 2.2, dt);
    rig.scroll = damp(rig.scroll, input.scroll, 9, dt);
    camera.position.set(rig.x * 0.65, rig.y * 0.4 - rig.scroll * 0.6, CAMERA_Z + rig.scroll * 3.2);
    camera.lookAt(lookAt.set(rig.x * 0.12, -rig.scroll * 1.1, 0));
    camera.updateMatrixWorld();
  }

  function draw(dt: number) {
    frame.dt = dt;
    moveCamera(dt);
    layers.forEach((layer) => layer.update(frame));
    renderer.render(scene, camera);
  }

  function measure() {
    if (disposed) return;
    const rect = host.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    if (width === frame.width && height === frame.height) return;
    frame.width = width;
    frame.height = height;
    applySize();
    if (!running) draw(0); // resizing clears the canvas, so redraw the still picture
  }

  /**
   * Watches the frame rate once per second. If the laptop struggles, it lowers
   * the resolution step by step; if it copes easily, it raises it again (at
   * most twice, so it never flip-flops). If even the lowest setting crawls,
   * it gives up and the page shows the static picture instead.
   */
  function adaptQuality(seconds: number) {
    const q = quality;
    if (seconds > 0.25) return; // a hiccup (tab switch, pause): not a fair sample
    q.frames += 1;
    q.time += seconds;
    if (q.time < 1) return;
    const fps = q.frames / q.time;
    q.frames = 0;
    q.time = 0;
    if (q.warmup > 0) {
      q.warmup -= 1; // the first seconds include start-up work
      return;
    }
    q.slow = fps < 45 ? q.slow + 1 : 0;
    q.fast = fps > 57 ? q.fast + 1 : 0;
    q.crawling = fps < 20 ? q.crawling + 1 : 0;
    const floor = fps < 28 ? MIN_PIXEL_RATIO : Math.min(1, maxPixelRatio);
    let next = frame.pixelRatio;
    if (q.slow >= 2 && frame.pixelRatio > floor + 0.01) {
      q.slow = 0;
      next = Math.max(floor, frame.pixelRatio - 0.25);
    } else if (q.fast >= 6 && q.raises < 2 && frame.pixelRatio < maxPixelRatio - 0.01) {
      q.fast = 0;
      q.raises += 1;
      next = Math.min(maxPixelRatio, frame.pixelRatio + 0.25);
    }
    if (next !== frame.pixelRatio) {
      frame.pixelRatio = next;
      applySize();
    }
    if (q.crawling >= 4 && frame.pixelRatio <= MIN_PIXEL_RATIO + 0.01) callbacks.onFail();
  }

  function tick(now: number) {
    rafId = window.requestAnimationFrame(tick);
    const seconds = lastTime ? (now - lastTime) / 1000 : 1 / 60;
    lastTime = now;
    draw(Math.min(seconds, 1 / 20));
    adaptQuality(seconds);
    if (framesDrawn < 3) {
      framesDrawn += 1;
      if (framesDrawn === 3) callbacks.onReady();
    }
  }

  function setActive(active: boolean) {
    if (disposed || active === running) return;
    running = active;
    if (active) {
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
    } else {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // If the graphics chip resets, fall back to the static picture.
  const onContextLost = (event: Event) => {
    event.preventDefault();
    if (!disposed) callbacks.onFail();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
  resizeObserver?.observe(host);
  window.addEventListener('resize', measure);
  measure();

  return {
    setActive,

    setMode(nextMode: ThemeMode) {
      layers.forEach((layer) => layer.setMode(nextMode));
      if (!running && !disposed) draw(0);
    },

    dispose() {
      if (disposed) return;
      setActive(false);
      disposed = true;
      resizeObserver?.disconnect();
      window.removeEventListener('resize', measure);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      layers.forEach((layer) => layer.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
