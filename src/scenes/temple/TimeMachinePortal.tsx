import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import type { TempleMaterialSet } from './materials';

interface TimeMachinePortalProps {
  materials: TempleMaterialSet;
  isHovered: boolean;
  isActivated: boolean;
  interactiveCursor?: boolean;
  onHoverChange: (hovered: boolean) => void;
  onActivate: () => void;
}

const MARKER_ANGLES = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);
const RUNE_ANGLES = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);

export const TimeMachinePortal: React.FC<TimeMachinePortalProps> = ({
  materials,
  isHovered,
  isActivated,
  interactiveCursor = true,
  onHoverChange,
  onActivate,
}) => {
  const outerRingRef = useRef<THREE.Group>(null);
  const middleRingRef = useRef<THREE.Group>(null);
  const innerGimbalRef = useRef<THREE.Group>(null);
  const assemblyRef = useRef<THREE.Group>(null);
  const portalLightRef = useRef<THREE.PointLight>(null);

  const coreShader = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uHover: { value: 0 },
        uActive: { value: 0 },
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
        uniform float uHover;
        uniform float uActive;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          vec2 centered = (vUv - 0.5) * 2.0;
          float r = length(centered);
          float angle = atan(centered.y, centered.x);

          float swirlSpeed = 0.35 + uHover * 0.28 + uActive * 0.75;
          float swirl = angle + (1.4 - r) * 2.5 - uTime * swirlSpeed;
          float nebula = noise(vec2(cos(swirl) * 3.2 + r * 4.2, sin(swirl) * 3.2 - uTime * 0.25));
          float wisps = smoothstep(0.3, 0.88, nebula) * (1.0 - smoothstep(0.66, 1.0, r));

          vec2 starPos = (centered + vec2(sin(uTime * 0.05), cos(uTime * 0.05)) * 0.1) * 38.0;
          vec2 starGrid = floor(starPos);
          vec2 starCell = fract(starPos) - 0.5;
          float starVal = hash(starGrid);
          float starShape = smoothstep(0.35, 0.04, length(starCell));
          float star = step(0.98, starVal) * starShape * (0.45 + 0.55 * sin(uTime * 2.5 + starVal * 40.0));

          float rim = smoothstep(0.75, 0.94, r) * (1.0 - smoothstep(0.94, 1.02, r));
          float innerPulse = exp(-r * 2.8) * (0.38 + 0.32 * sin(uTime * 1.8) + uHover * 0.3 + uActive * 0.65);

          vec3 obsidian = vec3(0.035, 0.03, 0.025);
          vec3 bronze = vec3(0.55, 0.33, 0.18);
          vec3 gold = vec3(0.88, 0.72, 0.42);
          vec3 radiant = vec3(1.0, 0.94, 0.80);

          vec3 col = obsidian;
          col += bronze * wisps * 0.6;
          col += gold * wisps * (0.4 + uHover * 0.35 + uActive * 0.5);
          col += radiant * star * (1.0 - r * 0.45);
          col += gold * innerPulse;
          col += radiant * rim * (0.98 + uHover * 0.45 + uActive * 0.8);

          float alpha = 1.0 - smoothstep(0.97, 1.0, r);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }, []);

  const ringParticles = useMemo(() => {
    const count = 96;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rad = 2.15 + (Math.random() - 0.5) * 0.35;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = Math.sin(a) * rad;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.32;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#ffe09b') },
      },
      vertexShader: `
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(26.0 / max(1.0, -mv.z), 1.8, 6.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          gl_FragColor = vec4(uColor, smoothstep(0.5, 0.05, d) * 0.75);
        }
      `,
    });
    return { geo, mat };
  }, []);

  React.useEffect(() => {
    return () => {
      coreShader.dispose();
      ringParticles.geo.dispose();
      ringParticles.mat.dispose();
    };
  }, [coreShader, ringParticles]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const speedMul = (isHovered ? 1.7 : 1) * (isActivated ? 3.2 : 1);

    if (outerRingRef.current) outerRingRef.current.rotation.z += delta * 0.12 * speedMul;
    if (middleRingRef.current) middleRingRef.current.rotation.z -= delta * 0.22 * speedMul;
    if (innerGimbalRef.current) {
      innerGimbalRef.current.rotation.z += delta * 0.32 * speedMul;
      innerGimbalRef.current.rotation.x = Math.sin(t * 0.45) * 0.06;
    }

    if (assemblyRef.current) {
      const targetScale = isActivated ? 1.12 : isHovered ? 1.035 : 1;
      const scale = THREE.MathUtils.damp(
        assemblyRef.current.scale.x,
        targetScale,
        isActivated ? 5.5 : 4,
        delta
      );
      assemblyRef.current.scale.setScalar(scale);
    }

    coreShader.uniforms.uTime.value = t;
    coreShader.uniforms.uHover.value = THREE.MathUtils.damp(
      coreShader.uniforms.uHover.value,
      isHovered ? 1 : 0,
      4,
      delta
    );
    coreShader.uniforms.uActive.value = THREE.MathUtils.damp(
      coreShader.uniforms.uActive.value,
      isActivated ? 1 : 0,
      3,
      delta
    );

    if (portalLightRef.current) {
      const targetIntensity = isActivated ? 34 : isHovered ? 22 : 14;
      portalLightRef.current.intensity = THREE.MathUtils.damp(
        portalLightRef.current.intensity,
        targetIntensity + Math.sin(t * 2.2) * 1.4,
        4,
        delta
      );
    }
  });

  return (
    <group position={[0, 0, -18.5]}>
      {/* Stepped Obsidian & Bronze Dais */}
      <mesh position={[0, 0.18, 0.2]} receiveShadow castShadow>
        <cylinderGeometry args={[4.4, 4.8, 0.36, 36]} />
        <primitive object={materials.darkObsidian} attach="material" />
      </mesh>
      <mesh position={[0, 0.44, 0.2]} receiveShadow castShadow>
        <cylinderGeometry args={[3.7, 4.1, 0.22, 36]} />
        <primitive object={materials.agedBronze} attach="material" />
      </mesh>
      <mesh position={[0, 0.56, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.45, 3.68, 48]} />
        <primitive object={materials.polishedGold} attach="material" />
      </mesh>

      {/* Monumental Carved Sandstone Shrine Piers Framing the Portal */}
      {[-3.45, 3.45].map((x) => (
        <group key={`shrine-pier-${x}`} position={[x, 0.5, -0.25]}>
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.8, 1.3]} />
            <primitive object={materials.darkObsidian} attach="material" />
          </mesh>
          <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 4.9, 1.05]} />
            <primitive object={materials.carvedFrieze} attach="material" />
          </mesh>
          <mesh position={[0, 5.85, 0]} castShadow>
            <boxGeometry args={[1.08, 0.45, 1.25]} />
            <primitive object={materials.polishedGold} attach="material" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 6.42, -0.25]} castShadow>
        <boxGeometry args={[8.2, 0.62, 1.32]} />
        <primitive object={materials.carvedFrieze} attach="material" />
      </mesh>

      {/* Architectural Bronze Buttresses Anchoring the Ring Housing */}
      {[-2.95, 2.95].map((x) => (
        <mesh
          key={`buttress-${x}`}
          position={[x, 1.65, -0.12]}
          rotation={[0, 0, x < 0 ? -0.34 : 0.34]}
          castShadow
        >
          <boxGeometry args={[0.62, 2.8, 0.98]} />
          <primitive object={materials.agedBronze} attach="material" />
        </mesh>
      ))}

      {/* Main Circular Time Machine Assembly */}
      <group
        ref={assemblyRef}
        position={[0, 3.3, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange(true);
          if (interactiveCursor) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHoverChange(false);
          if (interactiveCursor) document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onActivate();
        }}
      >
        <Text
          position={[0, 3.72, 0.15]}
          fontSize={0.28}
          color="#e8c77d"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.014}
          outlineColor="#100e0a"
        >
          FIVE DESTINATIONS
        </Text>

        {/* Stationary Outer Monumental Bronze Arch Ring */}
        <mesh castShadow>
          <torusGeometry args={[3.05, 0.25, 24, 96]} />
          <primitive object={materials.agedBronze} attach="material" />
        </mesh>
        <mesh>
          <torusGeometry args={[3.28, 0.055, 16, 96]} />
          <primitive object={materials.polishedGold} attach="material" />
        </mesh>
        <mesh>
          <torusGeometry args={[2.86, 0.045, 12, 96]} />
          <primitive object={materials.darkObsidian} attach="material" />
        </mesh>

        {/* Outer Rotating Engraved Gold Ring */}
        <group ref={outerRingRef}>
          <mesh>
            <torusGeometry args={[2.7, 0.13, 20, 96]} />
            <primitive object={materials.polishedGold} attach="material" />
          </mesh>
          {MARKER_ANGLES.map((angle, i) => (
            <mesh
              key={`outer-mark-${i}`}
              position={[Math.cos(angle) * 2.72, Math.sin(angle) * 2.72, 0.11]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.24, 0.1, 0.14]} />
              <primitive object={materials.agedBronze} attach="material" />
            </mesh>
          ))}
        </group>

        {/* Middle Counter-Rotating Astrolabe Ring */}
        <group ref={middleRingRef}>
          <mesh>
            <torusGeometry args={[2.38, 0.095, 18, 96]} />
            <primitive object={materials.agedBronze} attach="material" />
          </mesh>
          {RUNE_ANGLES.map((angle, i) => (
            <mesh
              key={`rune-${i}`}
              position={[Math.cos(angle) * 2.38, Math.sin(angle) * 2.38, 0.09]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.12, 0.035, 0.06]} />
              <primitive object={materials.polishedGold} attach="material" />
            </mesh>
          ))}
        </group>

        {/* Inner Gimbal Gold Chronos Ring */}
        <group ref={innerGimbalRef}>
          <mesh>
            <torusGeometry args={[2.12, 0.055, 16, 84]} />
            <primitive object={materials.polishedGold} attach="material" />
          </mesh>
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, i) => (
            <mesh
              key={`anchor-${i}`}
              position={[Math.cos(angle) * 2.12, Math.sin(angle) * 2.12, 0]}
              rotation={[0, 0, angle]}
            >
              <octahedronGeometry args={[0.11, 0]} />
              <primitive object={materials.polishedGold} attach="material" />
            </mesh>
          ))}
        </group>

        {/* Central Glowing Cosmic / Solar Energy Core */}
        <mesh position={[0, 0, -0.02]}>
          <circleGeometry args={[2.08, 64]} />
          <primitive object={coreShader} attach="material" />
        </mesh>

        <points geometry={ringParticles.geo} material={ringParticles.mat} />

        {/* Radiant Portal Illumination */}
        <pointLight
          ref={portalLightRef}
          position={[0, 0, 1.4]}
          color="#e8be74"
          intensity={14}
          distance={20}
          decay={1.6}
        />
      </group>
    </group>
  );
};
