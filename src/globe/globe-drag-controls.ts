// BUG FIX: Globe drag rotation
// Fix: Add pointer-driven globe rotation controls instead of only advertising a grab cursor.
// Sync: Keep src/globe/GlobeScene.ts control wiring and #globe-canvas cursor/touch-action styles aligned.

export const DEFAULT_GLOBE_DRAG_SENSITIVITY = 0.004;
/** Movement required before a pointer press counts as a globe drag (keeps clicks free for tooltips). */
export const DEFAULT_GLOBE_DRAG_SLOP_PX = 4;
const MAX_VERTICAL_ROTATION = Math.PI * 0.48;

interface RotatableGlobe {
  rotation: {
    x: number;
    y: number;
  };
}

export interface GlobeDragControlsOptions {
  sensitivity?: number;
  dragSlopPx?: number;
}

export class GlobeDragControls {
  private readonly sensitivity: number;
  private readonly dragSlopPx: number;
  private activePointerId: number | null = null;
  private dragEngaged = false;
  private downClientX = 0;
  private downClientY = 0;
  private lastClientX = 0;
  private lastClientY = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly globe: RotatableGlobe,
    options: GlobeDragControlsOptions = {}
  ) {
    this.sensitivity = options.sensitivity ?? DEFAULT_GLOBE_DRAG_SENSITIVITY;
    this.dragSlopPx = options.dragSlopPx ?? DEFAULT_GLOBE_DRAG_SLOP_PX;
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
    this.canvas.addEventListener('lostpointercapture', this.handlePointerUp);
  }

  /**
   * True only after the pointer has moved past the drag slop.
   * BUG FIX: Friend-dot click pin
   * Fix: Do not treat a plain click as dragging; tooltip pin needs click-up without rotation capture.
   * Sync: Keep FriendDotTooltipController click detection using this isDragging() contract.
   */
  isDragging(): boolean {
    return this.dragEngaged;
  }

  isPointerDown(): boolean {
    return this.activePointerId !== null;
  }

  dispose(): void {
    if (this.activePointerId !== null) {
      this.releasePointer(this.activePointerId);
      this.activePointerId = null;
      this.dragEngaged = false;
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
    this.dragEngaged = false;
    this.downClientX = event.clientX;
    this.downClientY = event.clientY;
    this.lastClientX = event.clientX;
    this.lastClientY = event.clientY;
    this.capturePointer(event.pointerId);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.activePointerId) {
      return;
    }

    event.preventDefault();

    if (!this.dragEngaged) {
      const distance = Math.hypot(
        event.clientX - this.downClientX,
        event.clientY - this.downClientY
      );
      if (distance < this.dragSlopPx) {
        return;
      }

      // Engage after slop; reset last point so the threshold travel does not jump the globe.
      this.dragEngaged = true;
      this.lastClientX = event.clientX;
      this.lastClientY = event.clientY;
      return;
    }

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
    this.dragEngaged = false;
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
