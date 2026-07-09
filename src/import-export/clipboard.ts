// CHANGED: Add a Phase 3 clipboard image import channel adapter.
// WHY: Clipboard QR images should decode into the existing importer/state bridge without storage or globe coupling.

import type { ImportedProfile } from '../friends/types.js';
import type { ProfilesStateController } from '../state/store.js';
import {
  importProfileFile,
  readProfileFilePayload,
  type ProfileFilePayload,
  type QrImageTextDecoder,
} from './file-import.js';

export type ProfileClipboardImportErrorCode =
  | 'clipboard-read-unavailable'
  | 'clipboard-empty'
  | 'clipboard-image-not-found';

export interface ClipboardItemLike {
  readonly types: readonly string[];
  getType(type: string): Promise<Blob>;
}

export type ClipboardItemsReader = () => Promise<readonly ClipboardItemLike[]>;

export interface ReadClipboardProfileImagePayloadOptions {
  readClipboardItems?: ClipboardItemsReader;
  decodeQrImageText?: QrImageTextDecoder;
}

export interface ImportProfileClipboardImageOptions
  extends ReadClipboardProfileImagePayloadOptions {
  now?: () => number;
}

export class ProfileClipboardImportError extends Error {
  constructor(
    readonly code: ProfileClipboardImportErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'ProfileClipboardImportError';
  }
}

export async function readClipboardProfileImagePayload(
  options: ReadClipboardProfileImagePayloadOptions = {}
): Promise<ProfileFilePayload> {
  const items = await (options.readClipboardItems ?? readBrowserClipboardItems)();

  if (items.length === 0) {
    throw new ProfileClipboardImportError(
      'clipboard-empty',
      'Clipboard is empty'
    );
  }

  for (const item of items) {
    const imageType = item.types.find((type) => type.toLowerCase().startsWith('image/'));
    if (!imageType) {
      continue;
    }

    const image = await item.getType(imageType);
    return readProfileFilePayload(image, {
      decodeQrImageText: options.decodeQrImageText,
    });
  }

  throw new ProfileClipboardImportError(
    'clipboard-image-not-found',
    'Copy a QR image to the clipboard first'
  );
}

export async function importProfileClipboardImage(
  controller: ProfilesStateController,
  options: ImportProfileClipboardImageOptions = {}
): Promise<ImportedProfile> {
  const image = await readFirstClipboardImage(options.readClipboardItems);

  return importProfileFile(controller, image, {
    now: options.now,
    decodeQrImageText: options.decodeQrImageText,
  });
}

async function readFirstClipboardImage(
  readClipboardItems: ClipboardItemsReader = readBrowserClipboardItems
): Promise<Blob> {
  const items = await readClipboardItems();

  if (items.length === 0) {
    throw new ProfileClipboardImportError(
      'clipboard-empty',
      'Clipboard is empty'
    );
  }

  for (const item of items) {
    const imageType = item.types.find((type) => type.toLowerCase().startsWith('image/'));
    if (!imageType) {
      continue;
    }

    return item.getType(imageType);
  }

  throw new ProfileClipboardImportError(
    'clipboard-image-not-found',
    'Copy a QR image to the clipboard first'
  );
}

async function readBrowserClipboardItems(): Promise<readonly ClipboardItemLike[]> {
  const clipboard = globalThis.navigator?.clipboard;
  if (!clipboard || typeof clipboard.read !== 'function') {
    throw new ProfileClipboardImportError(
      'clipboard-read-unavailable',
      'Clipboard image import is not available in this window'
    );
  }

  return clipboard.read();
}
