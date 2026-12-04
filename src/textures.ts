export interface BodyTextureMap {
  [name: string]: HTMLCanvasElement;
}

function createOffscreen(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

// Deterministic pseudo-random generator for consistent craters & clouds
function makeRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function generateSolarSystemTextures(): BodyTextureMap {
  const textures: BodyTextureMap = {};
  const size = 256;
  const half = size / 2;
  const r = half - 6;

  // 1. SUN — Corona glow, limb darkening & solar granulation
  {
    const [c, ctx] = createOffscreen(size);
    const corona = ctx.createRadialGradient(half, half, r * 0.75, half, half, half);
    corona.addColorStop(0, 'rgba(253, 224, 71, 0.85)');
    corona.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
    corona.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = corona;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.clip();

    const disk = ctx.createRadialGradient(half - r * 0.15, half - r * 0.15, r * 0.1, half, half, r);
    disk.addColorStop(0, '#fef9c3');
    disk.addColorStop(0.65, '#fde047');
    disk.addColorStop(0.92, '#f59e0b');
    disk.addColorStop(1, '#d97706');
    ctx.fillStyle = disk;
    ctx.fillRect(0, 0, size, size);

    // Subtle solar convection cells & sunspots
    const rng = makeRng(101);
    for (let i = 0; i < 90; i++) {
      const x = rng() * size;
      const y = rng() * size;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(180,83,9,0.09)';
      ctx.beginPath();
      ctx.arc(x, y, 4 + rng() * 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    textures['Sun'] = c;
  }

  // 2. MOON — Maria (dark basalt plains), impact craters & limb shading
  {
    const [c, ctx] = createOffscreen(size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.clip();

    const base = ctx.createRadialGradient(half - r * 0.2, half - r * 0.2, r * 0.1, half, half, r);
    base.addColorStop(0, '#f1f5f9');
    base.addColorStop(0.75, '#cbd5e1');
    base.addColorStop(1, '#64748b');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Lunar Maria (dark patches)
    const maria = [
      { x: 0.38, y: 0.36, rx: 36, ry: 28, rot: -0.3 },
      { x: 0.56, y: 0.34, rx: 28, ry: 22, rot: 0.2 },
      { x: 0.64, y: 0.48, rx: 22, ry: 30, rot: 0.4 },
      { x: 0.34, y: 0.55, rx: 30, ry: 20, rot: -0.2 },
      { x: 0.52, y: 0.60, rx: 24, ry: 18, rot: 0.1 }
    ];
    ctx.fillStyle = 'rgba(71, 85, 105, 0.36)';
    for (const m of maria) {
      ctx.beginPath();
      ctx.ellipse(m.x * size, m.y * size, m.rx, m.ry, m.rot, 0, Math.PI * 2);
      ctx.fill();
    }

    // Impact craters with rim highlights
    const rng = makeRng(202);
    for (let i = 0; i < 65; i++) {
      const cx = 20 + rng() * (size - 40);
      const cy = 20 + rng() * (size - 40);
      const cr = 2 + rng() * 9;
      ctx.fillStyle = 'rgba(51, 65, 85, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx + 0.8, cy + 0.8, cr, 0.2, Math.PI + 0.2);
      ctx.stroke();
    }
    ctx.restore();
    textures['Moon'] = c;
  }

  // 3. MERCURY — Heavily cratered rocky gray-brown sphere
  {
    const [c, ctx] = createOffscreen(size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(half - r * 0.25, half - r * 0.25, r * 0.1, half, half, r);
    grad.addColorStop(0, '#d6d3d1');
    grad.addColorStop(0.7, '#78716c');
    grad.addColorStop(1, '#292524');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const rng = makeRng(303);
    for (let i = 0; i < 80; i++) {
      const cx = 18 + rng() * (size - 36);
      const cy = 18 + rng() * (size - 36);
      const cr = 1.8 + rng() * 7;
      ctx.strokeStyle = 'rgba(231, 229, 228, 0.25)';
      ctx.fillStyle = 'rgba(41, 37, 36, 0.3)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    textures['Mercury'] = c;
  }

  // 4. VENUS — Creamy golden sulfuric cloud swirls
  {
    const [c, ctx] = createOffscreen(size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(half - r * 0.25, half - r * 0.25, r * 0.1, half, half, r);
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(0.65, '#facc15');
    grad.addColorStop(1, '#854d0e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.28)';
    ctx.lineWidth = 14;
    for (let y = 20; y < size; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.33, y - 16, size * 0.66, y + 16, size, y);
      ctx.stroke();
    }
    ctx.restore();
    textures['Venus'] = c;
  }

  // 5. MARS — Rusty iron-oxide surface, dark Syrtis terrain & white polar ice cap
  {
    const [c, ctx] = createOffscreen(size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(half - r * 0.25, half - r * 0.25, r * 0.1, half, half, r);
    grad.addColorStop(0, '#fda4af');
    grad.addColorStop(0.55, '#e11d48');
    grad.addColorStop(1, '#4c0519');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Dark volcanic basalt regions
    ctx.fillStyle = 'rgba(69, 10, 10, 0.34)';
    ctx.beginPath();
    ctx.ellipse(half - 18, half + 10, 48, 24, -0.25, 0, Math.PI * 2);
    ctx.ellipse(half + 32, half - 12, 34, 28, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Northern Polar Ice Cap
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(half, 14, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    textures['Mars'] = c;
  }

  // 6. JUPITER — Multi-colored equatorial cloud belts & Great Red Spot
  {
    const [c, ctx] = createOffscreen(size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.clip();

    const bands = [
      '#a8a29e', '#fef3c7', '#d97706', '#fffbeb',
      '#b45309', '#fef3c7', '#9a3412', '#fde68a', '#78716c'
    ];
    const bandH = size / bands.length;
    bands.forEach((color, idx) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, idx * bandH, size, bandH + 1);
    });

    // Great Red Spot
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(half + 28, half + 26, 22, 13, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 3D Spherical shading overlay
    const shade = ctx.createRadialGradient(half - r * 0.3, half - r * 0.25, r * 0.15, half, half, r);
    shade.addColorStop(0, 'rgba(255,255,255,0.18)');
    shade.addColorStop(0.7, 'rgba(0,0,0,0.05)');
    shade.addColorStop(1, 'rgba(0,0,0,0.68)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, size, size);

    ctx.restore();
    textures['Jupiter'] = c;
  }

  // 7. SATURN — Pale gold banded globe + wide translucent rings with Cassini Division
  {
    const wideSize = 380;
    const [c, ctx] = createOffscreen(wideSize);
    const cx = wideSize / 2;
    const cy = wideSize / 2;
    const planetR = 72;

    // Back half of rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);
    ctx.beginPath();
    ctx.rect(-wideSize / 2, -wideSize / 2, wideSize, wideSize / 2);
    ctx.clip();
    drawSaturnRings(ctx, planetR);
    ctx.restore();

    // Planet sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, planetR, 0, Math.PI * 2);
    ctx.clip();

    const bands = ['#d6d3d1', '#fef08a', '#eab308', '#fef9c3', '#ca8a04', '#fde68a'];
    const bh = (planetR * 2) / bands.length;
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(cx - planetR, cy - planetR + i * bh, planetR * 2, bh + 1);
    });

    const shade = ctx.createRadialGradient(cx - planetR * 0.3, cy - planetR * 0.3, planetR * 0.1, cx, cy, planetR);
    shade.addColorStop(0, 'rgba(255,255,255,0.2)');
    shade.addColorStop(0.75, 'rgba(0,0,0,0.1)');
    shade.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - planetR, cy - planetR, planetR * 2, planetR * 2);
    ctx.restore();

    // Front half of rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);
    ctx.beginPath();
    ctx.rect(-wideSize / 2, 0, wideSize, wideSize / 2);
    ctx.clip();
    drawSaturnRings(ctx, planetR);
    ctx.restore();

    textures['Saturn'] = c;
  }
  // 8. URANUS — Pale cyan ice giant with subtle vertical ring tilt
  {
    const [c, ctx] = createOffscreen(size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(half - r * 0.25, half - r * 0.25, r * 0.1, half, half, r);
    grad.addColorStop(0, '#ecfeff');
    grad.addColorStop(0.65, '#67e8f9');
    grad.addColorStop(1, '#0e7490');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();

    // Faint vertical ring
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(half, half, r * 0.28, r * 1.03, 0.18, 0, Math.PI * 2);
    ctx.stroke();

    textures['Uranus'] = c;
  }

  // 9. NEPTUNE — Deep cobalt blue with high-altitude white methane streaks
  {
    const [c, ctx] = createOffscreen(size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(half - r * 0.25, half - r * 0.25, r * 0.1, half, half, r);
    grad.addColorStop(0, '#60a5fa');
    grad.addColorStop(0.6, '#2563eb');
    grad.addColorStop(1, '#172554');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Great Dark Spot & white cirrus clouds
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(half - 18, half + 14, 20, 11, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(half - 45, half - 22);
    ctx.lineTo(half + 38, half - 18);
    ctx.stroke();

    ctx.restore();
    textures['Neptune'] = c;
  }

  // 10. PLUTO — Icy tan-gray dwarf planet with bright "Heart" (Tombaugh Regio)
  {
    const [c, ctx] = createOffscreen(size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(half - r * 0.25, half - r * 0.25, r * 0.1, half, half, r);
    grad.addColorStop(0, '#e7e5e4');
    grad.addColorStop(0.65, '#a8a29e');
    grad.addColorStop(1, '#44403c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Dark Cthulhu Macula band
    ctx.fillStyle = 'rgba(68, 64, 60, 0.45)';
    ctx.beginPath();
    ctx.ellipse(half - 20, half + 28, 52, 18, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Bright nitrogen-ice "Heart" (Tombaugh Regio)
    ctx.fillStyle = 'rgba(250, 250, 249, 0.72)';
    ctx.beginPath();
    ctx.arc(half + 12, half + 8, 22, 0, Math.PI * 2);
    ctx.arc(half + 32, half + 10, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    textures['Pluto'] = c;
  }

  return textures;
}

function drawSaturnRings(ctx: CanvasRenderingContext2D, planetR: number) {
  // Outer A Ring
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.ellipse(0, 0, planetR * 2.25, planetR * 0.74, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner B Ring (brighter)
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.88)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.ellipse(0, 0, planetR * 1.72, planetR * 0.56, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Faint inner C Ring
  ctx.strokeStyle = 'rgba(214, 211, 209, 0.35)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(0, 0, planetR * 1.32, planetR * 0.43, 0, 0, Math.PI * 2);
  ctx.stroke();
}
