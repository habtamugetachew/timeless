import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TempleMaterialSet } from './materials';
import type { GraphicsQuality } from '../../store/useAppStore';
import {
  AtmosphericMotes,
  DatePalmTree,
  DisplacedRock,
  RollingTerrain,
} from '../shared/NatureAndProps';

interface TempleArchitectureProps {
  materials: TempleMaterialSet;
  quality: GraphicsQuality;
}

const COLUMN_Z_POSITIONS = [10, 2, -6, -14];
const SCONCE_Z_POSITIONS = [10, 2, -6, -14];

const BrazierFlame: React.FC<{ position: [number, number, number]; castLight?: boolean }> = ({
  position,
  castLight = false,
}) => {
  const lightRef = useRef<THREE.PointLight>(null);
  const groupRef = useRef<THREE.Group>(null);

  const flameShader = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: position[0] * 1.7 + position[2] * 0.9 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uSeed;
        varying vec2 vUv;
        void main() {
          float x = (vUv.x - 0.5) * 2.0;
          float y = vUv.y;
          float sway = sin(uTime * 6.5 + y * 5.0 + uSeed) * 0.16 * y;
          float width = mix(0.65, 0.05, pow(y, 0.85));
          float mask = smoothstep(width, width * 0.15, abs(x - sway)) * smoothstep(0.0, 0.15, y) * smoothstep(1.0, 0.25, y);
          vec3 core = vec3(1.0, 0.95, 0.72);
          vec3 outer = vec3(1.0, 0.45, 0.08);
          vec3 col = mix(outer, core, smoothstep(0.45, 0.0, abs(x - sway)) * (1.0 - y * 0.55));
          gl_FragColor = vec4(col, mask * 0.92);
        }
      `,
    });
  }, [position]);

  useEffect(() => () => flameShader.dispose(), [flameShader]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    flameShader.uniforms.uTime.value = t;
    const flicker =
      1 + Math.sin(t * 7.2 + position[0] * 3) * 0.08 + Math.cos(t * 13.5 + position[2]) * 0.04;
    if (lightRef.current) {
      lightRef.current.intensity = 13 * flicker;
    }
    if (groupRef.current) {
      groupRef.current.scale.set(1, flicker * 1.04, 1);
    }
  });

  return (
    <group position={position}>
      <group ref={groupRef}>
        <mesh position={[0, 0.24, 0]} material={flameShader}>
          <planeGeometry args={[0.38, 0.56]} />
        </mesh>
        <mesh position={[0, 0.24, 0]} rotation={[0, Math.PI / 2, 0]} material={flameShader}>
          <planeGeometry args={[0.38, 0.56]} />
        </mesh>
      </group>
      <mesh position={[0, 0.03, 0]}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshStandardMaterial
          color="#3a1608"
          emissive="#ff6b1a"
          emissiveIntensity={1.5}
          roughness={0.9}
        />
      </mesh>
      {castLight && (
        <pointLight
          ref={lightRef}
          position={[0, 0.48, 0]}
          color="#f0a848"
          intensity={13}
          distance={14}
          decay={1.8}
        />
      )}
    </group>
  );
};

// Lathe profile for authentic Egyptian bundled papyrus column + open bell capital
function buildColumnGeometries() {
  const shaftProfile = [
    new THREE.Vector2(0.94, 0.0),
    new THREE.Vector2(0.94, 0.14),
    new THREE.Vector2(0.84, 0.28),
    new THREE.Vector2(0.87, 0.85),
    new THREE.Vector2(0.84, 2.4),
    new THREE.Vector2(0.77, 4.6),
    new THREE.Vector2(0.69, 6.45),
    new THREE.Vector2(0.66, 6.62),
    new THREE.Vector2(0.72, 6.68),
    new THREE.Vector2(0.68, 6.76),
    new THREE.Vector2(0.74, 7.05),
    new THREE.Vector2(0.92, 7.45),
    new THREE.Vector2(1.22, 7.75),
    new THREE.Vector2(1.16, 7.92),
    new THREE.Vector2(0.86, 7.92),
  ];
  const shaft = new THREE.LatheGeometry(shaftProfile, 24);
  shaft.computeVertexNormals();

  const brazierBowlProfile = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.24, 0.04),
    new THREE.Vector2(0.38, 0.18),
    new THREE.Vector2(0.5, 0.36),
    new THREE.Vector2(0.54, 0.44),
    new THREE.Vector2(0.46, 0.44),
    new THREE.Vector2(0.38, 0.24),
    new THREE.Vector2(0.02, 0.14),
  ];
  const brazierBowl = new THREE.LatheGeometry(brazierBowlProfile, 20);
  brazierBowl.computeVertexNormals();

  return { shaft, brazierBowl };
}

function buildSphinxHeaddressGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.42, -0.34);
  shape.lineTo(0.42, -0.34);
  shape.lineTo(0.36, 0.18);
  shape.quadraticCurveTo(0.28, 0.44, 0, 0.48);
  shape.quadraticCurveTo(-0.28, 0.44, -0.36, 0.18);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

const GuardianSphinx: React.FC<{
  position: [number, number, number];
  facingRight: boolean;
  materials: TempleMaterialSet;
}> = ({ position, facingRight, materials }) => {
  const nemesGeo = useMemo(() => buildSphinxHeaddressGeometry(), []);
  useEffect(() => () => nemesGeo.dispose(), [nemesGeo]);

  return (
    <group position={position} rotation={[0, facingRight ? -Math.PI * 0.38 : -Math.PI * 0.62, 0]}>
      {/* Stepped Inscribed Sandstone Plinth */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.15, 0.28, 1.15]} />
        <primitive object={materials.darkObsidian} attach="material" />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.22, 0.98]} />
        <primitive object={materials.carvedSandstone} attach="material" />
      </mesh>

      {/* Reclining Lion Body & Haunches (Monolithic Carved Sandstone) */}
      <mesh position={[-0.18, 0.78, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.56, 0.62]} />
        <primitive object={materials.carvedSandstone} attach="material" />
      </mesh>
      <mesh position={[-0.64, 0.8, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.31, 0.34, 0.62, 16]} />
        <primitive object={materials.carvedSandstone} attach="material" />
      </mesh>
      {/* Draped Chest Apron */}
      <mesh position={[0.38, 0.9, 0]} rotation={[0, 0, -0.18]} castShadow>
        <boxGeometry args={[0.36, 0.72, 0.56]} />
        <primitive object={materials.carvedSandstone} attach="material" />
      </mesh>

      {/* Outstretched Forelegs & Sculpted Paws */}
      {[-0.22, 0.22].map((zOff) => (
        <group key={`paw-${zOff}`} position={[0.56, 0.56, zOff]}>
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.64, 0.16, 0.16]} />
            <primitive object={materials.carvedSandstone} attach="material" />
          </mesh>
          <mesh position={[0.34, 0.02, 0]} castShadow>
            <boxGeometry args={[0.16, 0.18, 0.2]} />
            <primitive object={materials.carvedSandstone} attach="material" />
          </mesh>
        </group>
      ))}

      {/* Rear Folded Haunch Flanks */}
      {[-0.31, 0.31].map((zOff) => (
        <mesh key={`haunch-${zOff}`} position={[-0.48, 0.6, zOff]} castShadow>
          <boxGeometry args={[0.58, 0.24, 0.12]} />
          <primitive object={materials.carvedSandstone} attach="material" />
        </mesh>
      ))}

      {/* Royal Nemes Headdress & Sculpted Pharaonic Face */}
      <group position={[0.42, 1.38, 0]}>
        <mesh
          geometry={nemesGeo}
          material={materials.carvedSandstone}
          rotation={[0, Math.PI / 2, 0]}
          castShadow
        />
        <mesh position={[0.18, -0.02, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.14, 0.34, 14]} />
          <primitive object={materials.carvedSandstone} attach="material" />
        </mesh>
        <mesh position={[0.31, 0.02, 0]} castShadow>
          <boxGeometry args={[0.07, 0.12, 0.06]} />
          <primitive object={materials.carvedSandstone} attach="material" />
        </mesh>
        <mesh position={[0.25, -0.24, 0]} rotation={[0, 0, 0.15]} castShadow>
          <boxGeometry args={[0.08, 0.22, 0.08]} />
          <primitive object={materials.agedBronze} attach="material" />
        </mesh>
        <mesh position={[0.22, 0.32, 0]} castShadow>
          <boxGeometry args={[0.1, 0.2, 0.08]} />
          <primitive object={materials.polishedGold} attach="material" />
        </mesh>
      </group>
    </group>
  );
};

// Multi-course stepped Egyptian pyramid with weathered limestone apex casing
const SteppedPyramid: React.FC<{
  position: [number, number, number];
  baseHalf: number;
  height: number;
  stoneMat: THREE.Material;
  capMat: THREE.Material;
}> = ({ position, baseHalf, height, stoneMat, capMat }) => {
  const tiers = 14;
  const tierH = (height * 0.82) / tiers;

  return (
    <group position={position}>
      {Array.from({ length: tiers }, (_, i) => {
        const t = i / tiers;
        const w = baseHalf * 2 * (1 - t * 0.82);
        return (
          <mesh key={i} position={[0, i * tierH + tierH * 0.5, 0]} receiveShadow>
            <boxGeometry args={[w, tierH * 1.02, w]} />
            <primitive object={stoneMat} attach="material" />
          </mesh>
        );
      })}
      {/* Remaining smooth limestone casing apex */}
      <mesh
        position={[0, height * 0.82 + (height * 0.18) * 0.5, 0]}
        rotation={[0, Math.PI / 4, 0]}
      >
        <coneGeometry args={[baseHalf * 0.255, height * 0.18, 4]} />
        <primitive object={capMat} attach="material" />
      </mesh>
    </group>
  );
};

const GraniteObelisk: React.FC<{
  position: [number, number, number];
  height?: number;
  materials: TempleMaterialSet;
}> = ({ position, height = 10.5, materials }) => (
  <group position={position}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.9, 0.9, 1.9]} />
      <primitive object={materials.darkObsidian} attach="material" />
    </mesh>
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.55, 0.35, 1.55]} />
      <primitive object={materials.graniteRed} attach="material" />
    </mesh>
    <mesh position={[0, 1.2 + height * 0.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <cylinderGeometry args={[0.38, 0.68, height, 4]} />
      <primitive object={materials.graniteRed} attach="material" />
    </mesh>
    <mesh position={[0, 1.2 + height + 0.48, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[0.38, 0.96, 4]} />
      <primitive object={materials.polishedGold} attach="material" />
    </mesh>
  </group>
);

export const TempleArchitecture: React.FC<TempleArchitectureProps> = ({ materials, quality }) => {
  const shadowsEnabled = quality !== 'low';
  const { shaft: columnShaftGeo, brazierBowl: brazierBowlGeo } = useMemo(
    () => buildColumnGeometries(),
    []
  );

  useEffect(() => {
    return () => {
      columnShaftGeo.dispose();
      brazierBowlGeo.dispose();
    };
  }, [columnShaftGeo, brazierBowlGeo]);

  return (
    <group>
      {/* Rolling Desert Dune Terrain Encircling the Sanctuary */}
      <RollingTerrain
        innerFlatRadius={22}
        outerRadius={145}
        heightScale={6.5}
        seed={7}
        material={materials.desertSand}
        yOffset={-0.12}
      />

      {/* Outer Sandstone Temple Plaza Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -4]} receiveShadow={shadowsEnabled}>
        <planeGeometry args={[48, 62]} />
        <primitive object={materials.sandstoneWall} attach="material" />
      </mesh>

      {/* Central Dark Honed Basalt Ceremonial Runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, -2]} receiveShadow={shadowsEnabled}>
        <planeGeometry args={[4.8, 46]} />
        <primitive object={materials.basaltFloor} attach="material" />
      </mesh>

      {/* Stepped Bronze & Gold Inlaid Border Strips */}
      {[-2.48, 2.48].map((x) => (
        <mesh key={`strip-${x}`} position={[x, 0.038, -2]} receiveShadow={shadowsEnabled}>
          <boxGeometry args={[0.2, 0.06, 46]} />
          <primitive object={materials.agedBronze} attach="material" />
        </mesh>
      ))}
      {[-2.34, 2.34].map((x) => (
        <mesh key={`gold-strip-${x}`} position={[x, 0.045, -2]}>
          <boxGeometry args={[0.05, 0.07, 46]} />
          <primitive object={materials.polishedGold} attach="material" />
        </mesh>
      ))}

      {/* Floor Sun-Disk Brass Medallions */}
      {[-14, -6, 2, 10].map((z) => (
        <group key={`floor-seal-${z}`} position={[0, 0.048, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <ringGeometry args={[0.62, 0.72, 32]} />
            <primitive object={materials.polishedGold} attach="material" />
          </mesh>
          <mesh>
            <ringGeometry args={[0.32, 0.38, 24]} />
            <primitive object={materials.agedBronze} attach="material" />
          </mesh>
        </group>
      ))}

      {/* Side Sandstone Temple Aisles */}
      {[-5.8, 5.8].map((x) => (
        <mesh
          key={`aisle-${x}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, 0.005, -2]}
          receiveShadow={shadowsEnabled}
        >
          <planeGeometry args={[6.8, 46]} />
          <primitive object={materials.sandstoneFloor} attach="material" />
        </mesh>
      ))}

      {/* Monumental Side Walls with Recessed Niches, Pilasters & Clerestory Depth */}
      {[-9.5, 9.5].map((x) => {
        const inward = x < 0 ? 1 : -1;
        return (
          <group key={`side-wall-${x}`} position={[x, 0, -2]}>
            {/* Main Thick Battered Sandstone Wall */}
            <mesh position={[0, 4.7, 0]} receiveShadow={shadowsEnabled} castShadow={shadowsEnabled}>
              <boxGeometry args={[0.95, 9.4, 46]} />
              <primitive object={materials.sandstoneWall} attach="material" />
            </mesh>
            {/* Base Stone Dado Molding */}
            <mesh position={[inward * 0.48, 0.65, 0]} receiveShadow={shadowsEnabled}>
              <boxGeometry args={[0.32, 1.3, 46]} />
              <primitive object={materials.darkObsidian} attach="material" />
            </mesh>
            {/* Carved Hieroglyphic Frieze Band */}
            <mesh position={[inward * 0.44, 7.1, 0]}>
              <boxGeometry args={[0.24, 1.45, 45.6]} />
              <primitive object={materials.carvedFrieze} attach="material" />
            </mesh>
            {/* Cavetto Cornice Cap */}
            <mesh position={[inward * 0.56, 9.25, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[0.55, 0.58, 46.4]} />
              <primitive object={materials.carvedSandstone} attach="material" />
            </mesh>
            {/* Wall Pilasters Framing Bays */}
            {[-18, -10, -2, 6, 14, 21].map((pz) => (
              <mesh
                key={`pil-${x}-${pz}`}
                position={[inward * 0.48, 4.6, pz]}
                castShadow={shadowsEnabled}
                receiveShadow={shadowsEnabled}
              >
                <boxGeometry args={[0.45, 9.2, 0.92]} />
                <primitive object={materials.carvedSandstone} attach="material" />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Back Sanctuary Pylon Wall with Recessed Altar Framing */}
      <group position={[0, 0, -24.5]}>
        <mesh position={[0, 5.2, 0]} receiveShadow={shadowsEnabled} castShadow={shadowsEnabled}>
          <boxGeometry args={[20.4, 10.4, 1.4]} />
          <primitive object={materials.sandstoneWall} attach="material" />
        </mesh>
        <mesh position={[0, 8.7, 0.65]}>
          <boxGeometry args={[13.6, 1.4, 0.45]} />
          <primitive object={materials.carvedFrieze} attach="material" />
        </mesh>
        <mesh position={[0, 10.2, 0.55]} castShadow={shadowsEnabled}>
          <boxGeometry args={[21.0, 0.75, 1.75]} />
          <primitive object={materials.sandstoneColumn} attach="material" />
        </mesh>
        {[-6.2, 6.2].map((x) => (
          <mesh key={`back-pilaster-${x}`} position={[x, 4.8, 0.65]} castShadow={shadowsEnabled}>
            <boxGeometry args={[1.35, 9.6, 0.95]} />
            <primitive object={materials.sandstoneColumn} attach="material" />
          </mesh>
        ))}
      </group>

      {/* Entrance Gateway Pylon Framing Behind Spawn (z = +18) */}
      {[-5.2, 5.2].map((x) => (
        <group key={`entry-pylon-${x}`} position={[x, 0, 18.8]}>
          <mesh position={[0, 4.8, 0]} castShadow={shadowsEnabled} receiveShadow={shadowsEnabled}>
            <boxGeometry args={[5.4, 9.6, 2.2]} />
            <primitive object={materials.sandstoneWall} attach="material" />
          </mesh>
          <mesh position={[0, 9.75, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[5.8, 0.6, 2.5]} />
            <primitive object={materials.carvedFrieze} attach="material" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 8.4, 18.8]} castShadow={shadowsEnabled}>
        <boxGeometry args={[7.2, 1.5, 2.0]} />
        <primitive object={materials.carvedFrieze} attach="material" />
      </mesh>

      {/* Transverse Stone Beams & Side Aisle Coffered Roof Slabs (Open Central Sky Court) */}
      {[-20, -12, -4, 4, 12].map((z) => (
        <mesh key={`beam-${z}`} position={[0, 9.05, z]} castShadow={shadowsEnabled}>
          <boxGeometry args={[19.2, 0.92, 0.96]} />
          <primitive object={materials.carvedSandstone} attach="material" />
        </mesh>
      ))}
      {[-7.2, 7.2].map((x) => (
        <mesh key={`side-roof-${x}`} position={[x, 9.35, -2]} castShadow={shadowsEnabled}>
          <boxGeometry args={[4.4, 0.45, 45.5]} />
          <primitive object={materials.carvedSandstone} attach="material" />
        </mesh>
      ))}

      {/* Longitudinal Stone Architraves over Columns */}
      {[-5.4, 5.4].map((x) => (
        <mesh key={`architrave-${x}`} position={[x, 8.65, -2]} castShadow={shadowsEnabled}>
          <boxGeometry args={[1.55, 0.88, 44]} />
          <primitive object={materials.carvedSandstone} attach="material" />
        </mesh>
      ))}

      {/* Monumental Lathe-Profiled Egyptian Papyrus Columns (8 columns) */}
      {COLUMN_Z_POSITIONS.map((z) =>
        [-5.4, 5.4].map((x) => (
          <group key={`col-${x}-${z}`} position={[x, 0, z]}>
            {/* Stepped Obsidian & Bronze Base Plinth */}
            <mesh position={[0, 0.25, 0]} receiveShadow={shadowsEnabled} castShadow={shadowsEnabled}>
              <boxGeometry args={[2.25, 0.5, 2.25]} />
              <primitive object={materials.darkObsidian} attach="material" />
            </mesh>
            <mesh position={[0, 0.58, 0]} receiveShadow={shadowsEnabled}>
              <boxGeometry args={[1.95, 0.18, 1.95]} />
              <primitive object={materials.agedBronze} attach="material" />
            </mesh>
            {/* Sculpted Lathe Column Shaft + Open Papyrus Bell Capital */}
            <mesh
              geometry={columnShaftGeo}
              material={materials.sandstoneColumn}
              position={[0, 0.67, 0]}
              castShadow={shadowsEnabled}
              receiveShadow={shadowsEnabled}
            />
            {/* Engraved Metallic Gold Collar Bands */}
            <mesh position={[0, 1.85, 0]}>
              <cylinderGeometry args={[0.88, 0.89, 0.14, 24]} />
              <primitive object={materials.polishedGold} attach="material" />
            </mesh>
            <mesh position={[0, 7.35, 0]}>
              <cylinderGeometry args={[0.71, 0.69, 0.18, 24]} />
              <primitive object={materials.polishedGold} attach="material" />
            </mesh>
            {/* Square Abacus Supporting Architrave */}
            <mesh position={[0, 8.32, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[1.75, 0.34, 1.75]} />
              <primitive object={materials.carvedFrieze} attach="material" />
            </mesh>
          </group>
        ))
      )}

      {/* Sculpted Royal Guardian Sphinxes at Entrance */}
      <GuardianSphinx position={[-3.5, 0, 10.5]} facingRight materials={materials} />
      <GuardianSphinx position={[3.5, 0, 10.5]} facingRight={false} materials={materials} />

      {/* Wall Bronze Sconces & Torchlight Anchored Into Sandstone Walls */}
      {SCONCE_Z_POSITIONS.map((z, idx) =>
        [-9.02, 9.02].map((x) => {
          const dir = x < 0 ? 1 : -1;
          return (
            <group key={`sconce-${x}-${z}`} position={[x, 3.6, z]}>
              {/* Bronze Wall Escutcheon Plate */}
              <mesh position={[dir * 0.04, 0, 0]} castShadow>
                <boxGeometry args={[0.1, 0.65, 0.34]} />
                <primitive object={materials.agedBronze} attach="material" />
              </mesh>
              {/* Angled Support Bracket Arm */}
              <mesh position={[dir * 0.24, -0.05, 0]} rotation={[0, 0, dir * -0.55]} castShadow>
                <boxGeometry args={[0.1, 0.48, 0.1]} />
                <primitive object={materials.agedBronze} attach="material" />
              </mesh>
              <mesh
                geometry={brazierBowlGeo}
                material={materials.agedBronze}
                position={[dir * 0.38, 0.14, 0]}
                scale={[0.58, 0.58, 0.58]}
              />
              <BrazierFlame
                position={[dir * 0.38, 0.38, 0]}
                castLight={quality !== 'low' && idx % 2 === 0}
              />
            </group>
          );
        })
      )}

      {/* Portal Flanking Tripod Bronze Braziers */}
      {[-4.1, 4.1].map((x) => (
        <group key={`portal-brazier-${x}`} position={[x, 0, -16.8]}>
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.56, 0.64, 16]} />
            <primitive object={materials.darkObsidian} attach="material" />
          </mesh>
          {[0, 2.09, 4.18].map((ang, i) => (
            <mesh
              key={`leg-${i}`}
              position={[Math.cos(ang) * 0.28, 0.96, Math.sin(ang) * 0.28]}
              rotation={[Math.sin(ang) * 0.14, 0, -Math.cos(ang) * 0.14]}
              castShadow
            >
              <cylinderGeometry args={[0.045, 0.06, 0.85, 8]} />
              <primitive object={materials.agedBronze} attach="material" />
            </mesh>
          ))}
          <mesh geometry={brazierBowlGeo} material={materials.agedBronze} position={[0, 1.32, 0]} castShadow />
          <mesh position={[0, 1.74, 0]}>
            <torusGeometry args={[0.5, 0.04, 10, 24]} />
            <primitive object={materials.polishedGold} attach="material" />
          </mesh>
          <BrazierFlame position={[0, 1.72, 0]} castLight />
        </group>
      ))}

      {/* Exterior Courtyard: Paired Rose-Granite Obelisks & Oasis Date Palms */}
      <GraniteObelisk position={[-13.5, 0, -28]} height={11.5} materials={materials} />
      <GraniteObelisk position={[13.5, 0, -28]} height={11.5} materials={materials} />

      <DatePalmTree
        position={[-16, -0.05, -14]}
        height={6.8}
        lean={[0.9, 0.4]}
        seed={2}
        barkMaterial={materials.palmBark}
        frondMaterial={materials.palmFrond}
        castShadow={shadowsEnabled}
      />
      <DatePalmTree
        position={[16.5, -0.05, -16]}
        height={7.4}
        lean={[-0.8, 0.3]}
        seed={5}
        barkMaterial={materials.palmBark}
        frondMaterial={materials.palmFrond}
        castShadow={shadowsEnabled}
      />
      <DatePalmTree
        position={[-18, -0.05, 4]}
        height={6.2}
        lean={[0.6, -0.4]}
        seed={8}
        barkMaterial={materials.palmBark}
        frondMaterial={materials.palmFrond}
        castShadow={shadowsEnabled}
      />
      <DatePalmTree
        position={[17.5, -0.05, 6]}
        height={7.1}
        lean={[-0.7, -0.2]}
        seed={11}
        barkMaterial={materials.palmBark}
        frondMaterial={materials.palmFrond}
        castShadow={shadowsEnabled}
      />

      {/* Natural Sandstone Boulders Flanking the Outer Oasis */}
      {[
        { pos: [-14.5, 0.25, -4] as [number, number, number], s: [1.5, 1.0, 1.2] as [number, number, number], seed: 3 },
        { pos: [14.8, 0.3, -9] as [number, number, number], s: [1.8, 1.1, 1.4] as [number, number, number], seed: 9 },
        { pos: [-15.2, 0.2, 11] as [number, number, number], s: [1.2, 0.85, 1.1] as [number, number, number], seed: 14 },
      ].map((r, i) => (
        <DisplacedRock
          key={`rock-${i}`}
          position={r.pos}
          scale={r.s}
          seed={r.seed}
          material={materials.sandstoneWall}
          castShadow={shadowsEnabled}
        />
      ))}

      {/* Distant Giza-Scale Stepped Limestone Pyramids Resting on Desert Horizon */}
      <group position={[0, -0.15, -62]}>
        <SteppedPyramid
          position={[-30, 0, -6]}
          baseHalf={16}
          height={22}
          stoneMat={materials.sandstoneWall}
          capMat={materials.sandstoneColumn}
        />
        <SteppedPyramid
          position={[4, 0, -16]}
          baseHalf={21}
          height={29}
          stoneMat={materials.sandstoneWall}
          capMat={materials.sandstoneColumn}
        />
        <SteppedPyramid
          position={[34, 0, -2]}
          baseHalf={14}
          height={19}
          stoneMat={materials.sandstoneWall}
          capMat={materials.sandstoneColumn}
        />
      </group>

      {/* Atmospheric Golden Desert Dust Motes */}
      <AtmosphericMotes quality={quality} color="#e7c67e" bounds={[18, 8.5, 38]} sizeScale={24} />
    </group>
  );
};
