// Each finger owns its input. Releasing a gear/steering finger must never
// release a brake held by another finger (or a physical keyboard key).
export class DrivingInput {
  constructor() {
    this.keyboard = new Set();
    this.pointers = new Map();
  }
  add(key) {
    this.keyboard.add(key);
  }
  delete(key) {
    this.keyboard.delete(key);
  }
  has(key) {
    return this.keyboard.has(key) || [...this.pointers.values()].includes(key);
  }
  press(pointerId, key) {
    this.pointers.set(pointerId, key);
  }
  release(pointerId) {
    this.pointers.delete(pointerId);
  }
  clear() {
    this.keyboard.clear();
    this.pointers.clear();
  }
}

// Arrow keys and WASD have identical pedal/steering behaviour in either gear.
export function readDrivingControls(input) {
  return {
    gas: input.has("ArrowUp") || input.has("KeyW"),
    brake: input.has("ArrowDown") || input.has("KeyS") || input.has("Space"),
    steer:
      Number(input.has("ArrowRight") || input.has("KeyD")) -
      Number(input.has("ArrowLeft") || input.has("KeyA")),
  };
}

// Activate on contact, including non-primary touch pointers. Mobile browsers
// do not reliably send a compatibility click for the second simultaneous touch.
export function bindDriveAction(button, action) {
  button.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    action();
  });
  button.addEventListener("click", (event) => {
    // Enter/Space and assistive technology still have a normal click path.
    if (event.detail === 0) action();
  });
}

// One row under the left hand. Keep R and B as alternate bindings.
export const LEFT_HAND=Object.freeze({
  KeyZ:"left",KeyX:"right",KeyC:"shift",KeyV:"park",KeyF:"rear",
  KeyR:"shift",KeyB:"park"
});
