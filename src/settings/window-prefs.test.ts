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

console.log('window-prefs tests passed');
