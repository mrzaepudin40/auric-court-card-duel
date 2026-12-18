// The Four Seals: every suit is told apart by colour AND shape, never by text alone.
export const SUITS = {
  sun:   { id: 'sun',   name: 'Sun',   glyph: '☀', shape: 'sun-disc',   color: '#ffb52e', deep: '#8a4b00', glow: '#ffe9a8', motto: 'Burn bright, strike first' },
  moon:  { id: 'moon',  name: 'Moon',  glyph: '☾', shape: 'moon-crescent', color: '#9d8cff', deep: '#352a7a', glow: '#d9d2ff', motto: 'Know what the dark hides' },
  tide:  { id: 'tide',  name: 'Tide',  glyph: '≋', shape: 'tide-wave',  color: '#2fd4c4', deep: '#065a63', glow: '#b8fff4', motto: 'Yield, then take everything' },
  thorn: { id: 'thorn', name: 'Thorn', glyph: '✦', shape: 'thorn-star', color: '#7ee06a', deep: '#1e5c22', glow: '#dcffc9', motto: 'Grow where you are cut' },
};
export const SUIT_IDS = Object.keys(SUITS);

export const KEYWORDS = {
  Guard:  'Enemies in this lane must attack Guard first.',
  Swift:  'Can attack the turn it is played.',
  Drain:  'Damage it deals also heals your life.',
  Pierce: 'Excess damage spills through to the rival life.',
  Shield: 'Ignores the first damage it would take.',
  Draw:   'Draw a card when played.',
  Burn:   'Deals damage the moment it lands.',
  Mend:   'Restores life when played.',
  Rally:  'Your other creatures in the lane grow +1/+1.',
  Hex:    'Weakens an enemy creature by −2 power.',
  Venom:  'Its blows deal +2 damage to creatures.',
  Ward:   'Immune to Hex and Freeze.',
  Surge:  'Gain 1 Aether when played.',
  Thorns: 'Attackers take 1 damage back.',
};
export const KEYWORD_COUNT = Object.keys(KEYWORDS).length;

export const LANES = [
  { id: 'dawn', name: 'DAWN LANE', icon: '🌅' },
  { id: 'noon', name: 'NOON LANE', icon: '☀' },
  { id: 'dusk', name: 'DUSK LANE', icon: '🌆' },
];
export const LANE_IDS = LANES.map((l) => l.id);

// Lane favours rotate each round: the favoured suit fights at +1 power there.
const ROTATION = [
  { dawn: 'sun',   noon: 'tide',  dusk: 'moon'  },
  { dawn: 'thorn', noon: 'sun',   dusk: 'tide'  },
  { dawn: 'moon',  noon: 'thorn', dusk: 'sun'   },
  { dawn: 'tide',  noon: 'moon',  dusk: 'thorn' },
];
export function laneFavours(round) {
  return ROTATION[(Math.max(1, round) - 1) % ROTATION.length];
}
export function suitGlyph(suitId) { return SUITS[suitId].glyph; }
