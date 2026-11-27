// Page entry point (loaded by index.html): boots the host layer on the page's 800x600 canvas.
//
// ---- The program in a nutshell ----
// A port of Legal Crime (Capone.exe, a Win32 / DirectX game) in which the game code is ported function by function
// from the original binary and the browser stands in for Windows. The source directories:
//   src/host/     the browser emulation of what the exe imports from Windows: the window, message queue and timers
//                 (user32.ts, msgqueue.ts), DirectDraw surfaces as canvases (display.ts), text measuring and
//                 shapes (draw.ts; fonts in fonts.ts), DirectSound on WebAudio (audio.ts), DOM events as
//                 window messages (input.ts), the game directory as an in-memory file store (files.ts; the game
//                 pictures are decoded separately, pictures.ts), CD audio / video / registry (mm.ts, played in the
//                 page by media.ts; registry.ts),
//                 and the boot sequence with the message loop (winmain.ts). Host state is the object H (state.ts);
//                 it is not game state, except H.files (the game directory), which the replays hash at each state
//                 checkpoint.
//   src/runtime/  the machine model the game code is written against: integer widths and memory aliasing (mem.ts),
//                 x87 80-bit float emulation (x87.ts), the original's global variables in the one object G
//                 (globals.ts), the Win32 imports (win32.ts:
//                 it re-exports the host functions the game may call, from USER32, KERNEL32, the registry, MCI,
//                 GetStockObject, Beep and the WinSock byte swaps; the sockets are placeholders that throw), the
//                 Win32 constants (winsdk.ts: WM_, VK_, MCI_, ...), cp1251 text, code pointers and process exit.
//   src/port/     the game itself: one file per original class (C*.ts, imported through classes.ts, which also maps
//                 the class hierarchy and the coding conventions), the C runtime (crt.ts), free functions, and the
//                 read-only data of the exe (gameData.ts, gameText.ts) with named ids (ids.ts, soundIds.ts,
//                 textGroups.ts).
//   src/ui/       dialog text as HTML in the layer over the canvas (host/overlay.ts; styles in ui/ui.css): the game
//                 code hands a window's texts to its ui module each time it draws the window, instead of drawing them
//                 into the frame. The windows with a module of their own: the message box (CInfoWindow →
//                 ui/infoWindow.ts), the scenario screen (CScenarioScreen → ui/scenarioScreen.ts), the money window
//                 (CMoneyWindow → ui/moneyWindow.ts), the names in the alliance and message windows
//                 (ui/iconNames.ts), the game end screen (CGameEndScreen → ui/gameEndScreen.ts), and the sync panel
//                 and loading messages (ui/screenMessages.ts); episode prose is re-wrapped by the browser
//                 (ui/prose.ts). Loose texts placed one by one (the game screen's HUD, a few screen labels) are labels
//                 (ui/labels.ts), shown through port/textStyle.ts showShadowedText / showShadowedTextAligned; text
//                 boxes (CTextWidget) are ui/textBox.ts. No game text is drawn into the frame any more.
//   src/dev/      the cheat console, not part of the port.
//
// ---- Boot, frame and tick ----
// Boot (host/winmain.ts boot): initGlobals, asset preload, the game's static constructors, then WinMain up to its
// message loop: G.app = new CApp().initApp(), and CApp.initWindowAndDisplay creates the window, fonts and display,
// starts the intro video (or a network game given on the command line, which cannot happen here: boot passes an empty
// one) and sets window timer 1.
// Message pump: GetMessageA cannot block on the browser main thread, so the loop is inverted: runPump dispatches the
// queued messages (input, posted messages, WM_TIMER of a due timer) to mainWindowProc → CApp.windowProc, and yields
// to the browser after each WM_TIMER and whenever the queue is empty.
// One WM_TIMER is one frame (CApp.windowProc → onTimerMessage in port/application/windowMessages.ts):
//   1. if a CWorld exists, CWorld.runSchedulerTick: the simulation step (below);
//   2. network packets and pending joins (and, under the list comm's dispatch, the setup screens' network steps);
//   3. while the app is active, drawing into the back buffer. In a game: CGameScreen.runFrame, unless the game has
//      started and the world no longer reports it running (polled with isGameRunning, while no info window is
//      open); then the session is torn down and CGameEndScreen opens. Otherwise each open menu screen draws itself
//      (CApp has one field per screen, 0 = not open; this is how "the active screen" is represented), except the
//      start-net screen, which is polled (pollStartNetScreen), and the video player, which does nothing here;
//   4. while active: the info window and flipPrimarySurface (shows the frame on the page canvas); then, also while
//      inactive, retuneFrameTimer (adapts the timer period and the scheduler's time budget to the measured durations),
//      which only a game end screen that fails to open skips (that frame posts WM_CLOSE and returns).
// Input: an open info window gets clicks and mouse moves first. Otherwise CApp.windowProc (one handler per message in
// port/application/windowMessages.ts) hands clicks and keys to the open screen (the handle*Click functions of
// port/application/menuScreens.ts; in a game, to CGameScreen); a focused text widget gets the typed characters and
// editing keys. CApp handles these keys itself: any key while the intro video plays (skips it); Enter and Esc (chat
// entry; Esc in the main menu quits); Tab (selects the next own unit in a game, unless Ctrl is held); the arrow keys
// (scroll the game view); PageUp, PageDown, End, Home (with Ctrl: sound volume, with Shift: music volume, otherwise the
// map view size; the music volume sets the CD music's loudness, a Divergence, CCDAudio.setMusicLevel); F1..F8
// (CVoiceMessageCommand; F1 without a comm object opens an info window instead); F9, F11, F12 (private chat entry);
// Scroll Lock (switches the keyboard layout translation of typed characters).
// Game tick: the game logic runs as scheduled events: objects schedule events for themselves (CWorld.scheduleEvent)
// and act in onTimerEvent(code), and each frame CWorld.runSchedulerTick fires the due ones. The scheduler moves on one
// game hour per turn, which in single player takes about one real second. How the tick, the scheduler and the turns
// work: the CWorld.ts header (network turns: CGameCommunication.ts). How player orders (CCommand objects) are issued,
// run and deleted: the CCommand.ts header.
// World → UI: CWorld calls a notify callback in CApp with a NOTIFY code (port/ids.ts). NOTIFY.WORLD_LOADED (map and
// episode loaded, local player joined) creates the CGameScreen; after that, every code except SELECTION_REMOVED is
// posted (CApp.forwardWorldNotify) as window message WM_WORLD_NOTIFY (0x3e9), which reaches
// CGameScreen.handleObjectNotification while isInGame is set. The game screen acts on UNIT_REMOVED and
// BUILDING_DESTROYED, which an object sends about itself (notifyChange): the object leaves the selection, and a removed
// unit also its unit group; and on PLAYER_ELIMINATED: in a network game the player's slot is deactivated. The world
// clears the callback when the episode ends (checkVictoryConditionsAndEndEpisode) or the game is decided
// (removePlayerAndCheckVictory).
//
// ---- Where to look ----
//   frame loop, menus, sound, game start/end    port/CApp.ts (windowProc) and port/application/ (its handlers)
//   simulation, map grid, objects, episodes     port/CWorld.ts (runSchedulerTick, issueCommand) and port/world/ (path
//                                               search, line of sight, episode files, random names)
//   in-game drawing and input                   port/CGameScreen.ts and port/gameScreen/
//   keyboard input, a new shortcut              CApp's own keys (Input, above): onKeyDownMessage and onCharMessage in
//                                               port/application/windowMessages.ts; the game screen's hotkeys:
//                                               KEY_ACTIONS in port/gameScreen/keyboard.ts; DOM key to virtual-key
//                                               code: KEYMAP in host/input.ts. A port-only key that never reaches the
//                                               game: Alt+Enter (fullscreen, host/input.ts installInput)
//   sound and music                             effects: port/application/sound.ts (CApp.soundSlots) → CSoundSlot →
//                                               host/audio.ts; music: CCDAudio → mciSendCommandA → host/mm.ts (the
//                                               CD drive; the tracks play through host/media.ts, their table is
//                                               host/media_index.ts); the intro and final videos: CVideoPlayer →
//                                               MCIWndCreateA → host/mm.ts → host/media.ts
//   units / buildings / players / AI            port/CCharacter.ts (and character/), CBusinessBuilding.ts (and
//                                               business/), CHotelHQ.ts, CPlayer.ts (and player/), CAIPlayer.ts;
//                                               orders in the C*Command.ts files; victory rules in the
//                                               C*Condition.ts files; map loading in CMapSetupControl.ts
//   combat                                      port/CCharacter.ts (its header maps a fight; attack, onDestroyed),
//                                               character/perception.ts (the hourly target scan), CMapObject.ts
//                                               (attack: volley, hit roll, damage; adjustHitPoints)
//   money                                       a business accrues income in its income slots (onIncomeSlotEvent,
//                                               CBusinessBuilding.ts); a collector (CCollectorCommand) carries it
//                                               to a cash depot, where CPlayer.addIncome splits off the bribe
//                                               shares and adds the rest to cash; salaries are paid by
//                                               CCharacter.paySalaryAndHeal; player/economy.ts only computes the
//                                               statistics
//   police                                      no heat model; the cops are dead code (port/CPoliceStation.ts). The
//                                               police act when a player asks: a raid (the HUD button on another
//                                               player's or an unowned illegal business, offered where a RAID_FAVOURS
//                                               rung in port/favours.ts matches and its favour is held;
//                                               CPoliceRaidCommand waits RAID_WAIT_HOURS, then rerolls the business to
//                                               a legal type and releases it), an arrest bought with favours
//                                               (UNIT_COMMAND.ASK_COPS_TO_ARREST, character/commands.ts), and the
//                                               capture alarm (business/capture.ts: after getAttemptsBeforeAlarm
//                                               attempts an unowned business sends a CPoliceArrestCommand after the
//                                               attacker). The AI orders neither raids nor arrests. Favour prices:
//                                               FAVOUR_ACTIONS in gameData.ts
//   new business type                           port/gameData.ts ("Changing this table", above BUSINESS_TYPES)
//   new unit type                               port/gameData.ts ("Changing this table", above UNIT_TYPES)
//   AI                                          port/CAIPlayer.ts (AI_PARAM, DIFFICULTY_PRESETS; updatePlan decides,
//                                               chooseBusinessType picks what to open); the level comes from the
//                                               episode file's PLAYER line (world/episodeFile.ts →
//                                               CAddEpisodePlayerControl → applyDifficulty)
//   game clock and turns                        port/gameTime.ts (minutes per hour, day, week), CTurnSyncTimer.ts,
//                                               CWorld.runSchedulerTick; network turns in CGameCommunication.ts
//   HUD command flow                            port/hudIds.ts (its header)
//   random numbers                              rand() in port/crt.ts (the game), aiRand in port/random.ts (the AI);
//                                               both are seeded from the clock, and some draws read the clock
//                                               itself (the list in port/random.ts' header)
//   episode files                               port/world/episodeFile.ts (PLAYER, VCOND, ...), episode.ts (the
//                                               text sections)
//   saved files                                 host/files.ts (the file store; the files the game writes are also kept
//                                               in the browser's IndexedDB and, at the next start, override the assets
//                                               or, like LCData.bin, are added: its header) and port/gameFiles.ts (the
//                                               game's file functions)
//   class map and conventions                   port/classes.ts
//   fields of a class, in order                 the class; each field's comment gives its byte offset
//   port-only state (a setting, a switch)       a module variable or host state (H), never a new field or global: the
//                                               runtime/globals.ts header says why and what the replay digest walks
//   static tables, texts, ids                   port/gameData.ts, gameText.ts, ids.ts, hudIds.ts, soundIds.ts,
//                                               textGroups.ts; fonts, alignment and text colours in textStyle.ts;
//                                               the menu buttons' row height and press time in uiStyle.ts; Win32
//                                               constants in runtime/winsdk.ts
//   C runtime, integer and float model          port/crt.ts, runtime/mem.ts, runtime/x87.ts
//   small helpers through the global app        port/app.ts (game messages and sounds, banner, HUD buttons, comm
//                                               status, the window procedure, the command-line parser)
//   a USER32 / KERNEL32 / registry / MCI /      runtime/win32.ts → the host module that implements it
//     WinSock call
//   dialog text as HTML                         ui/ (one module per window) and ui/ui.css; the frame sync in
//                                               host/overlay.ts
//   DirectDraw, text measuring, DirectSound,    imported from host/ directly: display.ts, draw.ts, audio.ts,
//     files                                     files.ts (through port/gameFiles.ts)
//   the safety net                              test/replay.mjs (headless replays compared with golden runs; see
//                                               "Safety net" in port/classes.ts)
import { boot } from "./host/winmain.ts";
import { cheat } from "./dev/cheat.ts";   // user-requested developer cheat console (not part of the port)
import { SCREEN_H, SCREEN_W } from "./runtime/winsdk.ts";

const canvas = document.getElementById("screen") as HTMLCanvasElement;
const ui = document.getElementById("ui") as HTMLElement;

/**
 * The scale that fits the viewport: in a window a whole factor (at least 1x), so every pixel of the picture is the
 * same size; in fullscreen (Alt+Enter, host/input.ts) the largest that fits, whole or not, to fill the screen.
 *
 * Mouse coordinates are mapped back to 800x600 by src/host/input.ts from the canvas bounding rectangle. The HTML layer
 * keeps its 800x600 layout and is scaled by the same factor, so its text is drawn at the screen's resolution rather
 * than enlarged.
 */
function fit(): void {
    const fill = Math.min(window.innerWidth / SCREEN_W, window.innerHeight / SCREEN_H);
    const k = document.fullscreenElement ? fill : Math.max(1, Math.floor(fill));
    canvas.style.width = (SCREEN_W * k) + "px";
    canvas.style.height = (SCREEN_H * k) + "px";
    ui.style.transform = "scale(" + k + ")";
}
window.addEventListener("resize", fit);
document.addEventListener("fullscreenchange", fit);
fit();

// Errors that stop the boot (a failed asset, picture or sound fetch, or an exception before the message loop
// starts) are shown as text; nothing is shown otherwise.
boot(canvas).catch((e) => {
    const el = document.getElementById("err") as HTMLElement;
    el.textContent = String(e && e.stack ? e.stack : e);
    el.hidden = false;
    throw e;
});
(window as Window & { cheat?: typeof cheat }).cheat = cheat;   // dev tool: type cheat.help() in the browser console
