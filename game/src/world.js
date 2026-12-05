// world.js — builds the sector from a seed.
// One job: turn config + rng into the stars, nebulae, asteroids and
// the ten chart sites the pilot must find. Deterministic by seed.

import {
  WORLD_WIDTH, WORLD_HEIGHT, PLANETS, DERELICT, ASTEROID_FIELD,
  DEPOTS, ASTEROID_COUNT, STAR_COUNT, NEBULA_COUNT,
} from "./config.js";
import { makeRng, randFloat, randInt } from "./rng.js";

export function buildSector(seed) {
  const rng = makeRng(seed);

  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      size: randFloat(rng, 0.6, 2.4),
      layer: randInt(rng, 0, 2),
      twinkle: randFloat(rng, 0, Math.PI * 2),
      warm: rng() < 0.22,
    });
  }

  const nebulae = [];
  const nebulaColors = ["#3b2a6b", "#143d5e", "#5e1f3d", "#1f4d3a", "#4d3a10"];
  for (let i = 0; i < NEBULA_COUNT; i++) {
    nebulae.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      radius: randFloat(rng, 320, 640),
      color: nebulaColors[i % nebulaColors.length],
      alpha: randFloat(rng, 0.10, 0.20),
    });
  }

  // The ten chart sites: eight planets, the derelict, the belt.
  const sites = PLANETS.map((p) => ({
    id: p.id, name: p.name, kind: p.kind, resource: p.resource,
    amount: p.amount, value: p.value, x: p.x, y: p.y,
    radius: p.radius, color: p.color, ring: p.ring,
    refuels: p.refuels, scanned: false, harvested: false,
  }));
  sites.push({
    id: DERELICT.id, name: DERELICT.name, kind: DERELICT.kind,
    resource: DERELICT.resource, amount: DERELICT.amount,
    value: DERELICT.value, x: DERELICT.x, y: DERELICT.y,
    radius: DERELICT.radius, color: DERELICT.color, ring: DERELICT.ring,
    refuels: false, scanned: false, harvested: false, derelict: true,
  });
  sites.push({
    id: ASTEROID_FIELD.id, name: ASTEROID_FIELD.name, kind: ASTEROID_FIELD.kind,
    resource: ASTEROID_FIELD.resource, amount: ASTEROID_FIELD.amount,
    value: ASTEROID_FIELD.value, x: ASTEROID_FIELD.x, y: ASTEROID_FIELD.y,
    radius: ASTEROID_FIELD.radius, color: ASTEROID_FIELD.color,
    ring: ASTEROID_FIELD.ring, refuels: true, scanned: false,
    harvested: false, field: true,
  });

  // Asteroids cluster inside the Krell Belt, with a few lone drifters.
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    const inBelt = i < ASTEROID_COUNT - 6;
    const cx = inBelt ? ASTEROID_FIELD.x : rng() * WORLD_WIDTH;
    const cy = inBelt ? ASTEROID_FIELD.y : rng() * WORLD_HEIGHT;
    const spread = inBelt ? ASTEROID_FIELD.radius * 0.92 : 0;
    const angle = rng() * Math.PI * 2;
    const dist = inBelt ? Math.sqrt(rng()) * spread : 0;
    asteroids.push({
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist,
      radius: randFloat(rng, 9, 26),
      spin: randFloat(rng, -0.02, 0.02),
      angle: rng() * Math.PI * 2,
      vx: randFloat(rng, -0.12, 0.12),
      vy: randFloat(rng, -0.12, 0.12),
      shade: randFloat(rng, 0.55, 1),
    });
  }

  const depots = DEPOTS.map((d) => ({ ...d }));

  return { seed, stars, nebulae, sites, asteroids, depots };
}

// Distance between two points, used all over the game.
export function distance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

// The nearest site to a point, with its distance attached.
export function nearestSite(sites, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const site of sites) {
    const d = distance(x, y, site.x, site.y) - site.radius;
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return { site: best, edgeDistance: bestDist };
}

// Look a chart site up by id (used by the screenshot staging).
export function findSite(sector, id) {
  return sector.sites.find((site) => site.id === id);
}
