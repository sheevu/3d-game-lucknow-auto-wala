import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  Wrench,
  Sliders,
  RotateCcw,
  Zap,
  MapPin,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Trophy,
  Flame,
  Camera,
  Eye,
  Swords,
  ArrowUp,
  Navigation
} from 'lucide-react';

// ============================================================================
// 1. GAME_DATA: 6 LUCKNOW ZONES, 5 AUTOS, 4 DRIVERS, SLOGANS & PRESETS
// ============================================================================
const ZONE_LEN = 600;
const NUM_ZONES = 6;
const TOTAL_LEN = ZONE_LEN * NUM_ZONES; // 3,600m scenic looping Lucknow circuit
const ROAD_HALF_W = 10.2;
const LANE_X = [-6.2, 0, 6.2];

// Smooth sweeping Lucknow boulevard curves & gentle rolling hills
function getRoadX(s) {
  const a = (s / TOTAL_LEN) * Math.PI * 2;
  return Math.sin(a * 2) * 38 + Math.cos(a * 5) * 16;
}

function getRoadY(s) {
  const a = (s / TOTAL_LEN) * Math.PI * 2;
  return Math.sin(a * 3) * 4.2 + Math.cos(a * 6) * 1.5;
}

function getRoadYaw(s) {
  const dx = getRoadX(s + 1.5) - getRoadX(s - 1.5);
  return Math.atan2(dx, 3.0);
}

function wrapDelta(delta, len) {
  let d = ((delta % len) + len) % len;
  if (d > len * 0.5) d -= len;
  return d;
}

const GAME_DATA = {
  LUCKNOW_ZONES: [
    {
      id: 0,
      name: 'HUSAINABAD HERITAGE',
      short: 'Husainabad',
      subtitle: 'Rumi Darwaza • Ghanta Ghar • Bara Imambara',
      gantry: ['HUSAINABAD HERITAGE CORRIDOR ↑', 'RUMI DARWAZA • GHANTA GHAR ↗'],
      startS: 0,
      accent: '#f59e0b'
    },
    {
      id: 1,
      name: 'CHOWK & AMINABAD',
      short: 'Chowk',
      subtitle: 'Tunday Kababi • Sharma Ji Chai • Chikankari Bazaar',
      gantry: ['CHOWK & AMINABAD BAZAAR ↑', 'TUNDAY KABABI • SHARMA JI CHAI ↗'],
      startS: 600,
      accent: '#ef4444'
    },
    {
      id: 2,
      name: 'HAZRATGANJ BOULEVARD',
      short: 'Hazratganj',
      subtitle: 'Pink-Cream Colonial Arcades • Marigold Torans',
      gantry: ['HAZRATGANJ • MG MARG ↑', 'GANJING HERITAGE BOULEVARD ↗'],
      startS: 1200,
      accent: '#ec4899'
    },
    {
      id: 3,
      name: 'INDIRA NAGAR & MUNSHI PULIA',
      short: 'Indira Nagar',
      subtitle: 'Elevated Lucknow Metro Viaduct • Live Metro Train',
      gantry: ['INDIRA NAGAR • MUNSHI PULIA ↑', 'LUCKNOW METRO CORRIDOR ↗'],
      startS: 1800,
      accent: '#10b981'
    },
    {
      id: 4,
      name: 'GOMTI NAGAR & RIVERFRONT',
      short: 'Gomti Nagar',
      subtitle: 'Shimmering Gomti River • Ambedkar Park Elephants',
      gantry: ['GOMTI NAGAR • MARINE DRIVE ↑', 'AMBEDKAR MEMORIAL PARK ↗'],
      startS: 2400,
      accent: '#06b6d4'
    },
    {
      id: 5,
      name: 'ALAMBAGH & CHARBAGH',
      short: 'Charbagh',
      subtitle: 'Indo-Saracenic Charbagh Railway Station Domes',
      gantry: ['ALAMBAGH • CHARBAGH STATION ↑', 'HERITAGE RAILWAY ARCHES ↗'],
      startS: 3000,
      accent: '#8b5cf6'
    }
  ],

  SLOGANS: [
    'HORN OK PLEASE',
    'BHAUKAAL EXPRESS',
    'NAWABI SWAG',
    'BUA KI LADLI',
    'DHEERE CHALO'
  ],

  AUTO_CATALOG: [
    {
      id: 'lucknow_cng',
      name: 'Lucknow King CNG',
      plate: 'UP 32 CY 2026',
      tag: 'Emerald Green & Taxi Yellow • Roof Luggage Rack',
      lower: 0x0b8a42,
      upper: 0xffcc00,
      canopy: 0x1b1e26,
      trim: 0xe2e8f0,
      stats: { speed: 80, accel: 82, nitro: 80, combat: 78 },
      acc: { rack: true, spoiler: false, dome: false, underglow: false, heavyBar: false }
    },
    {
      id: 'kaali_peeli',
      name: 'Kaali-Peeli Turbo',
      plate: 'UP 32 KP 1984',
      tag: 'Glossy Jet Black & Marigold • Twin Racing Spoiler',
      lower: 0x14171f,
      upper: 0xffb703,
      canopy: 0x222631,
      trim: 0xf8fafc,
      stats: { speed: 90, accel: 88, nitro: 84, combat: 78 },
      acc: { rack: false, spoiler: true, dome: false, underglow: false, heavyBar: false }
    },
    {
      id: 'nawabi_chariot',
      name: 'Nawabi Royal Chariot',
      plate: 'UP 32 NW 0001',
      tag: 'Pearl Ivory & Metallic Gold • Royal Dome Ornament',
      lower: 0xf8f3e6,
      upper: 0xd4af37,
      canopy: 0x6b0f26,
      trim: 0xffd43b,
      stats: { speed: 84, accel: 84, nitro: 90, combat: 84 },
      acc: { rack: false, spoiler: false, dome: true, underglow: false, heavyBar: false }
    },
    {
      id: 'cyber_ganj',
      name: 'Cyber Ganj Neon',
      plate: 'UP 32 AI 2099',
      tag: 'Midnight Indigo • Cyan/Magenta Underglow & Wing',
      lower: 0x1e1b4b,
      upper: 0x00f5d4,
      canopy: 0x0f172a,
      trim: 0xff2e7e,
      stats: { speed: 96, accel: 94, nitro: 98, combat: 80 },
      acc: { rack: false, spoiler: true, dome: false, underglow: true, heavyBar: false }
    },
    {
      id: 'chaudhary_heavy',
      name: 'Chaudhary Heavy',
      plate: 'UP 32 BK 7777',
      tag: 'Fiery Crimson-Orange • Chrome Bull-Bar & Tall Stacks',
      lower: 0xd9380f,
      upper: 0xffb703,
      canopy: 0x1c1917,
      trim: 0xf1f5f9,
      stats: { speed: 84, accel: 80, nitro: 82, combat: 98 },
      acc: { rack: true, spoiler: false, dome: false, underglow: false, heavyBar: true }
    }
  ],

  DRIVER_CATALOG: [
    {
      id: 'raju',
      name: 'Raju Bhaiya',
      bio: 'Aviator shades & fluttering saffron gamcha. Street-smart all-rounder.',
      perk: '+6 Combat • +4 Accel',
      shirt: 0xc2a878,
      accent: 0xff6b00,
      skin: 0xc68642,
      hair: 0x18181b,
      style: 'aviators',
      mustache: true,
      bonus: { speed: 4, accel: 4, nitro: 4, combat: 6 }
    },
    {
      id: 'nawab',
      name: 'Nawab Sahab',
      bio: 'White Chikankari kurta, Lakhnavi topi & royal handlebar mustache.',
      perk: '+12 Nitro • +4 Speed',
      shirt: 0xf8fafc,
      accent: 0xf59e0b,
      skin: 0xbe824c,
      hair: 0xe2e8f0,
      style: 'topi',
      mustache: true,
      bonus: { speed: 4, accel: 4, nitro: 12, combat: 4 }
    },
    {
      id: 'rani',
      name: 'Rani Speedster',
      bio: 'Neon pink racing helmet, tinted visor & varsity jacket. Drift queen.',
      perk: '+10 Speed • +8 Accel',
      shirt: 0xec4899,
      accent: 0x00f5d4,
      skin: 0xd49b6a,
      hair: 0x1c1414,
      style: 'helmet',
      mustache: false,
      bonus: { speed: 10, accel: 8, nitro: 6, combat: 4 }
    },
    {
      id: 'chotu',
      name: 'Chotu Turbo',
      bio: 'Backwards cap, over-ear headphones & street hoodie. Heavy KO punch.',
      perk: '+14 Combat • +6 Nitro',
      shirt: 0x06b6d4,
      accent: 0xff2e7e,
      skin: 0xc98d58,
      hair: 0x141418,
      style: 'headphones',
      mustache: false,
      bonus: { speed: 4, accel: 6, nitro: 6, combat: 14 }
    }
  ]
};

// ============================================================================
// 2. SOUND ENGINE (Layered 2-Stroke Synth, Musical Desi Horn, Nitro, Combat)
// ============================================================================
class SoundEngine {
  ctx: AudioContext | null = null;
  initialized = false;
  muted = false;
  paused = false;
  engineOsc1: OscillatorNode | null = null;
  engineOsc2: OscillatorNode | null = null;
  engineGain: GainNode | null = null;
  engineFilter: BiquadFilterNode | null = null;

  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.muted = false;
    this.paused = false;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended' && !this.paused) this.ctx.resume();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.initialized = true;

      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc1.frequency.value = 54;

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 108;

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 190;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);

      this.engineOsc1.start();
      this.engineOsc2.start();
    } catch {
      // Audio unavailable
    }
  }

  setMuted(val: boolean) {
    this.muted = val;
    if (val) this.updateEngine(0, false, true);
  }

  setPaused(val: boolean) {
    this.paused = val;
    if (!this.initialized || !this.ctx) return;
    if (val) {
      this.updateEngine(0, false, true);
      if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  updateEngine(speed: number, boosting: boolean, forceSilent = false) {
    if (!this.initialized || !this.ctx || !this.engineOsc1) return;
    const now = this.ctx.currentTime;
    const silent = this.muted || this.paused || forceSilent;
    const gain = silent ? 0 : boosting ? 0.048 : 0.022;
    const baseFreq = 46 + speed * 1.15 + (boosting ? 36 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(170 + speed * 4.2 + (boosting ? 280 : 0), now, 0.05);
    this.engineGain.gain.setTargetAtTime(gain, now, 0.05);
  }

  playTone(type: OscillatorType, f1: number, f2: number, dur: number, vol = 0.12, delay = 0) {
    this.init();
    if (this.muted || this.paused || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playNitroWhoosh() {
    this.init();
    if (this.muted || this.paused || !this.ctx) return;
    const dur = 0.34;
    const sampleCount = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const now = this.ctx.currentTime;
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + dur);
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    this.playTone('sawtooth', 160, 520, 0.28, 0.08);
  }

  playHorn() {
    [
      [523, 0],
      [659, 0.11],
      [784, 0.22],
      [659, 0.34]
    ].forEach(([f, d]) => {
      this.playTone('sawtooth', f, f * 0.99, 0.1, 0.09, d);
      this.playTone('square', f * 1.25, f * 1.24, 0.1, 0.05, d);
    });
  }

  playJump(isRamp = false) {
    this.playTone('triangle', isRamp ? 190 : 155, isRamp ? 660 : 450, 0.24, 0.15);
  }

  playLand() {
    this.playTone('sine', 130, 38, 0.16, 0.16);
  }

  playSwing() {
    this.playTone('triangle', 360, 120, 0.11, 0.1);
  }

  playKO() {
    this.playTone('sawtooth', 175, 48, 0.2, 0.18);
    this.playTone('triangle', 540, 960, 0.16, 0.13, 0.05);
  }

  playBoostSurge() {
    this.playTone('sawtooth', 140, 680, 0.36, 0.12);
  }

  playSplash() {
    this.playTone('sine', 520, 180, 0.2, 0.12);
  }

  playBump() {
    this.playTone('triangle', 140, 42, 0.18, 0.16);
  }

  playPickup(big = false) {
    const seq = big ? [523, 659, 784, 1046] : [587, 880];
    seq.forEach((n, i) => this.playTone('triangle', n, n * 1.02, 0.16, 0.1, i * 0.05));
  }
}

const soundEngine = new SoundEngine();

// ============================================================================
// 3. TEXTURE FACTORY (High-Res Procedural Albedo, Bump & Roughness Maps)
// ============================================================================
const TextureFactory = {
  finalize(canvas, rx = 1, ry = 1, aniso = 8, isColor = true) {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.needsUpdate = true;
    return tex;
  },

  createRoadMaps(aniso) {
    const size = 1024;
    const cCol = document.createElement('canvas');
    const cRough = document.createElement('canvas');
    cCol.width = cRough.width = size;
    cCol.height = cRough.height = size;
    const ctx = cCol.getContext('2d');
    const rCtx = cRough.getContext('2d');

    ctx.fillStyle = '#282b34';
    ctx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#cfcfcf';
    rCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 30 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }

    for (let p = 0; p < 12; p++) {
      const px = 120 + Math.random() * 784;
      const py = Math.random() * size;
      const rx = 30 + Math.random() * 65;
      const ry = 18 + Math.random() * 45;
      rCtx.fillStyle = 'rgba(30, 30, 30, 0.72)';
      rCtx.beginPath();
      rCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      rCtx.fill();
      ctx.fillStyle = 'rgba(18, 22, 32, 0.22)';
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(72, 0, 12, size);
    ctx.fillRect(940, 0, 12, size);

    ctx.fillStyle = '#ffbe0b';
    ctx.fillRect(504, 0, 6, size);
    ctx.fillRect(514, 0, 6, size);

    ctx.fillStyle = '#e2e8f0';
    [356, 668].forEach((lx) => {
      for (let y = 24; y < size; y += 128) ctx.fillRect(lx - 6, y, 12, 68);
    });

    for (let y = 0; y < size; y += 128) {
      ctx.fillStyle = (y / 128) % 2 === 0 ? '#ffbe0b' : '#14161e';
      ctx.fillRect(0, y, 58, 128);
      ctx.fillRect(966, y, 58, 128);
    }

    return {
      map: this.finalize(cCol, 1, 18, aniso, true),
      roughnessMap: this.finalize(cRough, 1, 18, aniso, false)
    };
  },

  createSandstoneMaps(base, b1, b2, aniso) {
    const c = document.createElement('canvas');
    const b = document.createElement('canvas');
    c.width = b.width = 512;
    c.height = b.height = 512;
    const ctx = c.getContext('2d');
    const bCtx = b.getContext('2d');

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, 0, 512, 512);

    for (let r = 0; r < 16; r++) {
      const off = (r % 2) * 32;
      for (let col = -1; col < 10; col++) {
        ctx.fillStyle = (r + col) % 3 === 0 ? b2 : b1;
        ctx.fillRect(col * 64 + off + 2, r * 32 + 2, 60, 28);
        bCtx.fillStyle = '#d8d8d8';
        bCtx.fillRect(col * 64 + off + 3, r * 32 + 3, 58, 26);
      }
    }
    ctx.strokeStyle = 'rgba(255,245,215,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 238, 496, 36);

    return {
      map: this.finalize(c, 2, 2, aniso, true),
      bumpMap: this.finalize(b, 2, 2, aniso, false)
    };
  },

  createFacadeTexture(bg, trim, aniso) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, 512, 28);
    ctx.fillRect(0, 236, 512, 24);
    ctx.fillRect(0, 484, 512, 28);
    for (let i = 0; i < 4; i++) {
      const wx = i * 128 + 64;
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(wx, 108, 38, Math.PI, 0);
      ctx.lineTo(wx + 38, 210);
      ctx.lineTo(wx - 38, 210);
      ctx.fill();
      ctx.fillStyle = '#ffe8a3';
      ctx.beginPath();
      ctx.arc(wx, 112, 28, Math.PI, 0);
      ctx.lineTo(wx + 28, 200);
      ctx.lineTo(wx - 28, 200);
      ctx.fill();
      ctx.fillStyle = '#b4532a';
      ctx.beginPath();
      ctx.arc(wx, 344, 42, Math.PI, 0);
      ctx.lineTo(wx + 42, 484);
      ctx.lineTo(wx - 42, 484);
      ctx.fill();
    }
    return this.finalize(c, 2, 1, aniso, true);
  },

  createSignBoard(title, subtitle, bg1, bg2, aniso = 8) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 320;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 1024, 320);
    g.addColorStop(0, bg1);
    g.addColorStop(1, bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 320);
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 16;
    ctx.strokeRect(16, 16, 992, 288);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 82px Impact, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#11131a';
    ctx.strokeText(title, 512, 128);
    ctx.fillStyle = '#fff9db';
    ctx.fillText(title, 512, 128);
    ctx.font = 'bold 38px sans-serif';
    ctx.fillStyle = '#ffd43b';
    ctx.fillText(subtitle, 512, 232);
    return this.finalize(c, 1, 1, aniso, true);
  },

  createHighwayGantry(lines, aniso = 8) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 384;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0d6838';
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 16;
    ctx.strokeRect(20, 20, 984, 344);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, i) => {
      ctx.font = i === 0 ? 'bold 64px sans-serif' : 'bold 46px sans-serif';
      ctx.fillStyle = i === 0 ? '#ffffff' : '#ffe066';
      ctx.fillText(line, 512, i === 0 ? 132 : 256);
    });
    return this.finalize(c, 1, 1, aniso, true);
  },

  createBumperPlaque(slogan, plate, aniso = 8) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffcb05';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#d62828';
    ctx.lineWidth = 18;
    ctx.strokeRect(14, 14, 996, 228);
    ctx.strokeStyle = '#11131a';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 968, 200);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${slogan.length > 18 ? 50 : 66}px Impact, sans-serif`;
    ctx.fillStyle = '#b5171e';
    ctx.fillText(slogan, 512, 100);
    ctx.fillStyle = '#11131a';
    ctx.fillRect(342, 152, 340, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(plate, 512, 180);
    return this.finalize(c, 1, 1, aniso, true);
  },

  createClockFace(aniso = 8) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b07d24';
    ctx.fillRect(0, 0, 512, 512);
    ctx.beginPath();
    ctx.arc(256, 256, 236, 0, Math.PI * 2);
    ctx.fillStyle = '#fff9df';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#3b240b';
    ctx.stroke();
    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#1b140c';
    ctx.font = 'bold 36px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(romans[i], 256 + Math.cos(a) * 175, 256 + Math.sin(a) * 175);
    }
    return this.finalize(c, 1, 1, aniso, true);
  },

  createRivalBadge(name) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(15, 17, 26, 0.88)';
    ctx.beginPath();
    ctx.roundRect(16, 16, 480, 96, 28);
    ctx.fill();
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 256, 66);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
};

// ============================================================================
// 4. SCENE3D COMPONENT (Panoramic Lucknow Skyline, Side Sightlines & 4 Cameras)
// ============================================================================
function Scene3D({
  paused,
  garageOpen,
  mode,
  cruiseAssist,
  renderStyle,
  timeOfDay,
  dprSetting,
  bloomEnabled,
  cameraMode,
  autoId,
  driverId,
  slogan,
  actionRef,
  onTelemetry,
  onZoneChange,
  onCallout
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    paused,
    garageOpen,
    mode,
    cruiseAssist,
    renderStyle,
    timeOfDay,
    dprSetting,
    bloomEnabled,
    cameraMode,
    autoId,
    driverId,
    slogan
  });
  const callbacksRef = useRef({ onTelemetry, onZoneChange, onCallout });

  useEffect(() => {
    propsRef.current = {
      paused,
      garageOpen,
      mode,
      cruiseAssist,
      renderStyle,
      timeOfDay,
      dprSetting,
      bloomEnabled,
      cameraMode,
      autoId,
      driverId,
      slogan
    };
  }, [paused, garageOpen, mode, cruiseAssist, renderStyle, timeOfDay, dprSetting, bloomEnabled, cameraMode, autoId, driverId, slogan]);

  useEffect(() => {
    callbacksRef.current = { onTelemetry, onZoneChange, onCallout };
  }, [onTelemetry, onZoneChange, onCallout]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // 1. Renderer & Upscaling Pipeline
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(propsRef.current.dprSetting);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const aniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xe28d66, 0.0016); // Lighter fog so distant Lucknow landmarks shine!

    const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.4, 1400);
    camera.position.set(0, 6.2, 13.5);

    // 2. Procedural HDR Environment Map via PMREMGenerator
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x281e45);
    const envSun = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe49e }));
    envSun.position.set(16, 14, -22);
    envScene.add(envSun);
    const envNeon1 = new THREE.Mesh(new THREE.BoxGeometry(20, 4, 1), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
    envNeon1.position.set(-18, 6, 10);
    envScene.add(envNeon1);
    const envNeon2 = new THREE.Mesh(new THREE.BoxGeometry(20, 4, 1), new THREE.MeshBasicMaterial({ color: 0xff2e7e }));
    envNeon2.position.set(18, 6, 10);
    envScene.add(envNeon2);
    const envRT = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // 3. Synchronous Selective Bloom Post-Processing
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(propsRef.current.dprSetting);
      composer.setSize(window.innerWidth, window.innerHeight);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.34, 0.55, 0.82);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
      bloomPass = null;
    }

    // 4. Multi-Style Material Factory
    const gradData = new Uint8Array([72, 72, 72, 255, 162, 162, 162, 255, 255, 255, 255, 255]);
    const toonGrad = new THREE.DataTexture(gradData, 3, 1, THREE.RGBAFormat);
    toonGrad.minFilter = THREE.NearestFilter;
    toonGrad.magFilter = THREE.NearestFilter;
    toonGrad.generateMipmaps = false;
    toonGrad.needsUpdate = true;

    const inkMat = new THREE.MeshBasicMaterial({ color: 0x11131a, side: THREE.BackSide });
    const styledRegistry = [];
    const nightGlowRegistry = [];

    function makeMesh(geometry: THREE.BufferGeometry, opts: Record<string, any> = {}) {
      const color = opts.color !== undefined ? opts.color : 0xffffff;
      const emissive = opts.emissive !== undefined ? opts.emissive : 0x000000;
      const emissiveIntensity = opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 0;

      const comicMat = new THREE.MeshToonMaterial({
        color,
        map: opts.map || null,
        gradientMap: toonGrad,
        emissive,
        emissiveIntensity,
        transparent: !!opts.transparent,
        opacity: opts.opacity !== undefined ? opts.opacity : 1,
        side: opts.side || THREE.FrontSide
      });

      const pbrMat = new THREE.MeshPhysicalMaterial({
        color,
        map: opts.map || null,
        bumpMap: opts.bumpMap || null,
        bumpScale: opts.bumpMap ? 0.14 : 0,
        roughnessMap: opts.roughnessMap || null,
        roughness: opts.roughness !== undefined ? opts.roughness : 0.38,
        metalness: opts.metalness !== undefined ? opts.metalness : 0.16,
        clearcoat: opts.clearcoat !== undefined ? opts.clearcoat : 0.0,
        clearcoatRoughness: 0.1,
        emissive,
        emissiveIntensity,
        transparent: !!opts.transparent,
        opacity: opts.opacity !== undefined ? opts.opacity : 1,
        side: opts.side || THREE.FrontSide
      });

      const cyberMat = new THREE.MeshStandardMaterial({
        color: opts.cyberColor !== undefined ? opts.cyberColor : color,
        map: opts.map || null,
        roughness: 0.25,
        metalness: 0.55,
        emissive: opts.cyberEmissive !== undefined ? opts.cyberEmissive : emissive,
        emissiveIntensity: opts.cyberEmissiveIntensity !== undefined ? opts.cyberEmissiveIntensity : Math.max(emissiveIntensity, 0.18),
        transparent: !!opts.transparent,
        opacity: opts.opacity !== undefined ? opts.opacity : 1,
        side: opts.side || THREE.FrontSide
      });

      const style = propsRef.current.renderStyle;
      const mat = style === 'comic' ? comicMat : style === 'pbr' ? pbrMat : cyberMat;
      const mesh = new THREE.Mesh(geometry, mat);
      if (opts.castShadow) mesh.castShadow = true;
      if (opts.receiveShadow) mesh.receiveShadow = true;

      let outlineMesh = null;
      if (opts.outline) {
        const s = opts.outlineScale || 1.036;
        outlineMesh = new THREE.Mesh(geometry, inkMat);
        outlineMesh.scale.set(s, s, s);
        outlineMesh.visible = style === 'comic';
        mesh.add(outlineMesh);
      }

      const bundle = { mesh, comicMat, pbrMat, cyberMat, outlineMesh };
      if (!opts.dynamic) styledRegistry.push(bundle);
      else mesh.userData.styleBundle = bundle;

      if (opts.nightEmissive !== undefined) {
        nightGlowRegistry.push({ comicMat, pbrMat, cyberMat, day: emissiveIntensity, night: opts.nightEmissive });
      }
      return mesh;
    }

    // 5. High-Res Procedural Textures
    const roadMaps = TextureFactory.createRoadMaps(aniso);
    const sandstoneMaps = TextureFactory.createSandstoneMaps('#ecc188', '#dca668', '#cc9050', aniso);
    const pinkSandMaps = TextureFactory.createSandstoneMaps('#e9a993', '#d9937c', '#c97e68', aniso);
    const redBrickMaps = TextureFactory.createSandstoneMaps('#c8a98a', '#a83226', '#8c261d', aniso);
    const hazratTex = TextureFactory.createFacadeTexture('#f2b5a8', '#fff5e4', aniso);
    const chowkTex = TextureFactory.createFacadeTexture('#e8c38e', '#fff0d4', aniso);
    const clockTex = TextureFactory.createClockFace(aniso);

    const shopSigns = [
      TextureFactory.createSignBoard('TUNDAY KABABI', '★ CHOWK ORIGINAL • EST. 1905 ★', '#7f1d1d', '#b91c1c', aniso),
      TextureFactory.createSignBoard('SHARMA JI CHAI', '★ KULHAD CHAI & BUN MASKA ★', '#c2410c', '#ea580c', aniso),
      TextureFactory.createSignBoard('PRAKASH KULFI', '✦ AMINABAD FAMOUS FALOODA ✦', '#9d174d', '#db2777', aniso),
      TextureFactory.createSignBoard('LUCKNOW CHIKANKARI', '✦ HERITAGE EMBROIDERY ✦', '#1e3a8a', '#3730a3', aniso),
      TextureFactory.createSignBoard('ROYAL CHAAT', '★ BASKET CHAAT • HAZRATGANJ ★', '#065f46', '#059669', aniso),
      TextureFactory.createSignBoard('HAZRATGANJ EMPORIUM', '✦ NAWABI SILK & ATTAR ✦', '#581c87', '#7e22ce', aniso)
    ];

    // 6. Custom GLSL Sky Dome Shader
    const skyUniforms = {
      uTime: { value: 0 },
      topColor: { value: new THREE.Color(0x2a1b59) },
      midColor: { value: new THREE.Color(0xc9556b) },
      horizonColor: { value: new THREE.Color(0xffb86b) },
      sunDir: { value: new THREE.Vector3(0.22, 0.24, -0.94).normalize() },
      sunColor: { value: new THREE.Color(0xfff0a3) },
      sunScale: { value: 1.0 },
      starIntensity: { value: 0.0 }
    };

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(1100, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 vPos; void main() { vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime, sunScale, starIntensity;
          uniform vec3 topColor, midColor, horizonColor, sunDir, sunColor;
          varying vec3 vPos;
          float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
          void main() {
            vec3 dir = normalize(vPos);
            float h = clamp(dir.y, 0.0, 1.0);
            vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.32, h));
            col = mix(col, topColor, smoothstep(0.26, 0.85, h));
            float sunDot = max(dot(dir, normalize(sunDir)), 0.0);
            col += sunColor * (smoothstep(0.995, 0.9985, sunDot) * 1.45 + pow(sunDot, 16.0) * 0.42) * sunScale;
            if (h > 0.06 && h < 0.52) {
              float cWave = sin(dir.x * 9.0 + uTime * 0.14) * cos(dir.z * 7.0 - uTime * 0.09);
              float cloud = smoothstep(0.45, 0.78, cWave) * smoothstep(0.06, 0.18, h) * smoothstep(0.52, 0.25, h);
              col = mix(col, mix(horizonColor, vec3(1.0, 0.95, 0.88), 0.5), cloud * 0.35 * (1.0 - starIntensity * 0.7));
            }
            if (starIntensity > 0.01 && h > 0.08) {
              if (hash(floor(dir * 160.0)) > 0.992) col += vec3(1.0, 0.96, 0.85) * starIntensity * smoothstep(0.08, 0.32, h);
            }
            gl_FragColor = vec4(col, 1.0);
          }
        `
      })
    );
    scene.add(skyDome);

    // Panoramic 360° Distant Lucknow Horizon Silhouette Ring (Domes, Minarets, Gomti Skyline!)
    const skylineGroup = new THREE.Group();
    const skySilMat = new THREE.MeshBasicMaterial({ color: 0x3b234a, transparent: true, opacity: 0.52 });
    const skyGoldMat = new THREE.MeshBasicMaterial({ color: 0xffc86b, transparent: true, opacity: 0.42 });
    for (let i = 0; i < 42; i++) {
      const ang = (i / 42) * Math.PI * 2;
      const dist = 480 + (i % 3) * 35;
      const sx = Math.cos(ang) * dist;
      const sz = Math.sin(ang) * dist;
      const bH = 26 + (i % 5) * 14;
      const block = new THREE.Mesh(new THREE.BoxGeometry(28 + (i % 3) * 12, bH, 22), skySilMat);
      block.position.set(sx, bH * 0.5 - 6, sz);
      block.lookAt(0, bH * 0.5 - 6, 0);
      skylineGroup.add(block);

      if (i % 3 === 0) {
        // Nawabi Mughal Onion Dome on horizon
        const dome = new THREE.Mesh(new THREE.SphereGeometry(12, 12, 8), skyGoldMat);
        dome.position.set(sx, bH + 2, sz);
        skylineGroup.add(dome);
      } else if (i % 4 === 1) {
        // Tall Minaret Spire
        const minaret = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, bH + 26, 8), skyGoldMat);
        minaret.position.set(sx, (bH + 26) * 0.5 - 4, sz);
        skylineGroup.add(minaret);
      }
    }
    scene.add(skylineGroup);

    // Lighting Rig
    const dirLight = new THREE.DirectionalLight(0xffb56b, 2.35);
    dirLight.position.set(42, 68, -32);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 260;
    dirLight.shadow.camera.left = -64;
    dirLight.shadow.camera.right = 64;
    dirLight.shadow.camera.top = 64;
    dirLight.shadow.camera.bottom = -64;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const hemiLight = new THREE.HemisphereLight(0xffc994, 0x4a356e, 1.15);
    scene.add(hemiLight);

    // 7. DYNAMIC CURVED & UNDULATING ROAD RIBBON + FOOTPATHS & VERGE TERRAIN
    const ROAD_SEGS = 80;
    const ROAD_MIN_DS = -45;
    const ROAD_MAX_DS = 380;
    const roadGeo = new THREE.PlaneGeometry(ROAD_HALF_W * 2, ROAD_MAX_DS - ROAD_MIN_DS, 2, ROAD_SEGS);
    const roadPosAttr = roadGeo.attributes.position;
    const roadUvAttr = roadGeo.attributes.uv;

    const roadMesh = makeMesh(roadGeo, {
      map: roadMaps.map,
      roughnessMap: roadMaps.roughnessMap,
      roughness: 0.78,
      metalness: 0.08,
      receiveShadow: true
    });
    scene.add(roadMesh);

    const footGeoL = new THREE.PlaneGeometry(5.6, ROAD_MAX_DS - ROAD_MIN_DS, 1, ROAD_SEGS);
    const footGeoR = new THREE.PlaneGeometry(5.6, ROAD_MAX_DS - ROAD_MIN_DS, 1, ROAD_SEGS);
    const footPosL = footGeoL.attributes.position;
    const footPosR = footGeoR.attributes.position;
    const footUvL = footGeoL.attributes.uv;
    const footUvR = footGeoR.attributes.uv;
    [
      makeMesh(footGeoL, { color: 0xd8c3a5, bumpMap: sandstoneMaps.bumpMap, roughness: 0.9, receiveShadow: true }),
      makeMesh(footGeoR, { color: 0xd8c3a5, bumpMap: sandstoneMaps.bumpMap, roughness: 0.9, receiveShadow: true })
    ].forEach((m) => scene.add(m));

    const vergeGeoL = new THREE.PlaneGeometry(90, ROAD_MAX_DS - ROAD_MIN_DS, 1, ROAD_SEGS);
    const vergeGeoR = new THREE.PlaneGeometry(90, ROAD_MAX_DS - ROAD_MIN_DS, 1, ROAD_SEGS);
    const vergePosL = vergeGeoL.attributes.position;
    const vergePosR = vergeGeoR.attributes.position;
    [
      makeMesh(vergeGeoL, { color: 0x6f5e48, roughness: 0.96, receiveShadow: true }),
      makeMesh(vergeGeoR, { color: 0x6f5e48, roughness: 0.96, receiveShadow: true })
    ].forEach((m) => scene.add(m));

    const baseGround = makeMesh(new THREE.PlaneGeometry(1400, 1400), { color: 0x5c4c38, roughness: 0.98, receiveShadow: true });
    baseGround.rotation.x = -Math.PI / 2;
    baseGround.position.set(0, -24, -160);
    scene.add(baseGround);

    function updateCurvedRoadRibbon(worldDist: number) {
      const baseX = getRoadX(worldDist);
      const baseY = getRoadY(worldDist);
      for (let r = 0; r <= ROAD_SEGS; r++) {
        const frac = r / ROAD_SEGS;
        const ds = ROAD_MIN_DS + frac * (ROAD_MAX_DS - ROAD_MIN_DS);
        const s = worldDist + ds;
        const cx = getRoadX(s) - baseX;
        const cy = getRoadY(s) - baseY;
        const cz = -ds;
        for (let c = 0; c <= 2; c++) {
          const idx = r * 3 + c;
          const lat = (c - 1) * ROAD_HALF_W;
          roadPosAttr.setXYZ(idx, cx + lat, cy, cz);
          roadUvAttr.setXY(idx, c * 0.5, (s * 0.022) % 1000);
        }
        const i0 = r * 2;
        const i1 = r * 2 + 1;
        const uvY = (s * 0.04) % 1000;
        footPosL.setXYZ(i0, cx - (ROAD_HALF_W + 5.6), cy + 0.14, cz);
        footPosL.setXYZ(i1, cx - ROAD_HALF_W, cy + 0.14, cz);
        footUvL.setXY(i0, 0, uvY);
        footUvL.setXY(i1, 1, uvY);

        footPosR.setXYZ(i0, cx + ROAD_HALF_W, cy + 0.14, cz);
        footPosR.setXYZ(i1, cx + (ROAD_HALF_W + 5.6), cy + 0.14, cz);
        footUvR.setXY(i0, 0, uvY);
        footUvR.setXY(i1, 1, uvY);

        vergePosL.setXYZ(i0, cx - 106, cy - 0.65, cz);
        vergePosL.setXYZ(i1, cx - (ROAD_HALF_W + 5.5), cy - 0.05, cz);
        vergePosR.setXYZ(i0, cx + (ROAD_HALF_W + 5.5), cy - 0.05, cz);
        vergePosR.setXYZ(i1, cx + 106, cy - 0.65, cz);
      }
      roadPosAttr.needsUpdate = true;
      roadUvAttr.needsUpdate = true;
      roadGeo.computeVertexNormals();
      footPosL.needsUpdate = true;
      footPosR.needsUpdate = true;
      footUvL.needsUpdate = true;
      footUvR.needsUpdate = true;
      footGeoL.computeVertexNormals();
      footGeoR.computeVertexNormals();
      vergePosL.needsUpdate = true;
      vergePosR.needsUpdate = true;
      vergeGeoL.computeVertexNormals();
      vergeGeoR.computeVertexNormals();
    }

    // 8. CUSTOM GLSL SHIMMERING GOMTI RIVER WATER
    const waterUniforms = {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(0x0a5c94) },
      uBrightColor: { value: new THREE.Color(0x24add9) },
      uShimmerColor: { value: new THREE.Color(0xffedb8) }
    };
    const gomtiWaterMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepColor, uBrightColor, uShimmerColor;
        varying vec2 vUv;
        void main() {
          float w1 = sin(vUv.x * 26.0 + uTime * 2.2) * cos(vUv.y * 42.0 - uTime * 1.6);
          float w2 = sin(vUv.y * 65.0 + uTime * 3.1 + vUv.x * 12.0);
          float shimmer = smoothstep(0.55, 0.95, w1 * 0.5 + w2 * 0.5);
          vec3 col = mix(uDeepColor, uBrightColor, 0.4 + 0.3 * w1) + uShimmerColor * shimmer * 0.58;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    // 9. TRACK-ALIGNED PROPS & 6 RICH LUCKNOW LANDMARK SET-PIECES
    const trackItems: Array<{ group: THREE.Object3D; s: number; lat: number; yOff: number; alignYaw: boolean }> = [];
    const animatedClocks: THREE.Object3D[] = [];
    const swayingGarlands: Array<{ group: THREE.Object3D; phase: number }> = [];
    const steamPuffs: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
    let rumiBoostRing: THREE.Group | null = null;
    let rumiTrackItem: { group: THREE.Object3D; s: number; lat: number; yOff: number; alignYaw: boolean } | null = null;
    let metroTrainGroup: THREE.Group | null = null;

    function addTrackItem(group: THREE.Object3D, s: number, lat = 0, yOff = 0, alignYaw = true) {
      scene.add(group);
      const item = { group, s, lat, yOff, alignYaw };
      trackItems.push(item);
      return item;
    }

    function buildTree() {
      const g = new THREE.Group();
      const tr = makeMesh(new THREE.CylinderGeometry(0.24, 0.42, 4.4, 7), { color: 0x5c3d2e, outline: true, castShadow: true });
      tr.position.y = 2.2;
      g.add(tr);
      const cols = [0xff4d1a, 0xff6b2b, 0x2e8b47];
      [[0, 5.2, 0, 2.5], [-1.5, 4.7, 0.6, 1.8], [1.5, 4.8, -0.5, 1.9]].forEach(([x, y, z, r], i) => {
        const p = makeMesh(new THREE.DodecahedronGeometry(r, 1), { color: cols[i], outline: true, castShadow: true });
        p.position.set(x, y, z);
        p.scale.y = 0.72;
        g.add(p);
      });
      return g;
    }

    function buildLamp(side = 1) {
      const g = new THREE.Group();
      const pole = makeMesh(new THREE.CylinderGeometry(0.1, 0.16, 8.2, 6), { color: 0x1d2028, metalness: 0.7, outline: true });
      pole.position.y = 4.1;
      g.add(pole);
      const globe = makeMesh(new THREE.SphereGeometry(0.42, 8, 6), { color: 0xfff4c2, emissive: 0xffbd4a, emissiveIntensity: 0.5, nightEmissive: 2.2 });
      globe.position.set(-side * 1.1, 8.3, 0);
      g.add(globe);
      return g;
    }

    function buildGantry(lines) {
      const g = new THREE.Group();
      [-12.2, 12.2].forEach((px) => {
        const pil = makeMesh(new THREE.CylinderGeometry(0.32, 0.38, 12.6, 6), { color: 0x9aa5b1, metalness: 0.6, outline: true });
        pil.position.set(px, 6.3, 0);
        g.add(pil);
      });
      const board = makeMesh(new THREE.BoxGeometry(15.6, 4.6, 0.35), {
        map: TextureFactory.createHighwayGantry(lines, aniso),
        emissive: 0x154f2d,
        emissiveIntensity: 0.16,
        nightEmissive: 0.9,
        outline: true
      });
      board.position.set(0, 12.0, 0.3);
      g.add(board);
      return g;
    }

    GAME_DATA.LUCKNOW_ZONES.forEach((z) => {
      addTrackItem(buildGantry(z.gantry), z.startS + 30, 0, 0, true);
    });

    // ZONE 1: HUSAINABAD (Rumi Darwaza + Boost Ring + Ghanta Ghar + Bara Imambara + Picture Gallery)
    {
      const rumi = new THREE.Group();
      [-15.2, 15.2].forEach((px) => {
        const pier = makeMesh(new THREE.BoxGeometry(9.2, 22, 9.4), { map: sandstoneMaps.map, bumpMap: sandstoneMaps.bumpMap, outline: true, castShadow: true });
        pier.position.set(px, 11, 0);
        rumi.add(pier);
      });
      const bridge = makeMesh(new THREE.BoxGeometry(28.5, 9.2, 8.8), { map: sandstoneMaps.map, bumpMap: sandstoneMaps.bumpMap, outline: true, castShadow: true });
      bridge.position.set(0, 21.8, 0);
      rumi.add(bridge);
      const arch = makeMesh(new THREE.TorusGeometry(10.2, 1.55, 10, 24, Math.PI), { map: sandstoneMaps.map, outline: true });
      arch.position.set(0, 12.2, 4.3);
      rumi.add(arch);
      const chhatri = makeMesh(new THREE.SphereGeometry(4.6, 14, 10), { color: 0xf7d8a3, outline: true });
      chhatri.position.set(0, 30.8, 0);
      rumi.add(chhatri);
      rumiBoostRing = new THREE.Group();
      rumiBoostRing.position.set(0, 4.4, 0);
      rumiBoostRing.add(makeMesh(new THREE.TorusGeometry(4.4, 0.3, 10, 24), { color: 0xffea00, emissive: 0xff9900, emissiveIntensity: 1.1, nightEmissive: 2.0 }));
      rumiBoostRing.add(makeMesh(new THREE.TorusGeometry(3.5, 0.14, 8, 20), { color: 0x00f5d4, emissive: 0x00f5d4, emissiveIntensity: 1.2, nightEmissive: 2.0 }));
      rumi.add(rumiBoostRing);
      rumiTrackItem = addTrackItem(rumi, 150, 0, 0, true);

      // Ghanta Ghar Clock Tower (4-sided dials with hour + minute hands)
      const tower = new THREE.Group();
      const shaft = makeMesh(new THREE.BoxGeometry(11.5, 42, 11.5), { map: redBrickMaps.map, bumpMap: redBrickMaps.bumpMap, outline: true, castShadow: true });
      shaft.position.y = 21;
      tower.add(shaft);
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rotY) => {
        const dialHolder = new THREE.Group();
        dialHolder.rotation.y = rotY;
        const dial = makeMesh(new THREE.CylinderGeometry(4.2, 4.2, 0.4, 20), { map: clockTex, emissive: 0xffd275, emissiveIntensity: 0.45, nightEmissive: 1.6 });
        dial.rotation.x = Math.PI / 2;
        dial.position.set(0, 34, 5.9);
        dialHolder.add(dial);
        const mHand = new THREE.Group();
        mHand.position.set(0, 34, 6.2);
        const mBar = makeMesh(new THREE.BoxGeometry(0.22, 2.9, 0.1), { color: 0xb5171e });
        mBar.position.y = 1.2;
        mHand.add(mBar);
        dialHolder.add(mHand);
        animatedClocks.push(mHand);
        const hHand = new THREE.Group();
        hHand.position.set(0, 34, 6.18);
        hHand.rotation.z = -0.9;
        const hBar = makeMesh(new THREE.BoxGeometry(0.28, 1.9, 0.1), { color: 0x11131a });
        hBar.position.y = 0.8;
        hHand.add(hBar);
        dialHolder.add(hHand);
        tower.add(dialHolder);
      });
      const spire = makeMesh(new THREE.ConeGeometry(5.0, 14, 8), { color: 0x2b6e63, outline: true });
      spire.position.y = 49;
      tower.add(spire);
      addTrackItem(tower, 300, 22, 0, true);

      // Bara Imambara Domes & Minarets (Left side scenic vista)
      const imam = new THREE.Group();
      const hall = makeMesh(new THREE.BoxGeometry(20, 16, 74), { map: sandstoneMaps.map, bumpMap: sandstoneMaps.bumpMap, outline: true, castShadow: true });
      hall.position.y = 8;
      imam.add(hall);
      [-24, 0, 24].forEach((dz, i) => {
        const d = makeMesh(new THREE.SphereGeometry(i === 1 ? 9.2 : 6.0, 14, 10), { color: 0xfff0cc, outline: true });
        d.position.set(0, 18.5 + (i === 1 ? 2 : 0), dz);
        imam.add(d);
      });
      [-35, 35].forEach((dz) => {
        const min = makeMesh(new THREE.CylinderGeometry(1.4, 2.0, 34, 10), { map: sandstoneMaps.map, outline: true });
        min.position.set(9.5, 17, dz);
        imam.add(min);
      });
      addTrackItem(imam, 360, -26, 0, true);
    }

    // ZONE 2 (CHOWK) & ZONE 3 (HAZRATGANJ): Colonial Arches, Shop Signs, Marigold Torans, Chai & Chaat Carts
    for (let zIdx = 1; zIdx <= 2; zIdx++) {
      const baseS = zIdx * ZONE_LEN;
      const facade = zIdx === 1 ? chowkTex : hazratTex;
      let sCounter = zIdx * 2;
      for (let off = 85; off <= 515; off += 95) {
        const bGroup = new THREE.Group();
        [-1, 1].forEach((side) => {
          const b = makeMesh(new THREE.BoxGeometry(12.5, 15.5, 62), { map: facade, emissive: 0x3b1d14, emissiveIntensity: 0.05, nightEmissive: 0.45, outline: true, castShadow: true });
          b.position.set(side * 20.5, 7.75, 0);
          bGroup.add(b);
          if (zIdx === 2) {
            // Hazratganj Pink-and-Cream Colonial Colonnade Pillars
            for (let pz = -24; pz <= 24; pz += 12) {
              const col = makeMesh(new THREE.CylinderGeometry(0.45, 0.55, 7.6, 8), { color: 0xfff5e4, outline: true });
              col.position.set(side * 13.4, 3.8, pz);
              bGroup.add(col);
            }
          }
          const sign = makeMesh(new THREE.BoxGeometry(0.45, 3.4, 17), { map: shopSigns[sCounter % shopSigns.length], emissive: 0xffffff, emissiveIntensity: 0.28, nightEmissive: 1.25, outline: true });
          sign.position.set(side * 13.8, 8.6, 0);
          bGroup.add(sign);
          sCounter++;
        });
        const garland = new THREE.Group();
        garland.position.set(0, 11.2, 0);
        for (let m = 0; m <= 12; m++) {
          const t = m / 12;
          const fl = makeMesh(new THREE.SphereGeometry(0.4, 6, 6), { color: m % 2 === 0 ? 0xff7b00 : 0xffd000, emissive: 0xff6600, emissiveIntensity: 0.25, nightEmissive: 0.95 });
          fl.position.set(THREE.MathUtils.lerp(-11.2, 11.2, t), -Math.sin(t * Math.PI) * 2.0, 0);
          garland.add(fl);
        }
        bGroup.add(garland);
        swayingGarlands.push({ group: garland, phase: off * 0.05 });
        addTrackItem(bGroup, baseS + off, 0, 0, true);
      }

      // Steaming Chai & Chaat Vendor Carts
      [
        { off: 195, lat: -12.6, bodyCol: 0x1e88e5, roofCol: 0xe63946 },
        { off: 410, lat: 12.6, bodyCol: 0xd97706, roofCol: 0x10b981 }
      ].forEach((cartCfg, ci) => {
        const thela = new THREE.Group();
        const tb = makeMesh(new THREE.BoxGeometry(2.8, 1.35, 1.6), { color: cartCfg.bodyCol, outline: true, castShadow: true });
        tb.position.y = 1.35;
        thela.add(tb);
        const tr = makeMesh(new THREE.BoxGeometry(3.2, 0.22, 2.0), { color: cartCfg.roofCol, outline: true });
        tr.position.y = 3.8;
        thela.add(tr);
        for (let i = 0; i < 3; i++) {
          const sp = makeMesh(new THREE.SphereGeometry(0.24, 6, 6), { color: 0xffffff, transparent: true, opacity: 0.72 });
          sp.position.set(0.3, 2.5 + i * 0.6, 0);
          thela.add(sp);
          steamPuffs.push({ mesh: sp, baseY: 2.5, phase: i * 0.33 + ci * 0.4 });
        }
        thela.rotation.y = cartCfg.lat < 0 ? Math.PI / 2 : -Math.PI / 2;
        addTrackItem(thela, baseS + cartCfg.off, cartCfg.lat, 0, true);
      });
    }

    // ZONE 4: INDIRA NAGAR (Elevated Lucknow Metro Viaduct + Gliding Silver-Red Metro Train + Blocks)
    {
      const baseS = 3 * ZONE_LEN;
      for (let off = 80; off <= 520; off += 85) {
        const pil = makeMesh(new THREE.CylinderGeometry(1.4, 1.6, 13.5, 8), { color: 0x94a3b8, outline: true, castShadow: true });
        pil.position.y = 6.75;
        const deck = makeMesh(new THREE.BoxGeometry(8.8, 1.8, 90), { color: 0x64748b, outline: true });
        deck.position.y = 13.8;
        const vg = new THREE.Group();
        vg.add(pil, deck);
        addTrackItem(vg, baseS + off, -15.8, 0, true);

        const block = makeMesh(new THREE.BoxGeometry(14, 16 + (off % 3) * 5, 28), {
          color: off % 2 === 0 ? 0xf1e6d2 : 0xdbeafe,
          emissive: 0x1e293b,
          emissiveIntensity: 0.08,
          nightEmissive: 0.55,
          outline: true,
          castShadow: true
        });
        block.position.y = (16 + (off % 3) * 5) * 0.5;
        addTrackItem(block, baseS + off, 24, 0, true);
      }
      const metroStationSign = makeMesh(new THREE.BoxGeometry(10.5, 3.2, 0.4), {
        map: TextureFactory.createSignBoard('LUCKNOW METRO', '★ INDIRA NAGAR • MUNSHI PULIA ★', '#991b1b', '#dc2626', aniso),
        emissive: 0xffffff,
        emissiveIntensity: 0.25,
        nightEmissive: 1.1,
        outline: true
      });
      metroStationSign.position.set(0, 15.6, 0);
      addTrackItem(metroStationSign, baseS + 300, -15.8, 0, true);

      metroTrainGroup = new THREE.Group();
      const trainBody = makeMesh(new THREE.BoxGeometry(4.4, 3.8, 56), { color: 0xe2e8f0, metalness: 0.75, roughness: 0.2, outline: true });
      trainBody.position.y = 16.8;
      metroTrainGroup.add(trainBody);
      const redStripe = makeMesh(new THREE.BoxGeometry(4.52, 0.7, 56.2), { color: 0xdc2626, emissive: 0xdc2626, emissiveIntensity: 0.35 });
      redStripe.position.y = 16.0;
      metroTrainGroup.add(redStripe);
      const winGlow = makeMesh(new THREE.BoxGeometry(4.54, 1.1, 48), { color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.85, nightEmissive: 1.8 });
      winGlow.position.y = 17.5;
      metroTrainGroup.add(winGlow);
      addTrackItem(metroTrainGroup, baseS + 300, -15.8, 0, true);
    }

    // ZONE 5: GOMTI NAGAR & RIVERFRONT (GLSL Shimmering Gomti River + Promenade Wall + Sailboats + Ambedkar Elephants)
    {
      const baseS = 4 * ZONE_LEN;
      const river = new THREE.Mesh(new THREE.PlaneGeometry(210, ZONE_LEN + 40), gomtiWaterMat);
      river.rotation.x = -Math.PI / 2;
      addTrackItem(river, baseS + 300, -118, -1.6, true);

      for (let off = 60; off <= 540; off += 80) {
        const wall = makeMesh(new THREE.BoxGeometry(1.1, 1.3, 82), { map: pinkSandMaps.map, outline: true });
        wall.position.y = 0.65;
        addTrackItem(wall, baseS + off, -13.2, 0, true);
      }

      // Scenic Gomti Sailboats
      for (let off = 140; off <= 460; off += 160) {
        const boat = new THREE.Group();
        const hull = makeMesh(new THREE.BoxGeometry(2.6, 1.0, 7.5), { color: 0xfff8e7, outline: true });
        hull.position.y = 0.4;
        boat.add(hull);
        const sail = makeMesh(new THREE.ConeGeometry(2.4, 6.2, 4), { color: 0xff7b00, outline: true });
        sail.position.y = 3.8;
        boat.add(sail);
        addTrackItem(boat, baseS + off, -32, -1.2, true);
      }

      for (let off = 90; off <= 510; off += 70) {
        const ele = new THREE.Group();
        const ped = makeMesh(new THREE.BoxGeometry(5.2, 2.2, 6.6), { map: pinkSandMaps.map, bumpMap: pinkSandMaps.bumpMap, outline: true });
        ped.position.y = 1.1;
        ele.add(ped);
        const body = makeMesh(new THREE.BoxGeometry(3.2, 3.0, 4.6), { map: pinkSandMaps.map, outline: true, castShadow: true });
        body.position.y = 4.6;
        ele.add(body);
        const head = makeMesh(new THREE.BoxGeometry(2.5, 2.3, 2.2), { color: 0xe9ae95, outline: true });
        head.position.set(0, 5.4, 2.6);
        ele.add(head);
        ele.rotation.y = -Math.PI / 2;
        addTrackItem(ele, baseS + off, 18.8, 0, true);
      }
      const stupa = makeMesh(new THREE.SphereGeometry(17, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), { color: 0xf4c4af, outline: true, castShadow: true });
      stupa.position.y = 8.5;
      addTrackItem(stupa, baseS + 300, 42, 0, false);
    }

    // ZONE 6: ALAMBAGH & CHARBAGH RAILWAY STATION (Indo-Saracenic Portico + Domes + Transit Signs)
    {
      const baseS = 5 * ZONE_LEN;
      const station = new THREE.Group();
      const sMain = makeMesh(new THREE.BoxGeometry(24, 18, 120), { map: redBrickMaps.map, bumpMap: redBrickMaps.bumpMap, outline: true, castShadow: true });
      sMain.position.y = 9;
      station.add(sMain);
      const portico = makeMesh(new THREE.BoxGeometry(8, 12, 34), { map: sandstoneMaps.map, outline: true });
      portico.position.set(-14, 6, 0);
      station.add(portico);
      const charbaghSign = makeMesh(new THREE.BoxGeometry(0.5, 3.6, 22), {
        map: TextureFactory.createSignBoard('CHARBAGH JUNCTION', '★ LUCKNOW HERITAGE TERMINUS ★', '#7f1d1d', '#991b1b', aniso),
        emissive: 0xffffff,
        emissiveIntensity: 0.3,
        nightEmissive: 1.25,
        outline: true
      });
      charbaghSign.position.set(-18.3, 10.5, 0);
      station.add(charbaghSign);
      [-40, 0, 40].forEach((dz, i) => {
        const dome = makeMesh(new THREE.SphereGeometry(i === 1 ? 9.5 : 6.0, 14, 10), { color: 0xffffff, outline: true });
        dome.position.set(0, 20.5, dz);
        station.add(dome);
      });
      addTrackItem(station, baseS + 300, 32, 0, true);
    }

    // 10. SHOWROOM-GRADE SCULPTED 3D AUTO-RICKSHAW + 4 ARTICULATED DRIVERS
    const autoRoot = new THREE.Group();
    scene.add(autoRoot);

    const vehicleChassisGroup = new THREE.Group();
    autoRoot.add(vehicleChassisGroup);

    const autoHeadLight = new THREE.PointLight(0xffe9a3, 2.5, 34, 1.5);
    autoHeadLight.position.set(0, 1.8, -5.2);
    autoRoot.add(autoHeadLight);

    let autoTiltGroup: THREE.Group | null = null;
    let frontWheelPivot: THREE.Group | null = null;
    let wiperPivot: THREE.Group | null = null;
    let nimbuGroup: THREE.Group | null = null;
    let headlightCones: THREE.Group | null = null;
    let nitroFlameL: THREE.Mesh | null = null;
    let nitroFlameR: THREE.Mesh | null = null;
    let driverRoot: THREE.Group | null = null;
    let driverLeftArm: THREE.Group | null = null;
    let driverRightArm: THREE.Group | null = null;
    let driverRightLeg: THREE.Group | null = null;
    let attackSwoop: THREE.Mesh | null = null;
    const autoWheels: THREE.Group[] = [];

    function disposeGroupResources(group: THREE.Object3D) {
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
          disposedGeos.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        const bundles = mesh.userData?.styleBundle;
        const mats: THREE.Material[] = [];
        if (Array.isArray(mesh.material)) mats.push(...mesh.material);
        else if (mesh.material) mats.push(mesh.material);
        if (bundles) {
          [bundles.comicMat, bundles.pbrMat, bundles.cyberMat].forEach((bm) => {
            if (bm) mats.push(bm);
          });
        }
        mats.forEach((m) => {
          if (m && m !== inkMat && !disposedMats.has(m)) {
            disposedMats.add(m);
            const stdMat = m as THREE.MeshStandardMaterial;
            if (stdMat.map && stdMat.map.image instanceof HTMLCanvasElement) {
              stdMat.map.dispose();
            }
            m.dispose();
          }
        });
      });
    }

    function rebuildPlayerAuto(aId: string, dId: string, sloganText: string) {
      disposeGroupResources(vehicleChassisGroup);
      while (vehicleChassisGroup.children.length > 0) vehicleChassisGroup.remove(vehicleChassisGroup.children[0]);
      autoWheels.length = 0;

      const autoCfg = GAME_DATA.AUTO_CATALOG.find((a) => a.id === aId) || GAME_DATA.AUTO_CATALOG[0];
      const drvCfg = GAME_DATA.DRIVER_CATALOG.find((d) => d.id === dId) || GAME_DATA.DRIVER_CATALOG[0];

      autoTiltGroup = new THREE.Group();
      vehicleChassisGroup.add(autoTiltGroup);

      const paintOpts = (color: number, extra: Record<string, any> = {}) => ({
        color,
        clearcoat: 1.0,
        roughness: 0.24,
        metalness: 0.22,
        outline: true,
        outlineScale: 1.036,
        castShadow: true,
        receiveShadow: true,
        dynamic: true,
        ...extra
      });

      const lower = makeMesh(new THREE.BoxGeometry(2.18, 0.9, 3.68), paintOpts(autoCfg.lower));
      lower.position.set(0, 0.96, 0.1);
      autoTiltGroup.add(lower);

      const nose = makeMesh(new THREE.CylinderGeometry(1.0, 1.1, 1.4, 16, 1, false, -Math.PI / 2, Math.PI), paintOpts(autoCfg.lower));
      nose.position.set(0, 1.22, -1.68);
      nose.rotation.y = Math.PI;
      autoTiltGroup.add(nose);

      const band = makeMesh(new THREE.BoxGeometry(2.22, 0.42, 3.54), paintOpts(autoCfg.upper));
      band.position.set(0, 1.58, 0.15);
      autoTiltGroup.add(band);

      const rearBack = makeMesh(new THREE.BoxGeometry(2.12, 1.25, 0.56), paintOpts(autoCfg.lower));
      rearBack.position.set(0, 2.0, 1.66);
      autoTiltGroup.add(rearBack);

      // Rear Engine Louvers (Ventilation Slats)
      for (let lv = 0; lv < 4; lv++) {
        const louver = makeMesh(new THREE.BoxGeometry(1.48, 0.055, 0.08), {
          color: 0x161922,
          metalness: 0.65,
          roughness: 0.35,
          dynamic: true
        });
        louver.position.set(0, 1.52 + lv * 0.11, 1.95);
        louver.rotation.x = 0.25;
        autoTiltGroup.add(louver);
      }

      const spareTire = makeMesh(new THREE.CylinderGeometry(0.4, 0.4, 0.22, 14), paintOpts(0x1b1d24, { clearcoat: 0 }));
      spareTire.rotation.x = Math.PI / 2;
      spareTire.position.set(0, 2.04, 2.04);
      autoTiltGroup.add(spareTire);

      const bullbar = makeMesh(new THREE.TorusGeometry(0.98, autoCfg.acc.heavyBar ? 0.12 : 0.075, 8, 18, Math.PI), paintOpts(0xf1f5f9, { metalness: 0.95, roughness: 0.12 }));
      bullbar.rotation.x = Math.PI / 2;
      bullbar.rotation.z = Math.PI;
      bullbar.position.set(0, 0.68, -1.82);
      autoTiltGroup.add(bullbar);

      const windFrame = makeMesh(new THREE.BoxGeometry(1.86, 1.08, 0.16), paintOpts(autoCfg.upper));
      windFrame.position.set(0, 2.28, -1.62);
      windFrame.rotation.x = 0.2;
      autoTiltGroup.add(windFrame);

      const windGlass = makeMesh(new THREE.BoxGeometry(1.58, 0.84, 0.2), { color: 0x8be9fd, transparent: true, opacity: 0.48, clearcoat: 1.0, roughness: 0.08, dynamic: true });
      windGlass.position.set(0, 2.28, -1.62);
      windGlass.rotation.x = 0.2;
      autoTiltGroup.add(windGlass);

      // Left & Right Side Mirrors
      [-1, 1].forEach((side) => {
        const stalk = makeMesh(new THREE.BoxGeometry(0.28, 0.05, 0.05), { color: 0x1e293b, metalness: 0.8, dynamic: true });
        stalk.position.set(side * 1.06, 2.18, -1.56);
        autoTiltGroup.add(stalk);
        const mirrorPod = makeMesh(new THREE.BoxGeometry(0.24, 0.18, 0.1), paintOpts(autoCfg.trim, { metalness: 0.85 }));
        mirrorPod.position.set(side * 1.22, 2.22, -1.55);
        mirrorPod.rotation.y = side * -0.25;
        autoTiltGroup.add(mirrorPod);
      });

      // Glowing Dashboard Console & Handlebar
      const dashConsole = makeMesh(new THREE.BoxGeometry(1.36, 0.24, 0.34), { color: 0x111827, roughness: 0.6, dynamic: true });
      dashConsole.position.set(0, 1.66, -1.36);
      autoTiltGroup.add(dashConsole);
      const speedoGlow = makeMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), {
        color: 0x00f5d4,
        emissive: 0x00f5d4,
        emissiveIntensity: 1.35,
        dynamic: true
      });
      speedoGlow.rotation.x = Math.PI / 2 - 0.3;
      speedoGlow.position.set(0, 1.81, -1.28);
      autoTiltGroup.add(speedoGlow);
      const handleBar = makeMesh(new THREE.BoxGeometry(0.92, 0.07, 0.07), { color: 0xe2e8f0, metalness: 0.9, dynamic: true });
      handleBar.position.set(0, 1.86, -1.16);
      autoTiltGroup.add(handleBar);

      wiperPivot = new THREE.Group();
      wiperPivot.position.set(0, 1.88, -1.72);
      const blade = makeMesh(new THREE.BoxGeometry(0.05, 0.66, 0.05), { color: 0x11131a, dynamic: true });
      blade.position.y = 0.33;
      wiperPivot.add(blade);
      autoTiltGroup.add(wiperPivot);

      const meter = makeMesh(new THREE.BoxGeometry(0.32, 0.22, 0.18), { color: 0x11131a, emissive: 0x22c55e, emissiveIntensity: 1.1, dynamic: true });
      meter.position.set(0.55, 1.82, -1.32);
      autoTiltGroup.add(meter);

      const seat = makeMesh(new THREE.BoxGeometry(1.75, 0.26, 0.9), paintOpts(0x5c2018, { clearcoat: 0 }));
      seat.position.set(0, 1.48, 0.95);
      autoTiltGroup.add(seat);

      headlightCones = new THREE.Group();
      [-0.52, 0.52].forEach((hx) => {
        const lamp = makeMesh(new THREE.SphereGeometry(0.18, 10, 8), { color: 0xffffff, emissive: 0xfff3b0, emissiveIntensity: 1.4, nightEmissive: 2.6, dynamic: true });
        lamp.position.set(hx, 1.24, -2.55);
        autoTiltGroup.add(lamp);

        const coneGeo = new THREE.ConeGeometry(2.6, 18, 14, 1, true);
        coneGeo.translate(0, -9, 0);
        coneGeo.rotateX(Math.PI / 2 - 0.08);
        const cone = new THREE.Mesh(
          coneGeo,
          new THREE.MeshBasicMaterial({ color: 0xfff2b2, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        cone.position.set(hx, 1.2, -2.6);
        headlightCones.add(cone);
      });
      headlightCones.visible = propsRef.current.timeOfDay === 'night' || propsRef.current.renderStyle === 'cyber';
      autoTiltGroup.add(headlightCones);

      const canopy = makeMesh(new THREE.CylinderGeometry(1.12, 1.18, 3.45, 14, 1, false, 0, Math.PI), paintOpts(autoCfg.canopy, { clearcoat: 0.1, roughness: 0.8 }));
      canopy.rotation.z = Math.PI / 2;
      canopy.rotation.y = Math.PI / 2;
      canopy.position.set(0, 2.68, 0.12);
      canopy.scale.set(1, 0.58, 1);
      autoTiltGroup.add(canopy);

      [[-0.96, -1.35], [0.96, -1.35], [-0.96, 1.5], [0.96, 1.5]].forEach(([px, pz]) => {
        const p = makeMesh(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 6), { color: 0x22252e, dynamic: true });
        p.position.set(px, 2.2, pz);
        autoTiltGroup.add(p);
      });

      for (let m = -3; m <= 3; m++) {
        const fl = makeMesh(new THREE.SphereGeometry(0.085, 6, 6), { color: m % 2 === 0 ? 0xff7b00 : 0xffd000, dynamic: true });
        fl.position.set(m * 0.2, 2.62 - Math.cos(m * 0.4) * 0.12, -1.48);
        autoTiltGroup.add(fl);
      }

      nimbuGroup = new THREE.Group();
      nimbuGroup.position.set(0.7, 1.72, -1.85);
      const nimbu = makeMesh(new THREE.SphereGeometry(0.11, 6, 6), paintOpts(0xffe600, { clearcoat: 0 }));
      nimbu.position.y = -0.18;
      nimbuGroup.add(nimbu);
      [0, 1].forEach((ci) => {
        const mirchi = makeMesh(new THREE.ConeGeometry(0.045, 0.16, 6), paintOpts(0x16a34a, { clearcoat: 0 }));
        mirchi.position.set((ci === 0 ? -0.04 : 0.04), -0.34 - ci * 0.08, 0);
        mirchi.rotation.x = Math.PI;
        nimbuGroup.add(mirchi);
      });
      autoTiltGroup.add(nimbuGroup);

      if (autoCfg.acc.rack) {
        const rack = makeMesh(new THREE.BoxGeometry(1.6, 0.14, 1.7), paintOpts(autoCfg.trim, { metalness: 0.9, roughness: 0.15 }));
        rack.position.set(0, 3.34, 0.55);
        autoTiltGroup.add(rack);
      }
      if (autoCfg.acc.spoiler) {
        const wing = makeMesh(new THREE.BoxGeometry(2.4, 0.14, 0.52), paintOpts(0xff2e7e, { emissive: 0xff2e7e, emissiveIntensity: 0.45 }));
        wing.position.set(0, 3.4, 1.68);
        autoTiltGroup.add(wing);
      }
      if (autoCfg.acc.dome) {
        const dome = makeMesh(new THREE.SphereGeometry(0.55, 12, 10), paintOpts(0xffd43b, { metalness: 0.9, roughness: 0.12 }));
        dome.position.set(0, 3.45, 0.2);
        autoTiltGroup.add(dome);
      }
      if (autoCfg.acc.underglow || propsRef.current.renderStyle === 'cyber') {
        const ug = new THREE.Mesh(
          new THREE.PlaneGeometry(2.8, 4.4),
          new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        ug.rotation.x = -Math.PI / 2;
        ug.position.set(0, 0.12, 0.1);
        autoTiltGroup.add(ug);
      }

      const plate = makeMesh(new THREE.BoxGeometry(1.86, 0.45, 0.08), {
        map: TextureFactory.createBumperPlaque(sloganText, autoCfg.plate, aniso),
        emissive: 0xffe066,
        emissiveIntensity: 0.16,
        nightEmissive: 0.7,
        outline: true,
        dynamic: true
      });
      plate.position.set(0, 1.15, 1.98);
      autoTiltGroup.add(plate);

      [-0.56, 0.56].forEach((ex) => {
        const pipe = makeMesh(new THREE.CylinderGeometry(0.09, 0.11, autoCfg.acc.heavyBar ? 2.4 : 0.72, 8), paintOpts(0x94a3b8, { metalness: 0.9, roughness: 0.15 }));
        if (autoCfg.acc.heavyBar) {
          pipe.position.set(ex * 1.9, 1.65, 1.75);
        } else {
          pipe.rotation.x = Math.PI / 2;
          pipe.position.set(ex, 0.56, 2.08);
        }
        autoTiltGroup.add(pipe);
      });

      const flameGeo = new THREE.ConeGeometry(0.26, 1.75, 8);
      flameGeo.rotateX(Math.PI / 2);
      nitroFlameL = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending }));
      nitroFlameL.position.set(-0.56, 0.56, 2.75);
      nitroFlameL.visible = false;
      autoTiltGroup.add(nitroFlameL);

      nitroFlameR = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: 0xff7b00, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending }));
      nitroFlameR.position.set(0.56, 0.56, 2.75);
      nitroFlameR.visible = false;
      autoTiltGroup.add(nitroFlameR);

      // Articulated Visible 3D Driver
      driverRoot = new THREE.Group();
      driverRoot.position.set(0, 1.55, -0.58);

      const torso = makeMesh(new THREE.CylinderGeometry(0.29, 0.35, 0.76, 8), paintOpts(drvCfg.shirt, { clearcoat: 0 }));
      torso.position.y = 0.34;
      driverRoot.add(torso);

      const scarf = makeMesh(new THREE.TorusGeometry(0.28, 0.08, 6, 12), { color: drvCfg.accent, dynamic: true });
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 0.68;
      driverRoot.add(scarf);

      const head = makeMesh(new THREE.SphereGeometry(0.27, 10, 10), paintOpts(drvCfg.skin, { clearcoat: 0 }));
      head.position.y = 0.92;
      driverRoot.add(head);

      if (drvCfg.style === 'helmet') {
        const helm = makeMesh(new THREE.SphereGeometry(0.32, 10, 8), paintOpts(drvCfg.shirt));
        helm.position.y = 0.96;
        driverRoot.add(helm);
      } else if (drvCfg.style === 'topi') {
        const topi = makeMesh(new THREE.CylinderGeometry(0.25, 0.27, 0.22, 10), paintOpts(0xf8fafc, { clearcoat: 0 }));
        topi.position.y = 1.12;
        driverRoot.add(topi);
      } else if (drvCfg.style === 'headphones') {
        const bandH = makeMesh(new THREE.TorusGeometry(0.28, 0.05, 6, 12, Math.PI), paintOpts(drvCfg.accent));
        bandH.position.y = 0.96;
        driverRoot.add(bandH);
      } else {
        const shades = makeMesh(new THREE.BoxGeometry(0.38, 0.1, 0.14), { color: 0x0f172a, dynamic: true });
        shades.position.set(0, 0.94, -0.22);
        driverRoot.add(shades);
      }

      if (drvCfg.mustache) {
        const stache = makeMesh(new THREE.BoxGeometry(0.28, 0.06, 0.08), { color: drvCfg.hair, dynamic: true });
        stache.position.set(0, 0.83, -0.25);
        driverRoot.add(stache);
      }

      driverLeftArm = new THREE.Group();
      driverLeftArm.position.set(-0.34, 0.58, -0.05);
      const armM = makeMesh(new THREE.BoxGeometry(0.18, 0.58, 0.18), paintOpts(drvCfg.shirt, { clearcoat: 0 }));
      armM.position.y = -0.24;
      driverLeftArm.add(armM);
      const gloveL = makeMesh(new THREE.SphereGeometry(0.16, 8, 8), paintOpts(0xff2e7e));
      gloveL.position.y = -0.56;
      driverLeftArm.add(gloveL);
      driverLeftArm.rotation.x = -0.55;
      driverRoot.add(driverLeftArm);

      driverRightArm = new THREE.Group();
      driverRightArm.position.set(0.34, 0.58, -0.05);
      const armR = makeMesh(new THREE.BoxGeometry(0.18, 0.58, 0.18), paintOpts(drvCfg.shirt, { clearcoat: 0 }));
      armR.position.y = -0.24;
      driverRightArm.add(armR);
      const gloveR = makeMesh(new THREE.SphereGeometry(0.16, 8, 8), paintOpts(0xff2e7e));
      gloveR.position.y = -0.56;
      driverRightArm.add(gloveR);
      driverRightArm.rotation.x = -0.55;
      driverRoot.add(driverRightArm);

      driverRightLeg = new THREE.Group();
      driverRightLeg.position.set(0.32, 0.16, 0.05);
      const legM = makeMesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), paintOpts(0x1e293b, { clearcoat: 0 }));
      legM.position.y = -0.26;
      driverRightLeg.add(legM);
      const boot = makeMesh(new THREE.BoxGeometry(0.24, 0.18, 0.34), paintOpts(0xff9900));
      boot.position.set(0, -0.58, -0.06);
      driverRightLeg.add(boot);
      driverRoot.add(driverRightLeg);

      attackSwoop = new THREE.Mesh(
        new THREE.TorusGeometry(1.38, 0.15, 6, 16, Math.PI * 0.85),
        new THREE.MeshBasicMaterial({ color: 0xffe03b, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
      );
      attackSwoop.visible = false;
      driverRoot.add(attackSwoop);
      autoTiltGroup.add(driverRoot);

      const buildWheel = () => {
        const wg = new THREE.Group();
        const tire = makeMesh(new THREE.CylinderGeometry(0.43, 0.43, 0.28, 14), paintOpts(0x1b1d24, { clearcoat: 0 }));
        tire.rotation.z = Math.PI / 2;
        wg.add(tire);
        const spoke = makeMesh(new THREE.BoxGeometry(0.32, 0.38, 0.08), { color: 0xffd43b, dynamic: true });
        wg.add(spoke);
        autoWheels.push(wg);
        return wg;
      };
      frontWheelPivot = new THREE.Group();
      frontWheelPivot.position.set(0, 0.43, -2.04);
      frontWheelPivot.add(buildWheel());
      vehicleChassisGroup.add(frontWheelPivot);
      const rL = buildWheel();
      rL.position.set(-1.06, 0.43, 1.25);
      vehicleChassisGroup.add(rL);
      const rR = buildWheel();
      rR.position.set(1.06, 0.43, 1.25);
      vehicleChassisGroup.add(rR);
    }

    rebuildPlayerAuto(propsRef.current.autoId, propsRef.current.driverId, propsRef.current.slogan);

    // 11. SCULPTED NAMED AI RIVAL AUTOS, LUCKNOW LOCAL TRAFFIC & OBSTACLES
    const rivals = [
      { name: 'Bunty Fast', color: 0x0096c7 },
      { name: 'Guddu Drift', color: 0xe63946 },
      { name: 'Pappu Express', color: 0x2a9d8f },
      { name: 'Chintu Bullet', color: 0xff2e7e },
      { name: 'Bablu Rocket', color: 0xf59e0b }
    ].map((def, i) => {
      const g = new THREE.Group();
      const body = makeMesh(new THREE.BoxGeometry(1.96, 0.88, 3.3), { color: def.color, clearcoat: 0.9, outline: true, castShadow: true });
      body.position.set(0, 0.92, 0.1);
      g.add(body);
      const nose = makeMesh(new THREE.CylinderGeometry(0.9, 0.98, 1.2, 12, 1, false, -Math.PI / 2, Math.PI), { color: def.color, clearcoat: 0.9, outline: true });
      nose.position.set(0, 1.12, -1.52);
      nose.rotation.y = Math.PI;
      g.add(nose);
      const roof = makeMesh(new THREE.BoxGeometry(2.0, 0.24, 3.0), { color: 0x1e2028, outline: true });
      roof.position.y = 2.62;
      g.add(roof);
      const wind = makeMesh(new THREE.BoxGeometry(1.62, 0.85, 0.14), { color: 0x8be9fd, transparent: true, opacity: 0.5 });
      wind.position.set(0, 2.08, -1.42);
      wind.rotation.x = 0.18;
      g.add(wind);
      const drvHead = makeMesh(new THREE.SphereGeometry(0.24, 8, 8), { color: 0xc68642, outline: true });
      drvHead.position.set(0, 2.15, -0.5);
      g.add(drvHead);
      [
        [0, 0.4, -1.8],
        [-0.96, 0.4, 1.15],
        [0.96, 0.4, 1.15]
      ].forEach(([wx, wy, wz]) => {
        const w = makeMesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 10), { color: 0x18181b });
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, wy, wz);
        g.add(w);
      });
      const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: TextureFactory.createRivalBadge(def.name), transparent: true }));
      badge.position.set(0, 3.75, 0);
      badge.scale.set(3.2, 0.8, 1);
      g.add(badge);
      scene.add(g);
      return {
        name: def.name,
        mesh: g,
        s: 80 + i * 110,
        lat: LANE_X[i % 3],
        targetLat: LANE_X[i % 3],
        speed: 22 + (i % 3) * 5,
        weaveTimer: 2 + i,
        spinTimer: 0,
        spinVX: 0,
        nearMissed: false,
        overtaken: false
      };
    });

    // Classic Lucknow Street Traffic: E-Rickshaws, Cycle-Rickshaws & Scooters
    const localTraffic = [
      { kind: 'erick', color: 0x10b981 },
      { kind: 'scooter', color: 0x3b82f6 },
      { kind: 'cycle', color: 0xef4444 },
      { kind: 'erick', color: 0x06b6d4 },
      { kind: 'scooter', color: 0xf59e0b },
      { kind: 'cycle', color: 0x8b5cf6 }
    ].map((def, i) => {
      const g = new THREE.Group();
      if (def.kind === 'erick') {
        const base = makeMesh(new THREE.BoxGeometry(1.75, 0.72, 2.8), { color: def.color, outline: true, castShadow: true });
        base.position.y = 0.76;
        g.add(base);
        const top = makeMesh(new THREE.BoxGeometry(1.8, 0.18, 2.6), { color: 0xf8fafc, outline: true });
        top.position.y = 2.38;
        g.add(top);
        [[-0.8, -1.0], [0.8, -1.0], [-0.8, 1.0], [0.8, 1.0]].forEach(([px, pz]) => {
          const p = makeMesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), { color: 0x1e293b });
          p.position.set(px, 1.7, pz);
          g.add(p);
        });
      } else if (def.kind === 'cycle') {
        const seat = makeMesh(new THREE.BoxGeometry(1.45, 0.65, 1.4), { color: def.color, outline: true, castShadow: true });
        seat.position.set(0, 0.85, 0.45);
        g.add(seat);
        const hood = makeMesh(new THREE.CylinderGeometry(0.75, 0.75, 1.45, 10, 1, false, 0, Math.PI), { color: 0x1e293b, outline: true });
        hood.rotation.z = Math.PI / 2;
        hood.position.set(0, 1.75, 0.5);
        g.add(hood);
        const rider = makeMesh(new THREE.CylinderGeometry(0.22, 0.25, 0.9, 6), { color: 0xfde68a, outline: true });
        rider.position.set(0, 1.35, -0.7);
        g.add(rider);
      } else {
        const scoot = makeMesh(new THREE.BoxGeometry(0.65, 0.75, 1.9), { color: def.color, outline: true, castShadow: true });
        scoot.position.y = 0.65;
        g.add(scoot);
        const rider = makeMesh(new THREE.CylinderGeometry(0.22, 0.25, 0.95, 6), { color: 0x1e293b, outline: true });
        rider.position.set(0, 1.45, 0.1);
        g.add(rider);
        const helm = makeMesh(new THREE.SphereGeometry(0.24, 8, 8), { color: 0xffd43b, outline: true });
        helm.position.set(0, 2.05, 0.05);
        g.add(helm);
      }
      scene.add(g);
      return {
        kind: def.kind,
        mesh: g,
        s: 150 + i * 240,
        lat: LANE_X[(i + 1) % 3],
        targetLat: LANE_X[(i + 1) % 3],
        speed: def.kind === 'cycle' ? 14 : def.kind === 'erick' ? 19 : 25,
        weaveTimer: 3 + i,
        nearMissed: false
      };
    });

    const obstacles = ['ramp', 'barricade', 'puddle', 'ramp', 'barricade', 'puddle'].map((type, i) => {
      const g = new THREE.Group();
      if (type === 'ramp') {
        const m = makeMesh(new THREE.BoxGeometry(3.8, 0.35, 5.4), { color: 0xff7b00, emissive: 0xff5500, emissiveIntensity: 0.35, outline: true });
        m.rotation.x = 0.24;
        m.position.y = 0.65;
        g.add(m);
      } else if (type === 'barricade') {
        const m = makeMesh(new THREE.BoxGeometry(3.8, 1.25, 0.55), { color: 0xffbe0b, outline: true });
        m.position.y = 0.82;
        g.add(m);
      } else {
        const m = makeMesh(new THREE.CylinderGeometry(2.2, 2.2, 0.06, 14), { color: 0x38bdf8, transparent: true, opacity: 0.72, roughness: 0.05, metalness: 0.6 });
        m.position.y = 0.06;
        g.add(m);
      }
      scene.add(g);
      return { mesh: g, type, s: 120 + i * 140, lat: LANE_X[(i + 1) % 3], triggered: false };
    });

    const particles: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number; maxLife: number; isSpark: boolean }> = [];
    const sphereGeo = new THREE.SphereGeometry(0.28, 6, 6);
    const sparkGeo = new THREE.OctahedronGeometry(0.22, 0);

    function spawnParticle(x: number, y: number, z: number, vx: number, vy: number, vz: number, colorHex: number, life: number, isSpark = false) {
      if (particles.length > 70) return;
      const m = new THREE.Mesh(
        isSpark ? sparkGeo : sphereGeo,
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
      );
      m.position.set(x, y, z);
      scene.add(m);
      particles.push({ mesh: m, vx, vy, vz, life, maxLife: life, isSpark });
    }

    const shockRings: Array<{ mesh: THREE.Mesh; life: number; maxLife: number; maxScale: number }> = [];
    const ringGeo = new THREE.TorusGeometry(0.9, 0.1, 6, 20);
    function spawnShockRing(x: number, y: number, z: number, colorHex = 0xffea00, maxScale = 6.5) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 }));
      m.rotation.x = Math.PI / 2;
      m.position.set(x, y, z);
      scene.add(m);
      shockRings.push({ mesh: m, life: 0.45, maxLife: 0.45, maxScale });
    }

    const pickups = ['chai', 'star', 'chai', 'star', 'chai', 'star', 'chai', 'star'].map((type, i) => {
      const g = new THREE.Group();
      const item =
        type === 'chai'
          ? makeMesh(new THREE.CylinderGeometry(0.52, 0.34, 0.9, 10), {
              color: 0xd97706,
              emissive: 0xff9900,
              emissiveIntensity: 0.55,
              outline: true
            })
          : makeMesh(new THREE.OctahedronGeometry(0.7, 0), {
              color: 0xffea00,
              emissive: 0xffae00,
              emissiveIntensity: 0.85,
              metalness: 0.8,
              outline: true
            });
      g.add(item);
      scene.add(g);
      return { mesh: g, type, s: 95 + i * 165, lat: LANE_X[(i * 2) % 3], active: true, phase: i * 0.8 };
    });

    // Instanced Roadside Gulmohar Trees & Heritage Streetlamps
    const INST_COUNT = 36;
    const instTrunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.24, 0.4, 4.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.9 }),
      INST_COUNT
    );
    const instCanopies = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.35, 1),
      new THREE.MeshToonMaterial({ color: 0xff5a1f, gradientMap: toonGrad }),
      INST_COUNT
    );
    const instLampPoles = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.1, 0.16, 8.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x1d2028, metalness: 0.7, roughness: 0.35 }),
      INST_COUNT
    );
    const instLampGlobes = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.42, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xfff4c2, emissive: 0xffbd4a, emissiveIntensity: 0.7 }),
      INST_COUNT
    );
    instTrunks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    instCanopies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    instLampPoles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    instLampGlobes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(instTrunks, instCanopies, instLampPoles, instLampGlobes);
    const instSlots = Array.from({ length: INST_COUNT }, (_, i) => ({
      s: i * (TOTAL_LEN / INST_COUNT),
      lat: i % 2 === 0 ? -14.8 : 14.8,
      lampLat: i % 2 === 0 ? 12.2 : -12.2,
      scale: 0.85 + (i % 4) * 0.14
    }));
    const dummyObj = new THREE.Object3D();

    // Mutable 60fps Simulation State
    const sim = {
      worldDist: 0,
      speed: 44,
      autoLat: 0,
      autoVLat: 0,
      autoY: 0,
      autoVY: 0,
      airTime: 0,
      isGrounded: true,
      landingSquat: 0,
      nitro: 100,
      boosting: false,
      wasBoosting: false,
      boostSurge: 0,
      score: 0,
      combo: 1,
      comboTimer: 0,
      koCount: 0,
      overtakes: 0,
      activeZone: 0,
      lastRumiDist: -999,
      attackSide: 0,
      attackTimer: 0,
      attackCooldown: 0,
      attackHitDone: false,
      hitStopTimer: 0,
      shakeTimer: 0,
      bumpCooldown: 0,
      keys: { left: false, right: false, up: false, down: false, boost: false },
      isDragging: false,
      lastPX: 0,
      lastPY: 0,
      orbitYaw: 0.55,
      orbitPitch: 0.22,
      orbitDist: 13.5,
      lastAutoId: propsRef.current.autoId,
      lastDriverId: propsRef.current.driverId,
      lastSlogan: propsRef.current.slogan,
      lastStyle: propsRef.current.renderStyle,
      lastTime: propsRef.current.timeOfDay,
      lastDpr: propsRef.current.dprSetting
    };

    function getStats() {
      const a = (GAME_DATA.AUTO_CATALOG.find((x) => x.id === propsRef.current.autoId) || GAME_DATA.AUTO_CATALOG[0]).stats;
      const d = (GAME_DATA.DRIVER_CATALOG.find((x) => x.id === propsRef.current.driverId) || GAME_DATA.DRIVER_CATALOG[0]).bonus;
      return { speed: a.speed + d.speed, accel: a.accel + d.accel, nitro: a.nitro + d.nitro, combat: a.combat + d.combat };
    }

    function applyRenderStyle(style: string) {
      const applyBundle = (b: { mesh: THREE.Mesh; comicMat: THREE.Material; pbrMat: THREE.Material; cyberMat: THREE.Material; outlineMesh: THREE.Mesh | null }) => {
        b.mesh.material = style === 'comic' ? b.comicMat : style === 'pbr' ? b.pbrMat : b.cyberMat;
        if (b.outlineMesh) b.outlineMesh.visible = style === 'comic';
      };
      styledRegistry.forEach(applyBundle);
      vehicleChassisGroup.traverse((obj) => {
        if (obj.userData && obj.userData.styleBundle) applyBundle(obj.userData.styleBundle);
      });
      if (headlightCones) headlightCones.visible = propsRef.current.timeOfDay === 'night' || style === 'cyber';
      autoHeadLight.intensity = propsRef.current.timeOfDay === 'night' || style === 'cyber' ? 22 : 2.5;
      if (bloomPass) bloomPass.strength = style === 'cyber' ? 0.62 : style === 'pbr' ? 0.35 : 0.26;
      renderer.toneMappingExposure = style === 'cyber' ? 1.24 : style === 'comic' ? 1.14 : 1.08;
    }

    function applyLighting(tod: string) {
      const presets: Record<string, {
        top: number; mid: number; hor: number; dir: number; dirI: number; fog: number; fogDens: number;
        stars: number; nf: number; hemiSky: number; hemiGnd: number; hemiI: number; envI: number;
        sunCol: number; sunScale: number; wDeep: number; wBright: number; wShim: number;
      }> = {
        golden: {
          top: 0x2a1b59, mid: 0xc9556b, hor: 0xffb86b, dir: 0xffb366, dirI: 2.35, fog: 0xe38f6a, fogDens: 0.0016,
          stars: 0.0, nf: 0, hemiSky: 0xffc994, hemiGnd: 0x4a356e, hemiI: 1.15, envI: 1.0,
          sunCol: 0xfff0a3, sunScale: 1.0, wDeep: 0x0a5c94, wBright: 0x24add9, wShim: 0xffedb8
        },
        night: {
          top: 0x050816, mid: 0x111936, hor: 0x242859, dir: 0x7aa4ff, dirI: 0.95, fog: 0x121633, fogDens: 0.0018,
          stars: 1.0, nf: 1, hemiSky: 0x4768b5, hemiGnd: 0x111322, hemiI: 0.85, envI: 0.65,
          sunCol: 0xdbeafe, sunScale: 0.55, wDeep: 0x061938, wBright: 0x0e4d7a, wShim: 0x38bdf8
        },
        morning: {
          top: 0x3b8eea, mid: 0x8cc9f5, hor: 0xffe4c4, dir: 0xfff0d4, dirI: 2.15, fog: 0xdfeaf5, fogDens: 0.0021,
          stars: 0.0, nf: 0, hemiSky: 0xdbeafe, hemiGnd: 0x8b7355, hemiI: 1.25, envI: 1.1,
          sunCol: 0xfff8dc, sunScale: 0.85, wDeep: 0x0d7490, wBright: 0x38bdf8, wShim: 0xffffff
        }
      };
      const p = presets[tod] || presets.golden;
      skyUniforms.topColor.value.setHex(p.top);
      skyUniforms.midColor.value.setHex(p.mid);
      skyUniforms.horizonColor.value.setHex(p.hor);
      skyUniforms.sunColor.value.setHex(p.sunCol);
      skyUniforms.sunScale.value = p.sunScale;
      skyUniforms.starIntensity.value = p.stars;
      waterUniforms.uDeepColor.value.setHex(p.wDeep);
      waterUniforms.uBrightColor.value.setHex(p.wBright);
      waterUniforms.uShimmerColor.value.setHex(p.wShim);
      dirLight.color.setHex(p.dir);
      dirLight.intensity = p.dirI;
      hemiLight.color.setHex(p.hemiSky);
      hemiLight.groundColor.setHex(p.hemiGnd);
      hemiLight.intensity = p.hemiI;
      scene.environmentIntensity = p.envI;
      scene.fog = new THREE.FogExp2(p.fog, p.fogDens);
      (instLampGlobes.material as THREE.MeshStandardMaterial).emissiveIntensity = p.nf ? 2.4 : 0.45;
      nightGlowRegistry.forEach((g) => {
        const v = THREE.MathUtils.lerp(g.day, g.night, p.nf);
        g.comicMat.emissiveIntensity = v;
        g.pbrMat.emissiveIntensity = v;
        g.cyberMat.emissiveIntensity = Math.max(v, 0.45);
      });
      if (headlightCones) headlightCones.visible = tod === 'night' || propsRef.current.renderStyle === 'cyber';
      autoHeadLight.intensity = tod === 'night' || propsRef.current.renderStyle === 'cyber' ? 22 : 2.5;
    }

    applyRenderStyle(propsRef.current.renderStyle);
    applyLighting(propsRef.current.timeOfDay);

    const emitTelemetry = (nearbyTarget: { name: string; side: string } | null = null) => {
      callbacksRef.current.onTelemetry({
        score: sim.score,
        combo: sim.combo,
        koCount: sim.koCount,
        overtakes: sim.overtakes,
        speedKmh: Math.round(sim.speed * 1.72),
        nitro: Math.round(sim.nitro),
        boosting: sim.boosting,
        progress: (sim.worldDist / TOTAL_LEN) * 100,
        rivalDots: rivals.map((r) => (r.s / TOTAL_LEN) * 100),
        nearbyTarget
      });
    };

    const triggerJump = (isRamp = false) => {
      if (propsRef.current.paused || propsRef.current.garageOpen) return;
      if (!sim.isGrounded && !isRamp) return;
      sim.autoVY = isRamp ? 20.5 : 14.2;
      sim.isGrounded = false;
      soundEngine.playJump(isRamp);
      spawnShockRing(sim.autoLat, 0.16, 0, isRamp ? 0xff7b00 : 0x00f5d4, isRamp ? 7.5 : 4.5);
      if (isRamp) {
        sim.score += 200 * sim.combo;
        callbacksRef.current.onCallout('MEGA AIR!', 'STUNT RAMP +200', 'lime');
      }
    };

    const triggerAttack = (side = 0) => {
      if (propsRef.current.paused || propsRef.current.garageOpen || sim.attackCooldown > 0) return;
      if (side === 0) {
        let best = 1;
        let minD = 999;
        rivals.forEach((rv) => {
          const ds = wrapDelta(rv.s - sim.worldDist, TOTAL_LEN);
          if (Math.abs(ds) < 9.5 && Math.abs(rv.lat - sim.autoLat) < minD) {
            minD = Math.abs(rv.lat - sim.autoLat);
            best = rv.lat < sim.autoLat ? -1 : 1;
          }
        });
        side = best;
      }
      sim.attackSide = side;
      sim.attackTimer = 0.34;
      sim.attackCooldown = 0.38;
      sim.attackHitDone = false;
      soundEngine.playSwing();
    };

    actionRef.current = {
      setKey: (k: keyof typeof sim.keys, v: boolean) => {
        soundEngine.init();
        sim.keys[k] = v;
      },
      clearKeys: () => {
        sim.keys.left = false;
        sim.keys.right = false;
        sim.keys.up = false;
        sim.keys.down = false;
        sim.keys.boost = false;
      },
      jump: () => {
        soundEngine.init();
        triggerJump(false);
      },
      attack: (s: number) => {
        soundEngine.init();
        triggerAttack(s);
      },
      horn: () => {
        soundEngine.init();
        soundEngine.playHorn();
        spawnShockRing(sim.autoLat, 1.2, -1.8, 0xffd43b, 8.5);
        rivals.forEach((rv) => {
          const ds = wrapDelta(rv.s - sim.worldDist, TOTAL_LEN);
          if (ds > -4 && ds < 36 && Math.abs(rv.lat - sim.autoLat) < 5.5) {
            rv.targetLat = rv.lat >= sim.autoLat ? Math.min(6.4, rv.targetLat + 4.2) : Math.max(-6.4, rv.targetLat - 4.2);
          }
        });
        localTraffic.forEach((tf) => {
          const ds = wrapDelta(tf.s - sim.worldDist, TOTAL_LEN);
          if (ds > -4 && ds < 40 && Math.abs(tf.lat - sim.autoLat) < 5.5) {
            tf.targetLat = tf.lat >= sim.autoLat ? Math.min(6.6, tf.targetLat + 4.6) : Math.max(-6.6, tf.targetLat - 4.6);
          }
        });
        callbacksRef.current.onCallout('PEEP PEEP!', 'SONIC LANE CLEAR!', 'gold');
      },
      teleport: (idx: number) => {
        soundEngine.init();
        const z = GAME_DATA.LUCKNOW_ZONES[idx];
        sim.worldDist = z.startS + 5;
        sim.autoLat = 0;
        sim.autoVLat = 0;
        sim.activeZone = idx;
        callbacksRef.current.onZoneChange(idx, false);
        callbacksRef.current.onCallout(z.short.toUpperCase() + '!', 'INSTANT TELEPORT', 'cyan');
        soundEngine.playPickup(true);
        emitTelemetry(null);
      },
      restart: () => {
        sim.worldDist = 0;
        sim.speed = 44;
        sim.score = 0;
        sim.combo = 1;
        sim.comboTimer = 0;
        sim.koCount = 0;
        sim.overtakes = 0;
        sim.nitro = 100;
        sim.boostSurge = 0;
        sim.autoLat = 0;
        sim.autoVLat = 0;
        sim.autoY = 0;
        sim.autoVY = 0;
        sim.airTime = 0;
        sim.isGrounded = true;
        sim.activeZone = 0;
        callbacksRef.current.onZoneChange(0, false);
        callbacksRef.current.onCallout('CHALO LUCKNOW!', 'FRESH RUN STARTED', 'gold');
        emitTelemetry(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.init();
      sim.isDragging = true;
      sim.lastPX = e.clientX;
      sim.lastPY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!sim.isDragging) return;
      sim.orbitYaw -= (e.clientX - sim.lastPX) * 0.008;
      sim.orbitPitch = THREE.MathUtils.clamp(sim.orbitPitch + (e.clientY - sim.lastPY) * 0.006, 0.08, 1.0);
      sim.lastPX = e.clientX;
      sim.lastPY = e.clientY;
    };
    const onPointerUp = () => (sim.isDragging = false);
    const onWheel = (e: WheelEvent) => {
      if (propsRef.current.garageOpen || propsRef.current.cameraMode === 'orbit' || propsRef.current.mode === 'yatra') {
        sim.orbitDist = THREE.MathUtils.clamp(sim.orbitDist + e.deltaY * 0.01, 7.5, 24.0);
      }
    };
    const onWindowBlur = () => {
      actionRef.current?.clearKeys();
      sim.isDragging = false;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(propsRef.current.dprSetting);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      if (composer) {
        composer.setPixelRatio(propsRef.current.dprSetting);
        composer.setSize(window.innerWidth, window.innerHeight);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('resize', onResize);

    // 60 FPS Main Render & Simulation Loop
    let rafId = 0;
    let prev = performance.now();
    let lastHudSync = 0;
    let fumeCD = 0;
    let dustCD = 0;
    let sparkCD = 0;
    const camDesired = new THREE.Vector3();
    const camLook = new THREE.Vector3();

    const renderFrame = () => {
      if (composer && propsRef.current.bloomEnabled) composer.render();
      else renderer.render(scene, camera);
    };

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      const tSec = now * 0.001;
      const cur = propsRef.current;

      skyUniforms.uTime.value = tSec;
      waterUniforms.uTime.value = tSec;

      if (cur.autoId !== sim.lastAutoId || cur.driverId !== sim.lastDriverId || cur.slogan !== sim.lastSlogan) {
        sim.lastAutoId = cur.autoId;
        sim.lastDriverId = cur.driverId;
        sim.lastSlogan = cur.slogan;
        rebuildPlayerAuto(cur.autoId, cur.driverId, cur.slogan);
        applyRenderStyle(cur.renderStyle);
      }
      if (cur.renderStyle !== sim.lastStyle) {
        sim.lastStyle = cur.renderStyle;
        applyRenderStyle(cur.renderStyle);
      }
      if (cur.timeOfDay !== sim.lastTime) {
        sim.lastTime = cur.timeOfDay;
        applyLighting(cur.timeOfDay);
      }
      if (cur.dprSetting !== sim.lastDpr) {
        sim.lastDpr = cur.dprSetting;
        renderer.setPixelRatio(cur.dprSetting);
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        if (composer) {
          composer.setPixelRatio(cur.dprSetting);
          composer.setSize(window.innerWidth, window.innerHeight);
        }
      }

      if (cur.garageOpen) {
        soundEngine.updateEngine(0, false, true);
        if (!sim.isDragging) sim.orbitYaw += dt * 0.48;
        const gDist = THREE.MathUtils.clamp(sim.orbitDist, 7.5, 15.0);
        const ox = sim.autoLat + Math.sin(sim.orbitYaw) * Math.cos(sim.orbitPitch) * gDist;
        const oy = 2.0 + Math.sin(sim.orbitPitch) * gDist;
        const oz = Math.cos(sim.orbitYaw) * Math.cos(sim.orbitPitch) * gDist;
        camera.position.lerp(camDesired.set(ox, Math.max(1.5, oy), oz), dt * 7);
        camera.lookAt(sim.autoLat + 1.2, 1.7, 0);
        renderFrame();
        return;
      }

      if (cur.paused) {
        soundEngine.updateEngine(0, false, true);
        renderFrame();
        return;
      }

      if (sim.hitStopTimer > 0) {
        sim.hitStopTimer -= dt;
        renderFrame();
        return;
      }

      const st = getStats();
      const manualSteer = (sim.keys.right ? 1 : 0) - (sim.keys.left ? 1 : 0);
      const steer = cur.mode === 'yatra' && cur.cruiseAssist && manualSteer === 0
        ? THREE.MathUtils.clamp(-sim.autoLat * 0.4, -0.6, 0.6)
        : manualSteer;

      sim.boosting = (sim.keys.boost && sim.nitro > 4) || sim.boostSurge > 0;
      if (sim.boosting && !sim.wasBoosting) {
        soundEngine.playNitroWhoosh();
      }
      sim.wasBoosting = sim.boosting;

      if (sim.boostSurge > 0) sim.boostSurge -= dt;
      else if (sim.keys.boost && sim.nitro > 0) sim.nitro = Math.max(0, sim.nitro - (34 - st.nitro * 0.1) * dt);
      else sim.nitro = Math.min(100, sim.nitro + (10 + st.nitro * 0.08) * dt);

      const speedBonus = (st.speed - 75) * 0.35;
      const targetSpd =
        cur.mode === 'yatra'
          ? sim.boosting
            ? 56 + speedBonus * 0.4
            : sim.keys.up
              ? 42
              : sim.keys.down
                ? 18
                : 28
          : sim.boosting
            ? 78 + speedBonus
            : sim.keys.up
              ? 56 + speedBonus
              : sim.keys.down
                ? 20
                : 44 + speedBonus * 0.5;

      sim.speed = THREE.MathUtils.lerp(sim.speed, targetSpd, dt * (3.5 + st.accel * 0.02));
      sim.autoVLat = THREE.MathUtils.lerp(sim.autoVLat, steer * (sim.boosting ? 18.0 : 15.0), dt * 10);
      sim.autoLat = THREE.MathUtils.clamp(sim.autoLat + sim.autoVLat * dt, -7.6, 7.6);

      sparkCD -= dt;
      if (sim.isGrounded && Math.abs(sim.autoVLat) > 10 && sim.speed > 38 && sparkCD <= 0) {
        sparkCD = 0.045;
        sim.nitro = Math.min(100, sim.nitro + 1.2);
        spawnParticle(sim.autoLat + (sim.autoVLat > 0 ? -1.0 : 1.0), 0.3, 1.3, -sim.autoVLat * 0.4, 2.5 + Math.random() * 2, 4, 0xffd43b, 0.35, true);
      }

      dustCD -= dt;
      if (sim.isGrounded && sim.speed > 36 && dustCD <= 0) {
        dustCD = sim.boosting ? 0.055 : 0.095;
        const side = Math.random() > 0.5 ? -1.06 : 1.06;
        spawnParticle(sim.autoLat + side, 0.25, 1.45, (Math.random() - 0.5) * 1.4, 0.9 + Math.random() * 0.8, sim.speed * 0.25, 0xd6c7b2, 0.38, false);
      }

      if (!sim.isGrounded) {
        sim.airTime += dt;
        sim.autoY += sim.autoVY * dt;
        sim.autoVY -= 36 * dt;
        if (sim.autoY <= 0) {
          sim.autoY = 0;
          sim.autoVY = 0;
          sim.isGrounded = true;
          sim.landingSquat = 0.3;
          soundEngine.playLand();
          spawnShockRing(sim.autoLat, 0.16, 0, 0xf5ebe0, 4.2);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            spawnParticle(sim.autoLat, 0.25, 0, Math.cos(a) * 5, 1.2, Math.sin(a) * 5, 0xf5ebe0, 0.4, false);
          }
          if (sim.airTime > 0.65) {
            const airPts = Math.round(sim.airTime * 160) * sim.combo;
            sim.score += airPts;
            sim.nitro = Math.min(100, sim.nitro + 14);
            callbacksRef.current.onCallout('AIRTIME BONUS!', `+${airPts} PTS • ${sim.airTime.toFixed(1)}S`, 'lime');
          }
          sim.airTime = 0;
        }
      }
      if (sim.landingSquat > 0) sim.landingSquat = Math.max(0, sim.landingSquat - dt * 1.5);

      sim.worldDist = (sim.worldDist + sim.speed * dt) % TOTAL_LEN;
      const newZone = Math.floor(sim.worldDist / ZONE_LEN) % NUM_ZONES;
      if (newZone !== sim.activeZone) {
        sim.activeZone = newZone;
        callbacksRef.current.onZoneChange(newZone, true);
      }

      if (cur.mode === 'race') sim.score += Math.round(sim.speed * dt * 0.35);
      if (sim.comboTimer > 0) {
        sim.comboTimer -= dt;
        if (sim.comboTimer <= 0) sim.combo = 1;
      }
      if (sim.bumpCooldown > 0) sim.bumpCooldown -= dt;
      if (sim.shakeTimer > 0) sim.shakeTimer -= dt;
      if (sim.attackCooldown > 0) sim.attackCooldown -= dt;

      updateCurvedRoadRibbon(sim.worldDist);
      const baseX = getRoadX(sim.worldDist);
      const baseY = getRoadY(sim.worldDist);

      if (metroTrainGroup) {
        const metroItem = trackItems.find((it) => it.group === metroTrainGroup);
        if (metroItem) metroItem.s = 1800 + ((tSec * 28) % ZONE_LEN);
      }

      trackItems.forEach((it) => {
        const ds = wrapDelta(it.s - sim.worldDist, TOTAL_LEN);
        if (ds < -75 || ds > 380) {
          it.group.visible = false;
        } else {
          it.group.visible = true;
          it.group.position.set(getRoadX(it.s) - baseX + it.lat, getRoadY(it.s) - baseY + it.yOff, -ds);
          if (it.alignYaw) it.group.rotation.y = -getRoadYaw(it.s);
        }
      });

      instSlots.forEach((slot, idx) => {
        const ds = wrapDelta(slot.s - sim.worldDist, TOTAL_LEN);
        if (ds < -45 || ds > 360) {
          dummyObj.scale.set(0, 0, 0);
          dummyObj.updateMatrix();
          instTrunks.setMatrixAt(idx, dummyObj.matrix);
          instCanopies.setMatrixAt(idx, dummyObj.matrix);
          instLampPoles.setMatrixAt(idx, dummyObj.matrix);
          instLampGlobes.setMatrixAt(idx, dummyObj.matrix);
        } else {
          const wx = getRoadX(slot.s) - baseX + slot.lat;
          const wy = getRoadY(slot.s) - baseY;
          dummyObj.position.set(wx, wy + 2.2 * slot.scale, -ds);
          dummyObj.rotation.set(0, idx * 0.7, 0);
          dummyObj.scale.setScalar(slot.scale);
          dummyObj.updateMatrix();
          instTrunks.setMatrixAt(idx, dummyObj.matrix);

          dummyObj.position.set(wx, wy + 5.0 * slot.scale, -ds);
          dummyObj.scale.set(slot.scale, slot.scale * 0.72, slot.scale);
          dummyObj.updateMatrix();
          instCanopies.setMatrixAt(idx, dummyObj.matrix);

          const lx = getRoadX(slot.s) - baseX + slot.lampLat;
          dummyObj.position.set(lx, wy + 4.1, -ds);
          dummyObj.rotation.set(0, 0, 0);
          dummyObj.scale.set(1, 1, 1);
          dummyObj.updateMatrix();
          instLampPoles.setMatrixAt(idx, dummyObj.matrix);

          const sideDir = slot.lampLat > 0 ? -1 : 1;
          dummyObj.position.set(lx + sideDir * 1.1, wy + 8.3, -ds);
          dummyObj.scale.set(1, 1, 1);
          dummyObj.updateMatrix();
          instLampGlobes.setMatrixAt(idx, dummyObj.matrix);
        }
      });
      instTrunks.instanceMatrix.needsUpdate = true;
      instCanopies.instanceMatrix.needsUpdate = true;
      instLampPoles.instanceMatrix.needsUpdate = true;
      instLampGlobes.instanceMatrix.needsUpdate = true;

      if (rumiBoostRing && rumiTrackItem) {
        rumiBoostRing.rotation.z = tSec * 2.2;
        if (
          Math.abs(wrapDelta(rumiTrackItem.s - sim.worldDist, TOTAL_LEN)) < 4.5 &&
          Math.abs(sim.autoLat) < 5.5 &&
          Math.abs(wrapDelta(sim.worldDist - sim.lastRumiDist, TOTAL_LEN)) > 180
        ) {
          sim.lastRumiDist = sim.worldDist;
          sim.boostSurge = 2.2;
          sim.nitro = 100;
          sim.score += 300 * sim.combo;
          soundEngine.playBoostSurge();
          callbacksRef.current.onCallout('BHAUKAAL!', 'RUMI DARWAZA BOOST +300', 'gold');
        }
      }
      animatedClocks.forEach((c) => (c.rotation.z = -tSec * 0.45));
      swayingGarlands.forEach((g) => (g.group.rotation.x = Math.sin(tSec * 2.2 + g.phase) * 0.14));
      steamPuffs.forEach((sp) => {
        const p = (tSec * 0.55 + sp.phase) % 1;
        sp.mesh.position.y = sp.baseY + p * 2.0;
        (sp.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.65;
      });

      autoRoot.position.set(sim.autoLat, sim.autoY, 0);
      autoTiltGroup.position.y = (sim.isGrounded ? Math.sin(tSec * sim.speed * 0.5) * 0.05 : 0) - sim.landingSquat;
      autoTiltGroup.rotation.z = THREE.MathUtils.lerp(autoTiltGroup.rotation.z, -sim.autoVLat * 0.015, dt * 10);
      autoTiltGroup.rotation.x = THREE.MathUtils.lerp(
        autoTiltGroup.rotation.x,
        !sim.isGrounded ? THREE.MathUtils.clamp(sim.autoVY * 0.026, -0.26, 0.34) : sim.boosting ? 0.08 : sim.keys.down ? -0.05 : 0,
        dt * 9
      );
      if (frontWheelPivot) frontWheelPivot.rotation.y = THREE.MathUtils.lerp(frontWheelPivot.rotation.y, -steer * 0.36, dt * 10);
      autoWheels.forEach((w) => (w.rotation.x -= sim.speed * dt * 0.44));
      if (wiperPivot) wiperPivot.rotation.z = Math.sin(tSec * 4.5) * 0.65;
      if (nimbuGroup) nimbuGroup.rotation.z = -sim.autoVLat * 0.03 + Math.sin(tSec * 7.2) * 0.08;

      let nearbyTarget: { name: string; side: string } | null = null;
      rivals.forEach((rv) => {
        const ds = wrapDelta(rv.s - sim.worldDist, TOTAL_LEN);
        if (rv.spinTimer <= 0 && Math.abs(ds) < 8.0 && Math.abs(rv.lat - sim.autoLat) < 5.6) {
          nearbyTarget = { name: rv.name, side: rv.lat < sim.autoLat ? 'LEFT' : 'RIGHT' };
        }
      });

      if (sim.attackTimer > 0 && driverRoot && driverLeftArm && driverRightArm && driverRightLeg && attackSwoop) {
        sim.attackTimer -= dt;
        const swing = Math.sin((1 - sim.attackTimer / 0.34) * Math.PI);
        driverRoot.position.x = sim.attackSide * swing * 0.58;
        if (sim.attackSide === -1) {
          driverLeftArm.rotation.z = -swing * 1.55;
          attackSwoop.position.set(-1.35, 0.4, 0);
          attackSwoop.visible = true;
        } else {
          driverRightArm.rotation.z = swing * 1.1;
          driverRightLeg.rotation.z = swing * 1.45;
          attackSwoop.position.set(1.35, 0.1, 0);
          attackSwoop.visible = true;
        }
        if (!sim.attackHitDone) {
          for (const rv of rivals) {
            if (rv.spinTimer > 0) continue;
            const ds = wrapDelta(rv.s - sim.worldDist, TOTAL_LEN);
            const dx = rv.lat - sim.autoLat;
            const onSide = (sim.attackSide === 1 && dx > 0.2 && dx < 5.5) || (sim.attackSide === -1 && dx < -0.2 && dx > -5.5);
            if (Math.abs(ds) < 6.0 && onSide) {
              sim.attackHitDone = true;
              sim.hitStopTimer = 0.055;
              rv.spinTimer = 1.25;
              rv.spinVX = sim.attackSide * (18 + st.combat * 0.12);
              sim.shakeTimer = 0.3;
              sim.koCount += 1;
              sim.score += 150 * sim.combo;
              sim.combo = Math.min(5, sim.combo + 1);
              sim.comboTimer = 5.0;
              soundEngine.playKO();
              for (let k = 0; k < 14; k++) {
                const a = (k / 14) * Math.PI * 2;
                spawnParticle(rv.mesh.position.x, 1.8, rv.mesh.position.z, Math.cos(a) * 7, 5 + Math.random() * 4, Math.sin(a) * 7, k % 2 === 0 ? 0xff2e7e : 0xffd43b, 0.6, true);
              }
              callbacksRef.current.onCallout(sim.attackSide === -1 ? 'DHISHUM!' : 'BHAUKAAL KICK!', `${rv.name} KO +150!`, 'pink');
              break;
            }
          }
        }
      } else if (driverRoot && driverLeftArm && driverRightArm && driverRightLeg && attackSwoop) {
        driverRoot.position.x = THREE.MathUtils.lerp(driverRoot.position.x, steer * 0.14, dt * 10);
        driverRoot.rotation.z = THREE.MathUtils.lerp(driverRoot.rotation.z, -steer * 0.08, dt * 10);
        driverLeftArm.rotation.z = THREE.MathUtils.lerp(driverLeftArm.rotation.z, steer * 0.18, dt * 12);
        driverRightArm.rotation.z = THREE.MathUtils.lerp(driverRightArm.rotation.z, steer * 0.18, dt * 12);
        driverRightLeg.rotation.z = THREE.MathUtils.lerp(driverRightLeg.rotation.z, 0, dt * 12);
        attackSwoop.visible = false;
      }

      if (nitroFlameL && nitroFlameR) {
        nitroFlameL.visible = sim.boosting;
        nitroFlameR.visible = sim.boosting;
      }
      fumeCD -= dt;
      if (sim.boosting && fumeCD <= 0) {
        fumeCD = 0.032;
        spawnParticle(sim.autoLat - 0.56, sim.autoY + 0.55, 2.4, (Math.random() - 0.5) * 2, 1.5, sim.speed * 0.4, 0x00f5d4, 0.55, false);
        spawnParticle(sim.autoLat + 0.56, sim.autoY + 0.55, 2.4, (Math.random() - 0.5) * 2, 1.5, sim.speed * 0.4, 0xff9900, 0.55, false);
      }

      rivals.forEach((rv) => {
        rv.s = (rv.s + rv.speed * dt) % TOTAL_LEN;
        const ds = wrapDelta(rv.s - sim.worldDist, TOTAL_LEN);
        if (rv.spinTimer > 0) {
          rv.spinTimer -= dt;
          rv.mesh.rotation.y += dt * 12;
          rv.lat = THREE.MathUtils.clamp(rv.lat + rv.spinVX * dt, -7.8, 7.8);
          rv.spinVX *= 0.94;
        } else {
          rv.mesh.rotation.y = THREE.MathUtils.lerp(rv.mesh.rotation.y, -getRoadYaw(rv.s), dt * 6);
          rv.weaveTimer -= dt;
          if (rv.weaveTimer <= 0) {
            rv.weaveTimer = 3.5 + Math.random() * 4;
            rv.targetLat = LANE_X[Math.floor(Math.random() * 3)];
          }
          rv.lat = THREE.MathUtils.lerp(rv.lat, rv.targetLat, dt * 2.2);

          if (Math.abs(ds) < 3.0 && Math.abs(rv.lat - sim.autoLat) < 1.85 && sim.autoY < 2.2 && sim.bumpCooldown <= 0) {
            sim.bumpCooldown = 1.0;
            sim.shakeTimer = 0.3;
            sim.combo = 1;
            sim.speed = Math.max(16, sim.speed * 0.6);
            soundEngine.playBump();
            callbacksRef.current.onCallout('ARRE BHAI!', 'SIDE PLEASE!', 'pink');
          } else if (!rv.nearMissed && ds < -0.6 && ds > -5.5 && Math.abs(rv.lat - sim.autoLat) >= 1.85 && Math.abs(rv.lat - sim.autoLat) < 4.2 && sim.speed > 34) {
            rv.nearMissed = true;
            sim.score += 100 * sim.combo;
            sim.combo = Math.min(5, sim.combo + 1);
            sim.comboTimer = 4.5;
            callbacksRef.current.onCallout('NAWABI DRIFT!', `NEAR MISS +100 • x${sim.combo}`, 'cyan');
          }
          if (!rv.overtaken && ds < -2.5 && ds > -14) {
            rv.overtaken = true;
            sim.overtakes += 1;
            if (cur.mode === 'race') sim.score += 60 * sim.combo;
          }
          if (ds > 20) {
            rv.nearMissed = false;
            rv.overtaken = false;
          }
        }
        rv.mesh.visible = ds > -40 && ds < 340;
        rv.mesh.position.set(getRoadX(rv.s) - baseX + rv.lat, getRoadY(rv.s) - baseY, -ds);
      });

      localTraffic.forEach((tf) => {
        tf.s = (tf.s + tf.speed * dt) % TOTAL_LEN;
        const ds = wrapDelta(tf.s - sim.worldDist, TOTAL_LEN);
        tf.mesh.rotation.y = THREE.MathUtils.lerp(tf.mesh.rotation.y, -getRoadYaw(tf.s), dt * 6);
        tf.weaveTimer -= dt;
        if (tf.weaveTimer <= 0) {
          tf.weaveTimer = 4.5 + Math.random() * 5;
          tf.targetLat = LANE_X[Math.floor(Math.random() * 3)];
        }
        tf.lat = THREE.MathUtils.lerp(tf.lat, tf.targetLat, dt * 1.8);
        if (Math.abs(ds) < 2.6 && Math.abs(tf.lat - sim.autoLat) < 1.7 && sim.autoY < 1.9 && sim.bumpCooldown <= 0) {
          sim.bumpCooldown = 0.9;
          sim.shakeTimer = 0.25;
          sim.combo = 1;
          sim.speed = Math.max(16, sim.speed * 0.65);
          soundEngine.playBump();
          callbacksRef.current.onCallout('ARRE CHACHA!', 'WATCH THE RICKSHAW!', 'pink');
        } else if (!tf.nearMissed && ds < -0.5 && ds > -5.0 && Math.abs(tf.lat - sim.autoLat) >= 1.7 && Math.abs(tf.lat - sim.autoLat) < 3.9 && sim.speed > 34) {
          tf.nearMissed = true;
          sim.score += 50 * sim.combo;
          callbacksRef.current.onCallout('CUT MAAR KE!', 'TRAFFIC DODGE +50', 'cyan');
        }
        if (ds > 20) tf.nearMissed = false;
        tf.mesh.visible = ds > -35 && ds < 340;
        tf.mesh.position.set(getRoadX(tf.s) - baseX + tf.lat, getRoadY(tf.s) - baseY, -ds);
      });

      obstacles.forEach((ob) => {
        const ds = wrapDelta(ob.s - sim.worldDist, TOTAL_LEN);
        ob.mesh.visible = ds > -35 && ds < 340;
        ob.mesh.position.set(getRoadX(ob.s) - baseX + ob.lat, getRoadY(ob.s) - baseY, -ds);
        if (!ob.triggered && Math.abs(ds) < 2.5 && Math.abs(ob.lat - sim.autoLat) < 2.3) {
          if (ob.type === 'ramp' && sim.autoY < 1.6) {
            ob.triggered = true;
            triggerJump(true);
          } else if (ob.type === 'barricade') {
            ob.triggered = true;
            if (sim.autoY >= 1.25) {
              sim.score += 100 * sim.combo;
              callbacksRef.current.onCallout('CLEAN JUMP!', 'BARRICADE CLEARED +100', 'lime');
            } else if (sim.bumpCooldown <= 0) {
              sim.bumpCooldown = 0.9;
              sim.shakeTimer = 0.3;
              sim.combo = 1;
              sim.speed = Math.max(16, sim.speed * 0.55);
              soundEngine.playBump();
              callbacksRef.current.onCallout('METRO WORK!', 'PRESS SPACE TO JUMP!', 'pink');
            }
          } else if (ob.type === 'puddle' && sim.autoY < 0.5) {
            ob.triggered = true;
            soundEngine.playSplash();
            for (let k = 0; k < 10; k++) {
              const a = (k / 10) * Math.PI * 2;
              spawnParticle(sim.autoLat, 0.4, 0, Math.cos(a) * 5, 4 + Math.random() * 3, Math.sin(a) * 5, 0x38bdf8, 0.5, true);
            }
            callbacksRef.current.onCallout('SPLASH!', 'CHHAPAAC!', 'cyan');
          }
        }
        if (ds < -25) {
          ob.s = (sim.worldDist + 280 + Math.random() * 140) % TOTAL_LEN;
          ob.lat = LANE_X[Math.floor(Math.random() * 3)];
          ob.triggered = false;
        }
      });

      pickups.forEach((pk) => {
        const ds = wrapDelta(pk.s - sim.worldDist, TOTAL_LEN);
        pk.mesh.visible = pk.active && ds > -25 && ds < 340;
        pk.mesh.rotation.y = tSec * 2.5 + pk.phase;
        pk.mesh.position.set(
          getRoadX(pk.s) - baseX + pk.lat,
          getRoadY(pk.s) - baseY + 1.55 + Math.sin(tSec * 3.6 + pk.phase) * 0.25,
          -ds
        );
        if (pk.active && Math.abs(ds) < 2.6 && Math.abs(pk.lat - sim.autoLat) < 2.2) {
          pk.active = false;
          pk.mesh.visible = false;
          const pts = pk.type === 'star' ? 200 : 100;
          sim.score += pts * sim.combo;
          sim.combo = Math.min(5, sim.combo + 1);
          sim.comboTimer = 4.5;
          sim.nitro = Math.min(100, sim.nitro + 22);
          soundEngine.playPickup(pk.type === 'star');
          spawnShockRing(pk.mesh.position.x, pk.mesh.position.y, 0, pk.type === 'star' ? 0xffea00 : 0xff7b00, 4.8);
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2;
            spawnParticle(pk.mesh.position.x, pk.mesh.position.y, 0, Math.cos(a) * 5, 3 + Math.random() * 3, Math.sin(a) * 5, 0xffd43b, 0.45, true);
          }
          callbacksRef.current.onCallout(pk.type === 'star' ? 'SHABASH!' : 'KULHAD CHAI!', `+${pts * sim.combo} PTS • +22% NITRO`, 'gold');
        }
        if (ds < -22) {
          pk.s = (sim.worldDist + 300 + Math.random() * 140) % TOTAL_LEN;
          pk.lat = LANE_X[Math.floor(Math.random() * 3)];
          pk.active = true;
        }
      });

      for (let i = shockRings.length - 1; i >= 0; i--) {
        const sr = shockRings[i];
        sr.life -= dt;
        const prog = 1 - Math.max(0, sr.life / sr.maxLife);
        sr.mesh.scale.setScalar(1 + prog * sr.maxScale);
        (sr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.85;
        if (sr.life <= 0) {
          scene.remove(sr.mesh);
          (sr.mesh.material as THREE.Material).dispose();
          shockRings.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        if (p.isSpark) p.vy -= 14 * dt;
        const r = Math.max(0, p.life / p.maxLife);
        p.mesh.scale.setScalar(p.isSpark ? r : 2.2 - r * 1.2);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = r * 0.85;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
        }
      }

      // 5-Mode Scenic Camera Rig (Scenic Side / Chase / Low Hero / Handlebar / 360° Orbit)
      if (cur.cameraMode === 'orbit') {
        if (!sim.isDragging) sim.orbitYaw += dt * 0.16;
        camDesired.set(
          sim.autoLat + Math.sin(sim.orbitYaw) * Math.cos(sim.orbitPitch) * sim.orbitDist,
          Math.max(2.0, 2.6 + Math.sin(sim.orbitPitch) * sim.orbitDist),
          Math.cos(sim.orbitYaw) * Math.cos(sim.orbitPitch) * sim.orbitDist
        );
        camLook.set(sim.autoLat, 2.4 + sim.autoY * 0.4, -3);
      } else if (cur.cameraMode === 'scenic') {
        camDesired.set(sim.autoLat + 11.5, 6.4 + sim.autoY * 0.4, 9.8);
        camLook.set(sim.autoLat - 2.5 + (getRoadX(sim.worldDist + 35) - baseX) * 0.35, 3.6 + sim.autoY * 0.4, -28);
      } else if (cur.cameraMode === 'cockpit') {
        camDesired.set(sim.autoLat, 2.45 + sim.autoY, -0.35);
        camLook.set(sim.autoLat + (getRoadX(sim.worldDist + 30) - baseX) * 0.5, 2.2 + sim.autoY, -38);
      } else if (cur.cameraMode === 'low') {
        camDesired.set(sim.autoLat * 0.85, 3.0 + sim.autoY * 0.5, 9.2);
        camLook.set(sim.autoLat * 0.5, 3.1 + sim.autoY * 0.5, -34);
      } else {
        camDesired.set(sim.autoLat * 0.72, 6.4 + sim.autoY * 0.45, sim.boosting ? 11.8 : 13.6);
        camLook.set(sim.autoLat * 0.45 + (getRoadX(sim.worldDist + 28) - baseX) * 0.35, 3.2 + sim.autoY * 0.4, -30);
      }
      if (sim.shakeTimer > 0) {
        camDesired.x += (Math.random() - 0.5) * 0.65;
        camDesired.y += (Math.random() - 0.5) * 0.45;
      }
      camera.position.lerp(camDesired, cur.cameraMode === 'cockpit' ? 0.5 : dt * 6.5);
      camera.lookAt(camLook);

      const desiredFov = sim.boosting ? 74 : cur.cameraMode === 'scenic' ? 68 : 62;
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, dt * 6);
        camera.updateProjectionMatrix();
      }

      soundEngine.updateEngine(sim.speed, sim.boosting, false);
      renderFrame();

      if (now - lastHudSync > 66) {
        lastHudSync = now;
        emitTelemetry(nearbyTarget);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResize);
      soundEngine.updateEngine(0, false, true);
      disposeGroupResources(scene);
      if (composer) composer.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [actionRef]);

  return <canvas ref={canvasRef} className="fixed inset-0 w-screen h-screen block cursor-grab active:cursor-grabbing z-0 touch-none" />;
}

// ============================================================================
// 5. HUDOVERLAY COMPONENT (Clean Unified Telemetry & Non-Blocking Callouts)
// ============================================================================
function HudOverlay({
  telemetry,
  activeZone,
  mode,
  cruiseAssist,
  cameraMode,
  muted,
  callouts,
  onToggleMode,
  onToggleCruise,
  onCycleCamera,
  onOpenGarage,
  onToggleStudio,
  onToggleMute,
  onPause
}) {
  const zone = GAME_DATA.LUCKNOW_ZONES[activeZone] || GAME_DATA.LUCKNOW_ZONES[0];
  const speedPct = Math.min(1, telemetry.speedKmh / 160);
  const arcLen = 157;

  return (
    <>
      {/* Radial Nitro Comic Speed Lines */}
      <div
        className="fixed inset-0 pointer-events-none z-10 transition-opacity duration-200"
        style={{
          opacity: telemetry.boosting ? 0.55 : 0,
          background:
            'repeating-conic-gradient(from 0deg at 50% 50%, rgba(0,245,212,0.22) 0deg 2deg, transparent 2deg 12deg, rgba(255,212,59,0.2) 12deg 14deg, transparent 14deg 24deg)',
          maskImage: 'radial-gradient(circle, transparent 42%, black 85%)',
          WebkitMaskImage: 'radial-gradient(circle, transparent 42%, black 85%)'
        }}
      />

      {/* TOP-CENTER: Sliding Lucknow Area Banner + 6-Zone Route Minimap */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center gap-1.5">
        <div className="comic-pill bg-slate-950/90 backdrop-blur-md px-3.5 py-1.5 rounded-full flex items-center gap-2 border-amber-400">
          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-[11px] sm:text-xs font-extrabold text-amber-200 tracking-wider whitespace-nowrap">{zone.name}</span>
          <span className="text-[10px] text-slate-400 hidden lg:inline">• {zone.subtitle}</span>
        </div>

        {/* Horizontal 6-Zone Route Minimap */}
        <div className="hidden sm:flex relative w-64 h-3 bg-slate-950/85 rounded-full border border-white/20 px-1 items-center">
          <div className="w-full h-1 bg-slate-700 rounded-full relative">
            {telemetry.rivalDots?.map((pct, i) => (
              <span
                key={i}
                className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-pink-500"
                style={{ left: `${pct}%` }}
              />
            ))}
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-amber-400 border-2 border-slate-950 shadow"
              style={{ left: `${telemetry.progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* TOP-LEFT: Compact Brand, Score & Speedometer */}
      <div className="fixed top-3 left-3 z-20 flex flex-col gap-2 pointer-events-none">
        <div className="comic-box bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 px-3 py-1 rounded-xl flex items-center gap-2 self-start">
          <span className="text-xl leading-none">🛺</span>
          <div className="leading-tight">
            <div className="font-comic text-xl leading-none">AUTO WALA v4.0</div>
            <div className="text-[8px] font-extrabold uppercase tracking-widest opacity-80">Lucknow Panoramic 3D</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="comic-pill bg-slate-950/85 backdrop-blur-md px-2.5 py-1 rounded-xl flex items-baseline gap-1.5">
            <span className="text-[9px] font-bold text-amber-300">SCORE</span>
            <span className="font-comic text-2xl text-white leading-none">{telemetry.score.toLocaleString()}</span>
          </div>
          <div className="comic-pill bg-gradient-to-r from-fuchsia-600 to-pink-500 px-2 py-1 rounded-xl font-comic text-lg text-yellow-200 leading-none">
            x{telemetry.combo}
          </div>
          <div className="comic-pill bg-slate-950/85 px-2 py-1 rounded-xl flex items-center gap-1 text-pink-300 text-xs font-extrabold">
            <Trophy className="w-3.5 h-3.5" />
            <span>{telemetry.koCount} KO</span>
          </div>
          {mode === 'race' && (
            <div className="comic-pill bg-slate-950/85 px-2 py-1 rounded-xl text-cyan-300 text-xs font-extrabold">
              <span>{telemetry.overtakes || 0} PASS</span>
            </div>
          )}
        </div>

        {/* Speedometer & Nitro Gauge */}
        <div className="comic-pill bg-slate-950/88 backdrop-blur-md px-3 py-2 rounded-2xl flex items-center gap-3 self-start">
          <div className="relative w-14 h-9 flex items-end justify-center">
            <svg viewBox="0 0 120 65" className="w-14 h-9 overflow-visible">
              <path d="M 10 58 A 50 50 0 0 1 110 58" fill="none" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
              <path
                d="M 10 58 A 50 50 0 0 1 110 58"
                fill="none"
                stroke={telemetry.boosting ? '#00f5d4' : '#fbbf24'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={arcLen}
                strokeDashoffset={arcLen * (1 - speedPct)}
              />
            </svg>
            <div className="absolute bottom-0 text-center leading-none">
              <div className="font-comic text-lg text-white">{telemetry.speedKmh}</div>
              <div className="text-[7px] font-bold text-slate-400">KM/H</div>
            </div>
          </div>

          <div className="w-20 sm:w-24 flex flex-col gap-1">
            <div className="flex justify-between text-[9px] font-bold text-cyan-300">
              <span className="flex items-center gap-0.5">
                <Zap className="w-2.5 h-2.5" /> NITRO
              </span>
              <span>{telemetry.nitro}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-600">
              <div
                className="h-full bg-gradient-to-r from-orange-500 via-yellow-400 to-cyan-400 transition-all duration-75"
                style={{ width: `${telemetry.nitro}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* TOP-RIGHT: Quick Utility Bar */}
      <div className="fixed top-3 right-3 z-30 flex items-center gap-1.5 flex-wrap justify-end">
        <button
          onClick={onToggleMode}
          className={`comic-pill px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold text-white ${
            mode === 'race' ? 'bg-gradient-to-r from-orange-500 to-rose-500' : 'bg-gradient-to-r from-emerald-500 to-cyan-500'
          }`}
        >
          {mode === 'race' ? '🏁 RACE' : '🌅 YATRA'}
        </button>
        {mode === 'yatra' && (
          <button
            onClick={onToggleCruise}
            className={`comic-pill px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1 ${
              cruiseAssist ? 'bg-teal-500 text-slate-950' : 'bg-slate-900/90 text-slate-300'
            }`}
            title="Toggle Yatra Cruise Assist"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{cruiseAssist ? 'CRUISE: ON' : 'CRUISE: OFF'}</span>
          </button>
        )}
        <button
          onClick={onCycleCamera}
          className="comic-pill bg-slate-900/90 hover:bg-slate-800 text-cyan-300 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1"
          title="Cycle Camera View (C)"
        >
          {cameraMode === 'scenic' ? <Eye className="w-3.5 h-3.5 text-amber-300" /> : <Camera className="w-3.5 h-3.5" />}
          <span className="uppercase">{cameraMode === 'scenic' ? 'SIDE VIEW' : cameraMode === 'orbit' ? '360° ORBIT' : cameraMode}</span>
        </button>
        <button
          onClick={onOpenGarage}
          className="comic-pill bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1"
        >
          <Wrench className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">GARAGE</span>
        </button>
        <button
          onClick={onToggleStudio}
          className="comic-pill bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">STUDIO</span>
        </button>
        <button onClick={onToggleMute} className="comic-pill bg-slate-900/90 text-white p-1.5 rounded-xl" title="Mute">
          {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
        </button>
        <button
          onClick={onPause}
          className="comic-pill bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1"
        >
          <Pause className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">PAUSE</span>
        </button>
      </div>

      {/* UPPER-RIGHT COMIC ACTION BURSTS */}
      <div className="fixed top-16 right-3 z-20 flex flex-col items-end gap-2 pointer-events-none">
        {callouts.map((c) => (
          <div key={c.id} className={`comic-callout variant-${c.variant} px-3.5 py-1.5 rounded-2xl`}>
            <div className="font-comic text-2xl sm:text-3xl leading-none tracking-wider">{c.text}</div>
            {c.subtext && <div className="text-[10px] font-extrabold uppercase tracking-widest opacity-90">{c.subtext}</div>}
          </div>
        ))}
      </div>
    </>
  );
}

// ============================================================================
// 6. ERGONOMIC UNIFIED CONSOLE (All Driving, Jump, Nitro & Combat Clustered!)
// ============================================================================
function ErgonomicConsole({ actionRef, nearbyTarget, cameraMode, onCycleCamera }) {
  const bindHold = (key: 'left' | 'right' | 'boost') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      actionRef.current?.setKey(key, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      actionRef.current?.setKey(key, false);
    },
    onPointerCancel: () => actionRef.current?.setKey(key, false)
  });

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[96vw] max-w-[660px] flex flex-col items-center gap-1.5 pointer-events-none">
      {/* Contextual Smart-Strike Alert Banner right above the controller */}
      {nearbyTarget && (
        <button
          onClick={() => actionRef.current?.attack(0)}
          className="pointer-events-auto comic-pill bg-gradient-to-r from-rose-600 to-pink-600 text-white px-4 py-1 rounded-full text-xs font-extrabold tracking-wider animate-bounce flex items-center gap-1.5"
        >
          <Swords className="w-3.5 h-3.5" />
          <span>TAP STRIKE ({nearbyTarget.side}) TO KO {nearbyTarget.name.toUpperCase()}!</span>
        </button>
      )}

      {/* Unified Ergonomic Arcade Control Deck (All buttons within immediate thumb/finger reach!) */}
      <div className="pointer-events-auto w-full bg-slate-950/88 backdrop-blur-xl border-2 border-amber-400/50 rounded-3xl px-3 py-2.5 shadow-2xl flex items-center justify-between gap-2">
        {/* LEFT CLUSTER: Ergonomic Steer Left & Right */}
        <div className="flex items-center gap-2">
          <button
            {...bindHold('left')}
            className="comic-pill bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 text-white w-14 h-14 sm:w-16 sm:h-14 rounded-2xl flex flex-col items-center justify-center transition"
            aria-label="Steer Left"
          >
            <ChevronLeft className="w-7 h-7" />
            <span className="text-[8px] font-bold opacity-70 hidden sm:inline">A / ◀</span>
          </button>
          <button
            {...bindHold('right')}
            className="comic-pill bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 text-white w-14 h-14 sm:w-16 sm:h-14 rounded-2xl flex flex-col items-center justify-center transition"
            aria-label="Steer Right"
          >
            <ChevronRight className="w-7 h-7" />
            <span className="text-[8px] font-bold opacity-70 hidden sm:inline">D / ▶</span>
          </button>
        </div>

        {/* CENTER CLUSTER: 1-Tap Smart Strike, Horn & Scenic Side-View Toggle */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => actionRef.current?.attack(0)}
              className="comic-pill bg-gradient-to-r from-pink-600 to-rose-500 hover:brightness-110 active:scale-95 text-white font-comic text-base sm:text-lg px-3.5 py-1.5 rounded-xl tracking-wider flex items-center gap-1"
              title="Auto-target nearest rival (F)"
            >
              <span>🥊</span>
              <span>STRIKE</span>
            </button>
            <button
              onClick={() => actionRef.current?.horn()}
              className="comic-pill bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 px-2.5 py-1.5 rounded-xl text-base font-bold"
              title="Sonic Lane-Clear Horn (H)"
            >
              📯
            </button>
          </div>
          <button
            onClick={onCycleCamera}
            className={`px-3 py-0.5 rounded-full text-[10px] font-extrabold border transition flex items-center gap-1 ${
              cameraMode === 'scenic'
                ? 'bg-amber-400 text-slate-950 border-slate-950'
                : 'bg-white/10 text-cyan-200 border-white/15 hover:bg-white/20'
            }`}
          >
            <Eye className="w-3 h-3" />
            <span>{cameraMode === 'scenic' ? 'SCENIC SIDE VIEW: ON' : 'SWITCH TO SCENIC SIDE VIEW'}</span>
          </button>
        </div>

        {/* RIGHT CLUSTER: Ergonomic Jump & Nitro Boost */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => actionRef.current?.jump()}
            className="comic-pill bg-gradient-to-b from-emerald-500 to-emerald-600 hover:brightness-110 active:scale-95 text-white w-14 h-14 sm:w-16 sm:h-14 rounded-2xl flex flex-col items-center justify-center transition"
            aria-label="Jump"
          >
            <ArrowUp className="w-6 h-6 stroke-[2.8]" />
            <span className="font-comic text-sm leading-none tracking-wider">JUMP</span>
          </button>
          <button
            {...bindHold('boost')}
            className="comic-pill bg-gradient-to-b from-cyan-400 to-sky-500 hover:brightness-110 active:scale-95 text-slate-950 w-14 h-14 sm:w-16 sm:h-14 rounded-2xl flex flex-col items-center justify-center transition"
            aria-label="Nitro Boost"
          >
            <Flame className="w-6 h-6 fill-current" />
            <span className="font-comic text-sm leading-none tracking-wider">NITRO</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. PAUSEMODAL COMPONENT
// ============================================================================
function PauseModal({ open, mode, score, highScore, koCount, onResume, onOpenGarage, onSwitchMode, onRestart }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className="comic-box bg-gradient-to-br from-amber-300 via-yellow-200 to-orange-300 text-slate-950 rounded-3xl max-w-md w-full p-6">
        <div className="text-center mb-3">
          <span className="comic-pill inline-block bg-slate-950 text-amber-300 px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest mb-1">
            GAME PAUSED
          </span>
          <h2 className="font-comic text-5xl leading-none">CHAI BREAK! ☕</h2>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4 bg-slate-950/90 text-white rounded-2xl p-2.5 text-center border-2 border-slate-900">
          <div>
            <div className="text-[9px] font-bold text-slate-400">RUN SCORE</div>
            <div className="font-comic text-xl text-amber-300">{score.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[9px] font-bold text-slate-400">BEST SCORE</div>
            <div className="font-comic text-xl text-emerald-300">{highScore.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[9px] font-bold text-slate-400">RIVAL KOs</div>
            <div className="font-comic text-xl text-pink-400">{koCount}</div>
          </div>
        </div>

        <div className="grid gap-2.5 mb-4">
          <button
            onClick={onResume}
            className="comic-pill bg-gradient-to-r from-emerald-500 to-green-500 text-white font-comic text-2xl py-2 rounded-2xl tracking-wider flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-current" /> RESUME YATRA
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button onClick={onOpenGarage} className="comic-pill bg-indigo-600 text-white font-bold text-xs py-2.5 rounded-xl">
              🔧 GARAGE STUDIO
            </button>
            <button onClick={onSwitchMode} className="comic-pill bg-fuchsia-600 text-white font-bold text-xs py-2.5 rounded-xl">
              🔄 {mode === 'race' ? 'YATRA MODE' : 'RACE MODE'}
            </button>
          </div>
          <button
            onClick={onRestart}
            className="comic-pill bg-slate-900 text-amber-300 font-bold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> RESTART RUN
          </button>
        </div>

        <div className="bg-slate-950 text-white rounded-2xl p-3 text-[11px]">
          <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300 mb-2">🎮 QUICK KEYBOARD & CONSOLE GUIDE</div>
          <div className="grid grid-cols-2 gap-y-1.5 gap-x-2">
            <div><kbd className="px-1 bg-white/15 rounded text-amber-300 font-bold">A / D / ◀▶</kbd> Steer</div>
            <div><kbd className="px-1 bg-white/15 rounded text-cyan-300 font-bold">Shift</kbd> Nitro Fumes</div>
            <div><kbd className="px-1 bg-white/15 rounded text-emerald-300 font-bold">Space</kbd> Jump</div>
            <div><kbd className="px-1 bg-white/15 rounded text-pink-300 font-bold">F / Q / E</kbd> Smart Strike</div>
            <div><kbd className="px-1 bg-white/15 rounded text-yellow-300 font-bold">H</kbd> Desi Horn</div>
            <div><kbd className="px-1 bg-white/15 rounded text-sky-300 font-bold">C / V</kbd> Scenic Side View</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. GARAGESTUDIO COMPONENT
// ============================================================================
function GarageStudio({ open, autoId, driverId, slogan, onSelectAuto, onSelectDriver, onSelectSlogan, onClose }) {
  const [tab, setTab] = useState('autos');
  if (!open) return null;

  const auto = GAME_DATA.AUTO_CATALOG.find((a) => a.id === autoId) || GAME_DATA.AUTO_CATALOG[0];
  const driver = GAME_DATA.DRIVER_CATALOG.find((d) => d.id === driverId) || GAME_DATA.DRIVER_CATALOG[0];
  const stats = {
    speed: Math.min(100, auto.stats.speed + driver.bonus.speed),
    accel: Math.min(100, auto.stats.accel + driver.bonus.accel),
    nitro: Math.min(100, auto.stats.nitro + driver.bonus.nitro),
    combat: Math.min(100, auto.stats.combat + driver.bonus.combat)
  };

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col sm:flex-row items-end sm:items-center justify-end p-3 sm:p-5">
      <div className="fixed top-4 left-4 hidden sm:block">
        <div className="comic-box bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 px-4 py-2 rounded-2xl">
          <div className="font-comic text-3xl leading-none">LUCKNOW GARAGE SHOWROOM</div>
          <div className="text-[10px] font-extrabold uppercase tracking-widest opacity-80">Drag 3D Turntable to Inspect Live!</div>
        </div>
      </div>

      <div className="pointer-events-auto bg-slate-950/92 backdrop-blur-xl border-2 border-amber-400/60 rounded-3xl w-full sm:w-[385px] max-h-[84vh] overflow-y-auto p-4 text-white shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="font-comic text-2xl text-amber-300 leading-none">CUSTOMIZE RIDE</div>
            <div className="text-[10px] text-slate-400">Rear Plaque: "{slogan}"</div>
          </div>
          <button
            onClick={onClose}
            className="comic-pill bg-gradient-to-r from-emerald-500 to-green-500 text-white font-comic text-xl px-4 py-1 rounded-xl"
          >
            DRIVE NOW ▶
          </button>
        </div>

        <div className="bg-slate-900/90 rounded-2xl p-3 border border-white/10 mb-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[10px] font-bold">
          {[
            ['TOP SPEED', stats.speed, 'bg-amber-400'],
            ['ACCEL', stats.accel, 'bg-emerald-400'],
            ['NITRO', stats.nitro, 'bg-cyan-400'],
            ['COMBAT', stats.combat, 'bg-pink-500']
          ].map(([label, val, color]) => (
            <div key={label}>
              <div className="flex justify-between mb-0.5 text-slate-200">
                <span>{label}</span>
                <span>{val}</span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full ${color} rounded-full transition-all duration-300`} style={{ width: `${val}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {[
            ['autos', '🛺 AUTOS'],
            ['drivers', '🕶️ DRIVERS'],
            ['slogans', '🪧 SLOGAN']
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                tab === k ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {tab === 'autos' && (
          <div className="grid gap-1.5">
            {GAME_DATA.AUTO_CATALOG.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  soundEngine.playPickup(false);
                  onSelectAuto(a.id);
                }}
                className={`text-left px-3 py-2 rounded-xl border transition ${
                  autoId === a.id ? 'bg-gradient-to-r from-orange-500 to-rose-500 border-amber-300' : 'bg-white/5 hover:bg-white/10 border-white/10'
                }`}
              >
                <div className="font-bold text-xs flex justify-between">
                  <span>{a.name}</span>
                  <span className="text-[9px] text-amber-200">{a.plate}</span>
                </div>
                <div className="text-[10px] opacity-85">{a.tag}</div>
              </button>
            ))}
          </div>
        )}

        {tab === 'drivers' && (
          <div className="grid gap-1.5">
            {GAME_DATA.DRIVER_CATALOG.map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  soundEngine.playPickup(false);
                  onSelectDriver(d.id);
                }}
                className={`text-left px-3 py-2 rounded-xl border transition ${
                  driverId === d.id ? 'bg-gradient-to-r from-emerald-600 to-teal-500 border-amber-300' : 'bg-white/5 hover:bg-white/10 border-white/10'
                }`}
              >
                <div className="font-bold text-xs flex justify-between">
                  <span>{d.name}</span>
                  <span className="text-[9px] text-amber-200">{d.perk}</span>
                </div>
                <div className="text-[10px] opacity-85">{d.bio}</div>
              </button>
            ))}
          </div>
        )}

        {tab === 'slogans' && (
          <div className="grid gap-1.5">
            <div className="bg-slate-900/90 border border-white/15 rounded-xl p-2 mb-1">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                Custom Rear Bumper Slogan
              </label>
              <input
                type="text"
                maxLength={24}
                value={slogan}
                onChange={(e) => onSelectSlogan(e.target.value.toUpperCase())}
                placeholder="TYPE YOUR SLOGAN..."
                className="w-full bg-slate-950 border border-amber-400/50 rounded-lg px-2.5 py-1.5 text-xs font-bold text-amber-200 uppercase outline-none focus:border-amber-300"
              />
            </div>
            {GAME_DATA.SLOGANS.map((s) => (
              <button
                key={s}
                onClick={() => {
                  soundEngine.playPickup(false);
                  onSelectSlogan(s);
                }}
                className={`text-left px-3 py-2.5 rounded-xl border font-comic text-xl tracking-wider transition ${
                  slogan === s ? 'bg-amber-400 text-slate-950 border-white' : 'bg-white/5 hover:bg-white/10 border-white/10 text-amber-200'
                }`}
              >
                "{s}"
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 9. STUDIODRAWER COMPONENT
// ============================================================================
function StudioDrawer({
  open,
  dprSetting,
  renderStyle,
  timeOfDay,
  bloomEnabled,
  cameraMode,
  onSetDpr,
  onSetStyle,
  onSetTime,
  onToggleBloom,
  onSetCamera,
  onTeleport,
  onClose
}) {
  if (!open) return null;
  return (
    <div className="fixed top-14 right-3 z-30 w-[290px] max-h-[calc(100vh-140px)] overflow-y-auto bg-slate-950/92 backdrop-blur-xl border border-white/15 rounded-2xl p-3.5 text-white shadow-2xl">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Graphics & Scenic Studio
        </span>
        <button onClick={onClose} className="text-slate-400 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mb-3">
        <div className="text-[10px] font-bold uppercase text-pink-300 mb-1">Render Pipeline</div>
        <div className="grid grid-cols-3 gap-1">
          {[
            ['comic', 'Comic HD'],
            ['pbr', 'Cinematic'],
            ['cyber', 'Cyber']
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => onSetStyle(k)}
              className={`py-1.5 rounded-xl text-[10px] font-bold border ${
                renderStyle === k ? 'bg-orange-500 border-amber-300' : 'bg-white/10 border-white/10'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3">
        <div className="flex justify-between items-center mb-1">
          <span className="text-[10px] font-bold uppercase text-cyan-300">Upscale Quality</span>
          <button
            onClick={onToggleBloom}
            className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold border ${
              bloomEnabled ? 'bg-emerald-500 text-slate-950 border-emerald-300' : 'bg-slate-800 text-slate-400 border-slate-600'
            }`}
          >
            BLOOM: {bloomEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 1.5, 2].map((v) => (
            <button
              key={v}
              onClick={() => onSetDpr(v)}
              className={`py-1 rounded-xl text-[11px] font-bold border ${
                dprSetting === v ? 'bg-orange-500 border-amber-300' : 'bg-white/10 border-white/10'
              }`}
            >
              {v === 1 ? '1.0x' : v === 1.5 ? '1.5x HD' : '2.0x Ultra'}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3">
        <div className="text-[10px] font-bold uppercase text-amber-300 mb-1">Sky & Lighting</div>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            ['golden', 'Golden'],
            ['night', 'Neon Night'],
            ['morning', 'Morning']
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => onSetTime(k)}
              className={`py-1 rounded-xl text-[10px] font-bold border ${
                timeOfDay === k ? 'bg-orange-500 border-amber-300' : 'bg-white/10 border-white/10'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3">
        <div className="text-[10px] font-bold uppercase text-sky-300 mb-1">Camera Perspective (C)</div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            ['scenic', '🌅 Scenic Side View'],
            ['chase', '🎥 Panoramic Chase'],
            ['low', '🔥 Low Hero'],
            ['cockpit', '🛺 Handlebar'],
            ['orbit', '🌐 360° Free Orbit']
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => onSetCamera(k)}
              className={`py-1.5 px-2 rounded-xl text-[10px] font-bold border ${
                cameraMode === k ? 'bg-orange-500 border-amber-300' : 'bg-white/10 border-white/10'
              } ${k === 'orbit' ? 'col-span-2' : ''}`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="text-[10px] font-bold uppercase text-emerald-300 mb-1.5">Instant Zone Teleport</div>
        <div className="grid grid-cols-2 gap-1.5">
          {GAME_DATA.LUCKNOW_ZONES.map((z) => (
            <button
              key={z.id}
              onClick={() => onTeleport(z.id)}
              className="bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl px-2 py-1.5 text-[10px] font-bold text-left truncate"
            >
              📍 {z.short}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 10. MAIN APP COMPONENT
// ============================================================================
export default function App() {
  const [paused, setPaused] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [mode, setMode] = useState<'race' | 'yatra'>('race');
  const [cruiseAssist, setCruiseAssist] = useState(true);
  const [renderStyle, setRenderStyle] = useState('comic');
  const [timeOfDay, setTimeOfDay] = useState('golden');
  const [dprSetting, setDprSetting] = useState(1.5);
  const [bloomEnabled, setBloomEnabled] = useState(true);
  const [cameraMode, setCameraMode] = useState('scenic'); // Default to Panoramic Scenic Side-Quarter View!
  const [autoId, setAutoId] = useState('lucknow_cng');
  const [driverId, setDriverId] = useState('raju');
  const [slogan, setSlogan] = useState('HORN OK PLEASE');
  const [muted, setMuted] = useState(false);
  const [activeZone, setActiveZone] = useState(0);
  const [callouts, setCallouts] = useState<Array<{ id: number; text: string; subtext: string; variant: string }>>([]);
  const [highScore, setHighScore] = useState(() => {
    try {
      return Number(localStorage.getItem('autowala_lucknow_best') || 0);
    } catch {
      return 0;
    }
  });
  const [telemetry, setTelemetry] = useState({
    score: 0,
    combo: 1,
    koCount: 0,
    overtakes: 0,
    speedKmh: 76,
    nitro: 100,
    boosting: false,
    progress: 0,
    rivalDots: [] as number[],
    nearbyTarget: null as { name: string; side: string } | null
  });

  const savedBestRef = useRef(highScore);
  useEffect(() => {
    if (telemetry.score > highScore) {
      setHighScore(telemetry.score);
      if (paused || telemetry.score - savedBestRef.current >= 100) {
        savedBestRef.current = telemetry.score;
        try {
          localStorage.setItem('autowala_lucknow_best', String(telemetry.score));
        } catch {}
      }
    }
  }, [telemetry.score, highScore, paused]);

  const actionRef = useRef<any>(null);
  const calloutTimersRef = useRef<number[]>([]);

  useEffect(() => {
    soundEngine.setPaused(paused);
    if (paused || garageOpen) actionRef.current?.clearKeys();
  }, [paused, garageOpen]);

  useEffect(() => {
    return () => {
      calloutTimersRef.current.forEach((id) => window.clearTimeout(id));
      calloutTimersRef.current = [];
    };
  }, []);

  const pushCallout = useCallback((text: string, subtext = '', variant = 'gold') => {
    const id = Date.now() + Math.random();
    setCallouts((prev) => [...prev.slice(-2), { id, text, subtext, variant }]);
    const tid = window.setTimeout(() => {
      setCallouts((prev) => prev.filter((c) => c.id !== id));
    }, 1850);
    calloutTimersRef.current.push(tid);
  }, []);

  const cycleCamera = useCallback(() => {
    setCameraMode((c) =>
      c === 'scenic' ? 'chase' : c === 'chase' ? 'low' : c === 'low' ? 'cockpit' : c === 'cockpit' ? 'orbit' : 'scenic'
    );
  }, []);

  useEffect(() => {
    pushCallout('MUSKURAIYE!', 'SCENIC LUCKNOW v4.0 READY', 'gold');
  }, [pushCallout]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (k === 'p' || e.key === 'Escape') {
        if (e.repeat) return;
        if (garageOpen) setGarageOpen(false);
        else setPaused((p) => !p);
        return;
      }
      if (paused || garageOpen) return;
      if (k === 'a' || e.key === 'ArrowLeft') actionRef.current?.setKey('left', true);
      if (k === 'd' || e.key === 'ArrowRight') actionRef.current?.setKey('right', true);
      if (k === 'w' || e.key === 'ArrowUp') actionRef.current?.setKey('up', true);
      if (k === 's' || e.key === 'ArrowDown') actionRef.current?.setKey('down', true);
      if (e.key === 'Shift') actionRef.current?.setKey('boost', true);
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) actionRef.current?.jump();
      }
      if (!e.repeat) {
        if (k === 'q' || k === 'j') actionRef.current?.attack(-1);
        if (k === 'e' || k === 'k') actionRef.current?.attack(1);
        if (k === 'f') actionRef.current?.attack(0);
        if (k === 'h') actionRef.current?.horn();
        if (k === 'c' || k === 'v') cycleCamera();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || e.key === 'ArrowLeft') actionRef.current?.setKey('left', false);
      if (k === 'd' || e.key === 'ArrowRight') actionRef.current?.setKey('right', false);
      if (k === 'w' || e.key === 'ArrowUp') actionRef.current?.setKey('up', false);
      if (k === 's' || e.key === 'ArrowDown') actionRef.current?.setKey('down', false);
      if (e.key === 'Shift') actionRef.current?.setKey('boost', false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [paused, garageOpen, cycleCamera]);

  const handleToggleMode = useCallback(() => {
    setMode((m) => {
      const next = m === 'race' ? 'yatra' : 'race';
      if (next === 'yatra') {
        setCameraMode('orbit');
        pushCallout('YATRA MODE!', '360° ORBIT & SCENIC CRUISE', 'cyan');
      } else {
        setCameraMode((c) => (c === 'orbit' ? 'scenic' : c));
        pushCallout('RACE MODE!', 'FULL THROTTLE LUCKNOW!', 'gold');
      }
      return next;
    });
  }, [pushCallout]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 select-none">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bangers&family=Space+Grotesk:wght@600;700;800&display=swap');
        body { font-family: 'Space Grotesk', sans-serif; }
        .font-comic { font-family: 'Bangers', cursive; letter-spacing: 0.06em; }
        .comic-box { border: 2.5px solid #11131a; box-shadow: 4px 4px 0px #11131a; }
        .comic-pill { border: 2px solid #11131a; box-shadow: 3px 3px 0px #11131a; }
        .comic-callout {
          border: 3px solid #11131a;
          box-shadow: 5px 5px 0px #11131a;
          animation: popIn 0.28s cubic-bezier(0.18, 1.35, 0.45, 1) forwards,
                     fadeOut 0.35s ease-in 1.48s forwards;
        }
        .variant-gold { background: linear-gradient(135deg, #fff066, #ffb703); color: #11131a; }
        .variant-pink { background: linear-gradient(135deg, #ff5ea8, #ff2e7e); color: #ffffff; text-shadow: 2px 2px 0 #11131a; }
        .variant-cyan { background: linear-gradient(135deg, #4df3ff, #00b4d8); color: #11131a; }
        .variant-lime { background: linear-gradient(135deg, #a3ff57, #2ec400); color: #11131a; }
        @keyframes popIn {
          0% { opacity: 0; transform: scale(0.4) rotate(8deg); }
          100% { opacity: 1; transform: scale(1) rotate(-2deg); }
        }
        @keyframes fadeOut {
          0% { opacity: 1; transform: scale(1) rotate(-2deg); }
          100% { opacity: 0; transform: scale(0.9) translateY(-6px); }
        }
      `}</style>

      <Scene3D
        paused={paused}
        garageOpen={garageOpen}
        mode={mode}
        cruiseAssist={cruiseAssist}
        renderStyle={renderStyle}
        timeOfDay={timeOfDay}
        dprSetting={dprSetting}
        bloomEnabled={bloomEnabled}
        cameraMode={cameraMode}
        autoId={autoId}
        driverId={driverId}
        slogan={slogan}
        actionRef={actionRef}
        onTelemetry={setTelemetry}
        onZoneChange={(z: number, announce = true) => {
          setActiveZone(z);
          if (announce) pushCallout(GAME_DATA.LUCKNOW_ZONES[z].short.toUpperCase(), 'ENTERING AREA', 'cyan');
        }}
        onCallout={pushCallout}
      />

      {!garageOpen && (
        <HudOverlay
          telemetry={telemetry}
          activeZone={activeZone}
          mode={mode}
          cruiseAssist={cruiseAssist}
          cameraMode={cameraMode}
          muted={muted}
          callouts={callouts}
          onToggleMode={handleToggleMode}
          onToggleCruise={() => setCruiseAssist((c) => !c)}
          onCycleCamera={cycleCamera}
          onOpenGarage={() => {
            setStudioOpen(false);
            setPaused(false);
            setGarageOpen(true);
          }}
          onToggleStudio={() => setStudioOpen((s) => !s)}
          onToggleMute={() => {
            setMuted((m) => {
              soundEngine.setMuted(!m);
              return !m;
            });
          }}
          onPause={() => setPaused((p) => !p)}
        />
      )}

      {!paused && !garageOpen && (
        <ErgonomicConsole
          actionRef={actionRef}
          nearbyTarget={telemetry.nearbyTarget}
          cameraMode={cameraMode}
          onCycleCamera={cycleCamera}
        />
      )}

      <StudioDrawer
        open={studioOpen && !garageOpen}
        dprSetting={dprSetting}
        renderStyle={renderStyle}
        timeOfDay={timeOfDay}
        bloomEnabled={bloomEnabled}
        cameraMode={cameraMode}
        onSetDpr={setDprSetting}
        onSetStyle={setRenderStyle}
        onSetTime={setTimeOfDay}
        onToggleBloom={() => setBloomEnabled((b) => !b)}
        onSetCamera={setCameraMode}
        onTeleport={(idx) => actionRef.current?.teleport(idx)}
        onClose={() => setStudioOpen(false)}
      />

      <PauseModal
        open={paused}
        mode={mode}
        score={telemetry.score}
        highScore={highScore}
        koCount={telemetry.koCount}
        onResume={() => setPaused(false)}
        onOpenGarage={() => {
          setPaused(false);
          setGarageOpen(true);
        }}
        onSwitchMode={() => {
          handleToggleMode();
          setPaused(false);
        }}
        onRestart={() => {
          actionRef.current?.restart();
          setPaused(false);
        }}
      />

      <GarageStudio
        open={garageOpen}
        autoId={autoId}
        driverId={driverId}
        slogan={slogan}
        onSelectAuto={setAutoId}
        onSelectDriver={setDriverId}
        onSelectSlogan={setSlogan}
        onClose={() => setGarageOpen(false)}
      />
    </div>
  );
}