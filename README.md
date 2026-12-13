# The Regulars

A browser-playable prototype of **The Regulars**, a Hong Kong action-cinema game in the spirit of *The Specialists*. Everyone on Gai Fong Street has somewhere to be. Three of the regulars are hitmen waiting for you. Past the street, Yaki's crew runs a warehouse compound. Sneak through the godowns, lift the stair key from the breakroom and take Yaki down on the roof.

![Title screen](docs/screenshots/title.jpg)

## Play

Live game: https://alfred909.github.io/the-regulars/

The published game files are in `docs/`. Serve that folder through a local web server for local play; opening the HTML directly from disk can block model loading. Internet access is required for the external libraries and fonts.

Needs a keyboard and mouse. Click in the street to lock the mouse.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look and aim |
| Left click | Shoot or punch |
| Right mouse | Aim / zoom (scopes zoom further) |
| Shift | Run |
| Z | Sneak: quiet, low, harder to spot |
| Space | Jump |
| C or middle click | Dive in any direction |
| Q | Bullet time |
| 1–5 or mouse wheel | Switch weapon |
| R | Reload |
| G | Drop weapon (lighter, more stunts) |
| M | Mute |
| Esc | Pause |
| F2 | Build mode: walk the level and move things around |
| F3 | Map editor: top, front and side views |

## The street

Regulars live their lives: noodles at the stall, a browse at the pawn shop, home before ten. Hitmen hide among them. A glint from a hitman's glasses gives him away when he's watching your back. Shoot a regular and the street turns on you.

![Gai Fong Street](docs/screenshots/street.jpg)

## The compound

Two godowns full of racks and pallets, alleys covered from the roof, and the main Yee Kee godown at the back. Ma, Wa and Big Ma walk their beats. A **?** fills as they notice you. When it turns to **!**, they come for you. Sneak (Z), keep to cover, and punch an unaware guard from behind for a silent takedown.

![Godown 1](docs/screenshots/godown1.jpg)

The stair key is in the breakroom at the back of the main godown. The roof stairs are at the east end, behind a locked red door.

![The breakroom](docs/screenshots/breakroom.jpg)
![The roof stairs](docs/screenshots/stairs.jpg)

## The roof

Yaki watches the yard from the roof with a sniper rifle. A red laser shows where he's lining up a shot. Shoot at him from the ground and he ducks back from the edge, so you'll have to go up there.

![The roof](docs/screenshots/roof.jpg)
![Yaki and his rifle](docs/screenshots/yaki.jpg)

Yaki drops his rifle when he goes down. Hold right mouse to scope in. There's also a scope to find for your pistol or SMG.

![Scoped in](docs/screenshots/scope.jpg)

## Build your own levels

The level editors are part of the game, so anything you build is walkable and playable straight away. Your work saves in your browser as you go.

**Build mode (F2, or Build mode on the title screen).** Fly around the real level with the real characters standing in place. Point at anything and click to pick it up, click again to put it down. Tab opens the list of things you can place (people, keys and locked doors, weapons, signs, shopfronts, street props, buildings, the three godowns) and a level check that says what won't appear and why. Enter plays the level; F2 brings you back.

| Key | Build mode |
| --- | --- |
| Click | Pick up / put down |
| W A S D, Space, C, Shift | Fly, up, down, fast |
| , . | Turn |
| PgUp PgDn (or R F) | Raise / lower |
| [ ] | Change the look (shop, sign, colour) |
| - = (Shift: height) | Resize |
| Ctrl D / Del | Copy / remove |
| T | Edit a guard's patrol route |
| Ctrl Z / Ctrl Y | Undo / redo |
| Ctrl S | Save |
| Enter | Play the level |

**Map editor (F3).** Hammer-style views: 3D, top, front and side, or one big top view (V). Drag to move, drag the white squares to resize (Shift for fine steps), box-select and Ctrl C / Ctrl V to copy whole blocks, and add new ground to make the level bigger: the playable area, skyline and minimap grow to fit.

**How things connect.** Ma, Wa and Big Ma only appear if Yaki is in the level. Yaki needs sniper perches at his height. The Chef needs a kitchen (the noodle stall or a kitchen spot) within 10 m. Regulars and Mr. Nestor need places to go and a door home. There must be more regulars than hitmen. A key opens every locked door with the same key name.

## Update the existing GitHub website

Your permanent local folder is C:\Users\keith\OneDrive\Documents\ChatGPT\The_Regulars. It is connected to https://github.com/Alfred909/the-regulars.git.

1. Open GitHub Desktop and select this repository. Use Repository → Show in Explorer to confirm the folder.
2. Fetch origin, then Pull origin if offered, before editing.
3. Edit `docs/index.html` for the game; put model changes in `docs/models/`. Save your files. Only the `docs` folder is published: a file in the top folder (such as a stray `index.html`) never reaches the website.
4. Review Changes, enter a summary, and Commit to main.
5. Push origin. GitHub Pages automatically publishes main /docs.
6. Check the repository Actions tab for a successful deployment, then refresh the live game.

Do not create a new repository or another main folder. The existing nested `main/` folder is an accidental separate repository, is ignored here, and is not used for this game.

## What's in here

- `docs/index.html`: the whole game, build mode and map editor included (Three.js, loaded from a CDN)
- `docs/models/`: the rigged, animated characters (Guard, Glasses, Mr. Nestor, Chef, Ma, Big Ma, Wa, Yaki), stored as glTF JSON
- `docs/screenshots/`: images for this page and for the projects website

Characters were modelled in Tripo3D, then rigged and animated for the browser.
