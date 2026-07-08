// CHANGED: Add the Phase 1 sun-position authority used by globe lighting and status code.
// WHY: The roadmap requires one pure, testable source for real-time day/night illumination.

const MS_PER_DAY = 86_400_000;
const UNIX_EPOCH_JULIAN_DAY = 2_440_587.5;
const J2000_JULIAN_DAY = 2_451_545.0;
const FULL_CIRCLE_DEGREES = 360;

export interface GeographicPoint {
  lat: number;
  lon: number;
}

export interface UnitVector3 {
  x: number;
  y: number;
  z: number;
}

export interface SunState {
  at: Date;
  julianDay: number;
  subsolar: GeographicPoint;
  direction: UnitVector3;
}

export function getSunState(at: Date = new Date()): SunState {
  assertValidDate(at);

  const timestamp = new Date(at.getTime());
  const julianDay = toJulianDay(timestamp);
  const daysSinceJ2000 = julianDay - J2000_JULIAN_DAY;

  const meanLongitude = normalizeDegrees(280.460 + 0.9856474 * daysSinceJ2000);
  const meanAnomaly = normalizeDegrees(357.528 + 0.9856003 * daysSinceJ2000);
  const eclipticLongitude = normalizeDegrees(
    meanLongitude
      + 1.915 * sinDeg(meanAnomaly)
      + 0.020 * sinDeg(2 * meanAnomaly)
  );
  const obliquity = 23.439 - 0.0000004 * daysSinceJ2000;

  const rightAscension = normalizeDegrees(
    radToDeg(Math.atan2(
      cosDeg(obliquity) * sinDeg(eclipticLongitude),
      cosDeg(eclipticLongitude)
    ))
  );
  const declination = radToDeg(Math.asin(
    sinDeg(obliquity) * sinDeg(eclipticLongitude)
  ));
  const greenwichSiderealTime = getGreenwichMeanSiderealTime(julianDay);
  const greenwichHourAngle = normalizeDegrees(greenwichSiderealTime - rightAscension);

  const subsolar = {
    lat: clamp(declination, -90, 90),
    lon: normalizeLongitude(-greenwichHourAngle),
  };

  return {
    at: timestamp,
    julianDay,
    subsolar,
    direction: latLonToUnitVector(subsolar.lat, subsolar.lon),
  };
}

export function getSubsolarPoint(at: Date = new Date()): GeographicPoint {
  return getSunState(at).subsolar;
}

export function getSunDirection(at: Date = new Date()): UnitVector3 {
  return getSunState(at).direction;
}

export function latLonToUnitVector(lat: number, lon: number): UnitVector3 {
  const latRad = degToRad(lat);
  const lonRad = degToRad(lon);
  const cosLat = Math.cos(latRad);

  return {
    x: cleanZero(cosLat * Math.sin(lonRad)),
    y: cleanZero(Math.sin(latRad)),
    z: cleanZero(cosLat * Math.cos(lonRad)),
  };
}

export function normalizeLongitude(lon: number): number {
  const normalized = ((lon + 180) % FULL_CIRCLE_DEGREES + FULL_CIRCLE_DEGREES)
    % FULL_CIRCLE_DEGREES - 180;

  return cleanZero(normalized === -180 ? 180 : normalized);
}

function toJulianDay(date: Date): number {
  return date.getTime() / MS_PER_DAY + UNIX_EPOCH_JULIAN_DAY;
}

function getGreenwichMeanSiderealTime(julianDay: number): number {
  const daysSinceJ2000 = julianDay - J2000_JULIAN_DAY;
  const centuriesSinceJ2000 = daysSinceJ2000 / 36_525;

  return normalizeDegrees(
    280.46061837
      + 360.98564736629 * daysSinceJ2000
      + 0.000387933 * centuriesSinceJ2000 * centuriesSinceJ2000
      - (centuriesSinceJ2000 * centuriesSinceJ2000 * centuriesSinceJ2000) / 38_710_000
  );
}

function normalizeDegrees(degrees: number): number {
  return ((degrees % FULL_CIRCLE_DEGREES) + FULL_CIRCLE_DEGREES)
    % FULL_CIRCLE_DEGREES;
}

function assertValidDate(date: Date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error('Expected a valid Date for sun-position calculation');
  }
}

function sinDeg(degrees: number): number {
  return Math.sin(degToRad(degrees));
}

function cosDeg(degrees: number): number {
  return Math.cos(degToRad(degrees));
}

function degToRad(degrees: number): number {
  return degrees * Math.PI / 180;
}

function radToDeg(radians: number): number {
  return radians * 180 / Math.PI;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function cleanZero(value: number): number {
  return Math.abs(value) < 1e-12 ? 0 : value;
}
