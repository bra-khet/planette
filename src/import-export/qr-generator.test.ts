// CHANGED: Define the QR export payload contract before implementation.
// WHY: Phase 3 QR styling needs a compact MyProfile payload that the existing importer accepts.

import { importProfile } from './importer.js';
import {
  ProfileExportError,
  createProfileExportPayload,
} from './qr-generator.js';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function captureExportError(action: () => unknown): ProfileExportError {
  try {
    action();
  } catch (error) {
    assert(
      error instanceof ProfileExportError,
      `expected ProfileExportError, got ${error instanceof Error ? error.message : String(error)}`
    );

    return error as ProfileExportError;
  }

  throw new Error('expected createProfileExportPayload to reject');
}

const exportNow = () => Date.parse('2026-07-08T19:00:00Z');
const importNow = () => Date.parse('2026-07-08T19:05:00Z');

const sourceProfile = {
  displayName: '  Robin  ',
  locations: [
    {
      name: '  Home-ish  ',
      lat: 41.88,
      lon: -87.63,
      note: '  City-level only  ',
    },
  ],
  avatarIcon: ' planet ',
};

const payload = createProfileExportPayload(sourceProfile, { now: exportNow });
assert(!payload.includes('\n'), 'QR payload should be single-line JSON');
assert(!payload.includes('  '), 'QR payload should be compact JSON');

const parsedPayload = JSON.parse(payload);
assertEqual(parsedPayload.displayName, 'Robin', 'payload display name should be trimmed');
assertEqual(parsedPayload.locations[0].name, 'Home-ish', 'payload location name should be trimmed');
assertEqual(parsedPayload.locations[0].note, 'City-level only', 'payload note should be trimmed');
assertEqual(parsedPayload.avatarIcon, 'planet', 'payload avatar icon should be trimmed');
assertEqual(parsedPayload.exportedAt, exportNow(), 'payload exportedAt should use injected clock');

const importedFromQr = await importProfile(payload, 'qr', { now: importNow });
assertEqual(importedFromQr.displayName, 'Robin', 'QR payload should import display name');
assertEqual(importedFromQr.locations.length, 1, 'QR payload should import locations');
assertEqual(importedFromQr.source, 'qr', 'QR import source should come from importer call');
assertEqual(importedFromQr.importedAt, importNow(), 'QR import time should come from importer call');
assertEqual(importedFromQr.exportedAt, exportNow(), 'QR payload exportedAt should survive import');

assertEqual(sourceProfile.displayName, '  Robin  ', 'export should not mutate display name');
assertEqual(sourceProfile.locations[0].name, '  Home-ish  ', 'export should not mutate locations');

const emptyLocationsError = captureExportError(() =>
  createProfileExportPayload({ displayName: 'No Place', locations: [] }, { now: exportNow })
);
assertEqual(emptyLocationsError.code, 'invalid-profile', 'empty locations export code');
assert(
  emptyLocationsError.message.includes('profile.locations must include at least one location'),
  'empty locations export error should name the field'
);

const invalidClockError = captureExportError(() =>
  createProfileExportPayload(
    {
      displayName: 'Robin',
      locations: [{ name: 'Home-ish', lat: 41.88, lon: -87.63 }],
    },
    { now: () => Number.NaN }
  )
);
assertEqual(invalidClockError.code, 'invalid-profile', 'invalid clock export code');
assert(
  invalidClockError.message.includes('exportedAt clock must return a finite number'),
  'invalid clock export error should be explicit'
);

console.log('qr generator tests passed');
