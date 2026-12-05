// shots.js — deterministic screenshot staging.
// One job: given ?shot=cover|scan|harvest|victory&seed=7, put the
// game into a striking, reproducible scene for screenshots.
// The normal game never calls this; it only reads the URL query.

import { addLog } from "./scan.js";
import { distance, findSite } from "./world.js";

export function parseShotQuery(search) {
  const params = new URLSearchParams(search || "");
  const shot = params.get("shot");
  const seed = parseInt(params.get("seed") || "7", 10);
  return {
    shot: ["cover", "scan", "harvest", "victory"].includes(shot) ? shot : null,
    seed: Number.isFinite(seed) ? seed : 7,
  };
}

// Stage a scene. Mutates game state only when a shot was requested.
export function stageShot(game, shot) {
  if (!shot) return false;
  const { ship, sector, survey, effects } = game;
  game.state = "playing";

  if (shot === "cover") {
    // Ship cruising past Kessho, the crystal world, mid-sector.
    const kessho = findSite(sector, "kessho");
    ship.x = kessho.x - 110;
    ship.y = kessho.y + 230;
    ship.vx = 2.2;
    ship.vy = -0.8;
    ship.angle = -0.4;
    survey.missionTime = 142;
    addLog(survey, "Departed Depot Vesta — Kestrel survey run 07 underway");
    addLog(survey, "Scanned Thalos Prime (ice world) — Water Ice x14, worth 60 cr");
    addLog(survey, "Harvested Thalos Prime — Water Ice x14 (+60 cr) — tanks topped up +25 fuel");
    survey.credits = 60;
    survey.cargo["Water Ice"] = 14;
    survey.scannedCount = 1;
    survey.harvestedCount = 1;
    findSite(sector, "thalos").scanned = true;
    findSite(sector, "thalos").harvested = true;
    game.toast = "Sector Kestrel-7 — 10 sites to chart, 500 cr to win";
    game.toastUntil = performance.now() + 60000;
    return true;
  }

  if (shot === "scan") {
    // Parked in scan range of Virelle, scan ring bursting outward.
    const virelle = findSite(sector, "virelle");
    ship.x = virelle.x - virelle.radius - 130;
    ship.y = virelle.y + 60;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0;
    virelle.scanned = true;
    survey.scannedCount = 3;
    survey.missionTime = 386;
    survey.credits = 60;
    survey.cargo["Water Ice"] = 14;
    findSite(sector, "thalos").scanned = true;
    findSite(sector, "thalos").harvested = true;
    findSite(sector, "kessho").scanned = true;
    survey.scannedCount = 3;
    addLog(survey, "Scanned Virelle (jungle world) — Bio Samples x10, worth 80 cr");
    addLog(survey, "Scanned Kessho (crystal world) — Xenocrystals x12, worth 120 cr");
    addLog(survey, "Harvested Thalos Prime — Water Ice x14 (+60 cr)");
    effects.scanRing = { x: virelle.x, y: virelle.y, life: 900, maxLife: 900 };
    game.toast = "SCAN COMPLETE — Virelle: Bio Samples worth 80 cr";
    game.toastUntil = performance.now() + 60000;
    return true;
  }

  if (shot === "harvest") {
    // Just harvested Kessho's Xenocrystals, credits jumping.
    const kessho = findSite(sector, "kessho");
    ship.x = kessho.x - kessho.radius - 90;
    ship.y = kessho.y + 110;
    ship.vx = 0.6;
    ship.vy = -0.4;
    ship.angle = -0.6;
    kessho.scanned = true;
    kessho.harvested = true;
    survey.scannedCount = 3;
    survey.harvestedCount = 3;
    survey.credits = 260;
    survey.cargo["Water Ice"] = 14;
    survey.cargo["Bio Samples"] = 10;
    survey.cargo["Xenocrystals"] = 12;
    survey.missionTime = 612;
    findSite(sector, "thalos").scanned = true;
    findSite(sector, "thalos").harvested = true;
    findSite(sector, "virelle").scanned = true;
    findSite(sector, "virelle").harvested = true;
    addLog(survey, "Harvested Kessho — Xenocrystals x12 (+120 cr)");
    addLog(survey, "Harvested Virelle — Bio Samples x10 (+80 cr)");
    addLog(survey, "Harvested Thalos Prime — Water Ice x14 (+60 cr)");
    spawnBurst(effects, ship.x, ship.y, "#c77dff", 26);
    game.toast = "+120 cr — Xenocrystals x12 secured in cargo";
    game.toastUntil = performance.now() + 60000;
    return true;
  }

  if (shot === "victory") {
    // All ten sites charted, 730 credits: the win screen over the sector.
    for (const site of sector.sites) {
      site.scanned = true;
      site.harvested = true;
      survey.cargo[site.resource] = site.amount;
    }
    survey.scannedCount = 10;
    survey.harvestedCount = 10;
    survey.credits = 730;
    survey.missionTime = 1247;
    // Park between Kessho and Durnak so two worlds frame the win screen.
    ship.x = 2900;
    ship.y = 1000;
    ship.vx = 0;
    ship.vy = 0;
    addLog(survey, "Harvested SS Meridian Wreck — Salvage Cache x9 (+65 cr)");
    addLog(survey, "Harvested Krell Belt — Titanium Ore x13 (+45 cr)");
    addLog(survey, "Harvested Zephar — Dark Matter Traces x8 (+110 cr)");
    addLog(survey, "SECTOR CHARTED — all 10 sites surveyed, 730 cr banked");
    game.state = "won";
    game.winTime = survey.missionTime;
    return true;
  }
  return false;
}

export function spawnBurst(effects, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 2.4;
    effects.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 1.5 + Math.random() * 2.5,
      color,
      life: 500 + Math.random() * 500,
      maxLife: 1000,
    });
  }
}

export function nearestUnscannedHint(sector, ship) {
  let best = null;
  let bestDist = Infinity;
  for (const site of sector.sites) {
    if (site.scanned) continue;
    const d = distance(ship.x, ship.y, site.x, site.y);
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}
