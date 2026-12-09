import * as THREE from 'three';
import { createGlobeGraph, createRandom, GLOBE_BASE_TILT, GLOBE_START_TURN } from './graph';
import type { GlobeGraph } from './graph';
import { PALETTES } from './palette';
import type { ThemeMode } from './palette';
import type { FrameInfo, SceneLayer } from './sceneTypes';
import { CAMERA_FOV, CAMERA_Z, clamp, clamp01, damp, easeOutCubic } from '../utils/math';

/*
 * The globe on the right of the hero: glowing dots joined by thin lines, with
 * small "data packets" hopping from dot to dot like a web crawler following
 * links. It tilts toward the mouse, lights up near the cursor and can be
 * dragged to spin. The whole globe takes 6 draw calls.
 */

const PACKET_COUNT = 22;
/** Dots per packet: one bright head and a fading tail. */
const TRAIL = 4;
/** Slow spin when nobody is touching the globe (radians per second). */
const IDLE_SPIN = 0.11;
const INTRO_SECONDS = 2.2;

// ---------- Shaders (small programs that run on the graphics chip) ----------

/** Round, soft dots. Used for the globe's dots, the packets and the centre glow. */
const DOT_FRAGMENT = /* glsl */ `
uniform float uOpacity;
uniform float uHalo;
uniform float uCoreAmount;
uniform vec3 uHot;
varying vec3 vColor;
varying float vAlpha;
varying float vGlow;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float halo = 1.0 - smoothstep(0.0, 0.5, d);
  halo *= halo;
  float core = 1.0 - smoothstep(0.08, 0.2, d);
  vec3 color = mix(vColor, uHot, clamp(core * 0.6 + vGlow * 0.7, 0.0, 1.0));
  float alpha = (halo * uHalo + core * uCoreAmount) * vAlpha * uOpacity;
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`;

const NODE_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uIntro;
uniform float uSize;
uniform float uPixelRatio;
uniform float uRadius;
uniform float uAspect;
uniform float uHover;
uniform vec2 uPointer;
uniform vec3 uColorA;
uniform vec3 uColorB;
attribute float aTone;
attribute float aSize;
attribute float aSeed;
attribute float aReveal;
varying vec3 vColor;
varying float vAlpha;
varying float vGlow;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  // 1.0 on the side facing the camera, 0.0 on the far side.
  float front = clamp((mvPosition.z - mvCenter.z) / uRadius * 0.5 + 0.5, 0.0, 1.0);
  vec4 clipPosition = projectionMatrix * mvPosition;
  vec2 screen = clipPosition.xy / clipPosition.w;
  float pointerDistance = length((screen - uPointer) * vec2(uAspect, 1.0));
  float glow = uHover * (1.0 - smoothstep(0.0, 0.3, pointerDistance)) * (0.3 + 0.7 * front);
  float reveal = smoothstep(aReveal, aReveal + 0.25, uIntro * 1.25);
  float twinkle = 0.78 + 0.22 * sin(uTime * 1.6 + aSeed * 6.2831);
  gl_Position = clipPosition;
  gl_PointSize = uSize * aSize * uPixelRatio * reveal * (1.0 + glow * 1.3) * (9.0 / -mvPosition.z);
  vColor = mix(uColorA, uColorB, aTone);
  vAlpha = mix(0.22, 1.0, front) * reveal * twinkle;
  vGlow = glow;
}
`;

const PACKET_VERTEX = /* glsl */ `
uniform float uIntro;
uniform float uSize;
uniform float uPixelRatio;
uniform float uRadius;
uniform vec3 uColor;
attribute float aSize;
attribute float aAlpha;
varying vec3 vColor;
varying float vAlpha;
varying float vGlow;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float front = clamp((mvPosition.z - mvCenter.z) / uRadius * 0.5 + 0.5, 0.0, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = uSize * aSize * uPixelRatio * (9.0 / -mvPosition.z);
  vColor = uColor;
  vAlpha = aAlpha * mix(0.15, 1.0, front) * smoothstep(0.45, 1.0, uIntro);
  vGlow = 0.0;
}
`;

const EDGE_VERTEX = /* glsl */ `
uniform float uIntro;
uniform float uRadius;
uniform float uAspect;
uniform float uHover;
uniform vec2 uPointer;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uHot;
attribute float aTone;
attribute float aAlpha;
attribute float aReveal;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float front = clamp((mvPosition.z - mvCenter.z) / uRadius * 0.5 + 0.5, 0.0, 1.0);
  vec4 clipPosition = projectionMatrix * mvPosition;
  vec2 screen = clipPosition.xy / clipPosition.w;
  float glow = uHover * (1.0 - smoothstep(0.0, 0.32, length((screen - uPointer) * vec2(uAspect, 1.0))));
  float reveal = smoothstep(aReveal, aReveal + 0.3, uIntro * 1.3);
  gl_Position = clipPosition;
  vColor = mix(mix(uColorA, uColorB, aTone), uHot, glow * 0.6);
  vAlpha = aAlpha * mix(0.08, 0.7, front) * reveal * (1.0 + glow * 1.6);
}
`;

const EDGE_FRAGMENT = /* glsl */ `
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;

void main() {
  gl_FragColor = vec4(vColor, vAlpha * uOpacity);
  #include <colorspace_fragment>
}
`;

/** A see-through sphere that only shows a soft rim of light at its edge. */
const RIM_VERTEX = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const RIM_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec3 vNormal;
varying vec3 vView;

void main() {
  float facing = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
  float rim = pow(1.0 - facing, 3.0);
  gl_FragColor = vec4(uColor, rim * uOpacity);
  #include <colorspace_fragment>
}
`;

// ---------- Building the shapes ----------

interface Packet {
  from: number;
  to: number;
  progress: number;
  speed: number;
}

function buildGeometries(graph: GlobeGraph) {
  const random = createRandom(3);
  const { count, positions, edges, surfaceEdgeCount } = graph;
  // 0..1 colour position for each node, so the colours sweep across the globe.
  const tone = (i: number) => clamp01(0.5 + (positions[i * 3] - positions[i * 3 + 1]) * 0.38);

  const nodeTone = new Float32Array(count);
  const nodeSize = new Float32Array(count);
  const nodeSeed = new Float32Array(count);
  const nodeReveal = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    nodeTone[i] = tone(i);
    nodeSize[i] = random() < 0.1 ? 1.6 + random() * 0.5 : 0.7 + random() * 0.5;
    nodeSeed[i] = random();
    // Dots appear from the top of the globe to the bottom.
    nodeReveal[i] = clamp01((1 - positions[i * 3 + 1]) * 0.36 + random() * 0.25);
  }
  const nodes = new THREE.BufferGeometry();
  nodes.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  nodes.setAttribute('aTone', new THREE.BufferAttribute(nodeTone, 1));
  nodes.setAttribute('aSize', new THREE.BufferAttribute(nodeSize, 1));
  nodes.setAttribute('aSeed', new THREE.BufferAttribute(nodeSeed, 1));
  nodes.setAttribute('aReveal', new THREE.BufferAttribute(nodeReveal, 1));

  const edgeCount = edges.length / 2;
  const edgePosition = new Float32Array(edgeCount * 6);
  const edgeTone = new Float32Array(edgeCount * 2);
  const edgeAlpha = new Float32Array(edgeCount * 2);
  const edgeReveal = new Float32Array(edgeCount * 2);
  for (let e = 0; e < edgeCount; e++) {
    const a = edges[e * 2];
    const b = edges[e * 2 + 1];
    for (let end = 0; end < 2; end++) {
      const node = end === 0 ? a : b;
      const v = e * 2 + end;
      edgePosition[v * 3] = positions[node * 3];
      edgePosition[v * 3 + 1] = positions[node * 3 + 1];
      edgePosition[v * 3 + 2] = positions[node * 3 + 2];
      edgeTone[v] = nodeTone[node];
      edgeAlpha[v] = e < surfaceEdgeCount ? 1 : 0.4;
      // A line appears once both of its dots are visible.
      edgeReveal[v] = Math.max(nodeReveal[a], nodeReveal[b]);
    }
  }
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.BufferAttribute(edgePosition, 3));
  lines.setAttribute('aTone', new THREE.BufferAttribute(edgeTone, 1));
  lines.setAttribute('aAlpha', new THREE.BufferAttribute(edgeAlpha, 1));
  lines.setAttribute('aReveal', new THREE.BufferAttribute(edgeReveal, 1));

  const packetDots = PACKET_COUNT * TRAIL;
  const packetSize = new Float32Array(packetDots);
  const packetAlpha = new Float32Array(packetDots);
  for (let i = 0; i < packetDots; i++) {
    const tail = i % TRAIL;
    packetSize[i] = 1 - tail * 0.2;
    packetAlpha[i] = 1 - tail * 0.27;
  }
  const packetPosition = new THREE.BufferAttribute(new Float32Array(packetDots * 3), 3);
  packetPosition.setUsage(THREE.DynamicDrawUsage);
  const packets = new THREE.BufferGeometry();
  packets.setAttribute('position', packetPosition);
  packets.setAttribute('aSize', new THREE.BufferAttribute(packetSize, 1));
  packets.setAttribute('aAlpha', new THREE.BufferAttribute(packetAlpha, 1));

  // One big soft dot in the middle of the globe.
  const glow = new THREE.BufferGeometry();
  glow.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
  glow.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array([1]), 1));
  glow.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array([1]), 1));

  const rim = new THREE.SphereGeometry(1.08, 48, 32);
  const coreShape = new THREE.IcosahedronGeometry(0.36, 1);
  const core = new THREE.WireframeGeometry(coreShape);
  coreShape.dispose();

  return { nodes, lines, packets, glow, rim, core };
}

function buildMaterials() {
  const seeThrough = { transparent: true, depthWrite: false, depthTest: false };
  const nodes = new THREE.ShaderMaterial({
    ...seeThrough,
    vertexShader: NODE_VERTEX,
    fragmentShader: DOT_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uSize: { value: 20 },
      uPixelRatio: { value: 1 },
      uRadius: { value: 2 },
      uAspect: { value: 1 },
      uHover: { value: 0 },
      uPointer: { value: new THREE.Vector2() },
      uColorA: { value: new THREE.Color() },
      uColorB: { value: new THREE.Color() },
      uHot: { value: new THREE.Color() },
      uOpacity: { value: 1 },
      uHalo: { value: 0.5 },
      uCoreAmount: { value: 1 },
    },
  });
  const packets = new THREE.ShaderMaterial({
    ...seeThrough,
    vertexShader: PACKET_VERTEX,
    fragmentShader: DOT_FRAGMENT,
    uniforms: {
      uIntro: { value: 0 },
      uSize: { value: 15 },
      uPixelRatio: { value: 1 },
      uRadius: { value: 2 },
      uColor: { value: new THREE.Color() },
      uHot: { value: new THREE.Color() },
      uOpacity: { value: 1 },
      uHalo: { value: 0.5 },
      uCoreAmount: { value: 1 },
    },
  });
  const glow = new THREE.ShaderMaterial({
    ...seeThrough,
    vertexShader: PACKET_VERTEX,
    fragmentShader: DOT_FRAGMENT,
    uniforms: {
      uIntro: { value: 0 },
      uSize: { value: 150 },
      uPixelRatio: { value: 1 },
      uRadius: { value: 2 },
      uColor: { value: new THREE.Color() },
      uHot: { value: new THREE.Color() },
      uOpacity: { value: 0 },
      uHalo: { value: 1 },
      uCoreAmount: { value: 0 },
    },
  });
  const lines = new THREE.ShaderMaterial({
    ...seeThrough,
    vertexShader: EDGE_VERTEX,
    fragmentShader: EDGE_FRAGMENT,
    uniforms: {
      uIntro: { value: 0 },
      uRadius: { value: 2 },
      uAspect: { value: 1 },
      uHover: { value: 0 },
      uPointer: { value: new THREE.Vector2() },
      uColorA: { value: new THREE.Color() },
      uColorB: { value: new THREE.Color() },
      uHot: { value: new THREE.Color() },
      uOpacity: { value: 1 },
    },
  });
  const rim = new THREE.ShaderMaterial({
    ...seeThrough,
    vertexShader: RIM_VERTEX,
    fragmentShader: RIM_FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color() },
      uOpacity: { value: 0 },
    },
  });
  const core = new THREE.LineBasicMaterial({ ...seeThrough, opacity: 0 });
  return { nodes, packets, glow, lines, rim, core };
}

function createPackets(graph: GlobeGraph): Packet[] {
  const random = createRandom(99);
  return Array.from({ length: PACKET_COUNT }, () => {
    const from = Math.floor(random() * graph.count);
    const options = graph.neighbors[from];
    return {
      from,
      to: options[Math.floor(random() * options.length)],
      progress: random(),
      speed: 0.35 + random() * 0.35,
    };
  });
}

/** Size and place the globe so it sits to the right of the hero text on any screen width. */
function computeLayout(width: number, height: number) {
  const halfHeight = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2)) * CAMERA_Z;
  const aspect = width / Math.max(height, 1);
  const halfWidth = halfHeight * aspect;
  const radius = Math.min(2.3, halfHeight * 0.62, halfWidth * 0.45);
  // Wide screens leave a margin to the right of the globe; narrower ones push it
  // toward the edge to keep it clear of the text. The change is gradual, so
  // resizing the window never makes the globe jump.
  const edgeGap = 0.85 + 0.6 * THREE.MathUtils.smoothstep(aspect, 1.35, 1.9);
  const x = halfWidth - radius * edgeGap;
  return { x, y: halfHeight * 0.03, radius };
}

export function createNetworkGlobe(): SceneLayer {
  const graph = createGlobeGraph();
  const geometries = buildGeometries(graph);
  const materials = buildMaterials();
  const packets = createPackets(graph);
  const random = createRandom(42);
  const center = new THREE.Vector3();
  let palette = PALETTES.dark;
  let layout = computeLayout(16, 9);
  const sim = {
    time: 0,
    intro: 0,
    scroll: 0,
    hover: 0,
    px: 0,
    py: 0,
    rotX: GLOBE_BASE_TILT,
    rotY: GLOBE_START_TURN,
    velX: 0,
    velY: IDLE_SPIN,
  };

  const group = new THREE.Group();
  const spin = new THREE.Group();
  const core = new THREE.LineSegments(geometries.core, materials.core);
  const lines = new THREE.LineSegments(geometries.lines, materials.lines);
  const nodes = new THREE.Points(geometries.nodes, materials.nodes);
  const packetDots = new THREE.Points(geometries.packets, materials.packets);
  const glow = new THREE.Points(geometries.glow, materials.glow);
  const rim = new THREE.Mesh(geometries.rim, materials.rim);
  const drawOrder: Array<[THREE.Object3D, number]> = [
    [glow, 1],
    [core, 2],
    [rim, 2],
    [lines, 3],
    [nodes, 4],
    [packetDots, 5],
  ];
  drawOrder.forEach(([part, order]) => {
    part.frustumCulled = false;
    part.renderOrder = order;
  });
  spin.add(core, lines, nodes, packetDots);
  group.add(spin, glow, rim);

  function setMode(mode: ThemeMode) {
    const p = PALETTES[mode];
    palette = p;
    materials.nodes.uniforms.uColorA.value.set(p.globeA);
    materials.nodes.uniforms.uColorB.value.set(p.globeB);
    materials.nodes.uniforms.uHot.value.set(p.hot);
    materials.nodes.uniforms.uHalo.value = p.nodeHalo;
    materials.lines.uniforms.uColorA.value.set(p.globeA);
    materials.lines.uniforms.uColorB.value.set(p.globeB);
    materials.lines.uniforms.uHot.value.set(p.hot);
    materials.packets.uniforms.uColor.value.set(p.packet);
    materials.packets.uniforms.uHot.value.set(p.additive ? '#ffffff' : p.packet);
    materials.packets.uniforms.uHalo.value = p.nodeHalo;
    materials.glow.uniforms.uColor.value.set(p.core);
    materials.glow.uniforms.uHot.value.set(p.core);
    materials.rim.uniforms.uColor.value.set(p.rim);
    materials.core.color.set(p.core);
    const blending = p.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    Object.values(materials).forEach((material) => {
      material.blending = blending;
    });
  }

  function update({ dt, camera, width, height, pixelRatio, input }: FrameInfo) {
    const s = sim;
    const p = palette;
    s.time += dt;
    s.intro = Math.min(1, s.intro + dt / INTRO_SECONDS);
    s.scroll = damp(s.scroll, input.scroll, 10, dt);
    s.hover = damp(s.hover, input.pointerInside ? 1 : 0, 5, dt);
    s.px = damp(s.px, input.pointerX, 14, dt);
    s.py = damp(s.py, input.pointerY, 14, dt);
    const intro = easeOutCubic(s.intro);

    // Spinning: follow the mouse while dragging, then glide back to a slow idle spin.
    if (input.dragging) {
      const turnY = input.dragX * 0.0065;
      const turnX = input.dragY * 0.0045;
      s.rotY += turnY;
      s.rotX += turnX;
      if (dt > 0) {
        s.velY = THREE.MathUtils.lerp(s.velY, turnY / dt, 0.35);
        s.velX = THREE.MathUtils.lerp(s.velX, turnX / dt, 0.35);
      }
    } else {
      s.velY = damp(s.velY, IDLE_SPIN, 1.1, dt);
      s.velX = damp(s.velX, 0, 2.5, dt);
      s.rotY += s.velY * dt;
      s.rotX = damp(s.rotX + s.velX * dt, GLOBE_BASE_TILT, 1.3, dt);
    }
    input.dragX = 0;
    input.dragY = 0;
    s.rotX = clamp(s.rotX, -1.25, 1.25);

    // Scrolling down makes the globe sink, shrink, tip over and fade: the 3D exit from the hero.
    const scale = layout.radius * (0.7 + 0.3 * intro) * (1 - s.scroll * 0.2);
    group.position.set(layout.x, layout.y - s.scroll * 1.6, 0);
    group.scale.setScalar(scale);
    spin.rotation.set(
      s.rotX + s.py * 0.2 * s.hover + s.scroll * 0.9,
      s.rotY + (1 - intro) * 2.6 + s.px * 0.3 * s.hover,
      0
    );
    core.rotation.x -= dt * 0.35;
    core.rotation.y += dt * 0.5;

    const fade = 1 - clamp01(s.scroll * 1.1);
    const aspect = width / Math.max(height, 1);
    const { nodes: nodeMaterial, packets: packetMaterial, glow: glowMaterial, lines: lineMaterial } = materials;

    nodeMaterial.uniforms.uTime.value = s.time;
    nodeMaterial.uniforms.uIntro.value = s.intro;
    nodeMaterial.uniforms.uPixelRatio.value = pixelRatio;
    nodeMaterial.uniforms.uRadius.value = scale;
    nodeMaterial.uniforms.uAspect.value = aspect;
    nodeMaterial.uniforms.uHover.value = s.hover;
    nodeMaterial.uniforms.uPointer.value.set(s.px, s.py);
    nodeMaterial.uniforms.uOpacity.value = p.nodeOpacity * fade;

    lineMaterial.uniforms.uIntro.value = s.intro;
    lineMaterial.uniforms.uRadius.value = scale;
    lineMaterial.uniforms.uAspect.value = aspect;
    lineMaterial.uniforms.uHover.value = s.hover;
    lineMaterial.uniforms.uPointer.value.set(s.px, s.py);
    lineMaterial.uniforms.uOpacity.value = p.edgeOpacity * fade;

    packetMaterial.uniforms.uIntro.value = s.intro;
    packetMaterial.uniforms.uPixelRatio.value = pixelRatio;
    packetMaterial.uniforms.uRadius.value = scale;
    packetMaterial.uniforms.uOpacity.value = p.packetOpacity * fade;

    glowMaterial.uniforms.uIntro.value = s.intro;
    glowMaterial.uniforms.uPixelRatio.value = pixelRatio;
    glowMaterial.uniforms.uRadius.value = scale;
    glowMaterial.uniforms.uOpacity.value = p.coreOpacity * fade * (0.85 + 0.15 * Math.sin(s.time * 1.3));

    materials.rim.uniforms.uOpacity.value = p.rimOpacity * fade * intro;
    materials.core.opacity = p.coreOpacity * fade * intro;

    // Move the data packets along the links. At the end of a link each packet
    // picks one of the next links at random, like a crawler following links.
    const positions = graph.positions;
    const packetAttribute = geometries.packets.getAttribute('position') as THREE.BufferAttribute;
    const out = packetAttribute.array as Float32Array;
    const boost = input.overGlobe ? 1.8 : 1;
    for (let i = 0; i < packets.length; i++) {
      const packet = packets[i];
      const linkLength = Math.max(
        Math.hypot(
          positions[packet.to * 3] - positions[packet.from * 3],
          positions[packet.to * 3 + 1] - positions[packet.from * 3 + 1],
          positions[packet.to * 3 + 2] - positions[packet.from * 3 + 2]
        ),
        0.05
      );
      packet.progress += (dt * packet.speed * boost) / linkLength;
      if (packet.progress >= 1) {
        const previous = packet.from;
        const options = graph.neighbors[packet.to];
        let next = options[Math.floor(random() * options.length)];
        if (next === previous && options.length > 1) {
          next = options[(options.indexOf(next) + 1) % options.length];
        }
        packet.from = packet.to;
        packet.to = next;
        packet.progress = 0;
      }
      const ax = positions[packet.from * 3];
      const ay = positions[packet.from * 3 + 1];
      const az = positions[packet.from * 3 + 2];
      const bx = positions[packet.to * 3];
      const by = positions[packet.to * 3 + 1];
      const bz = positions[packet.to * 3 + 2];
      for (let k = 0; k < TRAIL; k++) {
        const t = Math.max(0, packet.progress - k * 0.1);
        const o = (i * TRAIL + k) * 3;
        out[o] = ax + (bx - ax) * t;
        out[o + 1] = ay + (by - ay) * t;
        out[o + 2] = az + (bz - az) * t;
      }
    }
    packetAttribute.needsUpdate = true;

    // Is the mouse over the globe? The page uses this to show a "grab" cursor.
    center.copy(group.position).project(camera);
    const distance = camera.position.distanceTo(group.position);
    const radiusOnScreen = (scale * 1.05) / (distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const dx = (input.pointerX - center.x) * aspect;
    const dy = input.pointerY - center.y;
    const over =
      input.dragging ||
      (input.pointerInside && fade > 0.5 && dx * dx + dy * dy < radiusOnScreen * radiusOnScreen);
    if (over !== input.overGlobe) {
      input.overGlobe = over;
      if (input.onGlobeHover) input.onGlobeHover(over);
    }
  }

  return {
    object: group,
    update,
    setMode,
    resize(width: number, height: number) {
      layout = computeLayout(width, height);
    },
    dispose() {
      Object.values(geometries).forEach((geometry) => geometry.dispose());
      Object.values(materials).forEach((material) => material.dispose());
    },
  };
}
