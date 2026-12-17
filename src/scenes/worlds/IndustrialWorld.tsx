import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphicsQuality } from '../../store/useAppStore';
import { InteractiveArtifact } from '../../engine/InteractiveArtifact';
import {
  PbrMaterialTracker,
  createAshlarStoneMaterial,
  createBrickMasonryMaterial,
  createCobblestoneMaterial,
  createMetalMaterial,
  createRoofShingleMaterial,
  createWoodPlankMaterial,
} from '../shared/pbrTextures';
import { AnimatedSmokePlume, AtmosphericMotes, DisplacedRock, RollingTerrain } from '../shared/NatureAndProps';
import { EraChronosPortal } from '../shared/EraChronosPortal';
import type { WorldModuleConfig, WorldRenderProps } from './types';

export const INDUSTRIAL_CONFIG: WorldModuleConfig = {
  bounds: { minX: -14.0, maxX: 14.0, minZ: -19.2, maxZ: 15.0 },
  spawnPosition: [0, 0, 11.2],
  floors: [
    // Raised granite sidewalks along both sides of the Foundry street
    { type: 'box', minX: -14.5, maxX: -3.7, minZ: -19.5, maxZ: 15.5, topY: 0.16 },
    { type: 'box', minX: 3.7, maxX: 14.5, minZ: -19.5, maxZ: 15.5, topY: 0.16 },
    // Stepped dais under the Foundry Time Gate
    { type: 'disc', x: 0, z: -15, radius: 3.7, topY: 0.2 },
    { type: 'disc', x: 0, z: -15, radius: 2.95, topY: 0.36 },
  ],
  colliders: [
    // West & East Brick Factory Buildings
    { type: 'box', minX: -15.5, maxX: -7.2, minZ: -16.5, maxZ: 11.0, minY: 0, maxY: 14 },
    { type: 'box', minX: 7.2, maxX: 15.5, minZ: -16.5, maxZ: 11.0, minY: 0, maxY: 14 },
    // Steam tramcar riding along the eastern street rail tracks
    { type: 'box', minX: 0.1, maxX: 2.2, minZ: -12.6, maxZ: -7.8, minY: 0, maxY: 3.4 },
    // East boiler & workbench machinery
    { type: 'box', minX: 4.4, maxX: 7.2, minZ: 1.0, maxZ: 4.5, minY: 0, maxY: 4 },
    { type: 'box', minX: 4.6, maxX: 7.2, minZ: -4.2, maxZ: -1.8, minY: 0, maxY: 2 },
    // West crates & coal pile
    { type: 'box', minX: -7.2, maxX: -4.5, minZ: 3.2, maxZ: 7.0, minY: 0, maxY: 2.5 },
    // Interactive Workshop Steam Engine ([-3.2, 0, -4])
    { type: 'box', minX: -4.55, maxX: -1.95, minZ: -5.25, maxZ: -2.75, minY: 0, maxY: 2.6 },
    // Interactive Gas Street Lamp ([3.2, 0, -8])
    { type: 'cylinder', x: 3.2, z: -8.0, radius: 0.42, minY: 0, maxY: 4.8 },
    // Additional sidewalk street lamps
    { type: 'cylinder', x: -3.9, z: 2.5, radius: 0.35, minY: 0, maxY: 4.8 },
    { type: 'cylinder', x: 3.9, z: 2.5, radius: 0.35, minY: 0, maxY: 4.8 },
    { type: 'cylinder', x: -3.9, z: -9.5, radius: 0.35, minY: 0, maxY: 4.8 },
    // Foundry Time Gate frame
    { type: 'box', minX: -2.8, maxX: 2.8, minZ: -15.6, maxZ: -14.4, minY: 0, maxY: 5 },
  ],
};

function useIndustrialMaterials(quality: GraphicsQuality) {
  return useMemo(() => {
    const tracker = new PbrMaterialTracker();

    const agedBrick = createBrickMasonryMaterial(tracker, quality, {
      brickHex: '#6c3627',
      mortarHex: '#6e665a',
      sootStrength: 0.34,
      repeatX: 4,
      repeatY: 3.5,
      seed: 19,
    });
    const darkBrick = createBrickMasonryMaterial(tracker, quality, {
      brickHex: '#4f2c22',
      mortarHex: '#595248',
      sootStrength: 0.42,
      repeatX: 3.5,
      repeatY: 3,
      seed: 31,
    });
    const wetCobble = createCobblestoneMaterial(tracker, quality, {
      stoneHex: '#4a4a4c',
      groutHex: '#1f1d1b',
      dampness: 0.48,
      repeatX: 3.5,
      repeatY: 14,
      seed: 47,
    });
    const graniteStone = createAshlarStoneMaterial(tracker, quality, {
      baseHex: '#5d5a54',
      mortarHex: '#2f2d29',
      rows: 5,
      cols: 3,
      repeatX: 3,
      repeatY: 6,
      baseRoughness: 0.72,
      normalStrength: 2.2,
      weatherStreak: 0.24,
      seed: 61,
    });
    const slateRoof = createRoofShingleMaterial(tracker, quality, '#2d3138', '#25282c', 4, 3);
    const castIron = createMetalMaterial(tracker, quality, {
      baseHex: '#25272b',
      patinaHex: '#443226',
      roughness: 0.5,
      metalness: 0.85,
      rivets: true,
      repeatX: 2,
      repeatY: 2,
      envMapIntensity: 1.05,
      seed: 73,
    });
    const machinedSteel = createMetalMaterial(tracker, quality, {
      baseHex: '#7d838a',
      roughness: 0.28,
      metalness: 0.92,
      brushed: true,
      envMapIntensity: 1.25,
      seed: 89,
    });
    const boilerBrass = createMetalMaterial(tracker, quality, {
      baseHex: '#cf9e4e',
      patinaHex: '#6d5730',
      roughness: 0.28,
      metalness: 0.9,
      envMapIntensity: 1.3,
      seed: 103,
    });
    const copperPipe = createMetalMaterial(tracker, quality, {
      baseHex: '#b3623e',
      patinaHex: '#4f6d5c',
      roughness: 0.34,
      metalness: 0.88,
      envMapIntensity: 1.2,
      seed: 117,
    });
    const oiledTimber = createWoodPlankMaterial(tracker, quality, {
      baseHex: '#4a3322',
      grainHex: '#26180e',
      planks: 6,
      repeatX: 2,
      repeatY: 2,
      roughness: 0.74,
      seed: 131,
    });
    const crateWood = createWoodPlankMaterial(tracker, quality, {
      baseHex: '#7d5c3a',
      grainHex: '#49331d',
      planks: 5,
      repeatX: 1,
      repeatY: 1,
      roughness: 0.84,
      seed: 149,
    });
    const tramWood = createWoodPlankMaterial(tracker, quality, {
      baseHex: '#6d2d1e',
      grainHex: '#3f160d',
      planks: 8,
      repeatX: 2,
      repeatY: 1,
      roughness: 0.56,
      seed: 163,
    });
    const valveRed = tracker.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#8f251b',
        roughness: 0.42,
        metalness: 0.65,
        envMapIntensity: 0.95,
      })
    );
    const factoryWindowGlow = tracker.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        color: '#8f6438',
        emissive: '#c87324',
        emissiveIntensity: 0.65,
        roughness: 0.14,
        metalness: 0.1,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.35,
      })
    );
    const tramGlass = tracker.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        color: '#2e251c',
        emissive: '#945b25',
        emissiveIntensity: 0.38,
        roughness: 0.1,
        metalness: 0.15,
        clearcoat: 1.0,
        envMapIntensity: 1.45,
      })
    );
    const lanternGlass = tracker.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        color: '#ffe4ad',
        emissive: '#ffab44',
        emissiveIntensity: 1.4,
        roughness: 0.15,
        metalness: 0.05,
        clearcoat: 0.85,
      })
    );
    const anthraciteCoal = tracker.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#1b1c1f',
        roughness: 0.86,
        metalness: 0.08,
        envMapIntensity: 0.4,
      })
    );

    return {
      agedBrick,
      darkBrick,
      wetCobble,
      graniteStone,
      slateRoof,
      castIron,
      machinedSteel,
      boilerBrass,
      copperPipe,
      oiledTimber,
      crateWood,
      tramWood,
      valveRed,
      factoryWindowGlow,
      tramGlass,
      lanternGlass,
      anthraciteCoal,
      dispose: () => tracker.dispose(),
    };
  }, [quality]);
}

type IndMatSet = ReturnType<typeof useIndustrialMaterials>;

// Recessed multi-pane Victorian arched iron-mullion factory window
const IndustrialFactoryWindow: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  mats: IndMatSet;
}> = ({ position, rotationY = 0, width = 1.4, height = 2.4, mats }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Dressed Stone Window Sill & Relieving Lintel */}
    <mesh position={[0, -height * 0.5 - 0.1, 0.12]} castShadow>
      <boxGeometry args={[width + 0.3, 0.18, 0.28]} />
      <primitive object={mats.graniteStone} attach="material" />
    </mesh>
    <mesh position={[0, height * 0.5 + 0.12, 0.1]} castShadow>
      <boxGeometry args={[width + 0.26, 0.22, 0.24]} />
      <primitive object={mats.graniteStone} attach="material" />
    </mesh>
    {/* Perimeter Cast-Iron Frame Jambs (open center so glass is unobstructed) */}
    {[-width * 0.48, width * 0.48].map((jx, i) => (
      <mesh key={`jb-${i}`} position={[jx, 0, 0.06]}>
        <boxGeometry args={[0.1, height, 0.12]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
    ))}
    {[-height * 0.48, height * 0.48].map((jy, i) => (
      <mesh key={`hd-${i}`} position={[0, jy, 0.06]}>
        <boxGeometry args={[width, 0.1, 0.12]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
    ))}
    {/* Warm Furnace-Lit Multi-Pane Reflective Glass */}
    <mesh position={[0, 0, 0.05]}>
      <boxGeometry args={[width - 0.14, height - 0.14, 0.05]} />
      <primitive object={mats.factoryWindowGlow} attach="material" />
    </mesh>
    {/* Vertical & Horizontal Iron Glazing Mullions */}
    {[-width * 0.24, 0, width * 0.24].map((mx, i) => (
      <mesh key={`vm-${i}`} position={[mx, 0, 0.095]}>
        <boxGeometry args={[0.045, height - 0.1, 0.04]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
    ))}
    {[-height * 0.25, 0, height * 0.25].map((my, i) => (
      <mesh key={`hm-${i}`} position={[0, my, 0.095]}>
        <boxGeometry args={[width - 0.1, 0.045, 0.04]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
    ))}
  </group>
);

const FactoryComplexWing: React.FC<{
  side: -1 | 1;
  mats: IndMatSet;
  quality: GraphicsQuality;
}> = ({ side, mats, quality }) => {
  const shadows = quality !== 'low';
  const inwardRot = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  const frontFaceX = side < 0 ? 4.2 : -4.2;
  const faceSign = side < 0 ? 1 : -1;

  return (
    <group position={[side * 11.4, 0, -2.5]}>
      {/* Granite Stone Plinth Foundation */}
      <mesh position={[0, 0.6, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[8.5, 1.2, 27.4]} />
        <primitive object={mats.graniteStone} attach="material" />
      </mesh>

      {/* Main 3-Story Aged Brick Foundry Facade */}
      <mesh position={[0, 5.7, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[8.3, 9.1, 27.0]} />
        <primitive object={side < 0 ? mats.agedBrick : mats.darkBrick} attach="material" />
      </mesh>

      {/* Projecting Brick Pilasters & Cast-Iron Wall Tie Plates */}
      {[-12, -7.5, -3, 1.5, 6, 10.5].map((pz) => (
        <React.Fragment key={`pil-${pz}`}>
          <mesh
            position={[frontFaceX - faceSign * 0.08, 5.5, pz]}
            castShadow={shadows}
            receiveShadow
          >
            <boxGeometry args={[0.38, 10.4, 0.65]} />
            <primitive object={mats.darkBrick} attach="material" />
          </mesh>
          <mesh position={[frontFaceX + faceSign * 0.12, 4.95, pz]}>
            <boxGeometry args={[0.06, 0.34, 0.34]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
        </React.Fragment>
      ))}
      {/* Vertical Exterior Iron Drainpipe & Steam Exhaust Conduit */}
      <mesh position={[frontFaceX + faceSign * 0.12, 5.2, -3.0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 10.0, 10]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      {/* Hanging Wrought-Iron Foundry Signboard Bracket */}
      {side < 0 && (
        <group position={[frontFaceX + 0.68, 4.25, 3.6]}>
          <mesh position={[-0.35, 0.32, 0]}>
            <boxGeometry args={[0.85, 0.06, 0.06]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.72, 0.45, 0.06]} />
            <primitive object={mats.oiledTimber} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.76, 0.49, 0.03]} />
            <primitive object={mats.boilerBrass} attach="material" />
          </mesh>
        </group>
      )}

      {/* Dressed Stone Cornice & Stringcourse Ledges */}
      <mesh position={[frontFaceX - faceSign * 0.04, 4.7, 0]} castShadow={shadows}>
        <boxGeometry args={[0.32, 0.24, 27.4]} />
        <primitive object={mats.graniteStone} attach="material" />
      </mesh>
      <mesh position={[frontFaceX - faceSign * 0.02, 10.25, 0]} castShadow={shadows}>
        <boxGeometry args={[0.48, 0.4, 27.6]} />
        <primitive object={mats.graniteStone} attach="material" />
      </mesh>

      {/* Sawtooth North-Light Pitched Slate Roof Bays */}
      {[-9, -3, 3, 9].map((rz) => (
        <group key={`saw-${rz}`} position={[0, 10.3, rz]}>
          <mesh position={[0, 1.15, 0]} rotation={[0.32, 0, 0]} castShadow={shadows}>
            <boxGeometry args={[8.5, 0.28, 6.2]} />
            <primitive object={mats.slateRoof} attach="material" />
          </mesh>
          {/* Skylight Vertical Glazing Strip */}
          <mesh position={[0, 1.1, 2.85]}>
            <boxGeometry args={[7.8, 1.45, 0.14]} />
            <primitive object={mats.factoryWindowGlow} attach="material" />
          </mesh>
        </group>
      ))}

      {/* Multi-Bay Recessed Factory Windows (2 stories across 5 bays) */}
      {[-9.75, -5.25, -0.75, 3.75, 8.25].map((wz) => (
        <React.Fragment key={`winbay-${wz}`}>
          <IndustrialFactoryWindow
            position={[frontFaceX - faceSign * 0.04, 2.95, wz]}
            rotationY={inwardRot}
            width={1.5}
            height={2.35}
            mats={mats}
          />
          <IndustrialFactoryWindow
            position={[frontFaceX - faceSign * 0.04, 7.25, wz]}
            rotationY={inwardRot}
            width={1.5}
            height={2.45}
            mats={mats}
          />
        </React.Fragment>
      ))}

      {/* Arched Iron-Doored Loading Bay */}
      <group position={[frontFaceX - faceSign * 0.04, 0, 6.0]} rotation={[0, inwardRot, 0]}>
        <mesh position={[0, 1.65, 0.06]}>
          <boxGeometry args={[2.1, 3.0, 0.16]} />
          <primitive object={mats.castIron} attach="material" />
        </mesh>
        <mesh position={[0, 1.55, 0.09]}>
          <boxGeometry args={[1.82, 2.75, 0.12]} />
          <primitive object={mats.oiledTimber} attach="material" />
        </mesh>
      </group>

      {/* Towering Octagonal Brick Smokestacks with Iron Bands & Plumes */}
      {[-6.5, 4.5].map((sz, idx) => {
        const stackH = idx === 0 ? 18.5 : 15.8;
        return (
          <group key={`stack-${sz}`} position={[faceSign * -1.4, 0, sz]}>
            <mesh position={[0, 1.8, 0]} castShadow={shadows}>
              <boxGeometry args={[2.2, 3.6, 2.2]} />
              <primitive object={mats.darkBrick} attach="material" />
            </mesh>
            <mesh position={[0, stackH * 0.5 + 1.8, 0]} castShadow={shadows}>
              <cylinderGeometry args={[0.72, 1.08, stackH - 1.5, 12]} />
              <primitive object={mats.agedBrick} attach="material" />
            </mesh>
            {/* Iron Tension Bands */}
            {[6.5, 10.5, 14.2].map((by) =>
              by < stackH ? (
                <mesh key={by} position={[0, by, 0]}>
                  <cylinderGeometry args={[0.92, 0.94, 0.14, 12]} />
                  <primitive object={mats.castIron} attach="material" />
                </mesh>
              ) : null
            )}
            {/* Corbelled Crown Rim */}
            <mesh position={[0, stackH + 1.05, 0]}>
              <cylinderGeometry args={[0.96, 0.74, 0.55, 12]} />
              <primitive object={mats.graniteStone} attach="material" />
            </mesh>
            {quality !== 'low' && (
              <AnimatedSmokePlume
                origin={[0, stackH + 1.4, 0]}
                color="#68635e"
                count={idx === 0 ? 52 : 36}
                riseHeight={11.5}
                spread={2.6}
                speed={0.16}
                opacity={0.18}
              />
            )}
          </group>
        );
      })}

      {/* Exterior Cast-Iron Walkway / Catwalk Balcony on East Wing */}
      {side > 0 && (
        <group position={[frontFaceX + 0.65, 4.8, -4.5]}>
          <mesh castShadow>
            <boxGeometry args={[1.35, 0.14, 13.0]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
          {/* Safety Handrail Posts & Bars */}
          {[-6, -4, -2, 0, 2, 4, 6].map((rz) => (
            <mesh key={`rp-${rz}`} position={[-0.6, 0.55, rz]}>
              <cylinderGeometry args={[0.03, 0.03, 1.05, 6]} />
              <primitive object={mats.castIron} attach="material" />
            </mesh>
          ))}
          {[0.55, 1.02].map((ry) => (
            <mesh key={`rb-${ry}`} position={[-0.6, ry, 0]}>
              <boxGeometry args={[0.045, 0.045, 12.6]} />
              <primitive object={mats.castIron} attach="material" />
            </mesh>
          ))}
          {/* Diagonal Support Brackets */}
          {[-5.5, -1.8, 1.8, 5.5].map((bz) => (
            <mesh key={`bk-${bz}`} position={[0.1, -0.55, bz]} rotation={[0, 0, -0.68]}>
              <boxGeometry args={[0.1, 1.4, 0.12]} />
              <primitive object={mats.castIron} attach="material" />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

// Overhead Riveted Cast-Iron Gantry & Copper Steam-Pipe Bridge Spanning the Street
const OverheadPipeGantry: React.FC<{ mats: IndMatSet; quality: GraphicsQuality }> = ({
  mats,
  quality,
}) => {
  const shadows = quality !== 'low';
  const pipeGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-7.4, 5.4, 0),
      new THREE.Vector3(-6.4, 6.9, 0),
      new THREE.Vector3(0, 7.05, 0),
      new THREE.Vector3(6.4, 6.9, 0),
      new THREE.Vector3(7.4, 5.4, 0),
    ]);
    return new THREE.TubeGeometry(curve, 28, 0.16, 10, false);
  }, []);
  useEffect(() => () => pipeGeo.dispose(), [pipeGeo]);

  return (
    <group position={[0, 0, -10.5]}>
      {/* Main Gantry Deck Beam */}
      <mesh position={[0, 6.15, 0]} castShadow={shadows}>
        <boxGeometry args={[14.8, 0.28, 1.25]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      {/* Truss Chords & Lattice Diagonals */}
      <mesh position={[0, 7.15, 0.56]} castShadow={shadows}>
        <boxGeometry args={[14.6, 0.14, 0.12]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      <mesh position={[0, 7.15, -0.56]} castShadow={shadows}>
        <boxGeometry args={[14.6, 0.14, 0.12]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      {[-6, -4, -2, 0, 2, 4, 6].map((gx) => (
        <React.Fragment key={`gt-${gx}`}>
          <mesh position={[gx, 6.65, 0.56]}>
            <boxGeometry args={[0.1, 1.0, 0.1]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
          <mesh position={[gx, 6.65, -0.56]}>
            <boxGeometry args={[0.1, 1.0, 0.1]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
        </React.Fragment>
      ))}
      {/* Large Copper Overhead Steam Conduit Pipe */}
      <mesh geometry={pipeGeo} material={mats.copperPipe} position={[0, 0, 0.18]} castShadow={shadows} />
      <mesh geometry={pipeGeo} material={mats.castIron} position={[0, -0.25, -0.18]} castShadow={shadows} />
    </group>
  );
};

// Detailed 1880s Industrial Street Tramcar Riding Along Longitudinal Street Rails
const VictorianSteamTram: React.FC<{
  position: [number, number, number];
  mats: IndMatSet;
}> = ({ position, mats }) => (
  <group position={position} rotation={[0, Math.PI / 2, 0]}>
    {/* Riveted Iron Chassis Frame */}
    <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.5, 0.24, 1.88]} />
      <primitive object={mats.castIron} attach="material" />
    </mesh>
    {/* 4 Flanged Spoked Steel Rail Wheels Riding Directly on Street Rails */}
    {[-1.45, 1.45].map((wx) =>
      [-0.82, 0.82].map((wz) => (
        <group key={`wh-${wx}-${wz}`} position={[wx, 0.37, wz]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.1, 20]} />
            <primitive object={mats.machinedSteel} attach="material" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.24, 0.24, 0.12, 12]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
        </group>
      ))
    )}
    {/* Buffer Couplers */}
    {[-2.36, 2.36].map((bx) => (
      <mesh key={`buf-${bx}`} position={[bx, 0.56, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.12, 0.26, 10]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
    ))}

    {/* Mahogany & Brass Panelled Carriage Lower Body */}
    <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.78, 0.92, 1.82]} />
      <primitive object={mats.tramWood} attach="material" />
    </mesh>
    {/* Brass Waist Molding Strip */}
    <mesh position={[0, 1.56, 0]}>
      <boxGeometry args={[3.84, 0.06, 1.88]} />
      <primitive object={mats.boilerBrass} attach="material" />
    </mesh>
    {/* Dark Reflective Multi-Pane Cabin Windows with Warm Interior Depth */}
    <mesh position={[0, 1.98, 0]} castShadow>
      <boxGeometry args={[3.62, 0.76, 1.72]} />
      <primitive object={mats.tramGlass} attach="material" />
    </mesh>
    {[-1.76, -0.88, 0, 0.88, 1.76].map((px) => (
      <React.Fragment key={`tp-${px}`}>
        <mesh position={[px, 1.98, 0.88]} castShadow>
          <boxGeometry args={[0.14, 0.82, 0.08]} />
          <primitive object={mats.oiledTimber} attach="material" />
        </mesh>
        <mesh position={[px, 1.98, -0.88]} castShadow>
          <boxGeometry args={[0.14, 0.82, 0.08]} />
          <primitive object={mats.oiledTimber} attach="material" />
        </mesh>
      </React.Fragment>
    ))}
    {/* Arched Clerestory Monitor Roof + Brass Exhaust Flue */}
    <mesh position={[0, 2.48, 0]} castShadow>
      <boxGeometry args={[4.42, 0.16, 2.02]} />
      <primitive object={mats.slateRoof} attach="material" />
    </mesh>
    <mesh position={[0, 2.7, 0]} castShadow>
      <boxGeometry args={[3.0, 0.26, 0.92]} />
      <primitive object={mats.oiledTimber} attach="material" />
    </mesh>
    <mesh position={[1.15, 2.95, 0]} castShadow>
      <cylinderGeometry args={[0.11, 0.14, 0.45, 12]} />
      <primitive object={mats.castIron} attach="material" />
    </mesh>
    {/* End Brass Stanchions & Oil Headlamp */}
    {[-2.14, 2.14].map((ex) => (
      <React.Fragment key={`end-${ex}`}>
        <mesh position={[ex, 1.18, 0.72]}>
          <cylinderGeometry args={[0.028, 0.028, 1.05, 8]} />
          <primitive object={mats.boilerBrass} attach="material" />
        </mesh>
        <mesh position={[ex, 1.18, -0.72]}>
          <cylinderGeometry args={[0.028, 0.028, 1.05, 8]} />
          <primitive object={mats.boilerBrass} attach="material" />
        </mesh>
        <mesh position={[ex + (ex < 0 ? -0.1 : 0.1), 1.45, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.12, 0.14, 0.16, 12]} />
          <primitive object={mats.boilerBrass} attach="material" />
        </mesh>
      </React.Fragment>
    ))}
  </group>
);

// Animated 1880s Horizontal Workshop Steam Engine + Watt Governor + Vertical Boiler
const WorkshopSteamEngineArtifact: React.FC<{
  target: WorldRenderProps['world']['interactiveObjects'][number];
  mats: IndMatSet;
  focused: boolean;
  quality: GraphicsQuality;
}> = ({ target, mats, focused, quality }) => {
  const flywheelRef = useRef<THREE.Group>(null);
  const governorRef = useRef<THREE.Group>(null);
  const pistonRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const speed = focused ? 2.8 : 1.7;
    if (flywheelRef.current) flywheelRef.current.rotation.z -= delta * speed;
    if (governorRef.current) governorRef.current.rotation.y += delta * speed * 2.2;
    if (pistonRef.current) pistonRef.current.position.x = -0.1 + Math.sin(t * speed) * 0.16;
  });

  const spokes = [0, Math.PI / 3, (2 * Math.PI) / 3];

  return (
    <InteractiveArtifact
      target={target}
      ringPosition={[target.position[0], 0.05, target.position[2]]}
      ringRadius={1.35}
    >
      <group position={[target.position[0], 0, target.position[2]]} rotation={[0, 0.38, 0]}>
        {/* Brick & Granite Machinery Plinth */}
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.35, 0.48, 1.75]} />
          <primitive object={mats.agedBrick} attach="material" />
        </mesh>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.45, 0.12, 1.85]} />
          <primitive object={mats.graniteStone} attach="material" />
        </mesh>
        {/* Bolted Cast-Iron Engine Bedplate */}
        <mesh position={[0.05, 0.65, 0.18]} castShadow>
          <boxGeometry args={[1.95, 0.14, 0.92]} />
          <primitive object={mats.castIron} attach="material" />
        </mesh>

        {/* Horizontal Brass-Banded Steam Cylinder & Valve Chest */}
        <group position={[-0.48, 0.96, 0.18]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.72, 20]} />
            <primitive object={mats.oiledTimber} attach="material" />
          </mesh>
          {[-0.36, 0.36].map((cx) => (
            <mesh key={`cap-${cx}`} position={[cx, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.27, 0.27, 0.06, 20]} />
              <primitive object={mats.castIron} attach="material" />
            </mesh>
          ))}
          {[-0.22, 0, 0.22].map((bx) => (
            <mesh key={`band-${bx}`} position={[bx, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.252, 0.252, 0.04, 20]} />
              <primitive object={mats.boilerBrass} attach="material" />
            </mesh>
          ))}
        </group>

        {/* Reciprocating Piston Rod & Crosshead */}
        <mesh ref={pistonRef} position={[-0.08, 0.96, 0.18]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.036, 0.036, 0.65, 10]} />
          <primitive object={mats.machinedSteel} attach="material" />
        </mesh>

        {/* Large 6-Spoke Rotating Cast-Iron Flywheel */}
        <group ref={flywheelRef} position={[0.58, 1.08, 0.42]}>
          <mesh castShadow>
            <torusGeometry args={[0.58, 0.075, 12, 36]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.16, 16]} />
            <primitive object={mats.boilerBrass} attach="material" />
          </mesh>
          {spokes.map((ang, i) => (
            <mesh key={`sp-${i}`} rotation={[0, 0, ang]} castShadow>
              <boxGeometry args={[0.075, 1.12, 0.055]} />
              <primitive object={mats.castIron} attach="material" />
            </mesh>
          ))}
        </group>

        {/* Spinning Watt Centrifugal Flyball Governor */}
        <group position={[-0.05, 1.12, 0.18]}>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.04, 0.07, 0.34, 10]} />
            <primitive object={mats.boilerBrass} attach="material" />
          </mesh>
          <group ref={governorRef} position={[0, 0.42, 0]}>
            <mesh>
              <cylinderGeometry args={[0.025, 0.025, 0.42, 8]} />
              <primitive object={mats.machinedSteel} attach="material" />
            </mesh>
            {[-1, 1].map((side) => (
              <group key={side} rotation={[0, 0, side * 0.45]}>
                <mesh position={[side * 0.11, -0.06, 0]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.24, 6]} />
                  <primitive object={mats.boilerBrass} attach="material" />
                </mesh>
                <mesh position={[side * 0.16, -0.18, 0]}>
                  <sphereGeometry args={[0.068, 12, 10]} />
                  <primitive object={mats.boilerBrass} attach="material" />
                </mesh>
              </group>
            ))}
          </group>
        </group>

        {/* Auxiliary Vertical Riveted Boiler + Copper Feed Pipe + Valve Wheel */}
        <group position={[-0.45, 1.25, -0.42]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.38, 0.4, 1.45, 20]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <sphereGeometry args={[0.38, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
          <mesh position={[0, 1.05, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 0.55, 12]} />
            <primitive object={mats.copperPipe} attach="material" />
          </mesh>
          {/* Red Shutoff Handwheel */}
          <mesh position={[0.42, 0.1, 0.18]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.11, 0.02, 8, 18]} />
            <primitive object={mats.valveRed} attach="material" />
          </mesh>
          {quality !== 'low' && (
            <AnimatedSmokePlume
              origin={[0, 1.38, 0]}
              color="#f2efe9"
              count={32}
              riseHeight={3.2}
              spread={0.45}
              speed={0.42}
              opacity={0.18}
            />
          )}
        </group>

        <pointLight
          position={[0.2, 1.75, 0.5]}
          color="#f0a85c"
          intensity={focused ? 4.8 : 1.6}
          distance={5.5}
        />
      </group>
    </InteractiveArtifact>
  );
};

const GasStreetLampModel: React.FC<{
  position: [number, number, number];
  mats: IndMatSet;
  castLight?: boolean;
  lightIntensity?: number;
}> = ({ position, mats, castLight = true, lightIntensity = 9 }) => {
  const lightRef = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (lightRef.current) {
      const t = clock.getElapsedTime();
      lightRef.current.intensity =
        lightIntensity * (0.95 + Math.sin(t * 9.5 + position[2]) * 0.04);
    }
  });

  return (
    <group position={position}>
      {/* Stepped Octagonal Cast-Iron Base */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.28, 0.5, 8]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 0.45, 8]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      {/* Fluted Tapered Column */}
      <mesh position={[0, 2.25, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.11, 2.65, 12]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      {/* Victorian Ladder-Rest Crossbar */}
      <mesh position={[0, 3.35, 0]}>
        <boxGeometry args={[0.58, 0.045, 0.045]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      {[-0.26, 0.26].map((kx) => (
        <mesh key={kx} position={[kx, 3.38, 0]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <primitive object={mats.boilerBrass} attach="material" />
        </mesh>
      ))}
      {/* Ornate Hexagonal Glass & Copper Lantern Cage */}
      <mesh position={[0, 3.62, 0]}>
        <cylinderGeometry args={[0.22, 0.13, 0.08, 6]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      <mesh position={[0, 3.92, 0]}>
        <cylinderGeometry args={[0.24, 0.17, 0.52, 6]} />
        <primitive object={mats.lanternGlass} attach="material" />
      </mesh>
      {/* Lantern Corner Cage Bars */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={`cage-${i}`} position={[Math.cos(a) * 0.21, 3.92, Math.sin(a) * 0.21]}>
            <cylinderGeometry args={[0.012, 0.012, 0.54, 6]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
        );
      })}
      {/* Copper/Iron Lantern Hood & Finial */}
      <mesh position={[0, 4.28, 0]}>
        <coneGeometry args={[0.29, 0.26, 6]} />
        <primitive object={mats.castIron} attach="material" />
      </mesh>
      <mesh position={[0, 4.46, 0]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <primitive object={mats.boilerBrass} attach="material" />
      </mesh>
      {castLight && (
        <pointLight
          ref={lightRef}
          position={[0, 3.92, 0]}
          color="#ffba63"
          intensity={lightIntensity}
          distance={12}
          decay={1.7}
        />
      )}
    </group>
  );
};

export const IndustrialWorld: React.FC<WorldRenderProps> = ({
  world,
  quality,
  activeTargetId,
  guidedTargetId,
}) => {
  const mats = useIndustrialMaterials(quality);
  const shadows = quality !== 'low';

  useEffect(() => () => mats.dispose(), [mats]);

  const engineTarget = world.interactiveObjects.find((t) => t.id === 'steam-engine');
  const lampTarget = world.interactiveObjects.find((t) => t.id === 'street-lamp');
  const portalTarget = world.interactiveObjects.find((t) => t.category === 'portal');

  return (
    <group>
      {/* Surrounding Urban Industrial Ground Skirt */}
      <RollingTerrain
        innerFlatRadius={23}
        outerRadius={140}
        heightScale={3.5}
        seed={41}
        material={mats.wetCobble}
        yOffset={-0.1}
      />

      {/* Wet Belgian-Block Granite Cobblestone Carriageway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow={shadows}>
        <planeGeometry args={[10, 44]} />
        <primitive object={mats.wetCobble} attach="material" />
      </mesh>

      {/* Embedded Street Steel Tramway Tracks Along Z (Aligned Under Steam Tram Wheels) */}
      {[0.33, 1.97].map((rx) => (
        <mesh key={`st-rail-${rx}`} position={[rx, 0.015, -2]} receiveShadow={shadows}>
          <boxGeometry args={[0.09, 0.03, 38]} />
          <primitive object={mats.machinedSteel} attach="material" />
        </mesh>
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <mesh key={`tie-${i}`} position={[1.15, 0.004, 15 - i * 1.4]} receiveShadow>
          <boxGeometry args={[2.2, 0.015, 0.22]} />
          <primitive object={mats.oiledTimber} attach="material" />
        </mesh>
      ))}

      {/* Raised Granite Sidewalks & Curbs on Both Sides */}
      {[-1, 1].map((side) => (
        <group key={`sidewalk-${side}`}>
          <mesh position={[side * 9.2, 0.08, -2]} receiveShadow={shadows}>
            <boxGeometry args={[11.0, 0.16, 42]} />
            <primitive object={mats.graniteStone} attach="material" />
          </mesh>
          <mesh position={[side * 3.7, 0.095, -2]} receiveShadow={shadows}>
            <boxGeometry args={[0.28, 0.19, 42]} />
            <primitive object={mats.graniteStone} attach="material" />
          </mesh>
        </group>
      ))}

      {/* Large 1880s Brick Factory Complexes Framing the Street */}
      <FactoryComplexWing side={-1} mats={mats} quality={quality} />
      <FactoryComplexWing side={1} mats={mats} quality={quality} />

      {/* Overhead Riveted Iron Gantry & Copper Steam Pipes */}
      <OverheadPipeGantry mats={mats} quality={quality} />

      {/* 1880s Steam Rail Carriage on Eastern Street Track */}
      <VictorianSteamTram position={[1.15, 0, -10.2]} mats={mats} />

      {/* East Foundry Yard: Riveted Boiler Accumulator with Firebox Door & Pressure Gauge */}
      <group position={[5.6, 0.16, 2.7]}>
        <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.8, 2.8]} />
          <primitive object={mats.agedBrick} attach="material" />
        </mesh>
        <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.68, 0.68, 2.6, 20]} />
          <primitive object={mats.castIron} attach="material" />
        </mesh>
        {/* Front Riveted End Flange, Firebox Door & Brass Pressure Gauge */}
        <mesh position={[0, 1.35, 1.31]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.08, 20]} />
          <primitive object={mats.machinedSteel} attach="material" />
        </mesh>
        <mesh position={[0, 1.24, 1.37]}>
          <boxGeometry args={[0.52, 0.46, 0.06]} />
          <primitive object={mats.castIron} attach="material" />
        </mesh>
        <mesh position={[0, 1.24, 1.39]}>
          <boxGeometry args={[0.34, 0.18, 0.04]} />
          <primitive object={mats.lanternGlass} attach="material" />
        </mesh>
        <mesh position={[0.28, 1.78, 1.35]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.08, 14]} />
          <primitive object={mats.boilerBrass} attach="material" />
        </mesh>
        <mesh position={[0, 2.22, 0.5]} castShadow>
          <cylinderGeometry args={[0.15, 0.18, 0.65, 12]} />
          <primitive object={mats.boilerBrass} attach="material" />
        </mesh>
        {quality !== 'low' && (
          <AnimatedSmokePlume
            origin={[0, 2.6, 0.5]}
            color="#f0ece4"
            count={28}
            riseHeight={3.8}
            spread={0.65}
            speed={0.42}
            opacity={0.18}
          />
        )}
      </group>

      {/* Blacksmith Anvil & Workbench */}
      <group position={[5.7, 0.16, -3.0]}>
        <mesh position={[0, 0.86, 0]} castShadow>
          <boxGeometry args={[1.4, 0.1, 2.1]} />
          <primitive object={mats.oiledTimber} attach="material" />
        </mesh>
        {[-0.55, 0.55].map((lx) =>
          [-0.9, 0.9].map((lz) => (
            <mesh key={`wb-${lx}-${lz}`} position={[lx, 0.42, lz]} castShadow>
              <boxGeometry args={[0.1, 0.84, 0.1]} />
              <primitive object={mats.oiledTimber} attach="material" />
            </mesh>
          ))
        )}
        <mesh position={[-0.9, 0.35, 0.5]} castShadow>
          <cylinderGeometry args={[0.24, 0.28, 0.7, 10]} />
          <primitive object={mats.oiledTimber} attach="material" />
        </mesh>
        <mesh position={[-0.9, 0.78, 0.5]} castShadow>
          <boxGeometry args={[0.28, 0.2, 0.56]} />
          <primitive object={mats.castIron} attach="material" />
        </mesh>
      </group>

      {/* West Sidewalk: Stacked Crates, Oil Barrels & Anthracite Coal Heap */}
      <group position={[-5.6, 0.16, 4.9]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.9, 0.92]} />
          <primitive object={mats.crateWood} attach="material" />
        </mesh>
        <mesh position={[0.2, 0.45, 1.05]} rotation={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.88, 0.88, 0.88]} />
          <primitive object={mats.crateWood} attach="material" />
        </mesh>
        <mesh position={[0.05, 1.3, 0.42]} rotation={[0, -0.18, 0]} castShadow>
          <boxGeometry args={[0.78, 0.78, 0.78]} />
          <primitive object={mats.crateWood} attach="material" />
        </mesh>
        <mesh position={[-0.4, 0.42, -1.0]} castShadow>
          <cylinderGeometry args={[0.3, 0.28, 0.84, 14]} />
          <primitive object={mats.castIron} attach="material" />
        </mesh>
        {/* Timber Coal Bunker Filled With Matte Jagged Coal Lumps */}
        <mesh position={[0.62, 0.22, -1.1]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.44, 1.32]} />
          <primitive object={mats.oiledTimber} attach="material" />
        </mesh>
        <DisplacedRock
          position={[0.6, 0.36, -1.1]}
          scale={[0.58, 0.38, 0.52]}
          seed={19}
          material={mats.anthraciteCoal}
        />
        <DisplacedRock
          position={[0.25, 0.48, -0.95]}
          scale={[0.28, 0.24, 0.28]}
          seed={23}
          material={mats.anthraciteCoal}
        />
        <DisplacedRock
          position={[0.88, 0.45, -1.25]}
          scale={[0.3, 0.22, 0.28]}
          seed={29}
          material={mats.anthraciteCoal}
        />
      </group>

      {/* Cast-Iron Street Bollards Along Sidewalks */}
      {[-8.5, -1.5, 5.5].map((bz) =>
        [-3.8, 3.8].map((bx) => (
          <mesh key={`bol-${bx}-${bz}`} position={[bx, 0.55, bz]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 0.82, 10]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
        ))
      )}

      {/* Period Gas Street Lamps Lining the District */}
      <GasStreetLampModel position={[-3.9, 0.16, 2.5]} mats={mats} castLight={quality !== 'low'} lightIntensity={9.5} />
      <GasStreetLampModel position={[3.9, 0.16, 2.5]} mats={mats} castLight={quality !== 'low'} lightIntensity={9.5} />
      <GasStreetLampModel position={[-3.9, 0.16, -9.5]} mats={mats} castLight={false} />

      {/* Background Victorian Skyline: Brick Warehouses, Distant Chimneys & Gasometer Frame */}
      <group position={[0, 0, -34]}>
        <mesh position={[-12, 5.5, -4]} receiveShadow>
          <boxGeometry args={[12, 11, 8]} />
          <primitive object={mats.darkBrick} attach="material" />
        </mesh>
        <mesh position={[13, 6.2, -6]} receiveShadow>
          <boxGeometry args={[14, 12.4, 9]} />
          <primitive object={mats.agedBrick} attach="material" />
        </mesh>
        {/* Victorian Cylindrical Iron Gasometer Silhouette */}
        <group position={[1.5, 0, -14]}>
          <mesh position={[0, 5.5, 0]}>
            <cylinderGeometry args={[6.5, 6.5, 11, 24]} />
            <primitive object={mats.castIron} attach="material" />
          </mesh>
          <mesh position={[0, 11.4, 0]}>
            <cylinderGeometry args={[6.9, 6.9, 0.4, 24]} />
            <primitive object={mats.machinedSteel} attach="material" />
          </mesh>
        </group>
        {/* Distant Factory Smokestack */}
        <mesh position={[-9, 11, -11]}>
          <cylinderGeometry args={[0.85, 1.35, 22, 12]} />
          <primitive object={mats.darkBrick} attach="material" />
        </mesh>
      </group>

      {/* Interactive Artifacts */}
      {engineTarget && (
        <WorkshopSteamEngineArtifact
          target={engineTarget}
          mats={mats}
          focused={activeTargetId === engineTarget.id || guidedTargetId === engineTarget.id}
          quality={quality}
        />
      )}

      {lampTarget && (
        <InteractiveArtifact
          target={lampTarget}
          ringPosition={[lampTarget.position[0], 0.18, lampTarget.position[2]]}
          ringRadius={0.85}
        >
          <group>
            {/* Sidewalk curb stone plinth & cast-iron inspection grate */}
            <mesh position={[lampTarget.position[0] + 0.55, 0.17, lampTarget.position[2]]} receiveShadow>
              <boxGeometry args={[0.55, 0.04, 0.55]} />
              <primitive object={mats.castIron} attach="material" />
            </mesh>
            <GasStreetLampModel
              position={[lampTarget.position[0], 0.16, lampTarget.position[2]]}
              mats={mats}
              castLight
              lightIntensity={
                activeTargetId === lampTarget.id || guidedTargetId === lampTarget.id ? 14 : 10
              }
            />
          </group>
        </InteractiveArtifact>
      )}

      {portalTarget && (
        <EraChronosPortal
          world={world}
          target={portalTarget}
          frameMaterial={mats.castIron}
          trimMaterial={mats.boilerBrass}
          daisMaterial={mats.graniteStone}
        />
      )}

      <AtmosphericMotes quality={quality} color="#dcb07a" bounds={[22, 8, 34]} sizeScale={22} />
    </group>
  );
};
