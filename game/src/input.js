// Keyboard input: a live set of held keys plus an edge set of keys pressed
// since the last frame (so ENTER/R/P fire once per press, not every frame).
export function createInput() {
  const keys = new Set();
  const pressed = new Set();
  const down = (e) => {
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
    ) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  };
  const up = (e) => keys.delete(e.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return {
    keys,
    pressed,
    endFrame() {
      pressed.clear();
    },
  };
}
