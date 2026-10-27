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
//     (handle*Click for clicks), in a game to CGameScreen. windowProc handles some keys itself: F1..F8
//     (CVoiceMessageCommand), Ctrl / Shift + PageUp, PageDown, End, Home (sound / music volume), Esc, Scroll Lock.
//   WM_WORLD_NOTIFY (0x3e9): a CWorld notification (posted by forwardWorldNotify), passed to CGameScreen.handleObjectNotification
//     while isInGame is set.
// Screens: one field per screen, 0 = not open. The handle*Click and poll methods open the next screen and delete
// the old one; teardownGameSession deletes the game, new-game and join-game screens, the world and (unless kept)
// the comm object.
// Game start: CApp creates the CWorld (initWorldC for a single-player episode, initWorld / initWorldB for a network
// game) and registers onWorldLoadNotify. When the world signals NOTIFY.WORLD_LOADED, createGameScreen switches the
// callback to forwardWorldNotify, creates the CGameScreen and, when hosting, issues a CStartGameControl. The
// WM_TIMER handler polls for the game's end (started, isGameRunning() 0, no info window open); it then tears the
// session down and opens the CGameEndScreen.
// <imports>
import { AudioSystem } from "../host/audio.ts";
import { createDisplay } from "../host/display.ts";
import { createFont, textWidth } from "../host/draw.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { byteN, cadd, cbyte, highUint16, idiv32, int16, int8, setByteN, ugt, uint16, ule } from "../runtime/mem.ts";
import { CreateWindowExA, DefWindowProcA, GetKeyState, GetStockObject, GetSystemMetrics, KillTimer, LoadCursorA, LoadIconA, PostMessageA, PostQuitMessage, RegisterClassA, SetCursor, SetTimer, ShowWindow, Sleep, UpdateWindow } from "../runtime/win32.ts";
import { mainWindowProc, setCdMusicMode, shutdownAppWindow } from "./app.ts";
import { createGameScreen, onWorldLoadNotify, teardownGameSession } from "./application/gameSession.ts";
import { dispatchListCommPackets } from "./application/listServer.ts";
import { handleCreditsClick, handleGameEndScreenClick, handleGameScreenClick, handleJoinScreenClick, handleLicenceScreenClick, handleMainMenuClick, handleNewGameScreenClick, handlePreferencesScreenClick, handleScenarioScreenClick, pollStartNetScreen } from "./application/menuScreens.ts";
import { processCommPackets, startNetworkFromCommandLine, tryJoinByAddress } from "./application/netSession.ts";
import { loadSoundSlots, playSound, setSoundVolume, shutdownAudio, startAudio, stopSound } from "./application/sound.ts";
import { CCDAudio, CCListCommunication, CCreditsScreen, CGameEndScreen, CGameScreen, CInfoWindow, CJoinGameScreen, CLicenceScreen, CMainMenuScreen, CNewGameScreen, CPacket, CPreferencesScreen, CScenarioScreen, CStartNetScreen, CVideoPlayer, CVoiceMessageCommand, CWorld, destroySoundSlotArray, prepareStartNetScreen, WndClass } from "./classes.ts";
import { cString, crtOperatorDelete, ctypeFlags, crtVecCtor, strlen } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { MESSAGE_KIND, NOTIFY } from "./ids.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { copyTextLineAlt, drawShadowedTextAligned, translateCharCode } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { emptyAppConfigDtor, emptyProcedure } from "./trivial.ts";
import type { CText, Font } from "../host/draw.ts";
import type { Display, Surface } from "../host/display.ts";
import type { CursorHandle, Hwnd } from "../host/state.ts";
// </imports>
import type { CAppConfig, CAppStats, CGameList, CGameObject, CKickedGameList, CListServerLink, CLobbyPlayerList, CServerList, CSoundSlot, CTextWidget, GameCommunication } from "./classes.ts";

// Window message carrying a CWorld notification (NOTIFY code, object) to windowProc; posted by forwardWorldNotify.
const WM_WORLD_NOTIFY = 0x3e9;
// The settings file.
const CONFIG_FILE_PATH = "Capone.config";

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
    declare infoWindowMode: number;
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
    declare packetQueue: CListServerLink;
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
    /** Returns 1011 / frame-timer period, or 10 when the period is not positive. */
    getTicksPerSecond() {
        const periodMs = this.timerPeriodMs;
        if (periodMs > 0) {
            return idiv32(0x3f3, periodMs, 0x408da2);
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
        const cf = (this.infoWindow === 0) ? 1 : 0;
        return ((-cf) + 1) | 0;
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
        // 0xcd CSoundSlot, stride 0x108, ctor sub_408550, no dtor.
        crtVecCtor(this.soundSlots, 0x108, 0xcd, (slot: CSoundSlot) => slot.initSoundSlot(), 0);
        this.config.initAppConfig();
        this.stats.initStats();
        this.packetQueue.initPacketQueue();
        this.serverList.initSortedList();
        this.playerList.initObjList();
        this.kickedGames.initKickedGameList();
        this.display = 0;
        this.primarySurface = 0;
        this.backBuffer = 0;
        const zeroVal = 0;
        this.isActive = zeroVal;
        this.arrowCursor = zeroVal;
        this.gotoCursor = zeroVal;
        this.attackCursor = zeroVal;
        this.protectCursor = zeroVal;
        this.mainMenu = zeroVal;
        this.creditsScreen = zeroVal;
        this.preferencesScreen = zeroVal;
        this.newGameScreen = zeroVal;
        this.joinGameScreen = zeroVal;
        this.startNetScreen = zeroVal;
        this.gameEndScreen = zeroVal;
        this.scenarioScreen = zeroVal;
        this.isInGame = zeroVal;
        this.gameScreen = zeroVal;
        this.videoPlayer = zeroVal;
        this.font14 = zeroVal;
        this.font16 = zeroVal;
        this.font24Bold = zeroVal;
        this.font16Bold = zeroVal;
        this.font28Bold = zeroVal;
        this.listCommunication = zeroVal;
        this.world = zeroVal;
        this.cursorIndex = zeroVal;
        this.audio = zeroVal;
        this.focusedWidget = zeroVal;
        this.hasGameStarted = zeroVal;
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
            if (this.infoWindow) {
                this.infoWindow.releaseSurface();
                crtOperatorDelete(this.infoWindow);
            }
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
            if (this.gameComm) {
                const comm = this.gameComm;
                comm.destroy(1);
            }
            this.gameComm = 0;
        }
        if (this.world) {
            if (this.world) {
                this.world.destroy();
                crtOperatorDelete(this.world);
            }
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
                if (this.scenarioScreen) {
                    this.scenarioScreen.destroyScenarioScreen();
                    crtOperatorDelete(this.scenarioScreen);
                }
                this.scenarioScreen = 0;
            }
            if (this.licenceScreen) {
                if (this.licenceScreen) {
                    this.licenceScreen.destroyLicenceScreen();
                    crtOperatorDelete(this.licenceScreen);
                }
                this.licenceScreen = 0;
            }
            if (this.mainMenu) {
                if (this.mainMenu) {
                    this.mainMenu.releaseSurfaces();
                    crtOperatorDelete(this.mainMenu);
                }
                this.mainMenu = 0;
            }
            if (this.creditsScreen) {
                if (this.creditsScreen) {
                    this.creditsScreen.releaseSurfaces();
                    crtOperatorDelete(this.creditsScreen);
                }
                this.creditsScreen = 0;
            }
            if (this.preferencesScreen) {
                if (this.preferencesScreen) {
                    this.preferencesScreen.destroyPreferencesScreen();
                    crtOperatorDelete(this.preferencesScreen);
                }
                this.preferencesScreen = 0;
            }
            if (this.newGameScreen) {
                if (this.newGameScreen) {
                    this.newGameScreen.destroyNewGameScreen();
                    crtOperatorDelete(this.newGameScreen);
                }
                this.newGameScreen = 0;
            }
            if (this.joinGameScreen) {
                if (this.joinGameScreen) {
                    this.joinGameScreen.destroyJoinGameScreen();
                    crtOperatorDelete(this.joinGameScreen);
                }
                this.joinGameScreen = 0;
            }
            if (this.startNetScreen) {
                if (this.startNetScreen) {
                    this.startNetScreen.destroyStartNetScreen();
                    crtOperatorDelete(this.startNetScreen);
                }
                this.startNetScreen = 0;
            }
            if (this.gameEndScreen) {
                if (this.gameEndScreen) {
                    this.gameEndScreen.destroyGameEndScreen();
                    crtOperatorDelete(this.gameEndScreen);
                }
                this.gameEndScreen = 0;
            }
            if (this.gameScreen) {
                if (this.gameScreen) {
                    this.gameScreen.destroyGameScreen();
                    crtOperatorDelete(this.gameScreen);
                }
                this.gameScreen = 0;
            }
            if (this.videoPlayer) {
                if (this.videoPlayer) {
                    this.videoPlayer.destroyVideoWindow();
                    crtOperatorDelete(this.videoPlayer);
                }
                this.videoPlayer = 0;
            }
            this.primarySurface = 0;
            this.display = 0;
        }
        // embedded member destructors, in reverse construction order
        this.kickedGames.destroyKickedGameList();
        this.playerList.destroyObjList();
        this.serverList.destroySortedList();
        this.packetQueue.destroyPacketQueue();
        // CAppConfig's destructor is empty
        emptyAppConfigDtor();
        destroySoundSlotArray(this.soundSlots);
        return this.gameList.destroySortedList();
    }

    // Original: sub_4198a0 at 0x4198a0
    /** Recomputes frame timing from sampled durations and re-arms window timer 1. */
    retuneFrameTimer() {
        if (this.syncPhaseSamples < 0xf) {
            return; // the original returns no value here
        }
        const frameCount = this.frameSamples;
        if (frameCount > 0xa) {
            const avgMs = idiv32(this.frameTimeSum, frameCount, 0x4198d0);
            if (avgMs > 0x32) {
                this.avgFrameMs = avgMs;
            }
        }
        const oldPeriod = this.timerPeriodMs;
        let value = this.schedulerTimeSum;
        if (value > 0xa) {
            let avgMs = idiv32(value, this.syncPhaseSamples, 0x4198f8);
            if (avgMs > 0xf) {
                let divisor = idiv32((0x3e8 - ((avgMs + 0x32) | 0)) | 0, this.avgFrameMs, 0x419910);
                if (divisor < 1) {
                    divisor = 1;
                }
                avgMs = idiv32(avgMs, divisor, 0x419928);
            }
            if (avgMs < 0xa) {
                avgMs = 0xa;
            }
            this.schedulerStepMs = avgMs;
            const period = (((this.avgFrameMs + avgMs) | 0) + 0xa) | 0;
            this.timerPeriodMs = period;
            if (period < 0x65) {
                this.timerPeriodMs = 0x65;
            }
            let ticksPerSec = idiv32(0x3f3, this.timerPeriodMs, 0x419963);
            if (ticksPerSec < 3) {
                ticksPerSec = 3;
            }
            this.timerPeriodMs = idiv32(0x3f3, ticksPerSec, 0x41997c);
        }
        if (this.schedulerTimeSum === 0) {
            this.timerPeriodMs = 0x64;
        }
        value = 0;
        this.schedulerTimeSum = value;
        this.frameTimeSum = value;
        this.syncPhaseSamples = value;
        this.frameSamples = value;
        if (G.mainWindow === value) {
            return value;
        }
        value = this.timerPeriodMs;
        if (value === oldPeriod) {
            return value;
        }
        KillTimer(G.mainWindow, 1);
        return SetTimer(G.mainWindow, 1, this.timerPeriodMs, 0);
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
            const font = G.app.getFont(2);
            const textW = textWidth(font, message, strlen(message));
            const boxW = (textW + 0xa) | 0;
            const half = (textW - (textW >> 31)) >> 1;
            const textX = 0x190 - half;
            drawShadowedTextAligned(surface, message, textX, 0x122, boxW, 2, 2);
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
    initWindowAndDisplay(hInstance: any, nCmdShow: number, launchNetwork: number, hostAddress: string | 0): number {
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
        wndClass.style = 3;
        wndClass.lpfnWndProc = mainWindowProc;                  // lpfnWndProc
        wndClass.cbClsExtra = 0;
        wndClass.cbWndExtra = 0;
        wndClass.hInstance = hInstance;
        wndClass.hIcon = LoadIconA(hInstance, "LCICON");
        wndClass.hCursor = LoadCursorA(0, "ARRORCUR");
        wndClass.hbrBackground = GetStockObject(4);
        wndClass.lpszMenuName = 0;
        wndClass.lpszClassName = "Legal Crime";                       // lpszClassName "Legal Crime"
        RegisterClassA(wndClass);
        // SM_CYSCREEN (1) is queried before SM_CXSCREEN (0).
        const screenH = GetSystemMetrics(1);
        const screenW = GetSystemMetrics(0);
        const hwnd = CreateWindowExA(0, "Legal Crime", "«Чикаго, 1932: Дон Капоне»", 0x80000000, 0, 0, screenW, screenH, 0, 0, hInstance, 0);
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
    // lParam is a number, except for message 0x3e9 (posted by forwardWorldNotify), where it is a CGameObject.
    windowProc(hwnd: Hwnd, msg: number, wParam: number, lParam: any) {
        let keyCode = wParam;
        let phaseChanged = 0;
        let elapsed = 0;
        let clickResult = 0;
        // The mouse y passed to the click handlers: the original pushes a dword whose low 16 bits are hi16(lParam).
        // UNVERIFIED: its high 16 bits come from the caller's stack and cannot be reproduced; 0 is used. The callees
        // read only the low word.
        const mouseY = highUint16(lParam);

        // Shared tail blocks (targets of several jumps in the original, at the address in each comment); each is
        // followed by `break dflt`.
        // 0x41b063: WM_CLOSE to hwnd
        const postCloseToHwnd = () => {
            PostMessageA(hwnd, 0x10, 0, 0);
        };
        // 0x41be41: WM_CLOSE to the main window
        const postCloseToMainWindow = () => {
            PostMessageA(G.mainWindow, 0x10, 0, 0);
        };
        // 0x41bb74: CD music level from the config, then Welcome.wav
        const applyMusicVolumeAndWelcome = () => {
            const r = this.config.getMusicVolume();
            G.cdAudio.setMusicLevel(r);
            playSound(this, MENU_SOUND.WELCOME, 0);
        };
        // 0x41b174: tail of the WM_TIMER handler
        const finishTimerTick = () => {
            const infoWin = this.infoWindow;
            if (infoWin) {
                infoWin.drawInfoWindow();
            }
            this.flipPrimarySurface();
            this.retuneFrameTimer();
        };
        // 0x41b349: apply musicVolume
        const applyMusicVolume = () => {
            G.cdAudio.setMusicLevel(this.musicVolume);
        };
        // 0x41bcaf: apply soundVolume to every sound slot
        const applySoundVolume = () => {
            let i = 0;
            for (;;) {
                this.soundSlots[i].setVolumeLevel(this.soundVolume);
                i = i + 1;
                // stops after the last of the 0xcd slots (stride 0x108)
                if (ule(0xd450, 0xe8 + Math.imul(i, 0x108))) {
                    break;
                }
            }
        };
        // Opens a new main menu (WM_KEYDOWN while the video plays, and message 0x4c8), then
        // applyMusicVolumeAndWelcome; on failure posts WM_CLOSE first.
        const openMainMenu = () => {
            const menu = new CMainMenuScreen().initMainMenu();
            this.mainMenu = menu;
            if (menu && menu.openScreen() !== 0) {
                applyMusicVolumeAndWelcome();
                return;
            }
            PostMessageA(hwnd, 0x10, 0, 0);
            applyMusicVolumeAndWelcome();
        };
        // Opens a new start-net screen; on failure posts WM_CLOSE to the main window.
        const openStartNetScreen = () => {
            const screen = new CStartNetScreen().initStartNetScreen();
            this.startNetScreen = screen;
            if (screen && prepareStartNetScreen(screen) !== 0) {
                return;
            }
            postCloseToMainWindow();
        };

        dflt: {
            if (msg === 0x1c) {                              // WM_ACTIVATEAPP
                this.isActive = keyCode;
                if (keyCode !== 0) {
                    break dflt;
                }
                break dflt;
            }
            if (msg === 1) {                               // WM_CREATE
                break dflt;
            }
            if (msg === 0x20) {                              // WM_SETCURSOR
                const cursor = this.cursorIndex;
                if (ugt(cursor, 3)) {
                    SetCursor(this.arrowCursor);
                    return 1;
                }
                switch (cursor) {
                    case 0:
                        SetCursor(this.arrowCursor);
                        break;
                    case 1:
                        SetCursor(this.gotoCursor);
                        break;
                    case 2:
                        SetCursor(this.attackCursor);
                        break;
                    case 3:
                        SetCursor(this.protectCursor);
                        break;
                }
                return 1;
            }
            if (msg === 0x113) {                             // WM_TIMER
                if (this.world !== 0) {
                    const tickStart = readTickCount();
                    this.world.runSchedulerTick(this.schedulerStepMs);
                    elapsed = (readTickCount() - tickStart) | 0;
                    const lastPhase = this.lastSyncPhase;
                    const syncPhase = int8(this.world.getSyncPhase());
                    if (lastPhase !== syncPhase) {
                        phaseChanged = 1;
                        this.syncPhaseSamples = (this.syncPhaseSamples + 1) | 0;
                        this.lastSyncPhase = int8(this.world.getSyncPhase());
                    }
                    this.schedulerTimeSum = (this.schedulerTimeSum + elapsed) | 0;
                }
                if (this.listCommunication !== 0) {
                    dispatchListCommPackets(this);
                }
                if (this.gameComm !== 0) {
                    processCommPackets(this);
                }
                if (this.isJoinPending !== 0) {
                    tryJoinByAddress(this);
                }
                const netScreen = this.startNetScreen;
                if (netScreen) {
                    netScreen.resendPendingMessages();
                    (this.startNetScreen as CStartNetScreen).updateGameConnection();
                }
                if (this.isActive === 0) {
                    this.retuneFrameTimer();
                    break dflt;
                }
                if (this.isInGame !== 0) {
                    if (this.hasGameStarted === 0) {
                        const world = this.world;
                        if (world) {
                            if (int8(world.getSyncPhase()) > 0) {
                                this.hasGameStarted = 1;
                            }
                        }
                    }
                    if (this.gameScreen === 0) {
                        finishTimerTick();
                        break dflt;
                    }
                    if (this.hasGameStarted !== 0 && (this.world as CWorld).isGameRunning() === 0 && this.infoWindow === 0) {
                        const startingMoney = (this.world as CWorld).getStartingMoney();
                        const str = G.stringTable.getString(TEXT_GROUP.APP, 1);   // "Unsolved!!"
                        this.gameEndMessage = cString(str);
                        if (this.gameComm !== 0) {
                            teardownGameSession(this, 1);
                        } else {
                            teardownGameSession(this, 0);
                        }
                        const endScreen = new CGameEndScreen().initGameEndScreen(startingMoney);
                        this.gameEndScreen = endScreen;
                        if (endScreen && endScreen.openScreen() !== 0) {
                            finishTimerTick();
                            break dflt;
                        }
                        postCloseToHwnd();
                        break dflt;
                    }
                    const frameStart = readTickCount();
                    this.gameScreen.runFrame(phaseChanged);
                    elapsed = (readTickCount() - frameStart) | 0;
                    if (elapsed > 0) {
                        this.frameTimeSum = (this.frameTimeSum + elapsed) | 0;
                        this.frameSamples = (this.frameSamples + 1) | 0;
                    }
                    finishTimerTick();
                    break dflt;
                }
                // no game running; tick the menu screens
                if (this.scenarioScreen) {
                    this.scenarioScreen.drawScenarioScreen();
                }
                if (this.licenceScreen) {
                    this.licenceScreen.drawLicenceScreen();
                }
                if (this.mainMenu) {
                    this.mainMenu.drawScreen();
                }
                if (this.creditsScreen) {
                    this.creditsScreen.drawScreen();
                }
                if (this.preferencesScreen) {
                    this.preferencesScreen.drawScreen();
                }
                if (this.newGameScreen) {
                    this.newGameScreen.drawScreen();
                }
                if (this.joinGameScreen) {
                    this.joinGameScreen.drawFrame();
                }
                if (this.videoPlayer) {
                    emptyProcedure();
                }
                if (this.startNetScreen !== 0) {
                    pollStartNetScreen(this);
                }
                if (this.gameEndScreen) {
                    this.gameEndScreen.drawScreen();
                }
                finishTimerTick();
                break dflt;
            }
            if (msg === 0x102 || msg === 0x103) {             // WM_CHAR / WM_DEADCHAR
                if (this.isCharTranslationOn !== 0) {
                    keyCode = translateCharCode(keyCode);
                }
                const focused = this.focusedWidget;
                if (focused && focused.getWidgetKind() === 0 && (ctypeFlags(keyCode) & 0x20) === 0) {
                    (this.focusedWidget as CTextWidget).handleKey(keyCode, lParam);
                    break dflt;
                }
                if (keyCode !== 9) {
                    break dflt;
                }
                if (this.hasGameStarted === 0) {
                    break dflt;
                }
                if (this.gameScreen === 0) {
                    break dflt;
                }
                if ((int16(GetKeyState(0x11)) >>> 16) !== 0) {
                    break dflt;
                }
                this.gameScreen.selectNextObject();
                break dflt;
            }
            if (msg === 0x100) {                             // WM_KEYDOWN
                if (this.videoPlayer !== 0) {
                    const player = this.videoPlayer;
                    if (player) {
                        player.destroyVideoWindow();
                        crtOperatorDelete(this.videoPlayer);
                    }
                    this.videoPlayer = 0;
                    this.clearScreen(1, 0, 0);
                    startAudio(this);
                    openMainMenu();
                    break dflt;
                }
                if (keyCode === 0xd) {
                    if (this.gameScreen) {
                        this.gameScreen.toggleChatEntry(0);
                    }
                    if (this.startNetScreen) {
                        this.startNetScreen.sendChatInput();
                    }
                    if (this.gameEndScreen) {
                        this.gameEndScreen.submitChatText(0);
                    }
                }
                const focused = this.focusedWidget;
                if (focused && focused.getWidgetKind() === 0 &&
                    ((ctypeFlags(keyCode) & 0x20) !== 0 || (lParam & 0x1000000) !== 0)) {
                    const keyHandled = (this.focusedWidget as CTextWidget).handleKey(keyCode, lParam);
                    if (keyHandled !== 0) {
                        break dflt;
                    }
                }
                if ((lParam & 0x1000000) !== 0) {
                    // index into VK_PRIOR, VK_NEXT, VK_END, VK_HOME, VK_LEFT, VK_UP, VK_RIGHT, VK_DOWN
                    const navKey = (keyCode - 0x21) | 0;
                    if (ugt(navKey, 7)) {
                        break dflt;
                    }
                    switch (navKey) {
                        case 4: {                           // VK_LEFT
                            const gameScreen = this.gameScreen;
                            if (gameScreen) {
                                gameScreen.scrollViewHalfPage(3);
                            }
                            break dflt;
                        }
                        case 5: {                           // VK_UP
                            const gameScreen = this.gameScreen;
                            if (gameScreen) {
                                gameScreen.scrollViewHalfPage(0);
                            }
                            break dflt;
                        }
                        case 6: {                           // VK_RIGHT
                            const gameScreen = this.gameScreen;
                            if (gameScreen) {
                                gameScreen.scrollViewHalfPage(1);
                            }
                            break dflt;
                        }
                        case 7: {                           // VK_DOWN
                            const gameScreen = this.gameScreen;
                            if (gameScreen) {
                                gameScreen.scrollViewHalfPage(2);
                            }
                            break dflt;
                        }
                    }
                    // entries 0..3: VK_PRIOR, VK_NEXT, VK_END, VK_HOME
                    if ((int16(GetKeyState(0x11)) >>> 16) !== 0) {
                        if (!ugt(navKey, 3)) {
                            switch (navKey) {
                                case 0:
                                    this.soundVolume = (this.soundVolume + 1) | 0;
                                    if (this.soundVolume > 0xf) {
                                        this.soundVolume = 0xf;
                                    }
                                    break;
                                case 1:
                                    this.soundVolume = (this.soundVolume - 1) | 0;
                                    if (this.soundVolume < 0) {
                                        this.soundVolume = 0;
                                    }
                                    break;
                                case 2:
                                    this.soundVolume = 0;
                                    break;
                                case 3:
                                    this.soundVolume = 0xf;
                                    break;
                            }
                        }
                        applySoundVolume();
                        break dflt;
                    }
                    if ((int16(GetKeyState(0x10)) >>> 16) !== 0) {
                        if (!ugt(navKey, 3)) {
                            switch (navKey) {
                                case 0:
                                    this.musicVolume = (this.musicVolume + 1) | 0;
                                    if (this.musicVolume > 0xf) {
                                        this.musicVolume = 0xf;
                                    }
                                    break;
                                case 1:
                                    this.musicVolume = (this.musicVolume - 1) | 0;
                                    if (this.musicVolume < 0) {
                                        this.musicVolume = 0;
                                    }
                                    break;
                                case 2:
                                    this.musicVolume = 0;
                                    break;
                                case 3:
                                    this.musicVolume = 0xf;
                                    break;
                            }
                        }
                        applyMusicVolume();
                        break dflt;
                    }
                    const screen = this.gameScreen;
                    if (screen) {
                        screen.zoomViewByKey(keyCode);
                    }
                    break dflt;
                }
                if (keyCode === 0x1b) {                         // VK_ESCAPE
                    if (this.mainMenu !== 0) {
                        PostMessageA(hwnd, 0x10, 0, 0);
                    }
                    if (this.gameScreen) {
                        this.gameScreen.toggleChatEntry(1);
                    }
                    if (this.gameEndScreen) {
                        this.gameEndScreen.submitChatText(1);
                    }
                    if (this.newGameScreen) {
                        this.newGameScreen.clearFocusedTextInput();
                    }
                    if (this.joinGameScreen) {
                        this.joinGameScreen.clearFocusedChatInput();
                    }
                    if (this.startNetScreen) {
                        this.startNetScreen.clearChatInput();
                    }
                    break dflt;
                }
                if (keyCode >= 0x70 && keyCode <= 0x77) {           // VK_F1..VK_F8 (eight identical blocks)
                    // k = 0..7 is the voice message each block sends
                    const k = (keyCode - 0x70) | 0;
                    if (this.isInGame === 0) {
                        break dflt;
                    }
                    if (this.world === 0) {
                        break dflt;
                    }
                    if (k === 0 && this.gameComm === 0) {   // VK_F1 only
                        const gameScreen = this.gameScreen;
                        if (gameScreen) {
                            gameScreen.openInfoWindow(0);
                        }
                        break dflt;
                    }
                    const command = new CVoiceMessageCommand().initVoiceMessageCommand(this.world, k);
                    this.world.issueCommand(command);
                    break dflt;
                }
                if (keyCode === 0x78 || keyCode === 0x7a || keyCode === 0x7b) {   // VK_F9, VK_F11, VK_F12
                    const gameScreen = this.gameScreen;
                    if (gameScreen) {
                        gameScreen.openPrivateChatEntry(keyCode === 0x78 ? 9 : (keyCode === 0x7a ? 0xb : 0xc));
                    }
                    break dflt;
                }
                if (keyCode === 0x91) {                         // VK_SCROLL
                    // toggles only the low byte of the field
                    this.isCharTranslationOn = setByteN(this.isCharTranslationOn, 0, byteN(this.isCharTranslationOn, 0) ^ 1);
                    break dflt;
                }
                // other keys
                const gameScreen = this.gameScreen;
                if (gameScreen) {
                    gameScreen.onKeyDown(keyCode, lParam);
                }
                break dflt;
            }
            if (msg === 0x201) {                             // WM_LBUTTONDOWN
                if (this.infoWindow !== 0) {
                    clickResult = this.infoWindow.handleClick(lParam, mouseY);
                    if (clickResult === 0) {
                        break dflt;
                    }
                    const oldWindow = this.infoWindow;
                    if (oldWindow) {
                        oldWindow.releaseSurface();
                        crtOperatorDelete(this.infoWindow);
                    }
                    this.infoWindow = 0;
                    const modeIndex = (this.infoWindowMode - 1) | 0;
                    if (ugt(modeIndex, 0xb)) {
                        break dflt;
                    }
                    // dispatch on infoWindowMode 1..12
                    switch (modeIndex) {
                        case 0: {
                            this.clearScreen(1, 0, 0);
                            const netScreen = this.startNetScreen;
                            if (netScreen) {
                                netScreen.destroyStartNetScreen();
                                crtOperatorDelete(this.startNetScreen);
                            }
                            this.startNetScreen = 0;
                            const menu = new CMainMenuScreen().initMainMenu();
                            this.mainMenu = menu;
                            if (menu && menu.openScreen() !== 0) {
                                break dflt;
                            }
                            postCloseToHwnd();
                            break dflt;
                        }
                        case 1:
                            if (teardownGameSession(this, 0) !== 0) {
                                postCloseToHwnd();
                                break dflt;
                            }
                            setCdMusicMode(1, 1);
                            openStartNetScreen();
                            break dflt;
                        case 2:
                            if (teardownGameSession(this, 0) !== 0) {
                                postCloseToMainWindow();
                                break dflt;
                            }
                            this.isJoinPending = 0;
                            this.joinViaServer = 0;
                            openStartNetScreen();
                            break dflt;
                        case 3:
                            postCloseToMainWindow();
                            break dflt;
                        case 4: {
                            if (clickResult !== 1) {
                                break dflt;
                            }
                            if (this.gameComm !== 0) {
                                const packet = new CPacket().initPacket();
                                if (packet) {
                                    const str = G.stringTable.getString(TEXT_GROUP.APP, 2);   // "I left game!"
                                    const playerName = this.config.getPlayerName();
                                    packet.writeNoticeMessage(playerName, str, 0);
                                    const sent = this.gameComm.sendPacket(packet);
                                    if (sent === 0 && packet) {
                                        packet.destroy(1);
                                    }
                                    Sleep(0x3e8);
                                }
                            }
                            teardownGameSession(this, 0);
                            const menu = new CMainMenuScreen().initMainMenu();
                            this.mainMenu = menu;
                            if (menu && menu.openScreen() !== 0) {
                                break dflt;
                            }
                            postCloseToHwnd();
                            break dflt;
                        }
                        case 5: {
                            const startingMoney = (this.world as CWorld).getStartingMoney();
                            teardownGameSession(this, 1);
                            const newEndScreen = new CGameEndScreen().initGameEndScreen(startingMoney);
                            this.gameEndScreen = newEndScreen;
                            if (newEndScreen && newEndScreen.openScreen() !== 0) {
                                break dflt;
                            }
                            postCloseToHwnd();
                            break dflt;
                        }
                        case 6: {
                            if (teardownGameSession(this, 0) !== 0) {
                                postCloseToHwnd();
                                break dflt;
                            }
                            const netScreen = this.startNetScreen;
                            if (netScreen) {
                                if (netScreen) {
                                    netScreen.destroyStartNetScreen();
                                    crtOperatorDelete(this.startNetScreen);
                                }
                                this.startNetScreen = 0;
                                const listComm = this.listCommunication;
                                if (listComm) {
                                    listComm.stop();
                                    const stoppedComm = this.listCommunication;
                                    if (stoppedComm) {
                                        stoppedComm.destroyListCommunication();
                                        crtOperatorDelete(this.listCommunication);
                                    }
                                    this.listCommunication = 0;
                                }
                            }
                            const menu = new CMainMenuScreen().initMainMenu();
                            this.mainMenu = menu;
                            if (menu && menu.openScreen() !== 0) {
                                break dflt;
                            }
                            postCloseToHwnd();
                            break dflt;
                        }
                        case 7: {
                            if (clickResult !== 1) {
                                break dflt;
                            }
                            if (teardownGameSession(this, 0) !== 0) {
                                postCloseToHwnd();
                                break dflt;
                            }
                            const str = G.stringTable.getString(TEXT_GROUP.APP, 0x43);   // "Initializing single player game. Please, wait!"
                            this.clearScreen(1, str, 0);
                            const world = new CWorld().initWorldC(1, 0, 0);
                            this.world = world;
                            if (!world) {
                                // "Game world creation failed!"
                                appendErrorLog("Game world creation failed!", 1);
                                PostMessageA(hwnd, 0x10, 0, 0);
                                break dflt;
                            }
                            world.setNotifyCallback(onWorldLoadNotify, this);
                            this.isHost = 1;
                            this.playerList.clearItems();
                            if (G.selectedScenario === 0xa) {
                                // G.selectedMapPath is the map path
                                clickResult = (this.world as CWorld).loadEpisode(G.selectedScenario, G.selectedMapPath);
                            } else {
                                clickResult = (this.world as CWorld).loadEpisode(G.selectedScenario, 0);
                            }
                            if (clickResult === 0) {
                                // "Episode initialization failed!"
                                appendErrorLog("Episode initialization failed!", 0x8b0);
                                PostMessageA(hwnd, 0x10, 0, 0);
                                break dflt;
                            }
                            this.clearScreen(0, 0, 0);
                            break dflt;
                        }
                        case 8:
                        case 9:
                        case 10:
                            break dflt;
                        case 11: {
                            (this.world as CWorld).getStartingMoney();
                            teardownGameSession(this, 1);
                            shutdownAudio(this);
                            Sleep(0x3e8);
                            const player = new CVideoPlayer().initVideoPlayer("Final.avi");
                            this.videoPlayer = player;
                            if (player) {
                                if (player.openVideoWindow(G.mainWindow, G.hInstance) !== 0) {
                                    break dflt;
                                }
                            }
                            // "Out of memory while allocation memory to video display!"
                            appendErrorLog("Out of memory while allocation memory to video display!", 0x8c0);
                            break dflt;
                        }
                    }
                    break dflt;
                }
                if (this.isInGame !== 0) {
                    if (this.gameScreen === 0) {
                        break dflt;
                    }
                    handleGameScreenClick(this, hwnd, lParam, mouseY);
                    break dflt;
                }
                let handled = 0;                            // set once a screen has taken the click
                const player = this.videoPlayer;
                if (player) {
                    if (player) {
                        player.destroyVideoWindow();
                        crtOperatorDelete(this.videoPlayer);
                    }
                    this.videoPlayer = 0;
                    startAudio(this);
                    handled = 1;
                    this.clearScreen(1, 0, 0);
                    const menuScreen = new CMainMenuScreen().initMainMenu();
                    this.mainMenu = menuScreen;
                    if (!(menuScreen && menuScreen.openScreen() !== 0)) {
                        PostMessageA(hwnd, 0x10, 0, 0);
                    }
                    const r = this.config.getMusicVolume();
                    G.cdAudio.setMusicLevel(r);
                    playSound(this, MENU_SOUND.WELCOME, 0);
                }
                // offer the click to the open screen; handled is already 1 after the movie branch above
                if (this.licenceScreen !== 0) {               // no handled test
                    handled = 1;
                    handleLicenceScreenClick(this, hwnd, lParam, mouseY);
                }
                if (this.scenarioScreen !== 0 && handled === 0) {
                    handled = 1;
                    handleScenarioScreenClick(this, hwnd, lParam, mouseY);
                }
                if (this.mainMenu !== 0 && handled === 0) {
                    handled = 1;
                    handleMainMenuClick(this, hwnd, lParam, mouseY);
                }
                if (this.creditsScreen !== 0 && handled === 0) {
                    handled = 1;
                    handleCreditsClick(this, hwnd, lParam, mouseY);
                }
                if (this.preferencesScreen !== 0 && handled === 0) {
                    handled = 1;
                    handlePreferencesScreenClick(this, hwnd, lParam, mouseY);
                }
                if (this.newGameScreen !== 0 && handled === 0) {
                    handled = 1;
                    handleNewGameScreenClick(this, hwnd, lParam, mouseY);
                }
                if (this.joinGameScreen !== 0 && handled === 0) {
                    handled = 1;
                    handleJoinScreenClick(this, hwnd, lParam, mouseY);
                }
                const netScreen = this.startNetScreen;
                if (netScreen && handled === 0) {
                    handled = 1;
                    netScreen.handleMouseDown(lParam, mouseY);
                }
                if (this.gameEndScreen !== 0 && handled === 0) {
                    handleGameEndScreenClick(this, hwnd, lParam, mouseY);
                }
                break dflt;
            }
            if (msg === 0x202) {                             // WM_LBUTTONUP
                if (this.infoWindow !== 0) {
                    break dflt;
                }
                if (this.isInGame !== 0) {
                    const gameScreen = this.gameScreen;
                    if (gameScreen) {
                        gameScreen.onMouseButtonUp(lParam, mouseY, keyCode);
                    }
                    break dflt;
                }
                if (this.scenarioScreen) {
                    this.scenarioScreen.handleMouseRelease(lParam, mouseY);
                }
                if (this.preferencesScreen) {
                    this.preferencesScreen.handleMouseUp(lParam, mouseY);
                }
                if (this.newGameScreen) {
                    this.newGameScreen.handleMouseUp(lParam, mouseY);
                }
                if (this.joinGameScreen) {
                    this.joinGameScreen.handleMouseUp(lParam, mouseY);
                }
                if (this.startNetScreen) {
                    this.startNetScreen.handleMouseUp(lParam, mouseY);
                }
                break dflt;
            }
            if (msg === 0x204) {                             // WM_RBUTTONDOWN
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
            if (msg === 0x200) {                             // WM_MOUSEMOVE
                if (this.infoWindow !== 0) {
                    this.infoWindow.updateHoveredButton(lParam, mouseY);
                    break dflt;
                }
                if (this.isInGame !== 0) {
                    const gameScreen = this.gameScreen;
                    if (gameScreen) {
                        gameScreen.onMouseMove(lParam, mouseY);
                    }
                    break dflt;
                }
                if (this.scenarioScreen) {
                    this.scenarioScreen.updateHoveredButton(lParam, mouseY);
                }
                if (this.licenceScreen) {
                    this.licenceScreen.handleMouseMove(lParam, mouseY);
                }
                if (this.mainMenu) {
                    this.mainMenu.handleMouseMove(lParam, mouseY);
                }
                if (this.preferencesScreen) {
                    this.preferencesScreen.handleMouseMove(lParam, mouseY);
                }
                if (this.startNetScreen) {
                    this.startNetScreen.handleMouseMove(lParam, mouseY);
                }
                if (this.newGameScreen) {
                    this.newGameScreen.handleMouseMove(lParam, mouseY);
                }
                if (this.joinGameScreen) {
                    this.joinGameScreen.handleMouseMove(lParam, mouseY);
                }
                if (this.gameEndScreen) {
                    this.gameEndScreen.handleMouseMove(lParam, mouseY);
                }
                if (this.creditsScreen) {
                    this.creditsScreen.handleMouseMove(lParam, mouseY);
                }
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
            if (msg === 2) {                               // WM_DESTROY
                G.mainWindow = 0;
                CCDAudio.prototype.stop.call(G.cdAudio);
                loadSoundSlots(this, 2);
                PostQuitMessage(0);
                break dflt;
            }
            if (msg === 0x4c8) {                             // app message 0x4c8
                if (lParam !== 0x20d) {
                    break dflt;
                }
                const player = this.videoPlayer;
                if (player) {
                    player.destroyVideoWindow();
                    crtOperatorDelete(this.videoPlayer);
                }
                this.videoPlayer = 0;
                startAudio(this);
                this.clearScreen(1, 0, 0);
                openMainMenu();
                break dflt;
            }
            if (msg === 0x3b9) {                             // MM_MCINOTIFY
                if (keyCode !== 1) {
                    break dflt;
                }
                G.cdAudio.setMusicMode(1, 1);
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
                    if (this.hasWon !== 0 && G.selectedScenario === 0x14 && (this.world as CWorld).isCommandRelayEnabled() === 0) {
                        this.infoWindowMode = 0xc;
                    } else {
                        this.infoWindowMode = 6;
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
    /** Records the cursor index and sets cursor 0..3 (arrow/goto/attack/protect). */
    setCursor(cursorIndex: number) {
        this.cursorIndex = cursorIndex | 0;
        if (ugt(cursorIndex, 3)) {
            return SetCursor(this.arrowCursor);
        }
        switch (cursorIndex) {
            case 0:
                return SetCursor(this.arrowCursor);
            case 1:
                return SetCursor(this.gotoCursor);
            case 2:
                return SetCursor(this.attackCursor);
            case 3:
                return SetCursor(this.protectCursor);
        }
    }

    /** Applies a volume level to every sound slot. */
    setSoundVolume(level: number) { return setSoundVolume(this, level); }

    // Original: sub_41ea00 at 0x41ea00
    /** Deletes the current info window and stores the new one and its mode; returns mode. */
    replaceInfoWindow(infoWindow: CInfoWindow | 0, mode: number) {
        const oldWindow = this.infoWindow;
        if (oldWindow) {
            if (oldWindow) {
                oldWindow.releaseSurface();
                crtOperatorDelete(this.infoWindow);
            }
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
    /** Returns the packet queue's server-reply flag (set by a 0x79 reply). */
    hasServerReply() {
        return this.packetQueue.isConnected();
    }

    // Original: sub_426a50 at 0x426a50
    /** Returns the embedded pending-packet queue (CListServerLink). */
    getPacketQueue() {
        return this.packetQueue;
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

