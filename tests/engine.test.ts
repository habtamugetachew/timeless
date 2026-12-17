import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  resolveHorizontalCollision,
  sampleGroundHeight,
  stepVerticalPhysics,
  type FloorSurface,
  type WorldBounds,
  type WorldCollider,
} from '../src/engine/collision.ts';
import {
  findClosestInteractiveTarget,
  type InteractiveTarget,
} from '../src/engine/interaction.ts';

const BOUNDS: WorldBounds = { minX: -8.65, maxX: 8.65, minZ: -23.4, maxZ: 15.8 };

const COLLIDERS: WorldCollider[] = [
  { type: 'box', minX: -6.55, maxX: -4.25, minZ: 0.85, maxZ: 3.15, minY: 0, maxY: 9 },
  { type: 'cylinder', x: 4.1, z: -16.8, radius: 0.58, minY: 0, maxY: 2.5 },
];

const FLOORS: FloorSurface[] = [
  { type: 'disc', x: 0, z: -18.3, radius: 4.8, topY: 0.36 },
  { type: 'disc', x: 0, z: -18.3, radius: 4.1, topY: 0.55 },
];

describe('First-Person Collision & Physics Engine', () => {
  it('clamps movement against outer temple walls', () => {
    const res = resolveHorizontalCollision(12.0, 20.0, 0, 0.42, 1.85, COLLIDERS, BOUNDS);
    assert.ok(res.x <= BOUNDS.maxX - 0.42 + 1e-6);
    assert.ok(res.z <= BOUNDS.maxZ - 0.42 + 1e-6);
  });

  it('prevents walking into solid temple columns (box collider)', () => {
    const res = resolveHorizontalCollision(-5.4, 2.0, 0, 0.42, 1.85, COLLIDERS, BOUNDS);
    const insideColumn =
      res.x > -6.55 - 0.42 &&
      res.x < -4.25 + 0.42 &&
      res.z > 0.85 - 0.42 &&
      res.z < 3.15 + 0.42;
    assert.equal(insideColumn, false);
  });

  it('prevents walking into cylindrical braziers', () => {
    const res = resolveHorizontalCollision(4.1, -16.6, 0, 0.42, 1.85, COLLIDERS, BOUNDS);
    const dist = Math.hypot(res.x - 4.1, res.z - -16.8);
    assert.ok(dist >= 0.58 + 0.42 - 1e-5);
  });

  it('detects stepped dais ground elevation and steps up smoothly', () => {
    const groundStep1 = sampleGroundHeight(0, -14.0, 0, FLOORS);
    assert.equal(groundStep1, 0.36);

    const stepUp = stepVerticalPhysics(0, 0, groundStep1, 0.016);
    assert.equal(stepUp.isGrounded, true);
    assert.ok(stepUp.footY > 0 && stepUp.footY <= 0.36);

    const groundStep2 = sampleGroundHeight(0, -16.0, 0.36, FLOORS);
    assert.equal(groundStep2, 0.55);
  });

  it('applies gravity when airborne above floor', () => {
    const res = stepVerticalPhysics(2.0, 0, 0, 0.1);
    assert.equal(res.isGrounded, false);
    assert.ok(res.velocityY < 0);
    assert.ok(res.footY < 2.0);
  });
});

describe('Interaction Target Selection', () => {
  const targets: InteractiveTarget[] = [
    {
      id: 'astrolabe',
      title: 'Astrolabe',
      subtitle: '1340 BCE',
      promptLabel: 'Inspect Astrolabe',
      description: 'Desc',
      details: 'Details',
      position: [-3.2, 1.45, 1.5],
      radius: 3.3,
      category: 'artifact',
    },
    {
      id: 'stele',
      title: 'Stele',
      subtitle: '1340 BCE',
      promptLabel: 'Read Stele',
      description: 'Desc',
      details: 'Details',
      position: [3.2, 1.6, -3.5],
      radius: 3.4,
      category: 'inscription',
    },
  ];

  it('selects interactive artifact within range when gazed at', () => {
    const playerPos = new THREE.Vector3(-1.4, 1.68, 1.5);
    const forward = new THREE.Vector3(-1, 0, 0).normalize();
    const hit = findClosestInteractiveTarget(playerPos, forward, targets);
    assert.equal(hit?.id, 'astrolabe');
  });

  it('returns null when out of range', () => {
    const playerPos = new THREE.Vector3(0, 1.68, 12.5);
    const forward = new THREE.Vector3(0, 0, -1);
    const hit = findClosestInteractiveTarget(playerPos, forward, targets);
    assert.equal(hit, null);
  });
});
