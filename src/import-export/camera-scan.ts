// CHANGED: Add a Phase 3 camera scan import channel adapter.
// WHY: Webcam QR frames should decode into the existing importer/state bridge without storage or globe coupling.

import type { ImportedProfile } from '../friends/types.js';
import type { ProfilesStateController } from '../state/store.js';
import {
  importProfileFile,
  readProfileFilePayload,
  type ProfileFilePayload,
  type QrImageTextDecoder,
} from './file-import.js';

export type ProfileCameraImportErrorCode =
  | 'camera-unavailable'
  | 'camera-permission-denied'
  | 'camera-frame-empty';

export interface MediaStreamTrackLike {
  stop(): void;
}

export interface MediaStreamLike {
  getTracks(): readonly MediaStreamTrackLike[];
}

export interface CameraMediaDevices {
  getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStreamLike>;
}

export type CameraFrameReader = () => Promise<Blob>;

export interface ReadCameraProfileImagePayloadOptions {
  readCameraFrame?: CameraFrameReader;
  decodeQrImageText?: QrImageTextDecoder;
}

export interface ImportProfileCameraImageOptions
  extends ReadCameraProfileImagePayloadOptions {
  now?: () => number;
}

export interface StartCameraPreviewOptions {
  mediaDevices?: CameraMediaDevices;
  video?: HTMLVideoElement;
  captureFrame?: CameraFrameReader;
  facingMode?: ConstrainDOMString;
}

export interface CameraPreviewSession {
  readonly video: HTMLVideoElement;
  readonly stream: MediaStreamLike;
  captureFrame(): Promise<Blob>;
  stop(): void;
}

export class ProfileCameraImportError extends Error {
  constructor(
    readonly code: ProfileCameraImportErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'ProfileCameraImportError';
  }
}

export async function readCameraProfileImagePayload(
  options: ReadCameraProfileImagePayloadOptions = {}
): Promise<ProfileFilePayload> {
  const frame = await (options.readCameraFrame ?? captureBrowserCameraFrame)();
  assertNonEmptyCameraFrame(frame);

  return readProfileFilePayload(frame, {
    decodeQrImageText: options.decodeQrImageText,
  });
}

export async function importProfileCameraImage(
  controller: ProfilesStateController,
  options: ImportProfileCameraImageOptions = {}
): Promise<ImportedProfile> {
  const frame = await (options.readCameraFrame ?? captureBrowserCameraFrame)();
  assertNonEmptyCameraFrame(frame);

  return importProfileFile(controller, frame, {
    now: options.now,
    decodeQrImageText: options.decodeQrImageText,
  });
}

export async function startCameraPreview(
  options: StartCameraPreviewOptions = {}
): Promise<CameraPreviewSession> {
  const mediaDevices = options.mediaDevices ?? getBrowserMediaDevices();
  const video = options.video ?? document.createElement('video');
  const stream = await openCameraStream(mediaDevices, options.facingMode);

  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream as MediaStream;

  try {
    await video.play();
    await waitForVideoDimensions(video);
  } catch (error) {
    stopMediaStream(stream);
    video.srcObject = null;
    throw toCameraImportError(error);
  }

  let stopped = false;

  return {
    video,
    stream,
    async captureFrame() {
      if (stopped) {
        throw new ProfileCameraImportError(
          'camera-unavailable',
          'Camera preview has already stopped'
        );
      }

      if (options.captureFrame) {
        return options.captureFrame();
      }

      return captureFrameFromVideo(video);
    },
    stop() {
      if (stopped) {
        return;
      }

      stopped = true;
      stopMediaStream(stream);
      video.srcObject = null;
    },
  };
}

async function captureBrowserCameraFrame(): Promise<Blob> {
  const session = await startCameraPreview();

  try {
    return await session.captureFrame();
  } finally {
    session.stop();
  }
}

async function openCameraStream(
  mediaDevices: CameraMediaDevices,
  facingMode: ConstrainDOMString = { ideal: 'environment' }
): Promise<MediaStreamLike> {
  try {
    return await mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode,
      },
    });
  } catch (error) {
    throw toCameraImportError(error);
  }
}

function getBrowserMediaDevices(): CameraMediaDevices {
  const mediaDevices = globalThis.navigator?.mediaDevices;
  if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') {
    throw new ProfileCameraImportError(
      'camera-unavailable',
      'Camera scan is not available in this window'
    );
  }

  return mediaDevices;
}

async function captureFrameFromVideo(video: HTMLVideoElement): Promise<Blob> {
  const width = video.videoWidth;
  const height = video.videoHeight;

  if (!width || !height) {
    throw new ProfileCameraImportError(
      'camera-frame-empty',
      'Camera did not produce a usable frame'
    );
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new ProfileCameraImportError(
      'camera-unavailable',
      'Could not prepare the camera frame for scanning'
    );
  }

  context.drawImage(video, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });

  if (!blob || blob.size === 0) {
    throw new ProfileCameraImportError(
      'camera-frame-empty',
      'Camera did not produce a usable frame'
    );
  }

  return blob;
}

async function waitForVideoDimensions(video: HTMLVideoElement): Promise<void> {
  if (video.videoWidth > 0 && video.videoHeight > 0) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const timeout = globalThis.setTimeout(() => {
      cleanup();
      reject(
        new ProfileCameraImportError(
          'camera-frame-empty',
          'Camera did not produce a usable frame'
        )
      );
    }, 4000);

    const onReady = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        cleanup();
        resolve();
      }
    };

    const cleanup = () => {
      globalThis.clearTimeout(timeout);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('loadedmetadata', onReady);
      video.removeEventListener('resize', onReady);
    };

    video.addEventListener('loadeddata', onReady);
    video.addEventListener('loadedmetadata', onReady);
    video.addEventListener('resize', onReady);
    onReady();
  });
}

function assertNonEmptyCameraFrame(frame: Blob): void {
  if (frame.size === 0) {
    throw new ProfileCameraImportError(
      'camera-frame-empty',
      'Camera did not produce a usable frame'
    );
  }
}

function stopMediaStream(stream: MediaStreamLike): void {
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

function toCameraImportError(error: unknown): ProfileCameraImportError {
  if (error instanceof ProfileCameraImportError) {
    return error;
  }

  const name =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name?: unknown }).name)
      : '';

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError'
  ) {
    return new ProfileCameraImportError(
      'camera-permission-denied',
      'Camera permission was denied'
    );
  }

  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    name === 'NotReadableError' ||
    name === 'TrackStartError' ||
    name === 'OverconstrainedError'
  ) {
    return new ProfileCameraImportError(
      'camera-unavailable',
      'No usable camera was found'
    );
  }

  return new ProfileCameraImportError(
    'camera-unavailable',
    error instanceof Error ? error.message : 'Camera scan is not available in this window'
  );
}
