// CHANGED: Define the Phase 2 friend-dot renderer contract before implementation.
// WHY: Persisted imported friends need additive globe markers without storage or QR coupling.

import * as THREE from 'three';

import type { ImportedProfile } from '../friends/types.js';
import type { SunState } from '../time/sun-position.js';
import {
  buildFriendDotMarkers,
  createFriendDotsGroup,
  disposeFriendDotsGroup,
  FRIEND_DOT_COLORS,
  FRIEND_DOT_SURFACE_RADIUS,
  syncFriendDotsGroup,
} from './friend-dots.js';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function assertClose(actual: number, expected: number, label: string) {
  assert(
    Math.abs(actual - expected) < 1e-9,
    `${label}: expected ${expected}, got ${actual}`
  );
}

function getWorldPosition(object: THREE.Object3D): THREE.Vector3 {
  object.updateWorldMatrix(true, true);
  return object.getWorldPosition(new THREE.Vector3());
}

const sunState: SunState = {
  at: new Date('2026-07-08T12:00:00Z'),
  julianDay: 2_460_000,
  subsolar: { lat: 0, lon: 0 },
  direction: { x: 0, y: 0, z: 1 },
};

const imported: ImportedProfile[] = [
  {
    id: 'manual-mira',
    displayName: 'Mira',
    locations: [
      { name: 'Day place', lat: 0, lon: 0 },
      { name: 'Twilight place', lat: 0, lon: 90 },
    ],
    source: 'manual',
    importedAt: Date.parse('2026-07-08T10:00:00Z'),
  },
  {
    id: 'manual-noor',
    displayName: 'Noor',
    locations: [{ name: 'Night place', lat: 0, lon: 180 }],
    source: 'manual',
    importedAt: Date.parse('2026-07-08T11:00:00Z'),
  },
];

const markers = buildFriendDotMarkers(imported, sunState);

assertEqual(markers.length, 3, 'one marker per imported location');
assertEqual(markers[0].id, 'manual-mira:0', 'stable marker id');
assertEqual(markers[0].profileId, 'manual-mira', 'profile id copied');
assertEqual(markers[0].displayName, 'Mira', 'display name copied');
assertEqual(markers[0].locationName, 'Day place', 'location name copied');
assertEqual(markers[0].statusKind, 'day', 'day marker status');
assertEqual(markers[0].color, FRIEND_DOT_COLORS.day, 'day marker color');
assertClose(markers[0].position.x, 0, 'day marker x');
assertClose(markers[0].position.y, 0, 'day marker y');
assertClose(markers[0].position.z, FRIEND_DOT_SURFACE_RADIUS, 'day marker z');

assertEqual(markers[1].statusKind, 'twilight', 'twilight marker status');
assertEqual(markers[1].color, FRIEND_DOT_COLORS.twilight, 'twilight marker color');
assertEqual(markers[2].statusKind, 'night', 'night marker status');
assertEqual(markers[2].color, FRIEND_DOT_COLORS.night, 'night marker color');

const group = createFriendDotsGroup();
syncFriendDotsGroup(group, markers);

assertEqual(group.children.length, 3, 'group should receive one mesh per marker');
const firstDot = group.children[0];
assert(firstDot instanceof THREE.Mesh, 'first child should be a mesh');
assertEqual(firstDot.userData.profileId, 'manual-mira', 'mesh userData profile id');
assertEqual(firstDot.userData.statusKind, 'day', 'mesh userData status kind');
assertClose(firstDot.position.length(), FRIEND_DOT_SURFACE_RADIUS, 'mesh position radius');

const firstMaterial = firstDot.material;
assert(firstMaterial instanceof THREE.MeshBasicMaterial, 'dot material should be basic material');
assertEqual(
  `#${firstMaterial.color.getHexString()}`,
  FRIEND_DOT_COLORS.day,
  'mesh material color'
);

syncFriendDotsGroup(group, markers.slice(0, 1));
assertEqual(group.children.length, 1, 'sync should replace stale markers');

disposeFriendDotsGroup(group);
assertEqual(group.children.length, 0, 'dispose should clear group children');

const globeRoot = new THREE.Object3D();
const anchoredGroup = createFriendDotsGroup(globeRoot);
syncFriendDotsGroup(anchoredGroup, markers.slice(0, 1));
const anchoredDot = anchoredGroup.children[0];
assert(anchoredDot instanceof THREE.Mesh, 'anchored child should be a mesh');

const anchoredBeforeRotation = getWorldPosition(anchoredDot);
globeRoot.rotation.y = Math.PI / 2;
const anchoredAfterRotation = getWorldPosition(anchoredDot);

assertEqual(anchoredGroup.parent, globeRoot, 'friend dots should be parented to globe root');
assertClose(
  anchoredBeforeRotation.z,
  FRIEND_DOT_SURFACE_RADIUS,
  'anchored marker starts on front of globe'
);
assertClose(
  anchoredAfterRotation.x,
  FRIEND_DOT_SURFACE_RADIUS,
  'anchored marker rotates with globe root'
);
assertClose(
  anchoredAfterRotation.z,
  0,
  'anchored marker leaves fixed front position after globe rotation'
);

disposeFriendDotsGroup(anchoredGroup);

console.log('friend dot tests passed');
