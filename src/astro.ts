const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

export interface HorizontalCoords {
  az: number;
  alt: number;
}

export interface EquatorialCoords {
  ra: number;
  dec: number;
}

export interface SolarSystemBody extends EquatorialCoords {
  name: string;
  mag: number;
  color: string;
  radiusPx: number;
  description: string;
}

export interface MoonPhaseInfo {
  phaseFraction: number; // 0 = New, 0.5 = Full, 1 = New
  illumination: number;  // 0..100%
  ageDays: number;       // 0..29.53
  phaseName: string;
  emoji: string;
  isWaxing: boolean;
}

export function toJulianDate(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

export function getLocalSiderealTime(jd: number, lonDeg: number): number {
  const d = jd - 2451545.0;
  let gmst = 18.697374558 + 24.06570982441908 * d;
  gmst = ((gmst % 24) + 24) % 24;
  return (gmst + lonDeg / 15 + 24) % 24;
}

export function raDecToAltAz(
  raHours: number,
  decDeg: number,
  latDeg: number,
  lstHours: number
): HorizontalCoords {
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

export function projectSky(
  azDeg: number,
  altDeg: number,
  centerAzDeg: number,
  centerAltDeg: number,
  scale: number,
  width: number,
  height: number
): { x: number; y: number; visible: boolean } {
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

export function getCompassDirection(azDeg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((azDeg % 360) + 360) % 360 / 22.5) % 16;
  return dirs[idx];
}

export function getTwilightStage(sunAlt: number): { label: string; icon: string } {
  if (sunAlt > 0) return { label: 'Daylight', icon: '☀️' };
  if (sunAlt > -6) return { label: 'Civil Twilight', icon: '🌇' };
  if (sunAlt > -12) return { label: 'Nautical Twilight', icon: '🌆' };
  if (sunAlt > -18) return { label: 'Astronomical Twilight', icon: '🌃' };
  return { label: 'Astronomical Night', icon: '🌌' };
}

export function getMoonPhase(jd: number): MoonPhaseInfo {
  const synodicMonth = 29.53058867;
  // Known New Moon epoch: Jan 6, 2000 18:14 UTC (JD 2451550.26)
  const daysSinceNew = jd - 2451550.26;
  const cycles = daysSinceNew / synodicMonth;
  const phaseFraction = ((cycles % 1) + 1) % 1;
  const ageDays = phaseFraction * synodicMonth;
  const illumination = Math.round(((1 - Math.cos(phaseFraction * 2 * Math.PI)) / 2) * 100);
  const isWaxing = phaseFraction < 0.5;

  let phaseName = 'New Moon';
  let emoji = '🌑';
  if (phaseFraction < 0.03 || phaseFraction > 0.97) {
    phaseName = 'New Moon';
    emoji = '🌑';
  } else if (phaseFraction < 0.22) {
    phaseName = 'Waxing Crescent';
    emoji = '🌒';
  } else if (phaseFraction < 0.28) {
    phaseName = 'First Quarter';
    emoji = '🌓';
  } else if (phaseFraction < 0.47) {
    phaseName = 'Waxing Gibbous';
    emoji = '🌔';
  } else if (phaseFraction < 0.53) {
    phaseName = 'Full Moon';
    emoji = '🌕';
  } else if (phaseFraction < 0.72) {
    phaseName = 'Waning Gibbous';
    emoji = '🌖';
  } else if (phaseFraction < 0.78) {
    phaseName = 'Last Quarter';
    emoji = '🌗';
  } else {
    phaseName = 'Waning Crescent';
    emoji = '🌘';
  }

  return { phaseFraction, illumination, ageDays, phaseName, emoji, isWaxing };
}

export function getSolarSystemBodies(jd: number): SolarSystemBody[] {
  const d = jd - 2451545.0;
  const ecl = (23.4393 - 3.563e-7 * d) * DEG;
  const norm = (deg: number) => ((deg % 360) + 360) % 360;

  const eclToEq = (lonDeg: number, latDeg: number) => {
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
  const sunEq = eclToEq(lonSun, 0);

  const bodies: SolarSystemBody[] = [
    { name: 'Sun', ...sunEq, mag: -26.7, color: '#fde047', radiusPx: 9, description: 'Our home star (G2V main-sequence)' }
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
  const xeclip = rM * (Math.cos(nMoon) * Math.cos(vM + wMoon) - Math.sin(nMoon) * Math.sin(vM + wMoon) * Math.cos(iMoon));
  const yeclip = rM * (Math.sin(nMoon) * Math.cos(vM + wMoon) + Math.cos(nMoon) * Math.sin(vM + wMoon) * Math.cos(iMoon));
  const zeclip = rM * Math.sin(vM + wMoon) * Math.sin(iMoon);
  const moonEq = eclToEq(norm(Math.atan2(yeclip, xeclip) * RAD), Math.atan2(zeclip, Math.sqrt(xeclip * xeclip + yeclip * yeclip)) * RAD);
  bodies.push({ name: 'Moon', ...moonEq, mag: -12.6, color: '#f1f5f9', radiusPx: 8, description: 'Earth’s natural satellite (~384,400 km away)' });

  const xSun = rSun * Math.cos(lonSun * DEG);
  const ySun = rSun * Math.sin(lonSun * DEG);

  const planets = [
    { name: 'Mercury', N: 48.3313 + 3.24587e-5 * d, i: 7.0047, w: 29.1241 + 1.01444e-5 * d, a: 0.387098, e: 0.205635, M: 168.6562 + 4.0923344368 * d, mag: -0.4, color: '#cbd5e1', radiusPx: 4, description: 'Innermost rocky planet' },
    { name: 'Venus', N: 76.6799 + 2.46590e-5 * d, i: 3.3946, w: 54.8910 + 1.38374e-5 * d, a: 0.723330, e: 0.006773, M: 48.0052 + 1.6021302244 * d, mag: -4.1, color: '#fef08a', radiusPx: 5.5, description: 'Brightest planet; thick CO₂ clouds' },
    { name: 'Mars', N: 49.5574 + 2.11081e-5 * d, i: 1.8497, w: 286.5016 + 2.92961e-5 * d, a: 1.523688, e: 0.093405, M: 18.6021 + 0.5240207766 * d, mag: 0.7, color: '#fb7185', radiusPx: 4.5, description: 'The Red Planet; home to Olympus Mons' },
    { name: 'Jupiter', N: 100.4542 + 2.76854e-5 * d, i: 1.3030, w: 273.8777 + 1.64505e-5 * d, a: 5.20256, e: 0.048498, M: 19.8950 + 0.0830853001 * d, mag: -2.2, color: '#fed7aa', radiusPx: 6, description: 'Largest gas giant; 95+ known moons' },
    { name: 'Saturn', N: 113.6634 + 2.38980e-5 * d, i: 2.4886, w: 339.3939 + 2.97661e-5 * d, a: 9.55475, e: 0.055546, M: 316.9670 + 0.0334442282 * d, mag: 0.6, color: '#fde68a', radiusPx: 5.5, description: 'Gas giant famous for its icy ring system' },
    { name: 'Uranus', N: 74.0005 + 1.3978e-5 * d, i: 0.7733, w: 96.6612 + 3.0565e-5 * d, a: 19.18171, e: 0.047318, M: 142.5905 + 0.011725806 * d, mag: 5.7, color: '#a5f3fc', radiusPx: 4.5, description: 'Ice giant that rotates tilted on its side (98°)' },
    { name: 'Neptune', N: 131.7806 + 3.0173e-5 * d, i: 1.7700, w: 272.8461 - 6.027e-6 * d, a: 30.05826, e: 0.008606, M: 260.2471 + 0.005995147 * d, mag: 7.8, color: '#3b82f6', radiusPx: 4.5, description: 'Windiest ice giant; deep blue methane atmosphere' },
    { name: 'Pluto', N: 110.299 + 1.1e-6 * d, i: 17.16, w: 113.834, a: 39.482, e: 0.2488, M: 14.53 + 0.00397 * d, mag: 14.4, color: '#d6d3d1', radiusPx: 3.5, description: 'Dwarf planet in the Kuiper Belt with heart-shaped Tombaugh Regio' }

  ];

  for (const p of planets) {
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
    const eq = eclToEq(lon, lat);

    bodies.push({ name: p.name, ...eq, mag: p.mag, color: p.color, radiusPx: p.radiusPx, description: p.description });
  }

  return bodies;
}
