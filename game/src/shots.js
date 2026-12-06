import { createWorld } from './world.js';
import { renderGame } from './render.js';
import { WORLD, SITE_TYPES } from './config.js';

export function runScreenshotScene(canvas, shotName, seed = 1) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width || 1280;
  const height = canvas.height || 720;

  const state = createWorld(seed);

  if (shotName === 'start') {
    // Title screen over rich starfield and nearby planet
    state.screen = 'title';
    // Position camera near a nice celestial site
    const firstPlanet = state.sites.find((s) => s.type === SITE_TYPES.PLANET || s.type === SITE_TYPES.RINGED_PLANET) || state.sites[1];
    if (firstPlanet) {
      state.ship.x = firstPlanet.x - 220;
      state.ship.y = firstPlanet.y - 120;
    }
    renderGame(ctx, state, width, height);
  } else if (shotName === 'play') {
    // Mid-game moment:
    // Ship near a ringed planet with thrust flame lit, a scan pulse ring around a second site,
    // HUD showing FUEL/HULL/DATA and the clock, the log holding at least 4 discovery entries, minimap populated.
    state.screen = 'play';
    state.gameTime = 164.5; // Sol 03.44
    state.ship.fuel = 68;
    state.ship.hull = 82;
    state.ship.cores = 3;
    state.ship.thrusting = true;
    state.ship.angle = -0.45;

    // Find ringed planet
    const ringPlanet = state.sites.find((s) => s.type === SITE_TYPES.RINGED_PLANET) || state.sites[5];
    const secondSite = state.sites.find((s) => s !== ringPlanet && s.type !== SITE_TYPES.BEACON) || state.sites[2];

    // Place ship near ringed planet
    state.ship.x = ringPlanet.x - 170;
    state.ship.y = ringPlanet.y + 60;
    state.ship.vx = 80;
    state.ship.vy = -35;

    // Scan pulse ring around second site
    secondSite.scanned = true;
    state.scanPulses.push({
      x: secondSite.x,
      y: secondSite.y,
      radius: 110,
      maxRadius: 180,
    });
    state.scanPulses.push({
      x: state.ship.x,
      y: state.ship.y,
      radius: 65,
      maxRadius: 160,
    });

    // Thruster flame particles behind ship
    for (let i = 0; i < 18; i++) {
      const pAngle = state.ship.angle + Math.PI + (i % 5 - 2) * 0.12;
      state.particles.push({
        x: state.ship.x + Math.cos(pAngle) * (15 + i * 3),
        y: state.ship.y + Math.sin(pAngle) * (15 + i * 3),
        radius: 2 + (i % 3),
        life: 20 - i,
        maxLife: 20,
        color: i % 2 === 0 ? '#38bdf8' : '#f59e0b',
      });
    }

    // Populate 4 discovery logs
    state.logs = [
      {
        sol: 'SOL 01.0',
        title: 'MISSION INITIALIZED',
        desc: 'Deepfield explorer launched from Outpost Zero. Primary objective: salvage 6 Data Cores.',
        type: 'info',
      },
      {
        sol: 'SOL 01.8',
        title: 'DEPOT HELIOS-1',
        desc: 'Derelict fueling buoy tapped. Solar siphons transferred +50 fuel units directly to auxiliary tanks.',
        type: 'discovery',
      },
      {
        sol: 'SOL 02.4',
        title: 'CALDERA MINOR',
        desc: 'Subterranean seismic stations left by previous surveyors. Planetary core telemetry decoded (+1 Core).',
        type: 'discovery',
      },
      {
        sol: 'SOL 03.1',
        title: 'AURELIA PRIME',
        desc: 'Gigantic atmospheric storm bands scanned. Automated research capsule recovered (+1 Core, +20 Fuel).',
        type: 'discovery',
      },
      {
        sol: 'SOL 03.4',
        title: 'CSS HYPERION',
        desc: 'Century-old survey cruiser black box decrypted (+1 Core, +35 Fuel salvaged).',
        type: 'discovery',
      },
    ];

    // Mark several sites scanned on minimap
    state.sites[1].scanned = true;
    state.sites[3].scanned = true;
    state.sites[4].scanned = true;
    state.sites[5].scanned = true;

    renderGame(ctx, state, width, height);
  } else if (shotName === 'end') {
    // Victory screen with final stats
    state.screen = 'win';
    state.gameTime = 284; // 4m 44s
    state.ship.cores = 6;
    state.ship.hull = 66;
    state.ship.fuel = 42;
    state.ship.x = WORLD.beaconX;
    state.ship.y = WORLD.beaconY;

    // Mark 9 sites visited
    state.sites.slice(0, 10).forEach((s) => (s.scanned = true));

    renderGame(ctx, state, width, height);
  } else {
    state.screen = 'title';
    renderGame(ctx, state, width, height);
  }

  window.__shotReady = true;
}
