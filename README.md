# 👑 AURIC COURT — Duel of the Four Seals

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![live rank](https://make.fun/badge/best-card-game-20261218-0000/mrzaepudin40/auric-court-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/mrzaepudin40/auric-court-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

**A lane-duel card game of Sun ☀, Moon ☾, Tide ≋ and Thorn ✦.** Read the rival's telegraphed
**Intent**, chain **Suit Harmony** combos, bend the rotating lane favours — and take the Auric Crown.

![Auric Court — round 6 against Vesper Quill, Intent telegraphed](screenshots/01-cover.jpg)

## 🃏 The duel

- **48 unique cards** — 12 per Seal, told apart by colour *and* shape: creatures, spells and relics
  with ten keywords (Guard, Swift, Drain, Pierce, Shield, Draw, Burn, Mend, Rally, Hex).
  Every card's art is a procedural SVG scene drawn in code; no image files, no network requests.
- **Three lanes** — Dawn, Noon and Dusk (3 creatures each). Lane favours rotate every round:
  the favoured Seal fights at +1 ⚔ there, so *where* you play matters as much as *what*.
- **Suit Harmony combos** — the 2nd card of a Seal in one turn refunds 1◆ Aether, the 3rd draws,
  the 4th grows your whole court +1/+1. Play costs ascending (2→3→4) for a **Sequence** bonus.
- **Telegraphed Intent** — the rival's next big play is shown in the red chip before it lands.
  Hold removal, raise a Guard in the threatened lane, or race them down first.
- **A five-rival court ladder** — from Pippa the Page to the Hollow Regent (♥36), each with their
  own deck, portrait, taunts and AI skill, across three difficulties (Courtier / Duelist / Sovereign).
- **Full Codex** of all 48 cards filterable by Seal, a how-to-play panel, match log, damage
  floaters, particle bursts, screen shake, card deal/snap animations and synthesised WebAudio
  sounds (snap, clash, harmony chimes, victory fanfare) — mute with **M**.
- **Fatigue** ends stalls: an empty deck wounds you harder with every draw.

## ⌨️ Controls (keyboard + mouse)

| Input | Action |
|---|---|
| Click card → click lane | Play a creature, spell or relic |
| Click glowing creature → click enemy / rival ♥ | Attack (Guard must be attacked first) |
| `1`–`8` | Select a hand card |
| `←` `→` | Choose lane |
| `Enter` | Play selected card / attack |
| `E` | End turn |
| `H` / `M` / `Esc` | Help / mute / cancel |

## ▶️ Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8080   # then open http://localhost:8080
```

Screenshot scenes (real frozen game states): `?shot=cover`, `?shot=title`, `?shot=win`, `?shot=loss`.

## 🧪 Tests & hand-in

```sh
node tests/engine.test.mjs        # 13 engine tests: harmony, guard, pierce, fatigue, full AI duel
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes game/, screenshots/, dossier.json
```

## 🗂️ Structure

| File | Job |
|---|---|
| `game/src/cards-catalog.js` | The 48-card catalogue |
| `game/src/suits-and-keywords.js` | Four Seals, keywords, rotating lane favours |
| `game/src/match-engine.js` | Pure duel rules: decks, Aether, combat, combos, fatigue |
| `game/src/rival-ai.js` | Telegraphed intent, value plays, lethal checks |
| `game/src/campaign-rivals.js` | Five rivals + three difficulties |
| `game/src/table-render.js` | Title, codex, duel table, victory/defeat screens |
| `game/src/card-art.js` | Procedural SVG card art and rival portraits |
| `game/src/animations-and-particles.js` | Floaters, bursts, shake, confetti |
| `game/src/sound-synth.js` | Synthesised WebAudio sounds |
| `game/src/keyboard-and-mouse.js` | Full keyboard play + click delegation |
| `game/src/shot-scenes.js` | Deterministic screenshot states |
| `main.ts` | Hand-in program (Node 22, standard library only) |

MIT licensed. An original game: its own idea, art, sounds and names.
