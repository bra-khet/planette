// CHANGED: Define the drag-to-rotate globe control contract before implementation.
// WHY: The canvas advertised drag interaction, but pointer movement did not rotate the globe.

import {
  DEFAULT_GLOBE_DRAG_SENSITIVITY,
  GlobeDragControls,
} from './globe-drag-controls.js';

type Listener = (event: TestPointerEvent) => void;
type ListenerMap = Record<string, Listener[]>;

interface TestPointerEvent {
  pointerId: number;
  clientX: number;
  clientY: number;
  button?: number;
  defaultPrevented: boolean;
  preventDefault: () => void;
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function assertClose(actual: number, expected: number, label: string) {
  assert(
    Math.abs(actual - expected) < 1e-9,
    `${label}: expected ${expected}, got ${actual}`
  );
}

class TestCanvas {
  readonly listeners: ListenerMap = {};
  readonly capturedPointers: number[] = [];
  readonly releasedPointers: number[] = [];

  addEventListener(type: string, listener: Listener): void {
    this.listeners[type] = [...(this.listeners[type] ?? []), listener];
  }

  removeEventListener(type: string, listener: Listener): void {
    this.listeners[type] = (this.listeners[type] ?? []).filter((entry) => entry !== listener);
  }

  setPointerCapture(pointerId: number): void {
    this.capturedPointers.push(pointerId);
  }

  releasePointerCapture(pointerId: number): void {
    this.releasedPointers.push(pointerId);
  }

  dispatch(type: string, init: Omit<TestPointerEvent, 'defaultPrevented' | 'preventDefault'>) {
    const event: TestPointerEvent = {
      ...init,
      defaultPrevented: false,
      preventDefault() {
        event.defaultPrevented = true;
      },
    };

    for (const listener of this.listeners[type] ?? []) {
      listener(event);
    }

    return event;
  }

  listenerCount(): number {
    return Object.values(this.listeners).reduce((total, listeners) => total + listeners.length, 0);
  }
}

const canvas = new TestCanvas();
const globe = { rotation: { x: 0, y: 0 } };
const controls = new GlobeDragControls(canvas as unknown as HTMLCanvasElement, globe);

const down = canvas.dispatch('pointerdown', {
  pointerId: 7,
  button: 0,
  clientX: 100,
  clientY: 80,
});
assertEqual(down.defaultPrevented, true, 'primary pointerdown should prevent default drag behavior');
assertEqual(canvas.capturedPointers[0], 7, 'primary pointer should be captured');
assertEqual(controls.isDragging(), false, 'pointerdown alone should not count as drag yet');
assertEqual(controls.isPointerDown(), true, 'pointerdown should track active pointer');

canvas.dispatch('pointermove', {
  pointerId: 3,
  clientX: 240,
  clientY: 180,
});
assertClose(globe.rotation.y, 0, 'non-active pointer should not rotate y');
assertClose(globe.rotation.x, 0, 'non-active pointer should not rotate x');

// Sub-slop movement should not engage drag (keeps friend-dot clicks free).
canvas.dispatch('pointermove', {
  pointerId: 7,
  clientX: 102,
  clientY: 81,
});
assertEqual(controls.isDragging(), false, 'sub-slop movement should not engage drag');
assertClose(globe.rotation.y, 0, 'sub-slop movement should not rotate y');

const move = canvas.dispatch('pointermove', {
  pointerId: 7,
  clientX: 130,
  clientY: 70,
});
assertEqual(move.defaultPrevented, true, 'active pointermove should prevent default drag behavior');
assertEqual(controls.isDragging(), true, 'movement past slop should engage drag');

// First frame past slop only engages; subsequent move applies rotation.
const move2 = canvas.dispatch('pointermove', {
  pointerId: 7,
  clientX: 160,
  clientY: 60,
});
assertEqual(move2.defaultPrevented, true, 'engaged drag move should prevent default');
assertClose(
  globe.rotation.y,
  30 * DEFAULT_GLOBE_DRAG_SENSITIVITY,
  'horizontal drag should rotate globe longitude'
);
assertClose(
  globe.rotation.x,
  -10 * DEFAULT_GLOBE_DRAG_SENSITIVITY,
  'vertical drag should rotate globe latitude'
);

canvas.dispatch('pointerup', {
  pointerId: 7,
  clientX: 130,
  clientY: 70,
});
assertEqual(canvas.releasedPointers[0], 7, 'pointer should release after drag ends');
assertEqual(controls.isDragging(), false, 'controls should leave active drag after pointerup');

canvas.dispatch('pointermove', {
  pointerId: 7,
  clientX: 260,
  clientY: 120,
});
assertClose(
  globe.rotation.y,
  30 * DEFAULT_GLOBE_DRAG_SENSITIVITY,
  'movement after pointerup should not rotate globe'
);

const rightClick = canvas.dispatch('pointerdown', {
  pointerId: 9,
  button: 2,
  clientX: 20,
  clientY: 20,
});
assertEqual(rightClick.defaultPrevented, false, 'non-primary pointerdown should not be captured');
assertEqual(controls.isDragging(), false, 'non-primary pointerdown should not start drag');

controls.dispose();
assertEqual(canvas.listenerCount(), 0, 'dispose should remove pointer listeners');

console.log('globe drag controls tests passed');
