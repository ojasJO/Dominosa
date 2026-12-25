# Dominosa · The Hollow Crown

**[Play Dominosa on GitHub Pages](https://ojasjo.github.io/Dominosa/)**

Learn to spot dominoes in a mountain courtyard. Then put those skills to work in a duel, where the pair you leave behind can be just as important as the one you take.

[![The Oathkeeper lands a Flame arc on the Hollow King at Cinder Keep. The shared board shows both players’ claims and the health bars show the damage.](preview.jpg)](https://ojasjo.github.io/Dominosa/)

| Training · Board and domino rack | Armory · Knight colors and rewards |
| :---: | :---: |
| ![Autumn path with six of fifteen pairs found and 600 points earned](screenshots/training.jpg) | ![The Amethyst cloak equipped with Sunrise still locked](screenshots/armory.jpg) |

## Training

Start with six tiles and three dominoes. Tap two neighboring tiles or drag between them to claim a pair. Pairs run across or down. A 1–2 and a 2–1 count as the same domino. Cover the board using every pair exactly once.

The rack tracks your pairs. Select a domino to highlight possible locations, or tap a placed pair to lift it. Later trials ask you to place certain pairs first, such as doubles or pairs with odd sums.

Earn 100 points per pair. Finish without hints for a 250-point bonus, or 500 if you never took a pair back. Each hint costs 75 points.

## Duel

Take turns with a computer rival. Each move is permanent and deals one damage. Doubles add one, and matching a number from the last move adds one more. If your rival takes 1–2, answering with 2–2 deals three damage before upgrades.

![The knight uses Smite in Stormwood, then the Briar Stag counters](screenshots/duel.gif)

Win by dropping your rival to zero HP. If the board locks first, whoever has more health wins. The last strike breaks a tie.

| Arena | Rival | Starting HP each |
| --- | --- | ---: |
| Moonlit Bridge | Bone Warden · Easy | 8 |
| Stormwood | Briar Stag · Normal | 11 |
| Cinder Keep | Hollow King · Hard | 13 |

## Trial rewards

Open the **Armory** with the sword button to change colors or see your next reward. Guard and Smite each work once per duel. Tap to arm or cancel them before placing a domino.

| Trial | Reward | Effect |
| --- | --- | --- |
| 1 | Sapphire | Blue cloak |
| 2 | Guard | Block up to two damage on the next enemy hit |
| 3 | Jade | Green cloak |
| 4 | Amethyst | Violet cloak |
| 5 | Flame arc | Doubles deal one extra damage |
| 6 | Smite | Leap into a strike for two extra damage |
| 7 | Sunrise | Golden cloak |
| 8 | Crosscut | Counters deal one extra damage |
| 9 | Crown of dawn | Golden aura |

Both modes save in your browser. Use **Menu** to switch modes or replay a trial. Use the arrow keys to move between tiles, Enter to select, and Escape to clear a selection or skip a cutscene. In training, Z undoes a move and H gives a hint. Sound is opt-in.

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

The [generator](docs/puzzle.mjs) checks each board for a unique solution using exact cover. The [campaign](docs/campaign.mjs) groups dominoes by placement priority, so each trial can change the order of play while preserving that solution.

## Original desktop project

The Python and PyQt6 game, including the strategy comparisons and computer duels, remains in the repository root. See the [original prototype notes](PROTOTYPE.md) for its history.

```sh
python -m pip install PyQt6
python main.py
```

## Credits

Dominosa is a traditional domino logic puzzle. The browser edition uses original AI-generated pixel art and an instrumental score. [Lora](docs/assets/lora-LICENSE.txt), [Pirata One](docs/assets/pirataone-LICENSE.txt), and [Cinzel](docs/assets/cinzel-LICENSE.txt) are bundled under the SIL Open Font License.
