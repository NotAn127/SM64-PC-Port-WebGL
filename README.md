# SM64 (PC Port) Web

    Enjoy this super cool port I guess

<img src="images/SuperMario64.png" alt="Alt text" title="Optional title" width="250" height="100">

PC Port in the Web, this took a while to get, 
Nintendo please don't sue me😬

Enjoy it while you can, probably lmao so idk

This one has more features than the dodo websites you see from other people, it also has mobile support with touch controls and customization for it too, I did have to use ai to change the website and to make the plus version and fixed a few issues that were there along the way so have 

<img src="images/SM64Plus.png" alt="Alt text" title="Optional title" width="250" height="150">

<img src="images/rom-screen/plus1.jpg" alt="Alt text" title="Menu">
<img src="images/rom-screen/plus2.jpg" alt="Alt text" title="OtherMenu">
<img src="images/rom-screen/plus3.jpg" alt="Alt text" title="Gameplay">
<img src="images/rom-screen/plus4.jpg" alt="Alt text" title="OptionsPcPort">

## Now running Super Mario 64 Plus

[Super Mario 64 Plus](https://github.com/MorsGames/sm64plus) by MorsGames, built for the web browser and unlocked by the player's own Super Mario 64 (USA) ROM.

The main port doesn't store a playable copy of the game. Its game file and its textures are stored **locked**: compressed, then mixed (XOR) with the bytes of the ROM, so they're useless without it. When a player inserts their ROM, the page checks it's the original US ROM, unlocks the files in the browser and starts the game. The ROM never leaves the player's device; it's kept in that browser so reloads go straight to the game.

### What's in here

| Path | What it is |
| --- | --- |
| `index.html`, `style.css`, `images/`, `fonts/` | The main site: insert-ROM screen, toolbar, touch controls, saves, Other Ports, and a Game Settings window that does what the SM64 Plus launcher does (options and descriptions from the [SM64 Plus launcher](https://github.com/MorsGames/sm64plus-launcher)) |
| `sw.js`, `manifest.webmanifest` | Offline play and Add to Home Screen |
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

- **PC Port Web** ([Old Stuff](https://notan127.github.io/SM64-PC-Port-WebGL/Old%20Stuff/)): the previous port before SM64 Plus, kept for anyone who still wants it. Same save as the main port.
- **Classic** ([classic](https://notan127.github.io/SM64-PC-Port-WebGL/classic/)): the classic port with the N64 theme.
