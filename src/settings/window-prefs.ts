// CHANGED: Thin always-on-top bridge for settings persistence.
// WHY: Settings UI should request window behavior without coupling to Tauri in pure tests/browser.
// BUG FIX: Always-on-top setting saved but did not stick above other windows
// Fix: Require core:window:allow-set-always-on-top (default set only allows isAlwaysOnTop read) and surface apply failures.
// Sync: src-tauri/capabilities/default.json must include core:window:allow-set-always-on-top.

export interface AlwaysOnTopWindowApi {
  setAlwaysOnTop(value: boolean): Promise<void>;
  isAlwaysOnTop?(): Promise<boolean>;
}

export async function applyAlwaysOnTop(
  alwaysOnTop: boolean,
  windowApi?: AlwaysOnTopWindowApi | null
): Promise<void> {
  if (!windowApi) {
    return;
  }

  await windowApi.setAlwaysOnTop(alwaysOnTop);

  // Optional verify so permission/shell failures are not silent after a successful-looking toggle.
  if (typeof windowApi.isAlwaysOnTop === 'function') {
    const applied = await windowApi.isAlwaysOnTop();
    if (applied !== alwaysOnTop) {
      throw new Error(
        alwaysOnTop
          ? 'Always on top did not apply (window stayed normal)'
          : 'Could not clear always on top'
      );
    }
  }
}

/**
 * Best-effort Tauri current-window adapter.
 * Returns null outside the Tauri WebView so Vite browser smoke still works.
 */
export async function createTauriAlwaysOnTopWindowApi(): Promise<AlwaysOnTopWindowApi | null> {
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const current = getCurrentWindow();
    return {
      setAlwaysOnTop: (value: boolean) => current.setAlwaysOnTop(value),
      isAlwaysOnTop: () => current.isAlwaysOnTop(),
    };
  } catch {
    return null;
  }
}
