// render.js — every pixel the game draws on canvas.
// One job: paint the sector, the ship and the effects. No game logic
// lives here; it only reads state and draws it.

import { WORLD_WIDTH, WORLD_HEIGHT, KIND_STYLE, REFUEL_RADIUS } from "./config.js";

export function drawSector(ctx, view, sector, ship, effects, time) {
  const { camX, camY, width, height } = view;
  ctx.fillStyle = "#04060f";
  ctx.fillRect(0, 0, width, height);

  // Nebula clouds, far parallax.
  for (const neb of sector.nebulae) {
    const nx = neb.x * 0.85 - camX * 0.3;
    const ny = neb.y * 0.85 - camY * 0.3;
    const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.radius);
    grad.addColorStop(0, hexToRgba(neb.color, neb.alpha));
    grad.addColorStop(1, hexToRgba(neb.color, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(nx, ny, neb.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parallax starfield: three depth layers drift at different rates.
  for (const star of sector.stars) {
    const factor = 0.35 + star.layer * 0.22;
    let sx = (star.x * factor - camX * factor) % WORLD_WIDTH;
    let sy = (star.y * factor - camY * factor) % WORLD_HEIGHT;
    if (sx < 0) sx += WORLD_WIDTH;
    if (sy < 0) sy += WORLD_HEIGHT;
    // Wrap the starfield around the viewport so edges never go bare.
    sx = ((sx % (width + 40)) + width + 40) % (width + 40) - 20;
    sy = ((sy % (height + 40)) + height + 40) % (height + 40) - 20;
    const tw = 0.55 + 0.45 * Math.sin(time / 700 + star.twinkle);
    ctx.fillStyle = star.warm
      ? "rgba(255, 220, 160, " + (tw * 0.9).toFixed(3) + ")"
      : "rgba(220, 235, 255, " + (tw * 0.9).toFixed(3) + ")";
    ctx.fillRect(sx, sy, star.size, star.size);
  }

  // Sector border, faint so the pilot knows where the map ends.
  ctx.strokeStyle = "rgba(120, 180, 255, 0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(-camX, -camY, WORLD_WIDTH, WORLD_HEIGHT);

  drawDepots(ctx, sector, camX, camY);
  for (const site of sector.sites) drawSite(ctx, site, camX, camY, time);
  drawAsteroids(ctx, sector, camX, camY);
  drawBeacon(ctx, ship, camX, camY, time);
  drawShip(ctx, ship, camX, camY);
  drawEffects(ctx, effects, camX, camY);
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
}

function drawDepots(ctx, sector, camX, camY) {
  for (const depot of sector.depots) {
    const x = depot.x - camX;
    const y = depot.y - camY;
    ctx.strokeStyle = "#39d98a";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 18, y - 12, 36, 24);
    ctx.fillStyle = "#39d98a";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText("FUEL", x, y - 20);
    // Thin dashed ring marks the refuel radius — no big wash of color.
    ctx.strokeStyle = "rgba(57, 217, 138, 0.45)";
    ctx.setLineDash([5, 7]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, REFUEL_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawSite(ctx, site, camX, camY, time) {
  const x = site.x - camX;
  const y = site.y - camY;
  if (site.field) {
    // Asteroid field: a dusty ring marking the claim zone.
    ctx.strokeStyle = "rgba(168, 159, 145, 0.5)";
    ctx.setLineDash([8, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(168, 159, 145, 0.12)";
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.fill();
    drawSiteLabel(ctx, site, x, y);
    return;
  }
  if (site.derelict) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time / 2400) * 0.05);
    ctx.fillStyle = "#c9ced6";
    ctx.fillRect(-26, -8, 52, 16);
    ctx.fillStyle = "#8a8f98";
    ctx.fillRect(-10, -20, 20, 40);
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.arc(18, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(255, 210, 63, 0.7)";
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawSiteLabel(ctx, site, x, y);
    return;
  }

  // Planet body with a banded surface and a soft atmosphere rim.
  const style = KIND_STYLE[site.kind] || KIND_STYLE["dead world"];
  const grad = ctx.createRadialGradient(x - site.radius * 0.3, y - site.radius * 0.35, site.radius * 0.1, x, y, site.radius);
  grad.addColorStop(0, style.sea);
  grad.addColorStop(0.65, style.land);
  grad.addColorStop(1, style.spot);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface bands.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, site.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = hexToRgba(style.spot, 0.35);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + i * site.radius * 0.34, site.radius * 1.05, site.radius * 0.13, 0.12 * i, 0, Math.PI * 2);
    ctx.fill();
  }
  if (site.kind === "gas giant") {
    ctx.strokeStyle = "rgba(255, 245, 220, 0.5)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, site.radius * 1.45, site.radius * 0.32, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (site.kind === "crystal world") {
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      const px = x + Math.cos(a) * site.radius * 0.55;
      const py = y + Math.sin(a) * site.radius * 0.55;
      ctx.beginPath();
      ctx.moveTo(px, py - 9);
      ctx.lineTo(px + 5, py + 4);
      ctx.lineTo(px - 5, py + 4);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  // Atmosphere rim.
  ctx.strokeStyle = hexToRgba(site.color, 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, site.radius, 0, Math.PI * 2);
  ctx.stroke();

  // Chart status ring: gold when scanned, green tick when harvested.
  if (site.scanned && !site.harvested) {
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (site.harvested) {
    ctx.strokeStyle = "#39d98a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#39d98a";
    ctx.font = "bold 16px monospace";
    ctx.textAlign = "center";
    ctx.fillText("✓", x, y - site.radius - 18);
  }
  drawSiteLabel(ctx, site, x, y);
}

function drawSiteLabel(ctx, site, x, y) {
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(4, 6, 15, 0.7)";
  const label = site.name;
  const w = ctx.measureText(label).width + 12;
  ctx.fillRect(x - w / 2, y + site.radius + 6, w, 18);
  ctx.fillStyle = site.scanned ? "#ffd23f" : "#eaf2ff";
  ctx.fillText(label, x, y + site.radius + 19);
  if (site.scanned && !site.harvested) {
    ctx.font = "11px monospace";
    ctx.fillStyle = "#9fd8ef";
    ctx.fillText(site.resource + " · " + site.value + " cr", x, y + site.radius + 36);
  }
}

function drawAsteroids(ctx, sector, camX, camY) {
  for (const rock of sector.asteroids) {
    const x = rock.x - camX;
    const y = rock.y - camY;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = "rgb(" + Math.floor(140 * rock.shade) + ", " + Math.floor(132 * rock.shade) + ", " + Math.floor(120 * rock.shade) + ")";
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.4);
    ctx.lineTo(-rock.radius * 0.3, -rock.radius);
    ctx.lineTo(rock.radius * 0.8, -rock.radius * 0.5);
    ctx.lineTo(rock.radius, rock.radius * 0.5);
    ctx.lineTo(rock.radius * 0.2, rock.radius);
    ctx.lineTo(-rock.radius * 0.7, rock.radius * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

function drawBeacon(ctx, ship, camX, camY, time) {
  if (!ship.beacon) return;
  const x = ship.beacon.x - camX;
  const y = ship.beacon.y - camY;
  const pulse = 10 + 3 * Math.sin(time / 200);
  ctx.strokeStyle = "#39d98a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 16, y);
  ctx.lineTo(x - 6, y);
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + 16, y);
  ctx.moveTo(x, y - 16);
  ctx.lineTo(x, y - 6);
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x, y + 16);
  ctx.stroke();
  ctx.font = "bold 11px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "#39d98a";
  ctx.fillText("NAV", x, y - 18);
}

function drawShip(ctx, ship, camX, camY) {
  const x = ship.x - camX;
  const y = ship.y - camY;
  // Engine trail.
  ctx.strokeStyle = "rgba(255, 180, 80, 0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < ship.trail.length; i++) {
    const p = ship.trail[i];
    const px = p.x - camX;
    const py = p.y - camY;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    ctx.fillStyle = "#ffb450";
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 26 + Math.random() * 8);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Kestrel silhouette: a swept survey dart, white hull, cyan canopy.
  ctx.fillStyle = "#eaf2ff";
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#35c8ff";
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(53, 200, 255, 0.6)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawEffects(ctx, effects, camX, camY) {
  for (const p of effects.particles) {
    const x = p.x - camX;
    const y = p.y - camY;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (effects.scanRing) {
    const ring = effects.scanRing;
    const x = ring.x - camX;
    const y = ring.y - camY;
    const progress = 1 - ring.life / ring.maxLife;
    ctx.strokeStyle = "rgba(53, 200, 255, " + (1 - progress).toFixed(3) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 20 + progress * 320, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 210, 63, " + (1 - progress).toFixed(3) + ")";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, 20 + progress * 260, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawMinimap(canvas, sector, ship) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const sx = w / WORLD_WIDTH;
  const sy = h / WORLD_HEIGHT;
  ctx.fillStyle = "rgba(4, 8, 20, 0.9)";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(120, 180, 255, 0.35)";
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
  for (const site of sector.sites) {
    ctx.fillStyle = site.harvested ? "#39d98a" : site.scanned ? "#ffd23f" : "#eaf2ff";
    ctx.beginPath();
    ctx.arc(site.x * sx, site.y * sy, site.field ? 7 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const depot of sector.depots) {
    ctx.fillStyle = "#39d98a";
    ctx.fillRect(depot.x * sx - 2, depot.y * sy - 2, 4, 4);
  }
  if (ship.beacon) {
    ctx.strokeStyle = "#39d98a";
    ctx.beginPath();
    ctx.arc(ship.beacon.x * sx, ship.beacon.y * sy, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#35c8ff";
  ctx.beginPath();
  ctx.arc(ship.x * sx, ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#35c8ff";
  ctx.strokeRect(ship.x * sx - 6, ship.y * sy - 6, 12, 12);
}
