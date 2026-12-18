// Match engine: pure duel rules — decks, Aether, lanes, combat, combos, fatigue.
// No DOM here; table-render.js draws what this state says, rival-ai.js plays it.
import { CARDS, CARD_BY_ID, cardsOfSuit } from './cards-catalog.js';
import { LANE_IDS, laneFavours } from './suits-and-keywords.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

let uidCounter = 1;
export function instantiate(cardId) {
  const base = CARD_BY_ID[cardId];
  return { uid: uidCounter++, cardId, power: base.power, health: base.health, maxHealth: base.health,
    ready: base.keywords.includes('Swift'), shield: base.keywords.includes('Shield'), frozen: 0, lane: null };
}
export const baseOf = (inst) => CARD_BY_ID[inst.cardId];

// A 24-card deck: the favoured Seal leads, the other three support.
export function buildDeck(favouredSuit, rng) {
  const ids = [];
  const fav = shuffled(cardsOfSuit(favouredSuit), rng);
  ids.push(...fav.slice(0, 10).map((c) => c.id), ...fav.slice(0, 4).map((c) => c.id));
  for (const suit of ['sun', 'moon', 'tide', 'thorn']) {
    if (suit === favouredSuit) continue;
    ids.push(...shuffled(cardsOfSuit(suit), rng).slice(0, 3).map((c) => c.id), cardsOfSuit(suit)[0].id);
  }
  return shuffled(ids.slice(0, 24), rng);
}
export function buildPlayerDeck(rng) {
  // Balanced court deck: six cards of every Seal across the cost curve.
  const ids = [];
  for (const suit of ['sun', 'moon', 'tide', 'thorn']) {
    const pool = [...cardsOfSuit(suit)].sort((a, b) => a.cost - b.cost);
    ids.push(pool[0].id, pool[1].id, pool[3].id, pool[4].id, pool[6].id, pool[8].id);
  }
  return shuffled(ids, rng);
}

function makeSide(name, life, deckIds) {
  return { name, life, maxLife: life, energy: 3, maxEnergy: 3, deck: [...deckIds], hand: [],
    board: { dawn: [], noon: [], dusk: [] }, relics: [], fatigue: 0, playedThisTurn: [] };
}

export function createMatch({ rival, difficulty, seed = 7 }) {
  const rng = makeRng(seed);
  const state = {
    rng, round: 1, turn: 'player', winner: null, rival, difficulty,
    player: makeSide('You, the Challenger', 30, buildPlayerDeck(rng)),
    foe: makeSide(rival.name, rival.life + difficulty.lifeBonus, buildDeck(rival.suit, rng)),
    log: [], stats: { played: 0, damageDealt: 0, creaturesSlain: 0, bestHarmony: 0, turns: 0 },
    harmony: { counts: {}, sequence: [], level: 0 }, intent: null, lastEvents: [],
  };
  for (let i = 0; i < 5; i++) { drawCard(state, 'player'); drawCard(state, 'foe'); }
  logLine(state, `⚔ The duel begins — ${rival.name} guards the ${rival.reward}.`);
  logLine(state, `☀ Dawn favours Sun this round. Play cards, then attack with ready creatures.`);
  return state;
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}
export const otherSide = (side) => (side === 'player' ? 'foe' : 'player');
export const allCreatures = (sideObj) => LANE_IDS.flatMap((l) => sideObj.board[l]);

export function drawCard(state, side) {
  const s = state[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    s.life -= s.fatigue;
    logLine(state, `🕯 Fatigue! ${s.name} takes ${s.fatigue} — the deck is empty.`);
    checkWinner(state);
    return null;
  }
  const id = s.deck.pop();
  if (s.hand.length < 8) s.hand.push(id);
  return id;
}

export function effectivePower(state, side, inst) {
  let p = inst.power;
  const base = baseOf(inst);
  if (inst.lane && laneFavours(state.round)[inst.lane] === base.suit) p += 1; // lane favour
  for (const r of state[side].relics) {
    const eff = CARD_BY_ID[r].effect;
    if (eff && eff.kind === 'relicSuitPower' && eff.suit === base.suit) p += eff.amount;
  }
  return Math.max(0, p);
}

function damageCreature(state, ownerSide, inst, amount, sourceName) {
  if (amount <= 0) return 0;
  if (inst.shield) { inst.shield = false; logLine(state, `🛡 ${baseOf(inst).name}'s Shield absorbs the blow.`); return 0; }
  inst.health -= amount;
  if (inst.health <= 0) {
    const lane = inst.lane;
    state[ownerSide].board[lane] = state[ownerSide].board[lane].filter((c) => c.uid !== inst.uid);
    logLine(state, `💀 ${baseOf(inst).name} falls to ${sourceName}.`);
    if (ownerSide === 'foe') state.stats.creaturesSlain += 1;
  }
  return amount;
}
function damageLife(state, side, amount, sourceName) {
  state[side].life -= amount;
  if (side === 'foe') state.stats.damageDealt += amount;
  logLine(state, `♥ ${state[side].name} takes ${amount} from ${sourceName} (${Math.max(0, state[side].life)} life left).`);
  checkWinner(state);
}
export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.foe.life <= 0) state.winner = 'player';
  else if (state.player.life <= 0) state.winner = 'foe';
  return state.winner;
}

// --- Suit Harmony + Sequence combos -------------------------------------------
function registerCombo(state, side, card) {
  const h = state.harmony;
  h.counts[card.suit] = (h.counts[card.suit] || 0) + 1;
  const sameSuit = h.counts[card.suit];
  h.level = Math.max(0, Math.max(...Object.values(h.counts)) - 1);
  if (side === 'player') state.stats.bestHarmony = Math.max(state.stats.bestHarmony, h.level);
  const s = state[side];
  if (sameSuit === 2) { s.energy += 1; logLine(state, `✨ HARMONY ×2 (${card.suit}) — +1 Aether refunded!`); }
  if (sameSuit === 3) { drawCard(state, side); logLine(state, `✨ HARMONY ×3 (${card.suit}) — draw a card!`); }
  if (sameSuit >= 4) { for (const c of allCreatures(s)) { c.power += 1; c.health += 1; c.maxHealth += 1; } logLine(state, `🌟 HARMONY ×${sameSuit} — your whole court grows +1/+1!`); }
  const seq = h.sequence;
  if (seq.length && card.cost === seq[seq.length - 1] + 1) seq.push(card.cost); else h.sequence = [card.cost];
  if (h.sequence.length === 3) { s.life = Math.min(s.maxLife, s.life + 3); drawCard(state, side); logLine(state, `🎼 SEQUENCE ${h.sequence.join('→')} — mend 3 and draw!`); h.sequence = []; }
}

// --- Playing cards --------------------------------------------------------------
export function canPlay(state, side, cardId) {
  const card = CARD_BY_ID[cardId];
  return !state.winner && state.turn === side && state[side].energy >= card.cost;
}
export function playCard(state, side, handIndex, laneId) {
  const s = state[side], foeSide = otherSide(side), foe = state[foeSide];
  const cardId = s.hand[handIndex];
  if (!cardId || !canPlay(state, side, cardId)) return { ok: false, why: 'Not enough Aether.' };
  const card = CARD_BY_ID[cardId];
  if (card.type === 'Creature' && s.board[laneId].length >= 3) return { ok: false, why: 'That lane is full (3 max).' };
  s.hand.splice(handIndex, 1);
  s.energy -= card.cost;
  s.playedThisTurn.push(cardId);
  if (side === 'player') state.stats.played += 1;
  logLine(state, `${side === 'player' ? '🃏 You play' : '🃏 ' + s.name + ' plays'} ${card.name} (${card.cost}◆ ${card.suit}).`);
  registerCombo(state, side, card);

  if (card.type === 'Creature') {
    const inst = instantiate(cardId);
    inst.lane = laneId;
    if (s.relics.some((r) => CARD_BY_ID[r].effect?.kind === 'relicShield')) inst.shield = true;
    s.board[laneId].push(inst);
    if (card.keywords.includes('Draw')) drawCard(state, side);
    if (card.keywords.includes('Mend')) { const n = card.id === 'tide-03' ? 3 : card.id === 'thorn-07' ? 2 : 1; s.life = Math.min(s.maxLife, s.life + n); logLine(state, `🌿 Mend ${n} — ${s.name} at ${s.life} life.`); }
    if (card.keywords.includes('Burn')) damageLife(state, foeSide, card.id === 'sun-05' ? 2 : 1, card.name);
    if (card.keywords.includes('Hex')) hexStrongest(state, foeSide, card.id === 'moon-07' ? 3 : 2, card.name);
    if (card.keywords.includes('Rally')) {
      const targets = card.id === 'thorn-08' ? allCreatures(s) : s.board[laneId];
      for (const c of targets) if (c.uid !== inst.uid) { c.power += 1; c.health += 1; c.maxHealth += 1; }
      logLine(state, `📣 Rally! ${card.name} lifts the court +1/+1.`);
    }
    if (card.id === 'moon-06') drawCard(state, side);
    return { ok: true, inst };
  }
  if (card.type === 'Relic') {
    s.relics.push(cardId);
    logLine(state, `🏺 Relic raised: ${card.name} — ${card.text}`);
    return { ok: true };
  }
  resolveSpell(state, side, card, laneId);
  return { ok: true };
}

function hexStrongest(state, side, amount, source) {
  const pool = allCreatures(state[side]);
  if (!pool.length) return;
  const target = pool.reduce((a, b) => (effectivePower(state, side, b) > effectivePower(state, side, a) ? b : a));
  target.power = Math.max(0, target.power - amount);
  logLine(state, `🕸 Hex! ${baseOf(target).name} withers to ${target.power} power (${source}).`);
}

function resolveSpell(state, side, card, laneId) {
  const s = state[side], foeSide = otherSide(side), foe = state[foeSide];
  const eff = card.effect, n = eff.amount;
  switch (eff.kind) {
    case 'burnLane': for (const c of [...foe.board[laneId]]) damageCreature(state, foeSide, c, n, card.name); break;
    case 'burnAll': for (const c of [...allCreatures(foe)]) damageCreature(state, foeSide, c, n, card.name); break;
    case 'burnLife': damageLife(state, foeSide, n, card.name); break;
    case 'drainLife': damageLife(state, foeSide, n, card.name); s.life = Math.min(s.maxLife, s.life + n); logLine(state, `☾ Drain mends ${s.name} to ${s.life}.`); break;
    case 'mendDraw': s.life = Math.min(s.maxLife, s.life + n); drawCard(state, side); logLine(state, `≋ ${s.name} mends to ${s.life} and draws.`); break;
    case 'drawCards': for (let i = 0; i < n; i++) drawCard(state, side); break;
    case 'hexLane': for (const c of foe.board[laneId]) c.power = Math.max(0, c.power - n); logLine(state, `🕸 The ${laneId} lane withers −${n} power.`); break;
    case 'freezeLane': for (const c of foe.board[laneId]) c.frozen = 1; logLine(state, `❄ The ${laneId} lane is frozen solid for a turn.`); break;
    case 'buffLane': for (const c of s.board[laneId]) { c.power += n; c.health += n; c.maxHealth += n; } logLine(state, `🌿 Overgrowth! The ${laneId} lane swells +${n}/+${n}.`); break;
    case 'rallyAll': for (const c of allCreatures(s)) { c.power += n; c.health += n; c.maxHealth += n; } logLine(state, `🌸 Wildbloom! Every ally +${n}/+${n}.`); break;
    case 'burnStrongest': {
      const pool = allCreatures(foe);
      if (pool.length) { const t = pool.reduce((a, b) => (b.health > a.health ? b : a)); damageCreature(state, foeSide, t, n, card.name); }
      else damageLife(state, foeSide, 2, card.name);
      break;
    }
    default: break;
  }
  checkWinner(state);
}

// --- Combat ---------------------------------------------------------------------
export function legalTargets(state, side, attacker) {
  const foe = state[otherSide(side)];
  const laneFoes = foe.board[attacker.lane];
  const guards = laneFoes.filter((c) => baseOf(c).keywords.includes('Guard'));
  if (guards.length) return { creatures: guards, life: false, why: 'Guard blocks the way' };
  return { creatures: laneFoes, life: laneFoes.length === 0, why: laneFoes.length ? 'Strike a creature, or clear the lane' : 'Lane open — strike life!' };
}

export function attack(state, side, attackerUid, targetUid) {
  const s = state[side], foeSide = otherSide(side), foe = state[foeSide];
  const attacker = allCreatures(s).find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready || attacker.frozen > 0 || state.winner) return { ok: false, why: 'That creature cannot attack.' };
  const legal = legalTargets(state, side, attacker);
  const power = effectivePower(state, side, attacker);
  const base = baseOf(attacker);
  if (targetUid === 'life') {
    if (!legal.life) return { ok: false, why: legal.why };
    attacker.ready = false;
    logLine(state, `⚔ ${base.name} strikes ${foe.name} for ${power}!`);
    damageLife(state, foeSide, power, base.name);
    if (base.keywords.includes('Drain')) { s.life = Math.min(s.maxLife, s.life + power); logLine(state, `☾ Drain mends ${s.name} to ${s.life}.`); }
    return { ok: true, damage: power, toLife: true };
  }
  const defender = legal.creatures.find((c) => c.uid === targetUid);
  if (!defender) return { ok: false, why: legal.why };
  attacker.ready = false;
  const defPower = effectivePower(state, foeSide, defender);
  const defHealthBefore = defender.health;
  logLine(state, `⚔ ${base.name} (${power}) clashes with ${baseOf(defender).name} (${defPower}).`);
  damageCreature(state, foeSide, defender, power, base.name);
  damageCreature(state, side, attacker, defPower, baseOf(defender).name);
  if (base.keywords.includes('Drain')) { s.life = Math.min(s.maxLife, s.life + power); }
  if (base.keywords.includes('Pierce') && power > defHealthBefore) {
    damageLife(state, foeSide, power - defHealthBefore, `${base.name} (Pierce)`);
  }
  checkWinner(state);
  return { ok: true, damage: power, toLife: false };
}

// --- Turn flow --------------------------------------------------------------------
export function startTurn(state, side) {
  const s = state[side];
  state.turn = side;
  s.maxEnergy = Math.min(10, 2 + state.round + (side === 'foe' ? state.difficulty.bonusEnergy : 0));
  s.energy = s.maxEnergy;
  s.playedThisTurn = [];
  state.harmony = { counts: {}, sequence: [], level: 0 };
  for (const c of allCreatures(s)) { if (c.frozen > 0) { c.frozen -= 1; c.ready = false; } else c.ready = true; }
  for (const r of s.relics) {
    const eff = CARD_BY_ID[r].effect;
    if (eff?.kind === 'relicMend') s.life = Math.min(s.maxLife, s.life + eff.amount);
    if (eff?.kind === 'relicDraw') drawCard(state, side);
  }
  drawCard(state, side);
  if (side === 'player') state.stats.turns += 1;
  logLine(state, `— Round ${state.round}: ${side === 'player' ? 'your' : s.name + "'s"} turn (${s.energy}◆ Aether) —`);
}
export function endPlayerTurn(state) {
  if (state.winner) return;
  startTurn(state, 'foe');
}
export function endFoeTurn(state) {
  if (state.winner) return;
  state.round += 1;
  startTurn(state, 'player');
}
export { CARDS };
