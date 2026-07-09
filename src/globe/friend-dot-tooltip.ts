// CHANGED: Add friend-dot tooltip content + pick/project helpers for Phase 4.
// WHY: Hover/click should show name, status, and rough local time without coupling UI to ProfilesStore.

import * as THREE from 'three';

import type { FriendDotMarker } from './friend-dots.js';

export interface FriendDotTooltipContent {
  markerId: string;
  title: string;
  location: string;
  status: string;
  localTime: string;
}

export type FriendDotTooltipSource = Pick<
  FriendDotMarker,
  'id' | 'displayName' | 'locationName' | 'statusLabel' | 'lon'
>;

export interface CanvasPointerPoint {
  clientX: number;
  clientY: number;
}

export function formatRoughLocalTimeLabel(lon: number, at: Date): string {
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    return 'local time n/a';
  }

  // Approximate civil time from longitude (UTC + lon/15h). Good enough for glance tooltips.
  const offsetMs = (lon / 15) * 3_600_000;
  const local = new Date(at.getTime() + offsetMs);
  const hours = local.getUTCHours();
  const minutes = local.getUTCMinutes();
  return `~${pad2(hours)}:${pad2(minutes)} local-ish`;
}

export function formatFriendDotTooltipContent(
  marker: FriendDotTooltipSource,
  at: Date
): FriendDotTooltipContent {
  return {
    markerId: marker.id,
    title: marker.displayName.trim() || 'Friend',
    location: marker.locationName.trim() || 'Saved place',
    status: marker.statusLabel,
    localTime: formatRoughLocalTimeLabel(marker.lon, at),
  };
}

export function renderFriendDotTooltip(
  element: HTMLElement,
  content: FriendDotTooltipContent | null
): void {
  if (!content) {
    element.hidden = true;
    element.replaceChildren();
    element.removeAttribute('data-marker-id');
    return;
  }

  element.hidden = false;
  element.dataset.markerId = content.markerId;
  element.replaceChildren(
    createLine(content.title, 'friend-dot-tooltip-title'),
    createLine(content.location, 'friend-dot-tooltip-location'),
    createLine(content.status, 'friend-dot-tooltip-status'),
    createLine(content.localTime, 'friend-dot-tooltip-time')
  );
}

export function positionFriendDotTooltip(
  element: HTMLElement,
  canvas: HTMLCanvasElement,
  screen: { x: number; y: number }
): void {
  const rect = canvas.getBoundingClientRect();
  const localX = screen.x - rect.left;
  const localY = screen.y - rect.top;
  const offset = 12;

  element.style.left = `${Math.round(localX + offset)}px`;
  element.style.top = `${Math.round(localY + offset)}px`;
}

export function projectObjectToClientPoint(
  object: THREE.Object3D,
  camera: THREE.Camera,
  canvas: HTMLCanvasElement
): { x: number; y: number } | null {
  const world = new THREE.Vector3();
  object.updateWorldMatrix(true, false);
  object.getWorldPosition(world);
  world.project(camera);

  if (world.z < -1 || world.z > 1) {
    return null;
  }

  const rect = canvas.getBoundingClientRect();
  return {
    x: rect.left + ((world.x + 1) / 2) * rect.width,
    y: rect.top + ((1 - world.y) / 2) * rect.height,
  };
}

export function clientPointToNdc(
  point: CanvasPointerPoint,
  canvas: HTMLCanvasElement,
  target = new THREE.Vector2()
): THREE.Vector2 {
  const rect = canvas.getBoundingClientRect();
  const x = ((point.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
  const y = -(((point.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
  return target.set(x, y);
}

export function pickFriendDotObject(
  raycaster: THREE.Raycaster,
  camera: THREE.Camera,
  dotsGroup: THREE.Object3D,
  ndc: THREE.Vector2
): THREE.Object3D | null {
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(dotsGroup.children, true);

  for (const hit of hits) {
    const host = findFriendDotHost(hit.object);
    if (host) {
      return host;
    }
  }

  return null;
}

export function readFriendDotTooltipSource(
  object: THREE.Object3D
): FriendDotTooltipSource | null {
  const host = findFriendDotHost(object);
  if (!host) {
    return null;
  }

  const data = host.userData;
  if (
    typeof data.markerId !== 'string' ||
    typeof data.displayName !== 'string' ||
    typeof data.locationName !== 'string' ||
    typeof data.statusLabel !== 'string' ||
    typeof data.lon !== 'number'
  ) {
    return null;
  }

  return {
    id: data.markerId,
    displayName: data.displayName,
    locationName: data.locationName,
    statusLabel: data.statusLabel,
    lon: data.lon,
  };
}

export function findFriendDotHost(object: THREE.Object3D): THREE.Object3D | null {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (typeof current.userData?.markerId === 'string') {
      return current;
    }
    current = current.parent;
  }
  return null;
}

export interface FriendDotTooltipControllerOptions {
  canvas: HTMLCanvasElement;
  camera: THREE.Camera;
  dotsGroup: THREE.Object3D;
  tooltipElement: HTMLElement;
  isDragging?: () => boolean;
  clock?: () => Date;
}

/** Max pointer travel for a press to count as a click-to-pin (vs a globe drag). */
export const FRIEND_DOT_TOOLTIP_CLICK_SLOP_PX = 6;

export type FriendDotClickSelection =
  | { kind: 'pin'; markerId: string }
  | { kind: 'switch'; markerId: string }
  | { kind: 'unpin' }
  | { kind: 'none' };

/**
 * Pure click-selection rules for pinned friend-dot tooltips.
 * Hover never switches a pinned selection — only clicks do.
 */
export function resolveFriendDotClickSelection(
  pinnedMarkerId: string | null,
  clickedMarkerId: string | null
): FriendDotClickSelection {
  if (!clickedMarkerId) {
    return pinnedMarkerId ? { kind: 'unpin' } : { kind: 'none' };
  }

  if (pinnedMarkerId === clickedMarkerId) {
    return { kind: 'unpin' };
  }

  if (pinnedMarkerId) {
    return { kind: 'switch', markerId: clickedMarkerId };
  }

  return { kind: 'pin', markerId: clickedMarkerId };
}

/**
 * Hover/click friend-dot tooltips. Keeps DOM chrome out of ProfilesStore and sun calc.
 *
 * Intended UX:
 * - Hover (unpinned only): temporary tooltip while the pointer is over a friend dot.
 * - Click unselected pin: select/pin that tooltip; GlobeScene pauses idle auto-rotate.
 * - Click selected pin again: unselect, dismiss tooltip, resume auto-rotate.
 * - Click a different pin while one is selected: switch selection (stay paused).
 * - Click empty space: unselect / resume.
 * - While pinned, hover over other dots does not steal the tooltip.
 * - Manual drag still works while pinned (tooltip follows the projected dot).
 */
export class FriendDotTooltipController {
  private readonly canvas: HTMLCanvasElement;
  private readonly camera: THREE.Camera;
  private readonly dotsGroup: THREE.Object3D;
  private readonly tooltipElement: HTMLElement;
  private readonly isDragging: () => boolean;
  private readonly clock: () => Date;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private activeObject: THREE.Object3D | null = null;
  private pinned = false;
  private press:
    | {
        pointerId: number;
        clientX: number;
        clientY: number;
        markerId: string | null;
      }
    | null = null;

  constructor(options: FriendDotTooltipControllerOptions) {
    this.canvas = options.canvas;
    this.camera = options.camera;
    this.dotsGroup = options.dotsGroup;
    this.tooltipElement = options.tooltipElement;
    this.isDragging = options.isDragging ?? (() => false);
    this.clock = options.clock ?? (() => new Date());

    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    // BUG FIX: Friend-dot click pin
    // Fix: Pin/unpin on pointerup after a low-slop click. pointerdown alone races globe drag capture.
    // Sync: Keep GlobeDragControls.isDragging() slop-based so clicks are not treated as drags.
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerCancel);
  }

  update(): void {
    if (!this.activeObject) {
      return;
    }

    if (this.isDragging()) {
      // Keep pinned tooltips while rotating; only dismiss hover-only tooltips.
      if (!this.pinned) {
        this.clear();
        return;
      }
    }

    // Status/color can change while the tooltip stays open; refresh labels from userData.
    const source = readFriendDotTooltipSource(this.activeObject);
    if (source) {
      renderFriendDotTooltip(
        this.tooltipElement,
        formatFriendDotTooltipContent(source, this.clock())
      );
    }

    this.repositionActive();
  }

  getActiveMarkerId(): string | null {
    if (!this.activeObject) {
      return null;
    }

    const source = readFriendDotTooltipSource(this.activeObject);
    return source?.id ?? null;
  }

  isPinned(): boolean {
    return this.pinned;
  }

  /**
   * After friend-dot meshes are rebuilt, reattach the open tooltip to the new object.
   */
  rebindActiveObject(object: THREE.Object3D | null, pinned = this.pinned): void {
    if (!object) {
      this.clear();
      return;
    }

    this.pinned = pinned;
    this.showForObject(object);
  }

  clear(): void {
    this.activeObject = null;
    this.pinned = false;
    this.press = null;
    renderFriendDotTooltip(this.tooltipElement, null);
  }

  dispose(): void {
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerCancel);
    this.clear();
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (this.isDragging()) {
      if (!this.pinned) {
        this.clear();
      }
      return;
    }

    // While a press is held without dragging yet, keep hover behavior stable.
    if (this.press && event.pointerId === this.press.pointerId) {
      return;
    }

    // CHANGED: While a pin is selected, ignore hover over other dots.
    // WHY: Switching should be an intentional click, not a mouseover steal.
    if (this.pinned) {
      return;
    }

    const hit = this.pick(event);
    if (!hit) {
      this.clear();
      return;
    }

    this.showForObject(hit);
  };

  private readonly handlePointerLeave = (): void => {
    if (!this.pinned) {
      this.clear();
    }
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) {
      return;
    }

    const hit = this.pick(event);
    const source = hit ? readFriendDotTooltipSource(hit) : null;
    this.press = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      markerId: source?.id ?? null,
    };

    // Hover preview only when nothing is pinned — do not steal a pinned selection on press.
    if (hit && !this.pinned) {
      this.showForObject(hit);
    }
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (event.button !== 0 || !this.press || event.pointerId !== this.press.pointerId) {
      return;
    }

    const press = this.press;
    this.press = null;

    const moved =
      Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) >
      FRIEND_DOT_TOOLTIP_CLICK_SLOP_PX;

    // A real drag should leave pin state alone (pinned sticks; hover already cleared).
    if (moved || this.isDragging()) {
      return;
    }

    const decision = resolveFriendDotClickSelection(
      this.pinned ? this.getActiveMarkerId() : null,
      press.markerId
    );

    if (decision.kind === 'unpin' || decision.kind === 'none') {
      if (decision.kind === 'unpin') {
        this.clear();
      }
      return;
    }

    const object =
      this.dotsGroup.getObjectByName(`friend-dot:${decision.markerId}`) ??
      this.pick(event);
    if (!object) {
      return;
    }

    this.pinned = true;
    this.showForObject(object);
  };

  private readonly handlePointerCancel = (event: PointerEvent): void => {
    if (this.press && event.pointerId === this.press.pointerId) {
      this.press = null;
    }
  };

  private pick(event: CanvasPointerPoint): THREE.Object3D | null {
    clientPointToNdc(event, this.canvas, this.ndc);
    return pickFriendDotObject(
      this.raycaster,
      this.camera,
      this.dotsGroup,
      this.ndc
    );
  }

  private showForObject(object: THREE.Object3D): void {
    const source = readFriendDotTooltipSource(object);
    if (!source) {
      if (!this.pinned) {
        this.clear();
      }
      return;
    }

    this.activeObject = object;
    renderFriendDotTooltip(
      this.tooltipElement,
      formatFriendDotTooltipContent(source, this.clock())
    );
    this.repositionActive();
  }

  private repositionActive(): void {
    if (!this.activeObject) {
      return;
    }

    const screen = projectObjectToClientPoint(
      this.activeObject,
      this.camera,
      this.canvas
    );

    if (!screen) {
      this.tooltipElement.hidden = true;
      return;
    }

    this.tooltipElement.hidden = false;
    positionFriendDotTooltip(this.tooltipElement, this.canvas, screen);
  }

}

function createLine(text: string, className: string): HTMLElement {
  // Node-focused unit tests may not provide a full document; keep content/class shape stable.
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return { className, textContent: text } as HTMLElement;
  }

  const line = document.createElement('span');
  line.className = className;
  line.textContent = text;
  return line;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}
