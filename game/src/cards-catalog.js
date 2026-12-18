// The 96-card Auric Court catalogue: 24 cards per Seal — 48 creatures, 24 spells, 24 relics.
// Every card carries a rarity (Common/Rare/Epic/Legendary) shown by its frame and gem pips.
// Effect kinds are resolved by match-engine.js (burn/drain/hex/freeze/shield/summon/relic auras…).
export const RARITIES = ['Common', 'Rare', 'Epic', 'Legendary'];
function rarityOf(cost, type, keywords) {
  if (cost >= 7 || (cost === 6 && keywords.length >= 2)) return 'Legendary';
  if (cost >= 5 || (type === 'Relic' && cost >= 4)) return 'Epic';
  if (cost >= 3) return 'Rare';
  return 'Common';
}
function card(id, name, suit, cost, type, power, health, keywords, text, effect, art) {
  return { id, name, suit, cost, type, power, health, keywords, text, effect: effect || null, art,
    rarity: rarityOf(cost, type, keywords) };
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
  // ---- V2 EXPANSION: 48 more cards (ids 13–24 per Seal) ----
  // SUN 13–24: surge, thorns, burn
  cr('sun-13', 'Banneret of First Light', 'sun', 2, 2, 3, ['Surge'], 'Surge: gain 1 Aether when played.', 'banneret'),
  cr('sun-14', 'Kilnforged Golem', 'sun', 4, 4, 6, ['Thorns'], 'Thorns 1: attackers take 1 back.', 'golem'),
  cr('sun-15', 'Seraph of the Zenith', 'sun', 6, 7, 6, ['Swift', 'Ward'], 'Swift. Ward: immune to Hex and Freeze.', 'seraph'),
  cr('sun-16', 'Ashen Duelist', 'sun', 3, 4, 2, ['Venom'], 'Venom: its blows deal +2 to creatures.', 'ashen'),
  sp('sun-17', 'Solar Flare Salvo', 'sun', 3, ['Burn'], 'Burn 2 to a random enemy creature (or the rival).', { kind: 'burnRandom', amount: 2 }, 'salvo'),
  sp('sun-18', 'Call the Dawn Guard', 'sun', 4, ['Rally'], 'Summon a Solar Bailiff into a lane.', { kind: 'summon', cardId: 'sun-04' }, 'dawnguard'),
  sp('sun-19', 'Second Sunrise', 'sun', 2, ['Surge'], 'Gain 2 Aether. Draw 1.', { kind: 'gainEnergyDraw', amount: 2 }, 'sunrise'),
  re('sun-20', 'Emberheart Standard', 'sun', 2, ['Burn'], 'Relic: burn the rival for 1 each round.', { kind: 'relicBurn', amount: 1 }, 'standard'),
  re('sun-21', 'Aegis of the Noon Court', 'sun', 3, ['Shield'], 'Relic: damage to your life is reduced by 1.', { kind: 'relicArmor', amount: 1 }, 'aegis'),
  re('sun-22', 'Chalice of Long Days', 'sun', 2, ['Mend'], 'Relic: +4 max life, and mend 4 now.', { kind: 'relicHealCap', amount: 4 }, 'chalice2'),
  re('sun-23', 'Warhorn of Harmony', 'sun', 3, ['Rally'], 'Relic: Harmony ×2 refunds +1 extra Aether.', { kind: 'relicHarmony', amount: 1 }, 'warhorn'),
  re('sun-24', 'Throne of Embers', 'sun', 5, ['Thorns'], 'Relic: attackers against you take 1.', { kind: 'relicThorns', amount: 1 }, 'emberthrone'),
  // MOON 13–24: ward, venom, hex
  cr('moon-13', 'Pale Archivist', 'moon', 2, 1, 4, ['Draw', 'Ward'], 'Draw a card when played. Ward.', 'archivist'),
  cr('moon-14', 'Gloomfang Stalker', 'moon', 3, 3, 3, ['Venom', 'Swift'], 'Swift. Venom: +2 damage to creatures.', 'gloomfang'),
  cr('moon-15', 'Widow of the Ninth Bell', 'moon', 5, 5, 6, ['Hex', 'Drain'], 'Hex the strongest enemy. Drain.', 'widow'),
  cr('moon-16', 'Starfall Revenant', 'moon', 6, 6, 7, ['Drain', 'Thorns'], 'Drain. Thorns 1.', 'revenant'),
  sp('moon-17', 'Eclipse Decree', 'moon', 5, ['Hex'], 'Every enemy creature −2 power.', { kind: 'hexAll', amount: 2 }, 'eclipse'),
  sp('moon-18', 'Unmake the Weak', 'moon', 3, ['Burn'], 'Destroy the weakest enemy creature.', { kind: 'destroyWeakest', amount: 1 }, 'unmake'),
  sp('moon-19', 'Borrowed Tomorrow', 'moon', 1, ['Draw'], 'Draw 2. Gain 1 Aether.', { kind: 'drawEnergy', amount: 2 }, 'tomorrow'),
  re('moon-20', 'Grimoire of Borrowed Stars', 'moon', 3, ['Draw'], 'Relic: draw +1 each round.', { kind: 'relicDraw', amount: 1 }, 'grimoire'),
  re('moon-21', 'Veil of the Wardens', 'moon', 3, ['Ward'], 'Relic: your creatures gain Ward.', { kind: 'relicWard', amount: 1 }, 'veilward'),
  re('moon-22', 'Siphon of the Hollow Court', 'moon', 4, ['Drain'], 'Relic: your attacks mend you 1.', { kind: 'relicDrain', amount: 1 }, 'siphon'),
  re('moon-23', 'Hourglass of Fatigue', 'moon', 2, ['Draw'], 'Relic: Fatigue wounds you 2 less.', { kind: 'relicFatigue', amount: 2 }, 'hourglass'),
  re('moon-24', 'Crown of the Starless Deep', 'moon', 5, ['Hex'], 'Relic: your Moon creatures +1 power.', { kind: 'relicSuitPower', suit: 'moon', amount: 1 }, 'starlesscrown'),
  // TIDE 13–24: shield, mend, swift
  cr('tide-13', 'Harbour Runner', 'tide', 1, 2, 1, ['Surge'], 'Surge: gain 1 Aether when played.', 'harbourrunner'),
  cr('tide-14', 'Barnacle Bulwark', 'tide', 3, 1, 7, ['Guard', 'Thorns'], 'Guard. Thorns 1.', 'bulwark'),
  cr('tide-15', 'Tempest Herald', 'tide', 5, 6, 5, ['Swift', 'Burn'], 'Swift. Burn 2 on arrival.', 'tempest'),
  cr('tide-16', 'Pearlguard Captain', 'tide', 4, 3, 6, ['Guard', 'Ward'], 'Guard. Ward: immune to Hex and Freeze.', 'pearlguard'),
  sp('tide-17', 'Aegis of Foam', 'tide', 2, ['Shield'], 'Your creatures in a lane gain Shield.', { kind: 'shieldLane', amount: 1 }, 'foam'),
  sp('tide-18', 'Tidal Restoration', 'tide', 3, ['Mend'], 'Your creatures in a lane grow +0/+3 and mend.', { kind: 'healLane', amount: 3 }, 'restoration'),
  sp('tide-19', 'Call the Leviathan', 'tide', 6, ['Shield'], 'Summon a Glass Leviathan into a lane.', { kind: 'summon', cardId: 'tide-04' }, 'callleviathan'),
  re('tide-20', 'Conch of Swift Currents', 'tide', 3, ['Swift'], 'Relic: your creatures can attack at once.', { kind: 'relicSwift', amount: 1 }, 'conch'),
  re('tide-21', 'Pearl of the Deep Court', 'tide', 4, ['Shield'], 'Relic: your Tide creatures +1 power.', { kind: 'relicSuitPower', suit: 'tide', amount: 1 }, 'pearl'),
  re('tide-22', 'Fountain of Second Chances', 'tide', 3, ['Mend'], 'Relic: mend 2 life each round.', { kind: 'relicMend', amount: 2 }, 'fountain'),
  re('tide-23', 'Anchor of the Maelstrom', 'tide', 4, ['Guard'], 'Relic: your creatures enter with +2 health.', { kind: 'relicHealthAura', amount: 2 }, 'anchor'),
  re('tide-24', 'Sceptre of the Storm Sovereign', 'tide', 5, ['Surge'], 'Relic: +1 Aether each round.', { kind: 'relicEnergy', amount: 1 }, 'sceptre'),
  // THORN 13–24: growth, venom, rally
  cr('thorn-13', 'Sapling Charger', 'thorn', 2, 3, 2, ['Surge'], 'Surge: gain 1 Aether when played.', 'sapling'),
  cr('thorn-14', 'Venomfang Alpha', 'thorn', 4, 4, 4, ['Venom'], 'Venom: its blows deal +2 to creatures.', 'venomfang'),
  cr('thorn-15', 'Ancient Briarheart', 'thorn', 6, 5, 10, ['Guard', 'Thorns'], 'Guard. Thorns 1. The hedge remembers.', 'briarheart'),
  cr('thorn-16', 'Bloomcaller Druid', 'thorn', 3, 2, 4, ['Mend', 'Draw'], 'Mend 2. Draw a card when played.', 'bloomcaller'),
  sp('thorn-17', 'Thornwall Rising', 'thorn', 3, ['Shield'], 'All your creatures gain Shield.', { kind: 'shieldAll', amount: 1 }, 'thornwall'),
  sp('thorn-18', 'Call the Grove Titan', 'thorn', 6, ['Guard'], 'Summon a Grove Titan into a lane.', { kind: 'summon', cardId: 'thorn-05' }, 'calltitan'),
  sp('thorn-19', 'Sporeburst', 'thorn', 4, ['Burn'], 'Burn 1 to every enemy, mend 1 per foe hit.', { kind: 'drainAll', amount: 1 }, 'sporeburst'),
  re('thorn-20', 'Seedvault of the Wild Court', 'thorn', 3, ['Rally'], 'Relic: your Thorn creatures +1 power.', { kind: 'relicSuitPower', suit: 'thorn', amount: 1 }, 'seedvault'),
  re('thorn-21', 'Heartwood Armour', 'thorn', 3, ['Shield'], 'Relic: damage to your life is reduced by 1.', { kind: 'relicArmor', amount: 1 }, 'heartwood'),
  re('thorn-22', 'Crown of Blossoms', 'thorn', 2, ['Mend'], 'Relic: +4 max life, and mend 4 now.', { kind: 'relicHealCap', amount: 4 }, 'blossomcrown'),
  re('thorn-23', 'Banner of the Overgrowth', 'thorn', 4, ['Rally'], 'Relic: all your creatures +1 power.', { kind: 'relicPowerAll', amount: 1 }, 'overbanner'),
  re('thorn-24', 'Rootcrown of the Elder', 'thorn', 5, ['Thorns'], 'Relic: attackers against you take 1.', { kind: 'relicThorns', amount: 1 }, 'rootcrown'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export function cardsOfSuit(suit) { return CARDS.filter((c) => c.suit === suit); }
export const RELICS = CARDS.filter((c) => c.type === 'Relic');
export const SCALE = { cards: CARDS.length, creatures: CARDS.filter((c) => c.type === 'Creature').length,
  spells: CARDS.filter((c) => c.type === 'Spell').length, relics: RELICS.length };
export function cardValue(c) {
  // Rough strength score the rival AI uses to rank plays.
  if (c.type === 'Creature') return c.power * 1.2 + c.health + c.keywords.length * 1.4;
  if (c.type === 'Relic') return 5 + c.cost;
  return 3 + c.cost * 1.5;
}
