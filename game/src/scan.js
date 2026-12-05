// scan.js — scanning, harvesting and the discovery log.
// One job: turn a nearby body into knowledge (scan) and then into
// credits (harvest), and remember everything found in the log.

import { SCAN_RANGE, HARVEST_RANGE, FUEL_SCAN_COST, ICE_REFUEL_BONUS, REFUEL_RADIUS } from "./config.js";
import { nearestSite, distance } from "./world.js";
import { refuelShip } from "./ship.js";

export function createSurvey() {
  return {
    credits: 0,
    cargo: {},
    scannedCount: 0,
    harvestedCount: 0,
    log: [],
    missionTime: 0,
  };
}

export function formatClock(seconds) {
  const total = Math.floor(seconds);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return mm + ":" + ss;
}

export function addLog(survey, text) {
  const entry = "[" + formatClock(survey.missionTime) + "] " + text;
  survey.log.unshift(entry);
  if (survey.log.length > 40) survey.log.pop();
  return entry;
}

// Scan the nearest site in range. Costs fuel, reveals resource + value.
export function tryScan(survey, ship, sites) {
  const { site, edgeDistance } = nearestSite(sites, ship.x, ship.y);
  if (!site || edgeDistance > SCAN_RANGE) {
    return { ok: false, reason: "No body in scan range. Fly closer — within 300 of a planet, station or belt." };
  }
  if (site.scanned) {
    return { ok: false, reason: site.name + " is already charted." };
  }
  if (ship.fuel < FUEL_SCAN_COST) {
    return { ok: false, reason: "Not enough fuel to run the scanner." };
  }
  ship.fuel = Math.max(0, ship.fuel - FUEL_SCAN_COST);
  site.scanned = true;
  survey.scannedCount += 1;
  addLog(survey, "Scanned " + site.name + " (" + site.kind + ") — " + site.resource + " x" + site.amount + ", worth " + site.value + " cr");
  return { ok: true, site, reason: site.name + " charted: " + site.resource + " worth " + site.value + " cr" };
}

// Harvest a scanned site in range. Credits land, cargo grows.
export function tryHarvest(survey, ship, sites) {
  const { site, edgeDistance } = nearestSite(sites, ship.x, ship.y);
  if (!site || edgeDistance > HARVEST_RANGE) {
    return { ok: false, reason: "Nothing to harvest in range. Get within 210 of a scanned body." };
  }
  if (!site.scanned) {
    return { ok: false, reason: site.name + " is uncharted — scan it first (E)." };
  }
  if (site.harvested) {
    return { ok: false, reason: site.name + " is already harvested dry." };
  }
  site.harvested = true;
  survey.harvestedCount += 1;
  survey.credits += site.value;
  survey.cargo[site.resource] = (survey.cargo[site.resource] || 0) + site.amount;
  if (site.refuels) {
    refuelShip(ship, ICE_REFUEL_BONUS);
  }
  addLog(survey, "Harvested " + site.name + " — " + site.resource + " x" + site.amount + " (+" + site.value + " cr)" + (site.refuels ? " — tanks topped up +" + ICE_REFUEL_BONUS + " fuel" : ""));
  return { ok: true, site, reason: "+" + site.value + " cr — " + site.resource + " x" + site.amount + " secured" };
}

// Slow refuel while parked near a depot or an ice-bearing site.
export function refuelNear(ship, sector) {
  for (const depot of sector.depots) {
    if (distance(ship.x, ship.y, depot.x, depot.y) < REFUEL_RADIUS) return true;
  }
  for (const site of sector.sites) {
    if (site.refuels && distance(ship.x, ship.y, site.x, site.y) < site.radius + REFUEL_RADIUS) return true;
  }
  return false;
}
