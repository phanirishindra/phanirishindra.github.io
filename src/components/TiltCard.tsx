import React, { useEffect, useRef } from 'react';
import { useMediaQuery, usePrefersReducedMotion } from '../utils/motion';
import { clamp } from '../utils/math';

interface TiltCardProps {
  className?: string;
  /** How far the card may tilt, in degrees. */
  maxTilt?: number;
  children?: React.ReactNode;
}

/*
 * A card that tilts in 3D toward the mouse, with a soft light reflection.
 * While it tilts, its picture, title and text float at different depths
 * (see Effects3D.scss), so the card looks like it has layers.
 *
 * It only reacts to a real mouse: on phones and tablets, and for visitors who
 * prefer reduced motion, it stays a normal flat card.
 */
export default function TiltCard({ className, maxTilt = 9, children }: TiltCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLSpanElement>(null);
  const hasMouse = useMediaQuery('(hover: hover) and (pointer: fine)');
  const reducedMotion = usePrefersReducedMotion();
  const enabled = hasMouse && !reducedMotion;

  useEffect(() => {
    const root = rootRef.current;
    const inner = innerRef.current;
    const glare = glareRef.current;
    if (!enabled || !root || !inner || !glare) return undefined;

    let rect = root.getBoundingClientRect();
    let frame = 0;
    let x = 0; // -1 = left edge, 1 = right edge
    let y = 0; // -1 = top edge, 1 = bottom edge

    const draw = () => {
      frame = 0;
      // The edge under the mouse lifts toward the viewer.
      inner.style.transform = `rotateX(${(y * maxTilt).toFixed(2)}deg) rotateY(${(-x * maxTilt).toFixed(2)}deg)`;
      glare.style.setProperty('--glare-x', `${((x + 1) * 50).toFixed(1)}%`);
      glare.style.setProperty('--glare-y', `${((y + 1) * 50).toFixed(1)}%`);
    };

    const start = () => {
      // Measure the outer box, which never tilts, so the maths stays stable.
      rect = root.getBoundingClientRect();
      root.classList.add('is-tilting');
    };

    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') start();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      if (!root.classList.contains('is-tilting')) start();
      x = clamp(((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1, -1, 1);
      y = clamp(((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1, -1, 1);
      if (!frame) frame = window.requestAnimationFrame(draw);
    };

    const onPointerLeave = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      root.classList.remove('is-tilting');
      inner.style.transform = ''; // the CSS transition eases the card back flat
    };

    root.addEventListener('pointerenter', onPointerEnter);
    root.addEventListener('pointermove', onPointerMove, { passive: true });
    root.addEventListener('pointerleave', onPointerLeave);
    return () => {
      root.removeEventListener('pointerenter', onPointerEnter);
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerleave', onPointerLeave);
      onPointerLeave();
    };
  }, [enabled, maxTilt]);

  return (
    <div ref={rootRef} className={className ? `tilt-card ${className}` : 'tilt-card'}>
      <div ref={innerRef} className="tilt-card__inner">
        {children}
        <span ref={glareRef} className="tilt-card__glare" aria-hidden="true" />
      </div>
    </div>
  );
}
