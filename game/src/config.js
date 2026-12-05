// config.js — every constant and every named place in the Kestrel sector.
// One job: hold the numbers and the planet definitions so the rest of the
// game never hard-codes a value or a name twice.

export const GAME_TITLE = "Starlight Prospector";
export const SHIP_NAME = "SS Kestrel";
export const DEFAULT_SEED = 7;

export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 3600;

export const WIN_CREDITS = 500;
export const WIN_SITES = 10;

export const SHIP_START = { x: 620, y: 2950 };
export const SHIP_RADIUS = 14;
export const THRUST_POWER = 0.16;
export const MAX_SPEED = 5.2;
export const DRAG = 0.992;
export const BRAKE_POWER = 0.94;
export const FUEL_MAX = 100;
export const FUEL_BURN_PER_THRUST = 0.055;
export const FUEL_SCAN_COST = 2;
export const HULL_MAX = 100;
export const ASTEROID_DAMAGE = 8;
export const COLLISION_COOLDOWN_MS = 1000;

export const SCAN_RANGE = 300;
export const HARVEST_RANGE = 210;
export const REFUEL_RADIUS = 170;
export const REFUEL_RATE = 0.09;
export const ICE_REFUEL_BONUS = 25;

export const AUTOPILOT_SPEED = 3.4;
export const AUTOPILOT_ARRIVE = 26;

// The eight planets, the derelict station and the asteroid field.
// value is the credit value of one full harvest. Total harvestable
// credits across all ten sites is 730, so 500 is reachable but the
// pilot must choose a route instead of grabbing the nearest rock.
export const PLANETS = [
  { id: "thalos", name: "Thalos Prime", kind: "ice world", resource: "Water Ice", amount: 14, value: 60, x: 700, y: 620, radius: 64, color: "#bfe8ff", ring: "#7fc4e8", refuels: true },
  { id: "virelle", name: "Virelle", kind: "jungle world", resource: "Bio Samples", amount: 10, value: 80, x: 1560, y: 520, radius: 74, color: "#58b368", ring: "#2f7d46", refuels: false },
  { id: "kessho", name: "Kessho", kind: "crystal world", resource: "Xenocrystals", amount: 12, value: 120, x: 2460, y: 720, radius: 58, color: "#c77dff", ring: "#8e44ad", refuels: false },
  { id: "durnak", name: "Durnak", kind: "lava world", resource: "Titanium", amount: 9, value: 70, x: 3320, y: 620, radius: 66, color: "#ff6b35", ring: "#c0392b", refuels: false },
  { id: "ostra", name: "Ostra", kind: "ocean world", resource: "Helium-3", amount: 11, value: 90, x: 4280, y: 940, radius: 80, color: "#2e86ff", ring: "#1a5fb4", refuels: false },
  { id: "zephar", name: "Zephar", kind: "gas giant", resource: "Dark Matter Traces", amount: 8, value: 110, x: 1120, y: 1820, radius: 112, color: "#e8b86d", ring: "#b98a3e", refuels: false },
  { id: "mirage", name: "Mirage", kind: "desert world", resource: "Ancient Data", amount: 7, value: 50, x: 2340, y: 2020, radius: 60, color: "#e0c078", ring: "#a8873f", refuels: false },
  { id: "varkul", name: "Varkul", kind: "dead world", resource: "Relic Alloys", amount: 6, value: 40, x: 3640, y: 1940, radius: 54, color: "#8a8f98", ring: "#5c6068", refuels: false },
];

export const DERELICT = {
  id: "meridian", name: "SS Meridian Wreck", kind: "derelict station",
  resource: "Salvage Cache", amount: 9, value: 65,
  x: 4620, y: 2260, radius: 46, color: "#d8d8d8", ring: "#9a9a9a",
};

export const ASTEROID_FIELD = {
  id: "krell", name: "Krell Belt", kind: "asteroid field",
  resource: "Titanium Ore", amount: 13, value: 45,
  x: 1850, y: 2920, radius: 330, color: "#a89f91", ring: "#7d7466",
};

// Fuel depots are not chart sites: they only sell time back as fuel.
export const DEPOTS = [
  { id: "halcyon", name: "Depot Halcyon", x: 2950, y: 1330, radius: 34 },
  { id: "vesta", name: "Depot Vesta", x: 900, y: 2560, radius: 34 },
];

export const ASTEROID_COUNT = 30;
export const STAR_COUNT = 420;
export const NEBULA_COUNT = 14;

// Planet surface palettes used by the renderer, keyed by kind.
export const KIND_STYLE = {
  "ice world": { sea: "#dff4ff", land: "#9fd8ef", spot: "#ffffff" },
  "jungle world": { sea: "#2e7d46", land: "#58b368", spot: "#1d5c31" },
  "crystal world": { sea: "#7b2fbe", land: "#c77dff", spot: "#e9d5ff" },
  "lava world": { sea: "#7a1f0d", land: "#ff6b35", spot: "#ffd23f" },
  "ocean world": { sea: "#123f7b", land: "#2e86ff", spot: "#7ec8ff" },
  "gas giant": { sea: "#c98f3d", land: "#e8b86d", spot: "#f5d9a8" },
  "desert world": { sea: "#b98d4f", land: "#e0c078", spot: "#8a6a2f" },
  "dead world": { sea: "#4a4d55", land: "#8a8f98", spot: "#2f3238" },
};
