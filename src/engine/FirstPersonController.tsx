import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  resolveHorizontalCollision,
  sampleGroundHeight,
  stepVerticalPhysics,
  type FloorSurface,
  type WorldBounds,
  type WorldCollider,
} from './collision';
import { findClosestInteractiveTarget, useInteractionStore } from './interaction';
import type { TouchInputState } from './MobileControls';
import { useAppStore } from '../store/useAppStore';

interface FirstPersonControllerProps {
  spawnPosition: [number, number, number];
  spawnYaw?: number;
  colliders: WorldCollider[];
  floors: FloorSurface[];
  bounds: WorldBounds;
  isExploring: boolean;
  isPaused: boolean;
  isInspecting: boolean;
  isTransitioning?: boolean;
  isTouchDevice: boolean;
  touchInputRef: React.MutableRefObject<TouchInputState>;
  onPauseRequest: () => void;
  onInteractRequest: () => void;
  onEscapeRequest?: () => void;
  onTransitionComplete?: () => void;
  onPointerLockChange?: (locked: boolean) => void;
}

const EYE_HEIGHT = 1.68;
const PLAYER_RADIUS = 0.42;
const PLAYER_HEIGHT = 1.85;
const BASE_WALK_SPEED = 4.6;

export const FirstPersonController: React.FC<FirstPersonControllerProps> = ({
  spawnPosition,
  spawnYaw = 0,
  colliders,
  floors,
  bounds,
  isExploring,
  isPaused,
  isInspecting,
  isTransitioning = false,
  isTouchDevice,
  touchInputRef,
  onPauseRequest,
  onInteractRequest,
  onEscapeRequest,
  onTransitionComplete,
  onPointerLockChange,
}) => {
  const { camera, gl } = useThree();
  const mouseSensitivity = useAppStore((s) => s.mouseSensitivity);
  const movementSpeed = useAppStore((s) => s.movementSpeed);
  const invertY = useAppStore((s) => s.invertY);

  const keysRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef(spawnYaw);
  const pitchRef = useRef(0);
  const footPosRef = useRef({
    x: spawnPosition[0],
    y: spawnPosition[1],
    z: spawnPosition[2],
  });
  const velocityRef = useRef({ x: 0, y: 0, z: 0 });
  const isPointerLockedRef = useRef(false);
  const wasPointerLockedRef = useRef(false);
  const transitionElapsedRef = useRef(0);
  const transitionStartRef = useRef(new THREE.Vector3());
  const transitionDirectionRef = useRef(new THREE.Vector3());
  const transitionCompleteRef = useRef(false);
  const transitionCallbackRef = useRef(onTransitionComplete);

  const _forward = useRef(new THREE.Vector3());
  const _right = useRef(new THREE.Vector3());
  const _camDir = useRef(new THREE.Vector3());
  const _playerPos = useRef(new THREE.Vector3());

  useEffect(() => {
    transitionCallbackRef.current = onTransitionComplete;
  }, [onTransitionComplete]);

  useEffect(() => {
    if (isTransitioning) {
      transitionElapsedRef.current = 0;
      transitionCompleteRef.current = false;
      transitionStartRef.current.copy(camera.position);
      const pitchCos = Math.cos(pitchRef.current);
      transitionDirectionRef.current.set(
        -Math.sin(yawRef.current) * pitchCos,
        Math.sin(pitchRef.current),
        -Math.cos(yawRef.current) * pitchCos
      );
    } else {
      transitionElapsedRef.current = 0;
      transitionCompleteRef.current = false;
    }
  }, [isTransitioning, camera]);

  // Initialize camera spawn position and orientation
  useEffect(() => {
    footPosRef.current = {
      x: spawnPosition[0],
      y: spawnPosition[1],
      z: spawnPosition[2],
    };
    velocityRef.current = { x: 0, y: 0, z: 0 };
    yawRef.current = spawnYaw;
    pitchRef.current = 0;

    camera.rotation.order = 'YXZ';
    camera.rotation.set(0, spawnYaw, 0);
    camera.position.set(spawnPosition[0], spawnPosition[1] + EYE_HEIGHT, spawnPosition[2]);
  }, [spawnPosition, spawnYaw, camera]);

  // Clear stuck keys and horizontal momentum when paused or inspecting
  useEffect(() => {
    if (isPaused || isInspecting || !isExploring) {
      keysRef.current = {};
      velocityRef.current.x = 0;
      velocityRef.current.z = 0;
    }
  }, [isPaused, isInspecting, isExploring]);

  // Desktop mouse look + Pointer Lock lifecycle (with drag fallback if pointer lock is unavailable)
  useEffect(() => {
    const dom = gl.domElement;
    let isDraggingFallback = false;

    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === dom;
      const releasedAfterLock = !locked && wasPointerLockedRef.current;
      isPointerLockedRef.current = locked;
      wasPointerLockedRef.current = locked;
      onPointerLockChange?.(locked);

      // If ESC unlocked the pointer while actively exploring (and not already paused/inspecting), pause cleanly
      if (
        releasedAfterLock &&
        isExploring &&
        !isPaused &&
        !isInspecting &&
        !isTouchDevice
      ) {
        onPauseRequest();
      }
    };

    const handleMouseDown = () => {
      if (!isExploring || isPaused || isInspecting || isTouchDevice) return;
      if (!isPointerLockedRef.current) {
        isDraggingFallback = true;
      }
    };

    const handleMouseUp = () => {
      isDraggingFallback = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isExploring || isPaused || isInspecting) return;
      if (!isPointerLockedRef.current && !isDraggingFallback) return;
      const sens = 0.0021 * mouseSensitivity;
      const ySign = invertY ? 1 : -1;
      yawRef.current -= e.movementX * sens;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current + e.movementY * sens * ySign,
        -1.36,
        1.36
      );
    };

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    dom.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      dom.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousemove', handleMouseMove);
    };
  }, [
    gl,
    isExploring,
    isPaused,
    isInspecting,
    isTouchDevice,
    mouseSensitivity,
    invertY,
    onPauseRequest,
    onPointerLockChange,
  ]);

  // Keyboard movement + Interaction + Pause triggers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && !e.repeat) {
        if (isExploring && !isPaused) {
          onInteractRequest();
        }
        return;
      }

      if (e.code === 'Escape' && !e.repeat) {
        if (isInspecting) {
          if (onEscapeRequest) onEscapeRequest();
          else useInteractionStore.getState().closeInspection();
        } else if (isExploring && !isPointerLockedRef.current) {
          onPauseRequest();
        }
        return;
      }

      keysRef.current[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const handleWindowBlur = () => {
      keysRef.current = {};
      velocityRef.current.x = 0;
      velocityRef.current.z = 0;
      touchInputRef.current.moveX = 0;
      touchInputRef.current.moveY = 0;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [
    isExploring,
    isPaused,
    isInspecting,
    onInteractRequest,
    onPauseRequest,
    onEscapeRequest,
    touchInputRef,
  ]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    if (isTransitioning) {
      transitionElapsedRef.current += delta;
      const progress = THREE.MathUtils.clamp(transitionElapsedRef.current / 1.15, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      camera.position
        .copy(transitionStartRef.current)
        .addScaledVector(transitionDirectionRef.current, eased * 5.2);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = yawRef.current;
      camera.rotation.x = pitchRef.current;
      if (progress === 1 && !transitionCompleteRef.current) {
        transitionCompleteRef.current = true;
        transitionCallbackRef.current?.();
      }
      return;
    }

    if (!isExploring || isPaused || isInspecting) {
      return;
    }

    // Consume touch look deltas if present
    const touch = touchInputRef.current;
    if (touch.lookDeltaX !== 0 || touch.lookDeltaY !== 0) {
      const touchSens = 0.0038 * mouseSensitivity;
      const ySign = invertY ? 1 : -1;
      yawRef.current -= touch.lookDeltaX * touchSens;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current + touch.lookDeltaY * touchSens * ySign,
        -1.36,
        1.36
      );
      touch.lookDeltaX = 0;
      touch.lookDeltaY = 0;
    }

    // Apply camera orientation ('YXZ' prevents horizon roll)
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yawRef.current;
    camera.rotation.x = pitchRef.current;

    // Horizontal input from keyboard + virtual joystick
    const keys = keysRef.current;
    const keyForward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    const keyRight = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);

    let inputForward = keyForward + touch.moveY;
    let inputRight = keyRight + touch.moveX;
    const inputLen = Math.hypot(inputForward, inputRight);
    if (inputLen > 1) {
      inputForward /= inputLen;
      inputRight /= inputLen;
    }

    // Forward & Right vectors projected onto horizontal plane
    _forward.current.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
    _right.current.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));

    const speed = BASE_WALK_SPEED * movementSpeed;
    const desiredVx =
      (_forward.current.x * inputForward + _right.current.x * inputRight) * speed;
    const desiredVz =
      (_forward.current.z * inputForward + _right.current.z * inputRight) * speed;

    // Smooth acceleration & deceleration
    const accel = inputLen > 0.05 ? 11.5 : 9.5;
    velocityRef.current.x = THREE.MathUtils.damp(
      velocityRef.current.x,
      desiredVx,
      accel,
      delta
    );
    velocityRef.current.z = THREE.MathUtils.damp(
      velocityRef.current.z,
      desiredVz,
      accel,
      delta
    );

    const candidateX = footPosRef.current.x + velocityRef.current.x * delta;
    const candidateZ = footPosRef.current.z + velocityRef.current.z * delta;

    // Horizontal wall & column collision
    const resolved = resolveHorizontalCollision(
      candidateX,
      candidateZ,
      footPosRef.current.y,
      PLAYER_RADIUS,
      PLAYER_HEIGHT,
      colliders,
      bounds
    );
    footPosRef.current.x = resolved.x;
    footPosRef.current.z = resolved.z;

    // Ground detection & gravity
    const groundY = sampleGroundHeight(resolved.x, resolved.z, footPosRef.current.y, floors);
    const vertical = stepVerticalPhysics(
      footPosRef.current.y,
      velocityRef.current.y,
      groundY,
      delta
    );
    footPosRef.current.y = vertical.footY;
    velocityRef.current.y = vertical.velocityY;

    // Subtle natural walking head-bob only while moving
    const horizSpeed = Math.hypot(velocityRef.current.x, velocityRef.current.z);
    const bob =
      horizSpeed > 0.4 && vertical.isGrounded
        ? Math.sin(performance.now() * 0.009) * Math.min(0.032, horizSpeed * 0.006)
        : 0;

    camera.position.set(
      footPosRef.current.x,
      footPosRef.current.y + EYE_HEIGHT + bob,
      footPosRef.current.z
    );

    // Evaluate nearest interactive object
    const store = useInteractionStore.getState();
    const targetList = Object.values(store.targets);
    if (targetList.length > 0) {
      camera.getWorldDirection(_camDir.current);
      _playerPos.current.copy(camera.position);
      const closest = findClosestInteractiveTarget(_playerPos.current, _camDir.current, targetList);
      const nextId = closest ? closest.id : null;
      if (store.activeTargetId !== nextId) {
        store.setActiveTargetId(nextId);
      }
    }
  });

  return null;
};
