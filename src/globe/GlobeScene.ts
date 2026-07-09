// src/globe/GlobeScene.ts
// BUG FIX: Sun-state lighting authority
// Fix: Replace hardcoded static lights with getSunState()-driven day/night shader updates.
// Sync: Keep src/globe/DayNightShader.ts and src/time/sun-position.ts aligned on SunState.direction.
// CHANGED: Wire the Phase 1 sun state into the visible globe material.
// WHY: Tauri dev should show the real day/night terminator instead of a placeholder lit sphere.

import * as THREE from 'three';

import {
  createDayNightMaterial,
  updateDayNightMaterial,
} from './DayNightShader.js';
import {
  buildFriendDotMarkers,
  createFriendDotsGroup,
  disposeFriendDotsGroup,
  syncFriendDotsGroup,
} from './friend-dots.js';
import { GlobeDragControls } from './globe-drag-controls.js';
import type { ImportedProfile } from '../friends/types.js';
import { getSunState, type SunState } from '../time/sun-position.js';

export interface GlobeOptions {
  canvas: HTMLCanvasElement;
  autoRotateSpeed?: number;
  clock?: () => Date;
  sunUpdateIntervalMs?: number;
}

export class GlobeScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private globe: THREE.Mesh;
  private globeMaterial: THREE.ShaderMaterial;
  private friendDotsGroup: THREE.Group;
  private dragControls: GlobeDragControls;
  private importedProfiles: ImportedProfile[] = [];
  private animationId: number | null = null;
  private autoRotateSpeed: number;
  private clock: () => Date;
  private currentSunState: SunState;
  private sunUpdateIntervalMs: number;
  private nextSunUpdateAt = 0;
  private manuallyStopped = false;
  private visibilityPaused = false;
  private readonly onVisibilityChange = () => {
    this.syncVisibilityPlayback(true);
  };

  constructor({
    canvas,
    autoRotateSpeed = 0.0015,
    clock = () => new Date(),
    sunUpdateIntervalMs = 1_000,
  }: GlobeOptions) {
    this.autoRotateSpeed = autoRotateSpeed;
    this.clock = clock;
    this.sunUpdateIntervalMs = sunUpdateIntervalMs;
    this.currentSunState = getSunState(this.clock());

    // Renderer sized to canvas element (will resize on window)
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

    this.scene = new THREE.Scene();

    // Camera looking at origin
    this.camera = new THREE.PerspectiveCamera(
      45,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      100
    );
    this.camera.position.set(0, 0, 2.8);

    // Globe: procedural day/night sphere until texture loading lands.
    const geometry = new THREE.SphereGeometry(1, 48, 48);
    this.globeMaterial = createDayNightMaterial(this.currentSunState);
    this.globe = new THREE.Mesh(geometry, this.globeMaterial);
    this.scene.add(this.globe);

    // BUG FIX: Friend dot globe anchoring
    // Fix: Parent friend dots to the rotating globe mesh instead of the scene so dots stay glued to longitude/latitude.
    // Sync: Keep src/globe/friend-dots.ts createFriendDotsGroup(parent) anchoring contract aligned.
    this.friendDotsGroup = createFriendDotsGroup(this.globe);

    // BUG FIX: Globe drag rotation
    // Fix: Wire pointer-drag controls to the same globe root that auto-rotation and friend-dot anchoring use.
    // Sync: Keep src/globe/globe-drag-controls.ts and #globe-canvas cursor/touch-action styles aligned.
    this.dragControls = new GlobeDragControls(canvas, this.globe);

    this.refreshSunState(true);

    // Resize handling (widget can be resized by user)
    window.addEventListener('resize', () => this.handleResize());
    // CHANGED: Pause the render loop while the document is hidden.
    // WHY: Phase 4 widget feel — long-running always-on-top buddies should not burn CPU minimized.
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    // Initial size sync (in case canvas not yet laid out perfectly)
    setTimeout(() => this.handleResize(), 0);

    this.start();
  }

  private handleResize() {
    const canvas = this.renderer.domElement;
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 320;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private animate = () => {
    this.animationId = requestAnimationFrame(this.animate);

    this.refreshSunState();

    // Slow auto-rotate keeps the terminator readable before drag controls land.
    this.globe.rotation.y += this.autoRotateSpeed;

    this.renderer.render(this.scene, this.camera);
  };

  private refreshSunState(force = false) {
    const now = this.clock();
    const nowMs = now.getTime();

    if (!force && nowMs < this.nextSunUpdateAt) {
      return;
    }

    this.currentSunState = getSunState(now);
    updateDayNightMaterial(this.globeMaterial, this.currentSunState);
    this.refreshFriendDots();
    this.nextSunUpdateAt = nowMs + this.sunUpdateIntervalMs;
  }

  private refreshFriendDots(): void {
    syncFriendDotsGroup(
      this.friendDotsGroup,
      buildFriendDotMarkers(this.importedProfiles, this.currentSunState)
    );
  }

  setImportedProfiles(importedProfiles: ImportedProfile[]): void {
    this.importedProfiles = cloneImportedProfiles(importedProfiles);
    this.refreshFriendDots();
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
    // BUG FIX: Globe drag rotation
    // Fix: Dispose pointer listeners with the WebGL scene so closed/recreated widgets do not keep stale drag handlers.
    // Sync: Keep src/globe/globe-drag-controls.ts listener registrations aligned.
    this.dragControls.dispose();
    disposeFriendDotsGroup(this.friendDotsGroup);
    this.friendDotsGroup.removeFromParent();
    this.globe.geometry.dispose();
    this.globeMaterial.dispose();
    this.renderer.dispose();
  }

  private syncVisibilityPlayback(forceSunRefresh: boolean): void {
    if (typeof document !== 'undefined' && document.hidden) {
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
      this.refreshSunState(true);
    }

    this.startAnimationLoop();
  }

  private startAnimationLoop(): void {
    if (
      this.animationId == null &&
      !this.manuallyStopped &&
      !this.visibilityPaused
    ) {
      this.animate();
    }
  }

  private stopAnimationLoop(): void {
    if (this.animationId != null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}

// Convenience factory if imported directly
export function createGlobeScene(opts: GlobeOptions) {
  return new GlobeScene(opts);
}

function cloneImportedProfiles(importedProfiles: ImportedProfile[]): ImportedProfile[] {
  return importedProfiles.map((profile) => ({
    ...profile,
    locations: profile.locations.map((location) => ({ ...location })),
  }));
}
