/**
 * Colours for the 3D hero, one set per theme. They follow the purple wave
 * artwork that was already in the portfolio (bg-dark.png / bg-light.png).
 */
export type ThemeMode = 'dark' | 'light';

export interface ScenePalette {
  /** Dark theme: colours add up into a glow. Light theme: normal see-through colours. */
  additive: boolean;
  /** Wave ribbon: colour at the left end, middle and right end. */
  ribbon: [string, string, string];
  ribbonOpacity: number;
  /** Globe dots and lines blend from colour A to colour B. */
  globeA: string;
  globeB: string;
  /** Colour of dots and lines close to the mouse. */
  hot: string;
  nodeOpacity: number;
  /** How soft and wide the glow around each dot is (0 = no glow). */
  nodeHalo: number;
  edgeOpacity: number;
  /** The "data packets" travelling along the links. */
  packet: string;
  packetOpacity: number;
  /** Soft rim of light around the globe. */
  rim: string;
  rimOpacity: number;
  /** The small wireframe shape and glow in the centre of the globe. */
  core: string;
  coreOpacity: number;
  /** Background dust / stars. */
  star: string;
  starOpacity: number;
}

export const PALETTES: Record<ThemeMode, ScenePalette> = {
  dark: {
    additive: true,
    ribbon: ['#f000ff', '#9d24e6', '#4636c8'],
    ribbonOpacity: 0.42,
    globeA: '#ff4fe8',
    globeB: '#7b5cff',
    hot: '#ffe3ff',
    nodeOpacity: 1,
    nodeHalo: 0.55,
    edgeOpacity: 0.75,
    packet: '#7df9ff',
    packetOpacity: 1,
    rim: '#8f4dff',
    rimOpacity: 0.55,
    core: '#c77dff',
    coreOpacity: 0.55,
    star: '#cbbcff',
    starOpacity: 0.75,
  },
  light: {
    additive: false,
    ribbon: ['#c3c6cc', '#b09fd8', '#8f86c4'],
    ribbonOpacity: 0.6,
    globeA: '#b000d8',
    globeB: '#4a2fc9',
    hot: '#e100ff',
    nodeOpacity: 0.95,
    nodeHalo: 0.2,
    edgeOpacity: 0.55,
    packet: '#008fb3',
    packetOpacity: 0.95,
    rim: '#7c4dff',
    rimOpacity: 0.22,
    core: '#7a2fd6',
    coreOpacity: 0.45,
    star: '#8a7fb8',
    starOpacity: 0.45,
  },
};
