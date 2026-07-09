// CHANGED: Define the raw JSON import UI action before implementation.
// WHY: Pasted profile JSON must flow through importProfile() and ProfilesStateController.addImportedProfile().

import { ProfilesStore, type ProfilesStorageAdapter } from '../friends/profiles-store.js';
import type { MyProfile } from '../friends/types.js';
import { ProfilesStateController } from '../state/store.js';
import { importProfileText } from './import-actions.js';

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

class MemoryStorageAdapter implements ProfilesStorageAdapter {
  constructor(private text: string | null = null) {}

  async readText(): Promise<string | null> {
    return this.text;
  }

  async writeText(value: string): Promise<void> {
    this.text = value;
  }
}

const now = () => Date.parse('2026-07-08T20:00:00Z');
const myProfile: MyProfile = {
  displayName: 'Robin',
  locations: [{ name: 'Home-ish', lat: 41.88, lon: -87.63 }],
};
const adapter = new MemoryStorageAdapter(JSON.stringify({ myProfile, imported: [] }));
const controller = new ProfilesStateController(new ProfilesStore(adapter), now);
await controller.load();

const imported = await importProfileText(
  controller,
  JSON.stringify({
    displayName: '  Jordan  ',
    locations: [{ name: '  Raleigh-ish  ', lat: 35.78, lon: -78.64 }],
  }),
  { now }
);

assert(imported.id.startsWith('profile-'), 'text import should return a canonical profile id');
assertEqual(imported.source, 'paste', 'text import should default to paste provenance');
assertEqual(imported.importedAt, now(), 'text import should use the provided clock');
assertEqual(imported.displayName, 'Jordan', 'text import should normalize display name');
assertEqual(
  controller.getSnapshot().document.imported.length,
  1,
  'text import should persist through the state controller'
);
assertEqual(
  controller.getSnapshot().document.imported[0].id,
  imported.id,
  'persisted imported profile should match the returned profile'
);

const jsonImported = await importProfileText(
  controller,
  JSON.stringify({
    displayName: 'Casey',
    locations: [{ name: 'Vancouver-ish', lat: 49.28, lon: -123.12 }],
  }),
  { source: 'json', now }
);
assertEqual(jsonImported.source, 'json', 'text import should allow file/json provenance later');
assertEqual(
  controller.getSnapshot().document.imported.length,
  2,
  'second text import should append through the same state path'
);

console.log('import actions tests passed');
