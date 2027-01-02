# Ball Collector

A first-person 3D game about running a golf driving range beside a mountain lake. Walk or run the grass, pick up balls, fill the dispenser, get paid by the golfers, and buy better gear.

**Play:** https://kevitreal.github.io/Range-game/

On an iPhone, open the link in Safari, tap Share, then **Add to Home Screen**. Opened from there, the game fills the whole screen and also works with no signal.

## Controls

| | Phone | Keyboard |
| --- | --- | --- |
| Walk | Left thumb, push sideways to turn | W A S D |
| Look | Right thumb | Drag the mouse |
| Run (uses stamina) | Run button | Hold Shift |
| Shop | Shop button | B |
| Get in or out of the cart | Button on screen | E |

## Progress

The game saves by itself in the browser. To move a save to another phone or browser, open **Settings**, tap **Copy code**, and paste the code on the other one.

## What is in here

Plain web files with no build step: open `index.html` through any web server.

- `js/`: the game. `world.js` is the place, `people.js` the golfers, `props.js` the models, `extras.js` the cart, drop-offs, crew, events and weather, `biz.js` the books, marketing, members and the manager, `data.js` every price and upgrade.
- `js/three.js`: the [three.js](https://threejs.org) 3D library (MIT license).
- `assets/`: models and textures made in Blender. Body shapes come from [MakeHuman](https://static.makehumancommunity.org) (CC0). The typefaces are [Geist](https://github.com/vercel/geist-font) and [Playball](https://github.com/googlefonts/play-ball) (both SIL Open Font License).
- `art/`: the scripts that make everything in `assets/`.
- `sw.js`: keeps a copy on the phone for offline play. The version number inside must change with every release.
