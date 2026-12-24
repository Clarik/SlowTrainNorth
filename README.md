# Slow Train North

A solo card game about planning one week by rail across Japan, from the tip of Kyushu to the cape of Hokkaido.

## Play

Open `index.html` in a browser. There is nothing to install and it works offline. A trip is 21 turns, and it is saved in the browser after every move.

## How it goes

1. Pick a season and choose 2 postcards to send.
2. Take stops from the departure board and place them in the mornings, afternoons and evenings of 7 days. The first stop is free. For the others, leave 1 coin on each stop you skip.
3. Watch your energy, the weather and the train rides between regions. Select a stop to see how your score would change in each slot, and point at a slot to see why.
4. Be in the right region on the 3 festival evenings, marked with a lantern, for 6 points each.
5. When all 21 slots are full, depart. The week plays back through the train window.
6. Go through the score one step at a time: 11 ways of scoring, each worked out in front of you. **Next** and **Previous** move between them, and you can select any station on the line to jump to it.

The full rules are under **How to play** in the game.

If you are stuck, you can take a break (3 per trip), pay 2 coins for a new board or to move a placed stop, or take back your last move for free.

**Today's trip** deals the same cards all day, so you can try to beat your own score. The **album** collects every stop you have visited on finished trips.

## Controls

| Key | What it does |
| --- | --- |
| Mouse or touch | Select a stop, then a slot. With a mouse you can also drag |
| `1` to `5` | Select a stop on the board |
| Arrow keys, `Enter` | Move over the slots, place the stop |
| `Z` | Take back the last move |
| `Esc` | Clear the selection |
| Left and right arrows | Previous and next step while the score is counted |

During the journey, select the window to move on, or use Fast or Skip. If your system asks for reduced motion, the game leaves out the movement.

## Files

| Path | What it holds |
| --- | --- |
| `js/data.js` | Regions, 84 stops, seasons, postcards |
| `js/engine.js` | The rules and scoring, with no drawing |
| `js/art.js` | Every picture, drawn in code |
| `js/scene.js` | The moving landscape of each region, the tunnels, and the weather and light over the pictures |
| `js/motion.js` | Springs, card flights, card tilt and the passing train that changes the screen |
| `js/fx.js` | Sparks, fireworks, confetti and floating numbers |
| `js/audio.js` | Sound effects and music, made with Web Audio |
| `js/ui.js`, `js/journey.js` | The title and planning table, and the finale |
| `js/tally.js` | The scoring steps and their calculations |
| `js/dialogs.js` | The album, today's trip, the rules page and saved records |
| `tests/index.html` | Rule checks: open it in a browser to run them |

## Credits

The game, its rules text, card text, pictures and music are original. It is not connected with any published board game.

- Fonts: Zen Kaku Gothic New, Zen Antique Soft and DotGothic16, under the SIL Open Font License (see `licences/`). Subsets are embedded in `css/fonts.css`.
- Map outline: Natural Earth, public domain.
