// CHANGED: Add a Phase 3 file import channel adapter for JSON/text and QR image files.
// WHY: File-based sharing should decode peer artifacts, then reuse importProfile() and the state-store bridge.

import * as jsQRModule from 'jsqr';
import type { Options as JsQrOptions, QRCode } from 'jsqr';
import type { ImportedProfile, ImportSource } from '../friends/types.js';
import type { ProfilesStateController } from '../state/store.js';
import { importProfileText, type ImportProfileTextOptions } from './import-actions.js';

export type ProfileFileImportErrorCode =
  | 'unsupported-file'
  | 'qr-decode-unavailable'
  | 'qr-not-found';

export interface ProfileImportFile {
  name?: string;
  type?: string;
  text(): Promise<string>;
}

export interface ProfileFilePayload {
  text: string;
  source: Extract<ImportSource, 'json' | 'qr'>;
}

export type QrImageTextDecoder = (file: ProfileImportFile) => Promise<string>;

export interface ReadProfileFilePayloadOptions {
  decodeQrImageText?: QrImageTextDecoder;
}

export interface ImportProfileFileOptions
  extends ImportProfileTextOptions,
    ReadProfileFilePayloadOptions {}

export class ProfileFileImportError extends Error {
  constructor(
    readonly code: ProfileFileImportErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'ProfileFileImportError';
  }
}

type JsQrFunction = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  providedOptions?: JsQrOptions
) => QRCode | null;

const scanQrImageData = (
  (jsQRModule as { default?: unknown }).default ?? jsQRModule
) as JsQrFunction;

export async function readProfileFilePayload(
  file: ProfileImportFile,
  options: ReadProfileFilePayloadOptions = {}
): Promise<ProfileFilePayload> {
  if (isTextProfileFile(file)) {
    return {
      text: await file.text(),
      source: 'json',
    };
  }

  if (isImageProfileFile(file)) {
    return {
      text: await (options.decodeQrImageText ?? decodeQrImageTextFromFile)(file),
      source: 'qr',
    };
  }

  throw new ProfileFileImportError(
    'unsupported-file',
    'Choose a .json, .txt, or QR image file'
  );
}

export async function importProfileFile(
  controller: ProfilesStateController,
  file: ProfileImportFile,
  options: ImportProfileFileOptions = {}
): Promise<ImportedProfile> {
  const payload = await readProfileFilePayload(file, options);

  return importProfileText(controller, payload.text, {
    now: options.now,
    source: payload.source,
  });
}

async function decodeQrImageTextFromFile(file: ProfileImportFile): Promise<string> {
  if (!(file instanceof Blob)) {
    throw new ProfileFileImportError(
      'qr-decode-unavailable',
      'QR image imports need a browser File or Blob'
    );
  }

  const imageData = await readImageData(file);
  // CHANGED: Share ImageData QR probing with continuous camera scan.
  // WHY: Camera loops need a cheap no-throw probe without PNG Blob re-encode each tick.
  const text = tryDecodeQrImageData(imageData);

  if (!text) {
    throw new ProfileFileImportError(
      'qr-not-found',
      'No QR profile was found in that image'
    );
  }

  return text;
}

export function tryDecodeQrImageData(imageData: ImageData): string | null {
  const result = scanQrImageData(imageData.data, imageData.width, imageData.height);
  return result?.data ? result.data : null;
}

async function readImageData(file: Blob): Promise<ImageData> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new ProfileFileImportError(
      'qr-decode-unavailable',
      'Could not prepare the QR image for decoding'
    );
  }

  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function isTextProfileFile(file: ProfileImportFile): boolean {
  const type = file.type?.toLowerCase() ?? '';
  const name = file.name?.toLowerCase() ?? '';

  return (
    type === 'application/json' ||
    type.startsWith('text/') ||
    name.endsWith('.json') ||
    name.endsWith('.txt')
  );
}

function isImageProfileFile(file: ProfileImportFile): boolean {
  const type = file.type?.toLowerCase() ?? '';
  const name = file.name?.toLowerCase() ?? '';

  return (
    type.startsWith('image/') ||
    name.endsWith('.png') ||
    name.endsWith('.jpg') ||
    name.endsWith('.jpeg') ||
    name.endsWith('.webp') ||
    name.endsWith('.svg')
  );
}
