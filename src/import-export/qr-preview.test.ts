// CHANGED: Define the QR preview wrapper contract before implementation.
// WHY: The UI should render styled QR artifacts from the existing payload generator without owning QR package details.

import { importProfile } from './importer.js';
import {
  PROFILE_QR_DOWNLOAD_FORMATS,
  ProfileQrPreviewError,
  copyProfileQrImageToClipboard,
  createProfileQrCodeOptions,
  createProfileQrFileName,
  getProfileQrPngBlob,
  type ProfileQrCode,
} from './qr-preview.js';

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

function capturePreviewError(action: () => unknown): ProfileQrPreviewError {
  try {
    action();
  } catch (error) {
    assert(
      error instanceof ProfileQrPreviewError,
      `expected ProfileQrPreviewError, got ${error instanceof Error ? error.message : String(error)}`
    );

    return error as ProfileQrPreviewError;
  }

  throw new Error('expected QR preview creation to reject');
}

const exportNow = () => Date.parse('2026-07-08T20:00:00Z');
const importNow = () => Date.parse('2026-07-08T20:03:00Z');

const qrOptions = createProfileQrCodeOptions(
  {
    displayName: '  Robin  ',
    locations: [
      {
        name: '  Home-ish  ',
        lat: 41.88,
        lon: -87.63,
      },
    ],
    avatarIcon: '  planette-icon.svg  ',
  },
  { now: exportNow, size: 196 }
);

assertEqual(qrOptions.type, 'svg', 'QR preview should use SVG for crisp widget preview');
assertEqual(qrOptions.width, 196, 'QR preview width should use requested size');
assertEqual(qrOptions.height, 196, 'QR preview height should use requested size');
assertEqual(qrOptions.margin, 8, 'QR preview margin should leave quiet zone');
assertEqual(qrOptions.qrOptions?.errorCorrectionLevel, 'H', 'QR preview should use high error correction');
assertEqual(qrOptions.dotsOptions?.type, 'rounded', 'QR preview should style dots');
assertEqual(qrOptions.cornersSquareOptions?.type, 'extra-rounded', 'QR preview should style corner squares');
assertEqual(qrOptions.cornersDotOptions?.type, 'dot', 'QR preview should style corner dots');
assertEqual(
  qrOptions.cornersDotOptions?.color,
  '#0d2028',
  'corner dots must stay dark so finder patterns remain scannable'
);
assertEqual(qrOptions.image, 'planette-icon.svg', 'QR preview should trim avatar icon into center image');
assertEqual(qrOptions.imageOptions?.hideBackgroundDots, true, 'center image should preserve scan contrast');

assert(typeof qrOptions.data === 'string', 'QR preview should embed payload data');
const imported = await importProfile(qrOptions.data, 'qr', { now: importNow });
assertEqual(imported.displayName, 'Robin', 'QR preview payload should round-trip display name');
assertEqual(imported.locations[0].name, 'Home-ish', 'QR preview payload should round-trip location name');
assertEqual(imported.exportedAt, exportNow(), 'QR preview payload should preserve exportedAt');

const optionsWithoutAvatar = createProfileQrCodeOptions(
  {
    displayName: 'Robin',
    locations: [{ name: 'Home-ish', lat: 41.88, lon: -87.63 }],
  },
  { now: exportNow }
);
assert(
  typeof optionsWithoutAvatar.image === 'string' &&
    optionsWithoutAvatar.image.startsWith('data:image/svg+xml'),
  'QR preview should use a default center icon when no avatar icon exists'
);
assertEqual(
  optionsWithoutAvatar.imageOptions?.saveAsBlob,
  false,
  'default QR center icon should stay embedded as a data URI'
);

assert(PROFILE_QR_DOWNLOAD_FORMATS.includes('svg'), 'QR preview should support SVG download');
assert(PROFILE_QR_DOWNLOAD_FORMATS.includes('png'), 'QR preview should support PNG download');

assertEqual(
  createProfileQrFileName(' Robin ! Planet ', 'svg'),
  'planette-robin-planet-profile.svg',
  'QR preview filename should be readable and safe'
);
assertEqual(
  createProfileQrFileName(' !!! ', 'png'),
  'planette-profile.png',
  'QR preview filename should fall back when the display name has no safe characters'
);

const sizeError = capturePreviewError(() =>
  createProfileQrCodeOptions(
    {
      displayName: 'Robin',
      locations: [{ name: 'Home-ish', lat: 41.88, lon: -87.63 }],
    },
    { now: exportNow, size: 0 }
  )
);
assertEqual(sizeError.code, 'invalid-options', 'invalid size error code');
assert(
  sizeError.message.includes('size must be between'),
  'invalid size error should name the accepted range'
);

// CHANGED: Cover explicit QR clipboard image copy for clipboard-import QA.
// WHY: WebView right-click menus do not reliably put the QR PNG on the clipboard.
const fakePng = new Blob([new Uint8Array([1, 2, 3])], { type: 'application/octet-stream' });
const fakeQr: ProfileQrCode = {
  append() {},
  async download() {},
  async getRawData(extension) {
    assertEqual(extension, 'png', 'clipboard copy should request PNG raw data');
    return fakePng;
  },
};

const pngBlob = await getProfileQrPngBlob(fakeQr);
assertEqual(pngBlob.type, 'image/png', 'QR clipboard blob should normalize to image/png');

const written: Blob[] = [];
await copyProfileQrImageToClipboard(fakeQr, {
  writeClipboardImage: async (image) => {
    written.push(image);
  },
});
assertEqual(written.length, 1, 'clipboard write should run once');
assertEqual(written[0].type, 'image/png', 'clipboard write should receive PNG');

try {
  await copyProfileQrImageToClipboard({
    append() {},
    async download() {},
  });
  throw new Error('missing getRawData should have thrown');
} catch (error) {
  assert(
    error instanceof ProfileQrPreviewError && error.code === 'qr-image-unavailable',
    'missing QR raw data should be explicit'
  );
}

console.log('qr preview tests passed');
