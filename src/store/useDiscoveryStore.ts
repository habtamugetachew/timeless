import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface DiscoveryState {
  discoveredArtifacts: Record<string, string>;
  visitedWorlds: Record<string, string>;
  recordArtifactDiscovery: (artifactId: string) => void;
  removeArtifactDiscovery: (artifactId: string) => void;
  recordWorldVisit: (worldId: string) => void;
}

export const useDiscoveryStore = create<DiscoveryState>()(
  persist(
    (set) => ({
      discoveredArtifacts: {},
      visitedWorlds: {},
      recordArtifactDiscovery: (artifactId) =>
        set((state) => ({
          discoveredArtifacts: state.discoveredArtifacts[artifactId]
            ? state.discoveredArtifacts
            : { ...state.discoveredArtifacts, [artifactId]: new Date().toISOString() },
        })),
      removeArtifactDiscovery: (artifactId) =>
        set((state) => {
          const discoveredArtifacts = { ...state.discoveredArtifacts };
          delete discoveredArtifacts[artifactId];
          return { discoveredArtifacts };
        }),
      recordWorldVisit: (worldId) =>
        set((state) => ({
          visitedWorlds: state.visitedWorlds[worldId]
            ? state.visitedWorlds
            : { ...state.visitedWorlds, [worldId]: new Date().toISOString() },
        })),
    }),
    {
      name: 'timeless-discovery-journal',
      version: 1,
    }
  )
);
