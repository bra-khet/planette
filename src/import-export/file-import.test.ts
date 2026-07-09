// CHANGED: Define the Phase 3 file/QR image channel adapter before implementation.
// WHY: File imports must normalize through importProfile() and ProfilesStateController.addImportedProfile().

import { ProfilesStore, type ProfilesStorageAdapter } from '../friends/profiles-store.js';
import type { MyProfile } from '../friends/types.js';
import { ProfilesStateController } from '../state/store.js';
import {
  ProfileFileImportError,
  importProfileFile,
  readProfileFilePayload,
} from './file-import.js';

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

async function captureFileImportError(action: Promise<unknown>): Promise<ProfileFileImportError> {
  try {
    await action;
  } catch (error) {
    assert(
      error instanceof ProfileFileImportError,
      `expected ProfileFileImportError, got ${error instanceof Error ? error.message : String(error)}`
    );

    return error as ProfileFileImportError;
  }

  throw new Error('expected file import to reject');
}

const now = () => Date.parse('2026-07-09T14:00:00Z');
const myProfile: MyProfile = {
  displayName: 'Robin',
  locations: [{ name: 'Home-ish', lat: 41.88, lon: -87.63 }],
};
const adapter = new MemoryStorageAdapter(JSON.stringify({ myProfile, imported: [] }));
const controller = new ProfilesStateController(new ProfilesStore(adapter), now);
await controller.load();

const textFile = new File([
  JSON.stringify({
    displayName: 'Sam',
    locations: [{ name: 'Lisbon-ish', lat: 38.72, lon: -9.14 }],
  }),
], 'sam-profile.json', { type: 'application/json' });

const textPayload = await readProfileFilePayload(textFile);
assertEqual(textPayload.source, 'json', 'json file source');
assert(textPayload.text.includes('Lisbon-ish'), 'json file payload text should be read');

const textImported = await importProfileFile(controller, textFile, { now });
assertEqual(textImported.source, 'json', 'json file should import with json provenance');
assertEqual(textImported.displayName, 'Sam', 'json file should normalize through importer');
assertEqual(
  controller.getSnapshot().document.imported.length,
  1,
  'json file should persist through state controller'
);

const qrPayload = JSON.stringify({
  displayName: 'Lee',
  locations: [{ name: 'Seoul-ish', lat: 37.56, lon: 126.97 }],
});
const imageFile = new File(['not-really-an-image'], 'lee-qr.png', { type: 'image/png' });

const qrFilePayload = await readProfileFilePayload(imageFile, {
  decodeQrImageText: async (file) => {
    assertEqual(file, imageFile, 'decoder should receive the original image file');
    return qrPayload;
  },
});
assertEqual(qrFilePayload.source, 'qr', 'image file source');
assertEqual(qrFilePayload.text, qrPayload, 'image file should use decoded QR text');

const imageImported = await importProfileFile(controller, imageFile, {
  now,
  decodeQrImageText: async () => qrPayload,
});
assertEqual(imageImported.source, 'qr', 'image QR file should import with qr provenance');
assertEqual(imageImported.displayName, 'Lee', 'image QR file should normalize through importer');
assertEqual(
  controller.getSnapshot().document.imported.length,
  2,
  'image QR file should persist through state controller'
);

const svgFile = new File(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], 'lee-qr.svg', {
  type: 'image/svg+xml',
});

const svgFilePayload = await readProfileFilePayload(svgFile, {
  decodeQrImageText: async () => qrPayload,
});
assertEqual(svgFilePayload.source, 'qr', 'svg file source');

const unsupportedError = await captureFileImportError(
  readProfileFilePayload(new File(['x'], 'profile.pdf', { type: 'application/pdf' }))
);
assertEqual(unsupportedError.code, 'unsupported-file', 'unsupported file code');

console.log('file import tests passed');
