// CHANGED: Define the Phase 4 settings persistence contract before UI wiring.
// WHY: settings.json needs a tested single-writer seam for auto-rotate and window prefs.

import {
  SettingsStore,
  createDefaultAppSettings,
  effectiveAutoRotateSpeed,
  type AppSettings,
  type SettingsStorageAdapter,
} from './settings-store.js';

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

function assertDeepEqual(actual: unknown, expected: unknown, label: string) {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);

  if (actualJson !== expectedJson) {
    throw new Error(`${label}: expected ${expectedJson}, got ${actualJson}`);
  }
}

class MemoryStorageAdapter implements SettingsStorageAdapter {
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

const fixture: AppSettings = {
  autoRotate: false,
  autoRotateSpeed: 0.0025,
  sunUpdateIntervalMs: 2_000,
  alwaysOnTop: true,
};

const emptyAdapter = new MemoryStorageAdapter(null);
const emptyStore = new SettingsStore(emptyAdapter);
assertDeepEqual(
  await emptyStore.load(),
  createDefaultAppSettings(),
  'missing settings.json should return defaults'
);
assertEqual(emptyAdapter.writes.length, 1, 'missing settings.json should seed a defaults file');
assert(
  emptyAdapter.writes[0].includes('"autoRotate": true'),
  'seeded settings.json should include default autoRotate'
);

const blankAdapter = new MemoryStorageAdapter('   ');
const blankStore = new SettingsStore(blankAdapter);
assertDeepEqual(
  await blankStore.load(),
  createDefaultAppSettings(),
  'blank settings.json should return defaults'
);
assertEqual(blankAdapter.writes.length, 1, 'blank settings.json should seed defaults');

const partialStore = new SettingsStore(
  new MemoryStorageAdapter(JSON.stringify({ alwaysOnTop: true }))
);
assertDeepEqual(
  await partialStore.load(),
  {
    ...createDefaultAppSettings(),
    alwaysOnTop: true,
  },
  'partial settings should merge defaults for missing keys'
);

const roundTripAdapter = new MemoryStorageAdapter(null);
const roundTripStore = new SettingsStore(roundTripAdapter);
const saved = await roundTripStore.save(fixture);
assertDeepEqual(saved, fixture, 'save should return normalized settings');
assertEqual(roundTripAdapter.writes.length, 1, 'save writes once');
assert(roundTripAdapter.writes[0].endsWith('\n'), 'saved JSON should end with a newline');

const loadedRoundTrip = await new SettingsStore(
  new MemoryStorageAdapter(roundTripAdapter.writes[0])
).load();
assertDeepEqual(loadedRoundTrip, fixture, 'save/load should round-trip settings');

const updateAdapter = new MemoryStorageAdapter(JSON.stringify(fixture));
const updateStore = new SettingsStore(updateAdapter);
const updated = await updateStore.update({ autoRotate: true, autoRotateSpeed: 0.001 });
assertEqual(updated.autoRotate, true, 'update should change autoRotate');
assertEqual(updated.autoRotateSpeed, 0.001, 'update should change autoRotateSpeed');
assertEqual(updated.alwaysOnTop, true, 'update should preserve untouched keys');
assertEqual(updateAdapter.writes.length, 1, 'update should persist once');

try {
  await new SettingsStore(new MemoryStorageAdapter('{not-json')).load();
  throw new Error('corrupt settings should have thrown');
} catch (error) {
  assert(
    error instanceof Error && error.message.includes('Could not parse settings.json'),
    'corrupt JSON should throw a clear parse error'
  );
}

try {
  await new SettingsStore(
    new MemoryStorageAdapter(JSON.stringify({ autoRotateSpeed: 99 }))
  ).load();
  throw new Error('out-of-range speed should have thrown');
} catch (error) {
  assert(
    error instanceof Error && error.message.includes('autoRotateSpeed'),
    'out-of-range autoRotateSpeed should name the field'
  );
}

assertEqual(
  effectiveAutoRotateSpeed({ autoRotate: true, autoRotateSpeed: 0.0018 }),
  0.0018,
  'enabled auto-rotate should use configured speed'
);
assertEqual(
  effectiveAutoRotateSpeed({ autoRotate: false, autoRotateSpeed: 0.0018 }),
  0,
  'disabled auto-rotate should contribute zero speed'
);

console.log('settings-store tests passed');
