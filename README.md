# Dominosa · The Hollow Crown

**[Play Dominosa on GitHub Pages](https://ojasjo.github.io/Dominosa/)**

Learn the puzzle in **Training**, then face a rival in **Duel**. Both modes start with the same move. Tap two neighboring tiles or drag between them to claim a domino. A 1–2 and a 2–1 count as the same pair.

[![Choose Training or Duel on the moonlit bridge](preview.jpg)](https://ojasjo.github.io/Dominosa/)

## Training

Cover the board using every pair exactly once. Pairs run across or down. Tap a domino to take it back, or select a pair in the tracker to highlight possible locations.

Start on a 4×3 board with two dominoes already in place. After two lessons, each of the seven guardians sets a new rule for the order of play. Earn 100 points for each new pair. A finish without hints earns 250 extra points, or 500 if you never took a pair back. Each hint costs 75 points.

| Clear | Reward | Effect |
| --- | --- | --- |
| Trial 1 | Reveal | Place one correct pair or lift a mistake for free on each board. |
| Trial 2 | Guard | Block up to two damage once per duel. |
| Trial 4 | Second sight | Get two uses of Reveal per board. |
| Trial 6 | Smite | Add two damage to one strike per duel. |
| Trial 9 | Crown of dawn | Give the Oathkeeper a golden aura. |

## Duel

Take turns with a computer opponent. Claimed dominoes stay on the board. Each move deals one damage, doubles add one, and matching either number from the last move adds one more. If your opponent takes 1–2, answering with 2–2 deals three damage.

When neither side can play, the higher damage total wins. The last strike breaks a tie. Choose the Bone Warden for a first match, the Briar Stag for an opponent that hunts bonuses, or the Hollow King for one that plans ahead.

Both modes save in this browser. Use **Menu** to switch modes or replay a trial on a fresh board.

Use the arrow keys to move between tiles, Enter to select, Z to undo, H for a hint, and Escape to clear a selection or skip a cutscene. Sound is opt-in.

## Run locally

The browser game is plain HTML, CSS, and JavaScript. From the project root, run

```sh
python -m http.server 8000 --directory docs
```

Open [localhost:8000](http://localhost:8000). GitHub Pages serves the same files from `main` under `/docs`.

Run the puzzle tests with Node.js 20 or later.

```sh
node --test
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
