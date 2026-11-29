// Keyboard input for two local players on one keyboard.
// Player 1: A/D move, W jump, S block, F light, G heavy, H special.
// Player 2: arrows move/jump, Down blocks, K light, L heavy, ; special.
// Enter confirms menus, M toggles sound, R rematches after a match.
const held = new Set();
const pressed = new Set();

export function bindKeyboard(target) {
  target.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  target.addEventListener('keyup', (event) => held.delete(event.code));
}

export function endFrame() {
  pressed.clear();
}

export function wasPressed(code) {
  return pressed.has(code);
}

function controls(codes) {
  return {
    left: held.has(codes.left), right: held.has(codes.right),
    jump: pressed.has(codes.jump), block: held.has(codes.block),
    light: pressed.has(codes.light), heavy: pressed.has(codes.heavy),
    special: pressed.has(codes.special),
  };
}

export const P1_CODES = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' };
export const P2_CODES = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'KeyK', heavy: 'KeyL', special: 'Semicolon' };

export function readP1() { return controls(P1_CODES); }
export function readP2() { return controls(P2_CODES); }
export function menuInput() {
  return {
    p1Left: pressed.has('KeyA'), p1Right: pressed.has('KeyD'),
    p2Left: pressed.has('ArrowLeft'), p2Right: pressed.has('ArrowRight'),
    up: pressed.has('ArrowUp') || pressed.has('KeyW'),
    down: pressed.has('ArrowDown') || pressed.has('KeyS'),
    confirm: pressed.has('Enter') || pressed.has('Space'),
    rematch: pressed.has('KeyR'),
    sound: pressed.has('KeyM'),
  };
}
