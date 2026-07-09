// CHANGED: Define how globe day/night material consumes SunState.
// WHY: Globe lighting must stay synced to the shared sun-position authority.

import {
  createAtmosphereMaterial,
  createAtmosphereMesh,
  createDayNightMaterial,
  DEFAULT_ATMOSPHERE_RADIUS,
  sunStateToVector3,
  updateDayNightMaterial,
} from './DayNightShader.js';
import { getSunState } from '../time/sun-position.js';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertClose(actual: number, expected: number, label: string) {
  assert(
    Math.abs(actual - expected) < 1e-9,
    `${label}: expected ${expected}, got ${actual}`
  );
}

const noonState = getSunState(new Date('2024-03-20T12:00:00Z'));
const noonVector = sunStateToVector3(noonState);

assertClose(noonVector.length(), 1, 'sun vector length');
assertClose(noonVector.x, noonState.direction.x, 'sun vector x');
assertClose(noonVector.y, noonState.direction.y, 'sun vector y');
assertClose(noonVector.z, noonState.direction.z, 'sun vector z');

const material = createDayNightMaterial(noonState);
const initialUniform = material.uniforms.uSunDirection.value;

assertClose(initialUniform.x, noonState.direction.x, 'initial uniform x');
assertClose(initialUniform.y, noonState.direction.y, 'initial uniform y');
assertClose(initialUniform.z, noonState.direction.z, 'initial uniform z');

const laterState = getSunState(new Date('2024-06-20T20:51:00Z'));
updateDayNightMaterial(material, laterState);

const updatedUniform = material.uniforms.uSunDirection.value;
assert(
  updatedUniform === initialUniform,
  'update should mutate the existing uniform vector to avoid shader churn'
);
assertClose(updatedUniform.x, laterState.direction.x, 'updated uniform x');
assertClose(updatedUniform.y, laterState.direction.y, 'updated uniform y');
assertClose(updatedUniform.z, laterState.direction.z, 'updated uniform z');

material.dispose();

const atmosphereMaterial = createAtmosphereMaterial();
assert(
  atmosphereMaterial.transparent === true,
  'atmosphere material should be transparent'
);
assert(
  atmosphereMaterial.uniforms.uIntensity.value > 0,
  'atmosphere intensity should be positive'
);
assert(
  atmosphereMaterial.uniforms.uPower.value > 1,
  'atmosphere fresnel power should be > 1'
);

const atmosphereMesh = createAtmosphereMesh();
assert(
  Math.abs(atmosphereMesh.geometry.parameters.radius - DEFAULT_ATMOSPHERE_RADIUS) < 1e-9,
  'atmosphere shell radius'
);
assertEqual(atmosphereMesh.name, 'planette-atmosphere', 'atmosphere mesh name');

atmosphereMaterial.dispose();
atmosphereMesh.geometry.dispose();
atmosphereMesh.material.dispose();

console.log('day-night shader tests passed');

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}
