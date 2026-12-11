# 3D Game — Auto Wala: Comic Yatra (Lucknow Edition)

An interactive 3D comic-arcade auto-rickshaw driving and combat game set across a 3,600m scenic Lucknow circuit, available in both **v4.0 React + Three.js** and **Standalone HTML** editions.

## Editions Included

- **v4.0 React + Three.js App** (`auto_wala_comic_yatra_lucknow_edition_v4_0_react.tsx`, served via Vite in `index.html` + `src/main.tsx`)
- **Standalone HTML Edition** (`auto_wala_comic_yatra_lucknow_edition.html` — open directly in a browser, uses Three.js ESM + Tailwind CDN)

## Features (v4.0 React Edition)

- **6 Scenic Lucknow Zones (3,600m Circuit)**:
  1. **Husainabad Heritage** — Rumi Darwaza (with boost ring), Ghanta Ghar clock tower, Bara Imambara domes & minarets
  2. **Chowk & Aminabad** — Heritage shop facades, glowing signboards (Tunday Kababi, Sharma Ji Chai, Prakash Kulfi), marigold torans, steaming chai thela
  3. **Hazratganj Boulevard** — Pink-cream colonial arcades & emporium signs
  4. **Indira Nagar & Munshi Pulia** — Elevated Lucknow Metro viaduct with a moving silver-red Metro train
  5. **Gomti Nagar & Riverfront** — Custom GLSL shimmering Gomti River, sailboats, Ambedkar Memorial elephants & stupa
  6. **Alambagh & Charbagh** — Charbagh Railway Station Indo-Saracenic domes
- **Lucknow Garage Showroom**:
  - **5 Autos**: *Lucknow King CNG*, *Kaali-Peeli Turbo*, *Nawabi Royal Chariot*, *Cyber Ganj Neon*, *Chaudhary Heavy*
  - **4 Drivers**: *Raju Bhaiya*, *Nawab Sahab*, *Rani Speedster*, *Chotu Turbo* (each with stat bonuses & 3D character styling)
  - **Rear Bumper Slogans**: 5 desi presets plus custom bumper text input
- **Graphics & Scenic Studio**:
  - 3 Render Pipelines: **Comic HD** (toon + ink outlines), **Cinematic** (PBR clearcoat + bump/roughness), **Cyber**
  - 3 Lighting Presets: **Golden**, **Neon Night**, **Morning**
  - Selective UnrealBloom post-processing, DPR scaling (`1.0x`, `1.5x HD`, `2.0x Ultra`), 5 Camera Modes (`scenic`, `chase`, `low`, `cockpit`, `orbit` 360° free orbit + scroll zoom), and instant zone teleport
- **Gameplay & Procedural Audio**:
  - **Race** & **Yatra** modes (with toggleable Cruise Assist in Yatra mode), sculpted AI rival autos with Road-Rash-style left/right combat KOs, local Lucknow traffic (e-rickshaws, cycle-rickshaws, scooters), airtime & overtake bonuses, near-miss combos, stunt ramps, metro barricades, puddles, kulhad chai & star pickups, and synthesized WebAudio engine/nitro-whoosh/horn/SFX.

## Controls

| Key / Control | Action |
|---|---|
| `A` / `D` or `◀` / `▶` | Steer Left / Right |
| `W` / `S` or `▲` / `▼` | Accelerate / Brake |
| `Shift` | Nitro Boost |
| `Space` | Jump |
| `F` | Smart Strike (auto-target nearest rival) |
| `Q` / `J` | Strike Left |
| `E` / `K` | Strike Right |
| `H` | Sonic Desi Horn |
| `C` / `V` | Cycle Camera Perspective |
| `P` / `Esc` | Pause / Close Garage |

An on-screen **Ergonomic Arcade Control Deck** is also provided for touch and mouse play.

## Getting Started (v4.0 React App)

### Prerequisites
- Node.js 18+ and npm

### Install & Run

```bash
npm install
npm run dev
```

### Build for Production

```bash
npm run build
npm run preview
```
