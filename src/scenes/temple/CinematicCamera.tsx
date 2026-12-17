import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';

interface CinematicCameraProps {
  ready: boolean;
  reduceMotion: boolean;
  isActivated: boolean;
  onIntroComplete?: () => void;
}

export const CinematicCamera: React.FC<CinematicCameraProps> = ({
  ready,
  reduceMotion,
  isActivated,
  onIntroComplete,
}) => {
  const { camera } = useThree();
  const introCompleteRef = useRef(false);
  const rigRef = useRef({
    px: 0,
    py: 5.4,
    pz: 13.5,
    lx: 0,
    ly: 2.8,
    lz: -14,
  });

  useEffect(() => {
    if (!ready) return;

    if (reduceMotion) {
      rigRef.current = { px: 0, py: 2.55, pz: -2.2, lx: 0, ly: 3.15, lz: -18.5 };
      camera.position.set(0, 2.55, -2.2);
      camera.lookAt(0, 3.15, -18.5);
      introCompleteRef.current = true;
      onIntroComplete?.();
      return;
    }

    introCompleteRef.current = false;
    rigRef.current = { px: 0, py: 5.4, pz: 13.5, lx: 0, ly: 2.8, lz: -14 };

    const tl = gsap.timeline({
      onComplete: () => {
        introCompleteRef.current = true;
        onIntroComplete?.();
      },
    });

    // Stage 1 -> 2: Wide sanctuary glide down the colonnade
    tl.to(rigRef.current, {
      px: 0,
      py: 3.1,
      pz: 3.2,
      lx: 0,
      ly: 3.1,
      lz: -18.5,
      duration: 3.2,
      ease: 'power1.inOut',
    });

    // Stage 2 -> 3: Approach & settle at interactive homepage vantage
    tl.to(rigRef.current, {
      px: 0,
      py: 2.55,
      pz: -2.2,
      lx: 0,
      ly: 3.15,
      lz: -18.5,
      duration: 2.4,
      ease: 'power2.out',
    });

    return () => {
      tl.kill();
    };
  }, [ready, reduceMotion, camera, onIntroComplete]);

  useFrame(({ pointer }, delta) => {
    const target = rigRef.current;

    if (!introCompleteRef.current) {
      camera.position.set(target.px, target.py, target.pz);
      camera.lookAt(target.lx, target.ly, target.lz);
      return;
    }

    // Subtle mouse-responsive parallax + optional forward surge when portal activates
    const offsetX = reduceMotion ? 0 : pointer.x * 0.48;
    const offsetY = reduceMotion ? 0 : pointer.y * 0.24;
    const targetZ = isActivated ? -7.8 : target.pz;
    const targetY = target.py + offsetY;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, target.px + offsetX, 3.5, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 3.5, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 2.8, delta);

    camera.lookAt(target.lx + offsetX * 0.2, target.ly + offsetY * 0.2, target.lz);
  });

  return null;
};
