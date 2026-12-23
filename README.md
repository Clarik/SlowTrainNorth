# Slow Train North

A solo card game about planning one week by rail across Japan, from the tip of Kyushu to the cape of Hokkaido.

## Play

Open `index.html` in a browser. There is nothing to install and it works offline. A trip is 21 turns, and it is saved in the browser after every move.

## How it goes

1. Pick a season and choose 2 postcards to send.
2. Take stops from the departure board and place them in the mornings, afternoons and evenings of 7 days. The first stop is free. For the others, leave 1 coin on each stop you skip.
3. Watch your energy, the weather and the train rides between regions. Select a stop to see what it is worth in each slot.
4. When all 21 slots are full, depart. The week plays back and is scored.

The full rules are under **How to play** in the game. You can click or drag stops. Keys `1` to `5` select a stop on the board and `Esc` clears the selection.

## Files

| Path | What it holds |
| --- | --- |
| `js/data.js` | Regions, 84 stops, seasons, postcards |
| `js/engine.js` | The rules and scoring, with no drawing |
| `js/art.js` | Every picture, drawn in code |
| `js/scene.js` | The moving landscape and train |
| `js/audio.js` | Sound effects and music, made with Web Audio |
| `js/ui.js`, `js/journey.js` | The planning table and the finale |
| `tests/index.html` | Rule checks: open it in a browser to run them |

## Credits

The game, its rules text, card text, pictures and music are original. It is not connected with any published board game.

- Fonts: Zen Kaku Gothic New, Zen Antique Soft and DotGothic16, under the SIL Open Font License (see `licences/`). Subsets are embedded in `css/fonts.css`.
- Map outline: Natural Earth, public domain.
