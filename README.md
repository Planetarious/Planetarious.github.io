<div align="center">

<svg width="760" height="210" viewBox="0 0 760 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Planetarious — Interactive Open-Source Planetarium">
  <defs>
    <radialGradient id="sky" cx="50%" cy="100%" r="100%">
      <stop offset="0%" stop-color="#172554"/>
      <stop offset="55%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#020617"/>
    </radialGradient>
    <linearGradient id="title" x1="0" x2="1">
      <stop stop-color="#38bdf8"/>
      <stop offset="1" stop-color="#c084fc"/>
    </linearGradient>
  </defs>
  <rect width="760" height="210" rx="22" fill="url(#sky)"/>
  <g fill="#e2e8f0">
    <circle cx="38" cy="46" r="1.2"/><circle cx="94" cy="74" r="1"/><circle cx="142" cy="31" r="1.5"/><circle cx="211" cy="62" r="1"/><circle cx="273" cy="35" r="1.2"/><circle cx="348" cy="58" r="1.4"/><circle cx="408" cy="32" r="1"/><circle cx="467" cy="68" r="1.3"/><circle cx="522" cy="39" r="1"/><circle cx="586" cy="71" r="1.4"/><circle cx="648" cy="34" r="1"/><circle cx="711" cy="57" r="1.3"/><circle cx="74" cy="126" r="1"/><circle cx="181" cy="112" r="1.2"/><circle cx="292" cy="125" r="1"/><circle cx="402" cy="111" r="1.3"/><circle cx="575" cy="143" r="1"/><circle cx="681" cy="119" r="1.4"/><circle cx="730" cy="158" r="1"/> 
  </g>
  <g fill="#38bdf8"><circle cx="126" cy="102" r="2.2"/><circle cx="610" cy="112" r="2.2"/><circle cx="337" cy="155" r="1.8"/></g>
  <g fill="#c084fc"><circle cx="223" cy="184" r="1.8"/><circle cx="548" cy="177" r="1.8"/><circle cx="488" cy="96" r="1.5"/></g>
  <text x="380" y="106" text-anchor="middle" fill="url(#title)" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="54" font-weight="800" letter-spacing="4">PLANETARIOUS</text>
  <text x="380" y="145" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="17" letter-spacing="2">INTERACTIVE OPEN-SOURCE PLANETARIUM</text>
  <g stroke="#38bdf8" stroke-width="1.2" opacity="0.7"><path d="M126 102 L223 184 L337 155 L488 96 L610 112" fill="none"/></g>
  <circle cx="380" cy="184" r="14" fill="#facc15" opacity="0.9"/>
  <circle cx="380" cy="184" r="20" fill="none" stroke="#facc15" stroke-width="1.5" opacity="0.35"/>
</svg>

# <img src="public/icon.svg" align="center" height="60" width="60"> Planetarious

### Look up, explore the sky, and discover the universe around you.

[![🌐 Open Planetarious](https://img.shields.io/badge/🌐-Open%20Planetarious-38bdf8?style=for-the-badge)](https://planetarious.github.io/) [![⚡ Built with Vite](https://img.shields.io/badge/⚡-Built%20with%20Vite-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/) [![🟦 TypeScript](https://img.shields.io/badge/🟦-TypeScript-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

</div>

---

## ✨ The Experience

**Planetarious** is a full-screen, browser-based sky map that brings an observatory to any device. Explore stars, constellations, planets, meteor radiants, deep-sky objects, and the Moon and Sun with a location-aware, atmosphere-aware view of the night sky.

> 🛰️ No telescope, account, or installation is required for the live experience.

---

## 🔭 Explore the Sky

<table>
<tr>
<td width="50%" valign="top">

### 🌠 Objects

- 3,500+ generated background stars
- Named stars with magnitude, azimuth, and altitude
- Sun, Moon, Mercury, Venus, Mars, Jupiter, and Saturn
- Deep-sky galaxies, nebulae, and clusters
- Constellation lines and major seasonal patterns
- Nearby meteor shower radiants

</td>
<td width="50%" valign="top">

### 🧭 Controls

- Drag or swipe to pan the sky
- Zoom with controls, wheel, or pinch
- Search stars, planets, and deep-sky objects
- Inspect objects with a single click
- Pause, rewind, accelerate, or jump to the present
- Change or share the observing location

</td>
</tr>
</table>

### ☀️ Atmosphere-aware rendering

The canvas adapts to the current date, observing location, daylight level, and twilight stage. It also includes dynamic horizons, compass directions, field-of-view readouts, an animated Moon, and adjustable viewing controls.

---

## 🎮 Quick Controls

| Action | Control |
|:--|:--|
| 🖱️ Move the view | Drag the canvas |
| 🔍 Change magnification | `+`, `−`, scroll wheel, or pinch |
| 🎯 Inspect an object | Click a star, planet, or deep-sky marker |
| 🔎 Search the catalog | Use the top search field |
| ⏸️ Pause or resume | **Pause / Play** |
| ⏪ Travel backward | Click `<<` |
| ⏩ Travel forward | Click `>>` |
| 🕒 Return to now | Click **Now** |
| ⬆️ Look overhead | Click **Zenith** |
| 📍 Set a location | Enter coordinates or choose a preset |
| 📡 Use GPS | Click **GPS** |
| 📸 Capture the view | Click **Snapshot** |
| 🔗 Share the sky | Click **Share** |

---

## 🛠️ Built With

- 🟦 **TypeScript** — calculations and application behavior
- 🎨 **HTML** — canvas and user-interface structure
- 💅 **CSS** — controls, panels, and responsive presentation
- ⚡ **Vite** — development and optimized static builds
- 🚀 **GitHub Actions** — automated GitHub Pages deployment

Planetarious uses lightweight, client-side astronomy calculations and generated data instead of a large external catalog dependency.

---

## 🚀 Run Locally

### Requirements

- 🟢 Node.js 20 or newer
- 📦 npm

### Install and start

```bash
npm install
npm run dev
```

Vite will usually serve the project at:

```text
http://localhost:5173
```

### Build for production

```bash
npm run build
```

The optimized static site is written to `dist/`.

### Preview a build

```bash
npm run preview
```

---

## 📂 Project Structure

```text
Planetarious/
├── .github/workflows/deploy.yml  🚀 Pages deployment
├── public/
│   ├── icon.svg                  🪐 Project icon
│   ├── planetarious.js           🌐 Public JavaScript
│   └── docs/                     📚 Documentation assets
├── src/
│   ├── astro.ts                  🧮 Astronomy and projection math
│   ├── catalog.ts                ⭐ Stars and constellation data
│   ├── main.ts                   🎮 Rendering and interactions
│   ├── style.css                 🎨 Interface styling
│   └── textures.ts               🪐 Planet texture generation
├── index.html                    🏠 Canvas and HUD structure
├── package.json                  📦 Scripts and dependencies
├── tsconfig.json                 🟦 TypeScript configuration
└── vite.config.ts                ⚡ Vite build configuration
```

---

## 🧮 Astronomy Features

- 📅 Julian-date conversion
- 🌍 Local sidereal time
- 🔄 Right ascension and declination conversion
- 🗺️ Stereographic sky projection
- 🪐 Low-precision orbital calculations for solar-system bodies
- 🌅 Moon phase, daylight, horizon, and twilight calculations
- 🌠 Meteor shower peak and radiant data

> Planetarious is designed as an educational and visual exploration tool. Orbital models are intentionally lightweight rather than intended for scientific surveying.

---

## 🌐 Deployment

A push to `main` automatically:

1. 📥 Checks out the repository
2. 🟢 Configures Node.js 20
3. 📦 Installs dependencies
4. 🧪 Typechecks and builds the project
5. 📤 Uploads `dist/` as a Pages artifact
6. 🚀 Deploys the site to GitHub Pages

The workflow can also be started manually from the **Actions** tab.

---

## 🤝 Contributing

Contributions are welcome! 💖

1. 🍴 Fork the repository
2. 🌿 Create a feature branch
3. ✨ Make an improvement
4. 🧪 Run `npm run build`
5. 📬 Open a pull request

Bug reports, accessibility ideas, UI improvements, astronomy enhancements, and new catalog features are all appreciated.

---

## 📜 License

Planetarious is available under the [MIT License](LICENSE). ⚖️

---

<div align="center">

### 🌌 Keep looking up.

**Planetarious — explore the night sky from anywhere.** ✨

</div>
