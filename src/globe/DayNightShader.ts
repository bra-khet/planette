// BUG FIX: Sun-state lighting authority
// Fix: Add a day/night shader material whose sun vector comes from SunState instead of hardcoded scene lights.
// Sync: Keep src/time/sun-position.ts SunState.direction compatible with this shader uniform.
// CHANGED: Create a procedural globe material with daylight, night, twilight, and guide-line styling.
// WHY: Phase 1 needs a visible terminator before texture loading and richer controls land.

import * as THREE from 'three';

import type { SunState } from '../time/sun-position.js';

export interface DayNightMaterialOptions {
  dayColor?: THREE.ColorRepresentation;
  nightColor?: THREE.ColorRepresentation;
  twilightColor?: THREE.ColorRepresentation;
  terminatorSoftness?: number;
  gridStrength?: number;
}

const DAY_NIGHT_VERTEX_SHADER = `
  varying vec3 vLocalNormal;
  varying vec3 vViewNormal;

  void main() {
    vLocalNormal = normalize(normal);
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DAY_NIGHT_FRAGMENT_SHADER = `
  uniform vec3 uSunDirection;
  uniform vec3 uDayColor;
  uniform vec3 uNightColor;
  uniform vec3 uTwilightColor;
  uniform float uTerminatorSoftness;
  uniform float uGridStrength;

  varying vec3 vLocalNormal;
  varying vec3 vViewNormal;

  float gridLine(float value, float frequency, float width) {
    float wave = abs(sin(value * frequency));
    return 1.0 - smoothstep(0.0, width, wave);
  }

  void main() {
    vec3 normal = normalize(vLocalNormal);
    float sunDot = dot(normal, normalize(uSunDirection));
    float dayBlend = smoothstep(-uTerminatorSoftness, uTerminatorSoftness, sunDot);
    float twilightBlend = 1.0 - smoothstep(0.0, uTerminatorSoftness * 2.35, abs(sunDot));

    vec3 color = mix(uNightColor, uDayColor, dayBlend);
    color = mix(color, uTwilightColor, twilightBlend * 0.5);

    float latitude = asin(clamp(normal.y, -1.0, 1.0));
    float longitude = atan(normal.x, normal.z);
    float latitudeLine = gridLine(latitude, 12.0, 0.035);
    float longitudeLine = gridLine(longitude, 24.0, 0.032);
    float grid = max(latitudeLine, longitudeLine);
    vec3 gridColor = mix(vec3(0.20, 0.37, 0.68), vec3(0.68, 0.83, 1.0), dayBlend);
    color += grid * uGridStrength * gridColor;

    // Soft limb glow so the planet edge reads as atmosphere even without a shell mesh.
    float rim = pow(1.0 - abs(vViewNormal.z), 1.65);
    color += rim * vec3(0.08, 0.16, 0.34);

    gl_FragColor = vec4(color, 1.0);
  }
`;

// CHANGED: Add a lightweight fresnel atmosphere shell for Phase 4 visual polish.
// WHY: A subtle limb glow makes the widget feel less "flat sphere" without NASA textures.
const ATMOSPHERE_VERTEX_SHADER = `
  varying vec3 vViewNormal;

  void main() {
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = `
  uniform vec3 uAtmosphereColor;
  uniform float uIntensity;
  uniform float uPower;

  varying vec3 vViewNormal;

  void main() {
    float fresnel = pow(1.0 - abs(normalize(vViewNormal).z), uPower);
    float alpha = clamp(fresnel * uIntensity, 0.0, 0.85);
    gl_FragColor = vec4(uAtmosphereColor, alpha);
  }
`;

export interface AtmosphereMaterialOptions {
  color?: THREE.ColorRepresentation;
  intensity?: number;
  power?: number;
}

export const DEFAULT_ATMOSPHERE_RADIUS = 1.045;

export function createDayNightMaterial(
  sunState: SunState,
  options: DayNightMaterialOptions = {}
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDirection: { value: sunStateToVector3(sunState) },
      uDayColor: { value: new THREE.Color(options.dayColor ?? 0x2f75c8) },
      uNightColor: { value: new THREE.Color(options.nightColor ?? 0x020817) },
      uTwilightColor: { value: new THREE.Color(options.twilightColor ?? 0xf2a65a) },
      uTerminatorSoftness: { value: options.terminatorSoftness ?? 0.08 },
      uGridStrength: { value: options.gridStrength ?? 0.085 },
    },
    vertexShader: DAY_NIGHT_VERTEX_SHADER,
    fragmentShader: DAY_NIGHT_FRAGMENT_SHADER,
  });
}

export function updateDayNightMaterial(
  material: THREE.ShaderMaterial,
  sunState: SunState
) {
  const sunDirection = material.uniforms.uSunDirection.value as THREE.Vector3;

  sunDirection
    .set(
      sunState.direction.x,
      sunState.direction.y,
      sunState.direction.z
    )
    .normalize();
}

export function sunStateToVector3(sunState: SunState): THREE.Vector3 {
  return new THREE.Vector3(
    sunState.direction.x,
    sunState.direction.y,
    sunState.direction.z
  ).normalize();
}

export function createAtmosphereMaterial(
  options: AtmosphereMaterialOptions = {}
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtmosphereColor: {
        value: new THREE.Color(options.color ?? 0x6eb6ff),
      },
      uIntensity: { value: options.intensity ?? 0.72 },
      uPower: { value: options.power ?? 2.4 },
    },
    vertexShader: ATMOSPHERE_VERTEX_SHADER,
    fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

export function createAtmosphereMesh(
  radius = DEFAULT_ATMOSPHERE_RADIUS,
  options: AtmosphereMaterialOptions = {}
): THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 48),
    createAtmosphereMaterial(options)
  );
  mesh.name = 'planette-atmosphere';
  mesh.renderOrder = 1;
  return mesh;
}
