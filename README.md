# Ashen Reach

A self-contained, pixel-art dark fantasy action adventure. Explore the Whispering Fen, search the Sunken Chapel, descend into the Drowned Crypt, delve into the Ancient Archives, and defeat the Hollow King.

## Play

Open `index.html` in a modern browser, or serve this directory with any static web server. No build step or dependencies are required.

## Deploy to GitHub Pages

The site is deployed automatically from the `main` branch by the workflow in `.github/workflows/pages.yml`. In the repository's **Settings → Pages**, set the build and deployment source to **GitHub Actions**. The first successful workflow run publishes the site; later pushes to `main` deploy automatically. You can also start a deployment from the **Actions** tab.

## Controls

- **WASD / arrow keys:** Move
- **Left click / J:** Attack
- **Right click / F:** Raise the Ironbark Shield
- **Space / Shift:** Dodge roll (costs stamina)
- **1 / 2 / 3 / 4 / 5 / 6:** Equip Rustfang, Grave Cleaver, Thorn Spear, Shadow Dagger, Mournful Hammer, Ashen Longbow
- **E:** Interact with the crypt gate, archives, or chapel altar
- **Double-tap move:** Dash (requires Ashen Walk mastery)

Touch controls are available on small screens. The sound toggle enables generated combat effects.

## Features

- **6 unique weapons** with distinct playstyles: sword, heavy, spear, dagger, hammer, bow
- **6 enemy types** with unique behaviors: wolf, hollow, wraith, berserker, shade, sentinel
- **3 areas** to explore: Whispering Fen (overworld), Drowned Crypt (dungeon), Ancient Archives (secret area, unlocks at level 5)
- **Multi-phase boss fight** against the Hollow King with escalating mechanics
- **Skill/Mastery system**: Spend soul shards and skill points (gained on level up) to unlock 8 passive abilities
- **Save/Load**: Progress persists in localStorage
- **Progression**: Level up, gain stats, find secrets and lore entries
- **Visual polish**: Hit pause, screen shake, weapon trails, crit flashes, particle effects