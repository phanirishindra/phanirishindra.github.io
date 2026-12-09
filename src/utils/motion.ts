import { useEffect, useState } from 'react';

/** True while the CSS media query matches; updates live (for example when the window is resized). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const list = window.matchMedia(query);
    const onChange = () => setMatches(list.matches);
    onChange();
    if (typeof list.addEventListener === 'function') {
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    }
    list.addListener(onChange); // older Safari
    return () => list.removeListener(onChange);
  }, [query]);

  return matches;
}

/** True if the visitor asked their system for less motion (Windows: Settings > Accessibility > Visual effects > Animation effects off). */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

type ForceMode = 'on' | 'off' | null;

/** Lets you force the 3D hero on or off by adding ?3d=on or ?3d=off to the address. */
function readForceParam(): ForceMode {
  try {
    const value = new URLSearchParams(window.location.search).get('3d');
    if (value === 'on' || value === '1') return 'on';
    if (value === 'off' || value === '0') return 'off';
  } catch {
    // Unusual browser without URLSearchParams: no override.
  }
  return null;
}

let webgl2Support: boolean | null = null;

/**
 * True if the browser can draw WebGL 2 on a real graphics chip. A browser that
 * would fall back to slow software drawing answers false.
 */
export function hasWebGL2(): boolean {
  if (webgl2Support !== null) return webgl2Support;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    webgl2Support = gl !== null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl2Support = false;
  }
  return webgl2Support;
}

interface NavigatorHints {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

/** A rough guess based on what the browser tells us: little memory, few processor cores or Data Saver on. */
export function isLowEndDevice(): boolean {
  const nav = navigator as Navigator & NavigatorHints;
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return true;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4) return true;
  return false;
}

/**
 * Decides whether to show the live 3D hero. The static picture is shown instead for:
 * - visitors who prefer reduced motion,
 * - small screens and touch-first devices (phones, tablets),
 * - low-end devices and Data Saver mode,
 * - browsers without hardware-accelerated WebGL 2.
 */
export function useCan3D(): boolean {
  const reducedMotion = usePrefersReducedMotion();
  const wideScreen = useMediaQuery('(min-width: 900px)');
  const touchFirst = useMediaQuery('(pointer: coarse)');
  const [force] = useState(readForceParam);
  const [lowEnd] = useState(isLowEndDevice);

  if (force === 'off') return false;
  if (force === 'on') return hasWebGL2();
  return !reducedMotion && wideScreen && !touchFirst && !lowEnd && hasWebGL2();
}
