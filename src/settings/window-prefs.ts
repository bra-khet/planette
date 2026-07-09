// CHANGED: Thin always-on-top bridge for settings persistence.
// WHY: Settings UI should request window behavior without coupling to Tauri in pure tests/browser.

export interface AlwaysOnTopWindowApi {
  setAlwaysOnTop(value: boolean): Promise<void>;
}

export async function applyAlwaysOnTop(
  alwaysOnTop: boolean,
  windowApi?: AlwaysOnTopWindowApi | null
): Promise<void> {
  if (!windowApi) {
    return;
  }

  await windowApi.setAlwaysOnTop(alwaysOnTop);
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
    };
  } catch {
    return null;
  }
}
