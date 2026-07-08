// CHANGED: Define the Phase 3 importer schema gate before implementation.
// WHY: QR, paste, and file channels need one canonical ImportedProfile parser before UI/store wiring.

import type { ImportSource } from '../friends/types.js';
import {
  ProfileImportError,
  importProfile,
} from './importer.js';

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

async function captureImportError(action: Promise<unknown>): Promise<ProfileImportError> {
  try {
    await action;
  } catch (error) {
    assert(
      error instanceof ProfileImportError,
      `expected ProfileImportError, got ${error instanceof Error ? error.message : String(error)}`
    );

    return error as ProfileImportError;
  }

  throw new Error('expected importProfile to reject');
}

const now = () => Date.parse('2026-07-08T18:00:00Z');

const validProfileJson = JSON.stringify({
  displayName: '  Robin  ',
  locations: [
    {
      name: '  Home-ish  ',
      lat: 41.88,
      lon: -87.63,
      note: '  City-level only  ',
    },
  ],
  avatarIcon: 'planet',
  exportedAt: Date.parse('2026-07-08T17:55:00Z'),
});

const imported = await importProfile(validProfileJson, 'json', { now });
assert(imported.id.startsWith('profile-'), 'imported id should be content-derived');
assertEqual(imported.displayName, 'Robin', 'display name should be trimmed');
assertEqual(imported.locations.length, 1, 'import should preserve locations');
assertEqual(imported.locations[0].name, 'Home-ish', 'location name should be trimmed');
assertEqual(imported.locations[0].note, 'City-level only', 'location note should be trimmed');
assertEqual(imported.source, 'json', 'source should come from the import channel');
assertEqual(imported.importedAt, now(), 'import timestamp should come from injected clock');
assertEqual(imported.avatarIcon, 'planet', 'avatar icon should round-trip');
assertEqual(
  imported.exportedAt,
  Date.parse('2026-07-08T17:55:00Z'),
  'export timestamp should round-trip'
);

const reorderedProfile = `{
  "locations": [
    { "lon": 9.19, "lat": 45.46, "name": "Milan-ish" }
  ],
  "displayName": "Mira"
}`;
const compactProfile = '{"displayName":"Mira","locations":[{"name":"Milan-ish","lat":45.46,"lon":9.19}]}';
const fromJson = await importProfile(reorderedProfile, 'json', { now });
const fromPaste = await importProfile(compactProfile, 'paste', { now: () => now() + 1 });
assertEqual(fromJson.id, fromPaste.id, 'equivalent payloads should produce the same id');
assertEqual(fromPaste.source, 'paste', 'id should not pin the source channel');
assertEqual(fromPaste.importedAt, now() + 1, 'id should not pin the import timestamp');

const spoofedProfile = await importProfile(
  JSON.stringify({
    id: 'attacker-controlled',
    source: 'manual',
    importedAt: 1,
    displayName: 'Mira',
    locations: [{ name: 'Milan-ish', lat: 45.46, lon: 9.19 }],
  }),
  'qr',
  { now }
);
assert(spoofedProfile.id !== 'attacker-controlled', 'payload id should be ignored');
assertEqual(spoofedProfile.source, 'qr', 'payload source should be ignored');
assertEqual(spoofedProfile.importedAt, now(), 'payload importedAt should be ignored');

const corruptJsonError = await captureImportError(importProfile('{not-json', 'json', { now }));
assertEqual(corruptJsonError.code, 'invalid-json', 'corrupt JSON error code');
assert(
  corruptJsonError.message.includes('raw profile JSON'),
  'corrupt JSON error should name the import payload'
);

const invalidCoordinateError = await captureImportError(
  importProfile(
    JSON.stringify({
      displayName: 'Bad Lat',
      locations: [{ name: 'Somewhere', lat: 120, lon: 0 }],
    }),
    'json',
    { now }
  )
);
assertEqual(invalidCoordinateError.code, 'invalid-profile', 'invalid coordinate code');
assert(
  invalidCoordinateError.message.includes('profile.locations[0].lat'),
  'invalid coordinate error should point to the bad field'
);

const emptyLocationsError = await captureImportError(
  importProfile(JSON.stringify({ displayName: 'No Place', locations: [] }), 'json', { now })
);
assertEqual(emptyLocationsError.code, 'invalid-profile', 'empty locations code');
assert(
  emptyLocationsError.message.includes('profile.locations must include at least one location'),
  'empty locations should be explicit'
);

const invalidSourceError = await captureImportError(
  importProfile(validProfileJson, 'email' as ImportSource, { now })
);
assertEqual(invalidSourceError.code, 'invalid-source', 'invalid source code');

console.log('importer tests passed');
