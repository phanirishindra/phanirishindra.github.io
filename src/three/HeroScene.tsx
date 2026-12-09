import React, { useEffect, useRef } from 'react';
import { createHeroEngine } from './heroEngine';
import type { HeroEngine } from './heroEngine';
import type { HeroInput } from './heroInput';
import type { ThemeMode } from './palette';

/*
 * React wrapper around the 3D engine. This file, and everything it imports
 * (including three.js), is a separate download that is only fetched on devices
 * that will actually show the 3D hero. See src/components/Hero3D.tsx.
 */

export interface HeroSceneProps {
  mode: ThemeMode;
  /** false = stop drawing frames (hero scrolled away, tab hidden or animation paused). */
  active: boolean;
  input: HeroInput;
  /** Called once the first frames are on screen, so the page can fade the scene in. */
  onReady: () => void;
  /** Called if the scene can't run (no WebGL, too slow or the graphics chip reset). */
  onFail: () => void;
}

function startEngine(
  host: HTMLElement,
  input: HeroInput,
  mode: ThemeMode,
  onReady: () => void,
  onFail: () => void
): HeroEngine | null {
  try {
    return createHeroEngine(host, input, mode, { onReady, onFail });
  } catch (error) {
    console.warn('WebGL could not start, so the static hero is shown instead.', error);
    return null;
  }
}

export default function HeroScene({ mode, active, input, onReady, onFail }: HeroSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<HeroEngine | null>(null);
  const latest = useRef({ mode, active });
  latest.current = { mode, active };

  // Create the engine once, and clean it up when the hero goes away.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const engine = startEngine(host, input, latest.current.mode, onReady, onFail);
    if (!engine) {
      onFail();
      return undefined;
    }
    engine.setActive(latest.current.active);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [input, onReady, onFail]);

  useEffect(() => {
    engineRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    engineRef.current?.setActive(active);
  }, [active]);

  return <div ref={hostRef} className="hero-3d__canvas" />;
}
