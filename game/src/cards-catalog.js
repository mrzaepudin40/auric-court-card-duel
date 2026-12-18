// The 48-card Auric Court catalogue: 12 cards per Seal — creatures, spells and relics.
// effect kinds are resolved by match-engine.js: burnLane, burnLife, mendLife, drawCards,
// buffLane, shieldLane, hexLane, rallyAll, drainLife, freezeLane.
function card(id, name, suit, cost, type, power, health, keywords, text, effect, art) {
  return { id, name, suit, cost, type, power, health, keywords, text, effect: effect || null, art };
}
const cr = (id, name, suit, cost, p, h, kw, text, art) => card(id, name, suit, cost, 'Creature', p, h, kw, text, null, art);
const sp = (id, name, suit, cost, kw, text, effect, art) => card(id, name, suit, cost, 'Spell', 0, 0, kw, text, effect, art);
const re = (id, name, suit, cost, kw, text, effect, art) => card(id, name, suit, cost, 'Relic', 0, 0, kw, text, effect, art);

export const CARDS = [
  // ---- SUN: aggression, burn, rally ----
  cr('sun-01', 'Dawn Herald', 'sun', 1, 2, 1, ['Swift'], 'Swift. The court wakes when she does.', 'herald'),
  cr('sun-02', 'Ember Squire', 'sun', 2, 3, 2, ['Burn'], 'Burn 1: singe the rival when played.', 'squire'),
  cr('sun-03', 'Gilded Lancer', 'sun', 3, 4, 3, ['Pierce'], 'Pierce. No wall is tall enough.', 'lancer'),
  cr('sun-04', 'Solar Bailiff', 'sun', 3, 2, 5, ['Guard'], 'Guard. Order, at spear-point.', 'bailiff'),
  cr('sun-05', 'Phoenix Page', 'sun', 4, 4, 4, ['Swift', 'Burn'], 'Swift. Burn 2 on arrival.', 'phoenix'),
  cr('sun-06', 'Noon Colossus', 'sun', 6, 7, 7, ['Pierce'], 'Pierce. Its shadow is a verdict.', 'colossus'),
  cr('sun-07', 'Cinder Choir', 'sun', 4, 3, 5, ['Rally'], 'Rally: lane allies +1/+1.', 'choir'),
  cr('sun-08', 'Aurora Champion', 'sun', 5, 6, 5, ['Swift'], 'Swift. First light, last word.', 'champion'),
  sp('sun-09', 'Flare Verdict', 'sun', 2, ['Burn'], 'Burn 3 to every enemy in a lane.', { kind: 'burnLane', amount: 3 }, 'flare'),
  sp('sun-10', 'Solar Edict', 'sun', 4, ['Burn'], 'Burn 5 to the rival life.', { kind: 'burnLife', amount: 5 }, 'edict'),
  re('sun-11', 'Crown of Noon', 'sun', 3, ['Rally'], 'Relic: your Sun creatures +1 power.', { kind: 'relicSuitPower', suit: 'sun', amount: 1 }, 'crown'),
  sp('sun-12', 'Kindled Oath', 'sun', 1, ['Draw'], 'Draw 1. Gain 1 Aether next turn.', { kind: 'drawCards', amount: 1 }, 'oath'),
  // ---- MOON: hex, draw, drain ----
  cr('moon-01', 'Veiled Scribe', 'moon', 1, 1, 2, ['Draw'], 'Draw a card when played.', 'scribe'),
  cr('moon-02', 'Umbral Cat', 'moon', 2, 3, 2, ['Swift'], 'Swift. It was never there.', 'cat'),
  cr('moon-03', 'Dream Warden', 'moon', 3, 2, 6, ['Guard', 'Shield'], 'Guard. Shield.', 'warden'),
  cr('moon-04', 'Hexweaver', 'moon', 3, 3, 3, ['Hex'], 'Hex: an enemy −2 power.', 'weaver'),
  cr('moon-05', 'Starless Knight', 'moon', 4, 5, 4, ['Drain'], 'Drain. Every cut is a tithe.', 'knight'),
  cr('moon-06', 'Oracle of Eclipses', 'moon', 5, 4, 6, ['Draw'], 'Draw 2 when played.', 'oracle'),
  cr('moon-07', 'Nightmare Herald', 'moon', 5, 6, 5, ['Hex'], 'Hex the strongest enemy −3.', 'nightmare'),
  cr('moon-08', 'The Hollow Regent', 'moon', 7, 8, 8, ['Drain', 'Guard'], 'Guard. Drain. Bow, or bleed.', 'regent'),
  sp('moon-09', 'Veil of Static', 'moon', 2, ['Hex'], 'Every enemy in a lane −2 power.', { kind: 'hexLane', amount: 2 }, 'veil'),
  sp('moon-10', 'Stolen Starlight', 'moon', 3, ['Drain'], 'Drain 4 from the rival life.', { kind: 'drainLife', amount: 4 }, 'starlight'),
  re('moon-11', 'Mirror of Tides Past', 'moon', 3, ['Draw'], 'Relic: draw +1 each round.', { kind: 'relicDraw', amount: 1 }, 'mirror'),
  sp('moon-12', 'Lullaby of Knives', 'moon', 4, ['Burn'], 'Burn 2 to all enemies everywhere.', { kind: 'burnAll', amount: 2 }, 'lullaby'),
  // ---- TIDE: shield, mend, tempo ----
  cr('tide-01', 'Foam Runner', 'tide', 1, 2, 2, ['Swift'], 'Swift. Gone with the foam.', 'runner'),
  cr('tide-02', 'Coral Sentinel', 'tide', 2, 1, 5, ['Guard', 'Shield'], 'Guard. Shield.', 'sentinel'),
  cr('tide-03', 'Tidecaller', 'tide', 3, 3, 4, ['Mend'], 'Mend 3 life when played.', 'caller'),
  cr('tide-04', 'Glass Leviathan', 'tide', 5, 6, 8, ['Shield'], 'Shield. The deep, made visible.', 'leviathan'),
  cr('tide-05', 'Mist Duelist', 'tide', 3, 4, 3, ['Swift'], 'Swift. You duel the mist first.', 'duelist'),
  cr('tide-06', 'Pearl Matriarch', 'tide', 4, 3, 6, ['Mend', 'Rally'], 'Mend 2. Rally her lane.', 'matriarch'),
  cr('tide-07', 'Undertow Brute', 'tide', 4, 5, 5, ['Pierce'], 'Pierce. The current decides.', 'brute'),
  cr('tide-08', 'Storm Sovereign', 'tide', 7, 8, 7, ['Swift', 'Shield'], 'Swift. Shield. Landfall.', 'sovereign'),
  sp('tide-09', 'Returning Wave', 'tide', 2, ['Mend'], 'Mend 5 life. Draw 1.', { kind: 'mendDraw', amount: 5 }, 'wave'),
  sp('tide-10', 'Frozen Harbour', 'tide', 3, ['Hex'], 'Enemies in a lane cannot attack next turn.', { kind: 'freezeLane', amount: 1 }, 'harbour'),
  re('tide-11', 'Heart of the Maelstrom', 'tide', 4, ['Shield'], 'Relic: your creatures gain Shield.', { kind: 'relicShield', amount: 1 }, 'maelstrom'),
  sp('tide-12', 'Second Current', 'tide', 1, ['Draw'], 'Draw 2, then discard nothing. Tempo!', { kind: 'drawCards', amount: 2 }, 'current'),
  // ---- THORN: growth, guard walls, rally ----
  cr('thorn-01', 'Seedling Sprite', 'thorn', 1, 1, 3, ['Mend'], 'Mend 1 when played.', 'sprite'),
  cr('thorn-02', 'Briar Wolf', 'thorn', 2, 3, 3, ['Swift'], 'Swift. The hedge hunts.', 'wolf'),
  cr('thorn-03', 'Hedge Knight', 'thorn', 3, 3, 5, ['Guard'], 'Guard. Rooted in honour.', 'hedge'),
  cr('thorn-04', 'Venom Dryad', 'thorn', 3, 4, 3, ['Hex'], 'Hex: an enemy −2 power.', 'dryad'),
  cr('thorn-05', 'Grove Titan', 'thorn', 6, 7, 9, ['Guard'], 'Guard. Older than the court.', 'titan'),
  cr('thorn-06', 'Thorn Dancer', 'thorn', 4, 5, 4, ['Pierce', 'Swift'], 'Swift. Pierce.', 'dancer'),
  cr('thorn-07', 'Blossom Oracle', 'thorn', 4, 3, 5, ['Draw', 'Mend'], 'Draw 1. Mend 2.', 'blossom'),
  cr('thorn-08', 'Elder of the Wild Court', 'thorn', 7, 9, 9, ['Rally'], 'Rally: all your creatures +1/+1.', 'elder'),
  sp('thorn-09', 'Sudden Overgrowth', 'thorn', 2, ['Rally'], 'Your creatures in a lane +2/+2.', { kind: 'buffLane', amount: 2 }, 'overgrowth'),
  sp('thorn-10', 'Poisoned Chalice', 'thorn', 3, ['Burn'], 'Burn 4 to the strongest enemy.', { kind: 'burnStrongest', amount: 4 }, 'chalice'),
  re('thorn-11', 'Rootbound Throne', 'thorn', 3, ['Mend'], 'Relic: mend 2 life each round.', { kind: 'relicMend', amount: 2 }, 'throne'),
  sp('thorn-12', 'Wildbloom Surge', 'thorn', 5, ['Rally'], 'All your creatures +2/+2.', { kind: 'rallyAll', amount: 2 }, 'wildbloom'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export function cardsOfSuit(suit) { return CARDS.filter((c) => c.suit === suit); }
export function cardValue(c) {
  // Rough strength score the rival AI uses to rank plays.
  if (c.type === 'Creature') return c.power * 1.2 + c.health + c.keywords.length * 1.4;
  if (c.type === 'Relic') return 5 + c.cost;
  return 3 + c.cost * 1.5;
}
