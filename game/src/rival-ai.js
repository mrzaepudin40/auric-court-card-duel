// Rival AI: telegraphed intent the player can counter, value-based plays,
// lethal checks, Guard-aware attacks. Difficulty scales mistakes.
import { CARD_BY_ID, cardValue } from './cards-catalog.js';
import { LANE_IDS } from './suits-and-keywords.js';
import { allCreatures, attack, baseOf, effectivePower, legalTargets, logLine, playCard } from './match-engine.js';

function laneScore(state, side, lane) {
  return state[side].board[lane].reduce((sum, c) => sum + effectivePower(state, side, c) + c.health * 0.4, 0);
}
export function weakestLaneFor(state, side) {
  return [...LANE_IDS].sort((a, b) => laneScore(state, side, a) - laneScore(state, side, b))[0];
}
function bestLaneToPlay(state, card) {
  if (card.type !== 'Creature') {
    // Spells aim where enemies cluster (or own lane for buffs).
    const foeCounts = LANE_IDS.map((l) => [l, state.player.board[l].length]);
    const ownCounts = LANE_IDS.map((l) => [l, state.foe.board[l].length]);
    if (['buffLane'].includes(card.effect?.kind)) return ownCounts.sort((a, b) => b[1] - a[1])[0][0];
    return foeCounts.sort((a, b) => b[1] - a[1])[0][0];
  }
  const open = LANE_IDS.filter((l) => state.foe.board[l].length < 3);
  if (!open.length) return null;
  // Guards shore up the lane the player threatens most; Swift hunts open lanes.
  if (card.keywords.includes('Guard')) return open.sort((a, b) => laneScore(state, 'player', b) - laneScore(state, 'player', a))[0];
  return open.sort((a, b) => laneScore(state, 'player', a) - laneScore(state, 'player', b))[0];
}

// The intent chip: the strongest card the rival plans to play next turn.
export function planIntent(state) {
  const foe = state.foe;
  const nextEnergy = Math.min(10, 3 + state.round + state.difficulty.bonusEnergy);
  const affordable = foe.hand.map((id) => CARD_BY_ID[id]).filter((c) => c.cost <= nextEnergy);
  if (!affordable.length) { state.intent = { text: 'Gathering Aether…', cardId: null }; return state.intent; }
  const best = affordable.sort((a, b) => cardValue(b) - cardValue(a))[0];
  state.intent = { cardId: best.id, text: `Intent: ${best.name} (${best.cost}◆)` };
  return state.intent;
}

export function rivalPlayPhase(state) {
  const foe = state.foe;
  const mistakeChance = state.difficulty.aiMistake * (1 - state.rival.skill);
  let guard = 0;
  while (!state.winner && guard++ < 12) {
    const options = foe.hand
      .map((id, i) => ({ id, i, card: CARD_BY_ID[id] }))
      .filter((o) => o.card.cost <= foe.energy)
      .filter((o) => o.card.type !== 'Creature' || LANE_IDS.some((l) => foe.board[l].length < 3));
    if (!options.length) break;
    options.sort((a, b) => cardValue(b.card) - cardValue(a.card));
    const pick = state.rng() < mistakeChance && options.length > 1
      ? options[Math.floor(state.rng() * options.length)] : options[0];
    const lane = bestLaneToPlay(state, pick.card) || 'noon';
    const before = foe.hand.length;
    const res = playCard(state, 'foe', pick.i, lane);
    if (!res.ok || foe.hand.length === before) break;
  }
}

export function rivalAttackPhase(state) {
  let guard = 0;
  while (!state.winner && guard++ < 20) {
    const ready = allCreatures(state.foe).filter((c) => c.ready && c.frozen === 0);
    if (!ready.length) break;
    // Lethal first: if open-lane power kills, take it.
    const openPower = ready.filter((c) => legalTargets(state, 'foe', c).life)
      .reduce((sum, c) => sum + effectivePower(state, 'foe', c), 0);
    const attacker = ready.sort((a, b) => effectivePower(state, 'foe', b) - effectivePower(state, 'foe', a))[0];
    const legal = legalTargets(state, 'foe', attacker);
    if (legal.life) { attack(state, 'foe', attacker.uid, 'life'); continue; }
    if (!legal.creatures.length) { attacker.ready = false; continue; }
    // Trade up: kill the biggest threat it can, else chip the Guard.
    const power = effectivePower(state, 'foe', attacker);
    const killable = legal.creatures.filter((c) => c.health <= power || c.shield);
    const target = (killable.length ? killable : legal.creatures)
      .sort((a, b) => effectivePower(state, 'player', b) - effectivePower(state, 'player', a))[0];
    if (openPower >= state.player.life) logLine(state, `☠ ${state.rival.name} smells lethal!`);
    attack(state, 'foe', attacker.uid, target.uid);
  }
}

export function takeRivalTurn(state) {
  rivalPlayPhase(state);
  if (!state.winner) rivalAttackPhase(state);
  planIntent(state);
  return state;
}
export { baseOf };
