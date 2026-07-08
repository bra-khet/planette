// CHANGED: Define Phase 1 expectations for the pure sun-position module.
// WHY: The sun calculator is the shared source for globe lighting and future friend status.

import {
  getSubsolarPoint,
  getSunState,
  latLonToUnitVector,
} from './sun-position.js';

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

function assertBetween(actual: number, min: number, max: number, label: string) {
  assert(
    actual >= min && actual <= max,
    `${label}: expected ${actual} to be between ${min} and ${max}`
  );
}

function vectorLength(vector: { x: number; y: number; z: number }) {
  return Math.hypot(vector.x, vector.y, vector.z);
}

const marchEquinox = getSunState(new Date('2024-03-20T03:06:00Z'));
assert(
  Math.abs(marchEquinox.subsolar.lat) < 0.7,
  `March equinox latitude should be near the equator, got ${marchEquinox.subsolar.lat}`
);
assertBetween(marchEquinox.subsolar.lon, -180, 180, 'March equinox longitude');
assert(
  Math.abs(vectorLength(marchEquinox.direction) - 1) < 1e-9,
  'Sun direction should be a unit vector'
);

const juneSolstice = getSubsolarPoint(new Date('2024-06-20T20:51:00Z'));
assertBetween(juneSolstice.lat, 23.0, 23.6, 'June solstice latitude');

const decemberSolstice = getSubsolarPoint(new Date('2024-12-21T09:20:00Z'));
assertBetween(decemberSolstice.lat, -23.6, -23.0, 'December solstice latitude');

const greenwichNoon = getSubsolarPoint(new Date('2024-03-20T12:00:00Z'));
assert(
  Math.abs(greenwichNoon.lon) < 5,
  `UTC noon near equinox should be close to Greenwich, got ${greenwichNoon.lon}`
);

const originalDate = new Date('2024-06-20T20:51:00Z');
getSunState(originalDate);
assertEqual(
  originalDate.toISOString(),
  '2024-06-20T20:51:00.000Z',
  'getSunState should not mutate the input Date'
);

const greenwichVector = latLonToUnitVector(0, 0);
assertEqual(greenwichVector.x, 0, 'Greenwich vector x');
assertEqual(greenwichVector.y, 0, 'Greenwich vector y');
assertEqual(greenwichVector.z, 1, 'Greenwich vector z');

console.log('sun-position tests passed');
