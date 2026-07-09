// CHANGED: Define the Phase 3 camera scan import adapter before implementation.
// WHY: Camera QR frames must normalize through importProfile() and ProfilesStateController.addImportedProfile().

import { ProfilesStore, type ProfilesStorageAdapter } from '../friends/profiles-store.js';
import type { MyProfile } from '../friends/types.js';
import { ProfilesStateController } from '../state/store.js';
import {
  ProfileCameraImportError,
  importProfileCameraImage,
  importProfileCameraScan,
  readCameraProfileImagePayload,
  startCameraPreview,
  type CameraMediaDevices,
  type MediaStreamLike,
  type MediaStreamTrackLike,
} from './camera-scan.js';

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

async function captureCameraImportError(
  action: Promise<unknown>
): Promise<ProfileCameraImportError> {
  try {
    await action;
  } catch (error) {
    assert(
      error instanceof ProfileCameraImportError,
      `expected ProfileCameraImportError, got ${error instanceof Error ? error.message : String(error)}`
    );

    return error as ProfileCameraImportError;
  }

  throw new Error('expected camera import to reject');
}

function createImageDataStub(seed: number): ImageData {
  return {
    data: new Uint8ClampedArray([seed, 0, 0, 255]),
    width: 1,
    height: 1,
    colorSpace: 'srgb',
  } as ImageData;
}

const now = () => Date.parse('2026-07-09T18:00:00Z');
const myProfile: MyProfile = {
  displayName: 'Robin',
  locations: [{ name: 'Home-ish', lat: 41.88, lon: -87.63 }],
};
const adapter = new MemoryStorageAdapter(JSON.stringify({ myProfile, imported: [] }));
const controller = new ProfilesStateController(new ProfilesStore(adapter), now);
await controller.load();

const qrPayload = JSON.stringify({
  displayName: 'Cam',
  locations: [{ name: 'Tokyo-ish', lat: 35.68, lon: 139.69 }],
});
const cameraFrame = new Blob(['not-really-an-image'], { type: 'image/png' });

const cameraPayload = await readCameraProfileImagePayload({
  readCameraFrame: async () => cameraFrame,
  decodeQrImageText: async (file) => {
    assertEqual(file, cameraFrame, 'decoder should receive the camera frame blob');
    return qrPayload;
  },
});
assertEqual(cameraPayload.source, 'qr', 'camera image source');
assertEqual(cameraPayload.text, qrPayload, 'camera image should decode QR payload text');

const imported = await importProfileCameraImage(controller, {
  now,
  readCameraFrame: async () => cameraFrame,
  decodeQrImageText: async () => qrPayload,
});
assertEqual(imported.source, 'qr', 'camera QR frame should import with QR provenance');
assertEqual(imported.displayName, 'Cam', 'camera QR frame should normalize through importer');
assertEqual(
  controller.getSnapshot().document.imported.length,
  1,
  'camera QR frame should persist through state controller'
);

const unavailableError = await captureCameraImportError(
  readCameraProfileImagePayload({
    readCameraFrame: async () => {
      throw new ProfileCameraImportError(
        'camera-unavailable',
        'Camera scan is not available in this window'
      );
    },
  })
);
assertEqual(unavailableError.code, 'camera-unavailable', 'camera unavailable code');

const emptyFrameError = await captureCameraImportError(
  readCameraProfileImagePayload({
    readCameraFrame: async () => new Blob([], { type: 'image/png' }),
  })
);
assertEqual(emptyFrameError.code, 'camera-frame-empty', 'empty camera frame code');

let trackStopped = false;
const track: MediaStreamTrackLike = {
  stop() {
    trackStopped = true;
  },
};
const stream: MediaStreamLike = {
  getTracks() {
    return [track];
  },
};
const mediaDevices: CameraMediaDevices = {
  async getUserMedia(constraints) {
    assert(Boolean(constraints.video), 'camera preview should request video');
    return stream;
  },
};

const video = {
  muted: false,
  playsInline: false,
  srcObject: null as MediaStreamLike | null,
  videoWidth: 320,
  videoHeight: 240,
  async play() {
    return undefined;
  },
  readyState: 2,
};

const session = await startCameraPreview({
  mediaDevices,
  video: video as unknown as HTMLVideoElement,
  captureFrame: async () => cameraFrame,
});
assertEqual(video.muted, true, 'preview video should be muted for autoplay');
assertEqual(video.srcObject, stream, 'preview video should bind the camera stream');
assertEqual(await session.captureFrame(), cameraFrame, 'session capture should use injected capture');
session.stop();
assert(trackStopped, 'stopping the session should stop camera tracks');
assertEqual(video.srcObject, null, 'stopping the session should clear the video source');

// Continuous scan: miss twice, then succeed — throttled probe without real media/DOM canvas.
trackStopped = false;
let probeCount = 0;
const scanStatuses: string[] = [];
const continuousImported = await importProfileCameraScan(controller, {
  now,
  mediaDevices,
  video: {
    ...video,
    srcObject: null as MediaStreamLike | null,
  } as unknown as HTMLVideoElement,
  settleMs: 5,
  intervalMs: 1,
  timeoutMs: 1_000,
  captureImageData: () => createImageDataStub(probeCount),
  tryDecodeFrame: () => {
    probeCount += 1;
    return probeCount >= 3 ? qrPayload : null;
  },
  delay: async () => undefined,
  onStatus: (status) => {
    scanStatuses.push(status);
  },
});
assertEqual(continuousImported.displayName, 'Cam', 'continuous scan should import decoded profile');
assertEqual(
  controller.getSnapshot().document.imported.length,
  1,
  'continuous scan should upsert the same content id instead of duplicating'
);
assert(probeCount >= 3, 'continuous scan should probe until a QR is found');
assert(scanStatuses.includes('settling'), 'continuous scan should report settling');
assert(scanStatuses.includes('scanning'), 'continuous scan should report scanning');
assert(scanStatuses.includes('found'), 'continuous scan should report found');
assert(trackStopped, 'continuous scan should stop camera tracks after success');

const timeoutError = await captureCameraImportError(
  importProfileCameraScan(controller, {
    now,
    mediaDevices,
    video: {
      ...video,
      srcObject: null as MediaStreamLike | null,
    } as unknown as HTMLVideoElement,
    settleMs: 0,
    intervalMs: 1,
    timeoutMs: 3,
    captureImageData: () => createImageDataStub(0),
    tryDecodeFrame: () => null,
    delay: async () => undefined,
  })
);
assertEqual(timeoutError.code, 'camera-scan-timeout', 'timeout code when no QR appears');

const abortController = new AbortController();
const cancelPromise = importProfileCameraScan(controller, {
  now,
  mediaDevices,
  video: {
    ...video,
    srcObject: null as MediaStreamLike | null,
  } as unknown as HTMLVideoElement,
  settleMs: 50,
  intervalMs: 50,
  timeoutMs: 5_000,
  captureImageData: () => createImageDataStub(0),
  tryDecodeFrame: () => null,
  signal: abortController.signal,
  delay: async (ms, signal) => {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(resolve, ms);
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(timeout);
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        },
        { once: true }
      );
    });
  },
});
abortController.abort();
const cancelError = await captureCameraImportError(cancelPromise);
assertEqual(cancelError.code, 'camera-scan-cancelled', 'abort should cancel continuous scan');

console.log('camera scan import tests passed');
