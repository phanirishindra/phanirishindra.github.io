import React, { useMemo } from 'react';
import { createGlobeGraph, GLOBE_BASE_TILT, GLOBE_START_TURN } from '../three/graph';

/*
 * The static version of the hero globe: the same dots and links, drawn once
 * as a flat SVG picture. It is shown on phones, for reduced motion, on slow
 * devices, and while the 3D scene loads. It costs no animation at all.
 */

interface Dot {
  x: number;
  y: number;
  r: number;
  opacity: number;
}

interface Link {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  opacity: number;
}

function projectGlobe(): { dots: Dot[]; links: Link[] } {
  const graph = createGlobeGraph();
  const cosY = Math.cos(GLOBE_START_TURN);
  const sinY = Math.sin(GLOBE_START_TURN);
  const cosX = Math.cos(GLOBE_BASE_TILT);
  const sinX = Math.sin(GLOBE_BASE_TILT);

  // Turn each point the same way the 3D globe starts, then flatten it onto the page.
  const points = Array.from({ length: graph.count }, (_, i) => {
    const x = graph.positions[i * 3];
    const y = graph.positions[i * 3 + 1];
    const z = graph.positions[i * 3 + 2];
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    // depth: 1 = facing you, 0 = far side
    return { x: x1, y: -y2, depth: (z2 + 1) / 2 };
  });

  const links: Link[] = [];
  for (let e = 0; e < graph.edges.length / 2; e++) {
    const a = points[graph.edges[e * 2]];
    const b = points[graph.edges[e * 2 + 1]];
    const longLink = e >= graph.surfaceEdgeCount;
    const depth = (a.depth + b.depth) / 2;
    links.push({
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      opacity: (0.08 + 0.55 * depth) * (longLink ? 0.45 : 1),
    });
  }

  const dots = points
    .map((p) => ({ x: p.x, y: p.y, r: 0.012 + 0.016 * p.depth, opacity: 0.25 + 0.75 * p.depth }))
    .sort((a, b) => a.opacity - b.opacity);

  return { dots, links };
}

export default function HeroFallback() {
  const { dots, links } = useMemo(projectGlobe, []);

  return (
    <div className="hero-3d__fallback">
      <svg viewBox="-1.3 -1.3 2.6 2.6" focusable="false">
        <defs>
          <radialGradient id="hero-globe-glow">
            <stop offset="0" className="hero-3d__glow-stop" stopOpacity="0.35" />
            <stop offset="0.55" className="hero-3d__glow-stop" stopOpacity="0.08" />
            <stop offset="1" className="hero-3d__glow-stop" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hero-globe-ink" gradientUnits="userSpaceOnUse" x1="-1" y1="-1" x2="1" y2="1">
            <stop offset="0" className="hero-3d__ink-a" />
            <stop offset="1" className="hero-3d__ink-b" />
          </linearGradient>
        </defs>
        <circle r="1.25" fill="url(#hero-globe-glow)" />
        <g stroke="url(#hero-globe-ink)" fill="none">
          {links.map((link, i) => (
            <line
              key={i}
              x1={link.x1}
              y1={link.y1}
              x2={link.x2}
              y2={link.y2}
              strokeOpacity={link.opacity}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
        <g fill="url(#hero-globe-ink)">
          {dots.map((dot, i) => (
            <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} opacity={dot.opacity} />
          ))}
        </g>
      </svg>
    </div>
  );
}
