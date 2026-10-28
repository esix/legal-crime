// The application object: owns the display, the sound system, the main window and its message handler, the fonts and
// cursors, the menu/game screens, sound effects, settings (CAppConfig) and the network session startup.
// Embedded sub-objects (config, stats, lists, sound slots) are nested objects created by the layout initializer.
// Original: size 0x10844, no vtable.
//
// The one instance is G.app, created by WinMain (host/winmain.ts) with new CApp().initApp(); initWindowAndDisplay
// then makes the window, fonts and display, starts the intro video (or a network game from the command line) and
// sets window timer 1. From then on everything happens in windowProc, which mainWindowProc (app.ts) forwards to:
//   WM_TIMER (one frame): CWorld.runSchedulerTick when a world exists, network packets; then, while the app is
//     active, CGameScreen.runFrame (or the switch to the game-end screen, below) or, outside a game, each open menu
//     screen's draw method (the start-net screen is polled instead), followed by the info window and the flip
//     (flipPrimarySurface); in every case retuneFrameTimer, which adapts the timer period and the scheduler's time
//     budget.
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
// Game start: CApp creates the CWorld (initWorldC for a single-player episode, initWorld / initWorldB for a network
// game) and registers onWorldLoadNotify. When the world signals NOTIFY.WORLD_LOADED, createGameScreen switches the
// callback to forwardWorldNotify, creates the CGameScreen and, when hosting, issues a CStartGameControl. The
// WM_TIMER handler polls for the game's end (started, isGameRunning() 0, no info window open); it then tears the
// session down and opens the CGameEndScreen.
// Where the parts live: windowProc stays here and hands the larger messages to application/windowMessages.ts
// (with retuneFrameTimer); application/sound.ts has the sound slots, gameSession.ts the world callbacks,
// createGameScreen and teardownGameSession, netSession.ts the network game startup, listServer.ts the lobby
// connection and menuScreens.ts the handle*Click functions and pollStartNetScreen.
// <imports>
import { AudioSystem } from "../host/audio.ts";
import { createDisplay } from "../host/display.ts";
import { createFont, textWidth } from "../host/draw.ts";
import { MCIWNDM_NOTIFYMODE } from "../host/mm.ts";
import { WM_ACTIVATEAPP, WM_CHAR, WM_CREATE, WM_DESTROY, WM_KEYDOWN, WM_LBUTTONDOWN, WM_LBUTTONUP, WM_MOUSEMOVE, WM_RBUTTONDOWN, WM_SETCURSOR, WM_TIMER } from "../host/msgqueue.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cadd, cbyte, highUint16, idiv32, int16, ugt, uint16 } from "../runtime/mem.ts";
import { CreateWindowExA, DefWindowProcA, GetStockObject, GetSystemMetrics, LoadCursorA, LoadIconA, PostMessageA, PostQuitMessage, RegisterClassA, SetCursor, SetTimer, ShowWindow, Sleep, UpdateWindow } from "../runtime/win32.ts";
import { mainWindowProc, shutdownAppWindow } from "./app.ts";
import { createGameScreen } from "./application/gameSession.ts";
import { startNetworkFromCommandLine } from "./application/netSession.ts";
import { SOUND_SLOT_COUNT, loadSoundSlots, playSound, setSoundVolume, stopSound } from "./application/sound.ts";
import { onCharMessage, onKeyDownMessage, onLButtonDownMessage, onLButtonUpMessage, onMouseMoveMessage, onTimerMessage, onVideoNotifyMessage, TIMER_MS_PER_SECOND } from "./application/windowMessages.ts";
import { CCDAudio, CCListCommunication, CCreditsScreen, CGameEndScreen, CGameScreen, CInfoWindow, CJoinGameScreen, CLicenceScreen, CMainMenuScreen, CNewGameScreen, CONFIG_FILE_PATH, CPreferencesScreen, CScenarioScreen, CStartNetScreen, CVideoPlayer, CWorld, destroySoundSlotArray, MUSIC_MODE, WndClass } from "./classes.ts";
import { crtOperatorDelete, crtVecCtor, strlen } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { MESSAGE_KIND, NOTIFY } from "./ids.ts";
import { copyTextLineAlt, drawShadowedTextAligned, translateCharCode } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { ALIGNED_TEXT_COLOR, FONT } from "./textStyle.ts";
import { emptyAppConfigDtor } from "./trivial.ts";
import type { CText, Font } from "../host/draw.ts";
import type { Display, Surface } from "../host/display.ts";
import type { CursorHandle, HostModule, Hwnd } from "../host/state.ts";
// </imports>
import type { CAppConfig, CAppStats, CGameList, CGameObject, CKickedGameList, CListServerLink, CLobbyPlayerList, CServerList, CSoundSlot, CTextWidget, GameCommunication } from "./classes.ts";

// Window message carrying a CWorld notification (NOTIFY code, object) to windowProc; posted by forwardWorldNotify.
const WM_WORLD_NOTIFY = 0x3e9;
// Messages windowProc handles that host/ does not name (winuser.h, mmsystem.h).
const WM_DEADCHAR = 0x103;
const MM_MCINOTIFY = 0x3b9;
// Window-class and window setup values (winuser.h, wingdi.h). TODO(r13): move to the shared Windows SDK constant
// module.
const CS_VREDRAW_HREDRAW = 3;                 // CS_VREDRAW | CS_HREDRAW
const BLACK_BRUSH = 4;
const WS_POPUP = 0x80000000;
const SM_CXSCREEN = 0;
const SM_CYSCREEN = 1;
// MM_MCINOTIFY's wParam when the CD track played to its end.
const MCI_NOTIFY_SUCCESSFUL = 1;

/** CApp.cursorIndex and the argument of setCursor: the mouse cursor shown. An index past PROTECT shows ARROW. */
export const CURSOR = {
    ARROW: 0,
    /** A move command is armed. */
    GOTO: 1,
    /** An attack command is armed. */
    ATTACK: 2,
    /** A protect (patrol / guard) command is armed. */
    PROTECT: 3,
};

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
    // Fields in layout order (runtime/layouts.ts "CApp", 0x10844 bytes in the original).
    declare display: Display | 0;
    declare primarySurface: Surface | 0;
    declare backBuffer: Surface | 0;
    declare isActive: number;
    declare arrowCursor: CursorHandle | 0;         // cursor handles (LoadCursorA)
    declare gotoCursor: CursorHandle | 0;
    declare attackCursor: CursorHandle | 0;
    declare protectCursor: CursorHandle | 0;
    declare cursorIndex: number;
    declare mainMenu: CMainMenuScreen | 0;
    declare creditsScreen: CCreditsScreen | 0;
    declare preferencesScreen: CPreferencesScreen | 0;
    declare newGameScreen: CNewGameScreen | 0;
    declare joinGameScreen: CJoinGameScreen | 0;
    declare startNetScreen: CStartNetScreen | 0;
    declare gameEndScreen: CGameEndScreen | 0;
    declare scenarioScreen: CScenarioScreen | 0;
    declare videoPlayer: CVideoPlayer | 0;
    declare isInGame: number;
    declare gameScreen: CGameScreen | 0;
    declare font14: Font | 0;
    declare font16: Font | 0;
    declare font24Bold: Font | 0;
    declare font16Bold: Font | 0;
    declare font28Bold: Font | 0;
    declare listCommunication: CCListCommunication | 0;
    declare gameList: CGameList;
    declare lastHousekeepingTick: number;
    declare hostAddress: string;
    declare hostPort: number;
    declare isJoinPending: number;
    declare joinViaServer: number;
    declare joinRetryCount: number;
    declare gameComm: GameCommunication | 0;
    declare audio: AudioSystem | 0;
    declare soundSlots: CSoundSlot[];
    declare config: CAppConfig;
    declare focusedWidget: CTextWidget | 0;
    declare world: CWorld | 0;
    declare isHost: number;
    declare hasGameStarted: number;
    declare infoWindow: CInfoWindow | 0;
    declare infoWindowMode: number;                 // INFO_WINDOW_MODE
    declare gameEndMessage: string;
    declare hasWon: number;
    declare schedulerStepMs: number;
    declare avgFrameMs: number;
    declare timerPeriodMs: number;
    declare schedulerTimeSum: number;
    declare frameTimeSum: number;
    declare lastSyncPhase: number;
    declare syncPhaseSamples: number;
    declare frameSamples: number;
    declare licenceScreen: CLicenceScreen | 0;
    declare stats: CAppStats;
    declare soundVolume: number;
    declare musicVolume: number;
    declare listServerLink: CListServerLink;
    declare lastAnnounceTick: number;
    declare isCharTranslationOn: number;
    declare serverList: CServerList;
    declare playerList: CLobbyPlayerList;
    declare kickedGames: CKickedGameList;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4072c0 at 0x4072c0
    /** Stores the focused text widget pointer and returns it. */
    setFocusedWidget(widget: CTextWidget | 0) {
        this.focusedWidget = widget;
        return widget;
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
            return idiv32(TIMER_MS_PER_SECOND, periodMs, 0x408da2);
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
        return this.stats.resetStats();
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
    // CWorld notification callback, registered while a world loads. On NOTIFY.WORLD_LOADED it creates the game screen.
    /** World callback: on NOTIFY.WORLD_LOADED creates the game screen. */
    onWorldLoadNotify(unused1: CGameObject | 0, code: number) {
        if ((code & 0xffff) === NOTIFY.WORLD_LOADED) {
            createGameScreen(this);
        }
        return; // the original returns no value here
    }

    // Original: sub_419310 at 0x419310
    // CWorld notification callback used once the game screen exists. Unless the low word of code is
    // NOTIFY.SELECTION_REMOVED, posts WM_WORLD_NOTIFY to the main window with wParam = (int16)code sign-extended and
    // lParam = value.
    // Returns a 16-bit value.
    /** World callback: posts WM_WORLD_NOTIFY (code, value) to the main window unless code is SELECTION_REMOVED. */
    forwardWorldNotify(value: CGameObject | 0, code: number) {
        const code16 = code & 0xffff;
        if (code16 !== NOTIFY.SELECTION_REMOVED) {
            const postResult = PostMessageA(G.mainWindow, WM_WORLD_NOTIFY, (code16 << 16) >> 16, value);
            // UNVERIFIED: on this path the original returns the low word of PostMessageA's result (no caller uses it).
            return postResult & 0xffff;
        }
        return code16;
    }

    // Original: sub_419337 at 0x419337
    /** CApp constructor: builds embedded sub-objects and zeroes the fields; returns this. */
    initApp(): this {
        this.gameList.initSortedList();
        // SOUND_SLOT_COUNT CSoundSlot, stride 0x108, ctor sub_408550, no dtor.
        crtVecCtor(this.soundSlots, 0x108, SOUND_SLOT_COUNT, (slot: CSoundSlot) => slot.initSoundSlot(), 0);
        this.config.initAppConfig();
        this.stats.initStats();
        this.listServerLink.initPacketQueue();
        this.serverList.initSortedList();
        this.playerList.initObjList();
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
        this.schedulerStepMs = 0x64;
        this.timerPeriodMs = 0x7e;
        this.syncPhaseSamples = 0;
        this.frameSamples = 0;
        this.schedulerTimeSum = 0;
        this.frameTimeSum = 0;
        this.lastSyncPhase = -1;
        this.avgFrameMs = 0x32;
        this.licenceScreen = 0;
        this.hasWon = 0;
        const defaultVolume = 0xa;
        this.soundVolume = defaultVolume;
        this.musicVolume = defaultVolume;
        this.lastAnnounceTick = -10000;
        this.hostPort = 0x2a08;
        this.isCharTranslationOn = 0;
        return this;
    }

    // Original: sub_4194f5 at 0x4194f5
    // Called before operator delete.
    /** CApp destructor: deletes screens, world, comm, fonts and sub-objects; clears the surface fields. */
    destroyApp() {
        if (this.infoWindow) {
            this.infoWindow.releaseSurface();
            crtOperatorDelete(this.infoWindow);
            this.infoWindow = 0;
        }
        if (this.listCommunication) {
            this.listCommunication.stop();
            if (this.listCommunication) {
                this.listCommunication.destroyListCommunication();
                crtOperatorDelete(this.listCommunication);
            }
            this.listCommunication = 0;
        }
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
                this.mainMenu.releaseSurfaces();
                crtOperatorDelete(this.mainMenu);
                this.mainMenu = 0;
            }
            if (this.creditsScreen) {
                this.creditsScreen.releaseSurfaces();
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
        this.playerList.destroyObjList();
        this.serverList.destroySortedList();
        this.listServerLink.destroyPacketQueue();
        // CAppConfig's destructor is empty
        emptyAppConfigDtor();
        destroySoundSlotArray(this.soundSlots);
        return this.gameList.destroySortedList();
    }

    // Original: sub_419c00 at 0x419c00
    // Clears the back buffer to black; if present, optionally draws message centred, flips, clears
    // again and optionally sleeps 1 s.
    /** Clears the back buffer; optionally draws a centred message, flips and sleeps 1 s. */
    clearScreen(present: number, message: CText | 0, pause: number) {
        let surface = this.backBuffer;
        let res = (surface as Surface).fill(0, 0);
        if (present === 0) {
            return res;
        }
        if (message) {
            const font = G.app.getFont(FONT.ARIAL24_BOLD);
            const textW = textWidth(font, message, strlen(message));
            const boxW = (textW + 0xa) | 0;
            const half = (textW - (textW >> 31)) >> 1;
            const textX = 0x190 - half;
            drawShadowedTextAligned(surface, message, textX, 0x122, boxW, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
        }
        this.flipPrimarySurface();
        res = (this.backBuffer as Surface).fill(0, 0);
        if (pause === 0) {
            return res;
        }
        return Sleep(0x3e8);
    }

    // Original: sub_419f10 at 0x419f10
    // Second-phase init, after the constructor: cursors, config load, CD audio, window class + window, five fonts,
    // the display (primary surface + back buffer), then either the network start
    // or the "Welcome.avi" player (CVideoPlayer), and the frame timer.
    /** Second-phase init: cursors, config, window, fonts, display, then intro or net start. */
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
        wndClass.style = CS_VREDRAW_HREDRAW;
        wndClass.lpfnWndProc = mainWindowProc;                  // lpfnWndProc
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
        const hwnd = CreateWindowExA(0, "Legal Crime", "«Чикаго, 1932: Дон Капоне»", WS_POPUP, 0, 0, screenW, screenH, 0, 0, hInstance, 0);
        if (!hwnd) {
            appendErrorLog("Window creation failed!", 0x397);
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
        this.display = createDisplay(800, 600);
        this.primarySurface = this.display.primary;
        this.backBuffer = this.display.back;
        this.clearScreen(1, 0, 0);
        const loadingMsg = G.stringTable.getString(TEXT_GROUP.APP, 0);   // "Initializing screen. Please, wait!"
        this.clearScreen(1, loadingMsg, 0);
        if (launchNetwork !== 0) {
            if (startNetworkFromCommandLine(this, hostAddress) === 0) {
                appendErrorLog("KALI starting failed!", 0x46d);
                return shutdownAppWindow(hwnd);
            }
        } else {
            const videoWin = new CVideoPlayer().initVideoPlayer("Welcome.avi");
            this.videoPlayer = videoWin;
            if (!(videoWin && videoWin.openVideoWindow(hwnd, hInstance) !== 0)) {
                appendErrorLog("Out of memory while allocation memory to video display!", 0x4a3);
                return shutdownAppWindow(hwnd);
            }
        }
        if (SetTimer(hwnd, 1, this.timerPeriodMs, 0) === 0) {
            appendErrorLog("Flipping timer setting failed!", 0x4b9);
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
    /** Returns font 0..4 (they exist from initWindowAndDisplay on); out-of-range indices give font 1. */
    getFont(fontIndex: number): Font {
        if (ugt(fontIndex, 4)) {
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
    /** Main window procedure: timer ticks, input, screen dispatch and app messages. */
    // lParam is a number, except for WM_WORLD_NOTIFY (posted by forwardWorldNotify), where it is a CGameObject.
    // The larger message blocks are handlers in application/windowMessages.ts (onTimerMessage, onKeyDownMessage, ...).
    windowProc(hwnd: Hwnd, msg: number, wParam: number, lParam: any) {
        let keyCode = wParam;
        // The mouse y passed to the click handlers: the original pushes a dword whose low 16 bits are hi16(lParam).
        // UNVERIFIED: its high 16 bits come from the caller's stack and cannot be reproduced; 0 is used. The callees
        // read only the low word.
        const mouseY = highUint16(lParam);

        dflt: {
            if (msg === WM_ACTIVATEAPP) {
                this.isActive = keyCode;
                break dflt;
            }
            if (msg === WM_CREATE) {
                break dflt;
            }
            if (msg === WM_SETCURSOR) {
                const cursor = this.cursorIndex;
                if (ugt(cursor, CURSOR.PROTECT)) {
                    SetCursor(this.arrowCursor);
                    return 1;
                }
                switch (cursor) {
                    case CURSOR.ARROW:
                        SetCursor(this.arrowCursor);
                        break;
                    case CURSOR.GOTO:
                        SetCursor(this.gotoCursor);
                        break;
                    case CURSOR.ATTACK:
                        SetCursor(this.attackCursor);
                        break;
                    case CURSOR.PROTECT:
                        SetCursor(this.protectCursor);
                        break;
                }
                return 1;
            }
            if (msg === WM_TIMER) {
                onTimerMessage(this, hwnd);
                break dflt;
            }
            if (msg === WM_CHAR || msg === WM_DEADCHAR) {
                if (this.isCharTranslationOn !== 0) {
                    keyCode = translateCharCode(keyCode);
                }
                onCharMessage(this, keyCode, lParam);
                break dflt;
            }
            if (msg === WM_KEYDOWN) {
                onKeyDownMessage(this, hwnd, keyCode, lParam);
                break dflt;
            }
            if (msg === WM_LBUTTONDOWN) {
                onLButtonDownMessage(this, hwnd, lParam, mouseY);
                break dflt;
            }
            if (msg === WM_LBUTTONUP) {
                onLButtonUpMessage(this, keyCode, lParam, mouseY);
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
                    gameScreen.onRightButtonDown(lParam, mouseY);
                }
                break dflt;
            }
            if (msg === WM_MOUSEMOVE) {
                onMouseMoveMessage(this, lParam, mouseY);
                break dflt;
            }
            if (msg === WM_WORLD_NOTIFY) {
                if (this.isInGame === 0) {
                    break dflt;
                }
                const gameScreen = this.gameScreen;
                if (gameScreen) {
                    gameScreen.handleObjectNotification(keyCode, lParam);
                }
                break dflt;
            }
            if (msg === WM_DESTROY) {
                G.mainWindow = 0;
                CCDAudio.prototype.stop.call(G.cdAudio);
                loadSoundSlots(this, 2);
                PostQuitMessage(0);
                break dflt;
            }
            if (msg === MCIWNDM_NOTIFYMODE) {                // from the video window
                onVideoNotifyMessage(this, hwnd, lParam);
                break dflt;
            }
            if (msg === MM_MCINOTIFY) {                      // from the CD audio device
                if (keyCode !== MCI_NOTIFY_SUCCESSFUL) {
                    break dflt;
                }
                G.cdAudio.setMusicMode(MUSIC_MODE.MENU, 1);
                break dflt;
            }
        }
        return DefWindowProcA(hwnd, msg, keyCode, lParam);
    }

    /** Loads all sound slots from a name table (mode 1 or other) or releases them (mode 2). */
    loadSoundSlots(mode: number) { return loadSoundSlots(this, mode); }

    // Original: sub_41d3e0 at 0x41d3e0
    // Kinds 2/3 (game lost / won) open the info window (if none is open) and fill up to 10 lines from text.
    /** Opens an info window for kinds 2/3 and appends the message to the game screen log. */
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
            if (infoWin) {
                if (infoWin.openInfoWindow() === 0) {
                    const failedWindow = this.infoWindow;
                    if (failedWindow) {
                        failedWindow.releaseSurface();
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
                            const n = copyTextLineAlt(lineBuf, src);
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
                    if (this.hasWon !== 0 && G.selectedScenario === SCENARIO.FINAL_EPISODE && (this.world as CWorld).isCommandRelayEnabled() === 0) {
                        this.infoWindowMode = INFO_WINDOW_MODE.FINAL_VIDEO;
                    } else {
                        this.infoWindowMode = INFO_WINDOW_MODE.GAME_OVER;
                    }
                }
            }
        }
        const gameScreen = this.gameScreen;
        if (gameScreen) {
            return gameScreen.addMessage(kind, text, position);
        }
        return gameScreen;
    }

    /** Plays a sound slot (nothing when sound is off or the sound volume is 0). */
    playSound(slotIndex: number, loop: number) { return playSound(this, slotIndex, loop); }

    // Original: sub_41e970 at 0x41e970
    // Returns SetCursor's result.
    /** Records the cursor index (CURSOR) and shows that cursor. */
    setCursor(cursorIndex: number) {
        this.cursorIndex = cursorIndex | 0;
        if (ugt(cursorIndex, CURSOR.PROTECT)) {
            return SetCursor(this.arrowCursor);
        }
        switch (cursorIndex) {
            case CURSOR.ARROW:
                return SetCursor(this.arrowCursor);
            case CURSOR.GOTO:
                return SetCursor(this.gotoCursor);
            case CURSOR.ATTACK:
                return SetCursor(this.attackCursor);
            case CURSOR.PROTECT:
                return SetCursor(this.protectCursor);
        }
    }

    /** Applies a volume level to every sound slot. */
    setSoundVolume(level: number) { return setSoundVolume(this, level); }

    // Original: sub_41ea00 at 0x41ea00
    /** Deletes the current info window and stores the new one and its mode (INFO_WINDOW_MODE); returns mode. */
    replaceInfoWindow(infoWindow: CInfoWindow | 0, mode: number) {
        const oldWindow = this.infoWindow;
        if (oldWindow) {
            oldWindow.releaseSurface();
            crtOperatorDelete(this.infoWindow);
            this.infoWindow = 0;
        }
        this.infoWindow = infoWindow;
        this.infoWindowMode = mode | 0;
        return mode;
    }

    // Original: sub_41ea50 at 0x41ea50
    // Restores the surface on DDERR_SURFACELOST and retries while DDERR_WASSTILLDRAWING.
    /** Flips the primary surface, restoring on surface loss and retrying while still drawing. */
    flipPrimarySurface() {
        if (this.videoPlayer !== 0) {
            return this;
        }
        let hr;
        hr = (this.primarySurface as Surface).flip(0, 0);
        return hr;
    }

    /** Stops a sound slot and rewinds it to position 0. */
    stopSound(slotIndex: number) { return stopSound(this, slotIndex); }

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
    // Returns 0 when the low word of G.versionAndUnlicensedFlag is set; otherwise joinViaServer if a join is pending, else 1
    // when the configured host address is non-empty.
    /** Returns nonzero when a server comm should be used (joined flag or configured host string). */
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

