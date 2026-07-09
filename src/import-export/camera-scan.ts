// CHANGED: Add a Phase 3 camera scan import channel adapter with continuous throttled decode.
// WHY: Webcam QR frames should decode into the existing importer/state bridge without storage or globe coupling.

import type { ImportedProfile } from '../friends/types.js';
import type { ProfilesStateController } from '../state/store.js';
import { importProfileText } from './import-actions.js';
import {
  importProfileFile,
  readProfileFilePayload,
  tryDecodeQrImageData,
  type ProfileFilePayload,
  type QrImageTextDecoder,
} from './file-import.js';

export type ProfileCameraImportErrorCode =
  | 'camera-unavailable'
  | 'camera-permission-denied'
  | 'camera-frame-empty'
  | 'camera-scan-timeout'
  | 'camera-scan-cancelled';

export type CameraScanStatus =
  | 'opening'
  | 'settling'
  | 'scanning'
  | 'found'
  | 'cancelled'
  | 'timeout';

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
export type CameraFrameImageDataReader = () => ImageData;
export type CameraQrProbe = (imageData: ImageData) => string | null;
export type CameraDelay = (ms: number, signal?: AbortSignal) => Promise<void>;
export type CameraScanStatusListener = (
  status: CameraScanStatus,
  detail?: string
) => void;

export interface ReadCameraProfileImagePayloadOptions {
  readCameraFrame?: CameraFrameReader;
  decodeQrImageText?: QrImageTextDecoder;
}

export interface ImportProfileCameraImageOptions
  extends ReadCameraProfileImagePayloadOptions {
  now?: () => number;
}

export interface ImportProfileCameraScanOptions {
  settleMs?: number;
  intervalMs?: number;
  timeoutMs?: number;
  maxDecodeWidth?: number;
  now?: () => number;
  signal?: AbortSignal;
  video?: HTMLVideoElement;
  mediaDevices?: CameraMediaDevices;
  facingMode?: ConstrainDOMString;
  captureImageData?: CameraFrameImageDataReader;
  tryDecodeFrame?: CameraQrProbe;
  delay?: CameraDelay;
  onStatus?: CameraScanStatusListener;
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
  captureImageData(maxDecodeWidth?: number): ImageData;
  stop(): void;
}

/** Settle time after the stream is ready so exposure/autofocus can stabilize. */
export const DEFAULT_CAMERA_SETTLE_MS = 700;
/** Throttled decode interval — avoids per-frame jsqr cost on the main thread. */
export const DEFAULT_CAMERA_INTERVAL_MS = 450;
/** Max continuous-scan window before a soft timeout. */
export const DEFAULT_CAMERA_TIMEOUT_MS = 25_000;
/** Downscale wide camera frames before jsqr for cheaper continuous decoding. */
export const DEFAULT_CAMERA_MAX_DECODE_WIDTH = 640;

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

/**
 * Continuous camera scan: open preview, settle, then probe frames on an interval
 * until a QR payload is found, cancelled, or timed out.
 */
export async function importProfileCameraScan(
  controller: ProfilesStateController,
  options: ImportProfileCameraScanOptions = {}
): Promise<ImportedProfile> {
  const settleMs = options.settleMs ?? DEFAULT_CAMERA_SETTLE_MS;
  const intervalMs = options.intervalMs ?? DEFAULT_CAMERA_INTERVAL_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_CAMERA_TIMEOUT_MS;
  const maxDecodeWidth = options.maxDecodeWidth ?? DEFAULT_CAMERA_MAX_DECODE_WIDTH;
  const delay = options.delay ?? delayMs;
  const tryDecodeFrame = options.tryDecodeFrame ?? tryDecodeQrImageData;
  const signal = options.signal;

  throwIfAborted(signal);

  options.onStatus?.('opening', 'Opening camera…');

  const session = await startCameraPreview({
    mediaDevices: options.mediaDevices,
    video: options.video,
    facingMode: options.facingMode,
  });

  try {
    throwIfAborted(signal);

    options.onStatus?.('settling', 'Stabilizing camera…');
    await delay(settleMs, signal);
    throwIfAborted(signal);

    options.onStatus?.('scanning', 'Point the camera at a planette QR…');

    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      throwIfAborted(signal);

      const imageData =
        options.captureImageData?.() ?? session.captureImageData(maxDecodeWidth);
      const text = tryDecodeFrame(imageData);

      if (text) {
        options.onStatus?.('found', 'QR found');
        return importProfileText(controller, text, {
          now: options.now,
          source: 'qr',
        });
      }

      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        break;
      }

      await delay(Math.min(intervalMs, remaining), signal);
    }

    options.onStatus?.('timeout', 'No QR found in time');
    throw new ProfileCameraImportError(
      'camera-scan-timeout',
      'No QR profile was found before the camera scan timed out'
    );
  } catch (error) {
    if (isAbortError(error) || signal?.aborted) {
      options.onStatus?.('cancelled', 'Scan cancelled');
      throw new ProfileCameraImportError(
        'camera-scan-cancelled',
        'Camera scan was cancelled'
      );
    }

    throw error;
  } finally {
    session.stop();
  }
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
  let canvas: HTMLCanvasElement | null = null;
  let context: CanvasRenderingContext2D | null = null;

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
    captureImageData(maxDecodeWidth = DEFAULT_CAMERA_MAX_DECODE_WIDTH) {
      if (stopped) {
        throw new ProfileCameraImportError(
          'camera-unavailable',
          'Camera preview has already stopped'
        );
      }

      if (!canvas) {
        canvas = document.createElement('canvas');
      }
      if (!context) {
        context = canvas.getContext('2d', { willReadFrequently: true });
      }
      if (!context) {
        throw new ProfileCameraImportError(
          'camera-unavailable',
          'Could not prepare the camera frame for scanning'
        );
      }

      return drawVideoToImageData(video, canvas, context, maxDecodeWidth);
    },
    stop() {
      if (stopped) {
        return;
      }

      stopped = true;
      stopMediaStream(stream);
      video.srcObject = null;
      canvas = null;
      context = null;
    },
  };
}

async function captureBrowserCameraFrame(): Promise<Blob> {
  const session = await startCameraPreview();

  try {
    // CHANGED: Brief settle delay on one-shot capture too.
    // WHY: Immediate grab often races autofocus/exposure on laptop webcams.
    await delayMs(DEFAULT_CAMERA_SETTLE_MS);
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
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    throw new ProfileCameraImportError(
      'camera-unavailable',
      'Could not prepare the camera frame for scanning'
    );
  }

  drawVideoToImageData(video, canvas, context, Number.POSITIVE_INFINITY);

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

function drawVideoToImageData(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  maxDecodeWidth: number
): ImageData {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;

  if (!sourceWidth || !sourceHeight) {
    throw new ProfileCameraImportError(
      'camera-frame-empty',
      'Camera did not produce a usable frame'
    );
  }

  const scale =
    Number.isFinite(maxDecodeWidth) && sourceWidth > maxDecodeWidth
      ? maxDecodeWidth / sourceWidth
      : 1;
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  context.drawImage(video, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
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

function delayMs(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    throwIfAborted(signal);
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }

    const timeout = globalThis.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      globalThis.clearTimeout(timeout);
      reject(createAbortError());
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError();
  }
}

function createAbortError(): Error {
  if (typeof DOMException === 'function') {
    return new DOMException('The operation was aborted.', 'AbortError');
  }

  const error = new Error('The operation was aborted.');
  error.name = 'AbortError';
  return error;
}

function isAbortError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === 'object' &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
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
