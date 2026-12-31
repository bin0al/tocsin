// Turns mouse, keyboard and gamepad into one small set of verbs. Knows nothing about the game.
export function listen(canvas, toGame, on) {
  const at = (e) => { const r = canvas.getBoundingClientRect(); return toGame((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // One finger at a time. Holding it still is the right button.
  const HOLD = 450, SLOP = 10;
  let hold = null;
  const drop = () => { if (hold) clearTimeout(hold.timer); hold = null; };
  const by = (e) => (e.pointerType === 'touch' ? 'touch' : 'mouse');
  canvas.addEventListener('pointermove', (e) => {
    if (!e.isPrimary) return;
    if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > SLOP) drop();
    on.pointer('move', ...at(e), by(e));
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId); on.any(by(e)); on.pointer(e.button === 2 ? 'alt' : 'down', ...at(e), by(e));
    if (by(e) === 'touch') { drop(); const p = at(e); hold = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { hold = null; on.pointer('hold', ...p, 'touch'); }, HOLD) }; }
  });
  // Phones only allow sound to start once the finger lifts, so wake on both ends of a tap.
  canvas.addEventListener('pointerup', (e) => { if (!e.isPrimary) return; drop(); on.any(by(e)); if (e.button === 0) on.pointer('up', ...at(e), by(e)); });
  canvas.addEventListener('pointercancel', (e) => { if (!e.isPrimary) return; drop(); on.pointer('cancel', ...at(e), by(e)); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (e.deltaY) on.turn(e.deltaY > 0 ? -1 : 1); }, { passive: false });

  const keys = {
    ArrowLeft: () => on.nudge(-1, 0), ArrowRight: () => on.nudge(1, 0), ArrowUp: () => on.nudge(0, -1), ArrowDown: () => on.nudge(0, 1),
    KeyA: () => on.nudge(-1, 0), KeyD: () => on.nudge(1, 0), KeyW: () => on.nudge(0, -1), KeyS: () => on.nudge(0, 1),
    Space: () => on.strike(), Enter: () => on.act(), KeyE: () => on.act(), KeyQ: () => on.turn(-1), KeyR: () => on.turn(1),
    KeyX: () => on.lift(), Delete: () => on.lift(), Backspace: () => on.lift(), KeyH: () => on.hammer(),
    KeyC: () => on.cast(), KeyV: () => on.unfold(), KeyN: () => on.clear(), KeyM: () => on.mute(), KeyF: () => on.frames(), Escape: () => on.leave(),
    Tab: (e) => on.cycle(e.shiftKey ? -1 : 1), Comma: () => on.scrub(-1), Period: () => on.scrub(1),
    KeyZ: (e) => (e.shiftKey ? on.redo() : on.undo()), KeyY: () => on.redo(),
    BracketLeft: () => on.strata(-1), BracketRight: () => on.strata(1),
  };
  const once = new Set(['Space', 'KeyC', 'KeyV', 'KeyN', 'KeyM', 'KeyF', 'Enter', 'KeyE']);
  addEventListener('keydown', (e) => {
    const digit = /^Digit([1-9])$/.exec(e.code);
    if (e.altKey || e.metaKey || (e.ctrlKey && !['KeyZ', 'KeyY'].includes(e.code))) return;
    if (!keys[e.code] && !digit) return;
    e.preventDefault();
    if (e.repeat && once.has(e.code)) return;
    // Shortcuts are shared with the mouse; only steering by keyboard counts as switching to it.
    on.any(/^(Arrow|Tab|Key[WASD])/.test(e.code) ? 'keys' : null);
    if (digit) on.select(+digit[1] - 1); else keys[e.code](e);
  });

  // Gamepad: called once per frame.
  const held = {}, press = { 0: 'act', 1: 'lift', 2: 'hammer', 3: 'strike', 8: 'undo', 9: 'cast', 10: 'frames', 11: 'unfold' };
  let stickAt = 0, padAt = 0, rAt = 0;
  return function poll(now) {
    const pad = [...(navigator.getGamepads?.() || [])].find((p) => p && p.mapping === 'standard');
    if (!pad) return;
    const down = (i) => pad.buttons[i]?.pressed, edge = (i) => { const d = down(i), was = held[i]; held[i] = d; return d && !was; };
    const [lx = 0, ly = 0, rx = 0, ry = 0] = pad.axes;
    if (pad.buttons.some((b) => b.pressed) || Math.hypot(lx, ly) > 0.6 || Math.hypot(rx, ry) > 0.6) on.any('pad');
    for (const i in press) if (edge(i)) on[press[i]]();
    if (edge(4)) on.cycle(-1);
    if (edge(5)) on.cycle(1);
    const trig = (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0);
    if (Math.abs(trig) > 0.1) on.scrub(trig * 0.12);
    const dx = (down(15) ? 1 : 0) - (down(14) ? 1 : 0), dy = (down(13) ? 1 : 0) - (down(12) ? 1 : 0);
    if (!dx && !dy) padAt = 0; else if (now > padAt) { on.nudge(dx, dx ? 0 : dy); padAt = now + (padAt ? 0.11 : 0.28); }
    if (Math.hypot(lx, ly) < 0.5) stickAt = 0; else if (now > stickAt) { on.steer(lx, ly); stickAt = now + (stickAt ? 0.13 : 0.28); }
    if (Math.hypot(rx, ry) < 0.6) rAt = 0; else if (now > rAt) { if (Math.abs(rx) > Math.abs(ry)) on.turn(rx > 0 ? -1 : 1); else on.strata(ry > 0 ? 1 : -1); rAt = now + (rAt ? 0.16 : 0.3); }
  };
}
