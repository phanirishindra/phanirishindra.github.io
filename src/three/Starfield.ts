import * as THREE from 'three';
import { createRandom } from './graph';
import { PALETTES } from './palette';
import type { ThemeMode } from './palette';
import type { FrameInfo, SceneLayer } from './sceneTypes';

/*
 * Faint twinkling dust far behind everything else. When the camera follows the
 * mouse, the dust moves less than the globe, which adds depth. One draw call.
 */

const STAR_COUNT = 420;

const STAR_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
attribute float aSeed;
attribute float aSize;
varying float vTwinkle;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = uSize * aSize * uPixelRatio * (10.0 / -mvPosition.z);
  vTwinkle = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.5 + aSeed) + aSeed * 40.0));
}
`;

const STAR_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vTwinkle;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float alpha = 1.0 - smoothstep(0.0, 0.5, d);
  gl_FragColor = vec4(uColor, alpha * alpha * vTwinkle * uOpacity);
  #include <colorspace_fragment>
}
`;

export function createStarfield(): SceneLayer {
  const random = createRandom(5);
  const positions = new Float32Array(STAR_COUNT * 3);
  const seeds = new Float32Array(STAR_COUNT);
  const sizes = new Float32Array(STAR_COUNT);
  for (let i = 0; i < STAR_COUNT; i++) {
    positions[i * 3] = (random() - 0.5) * 32;
    positions[i * 3 + 1] = (random() - 0.5) * 18;
    positions[i * 3 + 2] = -3 - random() * 11;
    seeds[i] = random();
    sizes[i] = 0.5 + random() * random() * 1.6;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uSize: { value: 7 },
      uColor: { value: new THREE.Color() },
      uOpacity: { value: 0 },
    },
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 0;
  let targetOpacity = PALETTES.dark.starOpacity;
  let fadeIn = 0;

  return {
    object: points,

    setMode(mode: ThemeMode) {
      const p = PALETTES[mode];
      material.uniforms.uColor.value.set(p.star);
      material.blending = p.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
      targetOpacity = p.starOpacity;
    },

    update({ dt, pixelRatio }: FrameInfo) {
      fadeIn = Math.min(1, fadeIn + dt / 1.5);
      material.uniforms.uTime.value += dt;
      material.uniforms.uPixelRatio.value = pixelRatio;
      material.uniforms.uOpacity.value = targetOpacity * fadeIn;
      points.rotation.z += dt * 0.004;
    },

    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
