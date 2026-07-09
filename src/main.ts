// CHANGED: Bootstrap GlobeScene, profile UI, settings prefs, and profile-to-dot state updates.
// WHY: Manual friends and widget settings should persist and appear on the local-first globe buddy.

import { GlobeScene } from './globe/GlobeScene';
import { createTauriProfilesStore } from './friends/tauri-profiles-storage';
import { createTauriSettingsStore } from './settings/tauri-settings-storage';
import {
  applyAlwaysOnTop,
  createTauriAlwaysOnTopWindowApi,
} from './settings/window-prefs';
import { SettingsStateController } from './state/settings-controller';
import { ProfilesStateController } from './state/store';
import { globeEmptyFriendsHint } from './ui/empty-states';
import { mountProfilePanel } from './ui/ProfilePanel';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('globe-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    console.error('planette: #globe-canvas not found');
    return;
  }

  // Create the globe. This is the visual heart of the desktop buddy.
  const globe = new GlobeScene({
    canvas,
    autoRotateSpeed: 0.0018, // slow, pleasant idle rotation for widget feel
  });

  // CHANGED: Suppress WebView right-click "Copy" on the globe canvas.
  // WHY: OS context menu copies a transparent planet frame and confuses QR clipboard import QA.
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  // Expose for debugging / future HUD controls (Phase 1+)
  (window as any).__planetteGlobe = globe;

  const emptyHint = document.getElementById('globe-empty-hint');
  const profilePanel = document.getElementById('profiles-panel');
  const disposers: Array<() => void> = [];

  if (profilePanel) {
    const profilesState = new ProfilesStateController(createTauriProfilesStore());
    const settingsState = new SettingsStateController(createTauriSettingsStore());
    let alwaysOnTopWindow: Awaited<ReturnType<typeof createTauriAlwaysOnTopWindowApi>> | null =
      null;
    let lastAppliedAlwaysOnTop: boolean | undefined;

    const applyWindowAlwaysOnTop = async (alwaysOnTop: boolean): Promise<void> => {
      if (!alwaysOnTopWindow) {
        alwaysOnTopWindow = await createTauriAlwaysOnTopWindowApi();
      }
      if (!alwaysOnTopWindow) {
        // Browser/Vite-only smoke: pref still persists; shell flag is N/A.
        return;
      }
      await applyAlwaysOnTop(alwaysOnTop, alwaysOnTopWindow);
      lastAppliedAlwaysOnTop = alwaysOnTop;
    };

    void createTauriAlwaysOnTopWindowApi().then(async (api) => {
      alwaysOnTopWindow = api;
      // Re-apply current preference once the window bridge is ready.
      try {
        await applyWindowAlwaysOnTop(settingsState.getSnapshot().settings.alwaysOnTop);
      } catch (error) {
        console.warn(
          'planette: always-on-top apply failed on startup',
          error instanceof Error ? error.message : error
        );
      }
    });

    disposers.push(
      profilesState.subscribe((snapshot) => {
        globe.setImportedProfiles(snapshot.document.imported);
        if (emptyHint) {
          const hint = globeEmptyFriendsHint(snapshot.document.imported.length);
          if (hint) {
            emptyHint.hidden = false;
            emptyHint.textContent = hint;
          } else {
            emptyHint.hidden = true;
            emptyHint.textContent = '';
          }
        }
      })
    );

    disposers.push(
      settingsState.subscribe((snapshot) => {
        globe.applySettings(snapshot.settings);
        // Avoid double-applying the same shell flag (toggle path already applies + verifies).
        if (snapshot.settings.alwaysOnTop === lastAppliedAlwaysOnTop) {
          return;
        }
        void applyWindowAlwaysOnTop(snapshot.settings.alwaysOnTop).catch((error) => {
          console.warn(
            'planette: always-on-top apply failed',
            error instanceof Error ? error.message : error
          );
        });
      })
    );

    disposers.push(mountProfilePanel(profilePanel, profilesState, {
      settingsController: settingsState,
      applyWindowAlwaysOnTop,
    }));
  }

  // Graceful stop on unload (widget may be closed/minimized)
  window.addEventListener('beforeunload', () => {
    for (const dispose of disposers) {
      dispose();
    }
    globe.dispose();
  });
});
