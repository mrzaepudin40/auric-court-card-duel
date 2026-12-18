// Procedural SVG card art: a rich little scene per card — sky, seal, silhouette, sparkle.
// Deterministic from the card id, so every render of a card looks identical.
import { SUITS } from './suits-and-keywords.js';

function hashOf(text) { let h = 2166136261; for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rngFrom(seed) { let s = seed || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const SKIES = {
  sun: ['#ffd76a', '#ff8a3d', '#b83a1e'], moon: ['#4b3f9e', '#241a5e', '#0d0a2e'],
  tide: ['#5fe8d8', '#1595a8', '#073a5e'], thorn: ['#b8f28a', '#4d9e4a', '#14401f'],
};

function sealMark(suit, cx, cy, r, color) {
  if (suit === 'sun') {
    let rays = '';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      rays += `<line x1="${cx + Math.cos(a) * r * 1.15}" y1="${cy + Math.sin(a) * r * 1.15}" x2="${cx + Math.cos(a) * r * 1.55}" y2="${cy + Math.sin(a) * r * 1.55}" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
    }
    return `${rays}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="#fff3c4"/>`;
  }
  if (suit === 'moon') return `<path d="M ${cx + r} ${cy - r} A ${r * 1.25} ${r * 1.25} 0 1 0 ${cx + r} ${cy + r} A ${r} ${r} 0 1 1 ${cx + r} ${cy - r} Z" fill="${color}"/>`;
  if (suit === 'tide') {
    let waves = '';
    for (let row = 0; row < 3; row++) {
      const y = cy - r * 0.7 + row * r * 0.7;
      waves += `<path d="M ${cx - r * 1.5} ${y} q ${r * 0.75} ${-r * 0.8} ${r * 1.5} 0 q ${r * 0.75} ${r * 0.8} ${r * 1.5} 0" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
    }
    return waves;
  }
  // thorn star
  let pts = '';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 ? r * 0.45 : r * 1.35;
    pts += `${cx + Math.cos(a) * rad},${cy + Math.sin(a) * rad} `;
  }
  return `<polygon points="${pts}" fill="${color}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.3}" fill="#eaffd9"/>`;
}

function silhouette(art, rng, dark) {
  // Varied foreground silhouettes keyed by the card's art word.
  const kind = hashOf(art) % 6;
  const base = 96;
  if (kind === 0) { // spires / towers
    let s = '';
    for (let i = 0; i < 4; i++) { const x = 8 + i * 34 + rng() * 8, h = 34 + rng() * 42; s += `<path d="M${x} ${base} L${x + 7} ${base - h} L${x + 14} ${base} Z" fill="${dark}"/>`; }
    return s;
  }
  if (kind === 1) { // hills + figure
    return `<path d="M0 ${base} Q 36 ${base - 34} 72 ${base - 12} T 144 ${base - 26} L144 ${base} Z" fill="${dark}"/>
      <circle cx="72" cy="52" r="7" fill="${dark}"/><path d="M64 ${base - 8} L72 58 L80 ${base - 8} Z" fill="${dark}"/>`;
  }
  if (kind === 2) { // beast profile
    return `<path d="M22 ${base - 6} Q30 ${base - 40} 62 ${base - 42} L96 ${base - 52} L118 ${base - 38} L104 ${base - 30} L108 ${base - 6} L94 ${base - 6} L88 ${base - 24} L48 ${base - 22} L40 ${base - 6} Z" fill="${dark}"/>
      <circle cx="104" cy="${base - 44}" r="3" fill="#fff"/>`;
  }
  if (kind === 3) { // wings / bird
    return `<path d="M72 78 Q34 40 8 44 Q40 66 44 84 Q58 62 72 70 Q86 62 100 84 Q104 66 136 44 Q110 40 72 78 Z" fill="${dark}"/>
      <circle cx="72" cy="72" r="6" fill="${dark}"/>`;
  }
  if (kind === 4) { // tree / thorns
    let s = `<path d="M68 ${base} Q70 66 62 48 M70 ${base} Q74 60 88 44 M69 ${base} L72 40" stroke="${dark}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < 7; i++) s += `<circle cx="${44 + rng() * 58}" cy="${26 + rng() * 30}" r="${7 + rng() * 8}" fill="${dark}" opacity="0.85"/>`;
    return s;
  }
  // crown / relic pedestal
  return `<path d="M40 ${base - 18} L48 ${base - 52} L64 ${base - 30} L72 ${base - 60} L80 ${base - 30} L96 ${base - 52} L104 ${base - 18} Z" fill="${dark}"/>
    <rect x="34" y="${base - 14}" width="76" height="10" rx="3" fill="${dark}"/>`;
}

export function cardArtSvg(card, w = 144, h = 96) {
  const rng = rngFrom(hashOf(card.id + card.art));
  const sky = SKIES[card.suit];
  const suit = SUITS[card.suit];
  let sparkles = '';
  for (let i = 0; i < 14; i++) {
    sparkles += `<circle cx="${(rng() * w).toFixed(1)}" cy="${(rng() * h * 0.75).toFixed(1)}" r="${(0.8 + rng() * 1.8).toFixed(1)}" fill="#ffffff" opacity="${(0.35 + rng() * 0.6).toFixed(2)}"/>`;
  }
  const gid = `g${hashOf(card.id).toString(36)}`;
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${sky[0]}"/><stop offset="0.55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/>
    </linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#${gid})"/>
    ${sparkles}
    ${sealMark(card.suit, w / 2, h * 0.4, 17, suit.glow)}
    ${silhouette(card.art, rng, 'rgba(12,8,28,0.82)')}
    <rect y="${h - 8}" width="${w}" height="8" fill="rgba(0,0,0,0.35)"/>
  </svg>`;
}

export function portraitSvg(rival, size = 64) {
  const suit = SUITS[rival.suit];
  const rng = rngFrom(hashOf(rival.id));
  let sparkles = '';
  for (let i = 0; i < 10; i++) sparkles += `<circle cx="${rng() * 100}" cy="${rng() * 70}" r="1.6" fill="#fff" opacity="0.7"/>`;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <defs><radialGradient id="p${rival.id}" cx="0.5" cy="0.35" r="0.9">
      <stop offset="0" stop-color="${suit.color}"/><stop offset="1" stop-color="${suit.deep}"/>
    </radialGradient></defs>
    <rect width="100" height="100" fill="url(#p${rival.id})"/>${sparkles}
    ${sealMark(rival.suit, 50, 30, 13, suit.glow)}
    <circle cx="50" cy="58" r="15" fill="rgba(10,6,24,0.9)"/>
    <path d="M22 100 Q50 68 78 100 Z" fill="rgba(10,6,24,0.9)"/>
    <circle cx="44" cy="56" r="2.4" fill="${suit.glow}"/><circle cx="56" cy="56" r="2.4" fill="${suit.glow}"/>
  </svg>`;
}

export function sealIconSvg(suitId, size = 18) {
  const suit = SUITS[suitId];
  return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${sealMark(suitId, 20, 20, 9, suit.color)}</svg>`;
}
