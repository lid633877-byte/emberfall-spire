# Emberfall Spire

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/lid633877-byte/emberfall-spire/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/lid633877-byte/emberfall-spire/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A deckbuilding tower climb. You are the Lantern Keeper, a fox with a burning
lantern, climbing a 12-floor spire to slay the Ember Warden. Every card belongs
to a suit — **Ember** burns, **Tide** blocks and draws, **Thorn** weakens and
stings — and playing one card of **each suit in a single turn** triggers
**TRINITY**: +1 energy and draw a card. Prism cards count as every suit.
Every 3rd card played in a turn also arms **CHAIN** — your next Attack
deals +50% damage, so cheap setup cards make the finisher hit harder.

- Full run loop: branching tower map (battles, elites, rest, shop, mysteries,
  treasure), draft 1 of 3 cards after every fight, upgrade or remove cards,
  collect 8 relics, face the boss on floor 12
- 35 original cards across 4 suits, 9 enemies with telegraphed intents
  (attack / multi-hit / block / buff / debuff / charge), elites and a boss
- Statuses: Burn, Weak, Vulnerable, Block, Thorns, Strength, plus 3 Powers
- Card codex (discover all 35), deck viewer, 3 difficulties, score, and a
  persistent profile (best score, wins, discoveries) in localStorage
- Juice: trauma screen shake, hit flashes, damage numbers, particles, flying
  cards, synthesized WebAudio SFX — all art drawn in code, fully offline

## Run it

Serve the `game/` folder with any static file server and open `index.html`,
or run the entry program, which copies the game and screenshots to the output
directory and writes the judge's dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: click cards or press `1`–`9`, `Enter` ends the turn, `D` deck,
`C` codex, `M` mute, `Esc` menu.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
