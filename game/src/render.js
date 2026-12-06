import { WORLD, SHIP, COLORS, SITE_TYPES } from './config.js';

export function renderGame(ctx, state, width, height) {
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Background base
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);

  // Camera centered on ship
  const camX = width / 2 - state.ship.x;
  const camY = height / 2 - state.ship.y;

  // 1. Draw Nebula patches with soft radial gradients
  state.nebulae.forEach((neb) => {
    const screenX = neb.x + camX * 0.65; // slight parallax for background nebulae
    const screenY = neb.y + camY * 0.65;
    if (
      screenX + neb.radiusX < 0 ||
      screenX - neb.radiusX > width ||
      screenY + neb.radiusY < 0 ||
      screenY - neb.radiusY > height
    ) return;

    ctx.save();
    ctx.translate(screenX, screenY);
    ctx.rotate(neb.rotation);
    const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, neb.radiusX);
    grad.addColorStop(0, neb.color);
    grad.addColorStop(0.6, neb.color.replace(/\b\d+\.\d+\)/, '0.06)'));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, neb.radiusX, neb.radiusY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 2. Parallax Starfield
  state.stars.forEach((star) => {
    const factor = star.layer === 1 ? 0.35 : star.layer === 2 ? 0.65 : 1.0;
    const sx = ((star.x + camX * factor) % width + width) % width;
    const sy = ((star.y + camY * factor) % height + height) % height;

    ctx.fillStyle = star.color;
    ctx.globalAlpha = star.alpha;
    ctx.beginPath();
    ctx.arc(sx, sy, star.radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1.0;

  // World coordinate space transformation for gameplay entities
  ctx.save();
  ctx.translate(camX, camY);

  // World boundary grid / perimeter
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, WORLD.width, WORLD.height);

  // Grid lines every 500 px
  ctx.strokeStyle = 'rgba(30, 58, 138, 0.15)';
  ctx.lineWidth = 1;
  const gridStep = 500;
  for (let x = 0; x <= WORLD.width; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD.height);
    ctx.stroke();
  }
  for (let y = 0; y <= WORLD.height; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD.width, y);
    ctx.stroke();
  }

  // Course guide line to target site if set
  if (state.targetSite) {
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(state.targetSite.x, state.targetSite.y);
    ctx.stroke();

    // Target circle
    ctx.strokeStyle = '#38bdf8';
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(state.targetSite.x, state.targetSite.y, state.targetSite.radius + 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Render Sites
  state.sites.forEach((site) => {
    drawSite(ctx, site, state);
  });

  // 4. Render Active Scan Pulses
  state.scanPulses.forEach((pulse) => {
    ctx.save();
    const alpha = Math.max(0, 1 - pulse.radius / pulse.maxRadius);
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Secondary harmonic ring
    ctx.strokeStyle = `rgba(192, 132, 252, ${alpha * 0.7})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.radius * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // 5. Render Ship Particles (Thrusters & Scan Dust)
  state.particles.forEach((p) => {
    ctx.save();
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 6. Render Ship
  drawShip(ctx, state.ship);

  ctx.restore(); // Restore world translation

  // 7. Render HUD, Logs, Minimap, Overlays
  renderHUD(ctx, state, width, height);
  renderDiscoveryLog(ctx, state, width, height);
  renderMinimap(ctx, state, width, height);

  // 8. Screens: Title, Win, Game Over
  if (state.screen === 'title') {
    renderTitleScreen(ctx, width, height);
  } else if (state.screen === 'win') {
    renderWinScreen(ctx, state, width, height);
  } else if (state.screen === 'over') {
    renderGameOverScreen(ctx, state, width, height);
  }

  ctx.restore();
}

function drawSite(ctx, site, state) {
  ctx.save();
  ctx.translate(site.x, site.y);

  // Site outer scan range guide when ship is approaching
  const distToShip = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
  if (distToShip < 350) {
    ctx.strokeStyle = site.scanned ? 'rgba(74, 222, 128, 0.25)' : 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, WORLD.scanRange, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (site.type === SITE_TYPES.BEACON) {
    // Beacon structure: rotating concentric beacons and glowing core
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 48);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.8)');
    glow.addColorStop(0.5, 'rgba(14, 165, 233, 0.3)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();

    // Station spokes
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    const t = (state.gameTime || 0) * 0.8;
    for (let i = 0; i < 4; i++) {
      const ang = t + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 8);
      ctx.lineTo(Math.cos(ang) * 28, Math.sin(ang) * 28);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

  } else if (site.type === SITE_TYPES.RINGED_PLANET) {
    // Planet body glow
    const glow = ctx.createRadialGradient(0, 0, site.radius * 0.6, 0, 0, site.radius * 1.5);
    glow.addColorStop(0, site.color);
    glow.addColorStop(0.7, site.secondaryColor);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Outer rings back
    if (site.rings) {
      ctx.save();
      ctx.rotate(-0.4);
      ctx.scale(1, 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, site.rings.outer, Math.PI, 0);
      ctx.lineWidth = site.rings.outer - site.rings.inner;
      ctx.strokeStyle = site.rings.color;
      ctx.stroke();
      ctx.restore();
    }

    // Sphere body
    const sphereGrad = ctx.createRadialGradient(-site.radius * 0.3, -site.radius * 0.3, 4, 0, 0, site.radius);
    sphereGrad.addColorStop(0, '#fff');
    sphereGrad.addColorStop(0.35, site.color);
    sphereGrad.addColorStop(0.85, site.secondaryColor);
    sphereGrad.addColorStop(1, '#050a18');
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.fill();

    // Planet cloud bands
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-site.radius, -site.radius * 0.4, site.radius * 2, site.radius * 0.25);
    ctx.fillRect(-site.radius, site.radius * 0.1, site.radius * 2, site.radius * 0.2);
    ctx.restore();

    // Outer rings front
    if (site.rings) {
      ctx.save();
      ctx.rotate(-0.4);
      ctx.scale(1, 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, site.rings.outer, 0, Math.PI);
      ctx.lineWidth = site.rings.outer - site.rings.inner;
      ctx.strokeStyle = site.rings.color;
      ctx.stroke();
      ctx.restore();
    }

  } else if (site.type === SITE_TYPES.ICE_FIELD) {
    // Jagged ice crystals & cluster
    ctx.fillStyle = site.color;
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3;
      const ix = Math.cos(ang) * (site.radius * 0.7);
      const iy = Math.sin(ang) * (site.radius * 0.7);
      ctx.beginPath();
      ctx.arc(ix, iy, site.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    const ig = ctx.createRadialGradient(0, 0, 2, 0, 0, site.radius * 0.9);
    ig.addColorStop(0, '#ffffff');
    ig.addColorStop(0.5, site.color);
    ig.addColorStop(1, site.secondaryColor);
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();

  } else if (site.type === SITE_TYPES.DERELICT) {
    // Metallic hull fragments
    ctx.fillStyle = site.secondaryColor;
    ctx.fillRect(-site.radius * 0.8, -site.radius * 0.4, site.radius * 1.6, site.radius * 0.8);
    ctx.fillStyle = site.color;
    ctx.fillRect(-site.radius * 0.5, -site.radius * 0.25, site.radius * 0.7, site.radius * 0.5);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-site.radius * 0.8, -site.radius * 0.4, site.radius * 1.6, site.radius * 0.8);

  } else if (site.type === SITE_TYPES.DEPOT) {
    // Industrial depot station
    ctx.fillStyle = site.secondaryColor;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Cross arms
    ctx.fillStyle = site.color;
    ctx.fillRect(-site.radius * 1.2, -3, site.radius * 2.4, 6);
    ctx.fillRect(-3, -site.radius * 1.2, 6, site.radius * 2.4);

  } else if (site.type === SITE_TYPES.ANOMALY) {
    // Pulsing ethereal diamond
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, site.radius * 1.4);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.5, site.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = site.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -site.radius);
    ctx.lineTo(site.radius, 0);
    ctx.lineTo(0, site.radius);
    ctx.lineTo(-site.radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

  } else {
    // Standard terrestrial / volcanic planets
    const sphereGrad = ctx.createRadialGradient(-site.radius * 0.3, -site.radius * 0.3, 3, 0, 0, site.radius);
    sphereGrad.addColorStop(0, '#fff');
    sphereGrad.addColorStop(0.4, site.color);
    sphereGrad.addColorStop(0.9, site.secondaryColor);
    sphereGrad.addColorStop(1, '#050a18');
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Name tag when discovered or nearby
  if (site.scanned || distToShip < 300) {
    ctx.font = 'bold 11px Courier New';
    ctx.fillStyle = site.scanned ? '#38bdf8' : '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText(site.name, 0, site.radius + 18);

    ctx.font = '9px Courier New';
    ctx.fillStyle = site.scanned ? '#a7f3d0' : '#64748b';
    ctx.fillText(site.scanned ? '[SURVEYED]' : '[UNSCANNED]', 0, site.radius + 29);
  }

  ctx.restore();
}

function drawShip(ctx, ship) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  // Thruster plume if accelerating
  if (ship.thrusting) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius * 0.8, -SHIP.radius * 0.4);
    ctx.lineTo(-SHIP.radius * 2.2, 0);
    ctx.lineTo(-SHIP.radius * 0.8, SHIP.radius * 0.4);
    ctx.closePath();
    const flameGrad = ctx.createLinearGradient(-SHIP.radius * 0.8, 0, -SHIP.radius * 2.2, 0);
    flameGrad.addColorStop(0, '#ffffff');
    flameGrad.addColorStop(0.3, '#38bdf8');
    flameGrad.addColorStop(0.7, '#f59e0b');
    flameGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = flameGrad;
    ctx.fill();
    ctx.restore();
  }

  // Brake retro-burn
  if (ship.braking) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, SHIP.radius * 1.4, -0.8, 0.8);
    ctx.stroke();
    ctx.restore();
  }

  // Hull triangle (sleek scout ship)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(SHIP.radius * 1.5, 0); // nose
  ctx.lineTo(-SHIP.radius * 0.9, -SHIP.radius * 0.9); // port wing
  ctx.lineTo(-SHIP.radius * 0.5, 0); // engine inset
  ctx.lineTo(-SHIP.radius * 0.9, SHIP.radius * 0.9); // starboard wing
  ctx.closePath();
  ctx.fill();

  // Hull metallic plating
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Wing accents
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(0, -SHIP.radius * 0.4);
  ctx.lineTo(-SHIP.radius * 0.8, -SHIP.radius * 0.8);
  ctx.lineTo(-SHIP.radius * 0.3, -SHIP.radius * 0.2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, SHIP.radius * 0.4);
  ctx.lineTo(-SHIP.radius * 0.8, SHIP.radius * 0.8);
  ctx.lineTo(-SHIP.radius * 0.3, SHIP.radius * 0.2);
  ctx.fill();

  // Cockpit canopy glow
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(SHIP.radius * 0.3, 0, 4, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function renderHUD(ctx, state, width, height) {
  ctx.save();

  // Top Left: Ship Resource Status Panel
  const pad = 18;
  const hudW = 320;
  const hudH = 125;

  ctx.fillStyle = COLORS.hudBg;
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.fillRect(pad, pad, hudW, hudH);
  ctx.strokeRect(pad, pad, hudW, hudH);

  // Panel Header
  ctx.font = 'bold 12px Courier New';
  ctx.fillStyle = COLORS.hudAccent;
  ctx.textAlign = 'left';
  ctx.fillText('DEEPFIELD SURVEY // HUD TELEMETRY', pad + 12, pad + 20);

  // Resource 1: FUEL
  const fuelPct = Math.max(0, Math.min(1, state.ship.fuel / SHIP.maxFuel));
  ctx.font = 'bold 11px Courier New';
  ctx.fillStyle = fuelPct < 0.25 ? COLORS.hudDanger : fuelPct < 0.5 ? COLORS.hudWarn : COLORS.white;
  ctx.fillText(`FUEL: ${Math.round(state.ship.fuel)}%`, pad + 12, pad + 44);

  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(pad + 85, pad + 35, 215, 12);
  ctx.fillStyle = fuelPct < 0.25 ? COLORS.hudDanger : fuelPct < 0.5 ? COLORS.hudWarn : '#0284c7';
  ctx.fillRect(pad + 85, pad + 35, 215 * fuelPct, 12);
  ctx.strokeStyle = '#38bdf8';
  ctx.strokeRect(pad + 85, pad + 35, 215, 12);

  // Resource 2: HULL
  const hullPct = Math.max(0, Math.min(1, state.ship.hull / SHIP.maxHull));
  ctx.fillStyle = hullPct < 0.3 ? COLORS.hudDanger : hullPct < 0.6 ? COLORS.hudWarn : COLORS.white;
  ctx.fillText(`HULL: ${Math.round(state.ship.hull)}%`, pad + 12, pad + 68);

  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(pad + 85, pad + 59, 215, 12);
  ctx.fillStyle = hullPct < 0.3 ? COLORS.hudDanger : hullPct < 0.6 ? COLORS.hudWarn : '#10b981';
  ctx.fillRect(pad + 85, pad + 59, 215 * hullPct, 12);
  ctx.strokeStyle = '#10b981';
  ctx.strokeRect(pad + 85, pad + 59, 215, 12);

  // Resource 3: DATA CORES (Goal)
  ctx.fillStyle = COLORS.white;
  ctx.fillText(`DATA: ${state.ship.cores} / ${WORLD.goalCores} CORES`, pad + 12, pad + 94);
  for (let c = 0; c < WORLD.goalCores; c++) {
    const cx = pad + 150 + c * 25;
    const cy = pad + 88;
    ctx.fillStyle = c < state.ship.cores ? '#38bdf8' : 'rgba(255,255,255,0.15)';
    ctx.fillRect(cx, cy, 18, 9);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(cx, cy, 18, 9);
  }

  // Mission Clock
  const totalSec = Math.floor(state.gameTime);
  const sol = 1 + Math.floor(totalSec / 60);
  const solSec = totalSec % 60;
  const timeStr = `SOL ${String(sol).padStart(2, '0')}.${String(solSec).padStart(2, '0')}`;
  ctx.fillStyle = COLORS.textMuted;
  ctx.fillText(`MISSION TIME: ${timeStr}`, pad + 12, pad + 114);

  // Nearby Site Scan Prompt
  if (state.scanState.target) {
    const promptW = 280;
    const promptH = 50;
    const px = (width - promptW) / 2;
    const py = height - 100;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = state.scanState.active ? '#10b981' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.fillRect(px, py, promptW, promptH);
    ctx.strokeRect(px, py, promptW, promptH);

    ctx.font = 'bold 12px Courier New';
    ctx.textAlign = 'center';
    ctx.fillStyle = state.scanState.active ? '#34d399' : '#38bdf8';
    if (state.scanState.active) {
      ctx.fillText(`SCANNING... ${Math.round(state.scanState.progress * 100)}%`, px + promptW / 2, py + 22);
      // Progress bar
      ctx.fillStyle = '#10b981';
      ctx.fillRect(px + 20, py + 30, (promptW - 40) * state.scanState.progress, 8);
      ctx.strokeStyle = '#34d399';
      ctx.strokeRect(px + 20, py + 30, promptW - 40, 8);
    } else {
      ctx.fillText(`[SPACE / E] SCAN ${state.scanState.target.name}`, px + promptW / 2, py + 24);
      ctx.font = '10px Courier New';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`COST: ${SHIP.fuelScanDrain} FUEL`, px + promptW / 2, py + 39);
    }
  }

  // Controls Guide banner at top-right
  ctx.font = '10px Courier New';
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textMuted;
  ctx.fillText('W/UP: Thrust  |  A/D: Turn  |  S/DOWN: Brake  |  SPACE: Scan  |  M: Mute', width - 20, 24);

  ctx.restore();
}

function renderDiscoveryLog(ctx, state, width, height) {
  ctx.save();
  const logW = 380;
  const logH = 210;
  const lx = 18;
  const ly = height - logH - 18;

  ctx.fillStyle = COLORS.hudBg;
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.fillRect(lx, ly, logW, logH);
  ctx.strokeRect(lx, ly, logW, logH);

  // Header
  ctx.font = 'bold 11px Courier New';
  ctx.fillStyle = COLORS.hudAccent;
  ctx.textAlign = 'left';
  ctx.fillText('MISSION LOG ARCHIVE // RECENT DISCOVERIES', lx + 12, ly + 20);

  // Show up to 4 most recent entries (newest last at bottom)
  const recent = state.logs.slice(-4);
  let curY = ly + 38;

  recent.forEach((item, idx) => {
    ctx.font = 'bold 10px Courier New';
    ctx.fillStyle = item.type === 'hazard' ? COLORS.hudWarn : item.type === 'beacon' ? '#38bdf8' : '#34d399';
    ctx.fillText(`[${item.sol}] ${item.title}`, lx + 12, curY);

    ctx.font = '9.5px Courier New';
    ctx.fillStyle = COLORS.white;
    // Simple 2-line word wrapping for discovery description
    const words = item.desc.split(' ');
    let line1 = '';
    let line2 = '';
    for (const w of words) {
      if ((line1 + w).length < 46) line1 += (line1 ? ' ' : '') + w;
      else line2 += (line2 ? ' ' : '') + w;
    }
    ctx.fillText(line1, lx + 16, curY + 14);
    if (line2) {
      ctx.fillText(line2, lx + 16, curY + 26);
      curY += 42;
    } else {
      curY += 32;
    }
  });

  ctx.restore();
}

function renderMinimap(ctx, state, width, height) {
  ctx.save();
  const mapSize = 160;
  const mx = width - mapSize - 18;
  const my = height - mapSize - 18;

  ctx.fillStyle = 'rgba(4, 7, 20, 0.9)';
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.fillRect(mx, my, mapSize, mapSize);
  ctx.strokeRect(mx, my, mapSize, mapSize);

  // Header label
  ctx.font = 'bold 9px Courier New';
  ctx.fillStyle = COLORS.hudAccent;
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR RADAR', mx + 8, my + 14);

  // Beacon indicator
  const scale = mapSize / WORLD.width;
  const bx = mx + WORLD.beaconX * scale;
  const by = my + WORLD.beaconY * scale;
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(bx - 3, by - 3, 6, 6);

  // Sites
  state.sites.forEach((site) => {
    const sx = mx + site.x * scale;
    const sy = my + site.y * scale;
    if (site.type === SITE_TYPES.BEACON) return;

    if (site.scanned) {
      ctx.fillStyle = '#10b981'; // Visited / Scanned
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.allRevealed || Math.hypot(site.x - state.ship.x, site.y - state.ship.y) < 1400) {
      ctx.fillStyle = '#f59e0b'; // Unvisited known
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    } else {
      ctx.fillStyle = '#475569'; // Dim unexplored
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    }
  });

  // Ship position blip
  const shipMx = mx + state.ship.x * scale;
  const shipMy = my + state.ship.y * scale;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(shipMx, shipMy, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Ship heading needle
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(shipMx, shipMy);
  ctx.lineTo(shipMx + Math.cos(state.ship.angle) * 7, shipMy + Math.sin(state.ship.angle) * 7);
  ctx.stroke();

  ctx.restore();
}

function renderTitleScreen(ctx, width, height) {
  ctx.save();
  // Vignette overlay
  const vignette = ctx.createRadialGradient(width / 2, height / 2, 100, width / 2, height / 2, width * 0.7);
  vignette.addColorStop(0, 'rgba(3, 6, 17, 0.4)');
  vignette.addColorStop(1, 'rgba(3, 6, 17, 0.88)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Title panel box
  const boxW = 540;
  const boxH = 340;
  const bx = (width - boxW) / 2;
  const by = (height - boxH) / 2;

  ctx.fillStyle = 'rgba(8, 16, 36, 0.92)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeRect(bx, by, boxW, boxH);

  ctx.textAlign = 'center';
  ctx.font = 'bold 36px Courier New';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('DEEPFIELD SURVEY', width / 2, by + 58);

  ctx.font = '12px Courier New';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('DEEP SPACE EXPLORATION & DATA SALVAGE PROTOCOL', width / 2, by + 82);

  // Mission Brief
  ctx.font = '12px Courier New';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('MISSION BRIEFING:', width / 2, by + 125);

  ctx.font = '11px Courier New';
  ctx.fillStyle = '#cbd5e1';
  const briefing = [
    '1. Explore the outer quadrant for planets, derelicts & anomalies.',
    '2. Approach sites & activate sensors [SPACE / E] to survey.',
    '3. Gather 6 DATA CORES and return safely to OUTPOST ZERO.',
    '4. Refuel at ice fields & depots before thrusters run dry.',
  ];
  briefing.forEach((line, i) => {
    ctx.fillText(line, width / 2, by + 155 + i * 22);
  });

  // Action Prompt button
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(bx + 110, by + 265, 320, 44);
  ctx.strokeStyle = '#38bdf8';
  ctx.strokeRect(bx + 110, by + 265, 320, 44);

  ctx.font = 'bold 15px Courier New';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS [SPACE] OR CLICK TO LAUNCH', width / 2, by + 293);

  ctx.restore();
}

function renderWinScreen(ctx, state, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 6, 17, 0.85)';
  ctx.fillRect(0, 0, width, height);

  const boxW = 560;
  const boxH = 340;
  const bx = (width - boxW) / 2;
  const by = (height - boxH) / 2;

  ctx.fillStyle = 'rgba(6, 20, 36, 0.95)';
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2.5;
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeRect(bx, by, boxW, boxH);

  ctx.textAlign = 'center';
  ctx.font = 'bold 32px Courier New';
  ctx.fillStyle = '#34d399';
  ctx.fillText('MISSION COMPLETE', width / 2, by + 56);

  ctx.font = '13px Courier New';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('ALL DATA CORES TRANSMITTED TO COMMAND BEACON', width / 2, by + 84);

  // Mission Stats summary
  const visitedCount = state.sites.filter((s) => s.scanned && s.type !== SITE_TYPES.BEACON).length;
  const totalSec = Math.floor(state.gameTime);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  const timeText = `${m}m ${s}s`;

  ctx.font = '13px Courier New';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`DATA CORES SECURED: ${state.ship.cores} / ${WORLD.goalCores}`, width / 2, by + 135);
  ctx.fillText(`SITES SURVEYED: ${visitedCount} / ${state.sites.length - 1}`, width / 2, by + 165);
  ctx.fillText(`FINAL HULL INTEGRITY: ${Math.round(state.ship.hull)}%`, width / 2, by + 195);
  ctx.fillText(`MISSION DURATION: ${timeText}`, width / 2, by + 225);

  // Restart prompt
  ctx.font = 'bold 14px Courier New';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('PRESS [R] TO EMBARK ON A NEW SURVEY', width / 2, by + 285);

  ctx.restore();
}

function renderGameOverScreen(ctx, state, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 3, 6, 0.88)';
  ctx.fillRect(0, 0, width, height);

  const boxW = 540;
  const boxH = 300;
  const bx = (width - boxW) / 2;
  const by = (height - boxH) / 2;

  ctx.fillStyle = 'rgba(28, 10, 16, 0.95)';
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2.5;
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeRect(bx, by, boxW, boxH);

  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Courier New';
  ctx.fillStyle = '#f87171';
  ctx.fillText('MISSION FAILED', width / 2, by + 58);

  ctx.font = '14px Courier New';
  ctx.fillStyle = '#fca5a5';
  ctx.fillText(state.gameOverReason || 'VESSEL LOST IN THE DEEPFIELD', width / 2, by + 95);

  ctx.font = '12px Courier New';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`DATA CORES RECOVERED: ${state.ship.cores} / ${WORLD.goalCores}`, width / 2, by + 145);
  ctx.fillText(`SURVEY SITES EXPLORED: ${state.sites.filter((s) => s.scanned).length}`, width / 2, by + 175);

  ctx.font = 'bold 14px Courier New';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('PRESS [R] TO REBOOT SURVEY VESSEL', width / 2, by + 245);

  ctx.restore();
}
