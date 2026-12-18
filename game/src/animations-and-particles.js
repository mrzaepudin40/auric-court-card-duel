// Feel: floating damage numbers, particle bursts, screen shake, frozen confetti for shots.
export function floatText(stage, x, y, text, className = 'dmg') {
  const el = document.createElement('div');
  el.className = `float-text ${className}`;
  el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}
export function burstParticles(stage, x, y, color = '#ffd76a', count = 22) {
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const angle = (i / count) * Math.PI * 2;
    const dist = 46 + Math.random() * 84;
    p.style.left = `${x}px`; p.style.top = `${y}px`;
    p.style.background = color;
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * dist - 34}px`);
    stage.appendChild(p);
    setTimeout(() => p.remove(), 950);
  }
}
export function shakeStage(stage, strong = false) {
  stage.classList.remove('shake', 'shake-strong');
  void stage.offsetWidth;
  stage.classList.add(strong ? 'shake-strong' : 'shake');
  setTimeout(() => stage.classList.remove('shake', 'shake-strong'), 480);
}
// Deterministic confetti (seeded) so the victory screenshot is a frozen celebration.
export function confettiHtml(seed = 5, count = 90) {
  let s = seed * 7919 + 13;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const colors = ['#ffb52e', '#9d8cff', '#2fd4c4', '#7ee06a', '#ff6a8a', '#fff3c4'];
  let html = '<div class="confetti" aria-hidden="true">';
  for (let i = 0; i < count; i++) {
    html += `<i style="left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * 72).toFixed(1)}%;background:${colors[i % colors.length]};transform:rotate(${(rnd() * 360).toFixed(0)}deg);width:${6 + rnd() * 7}px;height:${9 + rnd() * 9}px"></i>`;
  }
  return html + '</div>';
}
export function bannerFlash(stage, text) {
  const el = document.createElement('div');
  el.className = 'turn-banner';
  el.textContent = text;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}
