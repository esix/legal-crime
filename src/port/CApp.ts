// The application object: owns the display, the sound system, the main window and its message handler, the fonts and
// cursors, the menu/game screens, sound effects, settings (CAppConfig) and the network session startup.
// Embedded sub-objects (config, stats, lists, sound slots) are nested objects created by their field initializers.
// Original: size 0x10844, no vtable.
//
// The one instance is G.app, created by WinMain (host/winmain.ts) with new CApp().initApp(); initWindowAndDisplay
// then makes the window, fonts and display, starts the intro video (or a network game from the command line) and
// sets window timer 1. From then on everything happens in windowProc, which mainWindowProc (app.ts) forwards to:
//   WM_TIMER (one frame): CWorld.runSchedulerTick when a world exists, network packets; then, while the app is
//     active, CGameScreen.runFrame (or the switch to the game-end screen, below) or, outside a game, each open menu
//     screen's draw method (the start-net screen is polled instead), followed by the info window and the flip
//     (flipPrimarySurface); then, also while inactive, retuneFrameTimer, which adapts the timer period and the
//     scheduler's time budget (a game end screen that fails to open skips it: that frame posts WM_CLOSE and returns).
//   Mouse and keyboard: an open info window gets clicks and mouse moves first; otherwise they go to the open screen
//     (handle*Click for clicks), in a game to CGameScreen. windowProc handles some keys itself: Enter, Esc, F1..F8
//     (CVoiceMessageCommand), F9 / F11 / F12 (private chat), the arrow keys and PageUp, PageDown, End, Home (map view;
//     with Ctrl / Shift the sound / music volume), Tab (next object) and Scroll Lock (character translation).
//   WM_WORLD_NOTIFY (0x3e9): a CWorld notification (posted by forwardWorldNotify), passed to
//     CGameScreen.handleObjectNotification while isInGame is set.
//   Info windows: infoWindowMode (INFO_WINDOW_MODE) says what the click that closes the open info window does.
// Screens: one field per screen, 0 = not open. The handle*Click and poll functions open the next screen and delete
// the old one; teardownGameSession deletes the game, new-game and join-game screens, the world and (unless kept)
// the comm object.
// Game start: CApp creates the CWorld (initSinglePlayerWorld for a single-player episode, initHostWorld /
// initJoiningWorld for a network game) and registers onWorldLoadNotify. When the world signals NOTIFY.WORLD_LOADED, createGameScreen switches the
// callback to forwardWorldNotify, creates the CGameScreen and, when hosting, issues a CStartGameControl. The
// WM_TIMER handler polls for the game's end (started, isGameRunning() 0, no info window open); it then tears the
// session down and opens the CGameEndScreen.
// Where the parts live: windowProc stays here and hands the larger messages to application/windowMessages.ts
// (with retuneFrameTimer); application/sound.ts has the sound slots, gameSession.ts the world callbacks,
// createGameScreen and teardownGameSession, netSession.ts the network game startup, listServer.ts the list-server
// connection (packet dispatch and the menu screens' per-tick network steps) and menuScreens.ts the handle*Click
// functions and pollStartNetScreen.
// <imports>
import { AudioSystem } from "../host/audio.ts";
import { createDisplay } from "../host/display.ts";
import { createFont } from "../host/draw.ts";
import { G } from "../runtime/globals.ts";
import { cadd, cbyte, highUint16, int16, uint16 } from "../runtime/mem.ts";
import { CreateWindowExA, DefWindowProcA, GetStockObject, GetSystemMetrics, LoadCursorA, LoadIconA, PostMessageA, PostQuitMessage, RegisterClassA, SetCursor, SetTimer, ShowWindow, Sleep, UpdateWindow } from "../runtime/win32.ts";
import { BLACK_BRUSH, CS_HREDRAW, CS_VREDRAW, MCIWNDM_NOTIFYMODE, MCI_NOTIFY_SUCCESSFUL, MM_MCINOTIFY, SCREEN_H, SCREEN_W, SM_CXSCREEN, SM_CYSCREEN, WM_ACTIVATEAPP, WM_CHAR, WM_CREATE, WM_DEADCHAR, WM_DESTROY, WM_KEYDOWN, WM_LBUTTONDOWN, WM_LBUTTONUP, WM_MOUSEMOVE, WM_RBUTTONDOWN, WM_SETCURSOR, WM_TIMER, WS_POPUP } from "../runtime/winsdk.ts";
import { GAME_TITLE, mainWindowProc, shutdownAppWindow } from "./app.ts";
import { createGameScreen } from "./application/gameSession.ts";
import { deleteListCommunication } from "./application/menuScreens.ts";
import { startNetworkFromCommandLine } from "./application/netSession.ts";
import * as sound from "./application/sound.ts";
import { onCharMessage, onKeyDownMessage, onLButtonDownMessage, onLButtonUpMessage, onMouseMoveMessage, onTimerMessage, onVideoNotifyMessage, TIMER_MS_PER_SECOND } from "./application/windowMessages.ts";
import { CAppConfig, CAppStats, CCListCommunication, CCreditsScreen, CGameEndScreen, CGameList, CGameScreen, CGameSetupPlayerList, CInfoWindow, CJoinGameScreen, CKickedGameList, CLicenceScreen, CListServerLink, CMainMenuScreen, CNewGameScreen, CONFIG_FILE_PATH, CPreferencesScreen, CScenarioScreen, CServerList, CSoundSlot, CStartNetScreen, CVideoPlayer, CWorld, destroySoundSlotArray, MUSIC_MODE, WndClass } from "./classes.ts";
import { cString, crtOperatorDelete, crtVecCtor, strlen } from "./crt.ts";
import { showLoadingMessage } from "../ui/screenMessages.ts";
import { readTickCount } from "./gameTime.ts";
import { CURSOR } from "./hudIds.ts";
import { MESSAGE_KIND, NOTIFY } from "./ids.ts";
import { NET_PORT } from "./sockets.ts";
import { copyTextLine, translateCharCode } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { emptyAppConfigDtor } from "./trivial.ts";
import type { Font } from "../host/draw.ts";
import type { CText } from "../runtime/mem.ts";
import type { Display, Surface } from "../host/display.ts";
import type { CursorHandle, HostModule, Hwnd, WndProc } from "../host/state.ts";
// </imports>
import type { CGameObject, CTextWidget, GameCommunication } from "./classes.ts";

// Window message carrying a CWorld notification (NOTIFY code, object) to windowProc; posted by forwardWorldNotify.
const WM_WORLD_NOTIFY = 0x3e9;

/** G.selectedScenario values (episode indices into EPISODE_FILE_NAMES) that the app tests. */
export const SCENARIO = {
    /** The only index for which loadEpisode is passed G.selectedMapPath (loadEpisode does not read it). */
    WITH_MAP_PATH: 0xa,
    /** The last episode of the scenario screen; winning it in single-player plays Final.avi. */
    FINAL_EPISODE: 0x14,
} as const;

/** CApp.infoWindowMode: what the click that closes the info window does (onInfoWindowClick). Modes 9..11 do nothing. */
export const INFO_WINDOW_MODE = {
    /** Nothing. */
    NONE: 0,
    /** Closes the start-net screen and opens the main menu ("Game list server doesn't answer!"). */
    START_NET_TO_MAIN_MENU: 1,
    /** Ends the session, restarts the CD music and opens the start-net screen (back to the game list). */
    BACK_TO_GAME_LIST: 2,
    /** Ends the session, drops the pending join and opens the start-net screen ("Try another game!"). */
    JOIN_FAILED: 3,
    /** Closes the main window (version too old, licence errors). */
    QUIT: 4,
    /** On OK: tells the other players "I left game!", ends the session and opens the main menu. */
    LEAVE_GAME: 5,
    /** Ends the session (keeping the comm object) and opens the game-end screen. */
    GAME_OVER: 6,
    /** Ends the session, closes the start-net screen and the list server link, and opens the main menu. */
    BACK_TO_MAIN_MENU: 7,
    /** On OK: ends the session and reloads the single-player episode (the game menu's restart item). */
    RESTART_EPISODE: 8,
    /** Ends the session and plays Final.avi (the final episode won). */
    FINAL_VIDEO: 0xc,
} as const;

// CApp has no vtable; its member functions are methods of this class (create one with new CApp()).
export class CApp {
    display: Display | 0 = 0;                                           // +0x00
    primarySurface: Surface | 0 = 0;                                    // +0x04
    backBuffer: Surface | 0 = 0;                                        // +0x08
    isActive = 0;                                                       // +0x0c
    arrowCursor: CursorHandle | 0 = 0;                                  // +0x10 cursor handles (LoadCursorA)
    gotoCursor: CursorHandle | 0 = 0;                                   // +0x14
    attackCursor: CursorHandle | 0 = 0;                                 // +0x18
    protectCursor: CursorHandle | 0 = 0;                                // +0x1c
    cursorIndex = 0;                                                    // +0x20
    mainMenu: CMainMenuScreen | 0 = 0;                                  // +0x24
    creditsScreen: CCreditsScreen | 0 = 0;                              // +0x28
    preferencesScreen: CPreferencesScreen | 0 = 0;                      // +0x2c
    newGameScreen: CNewGameScreen | 0 = 0;                              // +0x30
    joinGameScreen: CJoinGameScreen | 0 = 0;                            // +0x34
    startNetScreen: CStartNetScreen | 0 = 0;                            // +0x38
    gameEndScreen: CGameEndScreen | 0 = 0;                              // +0x3c
    scenarioScreen: CScenarioScreen | 0 = 0;                            // +0x40
    videoPlayer: CVideoPlayer | 0 = 0;                                  // +0x44
    isInGame = 0;                                                       // +0x48
    gameScreen: CGameScreen | 0 = 0;                                    // +0x4c
    font14: Font | 0 = 0;                                               // +0x50
    font16: Font | 0 = 0;                                               // +0x54
    font24Bold: Font | 0 = 0;                                           // +0x58
    font16Bold: Font | 0 = 0;                                           // +0x5c
    font28Bold: Font | 0 = 0;                                           // +0x60
    listCommunication: CCListCommunication | 0 = 0;                     // +0x64
    gameList = new CGameList();                                         // +0x68 CGameList
    lastHousekeepingTick = 0;                                           // +0x7c
    hostAddress = "";                                                   // +0x80 int8[80]
    hostPort = 0;                                                       // +0xd0 int16
    isJoinPending = 0;                                                  // +0xd4
    joinViaServer = 0;                                                  // +0xd8
    joinRetryCount = 0;                                                 // +0xdc
    gameComm: GameCommunication | 0 = 0;                                // +0xe0
    audio: AudioSystem | 0 = 0;                                         // +0xe4
    soundSlots = Array.from({ length: 205 }, () => new CSoundSlot());   // +0xe8 CSoundSlot[205]
    config = new CAppConfig();                                          // +0xd450 CAppConfig
    focusedWidget: CTextWidget | 0 = 0;                                 // +0xd874
    world: CWorld | 0 = 0;                                              // +0xd878
    isHost = 0;                                                         // +0xd87c
    hasGameStarted = 0;                                                 // +0xd880
    infoWindow: CInfoWindow | 0 = 0;                                    // +0xd884
    infoWindowMode = 0;                                                 // +0xd888 INFO_WINDOW_MODE
    gameEndMessage = "";                                                // +0xd88c int8[4100]
    hasWon = 0;                                                         // +0xe890
    schedulerStepMs = 0;                                                // +0xe894
    avgFrameMs = 0;                                                     // +0xe898
    timerPeriodMs = 0;                                                  // +0xe89c
    schedulerTimeSum = 0;                                               // +0xe8a0
    frameTimeSum = 0;                                                   // +0xe8a4
    lastSyncPhase = 0;                                                  // +0xe8a8
    syncPhaseSamples = 0;                                               // +0xe8ac
    frameSamples = 0;                                                   // +0xe8b0
    licenceScreen: CLicenceScreen | 0 = 0;                              // +0xe8b4
    stats = new CAppStats();                                            // +0xe8b8 CAppStats
    soundVolume = 0;                                                    // +0x107d0
    musicVolume = 0;                                                    // +0x107d4
    listServerLink = new CListServerLink();                             // +0x107d8 CListServerLink
    lastAnnounceTick = 0;                                               // +0x10808
    isCharTranslationOn = 0;                                            // +0x1080c
    serverList = new CServerList();                                     // +0x10810 CServerList
    playerList = new CGameSetupPlayerList();                            // +0x10824 CGameSetupPlayerList
    kickedGames = new CKickedGameList();                                // +0x10834 CKickedGameList

    // Original: sub_4072c0 at 0x4072c0
    /** Stores the focused text widget pointer. */
    setFocusedWidget(widget: CTextWidget | 0) {
        this.focusedWidget = widget;
    }

    // Original: sub_407800 at 0x407800
    /** Returns the Display primary surface (it exists from initWindowAndDisplay on; callers do not test it). */
    getPrimarySurface(): Surface {
        return this.primarySurface as Surface;
    }

    // Original: sub_407820 at 0x407820
    /** Returns the Display object. */
    getDisplay() {
        return this.display;
    }

    // Original: sub_408d80 at 0x408d80
    /** Returns TIMER_MS_PER_SECOND (1011) / frame-timer period, or 10 when the period is not positive. */
    getTicksPerSecond() {
        const periodMs = this.timerPeriodMs;
        if (periodMs > 0) {
            return (TIMER_MS_PER_SECOND / periodMs) | 0;
        }
        return 0xa;
    }

    // Original: sub_408dd0 at 0x408dd0
    /** Returns the in-game CGameScreen. */
    getGameScreen() {
        return this.gameScreen;
    }

    // Original: sub_408e80 at 0x408e80
    /** Returns the network communication object. */
    getCommObject() {
        return this.gameComm;
    }

    // Original: sub_414b20 at 0x414b20
    /** Returns the CWorld. */
    getWorld() {
        return this.world;
    }

    // Original: sub_414b40 at 0x414b40
    /** Returns the embedded CAppConfig. */
    getConfig() {
        return this.config;
    }

    // Original: sub_414b80 at 0x414b80
    /** Resets the embedded CAppStats. */
    resetStats() {
        this.stats.resetStats();
    }

    // Original: sub_414e50 at 0x414e50
    /** Returns the embedded CAppStats. */
    getStats() {
        return this.stats;
    }

    // Original: sub_414e70 at 0x414e70
    /** Returns 1 if an info window is open, else 0. */
    hasInfoWindow() {
        return this.infoWindow !== 0 ? 1 : 0;
    }

    // Original: sub_419020 at 0x419020
    /** Returns the focused text widget pointer. */
    getFocusedWidget() {
        return this.focusedWidget;
    }

    // Original: sub_4192f5 at 0x4192f5
    /**
     * World callback: on NOTIFY.WORLD_LOADED creates the game screen.
     *
     * CWorld notification callback, registered while a world loads.
     */
    onWorldLoadNotify(unused1: CGameObject | 0, code: number) {
        if (code === NOTIFY.WORLD_LOADED) {
            createGameScreen(this);
        }
        return;
    }

    // Original: sub_419310 at 0x419310
    /**
     * World callback: posts WM_WORLD_NOTIFY (code, value) to the main window unless code is SELECTION_REMOVED.
     *
     * CWorld notification callback used once the game screen exists. Unless the low word of code is
     * NOTIFY.SELECTION_REMOVED, posts WM_WORLD_NOTIFY to the main window with wParam = (int16)code sign-extended and
     * lParam = value.
     */
    forwardWorldNotify(value: CGameObject | 0, code: number) {
        const code16 = code & 0xffff;
        if (code16 !== NOTIFY.SELECTION_REMOVED) {
            PostMessageA(G.mainWindow, WM_WORLD_NOTIFY, int16(code16), value);
        }
    }

    // Original: sub_419337 at 0x419337
    /** CApp constructor: builds embedded sub-objects and zeroes the fields; returns this. */
    initApp(): this {
        this.gameList.initSortedList();
        // SOUND_SLOT_COUNT CSoundSlot, stride 0x108, ctor CSoundSlot.initSoundSlot, no dtor.
        crtVecCtor(this.soundSlots, 0x108, sound.SOUND_SLOT_COUNT, (slot: CSoundSlot) => slot.initSoundSlot(), 0);
        this.config.initAppConfig();
        this.stats.initStats();
        this.listServerLink.initListServerLink();
        this.serverList.initSortedList();
        this.playerList.initSetupPlayerList();
        this.kickedGames.initKickedGameList();
        this.display = 0;
        this.primarySurface = 0;
        this.backBuffer = 0;
        this.isActive = 0;
        this.arrowCursor = 0;
        this.gotoCursor = 0;
        this.attackCursor = 0;
        this.protectCursor = 0;
        this.mainMenu = 0;
        this.creditsScreen = 0;
        this.preferencesScreen = 0;
        this.newGameScreen = 0;
        this.joinGameScreen = 0;
        this.startNetScreen = 0;
        this.gameEndScreen = 0;
        this.scenarioScreen = 0;
        this.isInGame = 0;
        this.gameScreen = 0;
        this.videoPlayer = 0;
        this.font14 = 0;
        this.font16 = 0;
        this.font24Bold = 0;
        this.font16Bold = 0;
        this.font28Bold = 0;
        this.listCommunication = 0;
        this.world = 0;
        this.cursorIndex = 0;
        this.audio = 0;
        this.focusedWidget = 0;
        this.hasGameStarted = 0;
        this.lastHousekeepingTick = readTickCount() | 0;
        this.isJoinPending = 0;
        this.joinViaServer = 0;
        this.gameComm = 0;
        this.isHost = 0;
        this.infoWindow = 0;
        this.infoWindowMode = 0;
        // the frame-timing defaults until retuneFrameTimer has samples
        this.schedulerStepMs = 100;
        this.timerPeriodMs = 126;
        this.syncPhaseSamples = 0;
        this.frameSamples = 0;
        this.schedulerTimeSum = 0;
        this.frameTimeSum = 0;
        this.lastSyncPhase = -1;
        this.avgFrameMs = 50;
        this.licenceScreen = 0;
        this.hasWon = 0;
        const defaultVolume = 10;
        this.soundVolume = defaultVolume;
        this.musicVolume = defaultVolume;
        this.lastAnnounceTick = -10000;                 // the first list-server announcement is due at once
        this.hostPort = NET_PORT.GAME;
        this.isCharTranslationOn = 0;
        return this;
    }

    // Original: sub_4194f5 at 0x4194f5
    /**
     * CApp destructor: deletes screens, world, comm, fonts and sub-objects; clears the surface fields.
     *
     * Called before operator delete.
     */
    destroyApp() {
        // the info window, the list-server and game communication, the world
        if (this.infoWindow) {
            this.infoWindow.destroyInfoWindow();
            crtOperatorDelete(this.infoWindow);
            this.infoWindow = 0;
        }
        deleteListCommunication(this);
        if (this.gameComm) {
            const comm = this.gameComm;
            comm.destroy(1);
            this.gameComm = 0;
        }
        if (this.world) {
            this.world.destroy();
            crtOperatorDelete(this.world);
            this.world = 0;
        }
        // the five fonts and the audio
        this.font14 = 0;
        this.font16 = 0;
        this.font24Bold = 0;
        this.font16Bold = 0;
        this.font28Bold = 0;
        if (this.audio) {
            this.audio.shutdown();
            this.audio = 0;
        }
        if (this.display !== 0) {
            // the screens and the video player, then primarySurface and display
            if (this.scenarioScreen) {
                this.scenarioScreen.destroyScenarioScreen();
                crtOperatorDelete(this.scenarioScreen);
                this.scenarioScreen = 0;
            }
            if (this.licenceScreen) {
                this.licenceScreen.destroyLicenceScreen();
                crtOperatorDelete(this.licenceScreen);
                this.licenceScreen = 0;
            }
            if (this.mainMenu) {
                this.mainMenu.destroyMainMenuScreen();
                crtOperatorDelete(this.mainMenu);
                this.mainMenu = 0;
            }
            if (this.creditsScreen) {
                this.creditsScreen.destroyCreditsScreen();
                crtOperatorDelete(this.creditsScreen);
                this.creditsScreen = 0;
            }
            if (this.preferencesScreen) {
                this.preferencesScreen.destroyPreferencesScreen();
                crtOperatorDelete(this.preferencesScreen);
                this.preferencesScreen = 0;
            }
            if (this.newGameScreen) {
                this.newGameScreen.destroyNewGameScreen();
                crtOperatorDelete(this.newGameScreen);
                this.newGameScreen = 0;
            }
            if (this.joinGameScreen) {
                this.joinGameScreen.destroyJoinGameScreen();
                crtOperatorDelete(this.joinGameScreen);
                this.joinGameScreen = 0;
            }
            if (this.startNetScreen) {
                this.startNetScreen.destroyStartNetScreen();
                crtOperatorDelete(this.startNetScreen);
                this.startNetScreen = 0;
            }
            if (this.gameEndScreen) {
                this.gameEndScreen.destroyGameEndScreen();
                crtOperatorDelete(this.gameEndScreen);
                this.gameEndScreen = 0;
            }
            if (this.gameScreen) {
                this.gameScreen.destroyGameScreen();
                crtOperatorDelete(this.gameScreen);
                this.gameScreen = 0;
            }
            if (this.videoPlayer) {
                this.videoPlayer.destroyVideoWindow();
                crtOperatorDelete(this.videoPlayer);
                this.videoPlayer = 0;
            }
            this.primarySurface = 0;
            this.display = 0;
        }
        // embedded member destructors, in reverse construction order
        this.kickedGames.destroyKickedGameList();
        this.playerList.destroySetupPlayerList();
        this.serverList.destroySortedList();
        this.listServerLink.destroyListServerLink();
        // CAppConfig's destructor is empty
        emptyAppConfigDtor();
        destroySoundSlotArray(this.soundSlots);
        this.gameList.destroySortedList();
    }

    // Original: sub_419c00 at 0x419c00
    /**
     * Clears the back buffer; optionally shows a centred message, flips and sleeps 1 s.
     *
     * Clears the back buffer to black; if present, optionally shows message centred, flips, clears
     * again and optionally sleeps 1 s.
     */
    clearScreen(present: number, message: CText | 0, pause: number) {
        let surface = this.backBuffer;
        (surface as Surface).fill(0, 0);
        if (present === 0) {
            return;
        }
        if (message) {
            // The message goes into the HTML layer (ui/screenMessages.ts). The original measures it and draws it with
            // sub_41a648 (showShadowedTextAligned) in ARIAL24_BOLD yellow, centred on x 0x190 at y 0x122.
            showLoadingMessage(cString(message));
        }
        this.flipPrimarySurface();
        (this.backBuffer as Surface).fill(0, 0);
        if (pause === 0) {
            return;
        }
        Sleep(1000);
    }

    // Original: sub_419f10 at 0x419f10
    /**
     * Second-phase init: cursors, config, window, fonts, display, then intro or net start.
     *
     * Second-phase init, after the constructor: cursors, config load, CD audio, window class + window, five fonts,
     * the display (primary surface + back buffer), then either the network start
     * or the "Welcome.avi" player (CVideoPlayer), and the frame timer.
     */
    initWindowAndDisplay(hInstance: HostModule | 0, nCmdShow: number, launchNetwork: number, hostAddress: string | 0): number {
        this.arrowCursor = LoadCursorA(hInstance, "ArrowCur");
        this.gotoCursor = LoadCursorA(hInstance, "GotoCur");
        this.attackCursor = LoadCursorA(hInstance, "AttackCu");
        this.protectCursor = LoadCursorA(hInstance, "ProtectCu");
        const configError = this.config.loadConfigFile(CONFIG_FILE_PATH);
        if (G.playerNameFromCommandLine !== 0) {
            this.config.setPlayerName(G.commandLinePlayerName);
        }
        this.musicVolume = this.config.getMusicVolume();
        this.soundVolume = this.config.getSoundVolume();
        if (G.cdAudio.openDevice() === 0) {
            appendErrorLog("Couldn't initialize CD Audio.", 0);
        }
        if (configError !== 0) {
            return 0;
        }
        // Every WNDCLASSA field is written before RegisterClassA.
        const wndClass = new WndClass();
        wndClass.style = CS_VREDRAW | CS_HREDRAW;
        wndClass.lpfnWndProc = mainWindowProc as WndProc;       // lpfnWndProc (its wParam and lParam are typed narrower than WndProc's)
        wndClass.cbClsExtra = 0;
        wndClass.cbWndExtra = 0;
        wndClass.hInstance = hInstance;
        wndClass.hIcon = LoadIconA(hInstance, "LCICON");
        wndClass.hCursor = LoadCursorA(0, "ARRORCUR");
        wndClass.hbrBackground = GetStockObject(BLACK_BRUSH);
        wndClass.lpszMenuName = 0;
        wndClass.lpszClassName = "Legal Crime";                       // lpszClassName "Legal Crime"
        RegisterClassA(wndClass);
        // SM_CYSCREEN is queried before SM_CXSCREEN.
        const screenH = GetSystemMetrics(SM_CYSCREEN);
        const screenW = GetSystemMetrics(SM_CXSCREEN);
        const hwnd = CreateWindowExA(0, "Legal Crime", GAME_TITLE, WS_POPUP, 0, 0, screenW, screenH, 0, 0, hInstance, 0);
        if (!hwnd) {
            appendErrorLog("Window creation failed!", 919);
            return 0;
        }
        G.mainWindow = hwnd;
        ShowWindow(hwnd, nCmdShow);
        UpdateWindow(hwnd);
        // The five game fonts, all Arial
        this.font14 = createFont(14, 400);
        this.font16 = createFont(16, 500);
        this.font24Bold = createFont(24, 700);
        this.font16Bold = createFont(16, 700);
        this.font28Bold = createFont(28, 700);
        // the 800 x 600 display: the visible surface and the back buffer each frame is drawn into
        this.display = createDisplay(SCREEN_W, SCREEN_H);
        this.primarySurface = this.display.primary;
        this.backBuffer = this.display.back;
        this.clearScreen(1, 0, 0);
        const loadingMsg = G.stringTable.getString(TEXT_GROUP.APP, 0);   // "Initializing screen. Please, wait!"
        this.clearScreen(1, loadingMsg, 0);
        if (launchNetwork !== 0) {
            if (startNetworkFromCommandLine(this, hostAddress) === 0) {
                appendErrorLog("KALI starting failed!", 1133);
                return shutdownAppWindow(hwnd);
            }
        } else {
            const videoWin = new CVideoPlayer().initVideoPlayer("Welcome.avi");
            this.videoPlayer = videoWin;
            if (videoWin.openVideoWindow(hwnd, hInstance) === 0) {
                appendErrorLog("Out of memory while allocation memory to video display!", 1187);
                return shutdownAppWindow(hwnd);
            }
        }
        if (SetTimer(hwnd, 1, this.timerPeriodMs, 0) === 0) {
            appendErrorLog("Flipping timer setting failed!", 1209);
            return shutdownAppWindow(hwnd);
        }
        return 1;
    }

    // Original: sub_41ab62 at 0x41ab62
    /** Returns the back-buffer surface. */
    getBackBuffer() {
        return this.backBuffer;
    }

    // Original: sub_41ab73 at 0x41ab73
    /** Returns font 0..4 (they exist from initWindowAndDisplay on); an index above 4 gives font 1. */
    getFont(fontIndex: number): Font {
        if (fontIndex > 4) {
            return this.font16 as Font;
        }
        return [this.font14, this.font16, this.font24Bold, this.font16Bold, this.font28Bold][fontIndex] as Font;
    }

    // Original: sub_41ad91 at 0x41ad91
    /** Looks up an entry by id in the embedded player list. */
    findPlayerById(playerId: number) {
        return this.playerList.findItemById(playerId);
    }

    // Original: sub_41adb0 at 0x41adb0
    /**
     * Main window procedure: timer ticks, input, screen dispatch and app messages.
     *
     * lParam is a number, except for WM_WORLD_NOTIFY (posted by forwardWorldNotify), where it is a CGameObject.
     * The larger message blocks are handlers in application/windowMessages.ts (onTimerMessage, onKeyDownMessage, ...).
     * wParam is reassigned only by the WM_CHAR translation, which DefWindowProcA then sees too.
     */
    windowProc(hwnd: Hwnd, msg: number, wParam: number, lParam: number | CGameObject | 0) {
        // lParam as a number, for every message but WM_WORLD_NOTIFY (highUint16 of the object there gives 0, unused).
        const lParamNum = lParam as number;
        // The mouse y passed to the click handlers: the original pushes a dword whose low 16 bits are hi16(lParam).
        // Divergence: its high 16 bits come from the caller's stack and cannot be reproduced; 0 is used. The callees
        // read only the low word.
        const mouseY = highUint16(lParamNum);

        dflt: {
            if (msg === WM_ACTIVATEAPP) {
                this.isActive = wParam;
                break dflt;
            }
            if (msg === WM_CREATE) {
                break dflt;
            }
            if (msg === WM_SETCURSOR) {
                SetCursor(this.cursorHandle(this.cursorIndex));
                return 1;
            }
            if (msg === WM_TIMER) {
                onTimerMessage(this, hwnd);
                break dflt;
            }
            if (msg === WM_CHAR || msg === WM_DEADCHAR) {
                if (this.isCharTranslationOn !== 0) {
                    wParam = translateCharCode(wParam);
                }
                onCharMessage(this, wParam, lParamNum);
                break dflt;
            }
            if (msg === WM_KEYDOWN) {
                onKeyDownMessage(this, hwnd, wParam, lParamNum);
                break dflt;
            }
            if (msg === WM_LBUTTONDOWN) {
                onLButtonDownMessage(this, hwnd, lParamNum, mouseY);
                break dflt;
            }
            if (msg === WM_LBUTTONUP) {
                onLButtonUpMessage(this, wParam, lParamNum, mouseY);
                break dflt;
            }
            if (msg === WM_RBUTTONDOWN) {
                if (this.infoWindow !== 0) {
                    break dflt;
                }
                if (this.isInGame === 0) {
                    break dflt;
                }
                const gameScreen = this.gameScreen;
                if (gameScreen) {
                    gameScreen.onRightButtonDown(lParamNum, mouseY);
                }
                break dflt;
            }
            if (msg === WM_MOUSEMOVE) {
                onMouseMoveMessage(this, lParamNum, mouseY);
                break dflt;
            }
            if (msg === WM_WORLD_NOTIFY) {
                if (this.isInGame === 0) {
                    break dflt;
                }
                const gameScreen = this.gameScreen;
                if (gameScreen) {
                    gameScreen.handleObjectNotification(wParam, lParam as CGameObject | 0);
                }
                break dflt;
            }
            if (msg === WM_DESTROY) {
                G.mainWindow = 0;
                G.cdAudio.stop();
                sound.loadSoundSlots(this, sound.SOUND_SET.RELEASE);
                PostQuitMessage(0);
                break dflt;
            }
            if (msg === MCIWNDM_NOTIFYMODE) {                // from the video window
                onVideoNotifyMessage(this, hwnd, lParamNum);
                break dflt;
            }
            if (msg === MM_MCINOTIFY) {                      // from the CD audio device
                if (wParam !== MCI_NOTIFY_SUCCESSFUL) {
                    break dflt;
                }
                G.cdAudio.setMusicMode(MUSIC_MODE.MENU, 1);
                break dflt;
            }
        }
        return DefWindowProcA(hwnd, msg, wParam, lParam);
    }

    /** Loads all sound slots from a name table (mode 1 or other) or releases them (mode 2). */
    loadSoundSlots(mode: number) { sound.loadSoundSlots(this, mode); }

    // Original: sub_41d3e0 at 0x41d3e0
    /**
     * Opens an info window for kinds 2/3 and appends the message to the game screen log.
     *
     * Kinds 2/3 (game lost / won) open the info window (if none is open) and fill up to 10 lines from text.
     */
    showGameMessage(kind: number, text: CText | 0, position: number) {
        const lineBuf = new Uint8Array(0x100);
        if ((kind === MESSAGE_KIND.DEFEAT || kind === MESSAGE_KIND.VICTORY) && this.infoWindow === 0) {
            if (kind === MESSAGE_KIND.VICTORY) {
                this.hasWon = 1;
            } else {
                this.hasWon = 0;
            }
            this.gameEndMessage = " ";
            const newWindow = new CInfoWindow();
            const str = G.stringTable.getString(TEXT_GROUP.APP, 0x25);   // "Game Over!"
            const infoWin = newWindow.initInfoWindow(str, 1);
            this.infoWindow = infoWin;
            if (infoWin.openWindow() === 0) {
                const failedWindow = this.infoWindow;
                if (failedWindow) {
                    failedWindow.destroyInfoWindow();
                    crtOperatorDelete(this.infoWindow);
                }
                this.infoWindow = 0;
            } else {
                let textOff = 0;                             // byte offset into text
                let lineNo = 0;
                if (cbyte(text, 0) !== 0) {
                    for (;;) {
                        lineBuf[0] = 0;
                        // text is a string (e.g. a string-table entry) or a byte view (a caller's buffer)
                        const src = cadd(text, textOff);
                        const n = copyTextLine(lineBuf, src);
                        textOff = (textOff + n) | 0;
                        if (cbyte(text, textOff) === 0xa) {
                            textOff = (textOff + 1) | 0;
                        }
                        if (strlen(lineBuf) !== 0) {
                            (this.infoWindow as CInfoWindow).setBodyLine(int16(lineNo), lineBuf);
                        }
                        lineNo = (lineNo + 1) & 0xffff;
                        if (lineNo >= 0xa) {
                            break;
                        }
                        if (cbyte(text, textOff) === 0) {
                            break;
                        }
                    }
                }
                if (this.hasWon !== 0 && G.selectedScenario === SCENARIO.FINAL_EPISODE && (this.world as CWorld).isInNetworkGame() === 0) {
                    this.infoWindowMode = INFO_WINDOW_MODE.FINAL_VIDEO;
                } else {
                    this.infoWindowMode = INFO_WINDOW_MODE.GAME_OVER;
                }
            }
        }
        const gameScreen = this.gameScreen;
        if (gameScreen) {
            gameScreen.addMessage(kind, text, position);
        }
    }

    /** Plays a sound slot (nothing when sound is off or the sound volume is 0). */
    playSound(slotIndex: number, loop: number) { sound.playSound(this, slotIndex, loop); }

    // Original: sub_41e970 at 0x41e970
    /** Records the cursor index (CURSOR) and shows that cursor. */
    setCursor(cursorIndex: number) {
        this.cursorIndex = cursorIndex | 0;
        SetCursor(this.cursorHandle(cursorIndex));
    }

    // The cursor handle of a CURSOR index; an index past EXTORT gives the arrow. (Inlined in setCursor and in
    // windowProc's WM_SETCURSOR in the original; every index passed is an integer.)
    cursorHandle(cursorIndex: number) {
        if (cursorIndex > CURSOR.EXTORT) {
            return this.arrowCursor;
        }
        switch (cursorIndex) {
            case CURSOR.ARROW:
                return this.arrowCursor;
            case CURSOR.GOTO:
                return this.gotoCursor;
            case CURSOR.ATTACK:
                return this.attackCursor;
            default:                                // CURSOR.EXTORT
                return this.protectCursor;
        }
    }

    /** Applies a volume level to every sound slot. */
    setSoundVolume(level: number) { sound.setSoundVolume(this, level); }

    // Original: sub_41ea00 at 0x41ea00
    /** Deletes the current info window and stores the new one and its mode (INFO_WINDOW_MODE). */
    replaceInfoWindow(infoWindow: CInfoWindow | 0, mode: number) {
        const oldWindow = this.infoWindow;
        if (oldWindow) {
            oldWindow.destroyInfoWindow();
            crtOperatorDelete(this.infoWindow);
            this.infoWindow = 0;
        }
        this.infoWindow = infoWindow;
        this.infoWindowMode = mode | 0;
    }

    // Original: sub_41ea50 at 0x41ea50
    /**
     * Flips the primary surface (not while the video plays).
     *
     * The original also restores the surface on DDERR_SURFACELOST and retries while DDERR_WASSTILLDRAWING; the host's
     * flip never fails, so that loop is not ported.
     */
    flipPrimarySurface() {
        if (this.videoPlayer !== 0) {
            return;
        }
        (this.primarySurface as Surface).flip(0, 0);
    }

    /** Stops a sound slot and rewinds it to position 0. */
    stopSound(slotIndex: number) { sound.stopSound(this, slotIndex); }

    // Original: sub_43dd70 at 0x43dd70
    /** Returns the game-won flag. */
    isGameWon() {
        return this.hasWon;
    }

    // Original: sub_43ddd0 at 0x43ddd0
    /** Returns the game-end message text buffer. */
    getGameEndText() {
        return this.gameEndMessage;
    }

    // Original: sub_419100 at 0x419100
    /** Returns the list of games the player was kicked from. */
    getKickedGames() {
        return this.kickedGames;
    }

    // Original: sub_419120 at 0x419120
    /** Returns the sorted list of announced games. */
    getGameList() {
        return this.gameList;
    }

    // Original: sub_419160 at 0x419160
    /** Returns the CCListCommunication object. */
    getListCommunication() {
        return this.listCommunication;
    }

    // Original: sub_41c916 at 0x41c916
    /**
     * Returns nonzero when a server comm should be used (joined flag or configured host string).
     *
     * Returns 0 when the low word of G.versionAndUnlicensedFlag is set; otherwise joinViaServer if a join is pending,
     * else 1 when the configured host address is non-empty. CAppConfig.hostAddress is only ever "" (in the original
     * too: only its constructor writes it), so the answer is 1 only for a join through joinViaServer (a game of the
     * next, even version: joinNetSession); the hosting branches behind this test (hostNetSession, CNewGameScreen's
     * buildGameAnnounceWithHost) cannot run.
     */
    shouldUseServerComm() {
        if (uint16(G.versionAndUnlicensedFlag) !== 0) {
            return 0;
        }
        if (this.isJoinPending !== 0) {
            return this.joinViaServer;
        }
        const hostAddress = this.config.getHostAddress();
        if (cbyte(hostAddress, 0) !== 0) {
            return 1;
        }
        return 0;
    }

    // Original: sub_41ef30 at 0x41ef30
    /** Returns 1 once the list server has answered (the link's connected flag, set by a 0x79 reply), else 0. */
    isListServerConnected() {
        return this.listServerLink.isConnected();
    }

    // Original: sub_426a50 at 0x426a50
    /** Returns the embedded list-server link (CListServerLink: the reliable send queue to the list server). */
    getListServerLink() {
        return this.listServerLink;
    }

    // Original: sub_436c30 at 0x436c30
    /** Returns the sorted list of game servers. */
    getServerList() {
        return this.serverList;
    }

    // Original: sub_43e540 at 0x43e540
    /** Returns the flag that is set while the in-game screen is running. */
    isGameScreenActive() {
        return this.isInGame;
    }

    // Original: sub_43e560 at 0x43e560
    /** Returns the last WM_ACTIVATEAPP wParam. */
    isAppActive() {
        return this.isActive;
    }

}

