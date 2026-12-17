import type { FloorSurface, WorldBounds, WorldCollider } from '../../engine/collision';
import type { GraphicsQuality } from '../../store/useAppStore';
import type { TemporalWorld } from '../../data/worlds';

export interface WorldModuleConfig {
  bounds: WorldBounds;
  spawnPosition: [number, number, number];
  floors: FloorSurface[];
  colliders: WorldCollider[];
}

export interface WorldRenderProps {
  world: TemporalWorld;
  quality: GraphicsQuality;
  reduceMotion: boolean;
  activeTargetId: string | null;
  guidedTargetId: string | null;
}
