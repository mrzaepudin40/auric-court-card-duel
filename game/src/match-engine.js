// Match engine: pure duel rules — decks, Aether, lanes, combat, combos, fatigue.
// No DOM here; table-render.js draws what this state says, rival-ai.js plays it.
import { CARDS, CARD_BY_ID, RELICS, cardsOfSuit } from './cards-catalog.js';
import { LANE_IDS, laneFavours } from './suits-and-keywords.js';
import { MODES } from './campaign-rivals.js';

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

function pickByType(suit, type, indices, rng) {
  // Cost-curve picks from the shuffled-then-sorted pool: indices into the
  // cheap-to-expensive list, so decks curve out instead of clogging on 7-drops.
  const pool = shuffled(cardsOfSuit(suit).filter((c) => c.type === type), rng)
    .sort((a, b) => a.cost - b.cost);
  return indices.map((i) => pool[Math.min(i, pool.length - 1)].id);
}
// A rival deck: the favoured Seal leads (creatures, spells and relics), others support.
export function buildDeck(favouredSuit, rng, size = 24) {
  const ids = [
    ...pickByType(favouredSuit, 'Creature', [0, 2, 3, 5, 6, 8, 10], rng),
    ...pickByType(favouredSuit, 'Spell', [1, 3, 5], rng),
    ...pickByType(favouredSuit, 'Relic', [1, 3], rng),
  ];
  for (const suit of ['sun', 'moon', 'tide', 'thorn']) {
    if (suit === favouredSuit) continue;
    ids.push(...pickByType(suit, 'Creature', [3, 6, 9], rng), ...pickByType(suit, 'Spell', [2], rng));
  }
  let deck = shuffled(ids, rng);
  if (size > deck.length) {
    const rest = shuffled(CARDS.map((c) => c.id).filter((id) => !deck.includes(id)), rng);
    deck = shuffled([...deck, ...rest.slice(0, size - deck.length)], rng);
  }
  return deck.slice(0, size);
}
export function buildPlayerDeck(rng, size = 24) {
  // Balanced court deck: per Seal 4 creatures + 1 spell + 1 relic = 24 cards,
  // curved cheap so Harmony turns actually happen.
  const ids = [];
  for (const suit of ['sun', 'moon', 'tide', 'thorn']) {
    ids.push(...pickByType(suit, 'Creature', [0, 1, 3, 5], rng),
      ...pickByType(suit, 'Spell', [1], rng), ...pickByType(suit, 'Relic', [0], rng));
  }
  let deck = shuffled(ids, rng);
  if (size > deck.length) {
    const rest = shuffled(CARDS.map((c) => c.id).filter((id) => !deck.includes(id)), rng);
    deck = shuffled([...deck, ...rest.slice(0, size - deck.length)], rng);
  }
  return deck.slice(0, size);
}
export const relicKinds = (state, side) => state[side].relics.map((r) => CARD_BY_ID[r].effect).filter(Boolean);
export const hasRelic = (state, side, kind) => relicKinds(state, side).some((e) => e.kind === kind);
export const relicAmount = (state, side, kind) =>
  relicKinds(state, side).filter((e) => e.kind === kind).reduce((s, e) => s + (e.amount || 0), 0);
export const isWarded = (state, side, inst) =>
  baseOf(inst).keywords.includes('Ward') || hasRelic(state, side, 'relicWard');

function makeSide(name, life, deckIds) {
  return { name, life, maxLife: life, energy: 3, maxEnergy: 3, deck: [...deckIds], hand: [],
    board: { dawn: [], noon: [], dusk: [] }, relics: [], fatigue: 0, playedThisTurn: [] };
}

export function createMatch({ rival, difficulty, seed = 7, mode = MODES[0] }) {
  const rng = makeRng(seed);
  const state = {
    rng, round: 1, turn: 'player', winner: null, rival, difficulty, mode,
    player: makeSide('You, the Challenger', mode.playerLife, buildPlayerDeck(rng, mode.deckSize)),
    foe: makeSide(rival.name, Math.max(12, rival.life + difficulty.lifeBonus + mode.foeLifeBonus),
      buildDeck(rival.suit, rng, mode.deckSize)),
    log: [], stats: { played: 0, damageDealt: 0, creaturesSlain: 0, bestHarmony: 0, turns: 0 },
    harmony: { counts: {}, sequence: [], level: 0 }, intent: null, lastEvents: [],
  };
  state.player.energy = state.player.maxEnergy = 3 + mode.startEnergyBonus;
  state.foe.energy = state.foe.maxEnergy = 3 + mode.startEnergyBonus;
  // Relic Draft: both duelists start with relics already raised.
  if (mode.startRelics > 0) {
    const pool = shuffled(RELICS.map((c) => c.id), rng);
    state.player.relics.push(...pool.slice(0, mode.startRelics));
    state.foe.relics.push(...pool.slice(mode.startRelics, mode.startRelics * 2));
    for (const side of ['player', 'foe']) for (const r of state[side].relics) {
      const eff = CARD_BY_ID[r].effect;
      if (eff?.kind === 'relicHealCap') { state[side].maxLife += eff.amount; state[side].life += eff.amount; }
    }
  }
  // Rival trait rules.
  const trait = rival.trait || {};
  if (trait.kind === 'startRelic') state.foe.relics.push(trait.cardId);
  if (trait.kind === 'startCreature') {
    const inst = instantiate(trait.cardId); inst.lane = 'noon'; inst.ready = false;
    state.foe.board.noon.push(inst);
  }
  for (let i = 0; i < mode.handSize; i++) { drawCard(state, 'player'); drawCard(state, 'foe'); }
  if (trait.kind === 'extraCard') drawCard(state, 'foe');
  logLine(state, `⚔ ${mode.icon} ${mode.name} — ${rival.name} guards the ${rival.reward}.`);
  logLine(state, `✦ Trait: ${trait.text || 'none'}. Dawn favours Sun this round.`);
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
    const wound = Math.max(0, s.fatigue - relicAmount(state, side, 'relicFatigue'));
    s.life -= wound;
    logLine(state, `🕯 Fatigue! ${s.name} takes ${wound} — the deck is empty.`);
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
  if (inst.lane && laneFavours(state.round)[inst.lane] === base.suit) {
    p += state.mode?.favourBonus ?? 1; // lane favour (Sealstorm: +2)
  }
  for (const r of state[side].relics) {
    const eff = CARD_BY_ID[r].effect;
    if (eff && eff.kind === 'relicSuitPower' && eff.suit === base.suit) p += eff.amount;
    if (eff && eff.kind === 'relicPowerAll') p += eff.amount;
  }
  if (side === 'foe' && state.rival.trait?.kind === 'powerAura' && base.suit === state.rival.suit) {
    p += state.rival.trait.amount;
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
  const armor = relicAmount(state, side, 'relicArmor');
  if (armor && amount > 1) { amount = Math.max(1, amount - armor); logLine(state, `🛡 Armour softens the blow to ${amount}.`); }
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
  if (sameSuit === 2) { const refund = 1 + relicAmount(state, side, 'relicHarmony'); s.energy += refund; logLine(state, `✨ HARMONY ×2 (${card.suit}) — +${refund} Aether refunded!`); }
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
    if (hasRelic(state, side, 'relicShield')) inst.shield = true;
    if (side === 'foe' && state.rival.trait?.kind === 'shieldCreatures') inst.shield = true;
    if (hasRelic(state, side, 'relicSwift')) inst.ready = true;
    const healthAura = relicAmount(state, side, 'relicHealthAura');
    if (healthAura) { inst.health += healthAura; inst.maxHealth += healthAura; }
    s.board[laneId].push(inst);
    if (card.keywords.includes('Surge')) { s.energy += 1; logLine(state, `⚡ Surge! ${card.name} refunds 1 Aether.`); }
    if (card.keywords.includes('Draw')) drawCard(state, side);
    if (card.keywords.includes('Mend')) { const n = card.id === 'tide-03' ? 3 : (card.id === 'thorn-07' || card.id === 'thorn-16') ? 2 : 1; s.life = Math.min(s.maxLife, s.life + n); logLine(state, `🌿 Mend ${n} — ${s.name} at ${s.life} life.`); }
    if (card.keywords.includes('Burn')) damageLife(state, foeSide, card.cost >= 4 ? 2 : 1, card.name);
    if (card.keywords.includes('Hex')) hexStrongest(state, foeSide, card.cost >= 5 ? 3 : 2, card.name);
    if (card.keywords.includes('Rally')) {
      const targets = card.cost >= 7 ? allCreatures(s) : s.board[laneId];
      for (const c of targets) if (c.uid !== inst.uid) { c.power += 1; c.health += 1; c.maxHealth += 1; }
      logLine(state, `📣 Rally! ${card.name} lifts the court +1/+1.`);
    }
    if (card.id === 'moon-06') drawCard(state, side);
    return { ok: true, inst };
  }
  if (card.type === 'Relic') {
    s.relics.push(cardId);
    if (card.effect?.kind === 'relicHealCap') {
      s.maxLife += card.effect.amount;
      s.life = Math.min(s.maxLife, s.life + card.effect.amount);
    }
    logLine(state, `🏺 Relic raised: ${card.name} — ${card.text}`);
    return { ok: true };
  }
  resolveSpell(state, side, card, laneId);
  return { ok: true };
}

function hexStrongest(state, side, amount, source) {
  const pool = allCreatures(state[side]).filter((c) => !isWarded(state, side, c));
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
    case 'hexLane': for (const c of foe.board[laneId]) if (!isWarded(state, foeSide, c)) c.power = Math.max(0, c.power - n); logLine(state, `🕸 The ${laneId} lane withers −${n} power (Ward resists).`); break;
    case 'freezeLane': for (const c of foe.board[laneId]) if (!isWarded(state, foeSide, c)) c.frozen = 1; logLine(state, `❄ The ${laneId} lane is frozen solid for a turn (Ward resists).`); break;
    case 'hexAll': for (const c of allCreatures(foe)) if (!isWarded(state, foeSide, c)) c.power = Math.max(0, c.power - n); logLine(state, `🌑 Eclipse! Every enemy withers −${n} power.`); break;
    case 'shieldLane': for (const c of s.board[laneId]) c.shield = true; logLine(state, `🛡 Foam aegis: the ${laneId} lane gains Shield.`); break;
    case 'shieldAll': for (const c of allCreatures(s)) c.shield = true; logLine(state, `🛡 Thornwall! Every ally gains Shield.`); break;
    case 'healLane': for (const c of s.board[laneId]) { c.health += n; c.maxHealth += n; } logLine(state, `≋ Restoration: the ${laneId} lane grows +0/+${n}.`); break;
    case 'gainEnergyDraw': s.energy += n; drawCard(state, side); logLine(state, `☀ Second Sunrise: +${n} Aether and a card.`); break;
    case 'drawEnergy': for (let i = 0; i < n; i++) drawCard(state, side); s.energy += 1; logLine(state, `☾ Borrowed Tomorrow: draw ${n}, +1 Aether.`); break;
    case 'burnRandom': {
      const pool = allCreatures(foe);
      if (pool.length) { const t = pool[Math.floor(state.rng() * pool.length)]; damageCreature(state, foeSide, t, n, card.name); }
      else damageLife(state, foeSide, n, card.name);
      break;
    }
    case 'destroyWeakest': {
      const pool = allCreatures(foe);
      if (pool.length) { const t = pool.reduce((a, b) => (b.health < a.health ? b : a)); damageCreature(state, foeSide, t, 99, card.name); }
      else damageLife(state, foeSide, 2, card.name);
      break;
    }
    case 'drainAll': {
      const hit = [...allCreatures(foe)];
      for (const c of hit) damageCreature(state, foeSide, c, n, card.name);
      s.life = Math.min(s.maxLife, s.life + hit.length);
      logLine(state, `🍄 Sporeburst mends ${s.name} for ${hit.length}.`);
      break;
    }
    case 'summon': {
      if (s.board[laneId].length < 3) {
        const inst = instantiate(eff.cardId); inst.lane = laneId;
        if (hasRelic(state, side, 'relicShield')) inst.shield = true;
        s.board[laneId].push(inst);
        logLine(state, `✦ ${CARD_BY_ID[eff.cardId].name} answers the call in the ${laneId} lane!`);
      } else { drawCard(state, side); logLine(state, `✦ The lane is full — the call becomes a drawn card.`); }
      break;
    }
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
    const drainRelic = relicAmount(state, side, 'relicDrain');
    if (drainRelic) s.life = Math.min(s.maxLife, s.life + drainRelic);
    const thornRelic = relicAmount(state, foeSide, 'relicThorns');
    if (thornRelic) damageCreature(state, side, attacker, thornRelic, 'Thorn relic');
    return { ok: true, damage: power, toLife: true };
  }
  const defender = legal.creatures.find((c) => c.uid === targetUid);
  if (!defender) return { ok: false, why: legal.why };
  attacker.ready = false;
  const defPower = effectivePower(state, foeSide, defender);
  const defHealthBefore = defender.health;
  const blow = power + (base.keywords.includes('Venom') ? 2 : 0);
  logLine(state, `⚔ ${base.name} (${blow}${base.keywords.includes('Venom') ? ' Venom' : ''}) clashes with ${baseOf(defender).name} (${defPower}).`);
  damageCreature(state, foeSide, defender, blow, base.name);
  damageCreature(state, side, attacker, defPower, baseOf(defender).name);
  if (baseOf(defender).keywords.includes('Thorns')) damageCreature(state, side, attacker, 1, 'Thorns');
  const thornRelic2 = relicAmount(state, foeSide, 'relicThorns');
  if (thornRelic2) damageCreature(state, side, attacker, thornRelic2, 'Thorn relic');
  if (base.keywords.includes('Drain')) { s.life = Math.min(s.maxLife, s.life + power); }
  const drainRelic2 = relicAmount(state, side, 'relicDrain');
  if (drainRelic2) s.life = Math.min(s.maxLife, s.life + drainRelic2);
  if (base.keywords.includes('Pierce') && blow > defHealthBefore) {
    damageLife(state, foeSide, blow - defHealthBefore, `${base.name} (Pierce)`);
  }
  checkWinner(state);
  return { ok: true, damage: power, toLife: false };
}

// --- Turn flow --------------------------------------------------------------------
export function startTurn(state, side) {
  const s = state[side];
  state.turn = side;
  s.maxEnergy = Math.min(10, 2 + state.round + (state.mode?.startEnergyBonus || 0)
    + (side === 'foe' ? state.difficulty.bonusEnergy + (state.rival.trait?.kind === 'extraEnergy' ? state.rival.trait.amount : 0) : 0));
  s.energy = s.maxEnergy + relicAmount(state, side, 'relicEnergy');
  s.playedThisTurn = [];
  state.harmony = { counts: {}, sequence: [], level: 0 };
  for (const c of allCreatures(s)) { if (c.frozen > 0) { c.frozen -= 1; c.ready = false; } else c.ready = true; }
  for (const r of s.relics) {
    const eff = CARD_BY_ID[r].effect;
    if (eff?.kind === 'relicMend') s.life = Math.min(s.maxLife, s.life + eff.amount);
    if (eff?.kind === 'relicDraw') drawCard(state, side);
    if (eff?.kind === 'relicBurn') damageLife(state, otherSide(side), eff.amount, CARD_BY_ID[r].name);
  }
  if (side === 'foe' && state.rival.trait?.kind === 'mendPerRound') {
    s.life = Math.min(s.maxLife, s.life + state.rival.trait.amount);
    logLine(state, `≋ ${s.name}'s trait mends ${state.rival.trait.amount} life.`);
  }
  if (side === 'foe' && state.rival.trait?.kind === 'burnPerRound') {
    damageLife(state, 'player', state.rival.trait.amount, `${s.name}'s trait`);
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
