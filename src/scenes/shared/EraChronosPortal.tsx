import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { InteractiveArtifact } from '../../engine/InteractiveArtifact';
import { useInteractionStore, type InteractiveTarget } from '../../engine/interaction';
import type { TemporalWorld, WorldEnvironment } from '../../data/worlds';

interface EraChronosPortalProps {
  world: TemporalWorld;
  target: InteractiveTarget;
  frameMaterial: THREE.Material;
  trimMaterial: THREE.Material;
  daisMaterial: THREE.Material;
}

const GEAR_ANGLES = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);
const RUNE_ANGLES = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);

const PORTAL_CORE_COLORS: Record<WorldEnvironment, { deep: string; mid: string; rim: string }> = {
  ancient: { deep: '#0e0a05', mid: '#c48f3e', rim: '#ffe29c' },
  medieval: { deep: '#0c1014', mid: '#8e7d5e', rim: '#f4d9a3' },
  modern: { deep: '#120b07', mid: '#c96f32', rim: '#ffd18b' },
  future: { deep: '#04141d', mid: '#26aeb3', rim: '#9ef9f4' },
  unknown: { deep: '#0b0518', mid: '#7c45d4', rim: '#dfb8ff' },
};

export const EraChronosPortal: React.FC<EraChronosPortalProps> = ({
  world,
  target,
  frameMaterial,
  trimMaterial,
  daisMaterial,
}) => {
  const isFocused = useInteractionStore(
    (s) => s.activeTargetId === target.id || s.guidedTargetId === target.id
  );

  const outerRingRef = useRef<THREE.Group>(null);
  const midRingRef = useRef<THREE.Group>(null);
  const innerGimbalRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const palette = PORTAL_CORE_COLORS[world.environment];

  const coreShader = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uFocus: { value: 0 },
        uDeep: { value: new THREE.Color(palette.deep) },
        uMid: { value: new THREE.Color(palette.mid) },
        uRim: { value: new THREE.Color(palette.rim) },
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
        uniform float uFocus;
        uniform vec3 uDeep;
        uniform vec3 uMid;
        uniform vec3 uRim;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          vec2 c = (vUv - 0.5) * 2.0;
          float r = length(c);
          float angle = atan(c.y, c.x);

          float swirl = angle + (1.45 - r) * 2.8 - uTime * (0.45 + uFocus * 0.55);
          float n1 = noise(vec2(cos(swirl) * 3.2 + r * 4.5, sin(swirl) * 3.2 - uTime * 0.35));
          float n2 = noise(vec2(r * 7.0 - uTime * 0.6, sin(angle * 3.0 + uTime * 0.4) * 2.0));
          float wisps = smoothstep(0.28, 0.86, n1 * 0.65 + n2 * 0.35) * (1.0 - smoothstep(0.66, 1.0, r));

          vec2 starsUv = (c + vec2(sin(uTime * 0.08), cos(uTime * 0.08)) * 0.08) * 32.0;
          float sv = hash(floor(starsUv));
          float star = step(0.982, sv) * smoothstep(0.35, 0.05, length(fract(starsUv) - 0.5));

          float rim = smoothstep(0.75, 0.94, r) * (1.0 - smoothstep(0.94, 1.01, r));
          float centerGlow = exp(-r * 3.0) * (0.42 + 0.25 * sin(uTime * 2.2) + uFocus * 0.45);

          vec3 col = uDeep;
          col += uMid * wisps * (0.75 + uFocus * 0.45);
          col += uRim * star * (1.0 - r * 0.4);
          col += uMid * centerGlow;
          col += uRim * rim * (1.05 + uFocus * 0.65);

          float alpha = 1.0 - smoothstep(0.97, 1.0, r);
          gl_FragColor = vec4(col, alpha * 0.95);
        }
      `,
    });
  }, [palette.deep, palette.mid, palette.rim]);

  const particles = useMemo(() => {
    const count = 84;
    const positions = new Float32Array(count * 3);
    const angles = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rad = 1.48 + (Math.random() - 0.5) * 0.34;
      positions[i * 3] = Math.cos(a) * rad;
      positions[i * 3 + 1] = Math.sin(a) * rad;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.36;
      angles[i] = a;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(palette.rim) },
      },
      vertexShader: `
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(24.0 / max(1.0, -mv.z), 1.8, 5.5);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          gl_FragColor = vec4(uColor, smoothstep(0.5, 0.05, d) * 0.78);
        }
      `,
    });
    return { geo, mat };
  }, [palette.rim]);

  useEffect(() => {
    return () => {
      coreShader.dispose();
      particles.geo.dispose();
      particles.mat.dispose();
    };
  }, [coreShader, particles]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const mul = isFocused ? 1.85 : 1.0;

    if (outerRingRef.current) outerRingRef.current.rotation.z += delta * 0.16 * mul;
    if (midRingRef.current) midRingRef.current.rotation.z -= delta * 0.28 * mul;
    if (innerGimbalRef.current) {
      innerGimbalRef.current.rotation.z += delta * 0.42 * mul;
      innerGimbalRef.current.rotation.y = Math.sin(t * 0.55) * 0.12;
    }

    coreShader.uniforms.uTime.value = t;
    coreShader.uniforms.uFocus.value = THREE.MathUtils.damp(
      coreShader.uniforms.uFocus.value,
      isFocused ? 1 : 0,
      5,
      delta
    );

    if (lightRef.current) {
      const base = isFocused ? 18 : 11;
      lightRef.current.intensity = base + Math.sin(t * 2.5) * 1.4;
    }
  });

  const px = target.position[0];
  const pz = target.position[2];

  return (
    <InteractiveArtifact
      target={target}
      ringPosition={[px, 0.4, pz + 1.1]}
      ringRadius={1.35}
    >
      <group position={[px, 0, pz]}>
        {/* Stepped Architectural Dais */}
        <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[3.4, 3.7, 0.2, 24]} />
          <primitive object={daisMaterial} attach="material" />
        </mesh>
        <mesh position={[0, 0.28, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[2.75, 2.95, 0.16, 24]} />
          <primitive object={frameMaterial} attach="material" />
        </mesh>
        <mesh position={[0, 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.45, 2.68, 48]} />
          <primitive object={trimMaterial} attach="material" />
        </mesh>

        {/* Era-Specific Architectural Monumental Housing */}
        {[-2.35, 2.35].map((x) => (
          <group key={`pier-${x}`} position={[x, 0.36, 0]}>
            {/* Stepped Pier Base */}
            <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.92, 0.48, 1.15]} />
              <primitive object={frameMaterial} attach="material" />
            </mesh>
            {/* Main Monument Pillar */}
            <mesh position={[0, 2.05, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.68, 3.15, 0.84]} />
              <primitive object={frameMaterial} attach="material" />
            </mesh>
            {/* Diagonal Buttress */}
            <mesh
              position={[x < 0 ? -0.45 : 0.45, 1.35, 0]}
              rotation={[0, 0, x < 0 ? -0.32 : 0.32]}
              castShadow
            >
              <boxGeometry args={[0.42, 2.45, 0.65]} />
              <primitive object={trimMaterial} attach="material" />
            </mesh>
            {/* Pier Capital / Finial */}
            <mesh position={[0, 3.72, 0]} castShadow>
              <boxGeometry args={[0.88, 0.32, 1.02]} />
              <primitive object={trimMaterial} attach="material" />
            </mesh>
            {world.environment === 'modern' && (
              <mesh position={[0, 4.18, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.22, 0.65, 12]} />
                <primitive object={trimMaterial} attach="material" />
              </mesh>
            )}
            {world.environment === 'unknown' && (
              <mesh position={[0, 4.35, 0]} rotation={[0.2, 0.6, 0.2]}>
                <octahedronGeometry args={[0.24, 0]} />
                <meshStandardMaterial
                  color={palette.rim}
                  emissive={palette.mid}
                  emissiveIntensity={1.2}
                />
              </mesh>
            )}
          </group>
        ))}

        {/* Overhead Architrave / Truss Spanning the Piers */}
        <mesh position={[0, 4.32, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 0.46, 0.96]} />
          <primitive object={frameMaterial} attach="material" />
        </mesh>
        <mesh position={[0, 4.62, 0]} castShadow>
          <boxGeometry args={[6.1, 0.16, 1.1]} />
          <primitive object={trimMaterial} attach="material" />
        </mesh>

        {/* Main 3D Chronos Mechanism Assembly */}
        <group position={[0, 2.48, 0]}>
          {/* Heavy Stationary Outer Housing Ring */}
          <mesh castShadow>
            <torusGeometry args={[1.86, 0.16, 20, 64]} />
            <primitive object={frameMaterial} attach="material" />
          </mesh>
          <mesh>
            <torusGeometry args={[2.01, 0.04, 12, 64]} />
            <primitive object={trimMaterial} attach="material" />
          </mesh>

          {/* Outer Rotating Toothed Ring */}
          <group ref={outerRingRef}>
            <mesh>
              <torusGeometry args={[1.66, 0.085, 16, 64]} />
              <primitive object={trimMaterial} attach="material" />
            </mesh>
            {GEAR_ANGLES.map((ang, idx) => (
              <mesh
                key={`g-${idx}`}
                position={[Math.cos(ang) * 1.72, Math.sin(ang) * 1.72, 0.06]}
                rotation={[0, 0, ang]}
              >
                <boxGeometry args={[0.14, 0.075, 0.1]} />
                <primitive object={frameMaterial} attach="material" />
              </mesh>
            ))}
          </group>

          {/* Middle Counter-Rotating Calibrated Ring */}
          <group ref={midRingRef}>
            <mesh>
              <torusGeometry args={[1.45, 0.065, 14, 64]} />
              <primitive object={frameMaterial} attach="material" />
            </mesh>
            {RUNE_ANGLES.map((ang, idx) => (
              <mesh
                key={`r-${idx}`}
                position={[Math.cos(ang) * 1.45, Math.sin(ang) * 1.45, 0.06]}
                rotation={[0, 0, ang]}
              >
                <boxGeometry args={[0.07, 0.028, 0.05]} />
                <meshStandardMaterial
                  color={palette.rim}
                  emissive={palette.mid}
                  emissiveIntensity={isFocused ? 1.4 : 0.75}
                />
              </mesh>
            ))}
          </group>

          {/* Inner Gimbal Ring */}
          <group ref={innerGimbalRef}>
            <mesh>
              <torusGeometry args={[1.28, 0.04, 12, 56]} />
              <primitive object={trimMaterial} attach="material" />
            </mesh>
            {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, idx) => (
              <mesh
                key={`n-${idx}`}
                position={[Math.cos(ang) * 1.28, Math.sin(ang) * 1.28, 0]}
              >
                <octahedronGeometry args={[0.08, 0]} />
                <meshStandardMaterial
                  color={palette.rim}
                  emissive={palette.rim}
                  emissiveIntensity={1.1}
                />
              </mesh>
            ))}
          </group>

          {/* Deep Volumetric Event Horizon Core */}
          <mesh position={[0, 0, -0.02]}>
            <circleGeometry args={[1.26, 64]} />
            <primitive object={coreShader} attach="material" />
          </mesh>

          <points geometry={particles.geo} material={particles.mat} />

          <pointLight
            ref={lightRef}
            position={[0, 0, 1.2]}
            color={palette.rim}
            intensity={12}
            distance={14}
            decay={1.8}
          />
        </group>

        <Text
          position={[0, 5.15, 0.1]}
          fontSize={0.23}
          color="#f2e7d0"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.014}
          outlineColor="#100e0a"
        >
          FIVE DESTINATIONS
        </Text>
        <Text
          position={[0, 4.84, 0.1]}
          fontSize={0.11}
          color={palette.rim}
          anchorX="center"
          anchorY="middle"
        >
          CHRONOS TRANSIT GATE
        </Text>
      </group>
    </InteractiveArtifact>
  );
};
