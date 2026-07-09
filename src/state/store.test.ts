// CHANGED: Define the Phase 2 profile UI state bridge before implementation.
// WHY: My Profile editing and manual friend entry must persist through ProfilesStore, not direct fs access.

import { ProfilesStore, type ProfilesStorageAdapter } from '../friends/profiles-store.js';
import type { ImportedProfile, MyProfile } from '../friends/types.js';
import { importProfile } from '../import-export/importer.js';
import {
  ProfilesStateController,
  createManualImportedProfile,
} from './store.js';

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

const now = () => Date.parse('2026-07-08T15:30:00Z');

const initialMyProfile: MyProfile = {
  displayName: 'Robin',
  locations: [{ name: 'Home-ish', lat: 41.88, lon: -87.63 }],
};

const initialFriend: ImportedProfile = {
  id: 'friend-existing',
  displayName: 'Existing Friend',
  locations: [{ name: 'Somewhere', lat: 10, lon: 20 }],
  source: 'manual',
  importedAt: Date.parse('2026-07-08T10:00:00Z'),
};

const adapter = new MemoryStorageAdapter(JSON.stringify({
  myProfile: initialMyProfile,
  imported: [initialFriend],
}));
const controller = new ProfilesStateController(new ProfilesStore(adapter), now);

const snapshots: string[] = [];
const unsubscribe = controller.subscribe((snapshot) => {
  snapshots.push(snapshot.status);
});

const loaded = await controller.load();
assertEqual(loaded.myProfile.displayName, 'Robin', 'load should expose my profile');
assertEqual(loaded.imported.length, 1, 'load should expose imported friends');
assert(snapshots.includes('loading'), 'load should notify loading status');
assert(snapshots.includes('ready'), 'load should notify ready status');

const savedProfile = await controller.saveMyProfile({
  displayName: 'Robin Updated',
  locations: [{ name: 'Desk', lat: 40, lon: -70 }],
});
assertEqual(savedProfile.myProfile.displayName, 'Robin Updated', 'save should update display name');
assertEqual(savedProfile.imported.length, 1, 'save should preserve imported friends');

const withNewLocation = await controller.addMyLocation({
  name: 'Family',
  lat: 45.5,
  lon: -122.6,
});
assertEqual(withNewLocation.myProfile.locations.length, 2, 'add location should append to my profile');
assertEqual(withNewLocation.myProfile.locations[1].name, 'Family', 'added location name');

const emptyNameAdapter = new MemoryStorageAdapter(
  JSON.stringify({
    myProfile: { displayName: '', locations: [] },
    imported: [],
  })
);
const emptyNameController = new ProfilesStateController(new ProfilesStore(emptyNameAdapter), now);
await emptyNameController.load();

const withPendingName = await emptyNameController.addMyLocation(
  { name: 'Home-ish', lat: 41.88, lon: -87.63 },
  { pendingDisplayName: '  Robin  ' }
);
assertEqual(
  withPendingName.myProfile.displayName,
  'Robin',
  'pending display name should persist when adding a place'
);
assertEqual(withPendingName.myProfile.locations.length, 1, 'pending name save should still add the place');

const addedFriend = await controller.addManualFriend({
  displayName: 'Mira',
  lat: 45.46,
  lon: 9.19,
  locationName: 'Milan-ish',
});
assertEqual(addedFriend.source, 'manual', 'manual friend source');
assertEqual(addedFriend.importedAt, now(), 'manual friend timestamp');
assertEqual(addedFriend.locations[0].name, 'Milan-ish', 'manual friend location name');

const snapshot = controller.getSnapshot();
assertEqual(snapshot.document.imported.length, 2, 'manual friend should persist in state');
assertEqual(snapshot.document.imported[1].displayName, 'Mira', 'manual friend display name');

const importedFromJson = await importProfile(
  JSON.stringify({
    displayName: 'Avery',
    locations: [{ name: 'Oslo-ish', lat: 59.91, lon: 10.75 }],
  }),
  'json',
  { now }
);
const addedImport = await controller.addImportedProfile(importedFromJson);
assertEqual(addedImport.id, importedFromJson.id, 'imported profile id should pass through state');
assertEqual(addedImport.source, 'json', 'imported profile source should pass through state');
assertEqual(
  controller.getSnapshot().document.imported.length,
  3,
  'imported profile should be appended through state'
);
assertEqual(
  controller.getSnapshot().document.imported[2].displayName,
  'Avery',
  'imported profile should persist in state'
);

await controller.addImportedProfile({
  ...importedFromJson,
  lastSeen: now() + 1,
});
assertEqual(
  controller.getSnapshot().document.imported.length,
  3,
  'same imported profile id should replace instead of duplicating'
);
assertEqual(
  controller.getSnapshot().document.imported[2].lastSeen,
  now() + 1,
  'same imported profile id should keep latest metadata'
);

const manualProfile = createManualImportedProfile({
  displayName: '  Friend Name  ',
  lat: 1,
  lon: 2,
}, now);
assertEqual(manualProfile.id, `manual-${now()}-friend-name`, 'manual id should be stable');
assertEqual(manualProfile.locations[0].name, 'Approximate location', 'default manual location name');

try {
  await controller.addManualFriend({ displayName: 'Bad Lat', lat: 120, lon: 0 });
  throw new Error('invalid manual latitude should throw');
} catch (error) {
  assert(
    error instanceof Error && error.message.includes('Latitude'),
    'invalid manual latitude should explain the bad coordinate'
  );
}

unsubscribe();
console.log('profile state tests passed');
