# Legal Crime in the browser

A TypeScript port of **Legal Crime** (Capone.exe), a real-time strategy game about gang wars in 1930s Chicago,
published in Russia as «Дон Капоне: Чикаго 1932».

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
licence numbers) are kept in the browser's IndexedDB database `capone-files`. To start over with the shipped defaults, clear the site's data in the browser and reload.

## Checking changes

The replays run the game headless in Node on scripted input and compare frames, sounds and game state with recorded
golden runs, so a change that alters the game's behaviour shows up.

```sh
npm run typecheck                    # tsc
npm test                             # every scenario in test/scenarios against test/golden
npm run test:dist                    # the same against the production build
node test/replay.mjs menu --record   # re-record one scenario's golden run
```

`test/replay.mjs` explains its other options and how to read a failure.

## Layout

| Directory      | What it holds                                                                                  |
|----------------|------------------------------------------------------------------------------------------------|
| `src/port/`    | the game: one file per original class (`C*.ts`), the C runtime, the exe's data tables           |
| `src/host/`    | the browser emulation of the Windows calls the game makes                                      |
| `src/runtime/` | the machine model the game is written against: integer widths, x87 floats, globals, Win32 API |
| `src/ui/`      | dialog text as HTML over the canvas                                                            |
| `src/dev/`     | a cheat console for testing (type `cheat.help()` in the browser console)                       |
| `assets/`      | the original game's data, music and videos                                                     |
| `test/`        | the replay harness, its scenarios and golden runs                                              |

`src/port_main.ts` describes how the program fits together and where to look for each part.

Each ported function names its original with an `// Original: sub_xxxxxx` comment. Comments mark where the port
departs from the original: `Original bug:` and `Original quirk:` (kept as they were), `Divergence:` (a deliberate
change) and `Assumption:` (behaviour the original does not pin down).

## The game's data

`assets/` holds data from the original game CD: maps, episodes, pictures, sounds, and the CD's music and videos in
browser formats. It is copyrighted by its owners and is here only so the port can run.
