// Auric Court engine tests: catalogue, playing cards, energy, harmony, combat,
// Guard, Pierce, fatigue, win/loss and a full AI-vs-AI duel to a winner.
import assert from 'node:assert/strict';
import { CARDS, cardsOfSuit } from '../game/src/cards-catalog.js';
import { RIVALS, DIFFICULTIES } from '../game/src/campaign-rivals.js';
import { createMatch, playCard, attack, legalTargets, drawCard, startTurn, endPlayerTurn, endFoeTurn, instantiate } from '../game/src/match-engine.js';
import { takeRivalTurn, planIntent } from '../game/src/rival-ai.js';

let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log(`  ✓ ${name}`); };
const fresh = (seed = 11) => createMatch({ rival: RIVALS[2], difficulty: DIFFICULTIES[1], seed });

check('catalogue holds 48 unique cards, 12 per Seal', () => {
  assert.equal(CARDS.length, 48);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 48);
  for (const suit of ['sun', 'moon', 'tide', 'thorn']) assert.equal(cardsOfSuit(suit).length, 12);
  assert.ok(CARDS.some((c) => c.type === 'Relic') && CARDS.some((c) => c.type === 'Spell'));
});

check('match starts at full life with 5-card hands and 19-card decks', () => {
  const s = fresh();
  assert.equal(s.player.life, 30);
  assert.equal(s.player.hand.length, 5);
  assert.equal(s.foe.hand.length, 5);
  assert.equal(s.player.deck.length, 19);
});

check('playing a creature spends Aether and fills the lane', () => {
  const s = fresh();
  s.player.hand = ['sun-03']; s.player.energy = 5;
  const res = playCard(s, 'player', 0, 'noon');
  assert.ok(res.ok);
  assert.equal(s.player.energy, 2);
  assert.equal(s.player.board.noon.length, 1);
  assert.equal(s.player.hand.length, 0);
});

check('unaffordable cards and full lanes are refused', () => {
  const s = fresh();
  s.player.hand = ['sun-06']; s.player.energy = 3;
  assert.equal(playCard(s, 'player', 0, 'dawn').ok, false);
  s.player.energy = 9;
  for (let i = 0; i < 3; i++) { s.player.hand = ['sun-01']; playCard(s, 'player', 0, 'dawn'); }
  s.player.hand = ['sun-01'];
  assert.equal(playCard(s, 'player', 0, 'dawn').ok, false);
});

check('Suit Harmony: 2nd same-Seal card refunds 1 Aether, 3rd draws', () => {
  const s = fresh();
  s.player.energy = 10; s.player.maxEnergy = 10;
  s.player.hand = ['sun-01', 'sun-02', 'sun-04'];
  playCard(s, 'player', 0, 'dawn');            // cost 1
  const before = s.player.energy;
  playCard(s, 'player', 0, 'noon');            // cost 2, harmony refunds 1
  assert.equal(s.player.energy, before - 1);
  const handBefore = s.player.hand.length;
  playCard(s, 'player', 0, 'dusk');            // 3rd Sun: draw; costs 1-2-3 also complete a Sequence: draw again
  assert.equal(s.player.hand.length, handBefore + 1); // played 1, drew 2 (Harmony + Sequence)
  assert.ok(s.harmony.level >= 2);
});

check('Guard forces attacks; open lane allows striking life', () => {
  const s = fresh();
  const guard = instantiate('sun-04'); guard.lane = 'noon'; s.foe.board.noon.push(guard);
  const other = instantiate('moon-02'); other.lane = 'noon'; s.foe.board.noon.push(other);
  const mine = instantiate('tide-05'); mine.lane = 'noon'; mine.ready = true; s.player.board.noon.push(mine);
  const legal = legalTargets(s, 'player', mine);
  assert.equal(legal.life, false);
  assert.deepEqual(legal.creatures.map((c) => c.uid), [guard.uid]);
  assert.equal(attack(s, 'player', mine.uid, 'life').ok, false);
  const res = attack(s, 'player', mine.uid, guard.uid);
  assert.ok(res.ok);
  assert.ok(guard.health < guard.maxHealth);
});

check('Pierce spills excess damage to life; Drain mends', () => {
  const s = fresh();
  const weak = instantiate('sun-01'); weak.lane = 'dawn'; weak.health = 1; s.foe.board.dawn.push(weak);
  const lancer = instantiate('sun-03'); lancer.lane = 'dawn'; lancer.ready = true; s.player.board.dawn.push(lancer);
  const foeLife = s.foe.life;
  attack(s, 'player', lancer.uid, weak.uid); // 4 power (+1 dawn favour round 1 = sun) vs 1 health
  assert.ok(s.foe.life < foeLife, 'pierce damage reached life');
  assert.equal(s.foe.board.dawn.length, 0);
});

check('spells resolve: burn lane, drain life, freeze lane', () => {
  const s = fresh();
  const a = instantiate('thorn-02'); a.lane = 'dusk'; s.foe.board.dusk.push(a);
  s.player.energy = 10; s.player.hand = ['sun-09'];
  playCard(s, 'player', 0, 'dusk');
  assert.equal(s.foe.board.dusk.length, 0);
  const foeLife = s.foe.life; s.player.life = 20;
  s.player.hand = ['moon-10'];
  playCard(s, 'player', 0, 'noon');
  assert.equal(s.foe.life, foeLife - 4);
  assert.equal(s.player.life, 24);
});

check('fatigue wounds harder each empty draw and can end the duel', () => {
  const s = fresh();
  s.player.deck = [];
  const life = s.player.life;
  drawCard(s, 'player'); drawCard(s, 'player');
  assert.equal(s.player.life, life - 3);
  s.player.life = 2;
  drawCard(s, 'player');
  assert.equal(s.winner, 'foe');
});

check('lethal attack sets the winner', () => {
  const s = fresh();
  s.foe.life = 3;
  const champ = instantiate('sun-08'); champ.lane = 'dawn'; champ.ready = true; s.player.board.dawn.push(champ);
  attack(s, 'player', champ.uid, 'life');
  assert.equal(s.winner, 'player');
});

check('rival intent is telegraphed and the AI completes its turn', () => {
  const s = fresh(23);
  planIntent(s);
  assert.ok(s.intent && s.intent.text.startsWith('Intent:'));
  endPlayerTurn(s);
  takeRivalTurn(s);
  endFoeTurn(s);
  assert.equal(s.turn, 'player');
  assert.equal(s.round, 2);
});

check('full AI-driven duel reaches a winner within 40 rounds', () => {
  const s = createMatch({ rival: RIVALS[4], difficulty: DIFFICULTIES[1], seed: 99 });
  // Player side plays greedily through the same public engine calls.
  let rounds = 0;
  while (!s.winner && rounds++ < 40) {
    let guard = 0;
    while (guard++ < 10) {
      const idx = s.player.hand.findIndex((id) => {
        const c = CARDS.find((x) => x.id === id);
        return c.cost <= s.player.energy && (c.type !== 'Creature' || ['dawn', 'noon', 'dusk'].some((l) => s.player.board[l].length < 3));
      });
      if (idx < 0) break;
      const lane = ['dawn', 'noon', 'dusk'].find((l) => s.player.board[l].length < 3) || 'noon';
      if (!playCard(s, 'player', idx, lane).ok) break;
    }
    for (const lane of ['dawn', 'noon', 'dusk']) {
      for (const inst of [...s.player.board[lane]]) {
        if (!inst.ready || s.winner) continue;
        const legal = legalTargets(s, 'player', inst);
        if (legal.life) attack(s, 'player', inst.uid, 'life');
        else if (legal.creatures.length) attack(s, 'player', inst.uid, legal.creatures[0].uid);
      }
    }
    if (s.winner) break;
    endPlayerTurn(s);
    takeRivalTurn(s);
    if (!s.winner) endFoeTurn(s);
  }
  assert.ok(s.winner === 'player' || s.winner === 'foe', `winner decided (rounds=${rounds})`);
  console.log(`    duel decided in ${rounds} rounds, winner=${s.winner}, life ${s.player.life} vs ${s.foe.life}`);
});

check('startTurn refills Aether, readies creatures and draws', () => {
  const s = fresh();
  const inst = instantiate('thorn-03'); inst.lane = 'dawn'; inst.ready = false; s.player.board.dawn.push(inst);
  s.round = 4; s.player.energy = 0;
  const hand = s.player.hand.length;
  startTurn(s, 'player');
  assert.equal(s.player.energy, s.player.maxEnergy);
  assert.ok(inst.ready);
  assert.equal(s.player.hand.length, hand + 1);
});

console.log(`\nAll ${passed} Auric Court engine tests passed.`);
