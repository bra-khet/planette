// CHANGED: Define the Phase 2 friend/profile status contract.
// WHY: Friend dots and lists must consume the same SunState authority as globe lighting.

import { getSunState } from '../time/sun-position.js';
import type { ImportedProfile, ProfileLocation } from './types.js';
import {
  getLocationSunStatus,
  getProfileSunStatuses,
} from './status.js';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

const equinoxNoon = getSunState(new Date('2024-03-20T12:00:00Z'));

const greenwich: ProfileLocation = {
  name: 'Greenwich',
  lat: 0,
  lon: 0,
};
const oppositeSide: ProfileLocation = {
  name: 'Opposite side',
  lat: 0,
  lon: 180,
};
const terminator: ProfileLocation = {
  name: 'Near terminator',
  lat: 0,
  lon: 90,
};

const greenwichStatus = getLocationSunStatus(greenwich, equinoxNoon);
assertEqual(greenwichStatus.kind, 'day', 'Greenwich noon status');
assertEqual(greenwichStatus.label, 'Day side (likely active)', 'day label');
assert(greenwichStatus.sunAltitudeDeg > 6, 'day status should have positive solar altitude');

const nightStatus = getLocationSunStatus(oppositeSide, equinoxNoon);
assertEqual(nightStatus.kind, 'night', 'antipode status');
assertEqual(nightStatus.label, 'Night side (likely sleeping)', 'night label');
assert(nightStatus.sunAltitudeDeg < -6, 'night status should have negative solar altitude');

const twilightStatus = getLocationSunStatus(terminator, equinoxNoon);
assertEqual(twilightStatus.kind, 'twilight', 'terminator status');
assertEqual(twilightStatus.label, 'Twilight/transition', 'twilight label');

const friend: ImportedProfile = {
  id: 'friend-italy',
  displayName: 'Mira',
  source: 'manual',
  importedAt: Date.parse('2026-07-08T00:00:00Z'),
  locations: [
    { name: 'Home-ish', lat: 45.46, lon: 9.19, note: 'City-level only' },
    { name: 'Trip', lat: 0, lon: 180 },
  ],
};

const profileStatuses = getProfileSunStatuses(friend, equinoxNoon);
assertEqual(profileStatuses.length, 2, 'profile status count');
assertEqual(profileStatuses[0].profileId, 'friend-italy', 'profile id copied');
assertEqual(profileStatuses[0].displayName, 'Mira', 'display name copied');
assertEqual(profileStatuses[0].location.name, 'Home-ish', 'location copied');
assertEqual(profileStatuses[1].status.kind, 'night', 'second location status');

try {
  getLocationSunStatus({ name: 'Bad lat', lat: 91, lon: 0 }, equinoxNoon);
  throw new Error('invalid latitude should throw');
} catch (error) {
  assert(
    error instanceof Error && error.message.includes('latitude'),
    'invalid latitude should explain the bad coordinate'
  );
}

console.log('friend status tests passed');
