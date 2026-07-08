// src/globe/GlobeScene.ts
// Phase 0 hello-world spinning globe (simple lit sphere).
// CHANGED: Initial Three.js widget implementation.
// WHY: Satisfy Phase 0 deliverable — runnable frameless widget showing a live rotating globe.
// Later phases: replace with day/night shader, textures, sun vector, friend dots, OrbitControls, etc.

import * as THREE from 'three';

export interface GlobeOptions {
  canvas: HTMLCanvasElement;
  autoRotateSpeed?: number;
}

export class GlobeScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private globe: THREE.Mesh;
  private animationId: number | null = null;
  private autoRotateSpeed: number;

  constructor({ canvas, autoRotateSpeed = 0.0015 }: GlobeOptions) {
    this.autoRotateSpeed = autoRotateSpeed;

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

    // Globe: simple sphere (will evolve to textured + day/night)
    const geometry = new THREE.SphereGeometry(1, 48, 48);
    const material = new THREE.MeshPhongMaterial({
      color: 0x2f6db5, // earth-ish blue base for v0
      shininess: 8,
      flatShading: false,
    });
    this.globe = new THREE.Mesh(geometry, material);
    this.scene.add(this.globe);

    // Simple lighting to give 3D "terminator-ish" feel even in Phase 0
    const ambient = new THREE.AmbientLight(0x404040, 0.7);
    this.scene.add(ambient);

    const sunLight = new THREE.DirectionalLight(0xfff2cc, 1.0);
    sunLight.position.set(2, 1, 2);
    this.scene.add(sunLight);

    // Subtle rim / back light
    const backLight = new THREE.DirectionalLight(0x112244, 0.4);
    backLight.position.set(-3, -1, -2);
    this.scene.add(backLight);

    // Resize handling (widget can be resized by user)
    window.addEventListener('resize', () => this.handleResize());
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

    // Slow auto-rotate (Phase 0). Future: driven by real sun or user drag.
    this.globe.rotation.y += this.autoRotateSpeed;

    this.renderer.render(this.scene, this.camera);
  };

  start() {
    if (this.animationId == null) {
      this.animate();
    }
  }

  stop() {
    if (this.animationId != null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  dispose() {
    this.stop();
    this.globe.geometry.dispose();
    (this.globe.material as THREE.Material).dispose();
    this.renderer.dispose();
  }
}

// Convenience factory if imported directly
export function createGlobeScene(opts: GlobeOptions) {
  return new GlobeScene(opts);
}
