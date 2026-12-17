import * as THREE from 'three';
import type { GraphicsQuality } from '../../store/useAppStore';
import {
  PbrMaterialTracker,
  createAshlarStoneMaterial,
  createMetalMaterial,
  createNaturalGroundMaterial,
  createWoodPlankMaterial,
} from '../shared/pbrTextures';

export interface TempleMaterialSet {
  basaltFloor: THREE.MeshStandardMaterial;
  sandstoneWall: THREE.MeshStandardMaterial;
  sandstoneFloor: THREE.MeshStandardMaterial;
  sandstoneColumn: THREE.MeshStandardMaterial;
  carvedSandstone: THREE.MeshStandardMaterial;
  carvedFrieze: THREE.MeshStandardMaterial;
  graniteRed: THREE.MeshStandardMaterial;
  agedBronze: THREE.MeshStandardMaterial;
  polishedGold: THREE.MeshStandardMaterial;
  darkObsidian: THREE.MeshStandardMaterial;
  desertSand: THREE.MeshStandardMaterial;
  palmBark: THREE.MeshStandardMaterial;
  palmFrond: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export async function createTempleMaterials(
  quality: GraphicsQuality,
  onProgress?: (percent: number, stage: string) => void
): Promise<TempleMaterialSet> {
  const tracker = new PbrMaterialTracker();
  const yieldTick = () => new Promise<void>((resolve) => setTimeout(resolve, 16));

  onProgress?.(18, 'Quarrying Basalt, Granite & Sandstone');
  await yieldTick();

  const basaltFloor = createAshlarStoneMaterial(tracker, quality, {
    baseHex: '#25211c',
    mortarHex: '#120f0c',
    rows: 4,
    cols: 2,
    repeatX: 2,
    repeatY: 12,
    baseRoughness: 0.44,
    metalness: 0.14,
    normalStrength: 2.3,
    envMapIntensity: 0.9,
    seed: 11,
  });

  const sandstoneWall = createAshlarStoneMaterial(tracker, quality, {
    baseHex: '#9c7b52',
    mortarHex: '#5a432a',
    rows: 6,
    cols: 4,
    repeatX: 4,
    repeatY: 2.2,
    baseRoughness: 0.86,
    normalStrength: 2.7,
    weatherStreak: 0.18,
    seed: 23,
  });

  // Square-proportioned limestone pavers for the 6.8m x 46m side aisles (no UV stretching)
  const sandstoneFloor = createAshlarStoneMaterial(tracker, quality, {
    baseHex: '#a38258',
    mortarHex: '#5e472d',
    rows: 4,
    cols: 4,
    repeatX: 2.2,
    repeatY: 14,
    baseRoughness: 0.8,
    normalStrength: 2.1,
    weatherStreak: 0.1,
    seed: 27,
  });

  onProgress?.(44, 'Carving Papyrus Columns & Hieroglyphic Friezes');
  await yieldTick();

  const sandstoneColumn = createAshlarStoneMaterial(tracker, quality, {
    baseHex: '#b38d5e',
    mortarHex: '#735737',
    rows: 10,
    cols: 1,
    repeatX: 1,
    repeatY: 2.5,
    baseRoughness: 0.78,
    normalStrength: 2.0,
    weatherStreak: 0.12,
    seed: 31,
  });

  // Monolithic fine-grained carved sandstone for Guardian Sphinxes, pilasters & lintels (no brick seams)
  const carvedSandstone = createNaturalGroundMaterial(tracker, quality, '#ba9362', '#977245', {
    repeatX: 2,
    repeatY: 2,
    roughness: 0.76,
    seed: 39,
  });

  const carvedFrieze = createAshlarStoneMaterial(tracker, quality, {
    baseHex: '#b89463',
    mortarHex: '#62472b',
    rows: 3,
    cols: 4,
    repeatX: 4,
    repeatY: 1,
    baseRoughness: 0.72,
    metalness: 0.1,
    normalStrength: 3.1,
    carvedRelief: true,
    seed: 43,
  });

  const graniteRed = createAshlarStoneMaterial(tracker, quality, {
    baseHex: '#6f483d',
    mortarHex: '#3d2620',
    rows: 5,
    cols: 2,
    repeatX: 1.5,
    repeatY: 3,
    baseRoughness: 0.56,
    metalness: 0.08,
    normalStrength: 2.0,
    seed: 59,
  });

  onProgress?.(70, 'Forging Bronze, Gold & Oasis Foliage');
  await yieldTick();

  const agedBronze = createMetalMaterial(tracker, quality, {
    baseHex: '#7d5230',
    patinaHex: '#435446',
    roughness: 0.36,
    metalness: 0.86,
    rivets: false,
    repeatX: 3,
    repeatY: 1,
    envMapIntensity: 1.15,
    seed: 71,
  });

  const polishedGold = createMetalMaterial(tracker, quality, {
    baseHex: '#e2bc6d',
    roughness: 0.22,
    metalness: 0.94,
    repeatX: 3,
    repeatY: 1,
    envMapIntensity: 1.35,
    seed: 89,
  });

  const darkObsidian = createAshlarStoneMaterial(tracker, quality, {
    baseHex: '#1d1916',
    mortarHex: '#0d0b09',
    rows: 2,
    cols: 2,
    repeatX: 1,
    repeatY: 1,
    baseRoughness: 0.26,
    metalness: 0.35,
    normalStrength: 1.4,
    envMapIntensity: 1.1,
    seed: 101,
  });

  const desertSand = createNaturalGroundMaterial(tracker, quality, '#b88f5a', '#8c6639', {
    ripples: true,
    repeatX: 18,
    repeatY: 18,
    roughness: 0.94,
    seed: 113,
  });

  const palmBark = createWoodPlankMaterial(tracker, quality, {
    baseHex: '#59422c',
    grainHex: '#332315',
    planks: 8,
    repeatX: 2,
    repeatY: 6,
    roughness: 0.9,
    seed: 127,
  });

  const palmFrond = tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: '#4c6d36',
      roughness: 0.68,
      metalness: 0.02,
      side: THREE.DoubleSide,
      envMapIntensity: 0.6,
    })
  );

  onProgress?.(94, 'Igniting Sanctuary Illumination');
  await yieldTick();
  onProgress?.(100, 'Sanctuary Ready');

  return {
    basaltFloor,
    sandstoneWall,
    sandstoneFloor,
    sandstoneColumn,
    carvedSandstone,
    carvedFrieze,
    graniteRed,
    agedBronze,
    polishedGold,
    darkObsidian,
    desertSand,
    palmBark,
    palmFrond,
    dispose: () => tracker.dispose(),
  };
}
