// CHANGED: Add pure friend day/night/twilight status helpers.
// WHY: Phase 2 friend UI and future globe dots must derive status from the shared SunState.

import { latLonToUnitVector, type SunState } from '../time/sun-position.js';
import type { ImportedProfile, MyProfile, ProfileLocation } from './types.js';

export type FriendSunStatusKind = 'day' | 'twilight' | 'night';

export interface LocationSunStatus {
  kind: FriendSunStatusKind;
  label: string;
  sunDot: number;
  sunAltitudeDeg: number;
}

export interface ProfileLocationSunStatus {
  profileId?: string;
  displayName: string;
  location: ProfileLocation;
  status: LocationSunStatus;
}

const CIVIL_TWILIGHT_DEGREES = 6;

export function getLocationSunStatus(
  location: ProfileLocation,
  sunState: SunState
): LocationSunStatus {
  assertValidLocation(location);

  const locationVector = latLonToUnitVector(location.lat, location.lon);
  const sunDot = clamp(
    locationVector.x * sunState.direction.x
      + locationVector.y * sunState.direction.y
      + locationVector.z * sunState.direction.z,
    -1,
    1
  );
  const sunAltitudeDeg = radToDeg(Math.asin(sunDot));
  const kind = classifySunAltitude(sunAltitudeDeg);

  return {
    kind,
    label: getSunStatusLabel(kind),
    sunDot,
    sunAltitudeDeg,
  };
}

export function getProfileSunStatuses(
  profile: MyProfile | ImportedProfile,
  sunState: SunState
): ProfileLocationSunStatus[] {
  return profile.locations.map((location) => ({
    profileId: 'id' in profile ? profile.id : undefined,
    displayName: profile.displayName,
    location,
    status: getLocationSunStatus(location, sunState),
  }));
}

export function getSunStatusLabel(kind: FriendSunStatusKind): string {
  switch (kind) {
    case 'day':
      return 'Day side (likely active)';
    case 'night':
      return 'Night side (likely sleeping)';
    case 'twilight':
      return 'Twilight/transition';
  }
}

function classifySunAltitude(sunAltitudeDeg: number): FriendSunStatusKind {
  if (sunAltitudeDeg > CIVIL_TWILIGHT_DEGREES) {
    return 'day';
  }

  if (sunAltitudeDeg < -CIVIL_TWILIGHT_DEGREES) {
    return 'night';
  }

  return 'twilight';
}

function assertValidLocation(location: ProfileLocation) {
  if (!Number.isFinite(location.lat) || location.lat < -90 || location.lat > 90) {
    throw new Error(`Invalid latitude for location "${location.name}"`);
  }

  if (!Number.isFinite(location.lon) || location.lon < -180 || location.lon > 180) {
    throw new Error(`Invalid longitude for location "${location.name}"`);
  }
}

function radToDeg(radians: number): number {
  return radians * 180 / Math.PI;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
