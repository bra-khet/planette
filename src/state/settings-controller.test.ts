// CHANGED: Cover SettingsStateController load/update subscription behavior.
// WHY: Profile panel and globe prefs need a tested write-through path independent of Tauri.

import { SettingsStore, type SettingsStorageAdapter } from '../settings/settings-store.js';
import { SettingsStateController } from './settings-controller.js';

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

class MemoryStorageAdapter implements SettingsStorageAdapter {
  constructor(private text: string | null) {}

  async readText(): Promise<string | null> {
    return this.text;
  }

  async writeText(value: string): Promise<void> {
    this.text = value;
  }
}

const adapter = new MemoryStorageAdapter(null);
const controller = new SettingsStateController(new SettingsStore(adapter));

const snapshots: string[] = [];
const unsubscribe = controller.subscribe((snapshot) => {
  snapshots.push(`${snapshot.status}:${snapshot.settings.alwaysOnTop}`);
});

assertEqual(controller.getSnapshot().status, 'idle', 'initial status is idle');
assertEqual(controller.getSnapshot().settings.autoRotate, true, 'defaults autoRotate');

await controller.load();
assertEqual(controller.getSnapshot().status, 'ready', 'load becomes ready');
assertEqual(controller.getSnapshot().settings.alwaysOnTop, false, 'default alwaysOnTop');

await controller.update({ alwaysOnTop: true, autoRotate: false });
assertEqual(controller.getSnapshot().settings.alwaysOnTop, true, 'update alwaysOnTop');
assertEqual(controller.getSnapshot().settings.autoRotate, false, 'update autoRotate');
assertEqual(controller.getSnapshot().status, 'ready', 'update ends ready');

const reloaded = await new SettingsStateController(new SettingsStore(adapter)).load();
assertEqual(reloaded.alwaysOnTop, true, 'persisted alwaysOnTop survives reload');
assertEqual(reloaded.autoRotate, false, 'persisted autoRotate survives reload');

assert(snapshots.length >= 3, 'subscribe should observe status transitions');
unsubscribe();

console.log('settings-controller tests passed');
