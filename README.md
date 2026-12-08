# SM64 (PC Port) Web

    Enjoy this super cool port I guess

<img src="images/SuperMario64.png" alt="Super Mario 64 logo" width="250" height="100">

PC Port in the Web, this took a while to get, 
Nintendo please don't sue me😬

Enjoy it while you can, probably lmao so idk

This one has more features than the dodo websites you see from other people, it also has mobile support with touch controls and customization for it too, I did have to use ai to change the website and to make the plus version and fixed a few issues that were there along the way so have 

<img src="images/SM64Plus.png" alt="Super Mario 64 Plus logo" width="250" height="150">

<img src="images/rom-screen/plus1.jpg" alt="Outside the castle with the touch controls">
<img src="images/rom-screen/plus2.jpg" alt="The title screen">
<img src="images/rom-screen/plus3.jpg" alt="Changing the touch layout">
<img src="images/rom-screen/plus4.jpg" alt="Inside the castle with the top bar open">
<img src="images/rom-screen/plus5.jpg" alt="Starting Bob-omb Battlefield">

## Now running Super Mario 64 Plus

[Super Mario 64 Plus](https://github.com/MorsGames/sm64plus) by MorsGames, built for the web browser and unlocked by the player's own Super Mario 64 (USA) ROM.

The main port doesn't store a playable copy of the game. Its game file and its textures are stored **locked**: compressed, then mixed (XOR) with the bytes of the ROM, so they're useless without it. When a player inserts their ROM, the page checks it's the original US ROM, unlocks the files in the browser and starts the game. The ROM never leaves the player's device; it's kept in that browser so reloads go straight to the game.

### Features

**Playing**
- Runs in the browser on phones, tablets, computers, Chromebooks, Xbox and TVs. Phones and tablets get the touch layout; computers and Chromebooks get a cleaner layout without the mobile-only parts.
- Touch controls you can move and resize one by one or all together, an optional camera stick, a floating joystick, an L button, vibration on Android, and ready-made layouts (Standard, Left-handed, Compact, Big buttons, See-through).
- Game Settings window with everything the SM64 Plus launcher offers, keyboard and controller button mapping, dead zones, and custom texture packs (with warnings for phones and Chromebooks).
- Automatic performance help: if the game stays slow, it offers 30 FPS or lighter graphics.
- Menus work with a controller (View, D-pad, A, B, LB/RB).
- Accessibility tab in Settings: bigger text (on by itself on Xbox and TV browsers), plain font instead of the Mario 64 lettering, reduce motion (follows the device setting), auto-pause, brightness, contrast and color filters for colorblind players, tap-to-hold Z/B/A, easier-to-press and high-contrast touch buttons, and the game's easier-play options (Casual Mode, Infinite Lives, no fall damage, skip cutscenes) in one place.
- Keyboard shortcuts on computers: F1 info, F2 settings, F3 save file, F4 full screen, F8 mute, Esc closes a window. A shortcut steps aside if that key is mapped to a game button.

**Saves and settings**
- "save file" window: stars per file, a star checklist per course, backup and load, automatic save history, and moving a save to another device with a QR code.
- Settings, button mapping and touch layout can be backed up as a file or moved with a QR code.
- Save protection: the site asks the browser not to clear its data when space runs low (the browser decides; home screen apps usually get it).

**The site**
- Offline play and Add to Home Screen.
- A message when a new version of the site is live, with a one-tap reload, and a "What's new" list after updates.
- First-time tips, a quick menu (volume, 30/60 FPS, touch controls), and a report button that can attach technical details to a GitHub issue.

PC Port Web and Classic have the touch layout tools, controller menus, bigger text, save history, the save QR code and the "new version" message. The star checklist, Game Settings, performance help and auto-pause are main port only, since they depend on the SM64 Plus build.

### What's in here

| Path | What it is |
| --- | --- |
| `index.html`, `style.css`, `images/`, `fonts/` | The main site: insert-ROM screen, toolbar, touch controls, saves, Other Ports, and a Game Settings window that does what the SM64 Plus launcher does (options and descriptions from the [SM64 Plus launcher](https://github.com/MorsGames/sm64plus-launcher)) |
| `sw.js`, `manifest.webmanifest` | Offline play and Add to Home Screen |
| `libs/` | Shared page code: `save-tools.js` (save window for PC Port Web and Classic), `star-checklist.js`, `layout-backup.js`, `gamepad-menu.js` (controller menus and bigger text), `update-check.js` (new version message), `qrcode.js` |
| `screenshots/` | Full-size screenshots (the insert screen uses smaller copies in `images/rom-screen/`) |
| `.github/workflows/static.yml` | Deploys the site; each deploy writes its commit to `version.txt` and into the pages for the new version message |
| `Old Stuff/` | The previous main port, still playable |
| `classic/` | The classic port |
| `feedback/` | Suggestions and bug reports page |
| `game/sm64plus.js` | The game's web loader (code only) |
| `game/sm64plus.wasm.gz.x` | The game, locked with the ROM |
| `game/textures.pack.gz.x` | The textures, locked with the ROM |
| `game/manifest.json` | Sizes and fingerprints so the page can confirm the unlock worked |
| `tools/scramble.py` | Makes the locked files from a build and a ROM |
| `tools/sm64plus-web.patch` | Changes to SM64 Plus needed for the web build |

### Rebuilding

You need: a Super Mario 64 (USA) ROM (`.z64`, SHA-1 `9bef1128717f958171a4afac3ed78ee2bb4e86ce`), Emscripten 3.1.74, Python 3, `make`, `gcc`, and `hexdump`.

```sh
git clone https://github.com/MorsGames/sm64plus && cd sm64plus
git checkout 44fccee2fc4bd4768ae4eff1e5c47b21abe5d85d
git apply /path/to/SM64-PC-Port-WebGL/tools/sm64plus-web.patch
cp /path/to/baserom.us.z64 baserom.us.z64      # never commit this
make TARGET_WEB=1 -j4
python3 /path/to/SM64-PC-Port-WebGL/tools/scramble.py baserom.us.z64 build/us_web /path/to/SM64-PC-Port-WebGL/game
cp build/us_web/sm64.us.js /path/to/SM64-PC-Port-WebGL/game/sm64plus.js
```

What the patch changes:

- Build flags for current Emscripten (WebGL 2, SDL2 port, growable memory), and no `-march=native` on the web.
- Renderer: WebGL 2 headers, GLSL ES shader headers, a multisample renderbuffer for anti-aliasing (WebGL 2 has no multisample textures), and bigger shader buffers (SM64 Plus's shaders overflowed the original 1024 bytes).
- 60 FPS on the web: the in-between frame gets its own browser frame instead of being drawn and immediately replaced.
- Screen size on the web: the game always draws at the canvas's real size (no high-DPI scaling or SDL resizing), so it fills the screen on phones and follows rotation.
- Audio on the web: bigger browser audio blocks, about 0.1 s of sound kept queued, and a quick top-up if it nearly runs dry, so a late frame doesn't crackle.
- Auto-pause on the web: a small `web_request_pause()` hook the page calls when you leave the tab or a controller disconnects. It only pauses where pressing Start would, and only within a few frames, so it never closes an open pause menu.
- Speed on the web: no desktop frame limiter (its wait spins in a browser and froze the page every frame; the browser paces frames instead), and the final link is optimized (`-O3`).

If `tools/skyconv` crashes with "buffer overflow detected" while building, rebuild it without fortify:
`gcc -I tools -O2 -U_FORTIFY_SOURCE -D_FORTIFY_SOURCE=0 -o tools/skyconv tools/skyconv.c tools/n64graphics.c tools/utils.c`

### Credits

- [Super Mario 64 Plus](https://github.com/MorsGames/sm64plus) by MorsGames, a fork of [sm64-port](https://github.com/sm64-port/sm64-port), based on the [Super Mario 64 decompilation](https://github.com/n64decomp/sm64).
- The idea of locking the build with the ROM comes from [sm64-binds](https://github.com/Gumbo64/sm64-binds).
- QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT), in `libs/qrcode.js`.
- Web version and site by NotAn127 and Claude (Anthropic).

Super Mario 64 is © Nintendo. This is a fan project, not affiliated with or endorsed by Nintendo.

### Older versions

- **PC Port Web** ([Old Stuff](https://notan127.github.io/SM64-PC-Port-WebGL/Old%20Stuff/)): the previous port before SM64 Plus, kept for anyone who still wants it.
- **Classic** ([classic](https://notan127.github.io/SM64-PC-Port-WebGL/classic/)): plain Super Mario 64 from froggi's browser version (2020), one of the first complete browser ports. That site is gone now, but its build lives on here, with an N64-style theme.

Both need a Super Mario 64 ROM from any region and are separate builds from the main port.
