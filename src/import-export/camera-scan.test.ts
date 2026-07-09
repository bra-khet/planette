// CHANGED: Define the Phase 3 camera scan import adapter before implementation.
// WHY: Camera QR frames must normalize through importProfile() and ProfilesStateController.addImportedProfile().

import { ProfilesStore, type ProfilesStorageAdapter } from '../friends/profiles-store.js';
import type { MyProfile } from '../friends/types.js';
import { ProfilesStateController } from '../state/store.js';
import {
  ProfileCameraImportError,
  importProfileCameraImage,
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

console.log('camera scan import tests passed');
