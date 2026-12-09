import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import HeroFallback from './HeroFallback';
import { createHeroInput } from '../three/heroInput';
import type { HeroInput } from '../three/heroInput';
import { useCan3D } from '../utils/motion';
import { clamp01 } from '../utils/math';
import '../assets/styles/Hero3D.scss';

/*
 * The background of the hero section. It always shows the original wave
 * artwork plus a static globe picture. On devices that can handle it, it then
 * downloads the 3D scene in the background and fades it in.
 *
 * The 3D scene is "lazy-loaded": three.js and the scene code are a separate
 * file that phones and reduced-motion visitors never download.
 */
const HeroScene = React.lazy(() => import(/* webpackChunkName: "hero-3d" */ '../three/HeroScene'));

const PAUSE_KEY = 'portfolio-hero-3d-paused';

function readPaused(): boolean {
  try {
    return window.localStorage.getItem(PAUSE_KEY) === '1';
  } catch {
    return false;
  }
}

function savePaused(paused: boolean) {
  try {
    window.localStorage.setItem(PAUSE_KEY, paused ? '1' : '0');
  } catch {
    // Storage blocked (private mode): the choice just isn't remembered.
  }
}

/** If the 3D scene fails to load or start, show the static picture instead of a broken page. */
class SceneBoundary extends React.Component<{ onError: () => void; children?: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('The 3D hero could not start, so the static version is shown instead.', error);
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface Hero3DProps {
  mode: 'dark' | 'light';
}

export default function Hero3D({ mode }: Hero3DProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [input] = useState<HeroInput>(createHeroInput);
  const can3D = useCan3D();
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState !== 'hidden');
  const [paused, setPaused] = useState(readPaused);
  const [dragged, setDragged] = useState(false);

  const enabled = can3D && !failed;
  // Only draw frames while the hero is on screen, the tab is visible and the visitor hasn't paused it.
  const active = enabled && inView && pageVisible && !paused;

  // Wait until the browser has finished showing the page before downloading the 3D code.
  // If the visitor paused the animation on an earlier visit, wait until they press play.
  useEffect(() => {
    if (!enabled || started || paused) return undefined;
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setStarted(true), { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setStarted(true), 600);
    return () => window.clearTimeout(id);
  }, [enabled, started, paused]);

  useEffect(() => {
    if (!enabled) setReady(false);
  }, [enabled]);

  // Notice when the hero scrolls out of view.
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(root);
    return () => observer.disconnect();
  }, [enabled]);

  // Notice when the browser tab is hidden.
  useEffect(() => {
    const onVisibilityChange = () => setPageVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Mouse and scroll tracking, shared with the 3D scene through `input`.
  useEffect(() => {
    const root = rootRef.current;
    const section = root?.parentElement;
    if (!enabled || !root || !section) return undefined;
    const moving = !paused;
    let rect = root.getBoundingClientRect();
    let frame = 0;

    const update = () => {
      frame = 0;
      rect = root.getBoundingClientRect();
      input.scroll = clamp01(-rect.top / Math.max(rect.height, 1));
      if (moving) {
        // These CSS variables drive the gentle parallax of the hero text (see Hero3D.scss).
        section.style.setProperty('--hero-scroll', input.scroll.toFixed(3));
        section.style.setProperty('--hero-px', (input.pointerInside ? input.pointerX : 0).toFixed(3));
        section.style.setProperty('--hero-py', (input.pointerInside ? input.pointerY : 0).toFixed(3));
      }
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const x = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const y = -(((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
      input.pointerX = x;
      input.pointerY = y;
      input.pointerInside = x >= -1 && x <= 1 && y >= -1 && y <= 1;
      if (input.dragging) {
        input.dragX += event.movementX;
        input.dragY += event.movementY;
      }
      schedule();
    };
    const onPointerLeavePage = () => {
      input.pointerInside = false;
      schedule();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!moving || event.button !== 0 || event.pointerType === 'touch' || !input.overGlobe) return;
      const target = event.target as Element | null;
      if (target && target.closest('a, button, input, textarea, select, label')) return;
      input.dragging = true;
      input.dragX = 0;
      input.dragY = 0;
      section.classList.add('hero-3d--grabbing');
      try {
        section.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is a nice-to-have.
      }
      setDragged(true);
      event.preventDefault();
    };
    const onPointerUp = () => {
      if (!input.dragging) return;
      input.dragging = false;
      section.classList.remove('hero-3d--grabbing');
    };

    input.onGlobeHover = (over) => section.classList.toggle('hero-3d--grab', over && moving);
    section.classList.toggle('hero-3d--parallax', moving);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeavePage);
    section.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    update();

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeavePage);
      section.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      if (frame) window.cancelAnimationFrame(frame);
      input.onGlobeHover = undefined;
      input.dragging = false;
      input.overGlobe = false;
      section.classList.remove('hero-3d--grab', 'hero-3d--grabbing', 'hero-3d--parallax');
      section.style.removeProperty('--hero-scroll');
      section.style.removeProperty('--hero-px');
      section.style.removeProperty('--hero-py');
    };
  }, [enabled, paused, input]);

  // When drawing stops, make sure the "grab" cursor does not stay behind.
  useEffect(() => {
    if (active) return;
    input.overGlobe = false;
    rootRef.current?.parentElement?.classList.remove('hero-3d--grab');
  }, [active, input]);

  const handleReady = useCallback(() => setReady(true), []);
  const handleFail = useCallback(() => setFailed(true), []);
  const togglePaused = useCallback(() => {
    const next = !paused;
    setPaused(next);
    savePaused(next);
  }, [paused]);

  const showScene = enabled && started;
  const isReady = enabled && ready;
  // The play button must stay reachable even if the scene was paused before it ever started.
  const showControls = isReady || (enabled && paused);

  return (
    <>
      <div ref={rootRef} className={`hero-3d${isReady ? ' is-ready' : ''}`} aria-hidden="true">
        <div className="hero-3d__bg" />
        <HeroFallback />
        {showScene && (
          <div className="hero-3d__scene">
            <SceneBoundary onError={handleFail}>
              <Suspense fallback={null}>
                <HeroScene mode={mode} active={active} input={input} onReady={handleReady} onFail={handleFail} />
              </Suspense>
            </SceneBoundary>
          </div>
        )}
      </div>
      {showControls && (
        <div className="hero-3d__controls">
          {!paused && !dragged && <span className="hero-3d__hint">Drag the globe to spin it</span>}
          <button
            type="button"
            className="hero-3d__toggle"
            onClick={togglePaused}
            aria-pressed={paused}
            aria-label="Pause background animation"
            title={paused ? 'Play the animation' : 'Pause the animation'}
          >
            {paused ? <PlayArrowRoundedIcon fontSize="small" /> : <PauseRoundedIcon fontSize="small" />}
          </button>
        </div>
      )}
    </>
  );
}
