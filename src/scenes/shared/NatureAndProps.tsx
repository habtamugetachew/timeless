import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphicsQuality } from '../../store/useAppStore';

function pseudoNoise3(x: number, y: number, z: number, seed: number): number {
  const n =
    Math.sin(x * 2.3 + seed) * 0.45 +
    Math.cos(y * 3.1 - seed * 0.7) * 0.35 +
    Math.sin(z * 2.7 + x * 1.4 + seed * 1.3) * 0.3 +
    Math.cos((x + y + z) * 5.2 + seed) * 0.14;
  return n;
}

export function buildDisplacedRockGeometry(seed: number, detail = 2, flattenY = 0.72): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const disp = 1 + pseudoNoise3(vx, vy, vz, seed) * 0.24;
    pos.setXYZ(i, vx * disp, vy * disp * flattenY, vz * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

export const DisplacedRock: React.FC<{
  position: [number, number, number];
  scale?: [number, number, number];
  rotation?: [number, number, number];
  seed?: number;
  material: THREE.Material;
  castShadow?: boolean;
  receiveShadow?: boolean;
}> = ({
  position,
  scale = [1, 1, 1],
  rotation = [0, 0, 0],
  seed = 1,
  material,
  castShadow = true,
  receiveShadow = true,
}) => {
  const geo = useMemo(() => buildDisplacedRockGeometry(seed, 2, 0.75), [seed]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh
      geometry={geo}
      material={material}
      position={position}
      scale={scale}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
};

// Curved arching palm frond geometry
function createPalmFrondGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.24, 0.75, 0.16, 1.85);
  shape.lineTo(0, 2.35);
  shape.lineTo(-0.16, 1.85);
  shape.quadraticCurveTo(-0.24, 0.75, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // along frond length [0..2.35]
    const t = y / 2.35;
    // Arch downward and droop gracefully at tips, plus V-crease across rib
    const archZ = -t * t * 1.15 + Math.sin(t * Math.PI) * 0.22 - Math.abs(x) * 0.28;
    const flutter = Math.sin(t * 22) * Math.abs(x) * 0.08;
    pos.setXYZ(i, x, y * 0.92, archZ + flutter);
  }
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export const DatePalmTree: React.FC<{
  position: [number, number, number];
  height?: number;
  lean?: [number, number];
  seed?: number;
  barkMaterial: THREE.Material;
  frondMaterial: THREE.Material;
  castShadow?: boolean;
}> = ({
  position,
  height = 6.2,
  lean = [0.6, 0.3],
  seed = 1,
  barkMaterial,
  frondMaterial,
  castShadow = true,
}) => {
  const crownRef = useRef<THREE.Group>(null);
  const { trunkGeo, frondGeo, topPoint, fronds } = useMemo(() => {
    const p0 = new THREE.Vector3(0, 0, 0);
    const p1 = new THREE.Vector3(lean[0] * 0.35, height * 0.35, lean[1] * 0.25);
    const p2 = new THREE.Vector3(lean[0] * 0.85, height * 0.72, lean[1] * 0.75);
    const p3 = new THREE.Vector3(lean[0], height, lean[1]);
    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const trunk = new THREE.TubeGeometry(curve, 16, 0.22, 8, false);
    // Taper trunk upward
    const pos = trunk.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = Math.max(0, Math.min(1, y / height));
      const center = curve.getPoint(t);
      const scale = 1.18 - t * 0.56 + Math.sin(t * 48) * 0.04;
      pos.setXYZ(
        i,
        center.x + (pos.getX(i) - center.x) * scale,
        center.y + (pos.getY(i) - center.y) * scale,
        center.z + (pos.getZ(i) - center.z) * scale
      );
    }
    trunk.computeVertexNormals();

    const frond = createPalmFrondGeometry();
    const frondConfigs = Array.from({ length: 12 }, (_, idx) => {
      const angle = (idx / 12) * Math.PI * 2 + (seed * 0.7);
      const tier = idx % 2 === 0 ? -0.18 : 0.24;
      const sc = 0.85 + ((idx * 17 + seed) % 5) * 0.08;
      return { angle, pitch: tier, scale: sc };
    });

    return { trunkGeo: trunk, frondGeo: frond, topPoint: p3, fronds: frondConfigs };
  }, [height, lean, seed]);

  useEffect(() => {
    return () => {
      trunkGeo.dispose();
      frondGeo.dispose();
    };
  }, [trunkGeo, frondGeo]);

  useFrame(({ clock }) => {
    if (crownRef.current) {
      const t = clock.getElapsedTime();
      crownRef.current.rotation.z = Math.sin(t * 0.9 + seed) * 0.035;
      crownRef.current.rotation.x = Math.cos(t * 0.7 + seed) * 0.025;
    }
  });

  return (
    <group position={position}>
      <mesh geometry={trunkGeo} material={barkMaterial} castShadow={castShadow} receiveShadow />
      <group ref={crownRef} position={[topPoint.x, topPoint.y, topPoint.z]}>
        {fronds.map((f, i) => (
          <mesh
            key={i}
            geometry={frondGeo}
            material={frondMaterial}
            rotation={[f.pitch, f.angle, 0]}
            scale={[f.scale, f.scale, f.scale]}
            castShadow={castShadow}
          />
        ))}
      </group>
    </group>
  );
};

export const BroadleafTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  seed?: number;
  barkMaterial: THREE.Material;
  foliageMaterial: THREE.Material;
  castShadow?: boolean;
}> = ({
  position,
  scale = 1,
  seed = 1,
  barkMaterial,
  foliageMaterial,
  castShadow = true,
}) => {
  const canopyRef = useRef<THREE.Group>(null);
  const { trunkGeo, branches, leafClusters, clusterGeo } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.sin(seed) * 0.18, 1.4, Math.cos(seed) * 0.14),
      new THREE.Vector3(Math.sin(seed * 2) * 0.1, 3.0, Math.cos(seed * 2) * 0.12),
    ]);
    const tGeo = new THREE.TubeGeometry(curve, 12, 0.24, 8, false);
    const tPos = tGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const y = tPos.getY(i);
      const t = Math.max(0, Math.min(1, y / 3.0));
      const c = curve.getPoint(t);
      const rScale = 1.25 - t * 0.65;
      tPos.setXYZ(
        i,
        c.x + (tPos.getX(i) - c.x) * rScale,
        c.y + (tPos.getY(i) - c.y) * rScale,
        c.z + (tPos.getZ(i) - c.z) * rScale
      );
    }
    tGeo.computeVertexNormals();

    const branchList = Array.from({ length: 4 }, (_, idx) => {
      const ang = (idx / 4) * Math.PI * 2 + seed * 0.9;
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.35 + (idx % 2) * 0.25, 0),
        new THREE.Vector3(Math.cos(ang) * 0.75, 3.05, Math.sin(ang) * 0.75),
        new THREE.Vector3(Math.cos(ang) * 1.35, 3.6 + (idx % 2) * 0.35, Math.sin(ang) * 1.35),
      ]);
      const geo = new THREE.TubeGeometry(bCurve, 8, 0.095, 6, false);
      return { geo, tip: bCurve.getPoint(1) };
    });

    const cGeo = buildDisplacedRockGeometry(seed * 7 + 3, 3, 0.78);
    const clusters: Array<{ pos: [number, number, number]; s: [number, number, number] }> = [
      { pos: [0, 4.35, 0], s: [1.15, 0.85, 1.15] },
      { pos: [0.6, 3.9, 0.4], s: [0.95, 0.72, 0.95] },
      { pos: [-0.55, 3.85, -0.35], s: [0.92, 0.75, 0.92] },
      ...branchList.flatMap((b, i) => [
        {
          pos: [b.tip.x, b.tip.y + 0.35, b.tip.z] as [number, number, number],
          s: [0.88 + (i % 2) * 0.16, 0.68, 0.88] as [number, number, number],
        },
        {
          pos: [b.tip.x * 1.18, b.tip.y + 0.1, b.tip.z * 1.18] as [number, number, number],
          s: [0.68, 0.56, 0.68] as [number, number, number],
        },
      ]),
    ];

    return { trunkGeo: tGeo, branches: branchList, leafClusters: clusters, clusterGeo: cGeo };
  }, [seed]);

  useEffect(() => {
    return () => {
      trunkGeo.dispose();
      branches.forEach((b) => b.geo.dispose());
      clusterGeo.dispose();
    };
  }, [trunkGeo, branches, clusterGeo]);

  useFrame(({ clock }) => {
    if (canopyRef.current) {
      const t = clock.getElapsedTime();
      canopyRef.current.rotation.z = Math.sin(t * 0.8 + seed) * 0.025;
    }
  });

  return (
    <group position={position} scale={scale}>
      <mesh geometry={trunkGeo} material={barkMaterial} castShadow={castShadow} receiveShadow />
      {branches.map((b, i) => (
        <mesh key={i} geometry={b.geo} material={barkMaterial} castShadow={castShadow} />
      ))}
      <group ref={canopyRef}>
        {leafClusters.map((c, i) => (
          <mesh
            key={i}
            geometry={clusterGeo}
            material={foliageMaterial}
            position={c.pos}
            scale={c.s}
            rotation={[0, i * 1.1, 0]}
            castShadow={castShadow}
            receiveShadow
          />
        ))}
      </group>
    </group>
  );
};

export const RollingTerrain: React.FC<{
  innerFlatRadius: number;
  outerRadius?: number;
  heightScale?: number;
  seed?: number;
  material: THREE.Material;
  yOffset?: number;
}> = ({
  innerFlatRadius,
  outerRadius = 140,
  heightScale = 6.5,
  seed = 1,
  material,
  yOffset = -0.08,
}) => {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(outerRadius * 2, outerRadius * 2, 72, 72);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const blend = Math.max(0, Math.min(1, (dist - innerFlatRadius) / 26));
      const smooth = blend * blend * (3 - 2 * blend);
      const hills =
        (Math.sin(x * 0.055 + seed) * Math.cos(z * 0.048 - seed) * 0.6 +
          Math.sin((x + z) * 0.09 + seed * 2) * 0.4 +
          0.55) *
        heightScale;
      const ridge = Math.max(0, (dist - outerRadius * 0.55) * 0.14);
      pos.setY(i, (hills + ridge) * smooth);
    }
    geo.computeVertexNormals();
    return geo;
  }, [innerFlatRadius, outerRadius, heightScale, seed]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <mesh geometry={geometry} material={material} position={[0, yOffset, 0]} receiveShadow />;
};

export const AnimatedSmokePlume: React.FC<{
  origin: [number, number, number];
  color?: string;
  count?: number;
  riseHeight?: number;
  spread?: number;
  speed?: number;
  opacity?: number;
}> = ({
  origin,
  color = '#6e6a66',
  count = 44,
  riseHeight = 9,
  spread = 1.6,
  speed = 0.24,
  opacity = 0.16,
}) => {
  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 0.32;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.32;
      phases[i] = i / count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(color) },
        uRise: { value: riseHeight },
        uSpread: { value: spread },
        uSpeed: { value: speed },
        uOpacity: { value: opacity },
      },
      vertexShader: `
        attribute float aPhase;
        uniform float uTime;
        uniform float uRise;
        uniform float uSpread;
        uniform float uSpeed;
        varying float vLife;
        void main() {
          float life = fract(aPhase + uTime * uSpeed);
          vLife = life;
          vec3 p = position;
          p.y += pow(life, 0.85) * uRise;
          p.x += sin(life * 4.5 + aPhase * 15.0) * life * uSpread * 0.65 + life * uSpread * 0.55;
          p.z += cos(life * 3.8 + aPhase * 11.0) * life * uSpread * 0.45;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp((160.0 + life * 320.0) / max(1.0, -mv.z), 6.0, 74.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vLife;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float puff = pow(smoothstep(0.5, 0.02, d), 1.6);
          float fade = sin(vLife * 3.14159);
          gl_FragColor = vec4(uColor, puff * fade * uOpacity);
        }
      `,
    });
    return { geometry: geo, material: mat };
  }, [color, count, riseHeight, spread, speed, opacity]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.getElapsedTime();
  });

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return <points position={origin} geometry={geometry} material={material} frustumCulled={false} />;
};

export const AtmosphericMotes: React.FC<{
  quality: GraphicsQuality;
  color: string;
  bounds?: [number, number, number];
  sizeScale?: number;
}> = ({ quality, color, bounds = [26, 9, 34], sizeScale = 24 }) => {
  const count = quality === 'low' ? 90 : quality === 'medium' ? 180 : quality === 'high' ? 300 : 420;
  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * bounds[0];
      positions[i * 3 + 1] = 0.4 + Math.random() * bounds[1];
      positions[i * 3 + 2] = (Math.random() - 0.5) * bounds[2] - 2;
      speeds[i] = 0.4 + Math.random() * 0.9;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(color) },
        uHeight: { value: bounds[1] },
        uSizeScale: { value: sizeScale },
      },
      vertexShader: `
        attribute float aSpeed;
        uniform float uTime;
        uniform float uHeight;
        uniform float uSizeScale;
        varying float vAlpha;
        void main() {
          vec3 pos = position;
          pos.y = 0.35 + mod(pos.y + uTime * 0.16 * aSpeed, uHeight);
          pos.x += sin(uTime * 0.35 * aSpeed + position.z) * 0.22;
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = clamp(uSizeScale / max(0.8, -mv.z), 1.5, 5.0);
          vAlpha = 0.25 + 0.35 * sin(uTime * aSpeed + position.x);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float falloff = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(uColor, falloff * vAlpha * 0.55);
        }
      `,
    });
    return { geometry: geo, material: mat };
  }, [count, color, bounds, sizeScale]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.getElapsedTime();
  });

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return <points geometry={geometry} material={material} />;
};
