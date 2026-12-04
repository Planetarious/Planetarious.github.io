import './style.css';
import {
  getCompassDirection,
  getLocalSiderealTime,
  getMoonPhase,
  getSolarSystemBodies,
  getTwilightStage,
  projectSky,
  raDecToAltAz,
  toJulianDate
} from './astro';
import {
  CONSTELLATION_LINES,
  DEEP_SKY_OBJECTS,
  generateBackgroundStars,
  METEOR_SHOWERS,
  NAMED_STARS,
  Star
} from './catalog';
import { generateSolarSystemTextures } from './textures';

const canvas = document.getElementById('sky') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const bodyTextures = generateSolarSystemTextures();

interface HitTarget {
  name: string;
  type: string;
  mag: number;
  az: number;
  alt: number;
  x: number;
  y: number;
  details?: string;
}

const MIN_SCALE = 180;
const MAX_SCALE = 25000;
const DEFAULT_SCALE = 420;

const params = new URLSearchParams(window.location.search);

const state = {
  centerAz: Number(params.get('az')) || 180,
  centerAlt: Number(params.get('alt')) || 35,
  fovScale: Number(params.get('scale')) || DEFAULT_SCALE,
  lat: params.has('lat') ? Number(params.get('lat')) : 53.2,
  lon: params.has('lon') ? Number(params.get('lon')) : -105.7,
  simTime: params.has('t') ? Number(params.get('t')) : Date.now(),
  timeSpeed: 1,
  paused: false,
  showGrid: true,
  showConstellations: true,
  showDso: true,
  showLabels: true,
  showAtmosphere: false,
  selectedName: ''
};

const bgStars = generateBackgroundStars(3500);
const allStars: Star[] = [...NAMED_STARS, ...bgStars];
let hitTargets: HitTarget[] = [];

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();
// Bulletproof PNG Space-Glove Cursor Generator (works on Chrome, Edge, Firefox, Safari & Chromebooks)
function applySpaceCursors() {
  const makeGlovePng = (grabbing: boolean) => {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d')!;

    g.translate(16, 16);
    g.rotate(grabbing ? -0.2 : -0.32);
    g.translate(-16, -16);

    // Blue astronaut wrist cuff
    g.fillStyle = '#0284c7';
    g.strokeStyle = '#e0f2fe';
    g.lineWidth = 1.6;
    g.beginPath();
    g.roundRect(10, 21, 12, 6, 2);
    g.fill();
    g.stroke();

    // Gold cuff indicator dot
    g.fillStyle = '#fde047';
    g.beginPath();
    g.arc(16, 24, 1.5, 0, Math.PI * 2);
    g.fill();

    // White pressurized space glove
    g.fillStyle = '#f8fafc';
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 1.7;

    if (!grabbing) {
      // Open pointing/hovering glove
      g.beginPath();
      g.roundRect(10, 9, 4, 12, 2);
      g.roundRect(14, 7, 4, 14, 2);
      g.roundRect(18, 9, 4, 12, 2);
      g.roundRect(9, 14, 14, 8, 4);
      g.fill();
      g.stroke();
    } else {
      // Closed grabbing glove
      g.beginPath();
      g.roundRect(9, 12, 14, 10, 4.5);
      g.fill();
      g.stroke();

      g.beginPath();
      g.moveTo(13, 12);
      g.lineTo(13, 17);
      g.moveTo(16, 12);
      g.lineTo(16, 17);
      g.moveTo(19, 12);
      g.lineTo(19, 17);
      g.stroke();
    }

    return c.toDataURL('image/png');
  };

  const openUrl = `url("${makeGlovePng(false)}") 14 8, grab`;
  const grabUrl = `url("${makeGlovePng(true)}") 16 16, grabbing`;

  document.body.style.cursor = openUrl;
  canvas.style.cursor = openUrl;

  canvas.addEventListener('pointerdown', () => {
    document.body.style.cursor = grabUrl;
    canvas.style.cursor = grabUrl;
  });
  window.addEventListener('pointerup', () => {
    document.body.style.cursor = openUrl;
    canvas.style.cursor = openUrl;
  });
}

applySpaceCursors();

function applyZoom(factor: number) {
  state.fovScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, state.fovScale * factor));
}

function bindHoldZoom(id: string, factorPerFrame: number) {
  const btn = document.getElementById(id)!;
  let rafId = 0;
  const step = () => {
    applyZoom(factorPerFrame);
    rafId = requestAnimationFrame(step);
  };
  btn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    step();
  });
  const stop = () => cancelAnimationFrame(rafId);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
}

bindHoldZoom('btn-zoom-in', 1.035);
bindHoldZoom('btn-zoom-out', 0.966);

document.getElementById('btn-zoom-reset')!.addEventListener('click', () => {
  state.fovScale = DEFAULT_SCALE;
});

document.getElementById('btn-zenith')!.addEventListener('click', () => {
  state.centerAlt = 88;
});

const activePointers = new Map<number, { x: number; y: number }>();
let dragMoved = false;
let lastPinchDist = 0;

canvas.addEventListener('pointerdown', (e) => {
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  dragMoved = false;
  if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }
});

window.addEventListener('pointermove', (e) => {
  if (!activePointers.has(e.pointerId)) return;
  const prev = activePointers.get(e.pointerId)!;
  const curr = { x: e.clientX, y: e.clientY };

  if (activePointers.size === 1) {
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    if (Math.hypot(dx, dy) > 3) dragMoved = true;

    const sensitivity = 110 / state.fovScale;
    state.centerAz = (state.centerAz - dx * sensitivity + 360) % 360;
    state.centerAlt = Math.max(-85, Math.min(89, state.centerAlt + dy * sensitivity));
  } else if (activePointers.size === 2) {
    dragMoved = true;
    activePointers.set(e.pointerId, curr);
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (lastPinchDist > 0 && dist > 0) {
      applyZoom(dist / lastPinchDist);
    }
    lastPinchDist = dist;
  }

  activePointers.set(e.pointerId, curr);
});

window.addEventListener('pointerup', (e) => {
  if (activePointers.has(e.pointerId) && activePointers.size === 1 && !dragMoved) {
    handleSelect(e.clientX, e.clientY);
  }
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) lastPinchDist = 0;
});

window.addEventListener('pointercancel', (e) => {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) lastPinchDist = 0;
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  applyZoom(e.deltaY < 0 ? 1.15 : 0.87);
}, { passive: false });

function handleSelect(px: number, py: number) {
  let closest: HitTarget | null = null;
  let minDist = 20;
  for (const t of hitTargets) {
    const d = Math.hypot(t.x - px, t.y - py);
    if (d < minDist) {
      minDist = d;
      closest = t;
    }
  }
  const info = document.getElementById('object-info')!;
  if (closest) {
    state.selectedName = closest.name;
    info.innerHTML = `<strong>${closest.name}</strong> (${closest.type}) • Mag ${closest.mag.toFixed(1)}<br>Az ${closest.az.toFixed(1)}° (${getCompassDirection(closest.az)}) • Alt ${closest.alt.toFixed(1)}°${closest.details ? `<br><span style="color:#94a3b8">${closest.details}</span>` : ''}`;
  } else {
    state.selectedName = '';
    info.textContent = 'Click any star, planet, or deep-sky object to inspect';
  }
}
const searchInput = document.getElementById('search-input') as HTMLInputElement;
const searchResults = document.getElementById('search-results')!;

interface SearchEntry {
  name: string;
  label: string;
  ra?: number;
  dec?: number;
  isBody?: boolean;
  zoomTarget: number;
}

function getSearchCatalog(): SearchEntry[] {
  const list: SearchEntry[] = [
    { name: 'Sun', label: 'Sun • Star', isBody: true, zoomTarget: 1400 },
    { name: 'Moon', label: 'Moon • Satellite', isBody: true, zoomTarget: 2200 },
    { name: 'Mercury', label: 'Mercury • Planet', isBody: true, zoomTarget: 1800 },
    { name: 'Venus', label: 'Venus • Planet', isBody: true, zoomTarget: 1800 },
    { name: 'Mars', label: 'Mars • Planet', isBody: true, zoomTarget: 2200 },
    { name: 'Jupiter', label: 'Jupiter • Planet', isBody: true, zoomTarget: 2400 },
    { name: 'Saturn', label: 'Saturn • Planet', isBody: true, zoomTarget: 2600 },
    { name: 'Uranus', label: 'Uranus • Ice Giant Planet', isBody: true, zoomTarget: 3200 },
    { name: 'Neptune', label: 'Neptune • Ice Giant Planet', isBody: true, zoomTarget: 3600 },
    { name: 'Pluto', label: 'Pluto • Dwarf Planet', isBody: true, zoomTarget: 4200 }

  ];
  for (const s of NAMED_STARS) {
    if (s.name) list.push({ name: s.name, label: `${s.name} • Star (Mag ${s.mag})`, ra: s.ra, dec: s.dec, zoomTarget: 900 });
  }
  for (const d of DEEP_SKY_OBJECTS) {
    list.push({ name: `${d.name} (${d.commonName})`, label: `${d.name} • ${d.commonName} (${d.type})`, ra: d.ra, dec: d.dec, zoomTarget: 1500 });
  }
  return list;
}

const searchCatalog = getSearchCatalog();

searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim().toLowerCase();
  if (!q) {
    searchResults.classList.add('hidden');
    return;
  }
  const matches = searchCatalog.filter((item) => item.label.toLowerCase().includes(q)).slice(0, 8);
  if (matches.length === 0) {
    searchResults.classList.add('hidden');
    return;
  }
  searchResults.innerHTML = '';
  for (const m of matches) {
    const div = document.createElement('div');
    div.className = 'search-item';
    div.textContent = m.label;
    div.addEventListener('click', () => {
      const jd = toJulianDate(new Date(state.simTime));
      const lst = getLocalSiderealTime(jd, state.lon);
      let ra = m.ra ?? 0;
      let dec = m.dec ?? 0;
      if (m.isBody) {
        const body = getSolarSystemBodies(jd).find((b) => b.name === m.name);
        if (body) {
          ra = body.ra;
          dec = body.dec;
        }
      }
      const hz = raDecToAltAz(ra, dec, state.lat, lst);
      state.centerAz = hz.az;
      state.centerAlt = Math.max(-80, Math.min(88, hz.alt));
      state.fovScale = m.zoomTarget;
      state.selectedName = m.name;
      searchInput.value = '';
      searchResults.classList.add('hidden');
    });
    searchResults.appendChild(div);
  }
  searchResults.classList.remove('hidden');
});
document.getElementById('btn-shot')!.addEventListener('click', () => {
  const link = document.createElement('a');
  const dateStr = new Date(state.simTime).toISOString().slice(0, 10);
  link.download = `planetarious-${dateStr}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

document.getElementById('btn-share')!.addEventListener('click', async () => {
  const url = new URL(window.location.href);
  url.searchParams.set('lat', state.lat.toFixed(2));
  url.searchParams.set('lon', state.lon.toFixed(2));
  url.searchParams.set('az', state.centerAz.toFixed(1));
  url.searchParams.set('alt', state.centerAlt.toFixed(1));
  url.searchParams.set('scale', Math.round(state.fovScale).toString());
  url.searchParams.set('t', Math.round(state.simTime).toString());
  await navigator.clipboard.writeText(url.toString());
  const btn = document.getElementById('btn-share')!;
  btn.textContent = '✅ Link Copied!';
  setTimeout(() => {
    btn.textContent = '🔗 Share';
  }, 2000);
});

function bindToggle(id: string, key: 'showGrid' | 'showConstellations' | 'showDso' | 'showLabels' | 'showAtmosphere') {
  const btn = document.getElementById(id)!;
  btn.classList.toggle('active', state[key]);
  btn.addEventListener('click', () => {
    state[key] = !state[key];
    btn.classList.toggle('active', state[key]);
  });
}
bindToggle('btn-grid', 'showGrid');
bindToggle('btn-constellations', 'showConstellations');
bindToggle('btn-dso', 'showDso');
bindToggle('btn-labels', 'showLabels');
bindToggle('btn-atmosphere', 'showAtmosphere');

const btnPlay = document.getElementById('btn-play')!;
btnPlay.addEventListener('click', () => {
  state.paused = !state.paused;
  btnPlay.textContent = state.paused ? 'Play' : 'Pause';
});

document.getElementById('btn-rewind')!.addEventListener('click', () => {
  state.paused = false;
  btnPlay.textContent = 'Pause';
  state.timeSpeed = state.timeSpeed < 0 ? state.timeSpeed * 4 : -600;
});

document.getElementById('btn-forward')!.addEventListener('click', () => {
  state.paused = false;
  btnPlay.textContent = 'Pause';
  state.timeSpeed = state.timeSpeed > 1 ? state.timeSpeed * 4 : 600;
});

document.getElementById('btn-now')!.addEventListener('click', () => {
  state.simTime = Date.now();
  state.timeSpeed = 1;
  state.paused = false;
  btnPlay.textContent = 'Pause';
});

const inputLat = document.getElementById('input-lat') as HTMLInputElement;
const inputLon = document.getElementById('input-lon') as HTMLInputElement;
inputLat.value = String(state.lat);
inputLon.value = String(state.lon);

inputLat.addEventListener('change', () => {
  state.lat = Math.max(-90, Math.min(90, parseFloat(inputLat.value) || 0));
});
inputLon.addEventListener('change', () => {
  state.lon = Math.max(-180, Math.min(180, parseFloat(inputLon.value) || 0));
});

const presetSelect = document.getElementById('preset-locations') as HTMLSelectElement;
presetSelect.addEventListener('change', () => {
  if (!presetSelect.value) return;
  const [latStr, lonStr] = presetSelect.value.split(',');
  state.lat = parseFloat(latStr);
  state.lon = parseFloat(lonStr);
  inputLat.value = String(state.lat);
  inputLon.value = String(state.lon);
});

document.getElementById('btn-gps')!.addEventListener('click', () => {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition((pos) => {
    state.lat = Number(pos.coords.latitude.toFixed(2));
    state.lon = Number(pos.coords.longitude.toFixed(2));
    inputLat.value = String(state.lat);
    inputLon.value = String(state.lon);
  });
});

function getNearestMeteorShower(date: Date) {
  const year = date.getUTCFullYear();
  let best = METEOR_SHOWERS[0];
  let bestDiffDays = Infinity;
  let bestPeakDate = new Date();

  for (const shower of METEOR_SHOWERS) {
    for (const y of [year - 1, year, year + 1]) {
      const peak = new Date(Date.UTC(y, shower.peakMonth - 1, shower.peakDay, 2, 0, 0));
      const diffDays = (peak.getTime() - date.getTime()) / 86400000;
      if (Math.abs(diffDays) < Math.abs(bestDiffDays)) {
        bestDiffDays = diffDays;
        best = shower;
        bestPeakDate = peak;
      }
    }
  }
  return { shower: best, diffDays: bestDiffDays, peakDate: bestPeakDate };
}
let lastFrame = performance.now();
const clockEl = document.getElementById('clock-display')!;
const fovBadgeEl = document.getElementById('fov-badge')!;
const compassBadgeEl = document.getElementById('compass-badge')!;
const twilightBadgeEl = document.getElementById('twilight-badge')!;
const moonPanelEl = document.getElementById('moon-panel')!;
const meteorPanelEl = document.getElementById('meteor-panel')!;
let lastUiUpdate = 0;

function render(now: number) {
  const dt = (now - lastFrame) / 1000;
  lastFrame = now;

  if (!state.paused) {
    state.simTime += dt * 1000 * state.timeSpeed;
  }

  const currentDate = new Date(state.simTime);
  clockEl.textContent = currentDate.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';

  const w = window.innerWidth;
  const h = window.innerHeight;
  const zoomRatio = state.fovScale / DEFAULT_SCALE;
  const fovDeg = 2 * Math.atan(h / (2 * state.fovScale)) * (180 / Math.PI);

  fovBadgeEl.textContent = fovDeg >= 10 ? `FOV ${fovDeg.toFixed(1)}°` : `FOV ${fovDeg.toFixed(2)}°`;
  compassBadgeEl.textContent = `🧭 ${getCompassDirection(state.centerAz)} (${Math.round(state.centerAz)}°) • Alt ${Math.round(state.centerAlt)}°`;

  const jd = toJulianDate(currentDate);
  const lst = getLocalSiderealTime(jd, state.lon);
  const bodies = getSolarSystemBodies(jd);
  const sun = bodies[0];
  const moon = bodies[1];
  const sunAltAz = raDecToAltAz(sun.ra, sun.dec, state.lat, lst);
  const moonAltAz = raDecToAltAz(moon.ra, moon.dec, state.lat, lst);
  const moonPhase = getMoonPhase(jd);
  const twilight = getTwilightStage(sunAltAz.alt);

  twilightBadgeEl.textContent = `${twilight.icon} ${twilight.label}`;

  if (now - lastUiUpdate > 250) {
    lastUiUpdate = now;
    moonPanelEl.innerHTML = `${moonPhase.emoji} <strong>${moonPhase.phaseName}</strong> (${moonPhase.illumination}% lit)<br>Age: ${moonPhase.ageDays.toFixed(1)}d • Alt ${moonAltAz.alt.toFixed(1)}° (${moonAltAz.alt > 0 ? 'Visible' : 'Below horizon'})`;

    const nearest = getNearestMeteorShower(currentDate);
    const absDays = Math.abs(nearest.diffDays);
    const statusText = absDays < 2
      ? `<span style="color:#4ade80;font-weight:700">ACTIVE PEAK NOW!</span>`
      : nearest.diffDays > 0
      ? `Peaks in ${nearest.diffDays.toFixed(0)} days`
      : `Peaked ${absDays.toFixed(0)} days ago`;

    meteorPanelEl.innerHTML = `🌠 <strong>${nearest.shower.name}</strong> (~${nearest.shower.zhr}/hr)<br>${statusText} • Source: ${nearest.shower.parentBody}<br><button id="btn-jump-shower" class="peak-btn">Jump to Peak Night</button>`;
    document.getElementById('btn-jump-shower')?.addEventListener('click', () => {
      state.simTime = nearest.peakDate.getTime();
      const peakJd = toJulianDate(nearest.peakDate);
      const peakLst = getLocalSiderealTime(peakJd, state.lon);
      const radHz = raDecToAltAz(nearest.shower.ra, nearest.shower.dec, state.lat, peakLst);
      state.centerAz = radHz.az;
      state.centerAlt = Math.max(15, radHz.alt);
    });
  }

  const dayFactor = state.showAtmosphere
    ? Math.max(0, Math.min(1, (sunAltAz.alt + 18) / 24))
    : 0;
  const horizonGlow = state.showAtmosphere
    ? Math.max(0, 1 - Math.abs(sunAltAz.alt + 4) / 10)
    : 0;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (dayFactor > 0.02) {
    const rTop = Math.round(3 + Math.pow(dayFactor, 1.6) * 28);
    const gTop = Math.round(6 + Math.pow(dayFactor, 1.4) * 95);
    const bTop = Math.round(16 + Math.pow(dayFactor, 1.1) * 185);
    const rBot = Math.round(8 + dayFactor * 95 + horizonGlow * 110);
    const gBot = Math.round(14 + dayFactor * 145 + horizonGlow * 45);
    const bBot = Math.round(28 + dayFactor * 205);
    grad.addColorStop(0, `rgb(${rTop}, ${gTop}, ${bTop})`);
    grad.addColorStop(1, `rgb(${Math.min(255, rBot)}, ${Math.min(255, gBot)}, ${Math.min(255, bBot)})`);
  } else {
    grad.addColorStop(0, '#02040a');
    grad.addColorStop(1, '#070e1c');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const starAlpha = Math.max(0.12, 1 - Math.pow(dayFactor, 0.8) * 0.9);
  if (starAlpha > 0.45) {
    ctx.strokeStyle = `rgba(148, 163, 184, ${0.06 * starAlpha})`;
    ctx.lineWidth = Math.max(40, state.fovScale * 0.24);
    ctx.lineCap = 'round';
    ctx.beginPath();
    let mwStarted = false;
    for (let ra = 0; ra <= 24; ra += 0.5) {
      const dec = 62 * Math.sin(((ra - 18.5) / 24) * Math.PI * 2);
      const hz = raDecToAltAz(ra, dec, state.lat, lst);
      const p = projectSky(hz.az, hz.alt, state.centerAz, state.centerAlt, state.fovScale, w, h);
      if (p.visible && hz.alt > -5) {
        if (!mwStarted) {
          ctx.moveTo(p.x, p.y);
          mwStarted = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      } else {
        mwStarted = false;
      }
    }
    ctx.stroke();
  }

  if (state.showGrid) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    const gridStep = fovDeg < 15 ? 2 : fovDeg < 35 ? 5 : 20;

    for (let alt = 0; alt <= 88; alt += gridStep) {
      ctx.beginPath();
      let started = false;
      for (let az = 0; az <= 360; az += 2) {
        const p = projectSky(az, alt, state.centerAz, state.centerAlt, state.fovScale, w, h);
        if (p.visible && p.x > -200 && p.x < w + 200 && p.y > -200 && p.y < h + 200) {
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    const azStep = fovDeg < 15 ? 5 : fovDeg < 35 ? 10 : 30;
    for (let az = 0; az < 360; az += azStep) {
      ctx.beginPath();
      let started = false;
      for (let alt = 0; alt <= 90; alt += 2) {
        const p = projectSky(az, alt, state.centerAz, state.centerAlt, state.fovScale, w, h);
        if (p.visible && p.x > -200 && p.x < w + 200 && p.y > -200 && p.y < h + 200) {
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }
  }
  const magLimit = 4.6 + Math.log2(Math.max(1, zoomRatio)) * 0.65;
  const labelMagLimit = 2.3 + Math.log2(Math.max(1, zoomRatio)) * 0.75;
  const starSizeBoost = 1 + Math.log2(Math.max(1, zoomRatio)) * 0.22;

  const projectedNamed = new Map<string, { x: number; y: number; alt: number; az: number; star: Star }>();
  hitTargets = [];

  for (const star of allStars) {
    if (!star.name && star.mag > magLimit) continue;

    const hz = raDecToAltAz(star.ra, star.dec, state.lat, lst);
    const p = projectSky(hz.az, hz.alt, state.centerAz, state.centerAlt, state.fovScale, w, h);
    if (!p.visible) continue;

    if (star.name) {
      projectedNamed.set(star.id, { x: p.x, y: p.y, alt: hz.alt, az: hz.az, star });
      hitTargets.push({
        name: star.name,
        type: 'Star',
        mag: star.mag,
        az: hz.az,
        alt: hz.alt,
        x: p.x,
        y: p.y
      });
    }

    if (p.x < -50 || p.x > w + 50 || p.y < -50 || p.y > h + 50) continue;
    if (hz.alt < -2 && state.showAtmosphere) continue;

    const r = Math.max(0.7, (5.4 - star.mag) * 0.58 * starSizeBoost);
    ctx.globalAlpha = starAlpha;

    // Halo et aigrettes de diffraction sur les étoiles brillantes
    if (star.mag < 2.2) {
      const glowR = r * 4.2;
      const halo = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, glowR);
      halo.addColorStop(0, star.color);
      halo.addColorStop(0.35, star.color + '66');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      if (star.mag < 1.3 || zoomRatio > 1.8) {
        ctx.strokeStyle = star.color + '88';
        ctx.lineWidth = 0.9;
        const spikeLen = r * 5.5;
        ctx.beginPath();
        ctx.moveTo(p.x - spikeLen, p.y);
        ctx.lineTo(p.x + spikeLen, p.y);
        ctx.moveTo(p.x, p.y - spikeLen);
        ctx.lineTo(p.x, p.y + spikeLen);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.85, 0, Math.PI * 2);
    ctx.fill();

    if (star.name && state.showLabels && star.mag < labelMagLimit) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(star.name, p.x + r + 5, p.y + 3);
    }
  }
  ctx.globalAlpha = 1;

  if (state.showConstellations) {
    ctx.strokeStyle = `rgba(96, 165, 250, ${0.34 * starAlpha})`;
    ctx.lineWidth = 1.15;
    for (const [aId, bId] of CONSTELLATION_LINES) {
      const a = projectedNamed.get(aId);
      const b = projectedNamed.get(bId);
      if (!a || !b) continue;
      if (state.showAtmosphere && a.alt < -5 && b.alt < -5) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  if (state.showDso) {
    for (const dso of DEEP_SKY_OBJECTS) {
      const hz = raDecToAltAz(dso.ra, dso.dec, state.lat, lst);
      const p = projectSky(hz.az, hz.alt, state.centerAz, state.centerAlt, state.fovScale, w, h);
      if (!p.visible) continue;

      const labelTitle = `${dso.name} (${dso.commonName})`;
      hitTargets.push({
        name: labelTitle,
        type: dso.type,
        mag: dso.mag,
        az: hz.az,
        alt: hz.alt,
        x: p.x,
        y: p.y,
        details: dso.description
      });

      if (hz.alt < -2 && state.showAtmosphere) continue;

      const dsoRadius = Math.max(6, (dso.sizeArcmin / 60) * (state.fovScale / 57.3) * 0.5);
      ctx.globalAlpha = Math.max(0.25, starAlpha);
      ctx.strokeStyle = dso.type === 'Galaxy' ? '#f472b6' : dso.type === 'Nebula' ? '#34d399' : '#c084fc';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, dsoRadius, dsoRadius * (dso.type === 'Galaxy' ? 0.6 : 1), 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (state.showLabels && (zoomRatio > 1.2 || dso.mag < 5.0)) {
        ctx.fillStyle = '#e879f9';
        ctx.font = '11px system-ui, sans-serif';
        ctx.fillText(`${dso.name} ${dso.commonName}`, p.x + dsoRadius + 5, p.y + 3);
      }
    }
    ctx.globalAlpha = 1;
  }

  const nearestShower = getNearestMeteorShower(currentDate);
  if (Math.abs(nearestShower.diffDays) < 10) {
    const radHz = raDecToAltAz(nearestShower.shower.ra, nearestShower.shower.dec, state.lat, lst);
    const radP = projectSky(radHz.az, radHz.alt, state.centerAz, state.centerAlt, state.fovScale, w, h);
    if (radP.visible && (radHz.alt > 0 || !state.showAtmosphere)) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
      ctx.lineWidth = 1.2;
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
        ctx.beginPath();
        ctx.moveTo(radP.x + Math.cos(a) * 5, radP.y + Math.sin(a) * 5);
        ctx.lineTo(radP.x + Math.cos(a) * 14, radP.y + Math.sin(a) * 14);
        ctx.stroke();
      }
      if (state.showLabels) {
        ctx.fillStyle = '#fde047';
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.fillText(`🌠 ${nearestShower.shower.name} Radiant`, radP.x + 16, radP.y + 4);
      }
    }
  }

  // Corps du système solaire avec textures procédurales
  const bodyScale = Math.min(6.5, 1 + Math.log2(Math.max(1, zoomRatio)) * 0.72);

  for (const body of bodies) {
    const hz = raDecToAltAz(body.ra, body.dec, state.lat, lst);
    const p = projectSky(hz.az, hz.alt, state.centerAz, state.centerAlt, state.fovScale, w, h);
    if (!p.visible) continue;

    hitTargets.push({
      name: body.name,
      type: body.name === 'Sun' || body.name === 'Moon' ? body.name : 'Planet',
      mag: body.mag,
      az: hz.az,
      alt: hz.alt,
      x: p.x,
      y: p.y,
      details: body.name === 'Moon'
        ? `${moonPhase.phaseName} (${moonPhase.illumination}% illuminated) • ${body.description}`
        : body.description
    });

    if (hz.alt < -2 && state.showAtmosphere) continue;

    const radius = body.radiusPx * bodyScale;
    const tex = bodyTextures[body.name];

    if (tex) {
      const drawSize = body.name === 'Saturn' ? radius * 5.2 : radius * 2.2;
      ctx.drawImage(tex, p.x - drawSize / 2, p.y - drawSize / 2, drawSize, drawSize);

      if (body.name === 'Moon') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius * 0.96, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = 'rgba(3, 6, 14, 0.86)';
        ctx.beginPath();
        const startAngle = moonPhase.isWaxing ? Math.PI / 2 : -Math.PI / 2;
        const endAngle = moonPhase.isWaxing ? -Math.PI / 2 : Math.PI / 2;
        ctx.arc(p.x, p.y, radius, startAngle, endAngle);
        const terminatorWidth = Math.cos(moonPhase.phaseFraction * 2 * Math.PI) * radius;
        ctx.ellipse(p.x, p.y, Math.abs(terminatorWidth), radius, 0, endAngle, startAngle, terminatorWidth < 0);
        ctx.fill();
        ctx.restore();
      }
    } else {
      ctx.fillStyle = body.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.showLabels) {
      ctx.fillStyle = '#fde68a';
      ctx.font = '600 12px system-ui, sans-serif';
      const labelOffset = body.name === 'Saturn' ? radius * 2.2 : radius + 6;
      ctx.fillText(body.name, p.x + labelOffset, p.y + 4);
    }
  }

  // Horizon et repères cardinaux
  if (state.showAtmosphere) {
    ctx.fillStyle = '#050b14';
    ctx.beginPath();
    let firstPoint: { x: number; y: number } | null = null;
    for (let az = 0; az <= 360; az += 2) {
      const p = projectSky(az, 0, state.centerAz, state.centerAlt, state.fovScale, w, h);
      if (p.visible) {
        if (!firstPoint) {
          ctx.moveTo(p.x, p.y);
          firstPoint = p;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
    }
    if (firstPoint) {
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Ligne d'horizon légère toujours visible
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  let horizonStarted = false;
  for (let az = 0; az <= 360; az += 2) {
    const p = projectSky(az, 0, state.centerAz, state.centerAlt, state.fovScale, w, h);
    if (p.visible) {
      if (!horizonStarted) {
        ctx.moveTo(p.x, p.y);
        horizonStarted = true;
      } else {
        ctx.lineTo(p.x, p.y);
      }
    } else {
      horizonStarted = false;
    }
  }
  ctx.stroke();

  const compassPoints = [
    { label: 'N', az: 0, major: true },
    { label: 'NNE', az: 22.5, major: false },
    { label: 'NE', az: 45, major: true },
    { label: 'ENE', az: 67.5, major: false },
    { label: 'E', az: 90, major: true },
    { label: 'ESE', az: 112.5, major: false },
    { label: 'SE', az: 135, major: true },
    { label: 'SSE', az: 157.5, major: false },
    { label: 'S', az: 180, major: true },
    { label: 'SSW', az: 202.5, major: false },
    { label: 'SW', az: 225, major: true },
    { label: 'WSW', az: 247.5, major: false },
    { label: 'W', az: 270, major: true },
    { label: 'WNW', az: 292.5, major: false },
    { label: 'NW', az: 315, major: true },
    { label: 'NNW', az: 337.5, major: false }
  ];

  for (const c of compassPoints) {
    if (!c.major && zoomRatio < 1.3) continue;
    const p = projectSky(c.az, 1.5, state.centerAz, state.centerAlt, state.fovScale, w, h);
    if (p.visible && p.x > -50 && p.x < w + 50 && p.y > -50 && p.y < h + 50) {
      ctx.fillStyle = c.major ? '#38bdf8' : 'rgba(125, 211, 252, 0.65)';
      ctx.font = c.major ? '700 13px system-ui, sans-serif' : '600 10px system-ui, sans-serif';
      ctx.fillText(c.label, p.x - 8, p.y);
    }
  }

  if (state.selectedName) {
    const sel = hitTargets.find((t) => t.name === state.selectedName);
    if (sel) {
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sel.x, sel.y, 16, 0, Math.PI * 2);
ctx.stroke(); 
} 
}
requestAnimationFrame(render); 
}
requestAnimationFrame(render);
