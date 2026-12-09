import * as THREE from 'three';
import { PALETTES } from './palette';
import type { ThemeMode } from './palette';
import type { FrameInfo, SceneLayer } from './sceneTypes';
import { clamp01, damp, easeOutCubic } from '../utils/math';

/*
 * The flowing ribbon of thin lines behind the hero: the purple wave artwork
 * that was already the hero background, rebuilt in 3D so it moves, twists and
 * bends around the mouse. All the movement is worked out on the graphics chip,
 * so it costs almost nothing on the processor. One draw call.
 */

const LINES = 38;
const SEGMENTS = 180;
const RIBBON_WIDTH = 26;
const BASE_Y = -0.9;

const RIBBON_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uIntro;
uniform float uWidth;
uniform float uAmp;
uniform float uPointerStrength;
uniform vec2 uPointer;
varying float vU;
varying float vAlpha;

void main() {
  // position.x = how far along the ribbon (0..1), position.y = which line across it (0..1).
  float u = position.x;
  float v = position.y;
  float t = uTime;
  float x = (u - 0.5) * uWidth;

  // The centre line of the ribbon: a few slow sine waves added together.
  float y = (sin(u * 5.2 + t * 0.32) * 0.6 + sin(u * 2.3 - t * 0.21 + 1.7) * 0.8) * uAmp;
  float z = cos(u * 3.7 + t * 0.26) * 0.9 * uAmp;

  // Twist the ribbon along its length, and let it get wider and narrower.
  float twist = u * 7.0 + t * 0.4 + sin(u * 2.6 + t * 0.3) * 0.9;
  float spread = 0.3 + (0.5 + 0.5 * sin(u * 4.6 - t * 0.37 + 0.8));
  float offset = (v - 0.5) * spread;
  y += cos(twist) * offset;
  z += sin(twist) * offset;

  // Near the mouse the lines bulge toward you and fan apart.
  vec2 toPointer = vec2(x, y) - uPointer;
  float influence = exp(-dot(toPointer, toPointer) * 0.3) * uPointerStrength;
  z += influence * 1.4;
  y += influence * offset * 1.3;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.0);
  vU = u;
  float ends = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.88, 1.0, u));
  // On load the ribbon draws itself in from left to right.
  float reveal = 1.0 - smoothstep(uIntro * 1.2 - 0.15, uIntro * 1.2, u);
  vAlpha = ends * reveal * (0.6 + 0.4 * sin(v * 3.14159));
}
`;

const RIBBON_FRAGMENT = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform float uOpacity;
varying float vU;
varying float vAlpha;

void main() {
  vec3 color = mix(uColorA, uColorB, smoothstep(0.0, 0.5, vU));
  color = mix(color, uColorC, smoothstep(0.5, 1.0, vU));
  gl_FragColor = vec4(color, vAlpha * uOpacity);
  #include <colorspace_fragment>
}
`;

export function createWaveRibbon(): SceneLayer {
  // Each line is a row of points; neighbouring points are joined into short segments.
  const pointsPerLine = SEGMENTS + 1;
  const positions = new Float32Array(LINES * pointsPerLine * 3);
  const indices: number[] = [];
  for (let line = 0; line < LINES; line++) {
    const across = line / (LINES - 1);
    for (let step = 0; step <= SEGMENTS; step++) {
      const i = line * pointsPerLine + step;
      positions[i * 3] = step / SEGMENTS;
      positions[i * 3 + 1] = across;
      if (step < SEGMENTS) indices.push(i, i + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);

  const material = new THREE.ShaderMaterial({
    vertexShader: RIBBON_VERTEX,
    fragmentShader: RIBBON_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uWidth: { value: RIBBON_WIDTH },
      uAmp: { value: 1 },
      uPointerStrength: { value: 0 },
      uPointer: { value: new THREE.Vector2(999, 999) },
      uColorA: { value: new THREE.Color() },
      uColorB: { value: new THREE.Color() },
      uColorC: { value: new THREE.Color() },
      uOpacity: { value: 0 },
    },
  });

  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = 1;
  const group = new THREE.Group();
  group.position.set(0.6, BASE_Y, -3.4);
  group.rotation.set(-0.38, 0.1, 0.32);
  group.add(lines);

  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  const sim = { time: 0, intro: 0, strength: 0, scroll: 0, px: 0, py: 0 };
  let opacity = PALETTES.dark.ribbonOpacity;

  return {
    object: group,

    setMode(mode: ThemeMode) {
      const p = PALETTES[mode];
      material.uniforms.uColorA.value.set(p.ribbon[0]);
      material.uniforms.uColorB.value.set(p.ribbon[1]);
      material.uniforms.uColorC.value.set(p.ribbon[2]);
      material.blending = p.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
      opacity = p.ribbonOpacity;
    },

    update({ dt, camera, input }: FrameInfo) {
      const s = sim;
      s.time += dt;
      s.intro = Math.min(1, s.intro + dt / 2.4);
      s.scroll = damp(s.scroll, input.scroll, 10, dt);
      s.strength = damp(s.strength, input.pointerInside ? 1 : 0, 3, dt);
      s.px = damp(s.px, input.pointerX, 8, dt);
      s.py = damp(s.py, input.pointerY, 8, dt);

      group.position.y = BASE_Y - s.scroll * 1.2;
      group.updateMatrixWorld();
      // Find where the mouse points at on the ribbon's own flat plane.
      pointer.set(s.px, s.py);
      raycaster.setFromCamera(pointer, camera);
      normal.set(0, 0, 1).applyQuaternion(group.quaternion);
      plane.setFromNormalAndCoplanarPoint(normal, group.position);
      if (raycaster.ray.intersectPlane(plane, hit)) {
        group.worldToLocal(hit);
        material.uniforms.uPointer.value.set(hit.x, hit.y);
      }

      const u = material.uniforms;
      u.uTime.value = s.time;
      u.uIntro.value = easeOutCubic(s.intro);
      u.uAmp.value = 1 - s.scroll * 0.4;
      u.uPointerStrength.value = s.strength * (1 - s.scroll);
      u.uOpacity.value = opacity * (1 - clamp01(s.scroll * 1.1));
    },

    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
