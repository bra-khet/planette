// CHANGED: Cover Phase 4 GlobeScene idle pause on document visibility change.
// WHY: Always-on widgets should not keep requestAnimationFrame running while hidden.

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

type VisibilityListener = () => void;

const originalDocument = globalThis.document;
const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;

let hidden = false;
const visibilityListeners = new Set<VisibilityListener>();
let nextFrameId = 1;
const pendingFrames = new Map<number, FrameRequestCallback>();

function installGlobals() {
  hidden = false;
  visibilityListeners.clear();
  pendingFrames.clear();
  nextFrameId = 1;

  const documentStub = {
    get hidden() {
      return hidden;
    },
    addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
      if (type === 'visibilitychange' && typeof listener === 'function') {
        visibilityListeners.add(listener as VisibilityListener);
      }
    },
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
      if (type === 'visibilitychange' && typeof listener === 'function') {
        visibilityListeners.delete(listener as VisibilityListener);
      }
    },
  };

  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: documentStub,
  });

  globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
    const id = nextFrameId++;
    pendingFrames.set(id, callback);
    return id;
  }) as typeof requestAnimationFrame;

  globalThis.cancelAnimationFrame = ((id: number) => {
    pendingFrames.delete(id);
  }) as typeof cancelAnimationFrame;
}

function restoreGlobals() {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: originalDocument,
  });
  globalThis.requestAnimationFrame = originalRequestAnimationFrame;
  globalThis.cancelAnimationFrame = originalCancelAnimationFrame;
}

function setHidden(nextHidden: boolean) {
  hidden = nextHidden;
  for (const listener of visibilityListeners) {
    listener();
  }
}

/**
 * Mirrors GlobeScene visibility/manual stop policy without constructing WebGL.
 * Keep in sync with GlobeScene.start/stop/syncVisibilityPlayback.
 */
class VisibilityProbe {
  animationId: number | null = null;
  manuallyStopped = false;
  visibilityPaused = false;
  sunRefreshCount = 0;
  readonly onVisibilityChange = () => {
    this.syncVisibilityPlayback(true);
  };

  constructor() {
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.start();
  }

  start() {
    this.manuallyStopped = false;
    this.syncVisibilityPlayback(false);
  }

  stop() {
    this.manuallyStopped = true;
    this.stopAnimationLoop();
  }

  dispose() {
    this.manuallyStopped = true;
    this.stopAnimationLoop();
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  private syncVisibilityPlayback(forceSunRefresh: boolean): void {
    if (document.hidden) {
      this.visibilityPaused = true;
      this.stopAnimationLoop();
      return;
    }

    const wasPaused = this.visibilityPaused;
    this.visibilityPaused = false;

    if (this.manuallyStopped) {
      this.stopAnimationLoop();
      return;
    }

    if (forceSunRefresh || wasPaused) {
      this.sunRefreshCount += 1;
    }

    this.startAnimationLoop();
  }

  private startAnimationLoop(): void {
    if (
      this.animationId == null &&
      !this.manuallyStopped &&
      !this.visibilityPaused
    ) {
      this.animationId = requestAnimationFrame(() => {
        this.animationId = null;
      });
    }
  }

  private stopAnimationLoop(): void {
    if (this.animationId != null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}

installGlobals();

try {
  const probe = new VisibilityProbe();
  assertEqual(visibilityListeners.size, 1, 'visibility listener registered');
  assert(probe.animationId != null, 'loop should start while visible');

  setHidden(true);
  assertEqual(probe.animationId, null, 'loop should pause when document is hidden');
  assertEqual(pendingFrames.size, 0, 'hidden pause should cancel pending frames');
  assertEqual(probe.visibilityPaused, true, 'visibilityPaused while hidden');

  setHidden(false);
  assert(probe.animationId != null, 'loop should resume when document is visible');
  assertEqual(probe.sunRefreshCount, 1, 'resume should force a sun refresh path once');
  assertEqual(probe.visibilityPaused, false, 'visibilityPaused cleared when visible');

  probe.stop();
  assertEqual(probe.animationId, null, 'manual stop should halt the loop');
  setHidden(true);
  setHidden(false);
  assertEqual(
    probe.animationId,
    null,
    'manual stop should stay stopped across visibility flips'
  );

  probe.start();
  assert(probe.animationId != null, 'manual start should restart the loop while visible');

  probe.dispose();
  assertEqual(visibilityListeners.size, 0, 'dispose should remove visibility listener');
  assertEqual(probe.animationId, null, 'dispose should stop animation loop');

  console.log('globe visibility tests passed');
} finally {
  restoreGlobals();
}
