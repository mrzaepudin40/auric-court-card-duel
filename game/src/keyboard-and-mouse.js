// Input: full keyboard play plus click delegation. Handlers live in table-render.js.
export function attachKeyboard(handlers) {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '8') { handlers.selectHand(Number(key) - 1); return; }
    if (key === 'arrowleft' || key === 'a') { handlers.moveLaneFocus(-1); event.preventDefault(); }
    else if (key === 'arrowright' || key === 'd') { handlers.moveLaneFocus(1); event.preventDefault(); }
    else if (key === 'enter' || key === ' ') { handlers.confirm(); event.preventDefault(); }
    else if (key === 'e') handlers.endTurn();
    else if (key === 'h') handlers.toggleHelp();
    else if (key === 'm') handlers.toggleMute();
    else if (key === 'escape') handlers.cancel();
  });
}
export function attachClicks(root, handler) {
  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (el) handler(el.dataset.action, el.dataset, event);
  });
}
export function fitStageToWindow(stage) {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${Math.min(scale, 1.6)})`;
}
