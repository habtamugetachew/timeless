export interface BoxCollider {
  type: 'box';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface CylinderCollider {
  type: 'cylinder';
  x: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
}

export type WorldCollider = BoxCollider | CylinderCollider;

export interface FloorSurface {
  type: 'box' | 'disc';
  minX?: number;
  maxX?: number;
  minZ?: number;
  maxZ?: number;
  x?: number;
  z?: number;
  radius?: number;
  topY: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function clampToBounds(
  x: number,
  z: number,
  playerRadius: number,
  bounds: WorldBounds
): { x: number; z: number } {
  return {
    x: Math.max(bounds.minX + playerRadius, Math.min(bounds.maxX - playerRadius, x)),
    z: Math.max(bounds.minZ + playerRadius, Math.min(bounds.maxZ - playerRadius, z)),
  };
}

export function resolveHorizontalCollision(
  targetX: number,
  targetZ: number,
  footY: number,
  playerRadius: number,
  playerHeight: number,
  colliders: WorldCollider[],
  bounds: WorldBounds
): { x: number; z: number } {
  let x = targetX;
  let z = targetZ;

  // Iterative two-pass push-out prevents snagging on corners
  for (let pass = 0; pass < 2; pass++) {
    const clamped = clampToBounds(x, z, playerRadius, bounds);
    x = clamped.x;
    z = clamped.z;

    for (const col of colliders) {
      // Skip obstacles strictly below player's step-up threshold or above head
      if (col.maxY <= footY + 0.35 || col.minY >= footY + playerHeight) {
        continue;
      }

      if (col.type === 'cylinder') {
        const dx = x - col.x;
        const dz = z - col.z;
        const distSq = dx * dx + dz * dz;
        const minDist = col.radius + playerRadius;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = minDist - dist;
            x += (dx / dist) * push;
            z += (dz / dist) * push;
          } else {
            z += minDist;
          }
        }
      } else {
        // Circle vs AABB closest point
        const closestX = Math.max(col.minX, Math.min(col.maxX, x));
        const closestZ = Math.max(col.minZ, Math.min(col.maxZ, z));
        const dx = x - closestX;
        const dz = z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < playerRadius * playerRadius) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const push = playerRadius - dist;
            x += (dx / dist) * push;
            z += (dz / dist) * push;
          } else {
            // Inside box: push along nearest axis
            const leftPen = Math.abs(x - col.minX);
            const rightPen = Math.abs(col.maxX - x);
            const frontPen = Math.abs(col.maxZ - z);
            const backPen = Math.abs(z - col.minZ);
            const minPen = Math.min(leftPen, rightPen, frontPen, backPen);
            if (minPen === leftPen) x = col.minX - playerRadius;
            else if (minPen === rightPen) x = col.maxX + playerRadius;
            else if (minPen === backPen) z = col.minZ - playerRadius;
            else z = col.maxZ + playerRadius;
          }
        }
      }
    }
  }

  return clampToBounds(x, z, playerRadius, bounds);
}

export function sampleGroundHeight(
  x: number,
  z: number,
  footY: number,
  floors: FloorSurface[]
): number {
  let highest = 0;

  for (const surface of floors) {
    // Allow stepping up smoothly up to 0.42m
    if (surface.topY > footY + 0.42) continue;

    if (surface.type === 'disc') {
      const dx = x - (surface.x ?? 0);
      const dz = z - (surface.z ?? 0);
      const r = surface.radius ?? 0;
      if (dx * dx + dz * dz <= r * r && surface.topY > highest) {
        highest = surface.topY;
      }
    } else {
      if (
        x >= (surface.minX ?? 0) &&
        x <= (surface.maxX ?? 0) &&
        z >= (surface.minZ ?? 0) &&
        z <= (surface.maxZ ?? 0) &&
        surface.topY > highest
      ) {
        highest = surface.topY;
      }
    }
  }

  return highest;
}

export function stepVerticalPhysics(
  footY: number,
  velocityY: number,
  groundY: number,
  delta: number
): { footY: number; velocityY: number; isGrounded: boolean } {
  const gravity = -18.0;
  let nextVelY = velocityY + gravity * delta;
  let nextFootY = footY + nextVelY * delta;

  if (nextFootY <= groundY) {
    // Smooth step-up damping if ground stepped upward slightly
    if (groundY - footY > 0.01 && groundY - footY <= 0.42) {
      nextFootY = footY + Math.min(groundY - footY, delta * 6.5 + 0.02);
      if (nextFootY >= groundY - 0.005) nextFootY = groundY;
    } else {
      nextFootY = groundY;
    }
    nextVelY = 0;
    return { footY: nextFootY, velocityY: nextVelY, isGrounded: true };
  }

  return { footY: nextFootY, velocityY: nextVelY, isGrounded: false };
}
