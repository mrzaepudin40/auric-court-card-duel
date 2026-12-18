// The eight rivals of the Auric Court ladder, weakest to the Hollow Regent.
// Every rival carries a real trait rule enforced by match-engine.js.
export const RIVALS = [
  { id: 'pip', name: 'Pippa the Page', title: 'Keeper of the Dawn Door', suit: 'sun', life: 24, skill: 0.35,
    taunt: 'I polished every seal myself. Mostly.', portrait: 'page', reward: 'Bronze Seal',
    trait: { kind: 'extraCard', amount: 1, text: 'Starts with +1 card' } },
  { id: 'sable', name: 'Sable Fenwick', title: 'Duelist of the Ember Stair', suit: 'sun', life: 26, skill: 0.45,
    taunt: 'First blood is a courtesy. I skip courtesies.', portrait: 'duelist', reward: 'Ember Seal',
    trait: { kind: 'burnPerRound', amount: 1, text: 'Burns you for 1 each round' } },
  { id: 'marl', name: 'Marlow Venn', title: 'Harbourmaster of Second Chances', suit: 'tide', life: 27, skill: 0.5,
    taunt: 'The tide returns everything. Even you.', portrait: 'harbour', reward: 'Tide Seal',
    trait: { kind: 'mendPerRound', amount: 2, text: 'Mends 2 life each round' } },
  { id: 'briar', name: 'Mother Briar', title: 'Voice of the Wild Court', suit: 'thorn', life: 30, skill: 0.65,
    taunt: 'Cut me down, child. I keep the roots.', portrait: 'briar', reward: 'Thorn Seal',
    trait: { kind: 'startCreature', cardId: 'thorn-01', text: 'Starts with a Seedling Sprite in play' } },
  { id: 'corin', name: 'Corin Ashvale', title: 'Warden of the Drowned Gate', suit: 'tide', life: 31, skill: 0.72,
    taunt: 'Every gate I guard stays shut. Try yours.', portrait: 'warden', reward: 'Gate Seal',
    trait: { kind: 'shieldCreatures', amount: 1, text: 'His creatures enter with Shield' } },
  { id: 'vesper', name: 'Vesper Quill', title: 'Hexweaver of the Ninth Bell', suit: 'moon', life: 32, skill: 0.8,
    taunt: 'I have read your hand. It ends badly.', portrait: 'vesper', reward: 'Moon Seal',
    trait: { kind: 'startRelic', cardId: 'moon-11', text: 'Starts with the Mirror of Tides Past' } },
  { id: 'isolde', name: 'Isolde Thornmantle', title: 'Champion of the Wild Court', suit: 'thorn', life: 34, skill: 0.88,
    taunt: 'The court grew me for exactly this duel.', portrait: 'champion', reward: 'Wild Seal',
    trait: { kind: 'powerAura', amount: 1, text: 'Her Thorn creatures fight at +1 power' } },
  { id: 'regent', name: 'The Hollow Regent', title: 'Sovereign of the Four Seals', suit: 'moon', life: 36, skill: 0.95,
    taunt: 'Four seals. One throne. Kneel.', portrait: 'regent', reward: 'The Auric Crown',
    trait: { kind: 'extraEnergy', amount: 1, text: '+1 Aether every round' } },
];

export const DIFFICULTIES = [
  { id: 'courtier', name: 'Courtier', desc: 'Rival plays loosely, no bonus Aether.', aiMistake: 0.45, bonusEnergy: 0, lifeBonus: 0 },
  { id: 'duelist', name: 'Duelist', desc: 'A fair fight at court standard.', aiMistake: 0.2, bonusEnergy: 0, lifeBonus: 2 },
  { id: 'sovereign', name: 'Sovereign', desc: 'Ruthless AI, +1 Aether, +6 life.', aiMistake: 0.03, bonusEnergy: 1, lifeBonus: 6 },
];

// Four real game modes — each changes life, Aether, decks, relics or lane favours
// inside createMatch (match-engine.js), not just the label.
export const MODES = [
  { id: 'ladder', name: 'Court Ladder', icon: '🏛', desc: 'The classic duel: 30 life, 24-card decks, climb all 8 rivals.',
    playerLife: 30, foeLifeBonus: 0, startEnergyBonus: 0, handSize: 5, deckSize: 24, startRelics: 0, favourBonus: 1 },
  { id: 'blitz', name: 'Blitz Court', icon: '⚡', desc: 'Fast and lethal: 20 life, +1 Aether, 6-card hands, 18-card decks.',
    playerLife: 20, foeLifeBonus: -8, startEnergyBonus: 1, handSize: 6, deckSize: 18, startRelics: 0, favourBonus: 1 },
  { id: 'relic-draft', name: 'Relic Draft', icon: '🏺', desc: 'Both duelists begin with 2 of the 24 relics already raised.',
    playerLife: 30, foeLifeBonus: 0, startEnergyBonus: 0, handSize: 5, deckSize: 24, startRelics: 2, favourBonus: 1 },
  { id: 'sealstorm', name: 'Sealstorm', icon: '🌪', desc: 'The Seals rage: lane favours grant +2 power, 36 life, bigger decks.',
    playerLife: 36, foeLifeBonus: 6, startEnergyBonus: 0, handSize: 5, deckSize: 30, startRelics: 0, favourBonus: 2 },
];
export const SCALE_LINE = '96 CARDS · 8 RIVALS · 4 MODES · 24 RELICS';
