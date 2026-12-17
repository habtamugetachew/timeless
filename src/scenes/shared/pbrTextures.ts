import * as THREE from 'three';
import type { GraphicsQuality } from '../../store/useAppStore';

export function getTextureSize(quality: GraphicsQuality, highOverride?: number): number {
  switch (quality) {
    case 'low':
      return 256;
    case 'medium':
      return 512;
    case 'high':
      return highOverride ?? 512;
    case 'ultra':
      return highOverride ?? 1024;
  }
}

export function getAnisotropy(quality: GraphicsQuality): number {
  switch (quality) {
    case 'low':
      return 1;
    case 'medium':
      return 4;
    case 'high':
      return 8;
    case 'ultra':
      return 16;
  }
}

// Fast deterministic integer hash in [0, 1)
function hash2(ix: number, iy: number, seed: number): number {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

// Tileable 2D value noise over period P
function tileNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const ix0 = Math.floor(x);
  const iy0 = Math.floor(y);
  const fx = smoothstep(x - ix0);
  const fy = smoothstep(y - iy0);
  const p = Math.max(1, period | 0);
  const x0 = ((ix0 % p) + p) % p;
  const y0 = ((iy0 % p) + p) % p;
  const x1 = (x0 + 1) % p;
  const y1 = (y0 + 1) % p;

  const n00 = hash2(x0, y0, seed);
  const n10 = hash2(x1, y0, seed);
  const n01 = hash2(x0, y1, seed);
  const n11 = hash2(x1, y1, seed);
  const nx0 = n00 + (n10 - n00) * fx;
  const nx1 = n01 + (n11 - n01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

function tileFbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += tileNoise(u, v, period, seed + o * 97) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function createDataTexture(
  data: Uint8Array,
  size: number,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy: number
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Compute tangent-space normal map from a tileable scalar heightfield [0, 1]
function buildNormalMapFromHeight(
  height: Float32Array,
  size: number,
  strength: number
): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const tl = height[ym * size + xm];
      const t = height[ym * size + x];
      const tr = height[ym * size + xp];
      const l = height[y * size + xm];
      const r = height[y * size + xp];
      const bl = height[yp * size + xm];
      const b = height[yp * size + x];
      const br = height[yp * size + xp];

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      out[idx] = clampByte((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

export class PbrMaterialTracker {
  private textures: THREE.Texture[] = [];
  private materials: THREE.Material[] = [];

  trackTexture<T extends THREE.Texture>(tex: T): T {
    this.textures.push(tex);
    return tex;
  }

  trackMaterial<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  dispose(): void {
    for (const tex of this.textures) tex.dispose();
    for (const mat of this.materials) mat.dispose();
    this.textures = [];
    this.materials = [];
  }
}

interface BuildMapsResult {
  map: THREE.DataTexture;
  normalMap?: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

function finalizeMaps(
  tracker: PbrMaterialTracker,
  albedo: Uint8Array,
  height: Float32Array,
  roughness: Uint8Array,
  size: number,
  repeatX: number,
  repeatY: number,
  quality: GraphicsQuality,
  normalStrength: number
): BuildMapsResult {
  const aniso = getAnisotropy(quality);
  const map = tracker.trackTexture(
    createDataTexture(albedo, size, repeatX, repeatY, true, aniso)
  );
  const roughnessMap = tracker.trackTexture(
    createDataTexture(roughness, size, repeatX, repeatY, false, aniso)
  );
  if (quality === 'low') {
    return { map, roughnessMap };
  }
  const normalData = buildNormalMapFromHeight(height, size, normalStrength);
  const normalMap = tracker.trackTexture(
    createDataTexture(normalData, size, repeatX, repeatY, false, aniso)
  );
  return { map, normalMap, roughnessMap };
}

export interface AshlarStoneOptions {
  baseHex: string;
  mortarHex: string;
  rows?: number;
  cols?: number;
  repeatX?: number;
  repeatY?: number;
  baseRoughness?: number;
  normalStrength?: number;
  metalness?: number;
  envMapIntensity?: number;
  carvedRelief?: boolean;
  weatherStreak?: number;
  seed?: number;
}

export function createAshlarStoneMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  opts: AshlarStoneOptions
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality);
  const rows = opts.rows ?? 6;
  const cols = opts.cols ?? 3;
  const repeatX = opts.repeatX ?? 2;
  const repeatY = opts.repeatY ?? 2;
  const seed = opts.seed ?? 11;
  const baseRough = opts.baseRoughness ?? 0.84;
  const weather = opts.weatherStreak ?? 0.14;

  const [br, bg, bb] = hexToRgb(opts.baseHex);
  const [mr, mg, mb] = hexToRgb(opts.mortarHex);

  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const fy = v * rows;
    const row = Math.floor(fy);
    const ty = fy - row;
    const rowOffset = (row % 2) * 0.5;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const fx = u * cols + rowOffset;
      const col = Math.floor(fx);
      const tx = fx - col;
      const colWrap = ((col % cols) + cols) % cols;

      const blockRand = hash2(colWrap, row, seed);
      const grain = tileFbm(u, v, 8, 4, seed + 5);
      const fine = tileFbm(u, v, 32, 2, seed + 19);
      const streak = tileNoise(u, v * 0.25, 10, seed + 41);

      const jointW = 0.036;
      const jointH = 0.045;
      const edgeX = Math.min(tx, 1 - tx);
      const edgeY = Math.min(ty, 1 - ty);
      const bevelX = Math.min(1, Math.max(0, (edgeX - jointW * 0.5) / 0.045));
      const bevelY = Math.min(1, Math.max(0, (edgeY - jointH * 0.5) / 0.055));
      const bevel = Math.min(bevelX, bevelY);
      const isMortar = edgeX < jointW * 0.5 || edgeY < jointH * 0.5;

      let h = isMortar ? 0.12 + fine * 0.15 : 0.42 + bevel * 0.32 + grain * 0.18 + fine * 0.08;
      let glyphMask = 0;

      if (opts.carvedRelief && !isMortar) {
        const innerX = Math.abs(tx - 0.5);
        const innerY = Math.abs(ty - 0.5);
        const borderBand =
          (innerX > 0.34 && innerX < 0.39 && innerY < 0.38) ||
          (innerY > 0.31 && innerY < 0.36 && innerX < 0.39);
        const distCenter = Math.hypot((tx - 0.5) * 1.15, ty - 0.5);
        const sunDisc = distCenter < 0.14 && distCenter > 0.095;
        const wing = innerY < 0.05 && innerX > 0.16 && innerX < 0.31;
        if (borderBand || sunDisc || wing) {
          h -= 0.22;
          glyphMask = 1;
        }
      }

      const idx = y * size + x;
      height[idx] = h;

      const tone = 0.86 + blockRand * 0.24 + (grain - 0.5) * 0.22 - streak * weather;
      const ao = isMortar ? 0.78 : 0.85 + bevel * 0.15;
      const pIdx = idx * 4;

      if (isMortar) {
        albedo[pIdx] = clampByte(mr * (0.9 + grain * 0.2));
        albedo[pIdx + 1] = clampByte(mg * (0.9 + grain * 0.2));
        albedo[pIdx + 2] = clampByte(mb * (0.9 + grain * 0.2));
      } else {
        const goldTrace = glyphMask * 0.24;
        albedo[pIdx] = clampByte(lerp(br * tone * ao, 198, goldTrace));
        albedo[pIdx + 1] = clampByte(lerp(bg * tone * ao, 160, goldTrace));
        albedo[pIdx + 2] = clampByte(lerp(bb * tone * ao, 96, goldTrace));
      }
      albedo[pIdx + 3] = 255;

      const rVal = isMortar
        ? 0.94
        : Math.min(0.98, Math.max(0.22, baseRough + (0.5 - grain) * 0.18 + (1 - bevel) * 0.08));
      const rb = clampByte(rVal * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(
    tracker,
    albedo,
    height,
    roughness,
    size,
    repeatX,
    repeatY,
    quality,
    opts.normalStrength ?? 2.6
  );

  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: opts.metalness ?? 0.04,
      envMapIntensity: opts.envMapIntensity ?? 0.65,
    })
  );
}

export interface BrickOptions {
  brickHex?: string;
  mortarHex?: string;
  sootStrength?: number;
  repeatX?: number;
  repeatY?: number;
  seed?: number;
}

export function createBrickMasonryMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  opts: BrickOptions = {}
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality);
  const rows = 12;
  const cols = 6;
  const repeatX = opts.repeatX ?? 3;
  const repeatY = opts.repeatY ?? 3;
  const seed = opts.seed ?? 37;
  const sootStrength = opts.sootStrength ?? 0.28;

  const [br, bg, bb] = hexToRgb(opts.brickHex ?? '#6d3928');
  const [mr, mg, mb] = hexToRgb(opts.mortarHex ?? '#7a7266');

  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const fy = v * rows;
    const row = Math.floor(fy);
    const ty = fy - row;
    const rowOffset = (row % 2) * 0.5;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const fx = u * cols + rowOffset;
      const col = Math.floor(fx);
      const tx = fx - col;
      const colWrap = ((col % cols) + cols) % cols;

      const brickRand = hash2(colWrap, row, seed);
      const grain = tileFbm(u, v, 12, 4, seed + 7);
      const sootNoise = tileFbm(u, v * 0.4, 6, 3, seed + 23);

      const mx = 0.048;
      const my = 0.085;
      const edgeX = Math.min(tx, 1 - tx);
      const edgeY = Math.min(ty, 1 - ty);
      const isMortar = edgeX < mx || edgeY < my;
      const bevel = Math.min(
        Math.min(1, Math.max(0, (edgeX - mx) / 0.05)),
        Math.min(1, Math.max(0, (edgeY - my) / 0.07))
      );

      const idx = y * size + x;
      height[idx] = isMortar ? 0.14 + grain * 0.12 : 0.48 + bevel * 0.34 + grain * 0.18;

      const pIdx = idx * 4;
      const soot = Math.max(0, sootNoise - 0.36) * sootStrength * 1.4;
      if (isMortar) {
        const mt = (0.85 + grain * 0.24) * (1 - soot * 0.65);
        albedo[pIdx] = clampByte(mr * mt);
        albedo[pIdx + 1] = clampByte(mg * mt);
        albedo[pIdx + 2] = clampByte(mb * mt);
      } else {
        const warmShift = (brickRand - 0.5) * 0.32;
        const bt = (0.88 + grain * 0.24) * (1 - soot);
        albedo[pIdx] = clampByte(br * (1 + warmShift * 0.8) * bt);
        albedo[pIdx + 1] = clampByte(bg * (1 + warmShift * 0.4) * bt);
        albedo[pIdx + 2] = clampByte(bb * (1 - warmShift * 0.3) * bt);
      }
      albedo[pIdx + 3] = 255;

      const rVal = isMortar ? 0.96 : Math.min(0.95, 0.78 + (0.5 - grain) * 0.18 + soot * 0.1);
      const rb = clampByte(rVal * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(tracker, albedo, height, roughness, size, repeatX, repeatY, quality, 2.8);
  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: 0.03,
      envMapIntensity: 0.55,
    })
  );
}

export interface CobbleOptions {
  stoneHex?: string;
  groutHex?: string;
  dampness?: number;
  repeatX?: number;
  repeatY?: number;
  seed?: number;
}

export function createCobblestoneMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  opts: CobbleOptions = {}
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality);
  const gridX = 7;
  const gridY = 9;
  const repeatX = opts.repeatX ?? 4;
  const repeatY = opts.repeatY ?? 6;
  const dampness = opts.dampness ?? 0.35;
  const seed = opts.seed ?? 53;

  const [sr, sg, sb] = hexToRgb(opts.stoneHex ?? '#524f4a');
  const [gr, gg, gb] = hexToRgb(opts.groutHex ?? '#23201c');

  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const py = v * gridY;
    const cy = Math.floor(py);

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const px = u * gridX;
      const cx = Math.floor(px);

      // Periodic 3x3 Voronoi search for natural irregular paving stones
      let d1 = 99;
      let d2 = 99;
      let bestRand = 0.5;
      for (let oy = -1; oy <= 1; oy++) {
        const ny = ((cy + oy) % gridY + gridY) % gridY;
        const rowShift = (ny % 2) * 0.42;
        for (let ox = -1; ox <= 1; ox++) {
          const nx = ((cx + ox) % gridX + gridX) % gridX;
          const jx = (hash2(nx, ny, seed) - 0.5) * 0.48;
          const jy = (hash2(nx, ny, seed + 17) - 0.5) * 0.48;
          const siteX = cx + ox + 0.5 + rowShift * 0.35 + jx;
          const siteY = cy + oy + 0.5 + jy;
          const dist = Math.hypot(px - siteX, py - siteY);
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
            bestRand = hash2(nx, ny, seed + 31);
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }

      const borderDist = d2 - d1;
      const grain = tileFbm(u, v, 14, 3, seed + 29);
      const puddle = tileFbm(u, v, 3, 3, seed + 71);
      const stoneMask = Math.max(0, Math.min(1, (borderDist - 0.055) / 0.14));
      const stoneShade = 0.78 + bestRand * 0.38;
      const warmTint = (hash2(Math.floor(bestRand * 37), 3, seed + 5) - 0.5) * 0.14;

      const idx = y * size + x;
      const crown = Math.sqrt(stoneMask);
      height[idx] = stoneMask > 0.04 ? 0.22 + crown * 0.58 + grain * 0.16 : 0.08 + grain * 0.08;

      const wet = Math.max(0, (puddle - (1 - dampness)) / Math.max(0.1, dampness));
      const pIdx = idx * 4;

      const rCol =
        lerp(gr, sr * (stoneShade + warmTint) * (0.86 + grain * 0.26), stoneMask) *
        (1 - wet * 0.24);
      const gCol =
        lerp(gg, sg * stoneShade * (0.86 + grain * 0.26), stoneMask) * (1 - wet * 0.24);
      const bCol =
        lerp(gb, sb * (stoneShade - warmTint * 0.5) * (0.86 + grain * 0.26), stoneMask) *
        (1 - wet * 0.2);

      albedo[pIdx] = clampByte(rCol);
      albedo[pIdx + 1] = clampByte(gCol);
      albedo[pIdx + 2] = clampByte(bCol);
      albedo[pIdx + 3] = 255;

      const dryRough = lerp(0.95, 0.68 + (0.5 - grain) * 0.18, stoneMask);
      const finalRough = lerp(dryRough, 0.16, wet * 0.85);
      const rb = clampByte(finalRough * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(tracker, albedo, height, roughness, size, repeatX, repeatY, quality, 2.7);
  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: dampness > 0.25 ? 0.07 : 0.03,
      envMapIntensity: dampness > 0.25 ? 0.85 : 0.52,
    })
  );
}

export interface WoodOptions {
  baseHex?: string;
  grainHex?: string;
  planks?: number;
  repeatX?: number;
  repeatY?: number;
  roughness?: number;
  seed?: number;
}

export function createWoodPlankMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  opts: WoodOptions = {}
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality, 512);
  const planks = opts.planks ?? 6;
  const repeatX = opts.repeatX ?? 2;
  const repeatY = opts.repeatY ?? 2;
  const baseRough = opts.roughness ?? 0.72;
  const seed = opts.seed ?? 83;

  const [br, bg, bb] = hexToRgb(opts.baseHex ?? '#5b4029');
  const [gr, gg, gb] = hexToRgb(opts.grainHex ?? '#352213');

  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const fx = u * planks;
      const plankIdx = Math.floor(fx);
      const tx = fx - plankIdx;
      const edge = Math.min(tx, 1 - tx);
      const isSeam = edge < 0.03;

      const plankShift = hash2(plankIdx, 0, seed);
      const warp = tileFbm(u * 2, v * 0.5, 4, 3, seed + 11);
      const rings = Math.sin((tx * 5 + warp * 4.5 + plankShift * 6) * Math.PI * 2) * 0.5 + 0.5;
      const micro = tileFbm(u * 4, v, 8, 2, seed + 31);
      const grainT = Math.pow(rings, 1.4) * 0.7 + micro * 0.3;

      const idx = y * size + x;
      height[idx] = isSeam ? 0.1 : 0.45 + grainT * 0.35 + Math.min(1, edge * 8) * 0.15;

      const pIdx = idx * 4;
      const tone = 0.85 + plankShift * 0.28;
      if (isSeam) {
        albedo[pIdx] = clampByte(gr * 0.45);
        albedo[pIdx + 1] = clampByte(gg * 0.45);
        albedo[pIdx + 2] = clampByte(gb * 0.45);
      } else {
        albedo[pIdx] = clampByte(lerp(gr, br, grainT) * tone);
        albedo[pIdx + 1] = clampByte(lerp(gg, bg, grainT) * tone);
        albedo[pIdx + 2] = clampByte(lerp(gb, bb, grainT) * tone);
      }
      albedo[pIdx + 3] = 255;

      const rb = clampByte((isSeam ? 0.94 : baseRough + (0.5 - grainT) * 0.16) * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(tracker, albedo, height, roughness, size, repeatX, repeatY, quality, 2.2);
  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: 0.04,
      envMapIntensity: 0.5,
    })
  );
}

export interface MetalOptions {
  baseHex: string;
  patinaHex?: string;
  roughness?: number;
  metalness?: number;
  rivets?: boolean;
  brushed?: boolean;
  repeatX?: number;
  repeatY?: number;
  envMapIntensity?: number;
  seed?: number;
}

export function createMetalMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  opts: MetalOptions
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality, 512);
  const repeatX = opts.repeatX ?? 2;
  const repeatY = opts.repeatY ?? 2;
  const baseRough = opts.roughness ?? 0.34;
  const seed = opts.seed ?? 97;

  const [br, bg, bb] = hexToRgb(opts.baseHex);
  const [pr, pg, pb] = hexToRgb(opts.patinaHex ?? opts.baseHex);

  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const brush = opts.brushed !== false ? tileFbm(u * 0.5, v * 6, 8, 2, seed) : 0.5;
      const patina = tileFbm(u, v, 5, 3, seed + 17);
      const patMask = opts.patinaHex ? Math.max(0, (patina - 0.54) * 2.1) : 0;

      let h = 0.5 + (brush - 0.5) * 0.14;
      let rivetHighlight = 0;

      if (opts.rivets) {
        const panelU = (u * 2) % 1;
        const panelV = (v * 2) % 1;
        const seam = Math.min(panelU, 1 - panelU) < 0.02 || Math.min(panelV, 1 - panelV) < 0.02;
        if (seam) h -= 0.25;

        // Rivets along border margins
        const rx = ((u * 12) % 1) - 0.5;
        const ry = ((v * 12) % 1) - 0.5;
        const nearBorder =
          Math.min(panelU, 1 - panelU) < 0.11 || Math.min(panelV, 1 - panelV) < 0.11;
        const rDist = Math.hypot(rx, ry);
        if (nearBorder && !seam && rDist < 0.24) {
          const dome = Math.sqrt(Math.max(0, 1 - (rDist / 0.24) ** 2));
          h += dome * 0.42;
          rivetHighlight = dome * 0.15;
        }
      }

      const idx = y * size + x;
      height[idx] = h;
      const pIdx = idx * 4;

      const shade = 0.88 + brush * 0.2 + rivetHighlight;
      albedo[pIdx] = clampByte(lerp(br * shade, pr, patMask));
      albedo[pIdx + 1] = clampByte(lerp(bg * shade, pg, patMask));
      albedo[pIdx + 2] = clampByte(lerp(bb * shade, pb, patMask));
      albedo[pIdx + 3] = 255;

      const rVal = Math.min(
        0.95,
        Math.max(0.14, baseRough + (0.5 - brush) * 0.14 + patMask * 0.35)
      );
      const rb = clampByte(rVal * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(
    tracker,
    albedo,
    height,
    roughness,
    size,
    repeatX,
    repeatY,
    quality,
    opts.rivets ? 2.6 : 1.5
  );
  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: opts.metalness ?? 0.85,
      envMapIntensity: opts.envMapIntensity ?? 1.05,
    })
  );
}

export function createPlasterMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  baseHex = '#cfc2aa',
  stainHex = '#8d7d65',
  repeatX = 2,
  repeatY = 2
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality);
  const [br, bg, bb] = hexToRgb(baseHex);
  const [sr, sg, sb] = hexToRgb(stainHex);
  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const trowel = tileFbm(u, v, 5, 4, 141);
      const grit = tileFbm(u, v, 24, 2, 173);
      const damp = Math.max(0, (trowel - 0.56) * 1.4);

      const idx = y * size + x;
      height[idx] = 0.4 + trowel * 0.4 + grit * 0.16;
      const pIdx = idx * 4;
      albedo[pIdx] = clampByte(lerp(br, sr, damp) * (0.9 + grit * 0.16));
      albedo[pIdx + 1] = clampByte(lerp(bg, sg, damp) * (0.9 + grit * 0.16));
      albedo[pIdx + 2] = clampByte(lerp(bb, sb, damp) * (0.9 + grit * 0.16));
      albedo[pIdx + 3] = 255;

      const rb = clampByte((0.86 + (0.5 - trowel) * 0.12) * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(tracker, albedo, height, roughness, size, repeatX, repeatY, quality, 1.8);
  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.45,
    })
  );
}

export function createRoofShingleMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  baseHex = '#413936',
  mossHex = '#3b4a32',
  repeatX = 3,
  repeatY = 3
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality);
  const [br, bg, bb] = hexToRgb(baseHex);
  const [mr, mg, mb] = hexToRgb(mossHex);
  const rows = 10;
  const cols = 8;

  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const fy = v * rows;
    const row = Math.floor(fy);
    const ty = fy - row;
    const offset = (row % 2) * 0.5;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const fx = u * cols + offset;
      const col = Math.floor(fx);
      const tx = fx - col;
      const colWrap = ((col % cols) + cols) % cols;

      const tileRand = hash2(colWrap, row, 211);
      const grain = tileFbm(u, v, 16, 3, 223);
      const moss = Math.max(0, (tileFbm(u, v, 4, 3, 241) - 0.62) * 2.2);
      const isGap = Math.min(tx, 1 - tx) < 0.035 || ty < 0.06;

      const idx = y * size + x;
      height[idx] = isGap ? 0.15 : 0.35 + ty * 0.48 + grain * 0.14;
      const pIdx = idx * 4;
      const shade = 0.8 + tileRand * 0.32 + (grain - 0.5) * 0.18;
      albedo[pIdx] = clampByte(lerp(br * shade, mr, moss) * (isGap ? 0.65 : 1));
      albedo[pIdx + 1] = clampByte(lerp(bg * shade, mg, moss) * (isGap ? 0.65 : 1));
      albedo[pIdx + 2] = clampByte(lerp(bb * shade, mb, moss) * (isGap ? 0.65 : 1));
      albedo[pIdx + 3] = 255;

      const rb = clampByte((0.72 + grain * 0.18 + moss * 0.2) * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(tracker, albedo, height, roughness, size, repeatX, repeatY, quality, 2.5);
  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: 0.06,
      envMapIntensity: 0.55,
    })
  );
}

export function createNaturalGroundMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  primaryHex: string,
  secondaryHex: string,
  options: { ripples?: boolean; repeatX?: number; repeatY?: number; roughness?: number; seed?: number } = {}
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality, 512);
  const [r1, g1, b1] = hexToRgb(primaryHex);
  const [r2, g2, b2] = hexToRgb(secondaryHex);
  const repeatX = options.repeatX ?? 8;
  const repeatY = options.repeatY ?? 8;
  const baseRough = options.roughness ?? 0.92;
  const seed = options.seed ?? 307;

  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = tileFbm(u, v, 4, 4, seed);
      const micro = tileFbm(u, v, 24, 2, seed + 17);
      const ripple = options.ripples
        ? Math.sin((u * 14 + macro * 2.5) * Math.PI * 2) * 0.5 + 0.5
        : macro;
      const mixT = Math.min(1, Math.max(0, macro * 0.65 + ripple * 0.35));

      const idx = y * size + x;
      height[idx] = 0.3 + ripple * 0.45 + micro * 0.2;
      const pIdx = idx * 4;

      albedo[pIdx] = clampByte(lerp(r1, r2, mixT) * (0.9 + micro * 0.2));
      albedo[pIdx + 1] = clampByte(lerp(g1, g2, mixT) * (0.9 + micro * 0.2));
      albedo[pIdx + 2] = clampByte(lerp(b1, b2, mixT) * (0.9 + micro * 0.2));
      albedo[pIdx + 3] = 255;

      const rb = clampByte(Math.min(0.98, baseRough + (0.5 - micro) * 0.1) * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(
    tracker,
    albedo,
    height,
    roughness,
    size,
    repeatX,
    repeatY,
    quality,
    options.ripples ? 1.8 : 2.1
  );
  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.45,
    })
  );
}

export function createCrystalMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  colorHex: string,
  emissiveHex: string,
  emissiveIntensity = 0.45
): THREE.MeshPhysicalMaterial {
  const size = getTextureSize(quality, 256);
  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  const [cr, cg, cb] = hexToRgb(colorHex);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const striation = tileFbm(u * 3, v * 0.6, 6, 3, 409);
      const idx = y * size + x;
      height[idx] = 0.4 + striation * 0.4;
      const pIdx = idx * 4;
      const f = 0.82 + striation * 0.36;
      albedo[pIdx] = clampByte(cr * f);
      albedo[pIdx + 1] = clampByte(cg * f);
      albedo[pIdx + 2] = clampByte(cb * f);
      albedo[pIdx + 3] = 255;
      const rb = clampByte((0.12 + striation * 0.16) * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(tracker, albedo, height, roughness, size, 1, 1, quality, 1.4);
  return tracker.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity,
      envMapIntensity: 1.35,
    })
  );
}

export function createFoliageMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  lightHex = '#5b7d3b',
  darkHex = '#314a22',
  seed = 509
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality, 256);
  const [r1, g1, b1] = hexToRgb(lightHex);
  const [r2, g2, b2] = hexToRgb(darkHex);
  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cluster = tileFbm(u, v, 8, 3, seed);
      const leaf = tileFbm(u, v, 24, 2, seed + 19);
      const t = Math.min(1, Math.max(0, cluster * 0.65 + leaf * 0.35));

      const idx = y * size + x;
      height[idx] = 0.25 + leaf * 0.5 + cluster * 0.25;
      const pIdx = idx * 4;
      albedo[pIdx] = clampByte(lerp(r2, r1, t));
      albedo[pIdx + 1] = clampByte(lerp(g2, g1, t));
      albedo[pIdx + 2] = clampByte(lerp(b2, b1, t));
      albedo[pIdx + 3] = 255;

      const rb = clampByte((0.68 + (1 - leaf) * 0.22) * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(tracker, albedo, height, roughness, size, 3, 3, quality, 2.4);
  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.6,
    })
  );
}

export function createRippledWaterMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  waterHex = '#19697a',
  repeatX = 2,
  repeatY = 8
): THREE.MeshPhysicalMaterial {
  const size = getTextureSize(quality, 256);
  const [wr, wg, wb] = hexToRgb(waterHex);
  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const w1 = tileFbm(u, v, 6, 3, 601);
      const w2 = Math.sin((u * 10 + w1 * 2.2) * Math.PI * 2) * 0.5 + 0.5;
      const idx = y * size + x;
      height[idx] = 0.4 + w1 * 0.35 + w2 * 0.25;
      const pIdx = idx * 4;
      const shade = 0.88 + w1 * 0.22;
      albedo[pIdx] = clampByte(wr * shade);
      albedo[pIdx + 1] = clampByte(wg * shade);
      albedo[pIdx + 2] = clampByte(wb * shade);
      albedo[pIdx + 3] = 255;
      const rb = clampByte((0.06 + w1 * 0.08) * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(tracker, albedo, height, roughness, size, repeatX, repeatY, quality, 0.9);
  return tracker.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.75,
    })
  );
}

export function createAstralCarvedMaterial(
  tracker: PbrMaterialTracker,
  quality: GraphicsQuality,
  baseHex = '#2a243e',
  veinHex = '#68459e',
  repeatX = 3,
  repeatY = 5
): THREE.MeshStandardMaterial {
  const size = getTextureSize(quality);
  const [br, bg, bb] = hexToRgb(baseHex);
  const [vr, vg, vb] = hexToRgb(veinHex);
  const rows = 4;
  const cols = 4;
  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const fy = v * rows;
    const row = Math.floor(fy);
    const ty = fy - row;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const fx = u * cols;
      const col = Math.floor(fx);
      const tx = fx - col;

      const grain = tileFbm(u, v, 10, 3, 701);
      const edge = Math.min(Math.min(tx, 1 - tx), Math.min(ty, 1 - ty));
      const isSeam = edge < 0.035;
      const cx = tx - 0.5;
      const cy = ty - 0.5;
      const r = Math.hypot(cx, cy);
      const ang = Math.atan2(cy, cx);
      const ringGroove = Math.abs(r - 0.31) < 0.022 || Math.abs(Math.abs(cx) - Math.abs(cy)) < 0.015;
      const astralPulse = ringGroove && !isSeam ? 0.55 + 0.45 * Math.sin(ang * 4 + row + col) : 0;

      const idx = y * size + x;
      height[idx] = isSeam ? 0.12 : ringGroove ? 0.25 : 0.58 + grain * 0.24;
      const pIdx = idx * 4;
      const shade = isSeam ? 0.55 : 0.85 + grain * 0.25;
      albedo[pIdx] = clampByte(lerp(br * shade, vr, astralPulse));
      albedo[pIdx + 1] = clampByte(lerp(bg * shade, vg, astralPulse));
      albedo[pIdx + 2] = clampByte(lerp(bb * shade, vb, astralPulse));
      albedo[pIdx + 3] = 255;

      const rb = clampByte((isSeam ? 0.92 : lerp(0.54, 0.25, astralPulse)) * 255);
      roughness[pIdx] = rb;
      roughness[pIdx + 1] = rb;
      roughness[pIdx + 2] = rb;
      roughness[pIdx + 3] = 255;
    }
  }

  const maps = finalizeMaps(tracker, albedo, height, roughness, size, repeatX, repeatY, quality, 2.2);
  return tracker.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalness: 0.2,
      envMapIntensity: 0.95,
    })
  );
}
