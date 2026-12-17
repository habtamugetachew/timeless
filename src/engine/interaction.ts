import { create } from 'zustand';
import * as THREE from 'three';

export interface InteractiveTarget {
  id: string;
  title: string;
  subtitle: string;
  promptLabel: string;
  description: string;
  details: string;
  position: [number, number, number];
  radius: number;
  category: 'artifact' | 'inscription' | 'portal';
}

interface InteractionState {
  targets: Record<string, InteractiveTarget>;
  activeTargetId: string | null;
  guidedTargetId: string | null;
  inspectedTarget: InteractiveTarget | null;
  registerTarget: (target: InteractiveTarget) => void;
  unregisterTarget: (id: string) => void;
  setActiveTargetId: (id: string | null) => void;
  setGuidedTargetId: (id: string | null) => void;
  openInspection: (target: InteractiveTarget) => void;
  closeInspection: () => void;
  clearAll: () => void;
}

export const useInteractionStore = create<InteractionState>((set) => ({
  targets: {},
  activeTargetId: null,
  guidedTargetId: null,
  inspectedTarget: null,
  registerTarget: (target) =>
    set((state) => ({
      targets: { ...state.targets, [target.id]: target },
    })),
  unregisterTarget: (id) =>
    set((state) => {
      const next = { ...state.targets };
      delete next[id];
      return {
        targets: next,
        activeTargetId: state.activeTargetId === id ? null : state.activeTargetId,
      };
    }),
  setActiveTargetId: (activeTargetId) => set({ activeTargetId }),
  setGuidedTargetId: (guidedTargetId) => set({ guidedTargetId }),
  openInspection: (inspectedTarget) => set({ inspectedTarget }),
  closeInspection: () => set({ inspectedTarget: null }),
  clearAll: () =>
    set({ targets: {}, activeTargetId: null, guidedTargetId: null, inspectedTarget: null }),
}));

const _toTarget = new THREE.Vector3();

export function findClosestInteractiveTarget(
  playerPos: THREE.Vector3,
  cameraForward: THREE.Vector3,
  targets: InteractiveTarget[]
): InteractiveTarget | null {
  let bestTarget: InteractiveTarget | null = null;
  let bestScore = -Infinity;

  for (const target of targets) {
    _toTarget.set(
      target.position[0] - playerPos.x,
      target.position[1] - playerPos.y,
      target.position[2] - playerPos.z
    );
    const dist = _toTarget.length();
    if (dist > target.radius) continue;

    const dir = _toTarget.normalize();
    const dot = dir.dot(cameraForward);

    // Require visitor to be looking loosely toward the object or standing right beside it
    if (dot < 0.2 && dist > 1.8) continue;

    // Score balances gaze alignment and proximity
    const proximityScore = 1 - dist / target.radius;
    const score = dot * 1.4 + proximityScore;

    if (score > bestScore) {
      bestScore = score;
      bestTarget = target;
    }
  }

  return bestTarget;
}
