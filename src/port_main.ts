// Page entry point (loaded by index.html): boots the host layer on the page's 800x600 canvas.
//
// ---- The program in a nutshell ----
// A port of Legal Crime (Capone.exe, a Win32 / DirectX game) in which the game code is ported function by function
// from the original binary and the browser stands in for Windows. Three layers:
//   src/host/     the browser emulation of what the exe imports from Windows: the window, message queue and timers
//                 (user32.ts, msgqueue.ts), DirectDraw surfaces as canvases (display.ts), GDI text and shapes
//                 (draw.ts, dc.ts), DirectSound on WebAudio (audio.ts), DOM events as window messages (input.ts), the
//                 game directory as an in-memory file store (files.ts, pictures.ts), CD audio / video / registry
//                 (mm.ts, registry.ts), and the boot sequence with the message loop (winmain.ts). Host state is the
//                 object H (state.ts); it is not game state.
//   src/runtime/  the machine model the game code is written against: integer widths and memory aliasing (mem.ts),
//                 x87 80-bit float emulation (x87.ts), the field layout of every class and struct (layouts.ts), the
//                 original's global variables in the one object G (globals.ts), the Win32 import table (win32.ts,
//                 re-exporting the host functions), cp1251 text, code pointers and process exit.
//   src/port/     the game itself: one file per original class (C*.ts, imported through classes.ts, which also maps
//                 the class hierarchy and the coding conventions), the C runtime (crt.ts), free functions, and the
//                 read-only data of the exe (gameData.ts, gameText.ts) with named ids (ids.ts, soundIds.ts,
//                 textGroups.ts).
//   src/dev/      the cheat console, not part of the port.
//
// ---- Boot, frame and tick ----
// Boot (host/winmain.ts boot): initGlobals, asset preload, the game's static constructors, then WinMain up to its
// message loop: G.app = new CApp().initApp(), and CApp.initWindowAndDisplay creates the window, fonts and display,
// starts the intro video (or a network game given on the command line) and sets window timer 1.
// Message pump: GetMessageA cannot block on the browser main thread, so the loop is inverted: runPump dispatches the
// queued messages (input, posted messages, WM_TIMER of a due timer) to mainWindowProc → CApp.windowProc, and yields
// to the browser after each WM_TIMER and whenever the queue is empty.
// One WM_TIMER is one frame (CApp.windowProc):
//   1. if a CWorld exists, CWorld.runSchedulerTick: the simulation step (below);
//   2. network packets and pending joins;
//   3. only while the app is active, drawing into the back buffer: in a game CGameScreen.runFrame (or, once the
//      world reports the game over, the switch to CGameEndScreen), otherwise the draw method of each open menu
//      screen (CApp has one field per screen, 0 = not open; this is how "the active screen" is represented);
//   4. the info window, flipPrimarySurface (shows the frame on the page canvas) and retuneFrameTimer (adapts the
//      timer period and the scheduler's time budget to the measured durations).
// Input messages take the same route: CApp.windowProc hands clicks and keys to the open screen (in a game, to
// CGameScreen).
// Game tick: the game logic runs as scheduled events. CWorld owns a scheduler (CScheduler: one event list per game
// minute); objects schedule events for themselves (CWorld.scheduleEvent) and act in onTimerEvent(code).
// runSchedulerTick fires due events in time order, setting the game time to each event's time, until its time
// budget or its per-tick event quota is used up. Player orders are CCommand objects passed to CWorld.issueCommand,
// which runs them at once or schedules them for the next game hour (in a network game it sends them out instead,
// and CTurnSyncTimer feeds the received ones back in).
// World → UI: CWorld calls a notify callback in CApp; code 0x400 (map and episode loaded, local player joined)
// creates the CGameScreen, and later notifications reach it as window message 0x3e9.
//
// ---- Where to look ----
//   frame loop, menus, sound, game start/end    port/CApp.ts (windowProc)
//   simulation, map grid, objects, episodes     port/CWorld.ts (runSchedulerTick, issueCommand, parseEpisodeFile)
//   in-game drawing and input                   port/CGameScreen.ts
//   units / buildings / players / AI            port/CCharacter.ts, CBusinessBuilding.ts, CHotelHQ.ts, CPlayer.ts,
//                                               CAIPlayer.ts; orders in the C*Command.ts files; victory rules in
//                                               the C*Condition.ts files; map loading in CMapSetupControl.ts
//   class map and conventions                   port/classes.ts
//   fields of a class, in order                 runtime/layouts.ts
//   static tables, texts, ids                   port/gameData.ts, gameText.ts, ids.ts, soundIds.ts, textGroups.ts
//   a Win32 / DirectX call                      runtime/win32.ts → the host module that implements it
//   the safety net                              test/replay.mjs (headless replays compared with golden runs)
import { boot } from './host/winmain.ts';
import { cheat } from './dev/cheat.ts';   // user-requested developer cheat console (not part of the port)

const SCREEN_W = 800;   // the game's display mode is 800x600
const SCREEN_H = 600;

const canvas = document.getElementById('screen') as HTMLCanvasElement;

// Integer scale to fit the viewport (at least 1x), no fullscreen API. Mouse coordinates are mapped
// back to 800x600 by src/host/input.ts from the canvas bounding rectangle.
function fit(): void {
    const k = Math.max(1, Math.floor(Math.min(window.innerWidth / SCREEN_W, window.innerHeight / SCREEN_H)));
    canvas.style.width = (SCREEN_W * k) + 'px';
    canvas.style.height = (SCREEN_H * k) + 'px';
}
window.addEventListener('resize', fit);
fit();

// Load errors (EXE / asset fetch, image size check) are shown as text; nothing is shown otherwise.
boot(canvas).catch((e) => {
    const el = document.getElementById('err') as HTMLElement;
    el.textContent = String(e && e.stack ? e.stack : e);
    el.hidden = false;
    throw e;
});
(window as Window & { cheat?: typeof cheat }).cheat = cheat;   // dev tool: type cheat.help() in the browser console
