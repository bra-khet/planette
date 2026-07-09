// CHANGED: Add additive friend-dot marker construction for the globe scene.
// WHY: Imported friend locations should render on the globe while status remains driven by SunState.

import * as THREE from 'three';

import {
  getProfileSunStatuses,
  type FriendSunStatusKind,
} from '../friends/status.js';
import type { ImportedProfile } from '../friends/types.js';
import {
  latLonToUnitVector,
  type SunState,
  type UnitVector3,
} from '../time/sun-position.js';

export const FRIEND_DOT_SURFACE_RADIUS = 1.035;
export const FRIEND_DOT_SIZE = 0.026;
/** Larger than the visual marker so hover/click tooltips stay easy to target. */
export const FRIEND_DOT_PICK_RADIUS = 0.065;
export const FRIEND_DOT_COLORS: Record<FriendSunStatusKind, string> = {
  day: '#f3d58b',
  twilight: '#ff9f7a',
  night: '#85d2c7',
};

export interface FriendDotMarker {
  id: string;
  profileId: string;
  displayName: string;
  locationName: string;
  lat: number;
  lon: number;
  statusKind: FriendSunStatusKind;
  statusLabel: string;
  color: string;
  position: UnitVector3;
}

export function buildFriendDotMarkers(
  importedProfiles: ImportedProfile[],
  sunState: SunState,
  radius = FRIEND_DOT_SURFACE_RADIUS
): FriendDotMarker[] {
  return importedProfiles.flatMap((profile) => {
    return getProfileSunStatuses(profile, sunState).map((status, locationIndex) => {
      const unitPosition = latLonToUnitVector(status.location.lat, status.location.lon);

      return {
        id: `${profile.id}:${locationIndex}`,
        profileId: profile.id,
        displayName: profile.displayName,
        locationName: status.location.name,
        lat: status.location.lat,
        lon: status.location.lon,
        statusKind: status.status.kind,
        statusLabel: status.status.label,
        color: FRIEND_DOT_COLORS[status.status.kind],
        position: scaleUnitVector(unitPosition, radius),
      };
    });
  });
}

// BUG FIX: Friend dot globe anchoring
// Fix: Let callers attach the dot group to the rotating globe root so markers move with the surface.
// Sync: Keep src/globe/GlobeScene.ts using this anchored creation path.
export function createFriendDotsGroup(parent?: THREE.Object3D): THREE.Group {
  const group = new THREE.Group();
  group.name = 'planette-friend-dots';
  parent?.add(group);
  return group;
}

export function syncFriendDotsGroup(
  group: THREE.Group,
  markers: FriendDotMarker[]
): void {
  clearFriendDotsGroup(group);

  for (const marker of markers) {
    group.add(createFriendDotMesh(marker));
  }
}

export function disposeFriendDotsGroup(group: THREE.Group): void {
  clearFriendDotsGroup(group);
}

function createFriendDotMesh(
  marker: FriendDotMarker
): THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(FRIEND_DOT_SIZE, 16, 12),
    new THREE.MeshBasicMaterial({
      color: marker.color,
      transparent: true,
      opacity: 0.94,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );

  mesh.name = `friend-dot:${marker.id}`;
  mesh.position.set(marker.position.x, marker.position.y, marker.position.z);
  mesh.userData = {
    markerId: marker.id,
    profileId: marker.profileId,
    displayName: marker.displayName,
    locationName: marker.locationName,
    statusKind: marker.statusKind,
    statusLabel: marker.statusLabel,
    lat: marker.lat,
    lon: marker.lon,
  };

  // CHANGED: Add a larger invisible pick sphere for hover/click tooltips.
  // WHY: Visual dots stay small/widget-friendly while remaining easy to target with a raycaster.
  const pickMesh = new THREE.Mesh(
    new THREE.SphereGeometry(FRIEND_DOT_PICK_RADIUS, 10, 8),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
    })
  );
  pickMesh.name = `friend-dot-pick:${marker.id}`;
  pickMesh.userData = mesh.userData;
  mesh.add(pickMesh);

  return mesh;
}

function clearFriendDotsGroup(group: THREE.Group): void {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    disposeDotObject(child);
  }
}

function disposeDotObject(object: THREE.Object3D): void {
  if (!(object instanceof THREE.Mesh)) {
    return;
  }

  object.geometry.dispose();

  if (Array.isArray(object.material)) {
    for (const material of object.material) {
      material.dispose();
    }
  } else {
    object.material.dispose();
  }
}

function scaleUnitVector(vector: UnitVector3, radius: number): UnitVector3 {
  return {
    x: vector.x * radius,
    y: vector.y * radius,
    z: vector.z * radius,
  };
}
