// CHANGED: Define the Phase 3 clipboard image import adapter before implementation.
// WHY: Clipboard QR images must normalize through importProfile() and ProfilesStateController.addImportedProfile().

import { ProfilesStore, type ProfilesStorageAdapter } from '../friends/profiles-store.js';
import type { MyProfile } from '../friends/types.js';
import { ProfilesStateController } from '../state/store.js';
import {
  ProfileClipboardImportError,
  importProfileClipboardImage,
  readClipboardProfileImagePayload,
  type ClipboardItemLike,
} from './clipboard.js';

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

async function captureClipboardImportError(
  action: Promise<unknown>
): Promise<ProfileClipboardImportError> {
  try {
    await action;
  } catch (error) {
    assert(
      error instanceof ProfileClipboardImportError,
      `expected ProfileClipboardImportError, got ${error instanceof Error ? error.message : String(error)}`
    );

    return error as ProfileClipboardImportError;
  }

  throw new Error('expected clipboard import to reject');
}

const now = () => Date.parse('2026-07-09T16:30:00Z');
const myProfile: MyProfile = {
  displayName: 'Robin',
  locations: [{ name: 'Home-ish', lat: 41.88, lon: -87.63 }],
};
const adapter = new MemoryStorageAdapter(JSON.stringify({ myProfile, imported: [] }));
const controller = new ProfilesStateController(new ProfilesStore(adapter), now);
await controller.load();

const qrPayload = JSON.stringify({
  displayName: 'Nina',
  locations: [{ name: 'Berlin-ish', lat: 52.52, lon: 13.4 }],
});
const clipboardImage = new Blob(['not-really-an-image'], { type: 'image/png' });
const clipboardItem: ClipboardItemLike = {
  types: ['text/plain', 'image/png'],
  async getType(type) {
    assertEqual(type, 'image/png', 'clipboard reader should request the image type');
    return clipboardImage;
  },
};

const clipboardPayload = await readClipboardProfileImagePayload({
  readClipboardItems: async () => [clipboardItem],
  decodeQrImageText: async (file) => {
    assertEqual(file, clipboardImage, 'decoder should receive the clipboard image blob');
    return qrPayload;
  },
});
assertEqual(clipboardPayload.source, 'qr', 'clipboard image source');
assertEqual(clipboardPayload.text, qrPayload, 'clipboard image should decode QR payload text');

const imported = await importProfileClipboardImage(controller, {
  now,
  readClipboardItems: async () => [clipboardItem],
  decodeQrImageText: async () => qrPayload,
});
assertEqual(imported.source, 'qr', 'clipboard QR image should import with QR provenance');
assertEqual(imported.displayName, 'Nina', 'clipboard QR image should normalize through importer');
assertEqual(
  controller.getSnapshot().document.imported.length,
  1,
  'clipboard QR image should persist through state controller'
);

const missingImageError = await captureClipboardImportError(
  readClipboardProfileImagePayload({
    readClipboardItems: async () => [
      {
        types: ['text/plain'],
        async getType() {
          return new Blob(['plain'], { type: 'text/plain' });
        },
      },
    ],
  })
);
assertEqual(missingImageError.code, 'clipboard-image-not-found', 'missing clipboard image code');

const emptyClipboardError = await captureClipboardImportError(
  readClipboardProfileImagePayload({ readClipboardItems: async () => [] })
);
assertEqual(emptyClipboardError.code, 'clipboard-empty', 'empty clipboard code');

console.log('clipboard import tests passed');
