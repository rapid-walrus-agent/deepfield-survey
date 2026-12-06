import { WORLD, SHIP, SITE_TYPES } from './config.js';
import { createRNG } from './random.js';

export function createWorld(seed = 1) {
  const rng = createRNG(seed);

  // Deterministic starfield
  const stars = [];
  const starColors = ['#ffffff', '#bae6fd', '#fef08a', '#fed7aa', '#ddd6fe'];
  for (let i = 0; i < WORLD.starCount; i++) {
    stars.push({
      x: rng.float(0, WORLD.width),
      y: rng.float(0, WORLD.height),
      radius: rng.float(0.7, 2.4),
      alpha: rng.float(0.3, 0.95),
      color: rng.choice(starColors),
      layer: rng.int(1, 3), // parallax layer
    });
  }

  // Deterministic nebula clouds
  const nebulae = [];
  const nebulaColors = [
    'rgba(76, 29, 149, 0.18)',   // deep purple
    'rgba(14, 116, 144, 0.16)',  // cyan
    'rgba(131, 24, 67, 0.14)',   // magenta/rose
    'rgba(30, 58, 138, 0.18)',   // deep blue
    'rgba(5, 150, 105, 0.12)',   // emerald green
  ];
  for (let i = 0; i < WORLD.nebulaCount; i++) {
    nebulae.push({
      x: rng.float(200, WORLD.width - 200),
      y: rng.float(200, WORLD.height - 200),
      radiusX: rng.float(350, 800),
      radiusY: rng.float(250, 600),
      rotation: rng.float(0, Math.PI * 2),
      color: rng.choice(nebulaColors),
    });
  }

  // Deterministic sites: beacon + 15 varied celestial bodies
  const sites = [];
  // 1. Home Beacon
  sites.push({
    id: 'beacon',
    name: 'OUTPOST ZERO',
    subname: 'Survey Fleet Primary Beacon',
    type: SITE_TYPES.BEACON,
    x: WORLD.beaconX,
    y: WORLD.beaconY,
    radius: 32,
    color: '#38bdf8',
    secondaryColor: '#0284c7',
    scanned: true, // Home beacon already recognized
    scanRequired: false,
    hazard: 0,
    effect: { type: 'beacon' },
    description: 'Home expedition command beacon. Return here with 6 Data Cores to transmit deepfield findings and conclude the survey.',
    rewardText: 'SURVEY EXTRACTION POINT',
  });

  const rawSiteDefs = [
    // Near sites (< 1200 px)
    {
      name: 'DEPOT HELIOS-1',
      subname: 'Automated Solar Siphon',
      type: SITE_TYPES.DEPOT,
      radius: 26,
      color: '#f59e0b',
      secondaryColor: '#b45309',
      hazard: 0,
      effect: { fuel: 50 },
      minDist: 400,
      maxDist: 900,
      description: 'Derelict fueling buoy tethered to magnetic lines. Emergency reserves siphon directly into ship tanks.',
      rewardText: '+50 Fuel Reserves Refilled',
    },
    {
      name: 'AETHEL ICE SHELF',
      subname: 'Pristine Cryo Asteroid',
      type: SITE_TYPES.ICE_FIELD,
      radius: 36,
      color: '#a5f3fc',
      secondaryColor: '#0891b2',
      hazard: 0,
      effect: { fuel: 40 },
      minDist: 600,
      maxDist: 1100,
      description: 'Fractured comet mass rich in deuterium volatiles. Fuel reclamation equipment successfully taps cryo-veins.',
      rewardText: '+40 Fuel Refined',
    },
    {
      name: 'CALDERA MINOR',
      subname: 'Barren Rocky Terrestrial',
      type: SITE_TYPES.PLANET,
      radius: 44,
      color: '#fb923c',
      secondaryColor: '#c2410c',
      hazard: 0,
      effect: { cores: 1 },
      minDist: 700,
      maxDist: 1250,
      description: 'Subterranean seismic stations left by previous surveyors. Deep core telemetry extracted.',
      rewardText: '+1 Data Core Recovered',
    },
    {
      name: 'VERDANT-IV',
      subname: 'Bioluminescent Exoplanet',
      type: SITE_TYPES.PLANET,
      radius: 50,
      color: '#4ade80',
      secondaryColor: '#15803d',
      hazard: 0,
      effect: { cores: 1 },
      minDist: 850,
      maxDist: 1350,
      description: 'Dense photosynthetic mantle glowing in ultraviolet. Planetary core biological frequency mapped.',
      rewardText: '+1 Data Core Decoded',
    },

    // Mid-range sites (1300 - 2000 px)
    {
      name: 'AURELIA PRIME',
      subname: 'Ringed Gas Giant',
      type: SITE_TYPES.RINGED_PLANET,
      radius: 64,
      color: '#fde047',
      secondaryColor: '#ca8a04',
      rings: { inner: 80, outer: 125, color: 'rgba(253, 224, 71, 0.45)' },
      hazard: 0,
      effect: { cores: 1, fuel: 20 },
      minDist: 1300,
      maxDist: 1750,
      description: 'Gigantic atmospheric storm bands hide an automated research station drifting in upper clouds.',
      rewardText: '+1 Data Core, +20 Fuel Siphoned',
    },
    {
      name: 'CSS HYPERION',
      subname: 'Derelict Heavy Cruiser',
      type: SITE_TYPES.DERELICT,
      radius: 30,
      color: '#94a3b8',
      secondaryColor: '#475569',
      hazard: 0,
      effect: { cores: 1, fuel: 35 },
      minDist: 1400,
      maxDist: 1850,
      description: 'Century-old survey cruiser adrift with intact black box and sealed auxiliary deuterium tanks.',
      rewardText: '+1 Data Core, +35 Fuel Salvaged',
    },
    {
      name: 'VULCAN-IX',
      subname: 'Superheated Magma World',
      type: SITE_TYPES.VOLCANIC,
      radius: 46,
      color: '#ef4444',
      secondaryColor: '#991b1b',
      hazard: 18, // Hull damage on scan
      effect: { cores: 1, hull: -18 },
      minDist: 1500,
      maxDist: 1950,
      description: 'Intense thermal geysers and gamma radiation pierce the shields during low orbit scan.',
      rewardText: '+1 Data Core, Warning: -18 Hull Damage',
    },
    {
      name: 'NIFLHEIM SECTOR',
      subname: 'Deep Frozen Glacial Moon',
      type: SITE_TYPES.ICE_FIELD,
      radius: 38,
      color: '#67e8f9',
      secondaryColor: '#0e7490',
      hazard: 0,
      effect: { cores: 1, fuel: 40 },
      minDist: 1600,
      maxDist: 2100,
      description: 'Sub-ice resonant probes recovered. Pristine crystalline ice caches replenish reaction mass.',
      rewardText: '+1 Data Core, +40 Fuel Refined',
    },
    {
      name: 'OUTPOST VEGA',
      subname: 'Solar Capacitor Station',
      type: SITE_TYPES.DEPOT,
      radius: 28,
      color: '#38bdf8',
      secondaryColor: '#0369a1',
      hazard: 0,
      effect: { fuel: 60, hull: 15 },
      minDist: 1700,
      maxDist: 2150,
      description: 'Fully charged maintenance station. Nanite repair arrays patch the outer hull while refueling.',
      rewardText: '+60 Fuel, +15 Hull Repaired',
    },

    // Outer sites (> 2100 px, high stakes & rich rewards)
    {
      name: 'THE OMEGA PULSE',
      subname: 'Electromagnetic Alien Beacon',
      type: SITE_TYPES.ANOMALY,
      radius: 32,
      color: '#c084fc',
      secondaryColor: '#7e22ce',
      hazard: 14,
      effect: { cores: 2, hull: -14 },
      minDist: 2200,
      maxDist: 2600,
      description: 'Monolithic resonant pylon broadcasting on quantum harmonics. Severe EMP shock upon decode.',
      rewardText: '+2 Data Cores Acquired, -14 Hull Strain',
    },
    {
      name: 'CHRONOS MAJESTIS',
      subname: 'Super-Ringed Gas Colossus',
      type: SITE_TYPES.RINGED_PLANET,
      radius: 76,
      color: '#f472b6',
      secondaryColor: '#db2777',
      rings: { inner: 95, outer: 160, color: 'rgba(244, 114, 182, 0.4)' },
      hazard: 10,
      effect: { cores: 2, hull: -10 },
      minDist: 2300,
      maxDist: 2750,
      description: 'Gravitational shear stresses hull plating, but deep probe unveils encrypted precursor archives.',
      rewardText: '+2 Data Cores, -10 Hull Stress',
    },
    {
      name: 'BEHEMOTH WRECK',
      subname: 'Shattered Dreadnought Hulk',
      type: SITE_TYPES.DERELICT,
      radius: 35,
      color: '#cbd5e1',
      secondaryColor: '#64748b',
      hazard: 0,
      effect: { cores: 2, fuel: 45 },
      minDist: 2400,
      maxDist: 2800,
      description: 'Ancient flagship split in two. Core databanks survive intact in the command bridge.',
      rewardText: '+2 Data Cores, +45 Fuel Salvaged',
    },
    {
      name: 'PRISM OF VEIL',
      subname: 'Tachyon Singularity Spire',
      type: SITE_TYPES.ANOMALY,
      radius: 34,
      color: '#2dd4bf',
      secondaryColor: '#0f766e',
      hazard: 0,
      effect: { cores: 1, revealAll: true },
      minDist: 2500,
      maxDist: 2850,
      description: 'Quantum refraction anomaly synchronizes ship long-range sensors with sector coordinate grids.',
      rewardText: '+1 Data Core, All Sector Sites Revealed',
    },
    {
      name: 'MANTICORE DEPTHS',
      subname: 'Corrosive Atmospheric World',
      type: SITE_TYPES.VOLCANIC,
      radius: 52,
      color: '#e11d48',
      secondaryColor: '#881337',
      hazard: 22,
      effect: { cores: 2, hull: -22 },
      minDist: 2550,
      maxDist: 2900,
      description: 'Acidic storms chew through ablative armor during plunge. Core sensor cluster extracted.',
      rewardText: '+2 Data Cores, Warning: -22 Hull Damage',
    },
    {
      name: 'BOREAS DEEP DRIFT',
      subname: 'Hyper-Dense Deuterium Comet',
      type: SITE_TYPES.ICE_FIELD,
      radius: 40,
      color: '#93c5fd',
      secondaryColor: '#1d4ed8',
      hazard: 0,
      effect: { fuel: 85 },
      minDist: 2600,
      maxDist: 2920,
      description: 'Super-cooled glacier core contains unlimited reaction fuel for prolonged deep space operation.',
      rewardText: '+85 Heavy Deuterium Fuel Added',
    },
  ];

    // Distribute sites radially around the beacon with random angular offsets
  const angleStep = (Math.PI * 2) / rawSiteDefs.length;
  rawSiteDefs.forEach((def, index) => {
    const angle = index * angleStep + rng.float(-0.25, 0.25);
    const dist = rng.float(def.minDist, def.maxDist);
    const x = Math.max(120, Math.min(WORLD.width - 120, WORLD.beaconX + Math.cos(angle) * dist));
    const y = Math.max(120, Math.min(WORLD.height - 120, WORLD.beaconY + Math.sin(angle) * dist));

    // Procedural moons for planets
    const moons = [];
    if (def.type === SITE_TYPES.PLANET || def.type === SITE_TYPES.RINGED_PLANET) {
      const moonCount = rng.int(1, 2);
      for (let m = 0; m < moonCount; m++) {
        moons.push({
          dist: def.radius + 32 + m * 24,
          radius: rng.float(4, 8),
          angle: rng.float(0, Math.PI * 2),
          speed: rng.float(0.15, 0.4) * (m % 2 === 0 ? 1 : -1),
          color: rng.choice(['#cbd5e1', '#94a3b8', '#fed7aa', '#99f6e4']),
        });
      }
    }

    sites.push({
      id: `site-${index + 1}`,
      name: def.name,
      subname: def.subname,
      type: def.type,
      x,
      y,
      radius: def.radius,
      color: def.color,
      secondaryColor: def.secondaryColor,
      rings: def.rings || null,
      moons,
      hazard: def.hazard,
      effect: def.effect,
      description: def.description,
      rewardText: def.rewardText,
      scanned: false,
      scanningProgress: 0,
      revealed: false,
    });
  });

  return {
    seed,
    rng,
    stars,
    nebulae,
    sites,
    ship: {
      x: WORLD.beaconX + 80,
      y: WORLD.beaconY,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fuel: SHIP.initialFuel,
      hull: SHIP.initialHull,
      cores: 0,
      thrusting: false,
      braking: false,
      turnDir: 0,
    },
    particles: [],
    scanPulses: [],
    logs: [
      {
        sol: 'SOL 01.0',
        title: 'MISSION INITIALIZED',
        desc: 'Deepfield explorer launched from Outpost Zero. Objective: gather 6 Data Cores from outer survey sites and return to beacon.',
        type: 'info',
      },
    ],
    targetSite: null,
    scanState: {
      active: false,
      target: null,
      progress: 0,
    },
    gameTime: 0, // seconds elapsed
    screen: 'title', // 'title' | 'play' | 'win' | 'over'
    gameOverReason: '',
    allRevealed: false,
    muted: false,
  };
}
