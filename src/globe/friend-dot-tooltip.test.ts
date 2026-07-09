// CHANGED: Cover Phase 4 friend-dot tooltip content and projection helpers.
// WHY: Tooltips must show stable name/status/local-time labels without relying on WebGL.

import * as THREE from 'three';

import {
  FRIEND_DOT_TOOLTIP_CLICK_SLOP_PX,
  formatFriendDotTooltipContent,
  formatRoughLocalTimeLabel,
  positionFriendDotTooltip,
  projectObjectToClientPoint,
  readFriendDotTooltipSource,
  renderFriendDotTooltip,
  resolveFriendDotClickSelection,
} from './friend-dot-tooltip.js';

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

const at = new Date('2026-07-09T12:00:00Z');

assertEqual(
  formatRoughLocalTimeLabel(0, at),
  '~12:00 local-ish',
  'prime meridian local-ish noon'
);
assertEqual(
  formatRoughLocalTimeLabel(90, at),
  '~18:00 local-ish',
  '+90° longitude is about +6h'
);
assertEqual(
  formatRoughLocalTimeLabel(-75, at),
  '~07:00 local-ish',
  '-75° longitude is about -5h'
);
assertEqual(
  formatRoughLocalTimeLabel(200, at),
  'local time n/a',
  'invalid longitude is rejected'
);

const content = formatFriendDotTooltipContent(
  {
    id: 'manual-mira:0',
    displayName: 'Mira',
    locationName: 'Lisbon-ish',
    statusLabel: 'Day side (likely active)',
    lon: -9,
  },
  at
);
assertEqual(content.markerId, 'manual-mira:0', 'tooltip marker id');
assertEqual(content.title, 'Mira', 'tooltip title');
assertEqual(content.location, 'Lisbon-ish', 'tooltip location');
assertEqual(content.status, 'Day side (likely active)', 'tooltip status');
assertEqual(content.localTime, '~11:24 local-ish', 'tooltip rough local time');

const tooltip = {
  hidden: false,
  dataset: {} as Record<string, string>,
  style: { left: '', top: '' },
  children: [] as Array<{ className: string; textContent: string }>,
  replaceChildren(...nodes: Array<{ className: string; textContent: string }>) {
    this.children = nodes;
  },
  removeAttribute(name: string) {
    if (name === 'data-marker-id') {
      delete this.dataset.markerId;
    }
  },
};

renderFriendDotTooltip(tooltip as unknown as HTMLElement, content);
assertEqual(tooltip.hidden, false, 'tooltip visible with content');
assertEqual(tooltip.dataset.markerId, 'manual-mira:0', 'tooltip data marker id');
assertEqual(tooltip.children.length, 4, 'tooltip renders four lines');
assertEqual(tooltip.children[0].className, 'friend-dot-tooltip-title', 'title class');
assertEqual(tooltip.children[0].textContent, 'Mira', 'title text');

renderFriendDotTooltip(tooltip as unknown as HTMLElement, null);
assertEqual(tooltip.hidden, true, 'tooltip hidden when cleared');
assertEqual(tooltip.children.length, 0, 'tooltip children cleared');

const mesh = new THREE.Object3D();
mesh.userData = {
  markerId: 'manual-mira:0',
  displayName: 'Mira',
  locationName: 'Lisbon-ish',
  statusLabel: 'Day side (likely active)',
  lon: -9,
};
const source = readFriendDotTooltipSource(mesh);
assert(source !== null, 'userData source should be readable');
assertEqual(source?.displayName, 'Mira', 'userData display name');

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 0, 2.8);
camera.lookAt(0, 0, 0);
camera.updateProjectionMatrix();

const frontDot = new THREE.Object3D();
frontDot.position.set(0, 0, 1.035);
const canvas = {
  getBoundingClientRect() {
    return { left: 10, top: 20, width: 200, height: 200, right: 210, bottom: 220 };
  },
} as HTMLCanvasElement;

const projected = projectObjectToClientPoint(frontDot, camera, canvas);
assert(projected !== null, 'front-facing dot should project');
assert(
  projected !== null && projected.x > 10 && projected.x < 210,
  'projected x should land in canvas client space'
);

positionFriendDotTooltip(tooltip as unknown as HTMLElement, canvas, {
  x: 60,
  y: 80,
});
assertEqual(tooltip.style.left, '62px', 'tooltip left offset from canvas');
assertEqual(tooltip.style.top, '72px', 'tooltip top offset from canvas');

// Click-to-pin uses press + low-slop pointerup (not pointerdown alone).
assertEqual(
  FRIEND_DOT_TOOLTIP_CLICK_SLOP_PX > 0,
  true,
  'click slop should be positive so tiny jitter still pins'
);

// Selection rules: pin / toggle off / switch / empty dismiss.
assertEqual(
  resolveFriendDotClickSelection(null, 'a').kind,
  'pin',
  'click unselected pin should pin'
);
assertEqual(
  (resolveFriendDotClickSelection(null, 'a') as { markerId: string }).markerId,
  'a',
  'pin targets clicked marker'
);
assertEqual(
  resolveFriendDotClickSelection('a', 'a').kind,
  'unpin',
  'click selected pin should unpin'
);
assertEqual(
  resolveFriendDotClickSelection('a', 'b').kind,
  'switch',
  'click other pin while selected should switch'
);
assertEqual(
  (resolveFriendDotClickSelection('a', 'b') as { markerId: string }).markerId,
  'b',
  'switch targets the newly clicked marker'
);
assertEqual(
  resolveFriendDotClickSelection('a', null).kind,
  'unpin',
  'empty click while selected should unpin'
);
assertEqual(
  resolveFriendDotClickSelection(null, null).kind,
  'none',
  'empty click while unselected is a no-op'
);

console.log('friend-dot tooltip tests passed');
