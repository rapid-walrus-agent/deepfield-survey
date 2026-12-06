import { WORLD, SHIP, SITE_TYPES } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { renderGame } from './render.js';
import { runScreenshotScene } from './shots.js';
import {
  playScanProgressSound,
  playScanCompleteSound,
  playDiscoverySound,
  playWarningSound,
  playWinSound,
} from './audio.js';

function getQueryParams() {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot'),
    seed: parseInt(params.get('seed') || '1', 10),
  };
}

function main() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const query = getQueryParams();

  // Screenshot scene mode
  if (query.shot) {
    runScreenshotScene(canvas, query.shot, query.seed);
    return;
  }

  // Interactive game mode
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  let state = createWorld(query.seed);

  function resetGame() {
    state = createWorld(query.seed);
    state.screen = 'play';
  }

  let lastTime = performance.now();

  function tick(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    update(dt);
    renderGame(ctx, state, canvas.width, canvas.height);

    requestAnimationFrame(tick);
  }

  function update(dt) {
    // Mute toggle (KeyM)
    if (input.isDown('KeyM') && !state._mPressed) {
      state._mPressed = true;
      state.muted = !state.muted;
    } else if (!input.isDown('KeyM')) {
      state._mPressed = false;
    }

    // Screen state management
    if (state.screen === 'title') {
      if (input.isDown('Space') || input.isDown('Enter') || input.consumeClick()) {
        state.screen = 'play';
        playDiscoverySound(state.muted);
      }
      return;
    }

    if (state.screen === 'win' || state.screen === 'over') {
      if (input.isDown('KeyR') || input.consumeClick()) {
        resetGame();
      }
      return;
    }

    // In-game simulation
    state.gameTime += dt;

    // Course waypoint selection via mouse click on a site
    const click = input.consumeClick();
    if (click) {
      const camX = canvas.width / 2 - state.ship.x;
      const camY = canvas.height / 2 - state.ship.y;
      const worldClickX = click.x - camX;
      const worldClickY = click.y - camY;

      let clickedSite = null;
      for (const site of state.sites) {
        const d = Math.hypot(site.x - worldClickX, site.y - worldClickY);
        if (d < site.radius + 20) {
          clickedSite = site;
          break;
        }
      }
      state.targetSite = clickedSite;
    }

    // Ship Flight controls
    const turnLeft = input.isDown('KeyA') || input.isDown('ArrowLeft');
    const turnRight = input.isDown('KeyD') || input.isDown('ArrowRight');
    const thrust = (input.isDown('KeyW') || input.isDown('ArrowUp')) && state.ship.fuel > 0;
    const brake = input.isDown('KeyS') || input.isDown('ArrowDown');
    const scanRequested = input.isDown('Space') || input.isDown('KeyE');

    // Turning
    if (turnLeft) state.ship.angle -= SHIP.turnSpeed * dt;
    if (turnRight) state.ship.angle += SHIP.turnSpeed * dt;

    // Thrust & particles
    state.ship.thrusting = thrust;
    if (thrust) {
      const ax = Math.cos(state.ship.angle) * SHIP.thrust;
      const ay = Math.sin(state.ship.angle) * SHIP.thrust;
      state.ship.vx += ax * dt;
      state.ship.vy += ay * dt;
      state.ship.fuel = Math.max(0, state.ship.fuel - SHIP.fuelThrustDrain * dt);

      // Spawn thruster particle
      state.particles.push({
        x: state.ship.x - Math.cos(state.ship.angle) * (SHIP.radius + 4) + (Math.random() - 0.5) * 6,
        y: state.ship.y - Math.sin(state.ship.angle) * (SHIP.radius + 4) + (Math.random() - 0.5) * 6,
        radius: 2.5 + Math.random() * 2,
        life: 0.25,
        maxLife: 0.25,
        color: Math.random() > 0.4 ? '#38bdf8' : '#f59e0b',
      });
    }

    // Braking
    state.ship.braking = brake;
    if (brake) {
      state.ship.vx *= Math.pow(SHIP.brakeFactor, dt * 60);
      state.ship.vy *= Math.pow(SHIP.brakeFactor, dt * 60);
    } else {
      state.ship.vx *= Math.pow(SHIP.drag, dt * 60);
      state.ship.vy *= Math.pow(SHIP.drag, dt * 60);
    }

    // Velocity Integration
    state.ship.x += state.ship.vx * dt;
    state.ship.y += state.ship.vy * dt;

    // Bounds clamping
    state.ship.x = Math.max(20, Math.min(WORLD.width - 20, state.ship.x));
    state.ship.y = Math.max(20, Math.min(WORLD.height - 20, state.ship.y));

    // Particle decay
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
      }
    }

    // Scan pulse expansion and decay
    for (let i = state.scanPulses.length - 1; i >= 0; i--) {
      const pulse = state.scanPulses[i];
      pulse.radius += 240 * dt;
      if (pulse.radius >= pulse.maxRadius) {
        state.scanPulses.splice(i, 1);
      }
    }

    // Nearest unscanned site search
    let nearestSite = null;
    let nearestDist = Infinity;
    for (const site of state.sites) {
      if (site.type === SITE_TYPES.BEACON) {
        const distToBeacon = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
        if (distToBeacon < WORLD.scanRange && state.ship.cores >= WORLD.goalCores) {
          // Win condition met at beacon!
          state.screen = 'win';
          playWinSound(state.muted);
          return;
        }
        continue;
      }

      const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
      // Collision damage if ship crashes into planet core
      if (d < site.radius + SHIP.radius) {
        state.ship.hull = Math.max(0, state.ship.hull - 20 * dt);
        playWarningSound(state.muted);
        // Bounce ship back
        const nx = (state.ship.x - site.x) / d;
        const ny = (state.ship.y - site.y) / d;
        state.ship.vx = nx * 120;
        state.ship.vy = ny * 120;
      }

      if (!site.scanned && d < WORLD.scanRange && d < nearestDist) {
        nearestDist = d;
        nearestSite = site;
      }
    }

    // Scanning Logic
    if (nearestSite) {
      state.scanState.target = nearestSite;
      if (scanRequested && state.ship.fuel >= SHIP.fuelScanDrain * dt) {
        state.scanState.active = true;
        state.scanState.progress += dt / 1.5; // 1.5s scan duration
        state.ship.fuel = Math.max(0, state.ship.fuel - SHIP.fuelScanDrain * dt);

        if (Math.random() < 0.15) playScanProgressSound(state.muted);

        // Emit scan pulse
        if (Math.random() < 0.25) {
          state.scanPulses.push({
            x: state.ship.x,
            y: state.ship.y,
            radius: 10,
            maxRadius: WORLD.scanRange,
          });
        }

        // Scan complete
        if (state.scanState.progress >= 1.0) {
          completeScan(nearestSite);
          state.scanState.active = false;
          state.scanState.progress = 0;
          state.scanState.target = null;
        }
      } else {
        state.scanState.active = false;
      }
    } else {
      state.scanState.target = null;
      state.scanState.active = false;
      state.scanState.progress = 0;
    }

    // Check lose condition: Hull depleted
    if (state.ship.hull <= 0) {
      state.screen = 'over';
      state.gameOverReason = 'HULL INTEGRITY COMPROMISED BY HAZARDS / IMPACT';
      playWarningSound(state.muted);
      return;
    }

    // Check lose condition: Fuel depleted and no reachable fuel in drifting range
    if (state.ship.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 5) {
      state.screen = 'over';
      state.gameOverReason = 'PROPULSION EXHAUSTED: VESSEL DRIFTING ADRIFT';
      playWarningSound(state.muted);
      return;
    }
  }

  function completeScan(site) {
    site.scanned = true;
    playScanCompleteSound(state.muted);

    // Apply effects
    if (site.effect.fuel) {
      state.ship.fuel = Math.min(SHIP.maxFuel, state.ship.fuel + site.effect.fuel);
    }
    if (site.effect.hull) {
      state.ship.hull = Math.max(0, Math.min(SHIP.maxHull, state.ship.hull + site.effect.hull));
    }
    if (site.effect.cores) {
      state.ship.cores += site.effect.cores;
      playDiscoverySound(state.muted);
    }
    if (site.effect.revealAll) {
      state.allRevealed = true;
    }

    // Format Sol timestamp
    const totalSec = Math.floor(state.gameTime);
    const sol = 1 + Math.floor(totalSec / 60);
    const solSec = totalSec % 60;
    const solStr = `SOL ${String(sol).padStart(2, '0')}.${String(solSec).padStart(2, '0')}`;

    state.logs.push({
      sol: solStr,
      title: site.name,
      desc: `${site.description} [${site.rewardText}]`,
      type: site.hazard > 0 ? 'hazard' : 'discovery',
    });
  }

  requestAnimationFrame(tick);
}

window.addEventListener('DOMContentLoaded', main);
