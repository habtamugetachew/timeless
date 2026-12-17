import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useInteractionStore, type InteractiveTarget } from './interaction';

interface InteractiveArtifactProps {
  target: InteractiveTarget;
  ringPosition?: [number, number, number];
  ringRadius?: number;
  children?: React.ReactNode;
}

export const InteractiveArtifact: React.FC<InteractiveArtifactProps> = ({
  target,
  ringPosition = [target.position[0], 0.05, target.position[2]],
  ringRadius = 0.95,
  children,
}) => {
  const registerTarget = useInteractionStore((s) => s.registerTarget);
  const unregisterTarget = useInteractionStore((s) => s.unregisterTarget);
  const isFocused = useInteractionStore(
    (s) => s.activeTargetId === target.id || s.guidedTargetId === target.id
  );

  const ringRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    registerTarget(target);
    return () => {
      unregisterTarget(target.id);
    };
  }, [registerTarget, unregisterTarget, target]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (ringRef.current && ringMatRef.current) {
      const targetScale = isFocused ? 1.08 + Math.sin(t * 4) * 0.04 : 0.96;
      const s = THREE.MathUtils.damp(ringRef.current.scale.x, targetScale, 8, delta);
      ringRef.current.scale.set(s, s, 1);
      ringMatRef.current.opacity = THREE.MathUtils.damp(
        ringMatRef.current.opacity,
        isFocused ? 0.85 : 0.14,
        8,
        delta
      );
    }
    if (haloRef.current) {
      const pulse = isFocused ? 1 + (Math.sin(t * 2.4) + 1) * 0.055 : 0.92;
      haloRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group>
      {children}
      {/* Subtle golden floor outline ring indicating interactive focus */}
      <mesh ref={ringRef} position={ringPosition} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[ringRadius * 0.88, ringRadius, 48]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color="#D8B46A"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
        />
      </mesh>
      {isFocused && (
        <mesh ref={haloRef} position={[ringPosition[0], 0.052, ringPosition[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ringRadius * 1.08, ringRadius * 1.13, 48]} />
          <meshBasicMaterial color="#F2D58A" transparent opacity={0.28} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};
