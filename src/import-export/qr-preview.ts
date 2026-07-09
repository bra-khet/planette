// CHANGED: Add a styled QR preview wrapper around the payload generator.
// WHY: Phase 3 export UI needs real QR artifacts while keeping qr-code-styling details out of UI/state code.

import * as QRCodeStylingModule from 'qr-code-styling';

import type { MyProfile } from '../friends/types.js';
import {
  createProfileExportPayload,
  type CreateProfileExportPayloadOptions,
} from './qr-generator.js';

export const DEFAULT_PROFILE_QR_SIZE = 192;
export const MIN_PROFILE_QR_SIZE = 128;
export const MAX_PROFILE_QR_SIZE = 512;
export const PROFILE_QR_DOWNLOAD_FORMATS = ['svg', 'png'] as const;
const DEFAULT_PROFILE_QR_CENTER_ICON = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="18" fill="#0d2028"/>
  <circle cx="32" cy="32" r="20" fill="#85d2c7"/>
  <path d="M14 31c8 5 24 5 36 0" fill="none" stroke="#0d2028" stroke-width="4" stroke-linecap="round"/>
  <path d="M32 13c-6 8-6 30 0 38" fill="none" stroke="#0d2028" stroke-width="4" stroke-linecap="round"/>
  <path d="M22 17c11 5 20 15 21 29" fill="none" stroke="#f3d58b" stroke-width="4" stroke-linecap="round"/>
</svg>
`)}`;

export type ProfileQrDownloadFormat = typeof PROFILE_QR_DOWNLOAD_FORMATS[number];
export interface ProfileQrCode {
  append(container?: HTMLElement): void;
  download(downloadOptions?: {
    name?: string;
    extension?: ProfileQrDownloadFormat;
  }): Promise<void>;
  getRawData?(extension?: ProfileQrDownloadFormat | 'png' | 'svg'): Promise<Blob | null>;
}

export type ProfileQrPreviewErrorCode =
  | 'invalid-options'
  | 'clipboard-write-unavailable'
  | 'qr-image-unavailable';

export type ClipboardImageWriter = (image: Blob) => Promise<void>;

export interface ProfileQrPreviewOptions extends CreateProfileExportPayloadOptions {
  size?: number;
}

export interface ProfileQrCodeOptions {
  type: 'svg';
  shape: 'square';
  width: number;
  height: number;
  margin: number;
  data: string;
  image?: string;
  qrOptions: {
    typeNumber: 0;
    mode: 'Byte';
    errorCorrectionLevel: 'H';
  };
  imageOptions?: {
    saveAsBlob: boolean;
    hideBackgroundDots: boolean;
    imageSize: number;
    margin: number;
    crossOrigin: 'anonymous';
  };
  dotsOptions: {
    type: 'rounded';
    color: string;
  };
  cornersSquareOptions: {
    type: 'extra-rounded';
    color: string;
  };
  cornersDotOptions: {
    type: 'dot';
    color: string;
  };
  backgroundOptions: {
    round: number;
    color: string;
  };
}

export interface ProfileQrPreview {
  qrCode: ProfileQrCode;
  payload: string;
  options: ProfileQrCodeOptions;
}

export class ProfileQrPreviewError extends Error {
  constructor(
    readonly code: ProfileQrPreviewErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'ProfileQrPreviewError';
  }
}

interface QRCodeStylingConstructor {
  new(options?: Partial<ProfileQrCodeOptions>): ProfileQrCode;
}

const QRCodeStyling = QRCodeStylingModule.default as unknown as QRCodeStylingConstructor;

export function createProfileQrCodeOptions(
  profile: MyProfile,
  options: ProfileQrPreviewOptions = {}
): ProfileQrCodeOptions {
  const size = normalizeQrSize(options.size ?? DEFAULT_PROFILE_QR_SIZE);
  const payload = createProfileExportPayload(profile, { now: options.now });
  const qrCodeOptions: ProfileQrCodeOptions = {
    type: 'svg',
    shape: 'square',
    width: size,
    height: size,
    margin: 8,
    data: payload,
    qrOptions: {
      typeNumber: 0,
      mode: 'Byte',
      errorCorrectionLevel: 'H',
    },
    dotsOptions: {
      type: 'rounded',
      color: '#16313a',
    },
    cornersSquareOptions: {
      type: 'extra-rounded',
      color: '#0d2028',
    },
    cornersDotOptions: {
      type: 'dot',
      // BUG FIX: QR import/decode failures from styled export
      // Fix: Finder-pattern inner dots must stay dark; gold (#f0b85b) broke jsQR and other decoders.
      color: '#0d2028',
    },
    backgroundOptions: {
      round: 0,
      color: '#f7fbfa',
    },
  };

  const centerIcon = profile.avatarIcon?.trim() || DEFAULT_PROFILE_QR_CENTER_ICON;
  if (centerIcon) {
    qrCodeOptions.image = centerIcon;
    qrCodeOptions.imageOptions = {
      saveAsBlob: !centerIcon.startsWith('data:'),
      hideBackgroundDots: true,
      imageSize: 0.22,
      margin: 8,
      crossOrigin: 'anonymous',
    };
  }

  return qrCodeOptions;
}

export function createProfileQrCode(
  profile: MyProfile,
  options: ProfileQrPreviewOptions = {}
): ProfileQrPreview {
  const qrCodeOptions = createProfileQrCodeOptions(profile, options);

  return {
    qrCode: new QRCodeStyling(qrCodeOptions),
    payload: qrCodeOptions.data,
    options: qrCodeOptions,
  };
}

export function renderProfileQrCode(
  container: HTMLElement,
  profile: MyProfile,
  options: ProfileQrPreviewOptions = {}
): ProfileQrPreview {
  const preview = createProfileQrCode(profile, options);
  container.replaceChildren();
  preview.qrCode.append(container);
  return preview;
}

export async function downloadProfileQrCode(
  qrCode: ProfileQrCode,
  displayName: string,
  format: ProfileQrDownloadFormat
): Promise<void> {
  await qrCode.download({
    name: createProfileQrBaseName(displayName),
    extension: format,
  });
}

/**
 * Copy the styled QR as a PNG image to the system clipboard.
 * Preferred over WebView right-click menus, which often copy the globe canvas
 * or fail to put a real image on the clipboard over the profile panel.
 */
export async function copyProfileQrImageToClipboard(
  qrCode: ProfileQrCode,
  options: { writeClipboardImage?: ClipboardImageWriter } = {}
): Promise<void> {
  const image = await getProfileQrPngBlob(qrCode);
  const write = options.writeClipboardImage ?? writeBrowserClipboardImage;
  await write(image);
}

export async function getProfileQrPngBlob(qrCode: ProfileQrCode): Promise<Blob> {
  if (typeof qrCode.getRawData !== 'function') {
    throw new ProfileQrPreviewError(
      'qr-image-unavailable',
      'QR image export is not available'
    );
  }

  const blob = await qrCode.getRawData('png');
  if (!blob || blob.size === 0) {
    throw new ProfileQrPreviewError(
      'qr-image-unavailable',
      'Could not render QR image for the clipboard'
    );
  }

  // Some QR renderers return a generic blob type; normalize for ClipboardItem.
  if (blob.type === 'image/png') {
    return blob;
  }

  return new Blob([blob], { type: 'image/png' });
}

export function createProfileQrFileName(
  displayName: string,
  format: ProfileQrDownloadFormat
): string {
  return `${createProfileQrBaseName(displayName)}.${format}`;
}

async function writeBrowserClipboardImage(image: Blob): Promise<void> {
  const clipboard = globalThis.navigator?.clipboard;
  const ClipboardItemCtor = globalThis.ClipboardItem;

  if (
    !clipboard
    || typeof clipboard.write !== 'function'
    || typeof ClipboardItemCtor !== 'function'
  ) {
    throw new ProfileQrPreviewError(
      'clipboard-write-unavailable',
      'Clipboard image copy is not available in this window'
    );
  }

  try {
    await clipboard.write([
      new ClipboardItemCtor({
        'image/png': image,
      }),
    ]);
  } catch (error) {
    throw new ProfileQrPreviewError(
      'clipboard-write-unavailable',
      `Could not copy QR image: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

function normalizeQrSize(size: number): number {
  if (
    !Number.isInteger(size) ||
    size < MIN_PROFILE_QR_SIZE ||
    size > MAX_PROFILE_QR_SIZE
  ) {
    throw new ProfileQrPreviewError(
      'invalid-options',
      `size must be between ${MIN_PROFILE_QR_SIZE} and ${MAX_PROFILE_QR_SIZE} pixels`
    );
  }

  return size;
}

function createProfileQrBaseName(displayName: string): string {
  const slug = displayName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug ? `planette-${slug}-profile` : 'planette-profile';
}
