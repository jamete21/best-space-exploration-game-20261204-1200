// main.js — the game loop, the states, and the HUD.
// One job: wire every module together and run the game. It owns the
// title / playing / paused / won / lost states and the DOM readouts.

import { DEFAULT_SEED, WIN_CREDITS, WIN_SITES, REFUEL_RATE, ASTEROID_DAMAGE, COLLISION_COOLDOWN_MS } from "./config.js";
import { buildSector, distance } from "./world.js";
import { createShip, applyThrust, applyAutopilot, stepShip, applyBrake, shipSpeed, isStranded, isDestroyed, refuelShip } from "./ship.js";
import { createInput, attachInput, wasPressed, isHeld, thrustVector, endFrameInput, takeClick } from "./input.js";
import { createSurvey, tryScan, tryHarvest, refuelNear, addLog, formatClock } from "./scan.js";
import { drawSector, drawMinimap } from "./render.js";
import { unlockAudio, playScan, playHarvest, playThud, playError, playVictory, playRefuel, playBeacon, setMuted, isMuted } from "./audio.js";
import { parseShotQuery, stageShot, spawnBurst, nearestUnscannedHint } from "./shots.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const minimap = document.getElementById("minimap");
const toastEl = document.getElementById("toast");
const logEl = document.getElementById("log-list");
const objectiveEl = document.getElementById("objective");
const hintEl = document.getElementById("hint");
const fuelBar = document.getElementById("fuel-bar");
const fuelText = document.getElementById("fuel-text");
const hullBar = document.getElementById("hull-bar");
const hullText = document.getElementById("hull-text");
const creditsEl = document.getElementById("credits");
const cargoEl = document.getElementById("cargo");
const clockEl = document.getElementById("clock");
const speedEl = document.getElementById("speed");

const titleScreen = document.getElementById("title-screen");
const pauseScreen = document.getElementById("pause-screen");
const endScreen = document.getElementById("end-screen");
const endTitle = document.getElementById("end-title");
const endText = document.getElementById("end-text");
const endStats = document.getElementById("end-stats");

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const query = parseShotQuery(window.location.search);
const sector = buildSector(query.seed);

const game = {
  state: "title",
  seed: query.seed,
  ship: createShip(),
  sector,
  survey: createSurvey(),
  effects: { particles: [], scanRing: null, shake: 0 },
  toast: "",
  toastUntil: 0,
  strandedTimer: 0,
  strandedSince: 0,
  refuelSoundAt: 0,
  winTime: 0,
  loseReason: "",
  camX: 0,
  camY: 0,
};

const input = createInput();
attachInput(input, canvas, (key) => {
  unlockAudio();
  if (key === "m") setMuted(!isMuted());
});

// Exposed for play-testing and debugging from the console.
window.__kestrel = game;

function showToast(text, ms) {
  game.toast = text;
  game.toastUntil = performance.now() + (ms || 3200);
}

function resetGame() {
  const fresh = buildSector(game.seed);
  game.sector = fresh;
  game.ship = createShip();
  game.survey = createSurvey();
  game.effects = { particles: [], scanRing: null, shake: 0 };
  game.state = "playing";
  game.strandedTimer = 0;
  game.strandedSince = 0;
  game.toast = "";
  game.winTime = 0;
  game.loseReason = "";
  titleScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  endScreen.classList.add("hidden");
  addLog(game.survey, "Kestrel away — survey run started, seed " + game.seed);
  showToast("Chart all 10 sites and bank " + WIN_CREDITS + " cr. Fly safe, Prospector.", 4200);
}

function startFromTitle() {
  resetGame();
}

function endGame(won, reason) {
  game.state = won ? "won" : "lost";
  if (won) {
    game.winTime = game.survey.missionTime;
    playVictory();
    endTitle.textContent = "★ SECTOR CHARTED ★";
    endTitle.className = "win";
    endText.textContent = "Every site surveyed, every claim staked. The Kestrel sector is yours, Prospector.";
  } else {
    game.loseReason = reason;
    endTitle.textContent = "✕ MISSION LOST ✕";
    endTitle.className = "lose";
    endText.textContent = reason;
  }
  endStats.textContent =
    "Credits: " + game.survey.credits + " cr · Sites charted: " + game.survey.scannedCount +
    "/10 · Harvested: " + game.survey.harvestedCount + " · Time: " + formatClock(game.survey.missionTime) +
    " · Hull: " + Math.max(0, Math.round(game.ship.hull)) + "% · Fuel: " + Math.max(0, Math.round(game.ship.fuel)) + "%";
  endScreen.classList.remove("hidden");
}

function checkWinLose() {
  if (game.survey.scannedCount >= WIN_SITES && game.survey.credits >= WIN_CREDITS) {
    endGame(true, "");
    return;
  }
  if (isDestroyed(game.ship)) {
    endGame(false, "Hull breached — the Kestrel broke apart on the rocks. Press R to fly again.");
    return;
  }
  if (isStranded(game.ship)) {
    if (!game.strandedSince) game.strandedSince = performance.now();
    else if (performance.now() - game.strandedSince > 2500) {
      endGame(false, "Out of fuel and adrift — no thrust, no rescue in range. Press R to fly again.");
    }
  } else {
    game.strandedSince = 0;
  }
}

function handleClick() {
  const click = takeClick(input);
  if (!click || game.state !== "playing") return;
  const worldX = click.x + game.camX;
  const worldY = click.y + game.camY;
  // Clicking a body in scan range scans it; any other click sets a beacon.
  for (const site of game.sector.sites) {
    if (distance(worldX, worldY, site.x, site.y) < site.radius + 40) {
      const edge = distance(game.ship.x, game.ship.y, site.x, site.y) - site.radius;
      if (edge < 300) {
        doScan();
        return;
      }
      break;
    }
  }
  game.ship.beacon = { x: worldX, y: worldY };
  game.ship.autopilot = true;
  playBeacon();
  showToast("Nav beacon set — autopilot engaged", 2000);
}

function doScan() {
  const result = tryScan(game.survey, game.ship, game.sector.sites);
  if (result.ok) {
    const site = result.site;
    game.effects.scanRing = { x: site.x, y: site.y, life: 900, maxLife: 900 };
    spawnBurst(game.effects, site.x, site.y, "#35c8ff", 18);
    playScan();
    showToast("SCAN COMPLETE — " + site.name + ": " + site.resource + " worth " + site.value + " cr", 3600);
  } else {
    playError();
    showToast(result.reason, 2600);
  }
}

function doHarvest() {
  const result = tryHarvest(game.survey, game.ship, game.sector.sites);
  if (result.ok) {
    const site = result.site;
    spawnBurst(game.effects, game.ship.x, game.ship.y, "#ffd23f", 30);
    playHarvest();
    showToast(result.reason, 3600);
  } else {
    playError();
    showToast(result.reason, 2600);
  }
}

function updatePlaying(dt) {
  const ship = game.ship;
  const survey = game.survey;
  survey.missionTime += dt;

  const tv = thrustVector(input);
  if (tv.dx !== 0 || tv.dy !== 0) {
    ship.autopilot = false;
    ship.beacon = null;
    if (applyThrust(ship, tv.dx, tv.dy)) {
      spawnBurst(game.effects, ship.x - Math.cos(ship.angle) * 16, ship.y - Math.sin(ship.angle) * 16, "#ffb450", 1);
    }
  }
  if (isHeld(input, " ")) applyBrake(ship);
  applyAutopilot(ship);
  stepShip(ship);

  // Ship trail for the drift feel.
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();

  // Refuel near a depot or an ice-bearing site.
  if (refuelNear(ship, game.sector) && ship.fuel < 100) {
    refuelShip(ship, REFUEL_RATE);
    if (performance.now() - game.refuelSoundAt > 3000) {
      game.refuelSoundAt = performance.now();
      playRefuel();
    }
  }

  // Asteroid collisions: damage, shake, sparks, bounce.
  const now = performance.now();
  for (const rock of game.sector.asteroids) {
    rock.angle += rock.spin;
    rock.x += rock.vx;
    rock.y += rock.vy;
    if (rock.x < 0 || rock.x > 5200) rock.vx *= -1;
    if (rock.y < 0 || rock.y > 3600) rock.vy *= -1;
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    if (d < ship.radius + rock.radius * 0.8) {
      if (now - ship.lastCollision > COLLISION_COOLDOWN_MS) {
        ship.lastCollision = now;
        ship.hull = Math.max(0, ship.hull - ASTEROID_DAMAGE);
        game.effects.shake = 14;
        spawnBurst(game.effects, ship.x, ship.y, "#ff6b35", 22);
        playThud();
        ship.vx = -ship.vx * 0.6;
        ship.vy = -ship.vy * 0.6;
        addLog(survey, "Hull hit in the rocks — -" + ASTEROID_DAMAGE + "% hull (" + Math.round(ship.hull) + "% left)");
        showToast("HULL HIT — " + Math.round(ship.hull) + "% hull remaining", 2400);
      }
    }
  }

  // Particles and scan ring age out.
  for (const p of game.effects.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt * 1000;
  }
  game.effects.particles = game.effects.particles.filter((p) => p.life > 0);
  if (game.effects.scanRing) {
    game.effects.scanRing.life -= dt * 1000;
    if (game.effects.scanRing.life <= 0) game.effects.scanRing = null;
  }
  if (game.effects.shake > 0) game.effects.shake *= 0.88;

  handleClick();
  if (wasPressed(input, "e")) doScan();
  if (wasPressed(input, "f")) doHarvest();
  if (wasPressed(input, "p")) {
    game.state = "paused";
    pauseScreen.classList.remove("hidden");
  }

  checkWinLose();
}

function updateHud() {
  const ship = game.ship;
  const survey = game.survey;
  fuelBar.style.width = Math.max(0, ship.fuel) + "%";
  fuelBar.className = "bar-fill fuel" + (ship.fuel < 25 ? " low" : "");
  fuelText.textContent = "FUEL " + Math.round(ship.fuel) + "%";
  hullBar.style.width = Math.max(0, ship.hull) + "%";
  hullBar.className = "bar-fill hull" + (ship.hull < 30 ? " low" : "");
  hullText.textContent = "HULL " + Math.round(ship.hull) + "%";
  creditsEl.textContent = survey.credits + " cr";
  const cargoBits = Object.entries(survey.cargo).map(([name, n]) => name + " x" + n);
  const shownCargo = cargoBits.slice(0, 3);
  if (cargoBits.length > 3) shownCargo.push("+" + (cargoBits.length - 3) + " more");
  cargoEl.textContent = cargoBits.length ? shownCargo.join(" · ") : "Cargo empty — scan (E), then harvest (F)";
  clockEl.textContent = formatClock(survey.missionTime);
  speedEl.textContent = shipSpeed(ship).toFixed(1) + " u/s";
  objectiveEl.textContent =
    "Chart " + survey.scannedCount + "/10 sites · " + survey.credits + "/" + WIN_CREDITS +
    " cr" + (survey.scannedCount >= WIN_SITES ? " — bank " + WIN_CREDITS + " cr to win!" : "");
  const next = nearestUnscannedHint(game.sector, ship);
  hintEl.textContent = next
    ? "Nearest uncharted: " + next.name + " (" + next.kind + ") — " + Math.round(distance(ship.x, ship.y, next.x, next.y)) + "u away"
    : "All sites charted — harvest to " + WIN_CREDITS + " cr!";
  if (logEl.dataset.count !== String(survey.log.length) || logEl.dataset.first !== survey.log[0]) {
    logEl.dataset.count = String(survey.log.length);
    logEl.dataset.first = survey.log[0] || "";
    logEl.innerHTML = "";
    for (const entry of survey.log.slice(0, 8)) {
      const li = document.createElement("li");
      li.textContent = entry;
      logEl.appendChild(li);
    }
  }
  if (game.toast && performance.now() < game.toastUntil) {
    toastEl.textContent = game.toast;
    toastEl.classList.remove("hidden");
  } else {
    toastEl.classList.add("hidden");
  }
  drawMinimap(minimap, game.sector, ship);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (wasPressed(input, "r") && game.state !== "title") resetGame();
  if (game.state === "paused" && wasPressed(input, "p")) {
    game.state = "playing";
    pauseScreen.classList.add("hidden");
    // Eat this press: without this the same tap re-pauses in updatePlaying.
    input.pressed.delete("p");
  }

  if (game.state === "playing") updatePlaying(dt);

  // Camera follows the ship, with shake on collisions.
  const shakeX = game.effects.shake ? (Math.random() - 0.5) * game.effects.shake : 0;
  const shakeY = game.effects.shake ? (Math.random() - 0.5) * game.effects.shake : 0;
  game.camX = Math.max(0, Math.min(5200 - canvas.width, game.ship.x - canvas.width / 2)) + shakeX;
  game.camY = Math.max(0, Math.min(3600 - canvas.height, game.ship.y - canvas.height / 2)) + shakeY;

  drawSector(ctx, { camX: game.camX, camY: game.camY, width: canvas.width, height: canvas.height }, game.sector, game.ship, game.effects, now);
  if (game.state !== "title") updateHud();
  endFrameInput(input);
  requestAnimationFrame(frame);
}

document.getElementById("start-btn").addEventListener("click", () => {
  unlockAudio();
  startFromTitle();
});
document.getElementById("resume-btn").addEventListener("click", () => {
  game.state = "playing";
  pauseScreen.classList.add("hidden");
});
document.getElementById("restart-btn").addEventListener("click", resetGame);
document.getElementById("again-btn").addEventListener("click", resetGame);
window.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && game.state === "title") startFromTitle();
});

// The opening log line goes in first, so staged screenshot logs sit on top.
addLog(game.survey, "Kestrel survey run — sector Kestrel-7, seed " + game.seed + ". 10 sites, 500 cr to win.");

// Screenshot staging runs after the game object exists, before the loop.
if (query.shot) {
  titleScreen.classList.add("hidden");
  stageShot(game, query.shot);
  if (game.state === "won") endGame(true, "");
}

requestAnimationFrame(frame);
