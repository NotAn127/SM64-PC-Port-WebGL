<p align="center"><img src="images/logos/super-mario-64.png" alt="Super Mario 64 logo" width="160"></p>

# SM64 (PC Port) Web

Super Mario 64 in your web browser
ROM Required

Getting the PC port to run on this took a while. This site does more than most browser versions out there: it works on phones and tablets with touch controls you can fully customize, plays with a controller or keyboard on computers, Xbox and TVs, and keeps your saves safe. AI (Claude) helped making the web build possible for SM64 Plus and fixed issues along the way.

for anyone thinking I made this to be popular or stuff as I have mentioned I just did it for fun, I did create the web build it just that I sucked ass and it had multiple bugs which I couldn’t figure out, The whole website was made with AI except the theme, that was kind of my choice since 2023 when I made this GitHub page

Nintendo, please don't sue me 😬

## Now running Super Mario 64 Plus

<p align="center"><img src="images/logos/sm64-plus.png" alt="Super Mario 64 Plus logo" width="140"></p>

[Super Mario 64 Plus](https://github.com/MorsGames/sm64plus) by MorsGames, built for the browser and unlocked by your own Super Mario 64 (USA) ROM.

<p align="center">
  <img src="images/rom-screen/plus1.jpg" alt="Outside the castle with the touch controls" width="32%">
  <img src="images/rom-screen/plus4.jpg" alt="Inside the castle with the top bar open" width="32%">
  <img src="images/rom-screen/plus5.jpg" alt="Starting Bob-omb Battlefield" width="32%">
  <img src="images/rom-screen/plus2.jpg" alt="The title screen" width="32%">
  <img src="images/rom-screen/plus3.jpg" alt="Changing the touch layout" width="32%">
</p>

The site doesn't contain a playable copy of the game. The game and its textures are stored **locked** (compressed, then XOR'd with the ROM's bytes). When you insert your ROM, the page checks it's the original US ROM, unlocks the files in your browser and starts the game. The ROM never leaves your device.

### Features

- Plays on phones, tablets, computers, Chromebooks, Xbox and TVs, with offline play and Add to Home Screen.
- Music on the insert screen: each song brings its own background and colors, a visualizer and a logo that bumps to the beat.
- Touch controls you can move and resize, with ready-made layouts (including left-handed), a camera stick, and vibration on Android.
- A Settings window with everything from the SM64 Plus launcher, plus keyboard and controller mapping and texture packs.
- An Accessibility tab with bigger text, plain font, reduce motion, auto-pause, an FPS counter with performance details, brightness and color filters, tap-to-hold buttons and easier-play options.
- Nine themes (Fire, Glass, Material, Fluent, Dark, Light, Retro 64, Neon and Modern Glassmorphic N64 UI) from the themes button. Themes a device can't run smoothly are hidden.
- Swipe to look around on touch screens, controller rumble, a battery saver, and the site in English, Español, Português and Français (`tools/make_lang.py` holds the translations; the game itself stays in English).
- A save window with a star checklist, automatic save history, backups, and a QR code to move saves or settings to another device.
- Menus you can use with a controller, keyboard shortcuts on computers, automatic performance help, a "new version" message and a "What's new" list.

### Stuttering on a computer?

Make sure the browser can use your graphics chip: in Chrome or Edge open **Settings → System**, turn on **Use graphics acceleration when available** and relaunch. On Windows, also set the browser to **Let Windows decide** in **Settings → System → Display → Graphics**. Turn on **Performance details** in Settings → Accessibility to check: it shows your refresh rate and the graphics chip in use ("Microsoft Basic Render Driver" means the chip isn't being used). The site warns you about this too.

### Building

You need: a Super Mario 64 (USA) ROM (`.z64`, SHA-1 `9bef1128717f958171a4afac3ed78ee2bb4e86ce`), Emscripten 3.1.74, Python 3, `make`, `gcc` and `hexdump`.

```sh
git clone https://github.com/MorsGames/sm64plus && cd sm64plus
git checkout 44fccee2fc4bd4768ae4eff1e5c47b21abe5d85d
git apply /path/to/SM64-PC-Port-WebGL/tools/sm64plus-web.patch
cp /path/to/baserom.us.z64 baserom.us.z64      # never commit this
make TARGET_WEB=1 -j4
python3 /path/to/SM64-PC-Port-WebGL/tools/scramble.py baserom.us.z64 build/us_web /path/to/SM64-PC-Port-WebGL/game
cp build/us_web/sm64.us.js /path/to/SM64-PC-Port-WebGL/game/sm64plus.js
```

The patch makes SM64 Plus run well in a browser:
- WebGL 2 rendering, with anti-aliasing.
- 60 FPS, and the picture always fills the screen.
- Smoother audio, and no desktop frame limiter.
- A small hook for auto-pause.

If `tools/skyconv` crashes with "buffer overflow detected", rebuild it with:
`gcc -I tools -O2 -U_FORTIFY_SOURCE -D_FORTIFY_SOURCE=0 -o tools/skyconv tools/skyconv.c tools/n64graphics.c tools/utils.c`

Pushing to `gh-pages` deploys the site (`.github/workflows/static.yml`).

### What's where

| Path | What it is |
| --- | --- |
| `index.html`, `style.css`, `themes.css` | The main site (`themes.css` is shared with the older versions) |
| `libs/` | Shared scripts: menus, translations (`libs/lang/`), credits, save tools and more |
| `images/` | `logos/`, `ports/` (other ports' logos), `rom-screen/` (insert screen art), `credits/` (GitHub pictures), `icons/` (app icons), `source/` (full-size originals of the blurred backgrounds) |
| `fonts/` | The Mario 64 fonts |
| `game/` | The game's loader, the locked game and textures, and `manifest.json` (fingerprints used to check the unlock) |
| `tools/` | `scramble.py` (makes the locked files) and `sm64plus-web.patch` |
| `sw.js`, `manifest.webmanifest` | Offline play and Add to Home Screen |
| `pc-port-web/`, `classic/` | Older versions (below). `Old Stuff/` only forwards old links to `pc-port-web/` |
| `screenshots/` | Full-size screenshots (`sm64-plus/`, `pc-port-web/`) |
| `feedback/` | Suggestions and bug reports page |

### Older versions

- **[PC Port Web](https://notan127.github.io/SM64-PC-Port-WebGL/pc-port-web/)**: the port that came before SM64 Plus.
- **[Classic](https://notan127.github.io/SM64-PC-Port-WebGL/classic/)**: the 2020 browser version by [misyltoad](https://github.com/misyltoad) (formerly froggi), one of the first complete browser ports.

Both work with a Super Mario 64 ROM from any region, and share the themes, accessibility options, controller menus, keyboard shortcuts and save tools.

### Credits

**SM64 Plus Web (main port)**
- [Super Mario 64 Plus](https://github.com/MorsGames/sm64plus) by MorsGames: the enhanced game this version runs. The Game Settings options and descriptions come from the [SM64 Plus launcher](https://github.com/MorsGames/sm64plus-launcher).
- SM64 Plus is built on [sm64-port](https://github.com/sm64-port/sm64-port) and the [Super Mario 64 decompilation](https://github.com/n64decomp/sm64).
- The idea of locking the game files to your own ROM comes from [sm64-binds](https://github.com/Gumbo64/sm64-binds) by Gumbo64.
- The insert screen plays music from Super Mario 64 (Nintendo) and Super Mario 63 (Runouw), with backgrounds and the Super Mario 63 logo to match (`Music/`, `images/rom-screen/bg-*`, `images/source/sea.jpg` and `castle-pattern.jpg`), on the insert screen of every version.

**PC Port Web**
- The web build of the PC port by [August Berchelmann](https://augustberchelmann.com/mario/), made from the [Super Mario 64 decompilation](https://github.com/n64decomp/sm64).

**Classic**
- The 2020 browser version of Super Mario 64 by [misyltoad](https://github.com/misyltoad) (formerly froggi), made from the [Super Mario 64 decompilation](https://github.com/n64decomp/sm64). Its original site, froggi.es/mario, is gone.

**All versions**
- **This website** by NotAn127 and Claude (Anthropic): made SM64 Plus playable in the browser, built this site, and added PC Port Web and Classic to it.
- **Modern Glassmorphic N64 UI** theme (frosted glass, floating pill toolbar, refreshed windows, smooth animations and the platform badge) designed by [mrcuriousmind3-web](https://github.com/mrcuriousmind3-web/SM64-PC-Port-WebGL).
- QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT), in `libs/qrcode.js`.
- Other Ports links to Super Oliver 64 by [Oliver Sauter](https://olivers.tools) and [ShipWeb](https://github.com/samfisher753/ShipWeb) by samfisher753, built on [Ship of Harkinian](https://github.com/HarbourMasters/Shipwright) by HarbourMasters.

Super Mario 64 is © Nintendo. This is a fan project, not affiliated with or endorsed by Nintendo.
