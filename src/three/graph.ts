/**
 * The hero globe is a small "link graph": dots spread evenly over a sphere,
 * each joined to its nearest neighbours, plus a few long links through the
 * middle. It is a nod to the crawling and graph re-ranking in my RAG projects.
 *
 * This file has no three.js code in it, so the static fallback (an SVG) can
 * draw the same globe without downloading the 3D library.
 */

/** Starting angles of the globe, shared by the 3D scene and the static SVG so they line up. */
export const GLOBE_START_TURN = 0.6;
export const GLOBE_BASE_TILT = -0.28;

export interface GlobeGraph {
  /** How many nodes (dots) the globe has. */
  count: number;
  /** x, y, z of every node, on a sphere with a radius of about 1. */
  positions: Float32Array;
  /** Node index pairs, one pair per line: [a0, b0, a1, b1, ...]. */
  edges: Uint16Array;
  /** The first `surfaceEdgeCount` lines join close neighbours; the rest are long links. */
  surfaceEdgeCount: number;
  /** neighbors[i] lists the nodes that node i is joined to. */
  neighbors: number[][];
}

/** Small seeded random number generator, so the globe looks the same on every visit. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGlobeGraph(count = 110, nearest = 3, longLinks = 9, seed = 7): GlobeGraph {
  const random = createRandom(seed);
  const positions = new Float32Array(count * 3);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const jitter = 0.11;

  // Spread the nodes evenly over the sphere (a "Fibonacci sphere"),
  // then nudge each one a little so it looks hand-made rather than perfect.
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const ring = Math.sqrt(1 - y * y);
    const angle = goldenAngle * i;
    const x = Math.cos(angle) * ring + (random() - 0.5) * jitter;
    const yj = y + (random() - 0.5) * jitter;
    const z = Math.sin(angle) * ring + (random() - 0.5) * jitter;
    const length = Math.sqrt(x * x + yj * yj + z * z) || 1;
    const radius = 0.95 + random() * 0.08;
    positions[i * 3] = (x / length) * radius;
    positions[i * 3 + 1] = (yj / length) * radius;
    positions[i * 3 + 2] = (z / length) * radius;
  }

  const distanceSq = (a: number, b: number) => {
    const dx = positions[a * 3] - positions[b * 3];
    const dy = positions[a * 3 + 1] - positions[b * 3 + 1];
    const dz = positions[a * 3 + 2] - positions[b * 3 + 2];
    return dx * dx + dy * dy + dz * dz;
  };

  const seen = new Set<number>();
  const pairs: number[] = [];
  const addEdge = (a: number, b: number) => {
    const low = Math.min(a, b);
    const high = Math.max(a, b);
    const key = low * count + high;
    if (low === high || seen.has(key)) return;
    seen.add(key);
    pairs.push(low, high);
  };

  // Join every node to its closest neighbours.
  const others: number[] = [];
  for (let i = 0; i < count; i++) {
    others.length = 0;
    for (let j = 0; j < count; j++) {
      if (j !== i) others.push(j);
    }
    others.sort((a, b) => distanceSq(i, a) - distanceSq(i, b));
    for (let n = 0; n < nearest; n++) addEdge(i, others[n]);
  }
  const surfaceEdgeCount = pairs.length / 2;

  // A few long links straight through the globe, between far-apart nodes.
  let attempts = 0;
  while (pairs.length / 2 < surfaceEdgeCount + longLinks && attempts < 400) {
    attempts += 1;
    const a = Math.floor(random() * count);
    const b = Math.floor(random() * count);
    if (distanceSq(a, b) > 1.8) addEdge(a, b);
  }

  const neighbors: number[][] = Array.from({ length: count }, () => []);
  for (let e = 0; e < pairs.length; e += 2) {
    neighbors[pairs[e]].push(pairs[e + 1]);
    neighbors[pairs[e + 1]].push(pairs[e]);
  }

  return { count, positions, edges: Uint16Array.from(pairs), surfaceEdgeCount, neighbors };
}
