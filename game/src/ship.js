// ship.js — the SS Kestrel's physics and condition.
// One job: hold the ship's position, velocity, fuel and hull, and
// move it one frame at a time with real inertia and drift.

import {
  SHIP_START, SHIP_RADIUS, THRUST_POWER, MAX_SPEED, DRAG,
  BRAKE_POWER, FUEL_MAX, FUEL_BURN_PER_THRUST, HULL_MAX,
  WORLD_WIDTH, WORLD_HEIGHT, AUTOPILOT_SPEED, AUTOPILOT_ARRIVE,
} from "./config.js";

export function createShip() {
  return {
    x: SHIP_START.x,
    y: SHIP_START.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: SHIP_RADIUS,
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    thrusting: false,
    beacon: null,
    autopilot: false,
    lastCollision: 0,
    trail: [],
  };
}

// Apply one frame of thrust in a direction. Returns true if fuel burned.
export function applyThrust(ship, dx, dy) {
  if (ship.fuel <= 0) return false;
  const len = Math.hypot(dx, dy);
  if (len === 0) return false;
  const nx = dx / len;
  const ny = dy / len;
  ship.vx += nx * THRUST_POWER;
  ship.vy += ny * THRUST_POWER;
  ship.angle = Math.atan2(ny, nx);
  ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_PER_THRUST);
  ship.thrusting = true;
  return true;
}

// Steer toward the nav beacon. The ship still drifts: autopilot only
// adds thrust, it never cancels velocity for free.
export function applyAutopilot(ship) {
  if (!ship.autopilot || !ship.beacon) return;
  const dx = ship.beacon.x - ship.x;
  const dy = ship.beacon.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < AUTOPILOT_ARRIVE) {
    ship.autopilot = false;
    ship.beacon = null;
    return;
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed < AUTOPILOT_SPEED) {
    applyThrust(ship, dx, dy);
  }
}

// One physics step: drag, clamp speed, integrate, keep inside the sector.
export function stepShip(ship) {
  ship.vx *= DRAG;
  ship.vy *= DRAG;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx;
  ship.y += ship.vy;
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > WORLD_WIDTH - 40) { ship.x = WORLD_WIDTH - 40; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > WORLD_HEIGHT - 40) { ship.y = WORLD_HEIGHT - 40; ship.vy = -Math.abs(ship.vy) * 0.4; }
  ship.thrusting = false;
}

// Hard brake: Space. Kills most velocity at once, costs no fuel.
export function applyBrake(ship) {
  ship.vx *= BRAKE_POWER;
  ship.vy *= BRAKE_POWER;
  if (Math.hypot(ship.vx, ship.vy) < 0.05) {
    ship.vx = 0;
    ship.vy = 0;
  }
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function isStranded(ship) {
  return ship.fuel <= 0 && shipSpeed(ship) < 0.08;
}

export function isDestroyed(ship) {
  return ship.hull <= 0;
}

// Top the tanks up by an amount, never past full. One place owns the
// fuel cap so scan bonuses and depot refills cannot disagree about it.
export function refuelShip(ship, amount) {
  ship.fuel = Math.min(FUEL_MAX, ship.fuel + amount);
}
