# Legal Crime in the browser

A TypeScript port of **Legal Crime** (Capone.exe), a real-time strategy game about gang wars in 1930s Chicago,
published as «Дон Капоне: Чикаго 1932».

The game code is ported function by function from the original Win32 / DirectX binary, so it plays as the original
did. A host layer in the browser stands in for Windows: the window and message queue, DirectDraw (canvases),
DirectSound (Web Audio), the CD drive (the CD's music tracks as Opus files) and the video window (MP4).

The single-player campaign and the single-player scenarios work. Network multiplayer does not: the browser has no
sockets of the kind the game uses.

## Starting

You need Node.js 22.18 or newer.

```sh
npm install
npm start
```

Then open http://localhost:8088. The page shows the 800x600 game scaled to fit the window; Alt+Enter switches to
fullscreen. Browsers allow sound only after a click or a key press, so the intro video plays muted until then.

To build a static copy and serve it:

```sh
npm run build      # writes dist/ (the bundled code and a copy of assets/)
npm run preview    # serves dist/ at http://localhost:8088
```

## Saved files

The files the game writes (`Capone.config` with the volumes and the campaign progress, the error log `lc.err`, the
licence numbers) are kept in the browser's IndexedDB database `capone-files`. To start over with the shipped
defaults, clear the site's data in the browser and reload.

