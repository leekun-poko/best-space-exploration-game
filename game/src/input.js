// Keyboard and mouse input. Arrows / WASD fly, Space or a held mouse button
// scans, Enter starts and restarts. The mouse also steers: hold the right
// side of the sky to turn right, the left side to turn left.

export function createInput() {
  const input = { left: false, right: false, thrust: false, scan: false, start: false };
  const keys = new Set();
  let mouseDown = false;
  let mouseX = 0;

  function sync() {
    input.left = keys.has('ArrowLeft') || keys.has('KeyA') || (mouseDown && mouseX < 0.42);
    input.right = keys.has('ArrowRight') || keys.has('KeyD') || (mouseDown && mouseX > 0.58);
    input.thrust = keys.has('ArrowUp') || keys.has('KeyW');
    input.scan = keys.has('Space') || keys.has('KeyE');
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (event.code === 'Enter') input.start = true;
    keys.add(event.code);
    sync();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    sync();
  });
  window.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    mouseX = event.clientX / Math.max(1, window.innerWidth);
    input.start = true;
    sync();
  });
  window.addEventListener('pointermove', (event) => {
    mouseX = event.clientX / Math.max(1, window.innerWidth);
    if (mouseDown) sync();
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
    sync();
  });
  return input;
}
