// CHANGED: Define the Tauri app-data settings adapter contract before wiring.
// WHY: Phase 4 settings.json should be durable without coupling tests to a live Tauri runtime.

import type { SettingsStorageAdapter } from './settings-store.js';
import {
  SETTINGS_FILE_NAME,
  createTauriSettingsStorageAdapter,
  createTauriSettingsStore,
  isMissingFileError,
} from './tauri-settings-storage.js';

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
const adapter: SettingsStorageAdapter = createTauriSettingsStorageAdapter(fakeFs);

assertEqual(await adapter.readText(), null, 'missing settings.json should read as null');
assertEqual(fakeFs.readCalls[0].path, SETTINGS_FILE_NAME, 'read path');
assert(
  JSON.stringify(fakeFs.readCalls[0].options).includes('AppData'),
  'read should be scoped to app data'
);

await adapter.writeText('{"autoRotate":true}\n');
assertEqual(fakeFs.mkdirCalls.length, 1, 'write should ensure app data dir once');
assertEqual(fakeFs.mkdirCalls[0].path, '', 'mkdir path should target the app data root');
assert(
  JSON.stringify(fakeFs.mkdirCalls[0].options).includes('"recursive":true'),
  'mkdir should be recursive'
);
assertEqual(fakeFs.writeCalls[0].path, SETTINGS_FILE_NAME, 'write path');
assert(
  JSON.stringify(fakeFs.writeCalls[0].options).includes('AppData'),
  'write should be scoped to app data'
);

const store = createTauriSettingsStore(fakeFs);
const defaults = await store.load();
assertEqual(defaults.autoRotate, true, 'missing file load should yield default autoRotate');
assertEqual(defaults.alwaysOnTop, false, 'missing file load should yield default alwaysOnTop');
assertEqual(fakeFs.writeCalls.length, 1, 'missing settings.json should be seeded on first load');
assertEqual(fakeFs.writeCalls[0].path, SETTINGS_FILE_NAME, 'seed write path');

assert(
  isMissingFileError(new Error('The system cannot find the file specified')),
  'Windows cannot-find-file should count as missing'
);
assert(
  isMissingFileError({ message: 'failed to read text file: not found' }),
  'object-shaped missing errors should count as missing'
);
assert(
  !isMissingFileError(new Error('permission denied')),
  'permission errors must not look like missing files'
);

console.log('tauri-settings-storage tests passed');
