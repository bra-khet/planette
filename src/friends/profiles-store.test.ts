// CHANGED: Define the Phase 2 profile persistence contract before implementation.
// WHY: ProfilesStore is the single-writer seam for local friend data and needs test-first coverage.

import type { ImportedProfile, MyProfile } from './types.js';
import {
  ProfilesStore,
  createEmptyProfilesDocument,
  type ProfilesDocument,
  type ProfilesStorageAdapter,
} from './profiles-store.js';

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

function assertDeepEqual(actual: unknown, expected: unknown, label: string) {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);

  if (actualJson !== expectedJson) {
    throw new Error(`${label}: expected ${expectedJson}, got ${actualJson}`);
  }
}

class MemoryStorageAdapter implements ProfilesStorageAdapter {
  writes: string[] = [];

  constructor(private text: string | null) {}

  async readText(): Promise<string | null> {
    return this.text;
  }

  async writeText(value: string): Promise<void> {
    this.text = value;
    this.writes.push(value);
  }
}

const myProfile: MyProfile = {
  displayName: 'Robin',
  locations: [
    { name: 'Home-ish', lat: 41.88, lon: -87.63, note: 'City-level only' },
  ],
  avatarIcon: 'planet',
  exportedAt: Date.parse('2026-07-08T12:00:00Z'),
};

const friend: ImportedProfile = {
  id: 'friend-mira',
  displayName: 'Mira',
  locations: [{ name: 'Milan-ish', lat: 45.46, lon: 9.19 }],
  source: 'manual',
  importedAt: Date.parse('2026-07-08T12:05:00Z'),
};

const updatedFriend: ImportedProfile = {
  ...friend,
  displayName: 'Mira Updated',
  locations: [{ name: 'Rome-ish', lat: 41.9, lon: 12.5 }],
};

const documentFixture: ProfilesDocument = {
  myProfile,
  imported: [friend],
};

const emptyStore = new ProfilesStore(new MemoryStorageAdapter(null));
assertDeepEqual(
  await emptyStore.load(),
  createEmptyProfilesDocument(),
  'missing profiles.json should return an empty document'
);

const roundTripAdapter = new MemoryStorageAdapter(null);
const roundTripStore = new ProfilesStore(roundTripAdapter);
await roundTripStore.save(documentFixture);
assertEqual(roundTripAdapter.writes.length, 1, 'save writes once');
assert(roundTripAdapter.writes[0].endsWith('\n'), 'saved JSON should end with a newline');

const loadedRoundTrip = await new ProfilesStore(
  new MemoryStorageAdapter(roundTripAdapter.writes[0])
).load();
assertDeepEqual(loadedRoundTrip, documentFixture, 'save/load should round-trip profiles');

const upsertAdapter = new MemoryStorageAdapter(JSON.stringify(documentFixture));
const upsertStore = new ProfilesStore(upsertAdapter);
const upserted = await upsertStore.upsertImported(updatedFriend);
assertEqual(upserted.imported.length, 1, 'upsert should replace matching id');
assertDeepEqual(upserted.myProfile, myProfile, 'upsert should preserve my profile');
assertDeepEqual(upserted.imported[0], updatedFriend, 'upsert should keep latest profile data');
assertEqual(upsertAdapter.writes.length, 1, 'upsert should persist the updated document');

const malformedStore = new ProfilesStore(new MemoryStorageAdapter('{not-json'));
try {
  await malformedStore.load();
  throw new Error('malformed JSON should throw');
} catch (error) {
  assert(
    error instanceof Error && error.message.includes('profiles.json'),
    'malformed JSON errors should name profiles.json'
  );
}

console.log('profiles store tests passed');
