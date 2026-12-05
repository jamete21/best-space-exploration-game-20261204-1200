// input.js — keyboard and mouse, nothing else.
// One job: remember which keys are held and where the player clicked,
// and hand the game clean, debounced actions to act on.

export function createInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
    clicked: null,
    clickWorld: null,
  };
}

export function attachInput(input, canvas, onKey) {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      input.pressed.add(key);
      if (onKey) onKey(key);
    }
    input.keys.add(key);
  });
  window.addEventListener("keyup", (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener("blur", () => {
    input.keys.clear();
  });
  canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
    input.clicked = { x: input.mouseX, y: input.mouseY };
  });
}

// Was this key tapped since the last frame? (single-fire actions)
export function wasPressed(input, key) {
  return input.pressed.has(key.toLowerCase());
}

export function isHeld(input, key) {
  return input.keys.has(key.toLowerCase());
}

// Thrust direction from WASD / arrow keys, as a unit-ish vector.
export function thrustVector(input) {
  let dx = 0;
  let dy = 0;
  if (isHeld(input, "a") || isHeld(input, "arrowleft")) dx -= 1;
  if (isHeld(input, "d") || isHeld(input, "arrowright")) dx += 1;
  if (isHeld(input, "w") || isHeld(input, "arrowup")) dy -= 1;
  if (isHeld(input, "s") || isHeld(input, "arrowdown")) dy += 1;
  return { dx, dy };
}

// Clear the single-fire presses at the end of each frame.
export function endFrameInput(input) {
  input.pressed.clear();
  input.clicked = null;
}

// Take the pending click, if any, and clear it — so one click is
// acted on exactly once, by whichever handler claims it first.
export function takeClick(input) {
  const click = input.clicked;
  input.clicked = null;
  return click;
}
