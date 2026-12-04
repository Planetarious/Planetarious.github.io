/**
 * Planetarious.js v1.0.0
 * Zero-dependency astronomical math & sky projection library for the web.
 * License: MIT
 */

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

export const VERSION = '1.0.0';

/**
 * Convert a JavaScript Date into an Astronomical Julian Date.
 * @param {Date} [date=new Date()]
 * @returns {number}
 */
export function toJulianDate(date = new Date()) {
  return date.getTime() / 86400000 + 2440587.5;
}

/**
 * Calculate Local Sidereal Time (in hours 0..24) for a given Julian Date and longitude.
 * @param {number} jd - Julian Date
 * @param {number} lonDeg - Observer longitude in degrees (East positive, West negative)
 * @returns {number}
 */
export function getLocalSiderealTime(jd, lonDeg) {
  const d = jd - 2451545.0;
  let gmst = 18.697374558 + 24.06570982441908 * d;
  gmst = ((gmst % 24) + 24) % 24;
  return (gmst + lonDeg / 15 + 24) % 24;
}

/**
 * Convert Equatorial coordinates (RA/Dec) to local Horizontal coordinates (Azimuth/Altitude).
 * @param {number} raHours - Right Ascension in hours (0..24)
 * @param {number} decDeg - Declination in degrees (-90..+90)
 * @param {number} latDeg - Observer latitude in degrees (-90..+90)
 * @param {number} lstHours - Local Sidereal Time in hours (0..24)
 * @returns {{ az: number, alt: number }}
 */
export function raDecToAltAz(raHours, decDeg, latDeg, lstHours) {
  const ha = ((lstHours - raHours) * 15) * DEG;
  const dec = decDeg * DEG;
  const lat = latDeg * DEG;

  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const cosAz = (Math.sin(dec) - Math.sin(alt) * Math.sin(lat)) / (Math.cos(alt) * Math.cos(lat) + 1e-12);
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz))) * RAD;
  if (Math.sin(ha) > 0) {
    az = 360 - az;
  }

  return { az, alt: alt * RAD };
}

/**
 * Project spherical sky coordinates (Azimuth/Altitude) onto a 2D plane via Stereographic Projection.
 * @param {number} azDeg - Target azimuth (degrees)
 * @param {number} altDeg - Target altitude (degrees)
 * @param {number} centerAzDeg - Camera center azimuth (degrees)
 * @param {number} centerAltDeg - Camera center altitude (degrees)
 * @param {number} scale - Zoom scale factor (pixels)
 * @param {number} width - Canvas width (pixels)
 * @param {number} height - Canvas height (pixels)
 * @returns {{ x: number, y: number, visible: boolean }}
 */
export function projectStereographic(azDeg, altDeg, centerAzDeg, centerAltDeg, scale, width, height) {
  const az = azDeg * DEG;
  const alt = altDeg * DEG;
  const az0 = centerAzDeg * DEG;
  const alt0 = centerAltDeg * DEG;

  const dAz = az - az0;
  const cosC = Math.sin(alt0) * Math.sin(alt) + Math.cos(alt0) * Math.cos(alt) * Math.cos(dAz);

  if (cosC < -0.42) {
    return { x: 0, y: 0, visible: false };
  }

  const k = (2 * scale) / (1 + cosC + 1e-6);
  const x = width * 0.5 + k * Math.cos(alt) * Math.sin(dAz);
  const y = height * 0.5 - k * (Math.cos(alt0) * Math.sin(alt) - Math.sin(alt0) * Math.cos(alt) * Math.cos(dAz));

  return { x, y, visible: true };
}

/**
 * Convert an azimuth angle (0..360) into a 16-point compass heading (e.g., "N", "SSE").
 * @param {number} azDeg
 * @returns {string}
 */
export function getCompassDirection(azDeg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((azDeg % 360) + 360) % 360 / 22.5) % 16;
  return dirs[idx];
}

/**
 * Determine the current twilight stage from the Sun's altitude angle.
 * @param {number} sunAltDeg
 * @returns {{ stage: string, isDark: boolean }}
 */
export function getTwilightStage(sunAltDeg) {
  if (sunAltDeg > 0) return { stage: 'Daylight', isDark: false };
  if (sunAltDeg > -6) return { stage: 'Civil Twilight', isDark: false };
  if (sunAltDeg > -12) return { stage: 'Nautical Twilight', isDark: true };
  if (sunAltDeg > -18) return { stage: 'Astronomical Twilight', isDark: true };
  return { stage: 'Astronomical Night', isDark: true };
}

/**
 * Calculate Moon phase name, illumination percentage (0..100), and lunar age in days.
 * @param {number} jd - Julian Date
 * @returns {{ phaseName: string, illumination: number, ageDays: number, phaseFraction: number, isWaxing: boolean }}
 */
export function getMoonPhase(jd) {
  const synodicMonth = 29.53058867;
  const cycles = (jd - 2451550.26) / synodicMonth;
  const phaseFraction = ((cycles % 1) + 1) % 1;
  const ageDays = phaseFraction * synodicMonth;
  const illumination = Math.round(((1 - Math.cos(phaseFraction * 2 * Math.PI)) / 2) * 100);
  const isWaxing = phaseFraction < 0.5;

  let phaseName = 'New Moon';
  if (phaseFraction < 0.03 || phaseFraction > 0.97) phaseName = 'New Moon';
  else if (phaseFraction < 0.22) phaseName = 'Waxing Crescent';
  else if (phaseFraction < 0.28) phaseName = 'First Quarter';
  else if (phaseFraction < 0.47) phaseName = 'Waxing Gibbous';
  else if (phaseFraction < 0.53) phaseName = 'Full Moon';
  else if (phaseFraction < 0.72) phaseName = 'Waning Gibbous';
  else if (phaseFraction < 0.78) phaseName = 'Last Quarter';
  else phaseName = 'Waning Crescent';

  return { phaseName, illumination, ageDays, phaseFraction, isWaxing };
}
/**
 * Compute real-time equatorial coordinates (RA/Dec) for the Sun, Moon, and naked-eye planets.
 * @param {number} jd - Julian Date
 * @returns {Array<{ name: string, ra: number, dec: number, mag: number }>}
 */
export function getSolarSystemPositions(jd) {
  const d = jd - 2451545.0;
  const ecl = (23.4393 - 3.563e-7 * d) * DEG;
  const norm = (deg) => ((deg % 360) + 360) % 360;

  const eclToEq = (lonDeg, latDeg) => {
    const l = lonDeg * DEG;
    const b = latDeg * DEG;
    const ra = Math.atan2(Math.sin(l) * Math.cos(ecl) - Math.tan(b) * Math.sin(ecl), Math.cos(l));
    const dec = Math.asin(Math.sin(b) * Math.cos(ecl) + Math.cos(b) * Math.sin(ecl) * Math.sin(l));
    return {
      ra: ((ra * RAD) / 15 + 24) % 24,
      dec: dec * RAD
    };
  };

  // Sun
  const wSun = norm(282.9404 + 4.70935e-5 * d);
  const eSun = 0.016709 - 1.151e-9 * d;
  const mSun = norm(356.0470 + 0.9856002585 * d) * DEG;
  const eAnom = mSun + eSun * Math.sin(mSun) * (1 + eSun * Math.cos(mSun));
  const xv = Math.cos(eAnom) - eSun;
  const yv = Math.sqrt(1 - eSun * eSun) * Math.sin(eAnom);
  const vSun = Math.atan2(yv, xv) * RAD;
  const rSun = Math.sqrt(xv * xv + yv * yv);
  const lonSun = norm(vSun + wSun);

  const results = [
    { name: 'Sun', ...eclToEq(lonSun, 0), mag: -26.7 }
  ];

  // Moon
  const nMoon = norm(125.1228 - 0.0529538083 * d) * DEG;
  const iMoon = 5.1454 * DEG;
  const wMoon = norm(318.0634 + 0.1643573223 * d) * DEG;
  const aMoon = 60.2666;
  const eMoon = 0.0549;
  const mMoon = norm(115.3654 + 13.0649929509 * d) * DEG;
  const eM = mMoon + eMoon * Math.sin(mMoon) * (1 + eMoon * Math.cos(mMoon));
  const xM = aMoon * (Math.cos(eM) - eMoon);
  const yM = aMoon * Math.sqrt(1 - eMoon * eMoon) * Math.sin(eM);
  const vM = Math.atan2(yM, xM);
  const rM = Math.sqrt(xM * xM + yM * yM);
  const xe = rM * (Math.cos(nMoon) * Math.cos(vM + wMoon) - Math.sin(nMoon) * Math.sin(vM + wMoon) * Math.cos(iMoon));
  const ye = rM * (Math.sin(nMoon) * Math.cos(vM + wMoon) + Math.cos(nMoon) * Math.sin(vM + wMoon) * Math.cos(iMoon));
  const ze = rM * Math.sin(vM + wMoon) * Math.sin(iMoon);
  results.push({
    name: 'Moon',
    ...eclToEq(norm(Math.atan2(ye, xe) * RAD), Math.atan2(ze, Math.sqrt(xe * xe + ye * ye)) * RAD),
    mag: -12.6
  });

  // Planets
  const xSun = rSun * Math.cos(lonSun * DEG);
  const ySun = rSun * Math.sin(lonSun * DEG);

  const elements = [
    { name: 'Mercury', N: 48.3313 + 3.24587e-5 * d, i: 7.0047, w: 29.1241 + 1.01444e-5 * d, a: 0.387098, e: 0.205635, M: 168.6562 + 4.0923344368 * d, mag: -0.4 },
    { name: 'Venus', N: 76.6799 + 2.46590e-5 * d, i: 3.3946, w: 54.8910 + 1.38374e-5 * d, a: 0.723330, e: 0.006773, M: 48.0052 + 1.6021302244 * d, mag: -4.1 },
    { name: 'Mars', N: 49.5574 + 2.11081e-5 * d, i: 1.8497, w: 286.5016 + 2.92961e-5 * d, a: 1.523688, e: 0.093405, M: 18.6021 + 0.5240207766 * d, mag: 0.7 },
    { name: 'Jupiter', N: 100.4542 + 2.76854e-5 * d, i: 1.3030, w: 273.8777 + 1.64505e-5 * d, a: 5.20256, e: 0.048498, M: 19.8950 + 0.0830853001 * d, mag: -2.2 },
    { name: 'Saturn', N: 113.6634 + 2.38980e-5 * d, i: 2.4886, w: 339.3939 + 2.97661e-5 * d, a: 9.55475, e: 0.055546, M: 316.9670 + 0.0334442282 * d, mag: 0.6 }
  ];

  for (const p of elements) {
    const M = norm(p.M) * DEG;
    let E = M + p.e * Math.sin(M);
    for (let k = 0; k < 4; k++) {
      E = E - (E - p.e * Math.sin(E) - M) / (1 - p.e * Math.cos(E));
    }
    const xvP = p.a * (Math.cos(E) - p.e);
    const yvP = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E);
    const vP = Math.atan2(yvP, xvP);
    const rP = Math.sqrt(xvP * xvP + yvP * yvP);

    const N = norm(p.N) * DEG;
    const w = norm(p.w) * DEG;
    const i = p.i * DEG;

    const xh = rP * (Math.cos(N) * Math.cos(vP + w) - Math.sin(N) * Math.sin(vP + w) * Math.cos(i));
    const yh = rP * (Math.sin(N) * Math.cos(vP + w) + Math.cos(N) * Math.sin(vP + w) * Math.cos(i));
    const zh = rP * Math.sin(vP + w) * Math.sin(i);

    const xg = xh + xSun;
    const yg = yh + ySun;
    const zg = zh;

    const lon = norm(Math.atan2(yg, xg) * RAD);
    const lat = Math.atan2(zg, Math.sqrt(xg * xg + yg * yg)) * RAD;
    results.push({ name: p.name, ...eclToEq(lon, lat), mag: p.mag });
  }

  return results;
}

/**
 * High-level helper: Get a complete live sky snapshot for any location and timestamp.
 * @param {{ lat: number, lon: number, date?: Date }} options
 */
export function observeSky({ lat, lon, date = new Date() }) {
  const jd = toJulianDate(date);
  const lst = getLocalSiderealTime(jd, lon);
  const moonPhase = getMoonPhase(jd);
  const bodies = getSolarSystemPositions(jd).map((body) => ({
    ...body,
    ...raDecToAltAz(body.ra, body.dec, lat, lst)
  }));
  const sun = bodies[0];
  const twilight = getTwilightStage(sun.alt);

  return {
    date,
    julianDate: jd,
    localSiderealTime: lst,
    twilight,
    moonPhase,
    bodies
  };
}
