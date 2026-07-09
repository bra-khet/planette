// CHANGED: Cover always-on-top apply helper for settings wiring.
// WHY: Window prefs should no-op safely without Tauri and forward when an API is injected.

import { applyAlwaysOnTop } from './window-prefs.js';

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

const calls: boolean[] = [];

await applyAlwaysOnTop(true, null);
assertEqual(calls.length, 0, 'null window API should no-op');

await applyAlwaysOnTop(true, {
  setAlwaysOnTop: async (value) => {
    calls.push(value);
  },
});
await applyAlwaysOnTop(false, {
  setAlwaysOnTop: async (value) => {
    calls.push(value);
  },
});

assertEqual(calls.join(','), 'true,false', 'window API should receive both values');

let verified = false;
await applyAlwaysOnTop(true, {
  setAlwaysOnTop: async () => {},
  isAlwaysOnTop: async () => {
    verified = true;
    return true;
  },
});
assertEqual(verified, true, 'isAlwaysOnTop should verify when available');

try {
  await applyAlwaysOnTop(true, {
    setAlwaysOnTop: async () => {},
    isAlwaysOnTop: async () => false,
  });
  throw new Error('mismatched always-on-top should have thrown');
} catch (error) {
  assertEqual(
    error instanceof Error && error.message.includes('did not apply'),
    true,
    'verify failure should throw a clear error'
  );
}

console.log('window-prefs tests passed');
