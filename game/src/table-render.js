// Table rendering and game flow: title, codex, the duel table, victory/defeat.
import { CARDS, CARD_BY_ID, SCALE } from './cards-catalog.js';
import { SUITS, SUIT_IDS, LANES, LANE_IDS, KEYWORDS, laneFavours } from './suits-and-keywords.js';
import { RIVALS, DIFFICULTIES, MODES, SCALE_LINE } from './campaign-rivals.js';
import { createMatch, playCard, attack, legalTargets, effectivePower, baseOf, endPlayerTurn, endFoeTurn, canPlay } from './match-engine.js';
import { takeRivalTurn, planIntent } from './rival-ai.js';
import { cardArtSvg, portraitSvg, sealIconSvg } from './card-art.js';
import { sounds, setMuted, isMuted } from './sound-synth.js';
import { burstParticles, shakeStage, confettiHtml, bannerFlash, floatText } from './animations-and-particles.js';
import { attachKeyboard, attachClicks, fitStageToWindow } from './keyboard-and-mouse.js';
import { coverScene, victoryScene, defeatScene, titleScene, codexScene } from './shot-scenes.js';

const ui = {
  screen: 'title', rivalIdx: 0, diffIdx: 1, modeIdx: 0, match: null,
  selectedHand: null, selectedAttacker: null, focusLane: 'noon',
  codexSuit: 'all', help: false, busy: false, message: '', shot: false,
};
let stage = null;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const suitVars = (card) => `--color:${SUITS[card.suit].color};--deep:${SUITS[card.suit].deep};--glow:${SUITS[card.suit].glow}`;

const RARITY_GEMS = { Common: '◆', Rare: '◆◆', Epic: '◆◆◆', Legendary: '◆◆◆◆' };
const TYPE_ICON = { Creature: '🐾', Spell: '✨', Relic: '🏺' };
function cardInner(card, { showText = true } = {}) {
  const kw = card.keywords.map((k) => `<span>${k}</span>`).join('');
  const stats = card.type === 'Creature'
    ? `<div class="stats"><div class="stat power">⚔${card.power}</div><div class="stat health">♥${card.health}</div></div>` : '';
  return `<div class="cost">${card.cost}</div>
    <div class="seal">${sealIconSvg(card.suit, 26)}</div>
    <div class="art">${cardArtSvg(card)}</div>
    <div class="name">${esc(card.name)}</div>
    <div class="type">${SUITS[card.suit].glyph} ${SUITS[card.suit].name} · ${TYPE_ICON[card.type]} ${card.type}</div>
    <div class="rarity rarity-${card.rarity.toLowerCase()}">${RARITY_GEMS[card.rarity]} ${card.rarity}</div>
    ${showText ? `<div class="text">${esc(card.text)}</div>` : ''}
    <div class="kw">${kw}</div>${stats}`;
}
export function handCardHtml(card, idx, state) {
  const afford = !state || state.player.energy >= card.cost;
  const sel = ui.selectedHand === idx ? ' selected' : '';
  return `<div class="card hand-card frame-${card.rarity.toLowerCase()}${sel}${afford ? '' : ' unaffordable'}" style="${suitVars(card)};animation-delay:${idx * 70}ms"
    data-action="hand" data-idx="${idx}" title="${esc(card.name)} — ${esc(card.text)}">
    ${cardInner(card)}<div class="hotkey">${idx + 1}</div></div>`;
}
function boardCardHtml(state, side, inst) {
  const card = baseOf(inst);
  const power = effectivePower(state, side, inst);
  const mine = side === 'player';
  let cls = '';
  if (mine && inst.ready && !inst.frozen && state.turn === 'player') cls += ' ready';
  if (mine && !inst.ready) cls += ' exhausted';
  if (ui.selectedAttacker === inst.uid) cls += ' attacker';
  if (!mine && ui.selectedAttacker) {
    const attacker = LANE_IDS.flatMap((l) => state.player.board[l]).find((c) => c.uid === ui.selectedAttacker);
    if (attacker && legalTargets(state, 'player', attacker).creatures.some((c) => c.uid === inst.uid)) cls += ' targetable';
  }
  const display = { ...card, power, health: inst.health };
  return `<div class="card board-card frame-${card.rarity.toLowerCase()}${cls}" style="${suitVars(card)}" data-action="board" data-side="${side}" data-uid="${inst.uid}"
    title="${esc(card.name)} — ${esc(card.text)}">
    ${cardInner(display, { showText: false })}
    ${inst.shield ? '<div class="shield-badge" title="Shield">🛡</div>' : ''}
    ${inst.frozen ? '<div class="frozen-badge" title="Frozen">❄</div>' : ''}</div>`;
}
const energyGems = (energy, max) => `<span class="energy-gems">${Array.from({ length: max }, (_, i) => `<i class="${i < energy ? '' : 'spent'}"></i>`).join('')}</span>`;
const lifeOrb = (life) => `<span class="life-orb"><span class="heart">♥</span><span class="num">${Math.max(0, life)}</span></span>`;

// ---------- Title ----------
function renderTitle() {
  const heroes = ['sun-15', 'moon-08', 'tide-08', 'thorn-15', 'sun-06'].map((id) => CARD_BY_ID[id]);
  const rivals = RIVALS.map((r, i) => `
    <div class="rival-row${i === ui.rivalIdx ? ' chosen' : ''}" data-action="rival" data-idx="${i}">
      <div class="portrait">${portraitSvg(r, 40)}</div>
      <div><div class="rname">${i + 1}. ${SUITS[r.suit].glyph} ${esc(r.name)}</div>
      <div class="rtitle">${esc(r.title)}</div><div class="rtrait">✦ ${esc(r.trait.text)}</div></div>
      <div class="rmeta">♥ ${r.life}<br>${esc(r.reward)}</div>
    </div>`).join('');
  const modes = MODES.map((m, i) => `
    <button class="mode-btn${i === ui.modeIdx ? ' chosen' : ''}" data-action="mode" data-idx="${i}">
      <b>${m.icon} ${m.name}</b><span>${esc(m.desc)}</span></button>`).join('');
  const diffs = DIFFICULTIES.map((d, i) => `<button class="diff-btn${i === ui.diffIdx ? ' chosen' : ''}" data-action="difficulty" data-idx="${i}" title="${esc(d.desc)}">${d.name}</button>`).join('');
  stage.innerHTML = `<div class="title-screen">
    <div class="title-left">
      <div class="title-seals">${SUIT_IDS.map((s) => sealIconSvg(s, 40)).join('')}</div>
      <div class="game-logo gold-text">AURIC COURT</div>
      <div class="game-subtitle">Duel of the Four Seals</div>
      <div class="scale-banner">🃏 96 CARDS &nbsp;·&nbsp; ⚔ 8 RIVALS &nbsp;·&nbsp; ♟ 4 MODES &nbsp;·&nbsp; 🏺 24 RELICS</div>
      <p class="title-tagline">48 creatures, 24 spells, 24 relics, 14 keywords. Read the rival's telegraphed
      <b>Intent</b>, chain <b>Suit Harmony</b>, bend rotating lane favours — and take the Crown.</p>
      <div class="hero-fan">${heroes.map((c) => `<div class="card hand-card frame-${c.rarity.toLowerCase()}" style="${suitVars(c)}">${cardInner(c)}</div>`).join('')}</div>
    </div>
    <div class="title-right">
      <div class="panel"><h3>⚔ Choose your rival — 8-rival court ladder</h3><div class="rival-grid">${rivals}</div></div>
      <div class="panel"><h3>♟ Game mode — 4 ways to duel</h3><div class="mode-grid">${modes}</div>
        <div class="diff-row" style="margin-top:8px">${diffs}</div></div>
      <div class="title-actions">
        <button class="btn" data-action="play">▶ &nbsp;DUEL!</button>
        <button class="btn secondary" data-action="codex">📖 Codex · 96</button>
        <button class="btn secondary" data-action="help">? How to play</button>
      </div>
    </div>
    <div class="controls-strip"><b>1–8</b> select card &nbsp; <b>← →</b> choose lane &nbsp; <b>Enter</b> play / attack &nbsp; <b>E</b> end turn &nbsp; <b>H</b> help &nbsp; <b>M</b> mute &nbsp;·&nbsp; mouse works too — click a card, then a lane</div>
  </div>${ui.help ? helpHtml() : ''}`;
}

// ---------- Codex ----------
function renderCodex() {
  const pool = ui.codexSuit === 'all' ? CARDS
    : ui.codexSuit === 'relic' ? CARDS.filter((c) => c.type === 'Relic')
    : CARDS.filter((c) => c.suit === ui.codexSuit);
  const filters = ['all', ...SUIT_IDS, 'relic'].map((s) => `<button class="filter-btn${ui.codexSuit === s ? ' chosen' : ''}" data-action="codex-filter" data-suit="${s}">${s === 'all' ? '✦ All 96' : s === 'relic' ? '🏺 Relics · 24' : `${SUITS[s].glyph} ${SUITS[s].name} · 24`}</button>`).join('');
  stage.innerHTML = `<div class="codex-screen">
    <div class="codex-head"><h2 class="gold-text">📖 Codex — 96 Cards · 24 Relics</h2>${filters}
      <button class="btn secondary small" data-action="title" style="margin-left:auto">← Back to court</button></div>
    <div class="codex-grid">${pool.map((c) => `<div class="card codex-card frame-${c.rarity.toLowerCase()}" style="${suitVars(c)}">${cardInner(c)}</div>`).join('')}</div>
  </div>`;
}

// ---------- Help ----------
function helpHtml() {
  const kw = Object.entries(KEYWORDS).map(([k, v]) => `<li><b>${k}</b> — ${v}</li>`).join('');
  return `<div class="help-overlay" data-action="help-close"><div class="panel help-panel">
    <h2 class="gold-text">How to duel at the Auric Court</h2>
    <p>Reduce the rival's <b>♥ life to 0</b> before yours falls. Each round you gain Aether (◆), draw a card,
    and may play creatures into the <b>Dawn / Noon / Dusk lanes</b> (3 per lane), cast spells at a lane, and raise relics.</p>
    <ul>
      <li><b>Lane favours rotate</b> every round — the favoured Seal fights at +1 ⚔ there. Watch the lane strips.</li>
      <li><b>Combat:</b> click a glowing ready creature, then an enemy in its lane — or the rival's ♥ if the lane is open. <b>Guard</b> must be attacked first.</li>
      <li><b>Suit Harmony:</b> 2nd card of a Seal in a turn refunds 1◆, 3rd draws, 4th grows your whole court +1/+1.</li>
      <li><b>Sequence:</b> play costs ascending (2→3→4) to mend 3 and draw.</li>
      <li><b>Intent:</b> the rival's next big play is telegraphed in the red chip — counter it before it lands.</li>
      <li><b>Fatigue:</b> an empty deck wounds you harder every draw. Finish the duel!</li>
      <li><b>4 modes:</b> 🏛 Court Ladder · ⚡ Blitz Court (20 life, +1 Aether) · 🏺 Relic Draft (start with 2 relics) · 🌪 Sealstorm (lane favours +2).</li>
      <li><b>8 rivals</b> each carry a trait rule — extra cards, starting relics/creatures, auras, burn or mend. It is printed on the title screen and the rival bar.</li>
      <li><b>96 cards:</b> 48 creatures, 24 spells, 24 relics across Common → Legendary rarity frames. Browse them all in the Codex.</li>
    </ul>
    <p><b>Keywords</b></p><ul>${kw}</ul>
    <p>Keys: <b>1–8</b> card · <b>←→</b> lane · <b>Enter</b> play/attack · <b>E</b> end turn · <b>M</b> mute · <b>Esc</b> cancel.</p>
    <p style="margin-top:12px"><button class="btn small" data-action="help-close">Close (H)</button></p>
  </div></div>`;
}

// ---------- Match ----------
function renderMatch() {
  const s = ui.match;
  const favours = laneFavours(s.round);
  const foeBacks = s.foe.hand.map(() => `<div class="card-back">${SUITS[s.rival.suit].glyph}</div>`).join('');
  const lanes = LANES.map((lane) => {
    const fav = SUITS[favours[lane.id]];
    const foeCards = s.foe.board[lane.id].map((inst) => boardCardHtml(s, 'foe', inst)).join('') || '<div class="lane-empty">LANE OPEN<br>strike ♥</div>';
    const myCards = s.player.board[lane.id].map((inst) => boardCardHtml(s, 'player', inst)).join('') || '<div class="lane-empty">YOUR LANE<br>play here</div>';
    const hint = ui.selectedHand !== null && s.turn === 'player' ? ' drop-hint' : '';
    const focused = ui.focusLane === lane.id ? ' focused' : '';
    return `<div class="lane-col">
      <div class="lane-zone foe-zone${hint}${focused}" data-action="lane" data-lane="${lane.id}" data-side="foe">${foeCards}</div>
      <div class="lane-strip">${lane.icon} ${lane.name} <span class="favour" style="background:${fav.color}">${fav.glyph} ${fav.name} +1⚔</span></div>
      <div class="lane-zone${hint}${focused}" data-action="lane" data-lane="${lane.id}" data-side="player">${myCards}</div>
    </div>`;
  }).join('');
  const hand = s.player.hand.map((id, i) => handCardHtml(CARD_BY_ID[id], i, s)).join('')
    || '<div class="lane-empty">HAND EMPTY — end turn to draw</div>';
  const harmonyPips = [1, 2, 3].map((n) => `<i class="${s.harmony.level >= n ? 'lit' : ''}"></i>`).join('');
  const relics = (side) => s[side].relics.map((id) => `<span class="relic-chip" title="${esc(CARD_BY_ID[id].text)}">🏺 ${esc(CARD_BY_ID[id].name)}</span>`).join('');
  const log = s.log.slice(-4).map((line) => `<div>${esc(line)}</div>`).join('');
  stage.innerHTML = `<div class="match-screen">
    <div class="rival-bar">
      <div class="portrait">${portraitSvg(s.rival, 58)}</div>
      <div><div class="rname">${SUITS[s.rival.suit].glyph} ${esc(s.rival.name)}</div><div class="rtitle">✦ ${esc(s.rival.trait.text)} · deck ${s.foe.deck.length} · ${relics('foe') || 'no relic'}</div></div>
      <div data-action="foe-life" title="Attack the rival life when a lane is open">${lifeOrb(s.foe.life)}</div>
      <div class="intent-chip"><small>👁 TELEGRAPHED INTENT — COUNTER IT</small>${esc(s.intent ? s.intent.text : 'Reading the court…')}</div>
      <div class="foe-hand">${foeBacks}<span class="chip" style="margin-left:12px">🂠 ×${s.foe.hand.length}</span></div>
    </div>
    <div class="match-main">
      <div class="lanes">${lanes}</div>
      <div class="sidebar">
        <div class="panel">
          <div class="round-line"><span>⚔ ROUND ${s.round}</span><span>${s.turn === 'player' ? '🟢 YOUR TURN' : '🔴 RIVAL TURN'}</span></div>
          <div class="mode-line">${s.mode.icon} ${s.mode.name} · 96 cards · 24 relics</div>
          <div style="margin-top:7px;font-weight:900;color:#b8fff4">◆ AETHER ${s.player.energy}/${s.player.maxEnergy} ${energyGems(s.player.energy, s.player.maxEnergy)}</div>
          <div style="margin-top:7px;font-weight:900">✨ SUIT HARMONY ${s.harmony.level ? '×' + (s.harmony.level + 1) : '—'} <span style="color:#cdbfe8;font-size:12px">2nd +1◆ · 3rd draw · 4th grows all</span></div>
          <div class="harmony-meter">${harmonyPips}</div>
        </div>
        <div class="panel match-log">${log}</div>
        <button class="btn end-turn" data-action="end-turn" ${ui.busy || s.turn !== 'player' || s.winner ? 'disabled' : ''}>END TURN ⏭ (E)</button>
      </div>
    </div>
    <div class="player-row">
      <div class="player-panel">
        <div class="pname">👑 You, the Challenger</div>
        <div>${lifeOrb(s.player.life)} <span style="font-weight:800;color:#cdbfe8">/ ${s.player.maxLife}</span></div>
        <div class="energy-line">◆ ${s.player.energy} Aether ready</div>
        <div class="relic-row">${relics('player') || '<span style="color:#8f81b8;font-size:12.5px;font-weight:800">no relic raised yet</span>'}</div>
      </div>
      <div class="hand-row">${hand}</div>
      <div class="deck-pile"><div class="pile">✦</div>DECK<br>${s.player.deck.length} cards</div>
    </div>
    <div class="match-footer">
      <span class="message-line">${esc(ui.message || 'Click a card, then a lane. Glowing creatures can attack.')}</span>
      <span><b>1–8</b> card · <b>←→</b> lane · <b>Enter</b> play · <b>E</b> end · <b>H</b> help · <b>M</b> ${isMuted() ? 'unmute' : 'mute'}</span>
    </div>
  </div>${ui.help ? helpHtml() : ''}`;
}

// ---------- End screens ----------
function renderEnd() {
  const s = ui.match;
  const won = s.winner === 'player';
  const next = RIVALS[ui.rivalIdx + 1];
  const stats = [
    [s.round, 'Rounds fought'], [s.stats.damageDealt, 'Damage dealt'], [s.stats.creaturesSlain, 'Creatures slain'],
    [s.stats.played, 'Cards played'], ['×' + (s.stats.bestHarmony + 1), 'Best Harmony'], [Math.max(0, s.player.life), 'Your life left'],
  ].map(([v, k]) => `<div class="stat-box"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('');
  const sideCard = won
    ? (next ? `<div class="panel" style="text-align:center"><h3>Next challenger awaits</h3>
        <div class="portrait" style="display:inline-block;border-radius:12px;overflow:hidden;border:2.5px solid #c9962e;line-height:0">${portraitSvg(next, 92)}</div>
        <div style="font-weight:900;font-size:20px;margin-top:8px">${SUITS[next.suit].glyph} ${esc(next.name)}</div>
        <div style="color:#cdbfe8;font-weight:700">${esc(next.title)} · ♥ ${next.life}</div>
        <div style="margin-top:6px">🏆 Reward: <b style="color:#ffe9a8">${esc(next.reward)}</b></div></div>`
      : `<div class="panel" style="text-align:center"><h3>👑 The Auric Crown is yours</h3><p style="font-size:17px;line-height:1.45">All eight rivals bow. The Four Seals shine in one court again — <b>your</b> court.</p></div>`)
    : `<div class="panel"><h3>☠ What beat you — ${esc(s.rival.name)}'s court</h3>
        <div style="display:flex;gap:8px;justify-content:center">${LANE_IDS.flatMap((l) => s.foe.board[l]).slice(0, 3)
          .map((inst) => boardCardHtml(s, 'foe', inst)).join('') || '<p>The rival\'s spells did the work.</p>'}</div>
        <p style="margin-top:10px;font-size:15px;line-height:1.4">Tip: counter the telegraphed <b>Intent</b>, keep a <b>Guard</b> in the threatened lane, and chain <b>Harmony</b> before the big turns.</p></div>`;
  stage.innerHTML = `<div class="end-screen${won ? '' : ' loss'}">
    ${won ? confettiHtml(9, 110) : ''}
    <div>
      <div class="end-title gold-text">${won ? '🏆 VICTORY!' : '☠ DEFEAT'}</div>
      <p class="end-sub">${won
        ? `${esc(s.rival.name)} yields the ${esc(s.rival.reward)} with a bow. “${esc(s.rival.taunt)}” — not today. The court chants your name across all three lanes.`
        : `${esc(s.rival.name)} keeps the ${esc(s.rival.reward)}. “${esc(s.rival.taunt)}” Shuffle up, challenger — the Seals favour the stubborn.`}</p>
      <div class="stats-table">${stats}</div>
      <div class="end-actions">
        ${won && next ? '<button class="btn" data-action="next-rival">⚔ Face the next rival</button>' : ''}
        <button class="btn ${won && next ? 'secondary' : ''}" data-action="rematch">↻ Rematch</button>
        <button class="btn secondary" data-action="title">🏛 Back to court</button>
      </div>
    </div>
    <div class="end-side">${sideCard}
      <div class="chip">Final life — You ♥ ${Math.max(0, s.player.life)} · ${esc(s.rival.name)} ♥ ${Math.max(0, s.foe.life)} · Round ${s.round}</div>
    </div>
  </div>`;
}

function render() {
  if (ui.screen === 'title') renderTitle();
  else if (ui.screen === 'codex') renderCodex();
  else if (ui.screen === 'match') renderMatch();
  else if (ui.screen === 'end') renderEnd();
}

// ---------- Flow ----------
function startMatch(rivalIdx = ui.rivalIdx) {
  ui.rivalIdx = rivalIdx;
  ui.match = createMatch({ rival: RIVALS[rivalIdx], difficulty: DIFFICULTIES[ui.diffIdx], mode: MODES[ui.modeIdx], seed: (Date.now() % 100000) + rivalIdx * 131 });
  planIntent(ui.match);
  ui.screen = 'match'; ui.selectedHand = null; ui.selectedAttacker = null; ui.busy = false;
  ui.message = `Duel vs ${RIVALS[rivalIdx].name}! Play cards into lanes — watch the red Intent chip.`;
  sounds.deal(); render();
  if (!ui.shot) bannerFlash(stage, '⚔ DUEL!');
}
function afterAction(message) {
  ui.message = message || ui.message;
  if (ui.match && ui.match.winner) {
    render();
    const won = ui.match.winner === 'player';
    if (won) { sounds.win(); burstParticles(stage, 640, 300, '#ffd76a', 40); } else sounds.lose();
    setTimeout(() => { ui.screen = 'end'; render(); }, ui.shot ? 0 : 1100);
    return;
  }
  render();
}
function tryPlay(laneId) {
  const s = ui.match;
  if (ui.selectedHand === null) return;
  const card = CARD_BY_ID[s.player.hand[ui.selectedHand]];
  const harmonyBefore = s.harmony.level;
  const res = playCard(s, 'player', ui.selectedHand, laneId);
  if (!res.ok) { ui.message = `✋ ${res.why}`; sounds.error(); render(); return; }
  ui.selectedHand = null;
  sounds.play();
  if (s.harmony.level > harmonyBefore) sounds.harmony(s.harmony.level);
  afterAction(`${card.name} ${card.type === 'Creature' ? 'takes the ' + laneId + ' lane' : 'resolves'}! ${s.player.energy}◆ Aether left.`);
}
function tryAttack(targetUid) {
  const s = ui.match;
  if (!ui.selectedAttacker) return;
  const attacker = LANE_IDS.flatMap((l) => s.player.board[l]).find((c) => c.uid === ui.selectedAttacker);
  const res = attack(s, 'player', ui.selectedAttacker, targetUid);
  if (!res.ok) { ui.message = `✋ ${res.why}`; sounds.error(); render(); return; }
  ui.selectedAttacker = null;
  sounds.attack();
  if (res.toLife) { shakeStage(stage, res.damage >= 6); floatText(stage, 700, 70, `-${res.damage} ♥`); }
  afterAction(`${baseOf(attacker).name} strikes for ${res.damage}${res.toLife ? ' to the rival life' : ''}!`);
}
function endTurn() {
  const s = ui.match;
  if (!s || ui.busy || s.turn !== 'player' || s.winner) return;
  ui.busy = true; ui.selectedHand = null; ui.selectedAttacker = null;
  sounds.turn();
  endPlayerTurn(s);
  ui.message = `${s.rival.name} takes the court…`;
  render();
  if (!ui.shot) bannerFlash(stage, `${s.rival.name.toUpperCase()} ACTS`);
  setTimeout(() => {
    takeRivalTurn(s);
    if (s.winner) { ui.busy = false; afterAction('The duel is decided!'); return; }
    endFoeTurn(s);
    planIntent(s);
    ui.busy = false;
    sounds.deal();
    afterAction(`Round ${s.round} — your turn, ${s.player.energy}◆ Aether. Intent: ${s.intent.text.replace('Intent: ', '')}.`);
  }, ui.shot ? 0 : 950);
}

function handleAction(action, data) {
  const s = ui.match;
  switch (action) {
    case 'rival': ui.rivalIdx = Number(data.idx); sounds.select(); render(); break;
    case 'difficulty': ui.diffIdx = Number(data.idx); sounds.select(); render(); break;
    case 'mode': ui.modeIdx = Number(data.idx); sounds.select(); render(); break;
    case 'play': startMatch(); break;
    case 'codex': ui.screen = 'codex'; render(); break;
    case 'codex-filter': ui.codexSuit = data.suit; sounds.select(); render(); break;
    case 'title': ui.screen = 'title'; ui.match = null; render(); break;
    case 'help': ui.help = true; render(); break;
    case 'help-close': ui.help = false; render(); break;
    case 'rematch': startMatch(ui.rivalIdx); break;
    case 'next-rival': startMatch(Math.min(RIVALS.length - 1, ui.rivalIdx + 1)); break;
    case 'hand': {
      if (!s || s.turn !== 'player' || ui.busy) break;
      const idx = Number(data.idx);
      const card = CARD_BY_ID[s.player.hand[idx]];
      if (!canPlay(s, 'player', card.id)) { ui.message = `✋ ${card.name} costs ${card.cost}◆ — you have ${s.player.energy}◆.`; sounds.error(); render(); break; }
      ui.selectedHand = ui.selectedHand === idx ? null : idx;
      ui.selectedAttacker = null;
      sounds.select();
      ui.message = ui.selectedHand === null ? '' : `${card.name} selected — click a lane${card.type === 'Spell' ? ' (enemy side for attacks)' : ''} to play.`;
      render(); break;
    }
    case 'lane': {
      if (!s || ui.busy) break;
      ui.focusLane = data.lane;
      if (ui.selectedHand !== null) tryPlay(data.lane);
      else if (ui.selectedAttacker && data.side === 'foe') {
        const legal = legalTargets(s, 'player', LANE_IDS.flatMap((l) => s.player.board[l]).find((c) => c.uid === ui.selectedAttacker));
        if (legal.life) tryAttack('life'); else { ui.message = `✋ ${legal.why} — click a highlighted creature.`; render(); }
      } else render();
      break;
    }
    case 'board': {
      if (!s || ui.busy || s.turn !== 'player') break;
      const uid = Number(data.uid);
      if (data.side === 'player') {
        const inst = LANE_IDS.flatMap((l) => s.player.board[l]).find((c) => c.uid === uid);
        if (inst && inst.ready && !inst.frozen) {
          ui.selectedAttacker = ui.selectedAttacker === uid ? null : uid;
          ui.selectedHand = null;
          const legal = legalTargets(s, 'player', inst);
          ui.message = ui.selectedAttacker ? `${baseOf(inst).name} ready — ${legal.life ? 'click the rival ♥ or the open lane!' : 'click a highlighted enemy.'}` : '';
          sounds.select();
        } else ui.message = 'That creature is exhausted or frozen this turn.';
        render();
      } else if (ui.selectedAttacker) tryAttack(uid);
      break;
    }
    case 'foe-life': if (s && ui.selectedAttacker) tryAttack('life'); break;
    case 'end-turn': endTurn(); break;
    default: break;
  }
}

export function boot() {
  stage = document.getElementById('stage');
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot) {
    ui.shot = true;
    document.body.classList.add('shot');
    const scene = shot === 'cover' ? coverScene() : shot === 'win' ? victoryScene() : shot === 'loss' ? defeatScene() : shot === 'codex' ? codexScene() : titleScene();
    Object.assign(ui, { screen: scene.screen, match: scene.match, rivalIdx: scene.rivalIdx ?? 0,
      modeIdx: scene.modeIdx ?? 0, codexSuit: scene.codexSuit ?? 'all',
      selectedHand: scene.selectedHand ?? null, message: scene.message || '' });
  }
  attachClicks(stage, handleAction);
  attachKeyboard({
    selectHand(idx) { if (ui.screen === 'match') handleAction('hand', { idx }); },
    moveLaneFocus(dir) {
      const i = LANE_IDS.indexOf(ui.focusLane);
      ui.focusLane = LANE_IDS[(i + dir + LANE_IDS.length) % LANE_IDS.length];
      if (ui.screen === 'match') render();
    },
    confirm() {
      if (ui.screen === 'title') startMatch();
      else if (ui.screen === 'match' && ui.selectedHand !== null) tryPlay(ui.focusLane);
      else if (ui.screen === 'match' && ui.selectedAttacker) {
        const s = ui.match;
        const attacker = LANE_IDS.flatMap((l) => s.player.board[l]).find((c) => c.uid === ui.selectedAttacker);
        const legal = legalTargets(s, 'player', attacker);
        if (legal.life) tryAttack('life');
        else if (legal.creatures.length) tryAttack(legal.creatures[0].uid);
      }
    },
    endTurn() { if (ui.screen === 'match') endTurn(); },
    toggleHelp() { ui.help = !ui.help; render(); },
    toggleMute() { setMuted(!isMuted()); if (ui.screen === 'match') render(); },
    cancel() { ui.selectedHand = null; ui.selectedAttacker = null; ui.help = false; render(); },
  });
  fitStageToWindow(stage);
  window.addEventListener('resize', () => fitStageToWindow(stage));
  render();
}
