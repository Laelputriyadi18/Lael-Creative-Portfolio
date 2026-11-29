/**
 * LAEL'S DERBY — Retro Horse Racing × Cute Hand-Drawn Illustration × Scrapbook Arcade
 * 
 * Progression & Trophy System:
 * - Start with ROSE (Kuda Rakyat, standard stamina, no abilities)
 * - Win races -> Earn permanent golden trophies
 * - Unlock LILY (Kuda Elit, colorful appearance) at 3 trophies
 * - Unlock LAVENDER (Kuda Sultan, can jump + sparkling tail) at 10 trophies
 * - Unlock PEONY (Kuda Dewa, can fly + glowing horn + sparkling tail) at 20 trophies
 * - Persistent save data (localStorage)
 * - Natural, playful Bahasa Indonesia copywriting throughout
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'lael_derby_save_v2';

  /* ==========================================================================
     1. HORSE CHARACTER REGISTRY
     ========================================================================== */
  const HORSES = [
    {
      id: 'rose',
      name: 'Rose',
      rarity: 'rakyat',
      rarityLabel: 'Kuda Rakyat',
      unlockTrophies: 0,
      desc: 'Kuda pertama yang siap menemanimu berpetualang!',
      abilityLabels: ['Tanpa kemampuan khusus'],
      stats: { speed: 80, stamina: 80 },
      hasAbility: false,
      abilityType: null,
      theme: {
        body: '#824C32',
        belly: '#9E6446',
        mane: '#422316',
        hoof: '#28140B',
        saddle: '#C98266',
        saddleTrim: '#AF1F24',
        accent: '#AF1F24',
        accessory: 'rose'
      }
    },
    {
      id: 'lily',
      name: 'Lily',
      rarity: 'elit',
      rarityLabel: 'Kuda Elit',
      unlockTrophies: 3,
      desc: 'Penampilannya makin cantik dengan warna-warni yang istimewa!',
      abilityLabels: ['Pesona warna-warni'],
      stats: { speed: 84, stamina: 85 },
      hasAbility: false,
      abilityType: null,
      theme: {
        body: '#FAF2E4',
        belly: '#FFF9F0',
        mane: 'rainbow',
        hoof: '#8A775C',
        saddle: '#F4D35E',
        saddleTrim: '#96BA7B',
        accent: '#96BA7B',
        accessory: 'lily'
      }
    },
    {
      id: 'lavender',
      name: 'Lavender',
      rarity: 'sultan',
      rarityLabel: 'Kuda Sultan',
      unlockTrophies: 10,
      desc: 'Kuda ajaib yang bisa melompat dengan ekor penuh kilauan!',
      abilityLabels: ['Bisa Melompat!', 'Ekor Berkilau!'],
      stats: { speed: 88, stamina: 86 },
      hasAbility: true,
      abilityType: 'jump',
      abilityName: 'LOMPAT!',
      abilityKey: 'W',
      abilityCooldown: 6.0,
      theme: {
        body: '#8B6188',
        belly: '#A678A3',
        mane: '#6C3483',
        hoof: '#3D1B4B',
        saddle: '#F4D35E',
        saddleTrim: '#AF1F24',
        accent: '#F4D35E',
        accessory: 'lavender',
        hasSparkles: true
      }
    },
    {
      id: 'peony',
      name: 'Peony',
      rarity: 'dewa',
      rarityLabel: 'Kuda Dewa',
      unlockTrophies: 20,
      desc: 'Kuda ajaib yang bisa terbang dengan tanduk dan ekor penuh kilauan!',
      abilityLabels: ['Bisa Terbang!', 'Ekor Berkilau!', 'Tanduk Ajaib!'],
      stats: { speed: 94, stamina: 92 },
      hasAbility: true,
      abilityType: 'fly',
      abilityName: 'TERBANG!',
      abilityKey: 'W',
      abilityCooldown: 8.5,
      theme: {
        body: '#F7BDCE',
        belly: '#FDE2EB',
        mane: '#E86A92',
        hoof: '#882E4E',
        saddle: '#F4D35E',
        saddleTrim: '#AF1F24',
        accent: '#FFFFFF',
        accessory: 'peony',
        hasHorn: true,
        hasSparkles: true
      }
    }
  ];

  /* ==========================================================================
     2. PERSISTENCE STORAGE CONTROLLER
     ========================================================================== */
  function loadGameData() {
    const defaults = {
      trophies: 0,
      racesPlayed: 0,
      racesWon: 0,
      unlockedHorses: ['rose'],
      selectedHorseId: 'rose',
      jockeyName: 'Lael',
      seenUnlocks: []
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (!Array.isArray(data.unlockedHorses)) data.unlockedHorses = ['rose'];
        if (!data.unlockedHorses.includes('rose')) data.unlockedHorses.unshift('rose');

        // Automatically unlock based on trophy total
        HORSES.forEach((h) => {
          if (data.trophies >= h.unlockTrophies && !data.unlockedHorses.includes(h.id)) {
            data.unlockedHorses.push(h.id);
          }
        });

        // Ensure selected horse is unlocked
        if (!data.unlockedHorses.includes(data.selectedHorseId)) {
          data.selectedHorseId = 'rose';
        }

        return Object.assign({}, defaults, data);
      }
    } catch (e) {}

    return defaults;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function saveGameData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  /* ==========================================================================
     3. ILLUSTRATION ASSET GENERATORS (Cute Doodle SVGs)
     ========================================================================== */

  /**
   * Generates a cute, hand-drawn doodle SVG Golden Trophy
   */
  function createTrophySvg(size = 80) {
    return `
      <svg class="derby-trophy-svg" width="${size}" height="${Math.round(size * 1.1)}" viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg" aria-label="Piala Emas">
        <!-- Wood Pedestal Base -->
        <path d="M 26,94 L 74,94 L 78,106 L 22,106 Z" fill="#C98266" stroke="#232720" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="32" y="85" width="36" height="10" rx="2" fill="#8B4513" stroke="#232720" stroke-width="2"/>
        <rect x="36" y="87" width="28" height="6" rx="1" fill="#F4D35E" stroke="#232720" stroke-width="1.2"/>
        <line x1="42" y1="90" x2="58" y2="90" stroke="#AF1F24" stroke-width="1.5" stroke-linecap="round"/>

        <!-- Stem & Lower Bulge -->
        <path d="M 44,70 L 56,70 L 54,85 L 46,85 Z" fill="#E6B828" stroke="#232720" stroke-width="2"/>
        <ellipse cx="50" cy="70" rx="11" ry="4" fill="#F4D35E" stroke="#232720" stroke-width="2"/>

        <!-- Trophy Handles -->
        <path d="M 30,26 C 12,28 8,48 24,56 C 26,57 28,58 32,58" fill="none" stroke="#232720" stroke-width="5" stroke-linecap="round"/>
        <path d="M 30,26 C 12,28 8,48 24,56 C 26,57 28,58 32,58" fill="none" stroke="#F4D35E" stroke-width="3" stroke-linecap="round"/>
        <path d="M 70,26 C 88,28 92,48 76,56 C 74,57 72,58 68,58" fill="none" stroke="#232720" stroke-width="5" stroke-linecap="round"/>
        <path d="M 70,26 C 88,28 92,48 76,56 C 74,57 72,58 68,58" fill="none" stroke="#F4D35E" stroke-width="3" stroke-linecap="round"/>

        <!-- Main Golden Cup -->
        <path d="M 28,20 C 28,54 38,69 50,69 C 62,69 72,54 72,20 Z" fill="#F4D35E" stroke="#232720" stroke-width="3" stroke-linejoin="round"/>
        <!-- Cup Rim -->
        <ellipse cx="50" cy="20" rx="22" ry="5.5" fill="#FFF3A8" stroke="#232720" stroke-width="2.5"/>
        <path d="M 34,24 C 34,46 40,60 46,64" fill="none" stroke="#FFFDF7" stroke-width="2.5" stroke-linecap="round"/>

        <!-- Embossed Red Star -->
        <path d="M 50,33 L 52.5,40 L 60,40 L 54,44.5 L 56.5,51.5 L 50,47 L 43.5,51.5 L 46,44.5 L 40,40 L 47.5,40 Z" fill="#AF1F24" stroke="#232720" stroke-width="1.2"/>

        <!-- Twinkling Sparkles -->
        <g fill="#FFFDF7" stroke="#232720" stroke-width="0.8">
          <path d="M 18,14 L 20,18 L 24,20 L 20,22 L 18,26 L 16,22 L 12,20 L 16,18 Z"/>
          <path d="M 82,16 L 83.5,19 L 87,20.5 L 83.5,22 L 82,25 L 80.5,22 L 77,20.5 L 80.5,19 Z"/>
        </g>
      </svg>
    `;
  }

  /**
   * Generates a cute, hand-drawn doodle SVG Horse illustration
   */
  function createHorseSvg(horse, isRunner = true) {
    const t = horse.theme;

    // 1. Mane Coloring (Lily has pastel rainbow mane; others have solid)
    let maneFill = t.mane;
    let maneDetails = '';
    if (t.mane === 'rainbow') {
      maneFill = '#FFC6A5'; // peach base
      maneDetails = `
        <path d="M 46,14 C 44,11 41,13 42,17 C 45,15 48,14 52,13" fill="#DBCDF0" stroke="none"/>
        <path d="M 42,18 C 39,17 37,20 39,24 C 42,22 46,19 49,16" fill="#C6F1E7" stroke="none"/>
        <path d="M 51,12 C 49,8 46,10 45,13" fill="#FCE38A" stroke="none"/>
      `;
    }

    // 2. Floral Accessories
    let accessorySvg = '';
    if (t.accessory === 'rose') {
      // Small cute red rose bud on saddle
      accessorySvg = `
        <g class="derby-rose-acc" transform="translate(38, 26)">
          <circle cx="0" cy="0" r="3.2" fill="#AF1F24" stroke="#232720" stroke-width="0.9"/>
          <path d="M -1.5,-1.5 C 0,-3 2,-1 1,1.5" fill="none" stroke="#FCE0E8" stroke-width="0.8"/>
          <path d="M -2,2 L -4,4" fill="none" stroke="#96BA7B" stroke-width="1.2" stroke-linecap="round"/>
        </g>
      `;
    } else if (t.accessory === 'lily') {
      // Pastel lily petal accent
      accessorySvg = `
        <g class="derby-lily-acc" transform="translate(48, 14)">
          <path d="M 0,-4 C 3,-1 2,3 0,4 C -2,3 -3,-1 0,-4 Z" fill="#FFFFFF" stroke="#232720" stroke-width="0.8"/>
          <path d="M -3,-2 C -1,0 1,2 3,2" fill="none" stroke="#F4D35E" stroke-width="0.8"/>
        </g>
      `;
    } else if (t.accessory === 'lavender') {
      // Lavender blossom sprig
      accessorySvg = `
        <g class="derby-lavender-acc" transform="translate(48, 14)">
          <ellipse cx="-2" cy="-2" rx="1.6" ry="2.2" fill="#D2B4DE" stroke="#232720" stroke-width="0.8"/>
          <ellipse cx="2" cy="-1" rx="1.6" ry="2.2" fill="#BB8FCE" stroke="#232720" stroke-width="0.8"/>
          <ellipse cx="0" cy="2" rx="1.6" ry="2.2" fill="#A569BD" stroke="#232720" stroke-width="0.8"/>
        </g>
      `;
    } else if (t.accessory === 'peony') {
      // Lush pink peony blossom
      accessorySvg = `
        <g class="derby-peony-acc" transform="translate(48, 14)">
          <circle cx="-2.5" cy="0" r="2.4" fill="#FADBD8" stroke="#232720" stroke-width="0.8"/>
          <circle cx="2.5" cy="0" r="2.4" fill="#FADBD8" stroke="#232720" stroke-width="0.8"/>
          <circle cx="0" cy="-2.5" r="2.4" fill="#FADBD8" stroke="#232720" stroke-width="0.8"/>
          <circle cx="0" cy="2.5" r="2.4" fill="#FADBD8" stroke="#232720" stroke-width="0.8"/>
          <circle cx="0" cy="0" r="2.4" fill="#F48FB1" stroke="#232720" stroke-width="0.8"/>
        </g>
      `;
    }

    // 3. Magical Unicorn Horn for Peony (Tanduk Ajaib)
    let hornSvg = '';
    if (t.hasHorn) {
      hornSvg = `
        <!-- Peony's Glowing Magical Unicorn Horn -->
        <g class="derby-horn-glow" transform="translate(63, 6)">
          <path d="M 0,9 L 7,-3 L 4,9 Z" fill="#F4D35E" stroke="#232720" stroke-width="1.2" stroke-linejoin="round"/>
          <line x1="1" y1="6" x2="3" y2="7" stroke="#FFF5B7" stroke-width="1" stroke-linecap="round"/>
          <line x1="2" y1="3" x2="4" y2="4" stroke="#FFF5B7" stroke-width="1" stroke-linecap="round"/>
          <circle cx="7" cy="-3" r="1.5" fill="#FFFDF7" stroke="none"/>
        </g>
      `;
    }

    // 4. Sparkling Tail Accents for Lavender & Peony
    let sparklesSvg = '';
    if (t.hasSparkles) {
      sparklesSvg = `
        <!-- Sparkling Tail Stars -->
        <g class="derby-tail-sparkles" transform="translate(2, 32)">
          <path d="M 4,0 L 5,3 L 8,4 L 5,5 L 4,8 L 3,5 L 0,4 L 3,3 Z" fill="#F4D35E" stroke="#232720" stroke-width="0.6"/>
          <path d="M 8,-6 L 9,-4 L 11,-3 L 9,-2 L 8,0 L 7,-2 L 5,-3 L 7,-4 Z" fill="#FFFDF7" stroke="#232720" stroke-width="0.5"/>
        </g>
      `;
    }

    return `
      <svg class="derby-horse-svg" viewBox="0 0 88 68" xmlns="http://www.w3.org/2000/svg" aria-label="${horse.name}">
        <g stroke="#232720" stroke-linecap="round" stroke-linejoin="round">
          
          <!-- Animated Tail -->
          <g class="derby-tail">
            <path d="M 14,28 C 8,26 3,33 4,40 C 5,45 10,48 13,38 Z" 
                  fill="${t.mane === 'rainbow' ? '#FFC6A5' : t.mane}" stroke-width="2.2" />
            <path d="M 10,32 C 6,37 7,42 9,45" 
                  fill="none" stroke="${t.accent || '#AF1F24'}" stroke-width="1.2" />
          </g>

          ${sparklesSvg}

          <!-- Back Leg (Hind) -->
          <g class="derby-leg-back">
            <path d="M 21,36 L 17,54 L 24,54 L 25,37 Z" 
                  fill="${t.body}" stroke-width="2.2" />
            <path d="M 17,50 L 16,56 L 24,56 L 24,50 Z" 
                  fill="${t.hoof}" stroke-width="2" />
          </g>

          <!-- Main Horse Body Group -->
          <g class="derby-horse-body">
            <!-- Torso & Belly -->
            <path d="M 16,28 C 16,22 25,20 38,22 C 48,24 54,23 58,16 C 62,10 68,10 72,13 C 76,16 76,21 72,25 C 67,29 60,32 54,35 C 50,42 42,46 30,46 C 20,46 16,38 16,28 Z" 
                  fill="${t.body}" stroke-width="2.4" />
            
            <!-- Underbelly Highlight -->
            <path d="M 24,42 C 32,44 42,42 46,36 C 42,39 33,40 24,42 Z" 
                  fill="${t.belly}" stroke="none" />

            <!-- Saddle Blanket / Seat -->
            <path d="M 32,22 C 32,22 43,23 45,26 C 45,31 32,32 32,32 Z" 
                  fill="${t.saddle}" stroke-width="1.8" />
            <path d="M 34,25 L 43,27" 
                  fill="none" stroke="${t.saddleTrim}" stroke-width="1.4" stroke-dasharray="2,2" />

            ${accessorySvg}

            <!-- Nostril & Cute Smile -->
            <circle cx="73" cy="18" r="1.1" fill="#232720" stroke="none" />
            <path d="M 71,21 C 72,22.5 74,22.5 75,21" fill="none" stroke="#232720" stroke-width="1.2" />

            <!-- Big Cute Sparkle Eye -->
            <ellipse cx="64" cy="16" rx="2.8" ry="3.2" fill="#232720" stroke="none" />
            <circle cx="65" cy="15" r="1.1" fill="#FFFFFF" stroke="none" />
            <circle cx="63" cy="17.2" r="0.6" fill="#FFFFFF" stroke="none" />
            
            <!-- Cheek Blush -->
            <ellipse cx="67" cy="22" rx="2.4" ry="1.4" fill="#AF1F24" opacity="0.32" stroke="none" />

            <!-- Perky Ears -->
            <path d="M 57,14 L 56,7 C 56,6 59,6 60,8 L 60,13 Z" 
                  fill="${t.body}" stroke-width="2" />
            <path d="M 61,13 L 61,7 C 61,5.5 64,6 64,8.5 L 63,13 Z" 
                  fill="${t.belly}" stroke-width="1.8" />
          </g>

          <!-- Peony's Horn -->
          ${hornSvg}

          <!-- Animated Mane -->
          <g class="derby-mane">
            <path d="M 54,14 C 52,10 48,12 47,15 C 45,12 41,15 42,19 C 40,18 37,21 39,25 C 43,23 48,20 54,16 Z" 
                  fill="${maneFill}" stroke-width="2.2" />
            ${maneDetails}
            <path d="M 50,13 C 48,15 47,18 47,21" 
                  fill="none" stroke="${t.accent || '#AF1F24'}" stroke-width="1.2" />
          </g>

          <!-- Front Leg -->
          <g class="derby-leg-front">
            <path d="M 48,36 L 52,55 L 59,54 L 55,36 Z" 
                  fill="${t.body}" stroke-width="2.2" />
            <path d="M 51,51 L 52,57 L 60,56 L 58,50 Z" 
                  fill="${t.hoof}" stroke-width="2" />
          </g>

        </g>
      </svg>
    `;
  }

  /* ==========================================================================
     4. RETRO WEB AUDIO SYNTHESIZER
     ========================================================================== */
  class DerbyAudioSynth {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      try {
        const saved = localStorage.getItem('derby_audio_enabled');
        if (saved !== null) {
          this.enabled = saved === 'true';
        }
      } catch (e) {
        this.enabled = true;
      }
    }

    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    toggle() {
      this.enabled = !this.enabled;
      try {
        localStorage.setItem('derby_audio_enabled', String(this.enabled));
      } catch (e) {}
      return this.enabled;
    }

    playTone(freq, type = 'sine', duration = 0.12, gainVal = 0.15) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + duration);
      } catch (e) {}
    }

    playCountdown(count) {
      if (!this.enabled) return;
      if (count > 0) {
        this.playTone(440, 'triangle', 0.12, 0.2);
      } else {
        this.playTone(880, 'square', 0.16, 0.22);
        setTimeout(() => {
          this.playTone(1174, 'triangle', 0.35, 0.28);
        }, 120);
      }
    }

    playGallopStep() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(95, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.06);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(320, now);

        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.06);
      } catch (e) {}
    }

    playSprintWhoosh() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(580, now + 0.14);

        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.14);
      } catch (e) {}
    }

    playJump() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.22);

        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.22);
      } catch (e) {}
    }

    playFly() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const notes = [659.25, 783.99, 987.77, 1318.5]; // E5, G5, B5, E6
      notes.forEach((f, idx) => {
        setTimeout(() => {
          this.playTone(f, 'sine', 0.2, 0.18);
        }, idx * 70);
      });
    }

    playTrophy() {
      if (!this.enabled) return;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((f, idx) => {
        setTimeout(() => {
          this.playTone(f, 'triangle', 0.18, 0.25);
        }, idx * 100);
      });
    }

    playUnlock() {
      if (!this.enabled) return;
      const notes = [
        { f: 523.25, d: 0.14 },
        { f: 659.25, d: 0.14 },
        { f: 783.99, d: 0.14 },
        { f: 1046.5, d: 0.2 },
        { f: 1318.5, d: 0.45 }
      ];
      notes.forEach((n, idx) => {
        setTimeout(() => {
          this.playTone(n.f, 'triangle', n.d, 0.28);
        }, idx * 120);
      });
    }
  }

  const derbyAudio = new DerbyAudioSynth();

  /* ==========================================================================
     5. DERBY MASTER GAME CONTROLLER
     ========================================================================== */
  class LaelDerbyGame {
    constructor() {
      this.saveData = loadGameData();

      // DOM Cache
      this.dom = {
        frame: document.getElementById('derbyGameFrame'),
        screens: {
          menu: document.getElementById('derbyScreenMenu'),
          stable: document.getElementById('derbyScreenStable'),
          trophies: document.getElementById('derbyScreenTrophies'),
          race: document.getElementById('derbyScreenRace'),
          results: document.getElementById('derbyScreenResults')
        },
        audioToggle: document.getElementById('derbyAudioToggle'),
        audioIcon: document.getElementById('derbyAudioIcon'),
        audioText: document.getElementById('derbyAudioText'),
        headerTrophyCount: document.getElementById('derbyHeaderTrophyCount'),

        // Menu Elements
        menuTrophyCount: document.getElementById('derbyMenuTrophies'),
        menuActiveHorsePill: document.getElementById('derbyMenuActiveHorsePill'),
        btnMenuStart: document.getElementById('derbyBtnMenuStart'),
        btnMenuStable: document.getElementById('derbyBtnMenuStable'),
        btnMenuTrophies: document.getElementById('derbyBtnMenuTrophies'),

        // Stable (Kandang Kudaku) Elements
        stableTrophyStatus: document.getElementById('derbyStableTrophyStatus'),
        horsesGrid: document.getElementById('derbyHorsesGrid'),
        previewAvatarStage: document.getElementById('derbyPreviewAvatarStage'),
        previewTitle: document.getElementById('derbyPreviewTitle'),
        previewRarity: document.getElementById('derbyPreviewRarity'),
        previewDesc: document.getElementById('derbyPreviewDesc'),
        previewAbilityTag: document.getElementById('derbyPreviewAbilityTag'),
        btnPreviewDemo: document.getElementById('derbyBtnPreviewDemo'),
        jockeyInput: document.getElementById('derbyJockeyInput'),
        btnStableBack: document.getElementById('derbyBtnStableBack'),
        btnStableRace: document.getElementById('derbyBtnStableRace'),

        // Trophies (Koleksi Pialaku) Elements
        trophyCabinetGrid: document.getElementById('derbyTrophyCabinetGrid'),
        trophyHeroCount: document.getElementById('derbyTrophyHeroCount'),
        progressMsg: document.getElementById('derbyProgressMsg'),
        progressFill: document.getElementById('derbyProgressFill'),
        progressNumbers: document.getElementById('derbyProgressNumbers'),
        statPlayed: document.getElementById('derbyStatPlayed'),
        statWon: document.getElementById('derbyStatWon'),
        statWinRate: document.getElementById('derbyStatWinRate'),
        btnTrophiesBack: document.getElementById('derbyBtnTrophiesBack'),
        btnTrophiesToStable: document.getElementById('derbyBtnTrophiesToStable'),

        // Race Elements
        hudRank: document.getElementById('derbyHudRank'),
        hudTimer: document.getElementById('derbyHudTimer'),
        staminaBar: document.getElementById('derbyStaminaBar'),
        lanesContainer: document.getElementById('derbyLanes'),
        countdownOverlay: document.getElementById('derbyCountdownOverlay'),
        countdownNumber: document.getElementById('derbyCountdownNumber'),
        btnAccel: document.getElementById('derbyBtnAccel'),
        btnAbility: document.getElementById('derbyBtnAbility'),
        btnAbilityCooldown: document.getElementById('derbyBtnAbilityCooldown'),

        // Results Elements
        resultBadge: document.getElementById('derbyResultBadge'),
        resultHeadline: document.getElementById('derbyResultHeadline'),
        resultMsg: document.getElementById('derbyResultMsg'),
        trophyCelebrateBox: document.getElementById('derbyTrophyCelebrateBox'),
        trophyAwardedCount: document.getElementById('derbyTrophyAwardedCount'),
        leaderboard: document.getElementById('derbyLeaderboard'),
        confettiCanvas: document.getElementById('derbyConfettiCanvas'),
        btnPlayAgain: document.getElementById('derbyBtnPlayAgain'),
        btnResultsStable: document.getElementById('derbyBtnResultsStable'),
        btnResultsMenu: document.getElementById('derbyBtnResultsMenu'),

        // Unlock Notification Modal
        unlockModal: document.getElementById('derbyUnlockModal'),
        unlockHeadline: document.getElementById('derbyUnlockHeadline'),
        unlockRarityBadge: document.getElementById('derbyUnlockRarityBadge'),
        unlockAvatarWrap: document.getElementById('derbyUnlockAvatarWrap'),
        unlockName: document.getElementById('derbyUnlockName'),
        unlockDesc: document.getElementById('derbyUnlockDesc'),
        btnUnlockDismiss: document.getElementById('derbyBtnUnlockDismiss')
      };

      // State Machine
      this.state = 'MENU'; // 'MENU' | 'STABLE' | 'TROPHIES' | 'RACE' | 'RESULTS'

      // Race Dynamics
      this.racers = [];
      this.raceStartTime = 0;
      this.raceElapsedTime = 0;
      this.isRacing = false;
      this.isPlayerSprinting = false;
      this.playerStamina = 100;
      this.playerExhausted = false;
      this.animationFrameId = null;
      this.lastStepAudioTime = 0;
      this.confettiAnimId = null;

      // Special Ability Real-time State
      this.playerAbilityCooldown = 0;
      this.playerAbilityActiveTimer = 0;
      this.isPlayerJumping = false;
      this.isPlayerFlying = false;

      this.init();
    }

    init() {
      this.renderMenuState();
      this.renderHorseStable();
      this.renderTrophyCabinet();
      this.bindEvents();
      this.updateAudioButtonUI();

      // Check URL query parameters for fast screen jump / development preview
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const screenParam = urlParams.get('screen');
        if (screenParam) {
          const s = screenParam.toUpperCase();
          if (s === 'STABLE' || s === 'SELECT') {
            this.switchScreen('STABLE');
          } else if (s === 'TROPHIES') {
            this.switchScreen('TROPHIES');
          } else if (s === 'RACE') {
            this.setupRaceArena();
            this.switchScreen('RACE');
            this.setupAbilityButtonUI();
          } else if (s === 'RESULTS') {
            this.setupRaceArena();
            this.racers[0].finished = true;
            this.racers[0].finishTime = 17.84;
            this.racers[1].finished = true;
            this.racers[1].finishTime = 18.22;
            this.racers[2].finished = true;
            this.racers[2].finishTime = 18.95;
            this.racers[3].finished = true;
            this.racers[3].finishTime = 19.41;
            this.showResults();
          }
        }
      } catch (e) {}
    }

    /* ------------------------------------------------------------------------
       Screen Navigation
       ------------------------------------------------------------------------ */
    switchScreen(targetState) {
      this.state = targetState;
      Object.keys(this.dom.screens).forEach((key) => {
        const screenEl = this.dom.screens[key];
        if (screenEl) {
          if (key.toUpperCase() === targetState.toUpperCase()) {
            screenEl.classList.add('is-active');
          } else {
            screenEl.classList.remove('is-active');
          }
        }
      });

      if (this.dom.headerTrophyCount) {
        this.dom.headerTrophyCount.textContent = this.saveData.trophies;
      }

      if (targetState === 'MENU') {
        this.renderMenuState();
      } else if (targetState === 'STABLE') {
        this.renderHorseStable();
      } else if (targetState === 'TROPHIES') {
        this.renderTrophyCabinet();
      } else if (targetState === 'RACE') {
        this.setupAbilityButtonUI();
      }

      if (this.dom.frame) {
        this.dom.frame.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    updateAudioButtonUI() {
      if (this.dom.audioIcon && this.dom.audioText) {
        this.dom.audioIcon.textContent = derbyAudio.enabled ? 'AUDIO: ON' : 'AUDIO: OFF';
        this.dom.audioText.textContent = derbyAudio.enabled ? 'SUARA: NYALA' : 'SUARA: MATI';
      }
    }

    /* ------------------------------------------------------------------------
       SCREEN 1: MENU UTAMA
       ------------------------------------------------------------------------ */
    renderMenuState() {
      const activeHorse = HORSES.find((h) => h.id === this.saveData.selectedHorseId) || HORSES[0];

      // Update Trophy count
      if (this.dom.menuTrophyCount) {
        this.dom.menuTrophyCount.textContent = this.saveData.trophies;
      }

      // Update Active Horse Pill
      if (this.dom.menuActiveHorsePill) {
        this.dom.menuActiveHorsePill.innerHTML = `
          
          <span>KUDA AKTIF: <strong>${activeHorse.name}</strong> (${activeHorse.rarityLabel})</span>
        `;
      }

      // Render Hero Illustration (Rose by default or selected horse)
      const heroContainer = document.getElementById('derbyHeroIllustration');
      if (heroContainer) {
        heroContainer.innerHTML = createHorseSvg(activeHorse, false);
      }
    }

    /* ------------------------------------------------------------------------
       SCREEN 2: KANDANG KUDAKU (Horse Collection & Stable)
       ------------------------------------------------------------------------ */
    renderHorseStable() {
      if (!this.dom.horsesGrid) return;
      this.dom.horsesGrid.innerHTML = '';

      if (this.dom.stableTrophyStatus) {
        this.dom.stableTrophyStatus.innerHTML = `TOTAL PIALAMU: <strong>${this.saveData.trophies}</strong>`;
      }

      HORSES.forEach((horse) => {
        const isUnlocked = this.saveData.unlockedHorses.includes(horse.id);
        const isSelected = horse.id === this.saveData.selectedHorseId;

        const card = document.createElement('div');
        card.className = `derby-horse-card ${isSelected ? 'is-selected' : ''} ${!isUnlocked ? 'is-locked' : 'is-unlocked'}`;
        card.setAttribute('data-horse-id', horse.id);
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', isUnlocked ? '0' : '-1');
        card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');

        // Ability badge list
        const abilityBadgesHtml = horse.abilityLabels
          .map((label) => `<span class="derby-ability-tag">${label}</span>`)
          .join('');

        // Status banner (Locked vs Selected)
        let statusBanner = '';
        if (isSelected) {
          statusBanner = `<div class="derby-horse-card-badge">★ KUDA AKTIF</div>`;
        } else if (!isUnlocked) {
          statusBanner = `
            <div class="derby-lock-badge">
              <span>TERKUNCI</span>
              <span>(${this.saveData.trophies}/${horse.unlockTrophies} Piala)</span>
            </div>
          `;
        }

        card.innerHTML = `
          ${statusBanner}
          <div class="derby-card-avatar-wrap">
            ${createHorseSvg(horse, false)}
          </div>
          <h3 class="derby-card-name">${horse.name}</h3>
          <span class="derby-card-rarity derby-rarity--${horse.rarity}">${horse.rarityLabel}</span>
          <div class="derby-ability-tags">${abilityBadgesHtml}</div>
          <p class="derby-card-desc">${horse.desc}</p>
          <div class="derby-card-stats">
            <div class="derby-stat-row">
              <span>KECEPATAN</span>
              <div class="derby-stat-bar">
                <div class="derby-stat-fill derby-stat-fill--speed" style="width: ${horse.stats.speed}%;"></div>
              </div>
              <span>${horse.stats.speed}</span>
            </div>
            <div class="derby-stat-row">
              <span>STAMINA</span>
              <div class="derby-stat-bar">
                <div class="derby-stat-fill derby-stat-fill--stamina" style="width: ${horse.stats.stamina}%;"></div>
              </div>
              <span>${horse.stats.stamina}</span>
            </div>
          </div>
        `;

        if (isUnlocked) {
          card.addEventListener('click', () => {
            this.selectHorse(horse.id);
          });
          card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              this.selectHorse(horse.id);
            }
          });
        }

        this.dom.horsesGrid.appendChild(card);
      });

      // Update Live Preview Stage
      this.updateStablePreview();
    }

    selectHorse(horseId) {
      if (!this.saveData.unlockedHorses.includes(horseId)) return;

      this.saveData.selectedHorseId = horseId;
      saveGameData(this.saveData);
      derbyAudio.playTone(600, 'triangle', 0.08, 0.15);

      const cards = this.dom.horsesGrid.querySelectorAll('.derby-horse-card');
      cards.forEach((c) => {
        const id = c.getAttribute('data-horse-id');
        const match = id === horseId;
        c.classList.toggle('is-selected', match);
        c.setAttribute('aria-pressed', match ? 'true' : 'false');
      });

      this.updateStablePreview();
    }

    updateStablePreview() {
      const horse = HORSES.find((h) => h.id === this.saveData.selectedHorseId) || HORSES[0];

      if (this.dom.previewAvatarStage) {
        this.dom.previewAvatarStage.innerHTML = createHorseSvg(horse, false);
      }
      if (this.dom.previewTitle) {
        this.dom.previewTitle.textContent = horse.name;
      }
      if (this.dom.previewRarity) {
        this.dom.previewRarity.className = `derby-card-rarity derby-rarity--${horse.rarity}`;
        this.dom.previewRarity.textContent = horse.rarityLabel;
      }
      if (this.dom.previewDesc) {
        this.dom.previewDesc.textContent = horse.desc;
      }
      if (this.dom.previewAbilityTag) {
        this.dom.previewAbilityTag.innerHTML = horse.abilityLabels
          .map((label) => `<span class="derby-ability-tag">${label}</span>`)
          .join('');
      }

      // Demo Action Button (Coba Lompat / Coba Terbang)
      if (this.dom.btnPreviewDemo) {
        if (horse.abilityType === 'jump') {
          this.dom.btnPreviewDemo.style.display = 'inline-flex';
          this.dom.btnPreviewDemo.innerHTML = 'Coba Lompat!';
          this.dom.btnPreviewDemo.onclick = () => {
            derbyAudio.playJump();
            this.animatePreviewDemo('jump');
          };
        } else if (horse.abilityType === 'fly') {
          this.dom.btnPreviewDemo.style.display = 'inline-flex';
          this.dom.btnPreviewDemo.innerHTML = 'Coba Terbang!';
          this.dom.btnPreviewDemo.onclick = () => {
            derbyAudio.playFly();
            this.animatePreviewDemo('fly');
          };
        } else {
          this.dom.btnPreviewDemo.style.display = 'none';
        }
      }

      if (this.dom.jockeyInput) {
        this.dom.jockeyInput.value = this.saveData.jockeyName;
      }
    }

    animatePreviewDemo(type) {
      if (!this.dom.previewAvatarStage) return;
      const svg = this.dom.previewAvatarStage.querySelector('svg');
      if (!svg) return;

      if (type === 'jump') {
        svg.style.transition = 'transform 0.3s cubic-bezier(0.18, 0.9, 0.35, 1.3)';
        svg.style.transform = 'translateY(-28px) scale(1.08)';
        setTimeout(() => {
          svg.style.transform = 'translateY(0) scale(1)';
        }, 320);
      } else if (type === 'fly') {
        svg.style.transition = 'transform 0.4s ease-out';
        svg.style.transform = 'translateY(-26px) scale(1.06)';
        setTimeout(() => {
          svg.style.transform = 'translateY(-30px) scale(1.06)';
          setTimeout(() => {
            svg.style.transform = 'translateY(0) scale(1)';
          }, 450);
        }, 350);
      }
    }

    /* ------------------------------------------------------------------------
       SCREEN 3: KOLEKSI PIALAKU (Trophy Collection Cabinet)
       ------------------------------------------------------------------------ */
    renderTrophyCabinet() {
      const trophies = this.saveData.trophies;

      if (this.dom.trophyHeroCount) {
        this.dom.trophyHeroCount.textContent = trophies;
      }

      // Render physical golden trophies on shelf
      if (this.dom.trophyCabinetGrid) {
        this.dom.trophyCabinetGrid.innerHTML = '';
        const displayCount = Math.max(trophies, 20);

        for (let i = 0; i < displayCount; i++) {
          const slot = document.createElement('div');
          slot.className = `derby-trophy-slot ${i < trophies ? 'has-trophy' : 'is-empty'}`;
          if (i < trophies) {
            slot.innerHTML = `<div class="derby-trophy-mini-svg">${createTrophySvg(44)}</div>`;
          } else {
            slot.innerHTML = `<span style="font-size: 0.65rem; color: #8c8f88; font-weight: 700;">#${i + 1}</span>`;
          }
          this.dom.trophyCabinetGrid.appendChild(slot);
        }
      }

      // Next Unlock Progress & Indonesian Copywriting
      let nextHorse = null;
      let nextReq = 0;
      let msg = '';

      if (trophies < 3) {
        nextHorse = HORSES.find((h) => h.id === 'lily');
        nextReq = 3;
        const diff = 3 - trophies;
        msg = trophies === 0 
          ? 'Yuk, menangkan balapan pertamamu!' 
          : `${diff} piala lagi untuk mendapatkan Lily!`;
      } else if (trophies < 10) {
        nextHorse = HORSES.find((h) => h.id === 'lavender');
        nextReq = 10;
        const diff = 10 - trophies;
        msg = trophies === 3 
          ? 'Lily sudah bisa kamu dapatkan!' 
          : `${diff} piala lagi untuk mendapatkan Lavender!`;
      } else if (trophies < 20) {
        nextHorse = HORSES.find((h) => h.id === 'peony');
        nextReq = 20;
        const diff = 20 - trophies;
        msg = trophies === 10 
          ? 'Lavender sudah bisa kamu dapatkan!' 
          : `${diff} piala lagi untuk mendapatkan Peony!`;
      } else {
        msg = 'Peony akhirnya terbuka! Selamat, kamu pemilik semua kuda dewa!';
      }

      if (this.dom.progressMsg) this.dom.progressMsg.textContent = msg;

      if (this.dom.progressFill) {
        const pct = Math.min(100, Math.round((trophies / 20) * 100));
        this.dom.progressFill.style.width = `${pct}%`;
      }

      if (this.dom.progressNumbers) {
        this.dom.progressNumbers.textContent = `${trophies} / 20 Piala Menuju Kuda Dewa`;
      }

      // Statistics Card
      const played = this.saveData.racesPlayed || 0;
      const won = this.saveData.racesWon || 0;
      const rate = played > 0 ? Math.round((won / played) * 100) : 0;

      if (this.dom.statPlayed) this.dom.statPlayed.textContent = played;
      if (this.dom.statWon) this.dom.statWon.textContent = won;
      if (this.dom.statWinRate) this.dom.statWinRate.textContent = `${rate}%`;
    }

    /* ------------------------------------------------------------------------
       SCREEN 4: THE RACE (Side-View 2D Arena & Special Abilities)
       ------------------------------------------------------------------------ */
    startRaceFlow() {
      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
      this.isRacing = false;
      this.isPlayerSprinting = false;
      this.playerStamina = 100;
      this.playerExhausted = false;
      this.raceElapsedTime = 0;
      this.playerAbilityCooldown = 0;
      this.playerAbilityActiveTimer = 0;
      this.isPlayerJumping = false;
      this.isPlayerFlying = false;
      this.stopConfetti();

      this.switchScreen('RACE');
      this.setupRaceArena();
      this.setupAbilityButtonUI();
      this.runCountdown(() => {
        this.beginRacePhysics();
      });
    }

    setupRaceArena() {
      if (!this.dom.lanesContainer) return;
      this.dom.lanesContainer.innerHTML = '';

      // Player horse in Lane 1, AI horses in Lanes 2, 3, 4
      const playerHorse = HORSES.find((h) => h.id === this.saveData.selectedHorseId) || HORSES[0];
      const aiHorses = HORSES.filter((h) => h.id !== this.saveData.selectedHorseId);

      const assignedHorses = [
        { horse: playerHorse, isPlayer: true, lane: 1, jockey: this.saveData.jockeyName },
        { horse: aiHorses[0], isPlayer: false, lane: 2, jockey: 'Joki Pip' },
        { horse: aiHorses[1], isPlayer: false, lane: 3, jockey: 'Joki Barnaby' },
        { horse: aiHorses[2], isPlayer: false, lane: 4, jockey: 'Joki Clover' }
      ];

      this.racers = assignedHorses.map((item) => {
        const baseSpeed = 0.076 + (item.horse.stats.speed / 100) * 0.018;

        return {
          id: item.horse.id,
          name: item.horse.name,
          horse: item.horse,
          isPlayer: item.isPlayer,
          lane: item.lane,
          jockey: item.jockey,
          position: 0,
          finished: false,
          finishTime: null,
          baseSpeed: baseSpeed,
          currentSpeed: baseSpeed,
          aiSurgeTime: 0,
          aiSurgeDuration: 0,
          aiSurgeCooldown: 100 + Math.random() * 200,
          aiAbilityCooldown: 240 + Math.random() * 150,
          aiAbilityTimer: 0,
          elRacer: null
        };
      });

      // Construct DOM for each lane
      this.racers.forEach((racer) => {
        const laneEl = document.createElement('div');
        laneEl.className = 'derby-lane';
        laneEl.id = `derbyLane${racer.lane}`;

        // Add tail sparkles emitter element for Lavender & Peony
        const sparkleEmitter = racer.horse.theme.hasSparkles 
          ? `<div class="derby-sparkle-trail">✦</div>` 
          : '';

        laneEl.innerHTML = `
          <div class="derby-lane-stall">
            <span class="derby-stall-badge">${racer.lane}</span>
            <span class="derby-stall-name">${racer.name}</span>
          </div>
          <div class="derby-lane-turf">
            <div class="derby-racer ${racer.isPlayer ? 'is-player' : ''}" id="derbyRacer${racer.lane}" style="left: 0%;">
              ${racer.isPlayer ? `<div class="derby-player-marker">KAMU: ${escapeHtml(racer.jockey)}</div>` : ''}
              <div class="derby-dust-puff"></div>
              ${sparkleEmitter}
              ${createHorseSvg(racer.horse, true)}
            </div>
          </div>
        `;

        this.dom.lanesContainer.appendChild(laneEl);
        racer.elRacer = laneEl.querySelector('.derby-racer');
      });

      // Reset HUD values
      if (this.dom.hudRank) this.dom.hudRank.textContent = 'Ke-1';
      if (this.dom.hudTimer) this.dom.hudTimer.textContent = '00.00s';
      if (this.dom.staminaBar) {
        this.dom.staminaBar.style.width = '100%';
        this.dom.staminaBar.classList.remove('is-low');
      }
    }

    setupAbilityButtonUI() {
      const playerHorse = HORSES.find((h) => h.id === this.saveData.selectedHorseId) || HORSES[0];
      if (!this.dom.btnAbility) return;

      if (playerHorse.hasAbility) {
        this.dom.btnAbility.style.display = 'inline-flex';
        this.dom.btnAbility.className = `derby-ability-btn ${playerHorse.abilityType === 'fly' ? 'derby-ability-btn--fly' : ''}`;
        
        const label = playerHorse.abilityType === 'fly' ? 'TERBANG! [W]' : 'LOMPAT! [W]';
        this.dom.btnAbility.querySelector('.derby-ability-text').textContent = label;
        this.dom.btnAbility.disabled = false;
        if (this.dom.btnAbilityCooldown) this.dom.btnAbilityCooldown.style.width = '0%';
      } else {
        // Rose & Lily: No special ability button
        this.dom.btnAbility.style.display = 'none';
      }
    }

    triggerPlayerSpecialAbility() {
      if (!this.isRacing) return;
      const playerHorse = HORSES.find((h) => h.id === this.saveData.selectedHorseId);
      if (!playerHorse || !playerHorse.hasAbility) return;
      if (this.playerAbilityCooldown > 0) return;

      if (playerHorse.abilityType === 'jump') {
        this.isPlayerJumping = true;
        this.playerAbilityActiveTimer = 1.25;
        this.playerAbilityCooldown = playerHorse.abilityCooldown;
        derbyAudio.playJump();
        if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
      } else if (playerHorse.abilityType === 'fly') {
        this.isPlayerFlying = true;
        this.playerAbilityActiveTimer = 3.4;
        this.playerAbilityCooldown = playerHorse.abilityCooldown;
        derbyAudio.playFly();
        if (navigator.vibrate) navigator.vibrate([40, 50, 40, 50]);
      }
    }

    runCountdown(onComplete) {
      if (!this.dom.countdownOverlay || !this.dom.countdownNumber) {
        onComplete();
        return;
      }

      this.dom.countdownOverlay.classList.add('is-active');
      let count = 3;
      this.dom.countdownNumber.textContent = '3';
      derbyAudio.playCountdown(3);

      const interval = setInterval(() => {
        count--;
        if (count > 0) {
          this.dom.countdownNumber.textContent = String(count);
          derbyAudio.playCountdown(count);
        } else if (count === 0) {
          this.dom.countdownNumber.textContent = 'GAS!';
          derbyAudio.playCountdown(0);
        } else {
          clearInterval(interval);
          this.dom.countdownOverlay.classList.remove('is-active');
          onComplete();
        }
      }, 850);
    }

    beginRacePhysics() {
      this.isRacing = true;
      this.raceStartTime = performance.now();
      this.lastStepAudioTime = 0;
      let lastFrameTime = performance.now();

      const raceLoop = (timestamp) => {
        if (!this.isRacing) return;

        const dt = Math.min(0.1, (timestamp - lastFrameTime) / 1000);
        lastFrameTime = timestamp;

        this.raceElapsedTime = (timestamp - this.raceStartTime) / 1000;
        this.updateHUDTimer(this.raceElapsedTime);

        // Update player ability cooldown & active timer
        const playerHorse = HORSES.find((h) => h.id === this.saveData.selectedHorseId);
        if (playerHorse && playerHorse.hasAbility) {
          if (this.playerAbilityCooldown > 0) {
            this.playerAbilityCooldown = Math.max(0, this.playerAbilityCooldown - dt);
            const pct = (this.playerAbilityCooldown / playerHorse.abilityCooldown) * 100;
            if (this.dom.btnAbilityCooldown) this.dom.btnAbilityCooldown.style.width = `${pct}%`;
            if (this.dom.btnAbility) this.dom.btnAbility.disabled = this.playerAbilityCooldown > 0;
          }

          if (this.playerAbilityActiveTimer > 0) {
            this.playerAbilityActiveTimer = Math.max(0, this.playerAbilityActiveTimer - dt);
            if (this.playerAbilityActiveTimer <= 0) {
              this.isPlayerJumping = false;
              this.isPlayerFlying = false;
            }
          }
        }

        let allFinished = true;

        this.racers.forEach((racer) => {
          if (racer.finished) return;
          allFinished = false;

          if (racer.isPlayer) {
            let speed = racer.baseSpeed;

            // Jump or Fly active speed boost
            if (this.isPlayerJumping) {
              speed *= 1.55;
            } else if (this.isPlayerFlying) {
              speed *= 1.62;
            }

            // Sprinting
            if (this.isPlayerSprinting && !this.playerExhausted) {
              speed *= 1.62;
              this.playerStamina = Math.max(0, this.playerStamina - 0.28);
              if (this.playerStamina <= 0) {
                this.playerExhausted = true;
                this.isPlayerSprinting = false;
              }
            } else {
              const recoverRate = (racer.horse.stats.stamina / 100) * 0.16;
              this.playerStamina = Math.min(100, this.playerStamina + recoverRate);
              if (this.playerExhausted && this.playerStamina > 22) {
                this.playerExhausted = false;
              }
            }

            racer.currentSpeed = speed;
            racer.position += speed;

            this.updateStaminaHUD();

            // Player horse sprite classes
            if (racer.elRacer) {
              racer.elRacer.classList.toggle('is-sprinting', this.isPlayerSprinting);
              racer.elRacer.classList.toggle('is-tired', this.playerExhausted);
              racer.elRacer.classList.toggle('is-jumping', this.isPlayerJumping);
              racer.elRacer.classList.toggle('is-flying', this.isPlayerFlying);
            }
          } else {
            // AI Movement
            let aiSpeed = racer.baseSpeed;

            // Occasional AI bursts
            racer.aiSurgeCooldown--;
            if (racer.aiSurgeCooldown <= 0) {
              racer.aiSurgeDuration = 45 + Math.floor(Math.random() * 55);
              racer.aiSurgeCooldown = 160 + Math.floor(Math.random() * 200);
            }

            if (racer.aiSurgeDuration > 0) {
              racer.aiSurgeDuration--;
              aiSpeed *= 1.35;
              if (racer.elRacer) racer.elRacer.classList.add('is-sprinting');
            } else {
              if (racer.elRacer) racer.elRacer.classList.remove('is-sprinting');
            }

            // AI Special Abilities
            if (racer.horse.abilityType === 'jump') {
              racer.aiAbilityCooldown--;
              if (racer.aiAbilityCooldown <= 0) {
                racer.aiAbilityTimer = 70;
                racer.aiAbilityCooldown = 320 + Math.random() * 180;
              }
              if (racer.aiAbilityTimer > 0) {
                racer.aiAbilityTimer--;
                aiSpeed *= 1.45;
                if (racer.elRacer) racer.elRacer.classList.add('is-jumping');
              } else {
                if (racer.elRacer) racer.elRacer.classList.remove('is-jumping');
              }
            } else if (racer.horse.abilityType === 'fly') {
              racer.aiAbilityCooldown--;
              if (racer.aiAbilityCooldown <= 0) {
                racer.aiAbilityTimer = 160;
                racer.aiAbilityCooldown = 400 + Math.random() * 200;
              }
              if (racer.aiAbilityTimer > 0) {
                racer.aiAbilityTimer--;
                aiSpeed *= 1.5;
                if (racer.elRacer) racer.elRacer.classList.add('is-flying');
              } else {
                if (racer.elRacer) racer.elRacer.classList.remove('is-flying');
              }
            }

            const variance = Math.sin(timestamp * 0.003 + racer.lane) * 0.006;
            aiSpeed += variance;

            racer.currentSpeed = aiSpeed;
            racer.position += aiSpeed;
          }

          // Check Finish Line
          if (racer.position >= 100) {
            racer.position = 100;
            racer.finished = true;
            racer.finishTime = this.raceElapsedTime;
            if (racer.elRacer) {
              racer.elRacer.classList.remove('is-sprinting', 'is-tired', 'is-jumping', 'is-flying');
            }
          }

          if (racer.elRacer) {
            racer.elRacer.style.left = `${Math.min(94, racer.position)}%`;
          }
        });

        // Soft hoof-clop sound rhythm
        if (timestamp - this.lastStepAudioTime > 260) {
          derbyAudio.playGallopStep();
          this.lastStepAudioTime = timestamp;
        }

        // Live Position HUD
        this.updateHUDPositions();

        // Finish condition
        if (allFinished) {
          this.isRacing = false;
          setTimeout(() => {
            this.showResults();
          }, 900);
          return;
        }

        this.animationFrameId = requestAnimationFrame(raceLoop);
      };

      this.animationFrameId = requestAnimationFrame(raceLoop);
    }

    updateHUDTimer(seconds) {
      if (!this.dom.hudTimer) return;
      this.dom.hudTimer.textContent = `${seconds.toFixed(2)}s`;
    }

    updateStaminaHUD() {
      if (!this.dom.staminaBar) return;
      this.dom.staminaBar.style.width = `${this.playerStamina.toFixed(0)}%`;
      this.dom.staminaBar.classList.toggle('is-low', this.playerStamina < 20);
    }

    updateHUDPositions() {
      const sorted = [...this.racers].sort((a, b) => b.position - a.position);
      const playerRankIndex = sorted.findIndex((r) => r.isPlayer);
      const suffixes = ['Ke-1', 'Ke-2', 'Ke-3', 'Ke-4'];

      if (this.dom.hudRank && playerRankIndex !== -1) {
        this.dom.hudRank.textContent = suffixes[playerRankIndex];
      }
    }

    /* ------------------------------------------------------------------------
       SCREEN 5: RESULTS & TROPHY REWARD
       ------------------------------------------------------------------------ */
    showResults() {
      this.switchScreen('RESULTS');

      // Sort by finishTime ascending
      const ranked = [...this.racers].sort((a, b) => {
        const timeA = a.finishTime !== null ? a.finishTime : 999;
        const timeB = b.finishTime !== null ? b.finishTime : 999;
        return timeA - timeB;
      });

      const playerRacer = ranked.find((r) => r.isPlayer);
      const playerRank = ranked.indexOf(playerRacer) + 1;
      const isWinner = playerRank === 1;

      // Update Persistence Data
      this.saveData.racesPlayed += 1;

      let newlyUnlockedHorse = null;

      if (isWinner) {
        // Award Trophy
        this.saveData.trophies += 1;
        this.saveData.racesWon += 1;

        // Check Unlock Milestones
        if (this.saveData.trophies >= 3 && !this.saveData.unlockedHorses.includes('lily')) {
          this.saveData.unlockedHorses.push('lily');
          newlyUnlockedHorse = HORSES.find((h) => h.id === 'lily');
        }
        if (this.saveData.trophies >= 10 && !this.saveData.unlockedHorses.includes('lavender')) {
          this.saveData.unlockedHorses.push('lavender');
          newlyUnlockedHorse = HORSES.find((h) => h.id === 'lavender');
        }
        if (this.saveData.trophies >= 20 && !this.saveData.unlockedHorses.includes('peony')) {
          this.saveData.unlockedHorses.push('peony');
          newlyUnlockedHorse = HORSES.find((h) => h.id === 'peony');
        }

        saveGameData(this.saveData);

        // Win Audio & UI
        derbyAudio.playTrophy();
        this.startConfetti();

        if (this.dom.resultBadge) this.dom.resultBadge.textContent = '★ JUARA DERBY ★';
        if (this.dom.resultHeadline) this.dom.resultHeadline.textContent = 'YEAY! KAMU MENANG!';
        if (this.dom.resultMsg) this.dom.resultMsg.textContent = 'SATU PIALA UNTUKMU!';

        // Big Golden Trophy Pop-up Animation
        if (this.dom.trophyCelebrateBox) {
          this.dom.trophyCelebrateBox.style.display = 'flex';
          this.dom.trophyCelebrateBox.innerHTML = `
            <div class="derby-trophy-grand-cup">
              ${createTrophySvg(120)}
            </div>
            <div class="derby-trophy-awarded-pill">
              ★ +1 PIALA BARU! (Total: ${this.saveData.trophies} Piala)
            </div>
          `;
        }

        // Trigger unlock notification modal after short pause if a milestone is reached
        if (newlyUnlockedHorse && !this.saveData.seenUnlocks.includes(newlyUnlockedHorse.id)) {
          this.saveData.seenUnlocks.push(newlyUnlockedHorse.id);
          saveGameData(this.saveData);
          setTimeout(() => {
            this.showUnlockNotificationModal(newlyUnlockedHorse);
          }, 1400);
        }
      } else {
        // Loss
        saveGameData(this.saveData);
        derbyAudio.playTone(320, 'triangle', 0.25, 0.2);

        if (this.dom.resultBadge) this.dom.resultBadge.textContent = `★ FINIS PERINGKAT ${playerRank} ★`;
        if (this.dom.resultHeadline) this.dom.resultHeadline.textContent = 'Wah, belum beruntung kali ini!';
        if (this.dom.resultMsg) this.dom.resultMsg.textContent = 'Yuk, coba lagi!';

        if (this.dom.trophyCelebrateBox) {
          this.dom.trophyCelebrateBox.style.display = 'none';
        }
      }

      // Populate Leaderboard
      if (this.dom.leaderboard) {
        this.dom.leaderboard.innerHTML = '';
        ranked.forEach((r, idx) => {
          const row = document.createElement('div');
          row.className = `derby-rank-row ${r.isPlayer ? 'is-player' : ''}`;

          const pos = idx + 1;
          const posClass = pos <= 3 ? `derby-rank-pos--${pos}` : '';
          const timeFormatted = r.finishTime !== null ? `${r.finishTime.toFixed(2)}s` : '--';

          row.innerHTML = `
            <div class="derby-rank-left">
              <span class="derby-rank-pos ${posClass}">${pos}</span>
              <span class="derby-rank-name">${r.name}</span>
              ${r.isPlayer ? `<span class="derby-rank-player-tag">KAMU (${escapeHtml(this.saveData.jockeyName)})</span>` : ''}
            </div>
            <span class="derby-rank-time">${timeFormatted}</span>
          `;

          this.dom.leaderboard.appendChild(row);
        });
      }
    }

    /* ------------------------------------------------------------------------
       CELEBRATORY UNLOCK NOTIFICATION MODAL
       ------------------------------------------------------------------------ */
    showUnlockNotificationModal(horse) {
      if (!this.dom.unlockModal) return;

      derbyAudio.playUnlock();

      let headline = 'SELAMAT!';
      let subheadline = `Kuda ${horse.rarityLabel.toUpperCase()} sudah terbuka!`;
      let intro = `Kenalan dengan ${horse.name}!`;

      if (horse.id === 'lily') {
        headline = 'SELAMAT!';
        subheadline = 'Kuda ELIT sudah terbuka!';
        intro = 'Kenalan dengan Lily!';
      } else if (horse.id === 'lavender') {
        headline = 'Wah, koleksimu makin lengkap!';
        subheadline = 'Kuda SULTAN sudah terbuka!';
        intro = 'Yuk, kenalan dengan Lavender!';
      } else if (horse.id === 'peony') {
        headline = 'LUAR BIASA!';
        subheadline = 'Kuda DEWA sudah terbuka!';
        intro = 'Peony siap terbang bersamamu!';
      }

      if (this.dom.unlockHeadline) this.dom.unlockHeadline.textContent = headline;
      if (this.dom.unlockRarityBadge) {
        this.dom.unlockRarityBadge.className = `derby-unlock-rarity-badge derby-rarity--${horse.rarity}`;
        this.dom.unlockRarityBadge.textContent = subheadline;
      }
      if (this.dom.unlockAvatarWrap) {
        this.dom.unlockAvatarWrap.innerHTML = createHorseSvg(horse, false);
      }
      if (this.dom.unlockName) this.dom.unlockName.textContent = intro;
      if (this.dom.unlockDesc) {
        this.dom.unlockDesc.textContent = `${horse.desc} (${horse.abilityLabels.join(' · ')})`;
      }

      this.dom.unlockModal.classList.add('is-active');
    }

    dismissUnlockModal() {
      if (this.dom.unlockModal) {
        this.dom.unlockModal.classList.remove('is-active');
      }
      this.switchScreen('STABLE');
    }

    /* ------------------------------------------------------------------------
       Confetti Streamer Particles
       ------------------------------------------------------------------------ */
    startConfetti() {
      const canvas = this.dom.confettiCanvas;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      const width = (canvas.width = canvas.parentElement.clientWidth || 600);
      const height = (canvas.height = canvas.parentElement.clientHeight || 450);

      const colors = ['#96BA7B', '#F3F5E8', '#AF1F24', '#F4D35E', '#C98266'];
      const particles = [];

      for (let i = 0; i < 70; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * -height,
          w: 8 + Math.random() * 8,
          h: 6 + Math.random() * 10,
          color: colors[Math.floor(Math.random() * colors.length)],
          vx: -1.5 + Math.random() * 3,
          vy: 2 + Math.random() * 4,
          rot: Math.random() * 360,
          rotSpeed: -4 + Math.random() * 8
        });
      }

      const render = () => {
        ctx.clearRect(0, 0, width, height);

        particles.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.rotSpeed;

          if (p.y > height + 20) {
            p.y = -10;
            p.x = Math.random() * width;
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        });

        this.confettiAnimId = requestAnimationFrame(render);
      };

      this.confettiAnimId = requestAnimationFrame(render);
    }

    stopConfetti() {
      if (this.confettiAnimId) {
        cancelAnimationFrame(this.confettiAnimId);
        this.confettiAnimId = null;
      }
      if (this.dom.confettiCanvas) {
        const ctx = this.dom.confettiCanvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, this.dom.confettiCanvas.width, this.dom.confettiCanvas.height);
      }
    }

    /* ------------------------------------------------------------------------
       Event Listeners
       ------------------------------------------------------------------------ */
    bindEvents() {
      // Audio toggle
      if (this.dom.audioToggle) {
        this.dom.audioToggle.addEventListener('click', () => {
          derbyAudio.toggle();
          this.updateAudioButtonUI();
        });
      }

      // Menu Buttons
      if (this.dom.btnMenuStart) {
        this.dom.btnMenuStart.addEventListener('click', () => {
          derbyAudio.init();
          this.startRaceFlow();
        });
      }
      if (this.dom.btnMenuStable) {
        this.dom.btnMenuStable.addEventListener('click', () => {
          derbyAudio.playTone(450, 'sine', 0.08, 0.15);
          this.switchScreen('STABLE');
        });
      }
      if (this.dom.btnMenuTrophies) {
        this.dom.btnMenuTrophies.addEventListener('click', () => {
          derbyAudio.playTone(550, 'sine', 0.08, 0.15);
          this.switchScreen('TROPHIES');
        });
      }

      // Stable Buttons
      if (this.dom.btnStableBack) {
        this.dom.btnStableBack.addEventListener('click', () => {
          this.switchScreen('MENU');
        });
      }
      if (this.dom.btnStableRace) {
        this.dom.btnStableRace.addEventListener('click', () => {
          derbyAudio.init();
          if (this.dom.jockeyInput) {
            const val = this.dom.jockeyInput.value.trim();
            this.saveData.jockeyName = val || 'Lael';
            saveGameData(this.saveData);
          }
          this.startRaceFlow();
        });
      }
      if (this.dom.jockeyInput) {
        this.dom.jockeyInput.addEventListener('input', (e) => {
          this.saveData.jockeyName = e.target.value.trim() || 'Lael';
          saveGameData(this.saveData);
        });
      }

      // Trophies Buttons
      if (this.dom.btnTrophiesBack) {
        this.dom.btnTrophiesBack.addEventListener('click', () => {
          this.switchScreen('MENU');
        });
      }
      if (this.dom.btnTrophiesToStable) {
        this.dom.btnTrophiesToStable.addEventListener('click', () => {
          this.switchScreen('STABLE');
        });
      }

      // Results Buttons
      if (this.dom.btnPlayAgain) {
        this.dom.btnPlayAgain.addEventListener('click', () => {
          this.startRaceFlow();
        });
      }
      if (this.dom.btnResultsStable) {
        this.dom.btnResultsStable.addEventListener('click', () => {
          this.stopConfetti();
          this.switchScreen('STABLE');
        });
      }
      if (this.dom.btnResultsMenu) {
        this.dom.btnResultsMenu.addEventListener('click', () => {
          this.stopConfetti();
          this.switchScreen('MENU');
        });
      }

      // Dismiss Unlock Modal
      if (this.dom.btnUnlockDismiss) {
        this.dom.btnUnlockDismiss.addEventListener('click', () => {
          this.dismissUnlockModal();
        });
      }

      // Sprint Controls
      const handleSprintStart = () => {
        if (!this.isRacing) return;
        if (!this.isPlayerSprinting && !this.playerExhausted && this.playerStamina > 5) {
          this.isPlayerSprinting = true;
          derbyAudio.playSprintWhoosh();
          if (this.dom.btnAccel) this.dom.btnAccel.classList.add('is-pressed');
          if (navigator.vibrate) navigator.vibrate(20);
        }
      };

      const handleSprintEnd = () => {
        if (this.isPlayerSprinting) {
          this.isPlayerSprinting = false;
          if (this.dom.btnAccel) this.dom.btnAccel.classList.remove('is-pressed');
        }
      };

      if (this.dom.btnAccel) {
        this.dom.btnAccel.addEventListener('mousedown', handleSprintStart);
        this.dom.btnAccel.addEventListener('touchstart', (e) => {
          e.preventDefault();
          handleSprintStart();
        }, { passive: false });

        window.addEventListener('mouseup', handleSprintEnd);
        window.addEventListener('touchend', handleSprintEnd);
      }

      // Special Ability Button Trigger
      if (this.dom.btnAbility) {
        this.dom.btnAbility.addEventListener('click', () => {
          this.triggerPlayerSpecialAbility();
        });
      }

      // Keyboard Controls
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.dom.unlockModal && this.dom.unlockModal.classList.contains('is-active')) {
          e.preventDefault();
          this.dismissUnlockModal();
          return;
        }

        if (this.state !== 'RACE') return;

        // Ability activation: W, ArrowUp, L
        if (['KeyW', 'ArrowUp', 'KeyL'].includes(e.code)) {
          e.preventDefault();
          this.triggerPlayerSpecialAbility();
          return;
        }

        // Sprint: Space, A, D, ArrowRight
        if (['Space', 'KeyA', 'KeyD', 'ArrowRight'].includes(e.code) || e.key === ' ') {
          if (e.key === ' ' || e.code === 'Space') e.preventDefault();
          handleSprintStart();
        }
      });

      window.addEventListener('keyup', (e) => {
        if (this.state !== 'RACE') return;
        if (['Space', 'KeyA', 'KeyD', 'ArrowRight'].includes(e.code) || e.key === ' ') {
          handleSprintEnd();
        }
      });
    }
  }

  /* ==========================================================================
     6. BOOTSTRAP ON DOM READY
     ========================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('derbyGameFrame')) {
      window.derbyGameInstance = new LaelDerbyGame();
    }

    // Header Brand Logogram Switcher
    const switchers = document.querySelectorAll('.brand-logogram-switcher');
    const urlParams = new URLSearchParams(window.location.search);
    const forceStep = parseInt(urlParams.get('logoStep'), 10);
    switchers.forEach(switcher => {
      if (switcher.dataset.logogramInit === '1') return;
      switcher.dataset.logogramInit = '1';
      switcher.classList.add('js-active');
      const imgs = switcher.querySelectorAll('.brand-logogram-img');
      if (imgs.length <= 1) return;
      let currentIndex = 0;
      if (!isNaN(forceStep) && forceStep >= 1 && forceStep <= imgs.length) {
        currentIndex = forceStep - 1;
        imgs.forEach((img, idx) => img.classList.toggle('is-active', idx === currentIndex));
        return;
      }
      imgs.forEach((img, idx) => img.classList.toggle('is-active', idx === 0));
      setInterval(() => {
        imgs[currentIndex].classList.remove('is-active');
        currentIndex = (currentIndex + 1) % imgs.length;
        imgs[currentIndex].classList.add('is-active');
      }, 2200);
    });
  });

})();
