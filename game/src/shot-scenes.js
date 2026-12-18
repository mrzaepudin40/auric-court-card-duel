// Deterministic screenshot scenes: real match states built through the engine,
// frozen mid-duel so the cover shows the whole game at a glance.
import { RIVALS, DIFFICULTIES, MODES } from './campaign-rivals.js';
import { createMatch, instantiate, logLine } from './match-engine.js';
import { planIntent } from './rival-ai.js';

function place(state, side, lane, cardId, tweak = {}) {
  const inst = instantiate(cardId);
  inst.lane = lane;
  Object.assign(inst, tweak);
  state[side].board[lane].push(inst);
  return inst;
}

export function coverScene() {
  const rival = RIVALS[5]; // Vesper Quill, sixth of eight rivals
  const state = createMatch({ rival, difficulty: DIFFICULTIES[1], mode: MODES[2], seed: 42 }); // Relic Draft
  state.round = 6;
  state.player.life = 24; state.foe.life = 17;
  state.player.energy = 6; state.player.maxEnergy = 8;
  state.foe.energy = 0; state.foe.maxEnergy = 8;
  state.player.hand = ['sun-15', 'moon-10', 'tide-19', 'thorn-17', 'sun-24'];
  state.foe.hand = ['moon-08', 'moon-17', 'tide-10', 'thorn-15', 'sun-06'];
  state.player.deck = state.player.deck.slice(0, 11);
  state.foe.deck = state.foe.deck.slice(0, 12);
  state.player.relics = ['sun-11', 'tide-20'];
  state.foe.relics = ['moon-11', 'moon-21'];
  state.harmony = { counts: { sun: 2 }, sequence: [2, 3], level: 1 };
  state.stats = { played: 14, damageDealt: 21, creaturesSlain: 5, bestHarmony: 2, turns: 6 };
  place(state, 'foe', 'dawn', 'moon-03', { health: 4, ready: false });       // Dream Warden, Guard+Shield
  place(state, 'foe', 'dawn', 'moon-02', { ready: false });                  // Umbral Cat
  place(state, 'foe', 'noon', 'moon-05', { health: 3, ready: false });       // Starless Knight, Drain
  place(state, 'foe', 'noon', 'sun-06', { health: 6, ready: false });        // Noon Colossus
  place(state, 'foe', 'dusk', 'thorn-03', { ready: false });                 // Hedge Knight, Guard
  place(state, 'foe', 'dusk', 'tide-14', { health: 6, ready: false });       // Barnacle Bulwark, Guard+Thorns
  place(state, 'player', 'dawn', 'sun-03', { ready: true });                 // Gilded Lancer, Pierce
  place(state, 'player', 'dawn', 'sun-04', { health: 4, ready: false });     // Solar Bailiff, Guard
  place(state, 'player', 'noon', 'tide-05', { ready: true });                // Mist Duelist, Swift
  place(state, 'player', 'noon', 'thorn-14', { health: 3, ready: true });   // Venomfang Alpha, Venom
  place(state, 'player', 'dusk', 'moon-04', { ready: false });               // Hexweaver
  place(state, 'player', 'dusk', 'sun-14', { health: 5, ready: true });      // Kilnforged Golem, Thorns
  state.log = [];
  logLine(state, '☾ Vesper drains 4 — Stolen Starlight!');
  logLine(state, '✨ HARMONY ×2 (sun) — +1 Aether!');
  logLine(state, '⚔ Gilded Lancer pierces the Dream Warden.');
  logLine(state, '— Round 6: your turn (6◆ Aether) —');
  logLine(state, '👁 Intent read: she plans The Hollow Regent. Counter it!');
  planIntent(state);
  state.intent = { cardId: 'moon-08', text: 'Intent: The Hollow Regent (7◆)' };
  return { screen: 'match', match: state, rivalIdx: 5, modeIdx: 2, selectedHand: 0, message: 'Seraph of the Zenith selected — 96 cards, 8 rivals, 4 modes, 24 relics!' };
}

export function victoryScene() {
  const { match } = coverScene();
  match.winner = 'player';
  match.foe.life = 0;
  match.player.life = 19;
  match.round = 9;
  match.stats = { played: 21, damageDealt: 38, creaturesSlain: 11, bestHarmony: 3, turns: 9 };
  return { screen: 'end', match, rivalIdx: 5, modeIdx: 2 };
}

export function defeatScene() {
  const { match } = coverScene();
  match.winner = 'foe';
  match.player.life = 0;
  match.foe.life = 8;
  match.round = 10;
  match.stats = { played: 23, damageDealt: 29, creaturesSlain: 8, bestHarmony: 2, turns: 10 };
  return { screen: 'end', match, rivalIdx: 5, modeIdx: 2 };
}

export function titleScene() {
  return { screen: 'title', match: null, rivalIdx: 5, modeIdx: 2 };
}

export function codexScene() {
  return { screen: 'codex', match: null, rivalIdx: 5, modeIdx: 2, codexSuit: 'relic' };
}
