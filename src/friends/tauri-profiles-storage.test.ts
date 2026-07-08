// CHANGED: Define the Tauri app-data profiles adapter contract before implementation.
// WHY: Phase 2 needs durable profiles.json wiring without coupling tests to a live Tauri runtime.

import type { ProfilesStorageAdapter } from './profiles-store.js';
import {
  PROFILES_FILE_NAME,
  createTauriProfilesStorageAdapter,
  createTauriProfilesStore,
} from './tauri-profiles-storage.js';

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

interface FileCall {
  path: string;
  options: unknown;
}

class FakeTauriFs {
  readonly baseDirectory = 'AppData';
  readonly mkdirCalls: FileCall[] = [];
  readonly readCalls: FileCall[] = [];
  readonly writeCalls: Array<FileCall & { contents: string }> = [];

  text: string | null = null;

  async mkdir(path: string, options: unknown): Promise<void> {
    this.mkdirCalls.push({ path, options });
  }

  async readTextFile(path: string, options: unknown): Promise<string> {
    this.readCalls.push({ path, options });

    if (this.text === null) {
      throw new Error('file not found');
    }

    return this.text;
  }

  async writeTextFile(path: string, contents: string, options: unknown): Promise<void> {
    this.writeCalls.push({ path, contents, options });
    this.text = contents;
  }
}

const fakeFs = new FakeTauriFs();
const adapter: ProfilesStorageAdapter = createTauriProfilesStorageAdapter(fakeFs);

assertEqual(await adapter.readText(), null, 'missing profiles.json should read as null');
assertEqual(fakeFs.readCalls[0].path, PROFILES_FILE_NAME, 'read path');
assert(
  JSON.stringify(fakeFs.readCalls[0].options).includes('AppData'),
  'read should be scoped to app data'
);

await adapter.writeText('{"myProfile":{"displayName":"","locations":[]},"imported":[]}\n');
assertEqual(fakeFs.mkdirCalls.length, 1, 'write should ensure app data dir once');
assertEqual(fakeFs.mkdirCalls[0].path, '', 'mkdir path should target the app data root');
assert(
  JSON.stringify(fakeFs.mkdirCalls[0].options).includes('"recursive":true'),
  'mkdir should be recursive'
);
assertEqual(fakeFs.writeCalls[0].path, PROFILES_FILE_NAME, 'write path');
assert(
  JSON.stringify(fakeFs.writeCalls[0].options).includes('AppData'),
  'write should be scoped to app data'
);

const store = createTauriProfilesStore(fakeFs);
assertEqual(
  (await store.load()).myProfile.displayName,
  '',
  'factory should create a ProfilesStore backed by the Tauri adapter'
);

console.log('tauri profiles storage tests passed');
