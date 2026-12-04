# wordforge

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/waloaq/wordforge/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/waloaq/wordforge/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Wordforge — fuse two word-cards into the compound word the clue describes. A small,
complete browser word game, built for make.fun's "Build a Word Game People Want to Play"
bounty.

The twist: every round gives you a clue and six word-cards, and the answer is never spelled
out — you have to *forge* it. Pick two cards and fuse them: SUN + FLOWER becomes SUNFLOWER,
TREE + HOUSE becomes TREEHOUSE. Each hand holds exactly one answer among the decoys, so
every fuse is a small deduction: which two parts fit the clue, and fit each other? A wrong
fuse costs one of three hearts; a hint reveals one true part for 25 points. Five rounds, a
45-second clock per round, 100 points per forged word plus a time bonus. The word list holds
76 compound words, each with its own clue, all written for this game.

Rules and controls are shown in the game itself: the title screen explains the forge in
three lines with a worked example, and the play screen always shows the clue, the round,
the score, the hearts and the clock.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, keyboard and mouse.

You can also open `game/index.html` through any static file server. `?seed=N` fixes the
word order; `?shot=start|play|end&seed=1` stages a screenshot scene instead of the game.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
