// CHANGED: Replaced Tauri greet demo with Phase 0 GlobeScene bootstrap.
// WHY: Roadmap Phase 0 deliverable requires a runnable Three.js spinning sphere widget.

import { GlobeScene } from './globe/GlobeScene';
import { createTauriProfilesStore } from './friends/tauri-profiles-storage';
import { ProfilesStateController } from './state/store';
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

  // Expose for debugging / future HUD controls (Phase 1+)
  (window as any).__planetteGlobe = globe;

  const profilePanel = document.getElementById('profiles-panel');
  if (profilePanel) {
    const profilesState = new ProfilesStateController(createTauriProfilesStore());
    const disposeProfilePanel = mountProfilePanel(profilePanel, profilesState);
    window.addEventListener('beforeunload', disposeProfilePanel);
  }

  // Graceful stop on unload (widget may be closed/minimized)
  window.addEventListener('beforeunload', () => globe.dispose());
});
