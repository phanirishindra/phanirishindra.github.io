import { useEffect } from 'react';
import { clamp, clamp01, easeOutCubic } from '../utils/math';

/*
 * Scroll-driven 3D transitions between sections.
 *
 * As you scroll down, each section's heading stands up from lying flat, and
 * the cards rise out of the page in 3D. As things leave at the top of the
 * screen they lean back and fade a little. Scrolling back up plays it in
 * reverse, because everything follows the scroll position.
 *
 * Where each element sits on the page is measured once (and again whenever
 * the page layout changes). While scrolling, only some quick maths runs and a
 * CSS transform is set, which the graphics chip handles cheaply.
 */

interface Effect {
  /** How far below its place the element starts, in pixels. */
  y: number;
  /** How far "into" the screen it starts, in pixels (negative = further away). */
  z: number;
  /** How far it starts tipped back, in degrees. */
  rotateX: number;
  /** How far it sinks back while leaving at the top. */
  exitZ: number;
  /** How far it leans while leaving at the top, in degrees. */
  exitRotateX: number;
  /** The point it pivots around (CSS transform-origin). */
  origin: string;
  /** How see-through it starts: 1 = invisible. */
  fade: number;
}

type EffectName = 'heading' | 'card' | 'soft';

const EFFECTS: Record<EffectName, Effect> = {
  // Headings pivot on their bottom-left corner, where the text starts, so the letters don't lean sideways.
  heading: { y: 24, z: -40, rotateX: 72, exitZ: -60, exitRotateX: -20, origin: '0% 100%', fade: 1 },
  card: { y: 90, z: -180, rotateX: 28, exitZ: -140, exitRotateX: -14, origin: '50% 100%', fade: 0.95 },
  soft: { y: 50, z: -90, rotateX: 12, exitZ: -60, exitRotateX: -8, origin: '50% 50%', fade: 0.9 },
};

/** Which elements move, and how. The timeline cards have their own 3D animation in Effects3D.scss. */
const TARGETS: Array<[string, EffectName]> = [
  ['#expertise h1', 'heading'],
  ['#expertise .skill', 'card'],
  ['#history h1', 'heading'],
  ['#projects h1', 'heading'],
  ['#projects .project', 'card'],
  ['#contact h1', 'heading'],
  ['#contact .contact_wrapper > p', 'soft'],
  ['#contact .contact-form', 'soft'],
];

/** The part of the screen height over which an element moves into place (0.4 = 40%). */
const ENTER_DISTANCE = 0.4;
/** The top part of the screen where elements lean back as they leave. */
const EXIT_DISTANCE = 0.2;
/** Cards side by side start one after another, this much later each. */
const STAGGER = 0.12;

interface Item {
  el: HTMLElement;
  effect: Effect;
  /** Distance from the top of the page, in pixels. */
  top: number;
  height: number;
  delay: number;
  /** Scroll distance over which this element moves into place. */
  range: number;
}

/** The element's distance from the top of the page, ignoring any transforms. */
function pageTop(el: HTMLElement): number {
  let top = 0;
  let node: HTMLElement | null = el;
  while (node) {
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return top;
}

function clearStyle(el: HTMLElement) {
  el.style.transform = '';
  el.style.transformOrigin = '';
  el.style.opacity = '';
}

export default function useScroll3D(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return undefined;

    let items: Item[] = [];
    let frame = 0;
    let viewportHeight = window.innerHeight;
    let strength = 1;
    // The last style written to each element, so nothing is written twice.
    const lastStyle = new WeakMap<HTMLElement, string>();

    const measure = () => {
      viewportHeight = window.innerHeight;
      strength = window.innerWidth < 768 ? 0.6 : 1; // gentler on phones
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - viewportHeight);
      const fullRange = viewportHeight * ENTER_DISTANCE;
      const next: Item[] = [];

      TARGETS.forEach(([selector, effectName]) => {
        let rowTop = Number.NaN;
        let column = 0;
        Array.from(document.querySelectorAll<HTMLElement>(selector)).forEach((el) => {
          const top = pageTop(el);
          // Cards on the same row (same top) start one after another.
          if (Math.abs(top - rowTop) < 4) {
            column += 1;
          } else {
            rowTop = top;
            column = 0;
          }
          const delay = column * STAGGER;
          // Near the end of the page there may not be enough scroll left to finish
          // the animation, so those elements finish over a shorter distance.
          const topAtEnd = top - maxScroll;
          const range = clamp((viewportHeight - topAtEnd) / (1 + delay), 40, fullRange);
          next.push({ el, effect: EFFECTS[effectName], top, height: el.offsetHeight, delay, range });
        });
      });

      // Elements that are no longer on the page lose their styles.
      items.forEach((item) => {
        if (!next.some((other) => other.el === item.el)) {
          clearStyle(item.el);
          lastStyle.delete(item.el);
        }
      });
      items = next;
    };

    const update = () => {
      frame = 0;
      const scrollY = window.scrollY;
      const vh = viewportHeight;

      items.forEach((item) => {
        const { el, effect } = item;
        const top = item.top - scrollY;
        const bottom = top + item.height;
        const enter = clamp01((vh - top) / item.range - item.delay); // 0 = below the screen, 1 = in place
        const exit = clamp01(1 - bottom / (vh * EXIT_DISTANCE)); // 1 = gone past the top
        const away = 1 - easeOutCubic(enter);
        const leaving = exit * exit;

        let style = '';
        if (away > 0.001 || leaving > 0.001) {
          const y = effect.y * away * strength;
          const z = (effect.z * away + effect.exitZ * leaving) * strength;
          const rotateX = (effect.rotateX * away + effect.exitRotateX * leaving) * strength;
          const opacity = clamp01(1 - away * effect.fade - leaving * 0.5);
          style = `perspective(1000px) translate3d(0, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rotateX.toFixed(2)}deg)|${opacity.toFixed(3)}`;
        }

        if (lastStyle.get(el) === style) return;
        lastStyle.set(el, style);
        if (!style) {
          clearStyle(el); // settled: back to a normal, flat element
          return;
        }
        const [transform, opacity] = style.split('|');
        el.style.transformOrigin = effect.origin;
        el.style.transform = transform;
        el.style.opacity = opacity;
      });
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const remeasure = () => {
      measure();
      schedule();
    };

    measure();
    update();

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', remeasure);
    // Images and fonts loading change the page height: measure again when that happens.
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(remeasure) : null;
    observer?.observe(document.body);

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', remeasure);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      items.forEach((item) => clearStyle(item.el));
      items = [];
    };
  }, [enabled]);
}
