export const WORLD = {
  width: 6000,
  height: 6000,
  starCount: 650,
  nebulaCount: 28,
  beaconX: 3000,
  beaconY: 3000,
  scanRange: 160,
  goalCores: 6,
  siteCount: 16,
};

export const SHIP = {
  thrust: 260,
  turnSpeed: 3.2,
  drag: 0.988,
  brakeFactor: 0.94,
  radius: 14,
  initialFuel: 100,
  maxFuel: 100,
  initialHull: 100,
  maxHull: 100,
  fuelThrustDrain: 2.8, // per second at full thrust
  fuelScanDrain: 6.0,   // per scan action
};

export const SITE_TYPES = {
  BEACON: 'beacon',
  PLANET: 'planet',
  RINGED_PLANET: 'ringed_planet',
  ICE_FIELD: 'ice_field',
  DERELICT: 'derelict',
  ANOMALY: 'anomaly',
  DEPOT: 'depot',
  VOLCANIC: 'volcanic',
};

export const COLORS = {
  bg: '#040714',
  hudBg: 'rgba(8, 16, 32, 0.85)',
  hudBorder: '#1c3d6e',
  hudAccent: '#38bdf8',
  hudWarn: '#f59e0b',
  hudDanger: '#ef4444',
  hudSuccess: '#10b981',
  white: '#f8fafc',
  textMuted: '#94a3b8',
};
