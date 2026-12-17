import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export function recommendGraphicsQuality(): GraphicsQuality {
  if (typeof window === 'undefined') return 'medium';
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  if (coarsePointer || memory <= 4 || cores <= 4) return 'low';
  if (!coarsePointer && memory >= 16 && cores >= 12) return 'ultra';
  if (!coarsePointer && memory >= 8 && cores >= 8) return 'high';
  return 'medium';
}

const recommendedGraphicsQuality = recommendGraphicsQuality();
const systemReduceMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
}

interface AppState {
  graphicsQuality: GraphicsQuality;
  recommendedGraphicsQuality: GraphicsQuality;
  audioEnabled: boolean;
  ambientVolume: number;
  mouseSensitivity: number;
  movementSpeed: number;
  invertY: boolean;
  reduceMotion: boolean;
  notifications: NotificationItem[];
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setAudioEnabled: (enabled: boolean) => void;
  setAmbientVolume: (volume: number) => void;
  setMouseSensitivity: (sensitivity: number) => void;
  setMovementSpeed: (speed: number) => void;
  setInvertY: (invert: boolean) => void;
  setReduceMotion: (reduce: boolean) => void;
  addNotification: (notification: Omit<NotificationItem, 'id'>) => void;
  dismissNotification: (id: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      graphicsQuality: recommendedGraphicsQuality,
      recommendedGraphicsQuality,
      audioEnabled: true,
      ambientVolume: 0.7,
      mouseSensitivity: 1.0,
      movementSpeed: 1.0,
      invertY: false,
      reduceMotion: systemReduceMotion,
      notifications: [],
      setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
      setAudioEnabled: (audioEnabled) => set({ audioEnabled }),
      setAmbientVolume: (ambientVolume) => set({ ambientVolume }),
      setMouseSensitivity: (mouseSensitivity) => set({ mouseSensitivity }),
      setMovementSpeed: (movementSpeed) => set({ movementSpeed }),
      setInvertY: (invertY) => set({ invertY }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      addNotification: (notification) =>
        set((state) => ({
          notifications: [
            ...state.notifications,
            { ...notification, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` },
          ],
        })),
      dismissNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        })),
    }),
    {
      name: 'timeless-preferences',
      merge: (persisted, current) => {
        const saved = persisted as Partial<AppState>;
        const quality =
          saved.graphicsQuality === 'low' ||
          saved.graphicsQuality === 'medium' ||
          saved.graphicsQuality === 'high' ||
          saved.graphicsQuality === 'ultra'
            ? saved.graphicsQuality
            : current.graphicsQuality;
        return { ...current, ...saved, graphicsQuality: quality };
      },
      partialize: (state) => ({
        graphicsQuality: state.graphicsQuality,
        recommendedGraphicsQuality: state.recommendedGraphicsQuality,
        audioEnabled: state.audioEnabled,
        ambientVolume: state.ambientVolume,
        mouseSensitivity: state.mouseSensitivity,
        movementSpeed: state.movementSpeed,
        invertY: state.invertY,
        reduceMotion: state.reduceMotion,
      }),
    }
  )
);
