// BUG FIX: Globe drag rotation
// Fix: Add pointer-driven globe rotation controls instead of only advertising a grab cursor.
// Sync: Keep src/globe/GlobeScene.ts control wiring and #globe-canvas cursor/touch-action styles aligned.

export const DEFAULT_GLOBE_DRAG_SENSITIVITY = 0.004;
const MAX_VERTICAL_ROTATION = Math.PI * 0.48;

interface RotatableGlobe {
  rotation: {
    x: number;
    y: number;
  };
}

export interface GlobeDragControlsOptions {
  sensitivity?: number;
}

export class GlobeDragControls {
  private readonly sensitivity: number;
  private activePointerId: number | null = null;
  private lastClientX = 0;
  private lastClientY = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly globe: RotatableGlobe,
    options: GlobeDragControlsOptions = {}
  ) {
    this.sensitivity = options.sensitivity ?? DEFAULT_GLOBE_DRAG_SENSITIVITY;
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
    this.canvas.addEventListener('lostpointercapture', this.handlePointerUp);
  }

  isDragging(): boolean {
    return this.activePointerId !== null;
  }

  dispose(): void {
    if (this.activePointerId !== null) {
      this.releasePointer(this.activePointerId);
      this.activePointerId = null;
    }

    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
    this.canvas.removeEventListener('lostpointercapture', this.handlePointerUp);
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || this.activePointerId !== null) {
      return;
    }

    event.preventDefault();
    this.activePointerId = event.pointerId;
    this.lastClientX = event.clientX;
    this.lastClientY = event.clientY;
    this.capturePointer(event.pointerId);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.activePointerId) {
      return;
    }

    event.preventDefault();
    const deltaX = event.clientX - this.lastClientX;
    const deltaY = event.clientY - this.lastClientY;
    this.lastClientX = event.clientX;
    this.lastClientY = event.clientY;

    this.globe.rotation.y += deltaX * this.sensitivity;
    this.globe.rotation.x = clamp(
      this.globe.rotation.x + deltaY * this.sensitivity,
      -MAX_VERTICAL_ROTATION,
      MAX_VERTICAL_ROTATION
    );
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (event.pointerId !== this.activePointerId) {
      return;
    }

    this.releasePointer(event.pointerId);
    this.activePointerId = null;
  };

  private capturePointer(pointerId: number): void {
    try {
      this.canvas.setPointerCapture(pointerId);
    } catch {
      // Pointer capture is best-effort; synthetic tests and some browsers can reject stale ids.
    }
  }

  private releasePointer(pointerId: number): void {
    try {
      this.canvas.releasePointerCapture(pointerId);
    } catch {
      // Pointer release is best-effort for the same reason as capture.
    }
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
