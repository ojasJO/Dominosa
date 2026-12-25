# Dominosa · The Hollow Crown

**[Play Dominosa on GitHub Pages](https://ojasjo.github.io/Dominosa/)**

Seven guardians stand between you and the Hollow Crown. Break their wards by finding every domino hidden in a grid of numbers. Each guardian changes the order in which you can play.

[![The Oathkeeper faces the Bone Warden on a moonlit bridge](preview.jpg)](https://ojasjo.github.io/Dominosa/)

## How to play

1. Tap two neighboring tiles or drag from one to the other. Pairs run horizontally or vertically.
2. Use each domino exactly once. A 1–2 is the same as a 2–1. Tap a placed domino to pick it up.
3. Select a pair in the tracker to see possible locations. Dimmed pairs unlock as you satisfy the guardian’s rule.
4. Cover the board to strike the finishing blow. Earn a star by winning without hints.

Your progress stays in this browser. Revisit a defeated guardian through **Levels** for a fresh puzzle.

Use the arrow keys to move between tiles, Enter to select, Z to undo, H for a hint, and Escape to clear a selection or skip a cutscene. Sound is opt-in.

## Run locally

The browser game is plain HTML, CSS, and JavaScript. From the project root, run

```sh
python -m http.server 8000 --directory docs
```

Open [localhost:8000](http://localhost:8000). GitHub Pages serves the same files from `main` under `/docs`.

Run the puzzle tests with Node.js 20 or later.

```sh
node --test tests/puzzles.test.mjs
```

The [generator](docs/puzzle.mjs) checks each board for a unique solution using exact cover. The [campaign](docs/campaign.mjs) groups dominoes by placement priority, so the guardians change the deductions you make first while preserving that solution.

## Original desktop project

The Python and PyQt6 game, including the strategy comparisons and computer duels, remains in the repository root. See the [original prototype notes](PROTOTYPE.md) for its history.

```sh
python -m pip install PyQt6
python main.py
```

## Credits

Dominosa is a traditional domino logic puzzle. The browser edition uses original AI-generated pixel art and an instrumental score. [Pirata One](docs/assets/pirataone-LICENSE.txt) and [Cinzel](docs/assets/cinzel-LICENSE.txt) are bundled under the SIL Open Font License.
