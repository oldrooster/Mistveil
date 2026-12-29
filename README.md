# Mistveil

*A Realm Lost to Mist and Myth.* A third-person sword-and-sorcery RPG that runs in the browser on PC, iPad and iPhone.

You wash ashore at Briarport, where nobody ever washes ashore. Beneath the chapel, a bell is ringing.

## Play

It is a static site with no build step. Serve the folder with any web server:

    python3 -m http.server 8000

Then open http://localhost:8000. On GitHub, set **Settings → Pages → Source** to **GitHub Actions**; every push then deploys.

Needs WebGL 2 (iOS/iPadOS 16.4 or later).

## Controls

| | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Move / look | WASD / mouse | Sticks | Left thumb / right thumb |
| Attack | Click (hold for heavy) | RB (RT heavy) | ⚔ (hold for heavy) |
| Block / parry | Right mouse | LT | 🛡 |
| Dodge | Tap Shift or C | B | ⟲ |
| Sprint | Hold Shift | L3 | Push the stick right out |
| Jump / lock on | Space / Q | A / R3 | ⤒ / ◎ |
| Interact | E | X | Tap the prompt |
| Spells / flask / oil | 1–4 / R / F | LB and D-pad / Y | Tap the slots |
| Character, map, journal, magic | Tab, M, J, K | D-pad, View, Menu | Top-right buttons |

Progress saves in the browser. Graphics (Low, Medium, High), difficulty, sound and sensitivity are in Settings.

## Layout

- `js/`: the game, as plain ES modules. `main.js` is the entry point
- `lib/three.min.js`: three.js r188 (MIT)
- `assets/`: textures, portraits, paintings, music and narration made with the Gemini API; `data/island.bin` is the baked island
- `tools/bake.py`: rebuilds the island (heights, roads, rivers, biomes) traced from the map
