// audio.js — tiny WebAudio beeps, oscillator only, no assets.
// One job: make scan, harvest, collision and victory audible.
// Everything is guarded: no AudioContext exists until the player
// interacts, and nothing here ever throws.

let audioCtx = null;
let muted = false;

function ensureCtx() {
  try {
    if (!audioCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch (err) {
    return null;
  }
}

// Call once from the first user gesture so later beeps are allowed.
export function unlockAudio() {
  ensureCtx();
}

export function setMuted(value) {
  muted = !!value;
}

export function isMuted() {
  return muted;
}

function beep(freq, durationMs, type, volume) {
  if (muted) return;
  try {
    const ctx = ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch (err) {
    // Sound is garnish: a failure here must never break the game.
  }
}

export function playScan() {
  beep(880, 180, "sine", 0.09);
  window.setTimeout(() => beep(1318, 220, "sine", 0.07), 120);
}

export function playHarvest() {
  beep(523, 120, "triangle", 0.09);
  window.setTimeout(() => beep(784, 140, "triangle", 0.09), 100);
  window.setTimeout(() => beep(1046, 200, "triangle", 0.08), 210);
}

export function playThud() {
  beep(110, 220, "sawtooth", 0.10);
}

export function playError() {
  beep(196, 160, "square", 0.05);
}

export function playVictory() {
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((freq, i) => {
    window.setTimeout(() => beep(freq, 260, "triangle", 0.09), i * 140);
  });
}

export function playRefuel() {
  beep(660, 100, "sine", 0.05);
  window.setTimeout(() => beep(880, 120, "sine", 0.05), 90);
}

export function playBeacon() {
  beep(1174, 90, "sine", 0.05);
}
