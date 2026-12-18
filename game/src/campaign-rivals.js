// The five rivals of the Auric Court ladder, weakest to the Hollow Regent.
export const RIVALS = [
  { id: 'pip', name: 'Pippa the Page', title: 'Keeper of the Dawn Door', suit: 'sun', life: 24, skill: 0.35,
    taunt: 'I polished every seal myself. Mostly.', portrait: 'page', reward: 'Bronze Seal' },
  { id: 'marl', name: 'Marlow Venn', title: 'Harbourmaster of Second Chances', suit: 'tide', life: 27, skill: 0.5,
    taunt: 'The tide returns everything. Even you.', portrait: 'harbour', reward: 'Tide Seal' },
  { id: 'briar', name: 'Mother Briar', title: 'Voice of the Wild Court', suit: 'thorn', life: 30, skill: 0.65,
    taunt: 'Cut me down, child. I keep the roots.', portrait: 'briar', reward: 'Thorn Seal' },
  { id: 'vesper', name: 'Vesper Quill', title: 'Hexweaver of the Ninth Bell', suit: 'moon', life: 32, skill: 0.8,
    taunt: 'I have read your hand. It ends badly.', portrait: 'vesper', reward: 'Moon Seal' },
  { id: 'regent', name: 'The Hollow Regent', title: 'Sovereign of the Four Seals', suit: 'moon', life: 36, skill: 0.95,
    taunt: 'Four seals. One throne. Kneel.', portrait: 'regent', reward: 'The Auric Crown' },
];

export const DIFFICULTIES = [
  { id: 'courtier', name: 'Courtier', desc: 'Rival plays loosely, no bonus Aether.', aiMistake: 0.45, bonusEnergy: 0, lifeBonus: 0 },
  { id: 'duelist', name: 'Duelist', desc: 'A fair fight at court standard.', aiMistake: 0.2, bonusEnergy: 0, lifeBonus: 2 },
  { id: 'sovereign', name: 'Sovereign', desc: 'Ruthless AI, +1 Aether, +6 life.', aiMistake: 0.03, bonusEnergy: 1, lifeBonus: 6 },
];
