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
import { codePointer } from "../runtime/codePointer.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { byteN, cadd, cbyte, highInt16, highUint16, idiv32, int16, int8, pack16, setByteN, uge, ugt, uint16, ule, ult } from "../runtime/mem.ts";
import { CreateWindowExA, DefWindowProcA, GetKeyState, GetStockObject, GetSystemMetrics, KillTimer, LoadCursorA, LoadIconA, PostMessageA, PostQuitMessage, RegisterClassA, SetCursor, SetTimer, ShowWindow, Sleep, UpdateWindow } from "../runtime/win32.ts";
import { mainWindowProc, setCdMusicMode, shutdownAppWindow } from "./app.ts";
import { CAddPlayerControl, CCDAudio, CCListCommunication, CCreditsScreen, CCUDPGameCommunication, CCUDPGameServerComm, CDatagram, CGameEndScreen, CGameScreen, CInfoWindow, CJoinGameScreen, CLicenceScreen, CMainMenuScreen, CMapSetupControl, CNewGameScreen, CPacket, CPreferencesScreen, CScenarioScreen, CStartGameControl, CStartNetScreen, CVideoPlayer, CVoiceMessageCommand, CWorld, destroySoundSlotArray, handleNewGameScreenMessage, prepareStartNetScreen, WndClass } from "./classes.ts";
import { cString, crtOperatorDelete, ctypeFlags, crtSleep, crtVecCtor, format, memmove, strlen } from "./crt.ts";
import { TextFile } from "./gameFiles.ts";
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
import type { CAppConfig, CAppStats, CGameList, CGameObject, CKickedGameList, CListServerLink, CLobbyPlayerList, CLocalPlayer, CServerList, CSoundSlot, CTextWidget, GameCommunication } from "./classes.ts";

// Window message carrying a CWorld notification (NOTIFY code, object) to windowProc; posted by forwardWorldNotify.
const WM_WORLD_NOTIFY = 0x3e9;
// The settings file.
const CONFIG_FILE_PATH = "Capone.config";
// Read-only string used in the message-9 info window (the tail of the game title).
const MSG9_NAME_STRING = ": Дон Капоне»";

// Sound file names (0 = no sound) for the 0xcd sound slots. GAME_SOUND_FILES (pointer table at
// 0x478700) is loaded for the game (mode 1): "Click.wav", "Crash.wav", 0, "Bang.wav", ...
const GAME_SOUND_FILES: (string | 0)[] = [
    "Click.wav", "Crash.wav", 0, "Bang.wav", "Business.wav", "Gun.wav", "Hit.wav", "Machgun.wav",
    "Police_s.wav", "select.wav", "Message7.wav", "Message1.wav", "Message2.wav", "Message3.wav", "Message4.wav", "Message5.wav",
    "Message6.wav", 0, 0, 0, 0, "FBIInforms.wav", "Message8.wav", 0,
    "OutOfFunds.wav", 0, "PoliceRaid.wav", "PoliceArrest1.wav", "PoliceArrest2.wav", 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    "BusinessRefuse1.wav", "BusinessRefuse2.wav", "BusinessRefuse3.wav", "BusinessRefuse4.wav", "BusinessRefuse5.wav", "ThiefSteal.wav", "CarClick.wav", "CarGo.wav",
    "NewCar.wav", "Bootlegging.wav", "CollectionCenter.wav", "Entertainment.wav", "Gambling.wav", "TroubleShooting.wav", "Shotgun.wav", "Hitman.wav",
    "Rifle.wav", "Permit.wav", "Message.wav", "HQ.wav", "TraningCenter.wav", "BusinessPay1.wav", "BusinessPay2.wav", "BusinessPay3.wav",
    "BusinessPay4.wav", "BusinessPay5.wav", "BusinessPay6.wav", 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, "BombmanArrive.wav", "BombmanClick.wav", "BombmanClickEnemy.wav", "BombmanDie.wav",
    "BombmanIdle1.wav", "BombmanIdle2.wav", "BombmanIdle3.wav", "BombmanIdle4.wav", "BombmanIdle5.wav", "BombmanOrder.wav", "BombmanOrder.wav", "BombmanOrderHurry.wav",
    "BombmanResign.wav", "CollectorHit1.wav", "CollectorHit2.wav", "CollectorHit3.wav", "GodfatherClick.wav", "GodfatherClickEnemy.wav", "GodfatherDie.wav", "GodfatherOrder.wav",
    "HitmanArrive.wav", "HitmanClick.wav", "HitmanClickEnemy.wav", "HitmanDie.wav", "HitmanIdle1.wav", "HitmanIdle2.wav", "HitmanIdle3.wav", "HitmanIdle4.wav",
    "HitmanIdle5.wav", "HitmanOrder.wav", "HitmanOrderHurry.wav", "HitmanResign.wav", "PistolArrive.wav", "PistolClick.wav", "PistolClickEnemy.wav", "PistolDie.wav",
    "PistolIdle1.wav", "PistolIdle2.wav", "PistolIdle3.wav", 0, 0, 0, 0, 0,
    0, 0, 0, 0, "PistolIdle4.wav", "PistolIdle5.wav", "PistolOrder.wav", "PistolOrderHurry.wav",
    "PistolResign.wav", "ShotgunArrive.wav", "ShotgunClick.wav", "ShotgunClickEnemy.wav", "ShotgunDie.wav", "ShotgunIdle1.wav", "ShotgunIdle2.wav", "ShotgunIdle3.wav",
    "ShotgunIdle4.wav", "ShotgunIdle5.wav", "ShotgunOrder.wav", "ShotgunOrderHurry.wav", "ShotgunResign.wav", "SniperArrive.wav", "SniperClick.wav", "SniperClickEnemy.wav",
    "SniperDie.wav", "SniperIdle1.wav", "SniperIdle2.wav", "SniperIdle3.wav", "SniperIdle4.wav", "SniperIdle5.wav", "SniperOrder.wav", "SniperOrderHurry.wav",
    "SniperResign.wav", "ThiefArrive.wav", "ThiefClick.wav", "ThiefClickEnemy.wav", "ThiefDie.wav", "ThiefIdle1.wav", "ThiefIdle2.wav", "ThiefIdle3.wav",
    "ThiefIdle4.wav", "ThiefIdle5.wav", "ThiefOrder.wav", "ThiefOrderHurry.wav", "ThiefResign.wav", "ThompsonArrive.wav", "ThompsonClick.wav", "ThompsonClickEnemy.wav",
    "ThompsonDie.wav", "ThompsonIdle1.wav", "ThompsonIdle2.wav", "ThompsonIdle3.wav", "ThompsonIdle4.wav", "ThompsonIdle5.wav", "ThompsonOrder.wav", "ThompsonOrderHurry.wav",
    "ThompsonResign.wav", "ThugArrive.wav", "ThugClick.wav", "ThugClickEnemy.wav", "ThugDie.wav", "ThugIdle1.wav", "ThugIdle2.wav", "ThugIdle3.wav",
    "ThugIdle4.wav", "ThugIdle5.wav", "ThugOrder.wav", "ThugOrderHurry.wav", "ThugResign.wav",
];
// MENU_SOUND_FILES (pointer table at 0x477a1c) is loaded for the menus (any mode other than 1/2); only 7 slots used.
const MENU_SOUND_FILES = (() => {
    const t = new Array(0xcd).fill(0);
    t[0] = "ButtonClick.wav";
    t[9] = "OverButton.wav";
    t[10] = "Welcome.wav";
    t[22] = "NewGame.wav";
    t[23] = "NewGamer.wav";
    t[24] = "WinEffect.wav";
    t[25] = "LoseEffect.wav";
    return t;
})();

// The world notification callbacks fn(app, value, code), registered with CWorld.setNotifyCallback (the original
// registers the code addresses of the two CApp methods).
const onWorldLoadNotify = codePointer((app: CApp, value: CGameObject | 0, code: number) => app.onWorldLoadNotify(value, code), 0x4192f5);
const forwardWorldNotify = codePointer((app: CApp, value: CGameObject | 0, code: number) => app.forwardWorldNotify(value, code), 0x419310);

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
            this.createGameScreen();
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

    // Original: sub_4199f0 at 0x4199f0
    // x and y are read as 16-bit values by the credits screen.
    /** Forwards a click to the credits screen; on exit returns to the main menu. */
    handleCreditsClick(hwnd: Hwnd, x: number, y: number) {
        // No null test of creditsScreen before the call.
        let res = (this.creditsScreen as CCreditsScreen).handleClick(x, y);
        if (res !== 1) {
            return res;
        }
        this.clearScreen(1, 0, 0);
        const credits = this.creditsScreen;
        if (credits) {
            credits.releaseSurfaces();
            crtOperatorDelete(this.creditsScreen);
        }
        this.creditsScreen = 0;
        let menu = new CMainMenuScreen().initMainMenu();
        this.mainMenu = menu;
        if (menu) {
            res = menu.openScreen();
            if (res !== 0) {
                return res;
            }
        }
        return PostMessageA(hwnd, 0x10, 0, 0);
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

    // Original: sub_419d00 at 0x419d00
    // Returns 0, or 1 when the CDatagram allocation fails.
    /** Deletes game/net screens and the world (and the comm object unless keepComm). */
    teardownGameSession(keepComm: number) {
        let gameKey = -1;
        let peerId = gameKey;
        if (this.isHost !== 0) {
            this.clearScreen(1, 0, 0);
            if (this.gameComm && keepComm === 0) {
                const hostComm = this.gameComm;
                hostComm.stop();
                const hostComm2 = this.gameComm;
                if (hostComm2) {
                    hostComm2.destroy(1);
                }
                this.gameComm = 0;
            }
            if (this.newGameScreen) {
                gameKey = this.newGameScreen.getRegisteredGameKey();
                peerId = this.newGameScreen.getRegisteredPeerId();
            }
            if (gameKey !== -1 && peerId !== -1 && this.hasServerReply() !== 0) {
                let packet = new CDatagram().initDatagram();
                if (!packet) {
                    return 1;
                }
                packet.buildMsg7b(peerId, gameKey);
                this.packetQueue.enqueuePacket(packet);
            }
            if (this.gameScreen) {
                if (this.gameScreen) {
                    this.gameScreen.destroyGameScreen();
                    crtOperatorDelete(this.gameScreen);
                }
                this.gameScreen = 0;
            }
            if (this.newGameScreen) {
                if (this.newGameScreen) {
                    this.newGameScreen.destroyNewGameScreen();
                    crtOperatorDelete(this.newGameScreen);
                }
                this.newGameScreen = 0;
            }
        } else {
            this.clearScreen(1, 0, 0);
            if (this.gameComm && keepComm === 0) {
                const joinComm = this.gameComm;
                joinComm.stop();
                const joinComm2 = this.gameComm;
                if (joinComm2) {
                    joinComm2.destroy(1);
                }
                this.gameComm = 0;
            }
            if (this.joinGameScreen) {
                if (this.joinGameScreen) {
                    this.joinGameScreen.destroyJoinGameScreen();
                    crtOperatorDelete(this.joinGameScreen);
                }
                this.joinGameScreen = 0;
            }
            if (this.gameScreen) {
                if (this.gameScreen) {
                    this.gameScreen.destroyGameScreen();
                    crtOperatorDelete(this.gameScreen);
                }
                this.gameScreen = 0;
            }
        }
        if (this.world) {
            if (this.world) {
                this.world.destroy();
                crtOperatorDelete(this.world);
            }
            this.world = 0;
        }
        const zero = 0;
        this.hasGameStarted = zero;
        this.isInGame = zero;
        return zero;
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
            if (this.startNetworkFromCommandLine(hostAddress) === 0) {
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

    // Original: sub_41a4d0 at 0x41a4d0
    // No null test.
    /** Shuts the sound system down. */
    shutdownAudio() {
        (this.audio as AudioSystem).shutdown();
        this.audio = 0;
        return 0;
    }

    // Original: sub_41a4f0 at 0x41a4f0
    // The original also created the DirectSound primary buffer (22050 Hz stereo 16-bit) here.
    /** Starts the sound system, loads the sound slots and sets full master volume. */
    startAudio() {
        this.audio = new AudioSystem();
        this.loadSoundSlots(0);
        this.audio.setMasterVolume(0);
        return 0;
    }

    // Original: sub_41a7d6 at 0x41a7d6
    // Acts on the menu's choice 1..5. Each return keeps the original's return value; the caller ignores it.
    /** Forwards a click to the main menu and opens the chosen screen (licence, net, prefs...). */
    handleMainMenuClick(hwnd: Hwnd, x: number, y: number) {
        let res: any = (this.mainMenu as CMainMenuScreen).handleClick(x, y);
        const choice = (res - 1) | 0;
        if (ugt(choice, 4)) {
            return res;
        }
        switch (choice) {
        case 1: {
            const licenceFile = TextFile.open("LCData.bin");
            if (licenceFile === null) {
                this.licenceScreen = new CLicenceScreen().initLicenceScreen();
                this.clearScreen(1, 0, 0);
                if (this.mainMenu) {
                    this.mainMenu.releaseSurfaces();
                    crtOperatorDelete(this.mainMenu);
                }
                this.mainMenu = 0;
                const screen = this.licenceScreen;
                if (!screen) {
                    return appendErrorLog("Out of memory while allocation memory to licence input!", 0x576);
                }
                res = screen.setupLicenceScreen();
                if (res !== 0) {
                    return res;
                }
                return appendErrorLog("Licence input initialization failed!", 0x57b);
            }
            licenceFile.close();
            let skipToPost = false;                         // skip straight to the WM_CLOSE post below
            if (this.listCommunication === 0) {
                const listComm = new CCListCommunication().initListCommunication(0x31de);
                this.listCommunication = listComm;
                if (!listComm) {
                    skipToPost = true;
                } else {
                    res = listComm.start();
                    if (res !== 0) {
                        skipToPost = true;
                    }
                }
            }
            if (!skipToPost) {
                this.startNetScreen = new CStartNetScreen().initStartNetScreen();
                this.clearScreen(1, 0, 0);
                if (this.mainMenu) {
                    this.mainMenu.releaseSurfaces();
                    crtOperatorDelete(this.mainMenu);
                }
                this.mainMenu = 0;
                const screen = this.startNetScreen;
                if (screen) {
                    res = prepareStartNetScreen(screen);
                    if (res !== 0) {
                        return res;
                    }
                }
            }
            break;
        }
        case 0: {
            if (this.mainMenu) {
                this.mainMenu.releaseSurfaces();
                crtOperatorDelete(this.mainMenu);
            }
            this.mainMenu = 0;
            this.clearScreen(1, 0, 0);
            const screen = new CScenarioScreen().initScenarioScreen();
            this.scenarioScreen = screen;
            if (screen) {
                res = screen.openScenarioScreen();
                if (res !== 0) {
                    return res;
                }
            }
            break;
        }
        case 2: {
            this.clearScreen(1, 0, 0);
            if (this.mainMenu) {
                this.mainMenu.releaseSurfaces();
                crtOperatorDelete(this.mainMenu);
            }
            this.mainMenu = 0;
            const screen = new CPreferencesScreen().initPreferencesScreen();
            this.preferencesScreen = screen;
            if (screen) {
                res = screen.openScreen();
                if (res !== 0) {
                    return res;
                }
            }
            break;
        }
        case 3: {
            this.clearScreen(1, 0, 0);
            if (this.mainMenu) {
                this.mainMenu.releaseSurfaces();
                crtOperatorDelete(this.mainMenu);
            }
            this.mainMenu = 0;
            const screen = new CCreditsScreen().initCreditsScreen();
            this.creditsScreen = screen;
            if (screen) {
                res = screen.openScreen();
                if (res !== 0) {
                    return res;
                }
            }
            // falls through to the WM_CLOSE post
            break;
        }
        case 4: {
            if (this.listCommunication) {
                this.listCommunication.stop();
                if (this.listCommunication) {
                    this.listCommunication.destroyListCommunication();
                    crtOperatorDelete(this.listCommunication);
                }
                this.listCommunication = 0;
            }
            CCDAudio.prototype.stop.call(G.cdAudio);
            res = PostMessageA(hwnd, 0x10, 0, 0);
            return res;
        }
        }
        res = PostMessageA(hwnd, 0x10, 0, 0);
        return res;
    }

    // Original: sub_41ab30 at 0x41ab30
    /** Forwards a click to the game screen; posts WM_CLOSE when it returns 1. */
    handleGameScreenClick(hwnd: Hwnd, x: number, y: number) {
        let res = (this.gameScreen as CGameScreen).onLeftButtonDown(x, y);
        if (res === 1) {
            res = PostMessageA(hwnd, 0x10, 0, 0);
        }
        return res;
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

    // Original: sub_41abb0 at 0x41abb0
    // On result 1: if a comm object exists it sends a CPacket, stops and deletes the comm object; deletes the
    // game-end screen; then opens either the start-net screen (after the comm path) or the scenario screen. Posts
    // WM_CLOSE to hwnd when the new screen fails.
    /** Forwards a click to the game-end screen; on exit opens the start-net or scenario screen. */
    handleGameEndScreenClick(hwnd: Hwnd, x: number, y: number) {
        let res: any = (this.gameEndScreen as CGameEndScreen).handleClick(x, y);
        if (res !== 1) {
            return res;
        }
        this.clearScreen(1, 0, 0);
        let hadComm = false;
        if (this.gameComm !== 0) {
            const packet = new CPacket().initPacket();
            if (packet) {
                const playerName = this.config.getPlayerName();
                packet.writeNoticeMessage(playerName, this.gameEndMessage, 0);
                const comm = this.gameComm;
                res = comm.sendPacket(packet);
                if (res === 0 && packet) {
                    packet.destroy(1);
                }
                Sleep(0x1f4);
            }
            const comm = this.gameComm;
            comm.stop();
            const oldComm = this.gameComm;
            if (oldComm) {
                oldComm.destroy(1);
            }
            this.gameComm = 0;
            hadComm = true;
        }
        if (this.gameEndScreen) {
            this.gameEndScreen.destroyGameEndScreen();
            crtOperatorDelete(this.gameEndScreen);
        }
        this.gameEndScreen = 0;
        if (!hadComm) {
            this.scenarioScreen = new CScenarioScreen().initScenarioScreen();
            this.clearScreen(1, 0, 0);
            const scenarioScreen = this.scenarioScreen;
            if (scenarioScreen) {
                res = scenarioScreen.openScenarioScreen();
                if (res !== 0) {
                    return res;
                }
            }
            res = PostMessageA(hwnd, 0x10, 0, 0);
            return res;
        }
        let skipToPost = false;                             // skip straight to the WM_CLOSE post below
        if (this.listCommunication === 0) {
            const listComm = new CCListCommunication().initListCommunication(0x31de);
            this.listCommunication = listComm;
            if (!listComm) {
                skipToPost = true;
            } else {
                res = listComm.start();
                if (res !== 0) {
                    skipToPost = true;
                }
            }
        }
        if (!skipToPost) {
            this.startNetScreen = new CStartNetScreen().initStartNetScreen();
            this.clearScreen(1, 0, 0);
            const netScreen = this.startNetScreen;
            if (netScreen) {
                res = prepareStartNetScreen(netScreen);
                if (res !== 0) {
                    return res;
                }
            }
        }
        res = PostMessageA(hwnd, 0x10, 0, 0);
        return res;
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
            this.playSound(MENU_SOUND.WELCOME, 0);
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
                    this.dispatchListCommPackets();
                }
                if (this.gameComm !== 0) {
                    this.processCommPackets();
                }
                if (this.isJoinPending !== 0) {
                    this.tryJoinByAddress();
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
                            this.teardownGameSession(1);
                        } else {
                            this.teardownGameSession(0);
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
                    this.pollStartNetScreen();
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
                    this.startAudio();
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
                            if (this.teardownGameSession(0) !== 0) {
                                postCloseToHwnd();
                                break dflt;
                            }
                            setCdMusicMode(1, 1);
                            openStartNetScreen();
                            break dflt;
                        case 2:
                            if (this.teardownGameSession(0) !== 0) {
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
                            this.teardownGameSession(0);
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
                            this.teardownGameSession(1);
                            const newEndScreen = new CGameEndScreen().initGameEndScreen(startingMoney);
                            this.gameEndScreen = newEndScreen;
                            if (newEndScreen && newEndScreen.openScreen() !== 0) {
                                break dflt;
                            }
                            postCloseToHwnd();
                            break dflt;
                        }
                        case 6: {
                            if (this.teardownGameSession(0) !== 0) {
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
                            if (this.teardownGameSession(0) !== 0) {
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
                            this.teardownGameSession(1);
                            this.shutdownAudio();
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
                    this.handleGameScreenClick(hwnd, lParam, mouseY);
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
                    this.startAudio();
                    handled = 1;
                    this.clearScreen(1, 0, 0);
                    const menuScreen = new CMainMenuScreen().initMainMenu();
                    this.mainMenu = menuScreen;
                    if (!(menuScreen && menuScreen.openScreen() !== 0)) {
                        PostMessageA(hwnd, 0x10, 0, 0);
                    }
                    const r = this.config.getMusicVolume();
                    G.cdAudio.setMusicLevel(r);
                    this.playSound(MENU_SOUND.WELCOME, 0);
                }
                // offer the click to the open screen; handled is already 1 after the movie branch above
                if (this.licenceScreen !== 0) {               // no handled test
                    handled = 1;
                    this.handleLicenceScreenClick(hwnd, lParam, mouseY);
                }
                if (this.scenarioScreen !== 0 && handled === 0) {
                    handled = 1;
                    this.handleScenarioScreenClick(hwnd, lParam, mouseY);
                }
                if (this.mainMenu !== 0 && handled === 0) {
                    handled = 1;
                    this.handleMainMenuClick(hwnd, lParam, mouseY);
                }
                if (this.creditsScreen !== 0 && handled === 0) {
                    handled = 1;
                    this.handleCreditsClick(hwnd, lParam, mouseY);
                }
                if (this.preferencesScreen !== 0 && handled === 0) {
                    handled = 1;
                    this.handlePreferencesScreenClick(hwnd, lParam, mouseY);
                }
                if (this.newGameScreen !== 0 && handled === 0) {
                    handled = 1;
                    this.handleNewGameScreenClick(hwnd, lParam, mouseY);
                }
                if (this.joinGameScreen !== 0 && handled === 0) {
                    handled = 1;
                    this.handleJoinScreenClick(hwnd, lParam, mouseY);
                }
                const netScreen = this.startNetScreen;
                if (netScreen && handled === 0) {
                    handled = 1;
                    netScreen.handleMouseDown(lParam, mouseY);
                }
                if (this.gameEndScreen !== 0 && handled === 0) {
                    this.handleGameEndScreenClick(hwnd, lParam, mouseY);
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
                this.loadSoundSlots(2);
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
                this.startAudio();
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

    // Original: sub_41c250 at 0x41c250
    // Host: create the comm object (server or client, per shouldUseServerComm), start it, then the new-game
    // screen. Join: pick a received packet from the game list, check its version against G.versionAndUnlicensedFlag (low word
    // a flag, high word the version), then join (CDatagram packet + CJoinGameScreen) or show a CInfoWindow error.
    // Returns 0 (ok), 1, 3, 4, 5, 6 or 7.
    /** Hosts (comm object + new-game screen) or joins a received game; returns 0 or an error code. */
    startNetSession(isHost: number) {
        this.joinViaServer = 0;
        this.isHost = isHost;
        if (isHost !== 0) {
            this.isJoinPending = 0;
            this.clearScreen(1, 0, 0);
            if (this.shouldUseServerComm() !== 0) {
                this.gameComm = new CCUDPGameServerComm().initCUDPGameServerComm();
            } else {
                this.gameComm = new CCUDPGameCommunication().initCUDPGameCommunication();
            }
            const comm = this.gameComm;
            if (!comm) {
                // "Game communication creation failed!"
                appendErrorLog("Game communication creation failed!", 1);
                return 3;
            }
            if (comm.openSocket() !== 0) {
                return 4;
            }
            Sleep(0x64);
            if (this.shouldUseServerComm() !== 0) {
                const cfg = this.config;
                const port = int16(cfg.getServerPort());
                const host = cfg.getHostAddress();
                if (comm.start(host, port) !== 0) {
                    const str = G.stringTable.getString(TEXT_GROUP.APP, 7);   // "Server setup failed!"
                    this.clearScreen(1, str, 1);
                    return 5;
                }
            } else {
                const udpComm = comm as CCUDPGameCommunication;   // shouldUseServerComm() was 0 when it was created
                udpComm.setRetryTimeout(0, 0x12c);
                udpComm.setRetryTimeout(1, 0x3e8);
                udpComm.setRetryTimeout(2, 0x7d0);
                udpComm.setKeepAliveInterval(0x5dc);
                udpComm.setSendWindow(2);
                if (udpComm.start(0, 0x2a08) !== 0) {
                    const str = G.stringTable.getString(TEXT_GROUP.APP, 8);   // "Server setup failed!"
                    this.clearScreen(1, str, 1);
                    return 5;
                }
            }
            if (this.startNetScreen) {
                this.startNetScreen.destroyStartNetScreen();
                crtOperatorDelete(this.startNetScreen);
            }
            this.startNetScreen = 0;
            const newGameScreen = new CNewGameScreen().initNewGameScreen();
            this.newGameScreen = newGameScreen;
            if (!newGameScreen || newGameScreen.loadMapListAndBitmaps() === 0) {
                // "New game display creation failed!"
                appendErrorLog("New game display creation failed!", 1);
                return 6;
            }
            this.clearScreen(0, 0, 0);
            return 0;
        }

        // join path
        const peers = this.gameList;
        let session = peers.getFirstOrNextItem(1);
        if (session && session.isSessionChosen() === 0) {
            for (;;) {
                session = peers.getFirstOrNextItem(0);
                if (!session) {
                    break;
                }
                if (session.isSessionChosen() !== 0) {
                    break;
                }
            }
        }
        if (!session) {
            return 1;
        }
        // Shared tail (InfoWindow failure): delete it if present, then return 1.
        const discardInfoWindow = (infoWin: CInfoWindow | 0) => {
            if (!infoWin) {
                return 1;
            }
            if (!infoWin) {
                return 1;
            }
            infoWin.releaseSurface();
            crtOperatorDelete(infoWin);
            return 1;
        };
        if (this.kickedGames.isKickedFrom(session) !== 0) {
            // CInfoWindow with strings (9, 9..0xd)
            const newWindow = new CInfoWindow();
            const str = G.stringTable.getString(TEXT_GROUP.APP, 9);   // "Error!"
            const infoWin = newWindow.initInfoWindow(str, 1);
            if (!infoWin || infoWin.openInfoWindow() === 0) {
                return discardInfoWindow(infoWin);
            }
            infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0xa));   // "You have been kicked from this game!"
            infoWin.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0xb));   // "You can't join again to this game within"
            infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0xc));   // "next ten minutes!"
            infoWin.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0xd));   // "Try another game!"
            this.replaceInfoWindow(infoWin, 0);
            (this.startNetScreen as CStartNetScreen).clearChosenButton();
            return 0;
        }
        // Shared block (version mismatch): CInfoWindow with strings (9, 0xe..0x14)
        const showVersionMismatch = () => {
            const newWindow = new CInfoWindow();
            const str = G.stringTable.getString(TEXT_GROUP.APP, 0xe);   // "Error!"
            const infoWin = newWindow.initInfoWindow(str, 1);
            if (!infoWin || infoWin.openInfoWindow() === 0) {
                return discardInfoWindow(infoWin);
            }
            infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0xf));   // "Your game client and game starter's client are n..."
            infoWin.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0x10));   // "compatible! Demo game can't join to server game(..."
            infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x11));   // "Use the same version of the game!"
            infoWin.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x12));   // "Compatible games are listed with yellow or green..."
            infoWin.setBodyLine(5, G.stringTable.getString(TEXT_GROUP.APP, 0x13));   // "Get current version from our www server."
            infoWin.setBodyLine(6, G.stringTable.getString(TEXT_GROUP.APP, 0x14));   // "http://www.byteenchanters.net"
            this.replaceInfoWindow(infoWin, 0);
            (this.startNetScreen as CStartNetScreen).clearChosenButton();
            return 0;
        };
        if (uint16(session.getVersionCode()) !== highUint16(G.versionAndUnlicensedFlag)) {
            const nextVersion = highInt16(G.versionAndUnlicensedFlag) + 1;
            if (nextVersion !== int16(session.getVersionCode())) {
                return showVersionMismatch();
            }
            // signed remainder v % 2
            const v = int16(session.getVersionCode());
            const sign = v >> 31;
            if ((sign + ((v ^ sign) & 1)) !== 0) {
                return showVersionMismatch();
            }
            if (uint16(G.versionAndUnlicensedFlag) !== 0) {
                return showVersionMismatch();
            }
            this.joinViaServer = 1;
        }
        // join request packet
        const datagram = new CDatagram().initDatagram();
        if (!datagram) {
            return 1;
        }
        const clientId = (this.listCommunication as CCListCommunication).getClientId();
        const sessionId = session.getSessionId();
        datagram.buildMsg01(sessionId, clientId);
        const sessionHost = session.getHostAddress();
        datagram.setPeerAddress(sessionHost);
        (this.listCommunication as CCListCommunication).queueOutgoingMessage(datagram);
        this.hostAddress = "";
        this.clearScreen(1, 0, 0);
        if (this.startNetScreen) {
            this.startNetScreen.destroyStartNetScreen();
            crtOperatorDelete(this.startNetScreen);
        }
        this.startNetScreen = 0;
        const joinScreen = new CJoinGameScreen().initJoinGameScreen();
        this.joinGameScreen = joinScreen;
        if (!joinScreen || joinScreen.prepareSurfaces() === 0) {
            PostMessageA(G.mainWindow, 0x10, 0, 0);
            return 7;
        }
        this.isJoinPending = 1;
        this.joinRetryCount = 0;
        return 0;
    }

    // Original: sub_41c843 at 0x41c843
    // Called from onWorldLoadNotify. Also issues a CStartGameControl when hosting, and sets isInGame; on failure
    // posts WM_CLOSE. Returns the result of the last call (the caller ignores it).
    /** Sets the player name, installs the world callback and creates the CGameScreen. */
    createGameScreen() {
        const localPlayer = (this.world as CWorld).getLocalPlayer();
        const name = this.config.getPlayerName();
        (localPlayer as CLocalPlayer).setName(name);
        this.clearScreen(1, 0, 0);
        // forwardWorldNotify, as a code address
        (this.world as CWorld).setNotifyCallback(forwardWorldNotify, this);
        const screen = new CGameScreen().initGameScreen();
        this.gameScreen = screen;
        let res: any = screen;
        if (screen) {
            res = screen.startScreen(this.display as Display);   // the display exists from initWindowAndDisplay on
            if (res !== 0) {
                if (this.isHost !== 0) {
                    res = (this.world as CWorld).issueCommand(new CStartGameControl().initStartGameControl());
                }
                this.isInGame = 1;
                return res;
            }
        }
        return PostMessageA(G.mainWindow, 0x10, 0, 0);
    }

    // Original: sub_41c951 at 0x41c951
    // On failure posts WM_CLOSE to hwnd. Returns the result of the last call.
    /** Forwards a click to the join screen; on exit tears down and opens the start-net screen. */
    handleJoinScreenClick(hwnd: Hwnd, x: number, y: number) {
        let res = (this.joinGameScreen as CJoinGameScreen).handleMouseDown(x, y);
        if (res !== 1) {
            return res;
        }
        res = this.teardownGameSession(0);
        if (res === 0) {
            let screen = new CStartNetScreen().initStartNetScreen();
            this.startNetScreen = screen;
            if (screen) {
                res = prepareStartNetScreen(screen);
                if (res !== 0) {
                    return res;
                }
            }
        }
        return PostMessageA(hwnd, 0x10, 0, 0);
    }

    // Original: sub_41c9c3 at 0x41c9c3
    // If the host address is set, drops everything up to and including its first '/', creates the client comm
    // object and connects to (hostAddress, hostPort); on connect failure, or when the retry counter exceeds 3,
    // shows a CInfoWindow. Returns the original's leftover value on each path (the caller ignores it).
    /** Creates a client comm object and connects to the host address; shows errors on failure. */
    tryJoinByAddress() {
        let textBuf = "";
        let result: any = this.hostAddress;
        // Shared tail: delete the InfoWindow, then return.
        const discardInfoWindow = (infoWin: CInfoWindow) => {
            infoWin.releaseSurface();
            crtOperatorDelete(infoWin);
            // UNVERIFIED: the original returns operator delete's leftover value, not representable; the only
            // caller does not read it.
            return;
        };
        if (this.hostAddress !== "") {
            // drop everything up to the first '/'
            const slash = this.hostAddress.indexOf("/");
            if (slash >= 0) {
                this.hostAddress = this.hostAddress.slice(slash + 1);
            }
            if (this.shouldUseServerComm() !== 0) {
                this.gameComm = new CCUDPGameServerComm().initCUDPGameServerComm();
            } else {
                this.gameComm = new CCUDPGameCommunication().initCUDPGameCommunication();
            }
            const comm = this.gameComm;
            if (!comm || comm.openSocket() !== 0) {
                return PostMessageA(G.mainWindow, 0x10, 0, 0);
            }
            let startError;
            if (this.shouldUseServerComm() !== 0) {
                startError = comm.start(this.hostAddress, int16(this.hostPort));
            } else {
                const udpComm = comm as CCUDPGameCommunication;   // shouldUseServerComm() was 0 when it was created
                udpComm.setRetryTimeout(0, 0x12c);
                udpComm.setRetryTimeout(1, 0x3e8);
                udpComm.setRetryTimeout(2, 0x7d0);
                udpComm.setKeepAliveInterval(0x5dc);
                udpComm.setSendWindow(2);
                startError = udpComm.start(this.hostAddress, int16(this.hostPort));
            }
            if (startError !== 0) {
                // connect failed
                this.isJoinPending = 0;
                this.joinViaServer = 0;
                const infoWin = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.APP, 0x15), 1);   // "Error!"
                if (infoWin.openInfoWindow() !== 0) {
                    textBuf = format(G.stringTable.getString(TEXT_GROUP.APP, 0x16), this.hostAddress);   // "Target game in address %s do not answer!"
                    infoWin.setBodyLine(0, textBuf);
                    infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x17));   // "Try another game!"
                    return this.replaceInfoWindow(infoWin, 3);
                }
                return discardInfoWindow(infoWin);
            }
            result = 0;
            this.isJoinPending = result;
            this.joinViaServer = result;
        }
        // retry counter
        if (this.joinRetryCount <= 3) {
            return result;
        }
        this.isJoinPending = 0;
        this.joinViaServer = 0;
        const infoWin = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.APP, 0x18), 1);   // "Error!"
        if (infoWin.openInfoWindow() !== 0) {
            infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x19));   // "Can't get game address!"
            infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x1a));   // "Game list server might be busy!"
            infoWin.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x1b));   // "Try another game!"
            return this.replaceInfoWindow(infoWin, 3);
        }
        return discardInfoWindow(infoWin);
    }

    // Original: sub_41cd36 at 0x41cd36
    // Called from initWindowAndDisplay. Creates the CCListCommunication if missing. hostAddress == 0 (host):
    // client comm object configured from CAppConfig, started, then the new-game screen. Otherwise (join): join
    // screen, copy hostAddress to this.hostAddress, comm object connected to (hostAddress, 0x2a08).
    // Returns 1 on success, else 0.
    /** Hosts (no address) or joins the given host at launch; returns 1 on success. */
    startNetworkFromCommandLine(hostAddress: string | 0) {
        let msgBuf = "";
        if (this.listCommunication === 0) {
            const listComm = new CCListCommunication().initListCommunication(0x31de);
            this.listCommunication = listComm;
            if (!listComm) {
                return 0;
            }
            if (listComm.start() !== 0) {
                return 0;
            }
        }
        if (hostAddress === 0) {
            this.isHost = 1;
        } else {
            this.isHost = 0;
        }
        if (this.isHost !== 0) {
            this.clearScreen(1, 0, 0);
            const comm = new CCUDPGameCommunication().initCUDPGameCommunication();
            this.gameComm = comm;
            if (!comm) {
                const str = G.stringTable.getString(TEXT_GROUP.APP, 0x1f);   // "Game communication creation failed!"
                appendErrorLog(str, 1);
                return 0;
            }
            if (comm.openSocket() !== 0) {
                return 0;
            }
            Sleep(0x64);
            const hostCfg = this.config;
            let r = hostCfg.getCommSetting(0);
            comm.setRetryTimeout(0, r);
            r = hostCfg.getCommSetting(1);
            comm.setRetryTimeout(1, r);
            r = hostCfg.getCommSetting(2);
            comm.setRetryTimeout(2, r);
            r = hostCfg.getCommSetting(3);
            comm.setKeepAliveInterval(r);
            r = hostCfg.getCommSetting(4);
            comm.setSendWindow(r);
            if (comm.start(0, 0x2a08) !== 0) {
                const str = G.stringTable.getString(TEXT_GROUP.APP, 0x20);   // "Server setup failed!"
                this.clearScreen(1, str, 1);
                return 0;
            }
            const newGameScreen = new CNewGameScreen().initNewGameScreen();
            this.newGameScreen = newGameScreen;
            if (!newGameScreen || newGameScreen.loadMapListAndBitmaps() === 0) {
                const str = G.stringTable.getString(TEXT_GROUP.APP, 0x21);   // "New game display creation failed!"
                appendErrorLog(str, 1);
                return 0;
            }
            this.clearScreen(0, 0, 0);
            return 1;
        }

        // join path
        this.clearScreen(1, 0, 0);
        const joinScreen = new CJoinGameScreen().initJoinGameScreen();
        this.joinGameScreen = joinScreen;
        if (!joinScreen) {
            return 0;
        }
        if (joinScreen.prepareSurfaces() === 0) {
            return 0;
        }
        this.hostAddress = cString(hostAddress);
        const comm = new CCUDPGameCommunication().initCUDPGameCommunication();
        this.gameComm = comm;
        if (!comm) {
            return 0;
        }
        if (comm.openSocket() !== 0) {
            return 0;
        }
        const joinCfg = this.config;
        let r = joinCfg.getCommSetting(0);
        comm.setRetryTimeout(0, r);
        r = joinCfg.getCommSetting(1);
        comm.setRetryTimeout(1, r);
        r = joinCfg.getCommSetting(2);
        comm.setRetryTimeout(2, r);
        r = joinCfg.getCommSetting(3);
        comm.setKeepAliveInterval(r);
        // the original uses index 2 here (the host path above uses 4)
        r = joinCfg.getCommSetting(2);
        comm.setSendWindow(r);
        if (comm.start(this.hostAddress, 0x2a08) === 0) {
            this.joinRetryCount = 0;
            this.isJoinPending = 0;
            this.joinViaServer = 0;
            return 1;
        }
        // connect failed
        this.isJoinPending = 0;
        this.joinViaServer = 0;
        this.joinRetryCount = 0;
        const newWindow = new CInfoWindow();
        const str = G.stringTable.getString(TEXT_GROUP.APP, 0x22);   // "Error!"
        const infoWin = newWindow.initInfoWindow(str, 1);
        if (infoWin && infoWin.openInfoWindow() !== 0) {
            msgBuf = format(G.stringTable.getString(TEXT_GROUP.APP, 0x23), this.hostAddress);   // "Target game in address %s do not answer!"
            infoWin.setBodyLine(0, msgBuf);
            infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x24));   // "Try another game!"
            this.replaceInfoWindow(infoWin, 3);
            return 0;
        }
        if (infoWin) {
            if (infoWin) {
                infoWin.releaseSurface();
                crtOperatorDelete(infoWin);
            }
        }
        return 0;
    }

    // Original: sub_41d170 at 0x41d170
    /** Forwards a click to the licence screen; on accept opens the start-net screen. */
    handleLicenceScreenClick(hwnd: Hwnd, x: number, y: number) {
        let res = (this.licenceScreen as CLicenceScreen).handleClick(x, y);
        if (res <= 0) {
            return res;
        }
        let toClose = false;                                     // skip to the WM_CLOSE post
        if (this.listCommunication === 0) {
            const listComm = new CCListCommunication().initListCommunication(0x31de);
            this.listCommunication = listComm;
            if (!listComm) {
                toClose = true;
            } else if (listComm.start() !== 0) {
                toClose = true;
            }
        }
        if (!toClose) {
            const netScreen = new CStartNetScreen().initStartNetScreen();
            this.startNetScreen = netScreen;
            this.clearScreen(1, 0, 0);
            const licence = this.licenceScreen;
            if (licence) {
                licence.destroyLicenceScreen();
                crtOperatorDelete(this.licenceScreen);
            }
            this.licenceScreen = 0;
            const screen = this.startNetScreen;
            if (screen) {
                res = prepareStartNetScreen(screen);
                if (res !== 0) {
                    return res;
                }
            }
        }
        return PostMessageA(hwnd, 0x10, 0, 0);
    }

    // Original: sub_41d255 at 0x41d255
    // mode is read as a signed 16-bit value. Mode 1: (re)load every slot from GAME_SOUND_FILES; mode 2:
    // release every slot; any other mode: load from MENU_SOUND_FILES (slots whose name pointer is 0 are
    // released instead).
    /** Loads all sound slots from a name table (mode 1 or other) or releases them (mode 2). */
    loadSoundSlots(mode: number) {
        let msgBuf = "";
        if (this.audio === 0) {
            return; // the original returns no value here
        }
        const kind = int16(mode);
        if (kind === 1) {
            let i = 0;
            for (;;) {
                const slot = this.soundSlots[i];
                slot.unloadSound();
                const name = GAME_SOUND_FILES[i];
                if (name !== 0) {
                    if (slot.loadSound(name) !== 0) {
                        // "%s (%ld) sound effect loading failed!"
                        msgBuf = format("%s (%ld) sound effect loading failed!", GAME_SOUND_FILES[i], i);
                        appendErrorLog(msgBuf, 0xba6);
                    }
                    const vol = this.config.getSoundVolume();
                    this.soundSlots[i].setVolumeLevel(vol);
                }
                i = i + 1;
                if (uge(i, 0xcd)) {
                    break;
                }
            }
            return;                                              // the original returns no value here
        }
        if (kind === 2) {
            let i = 0;
            for (;;) {
                this.soundSlots[i].unloadSound();
                i = i + 1;
                // stops after the last of the 0xcd slots (stride 0x108)
                if (ule(0xd450, 0xe8 + Math.imul(i, 0x108))) {
                    break;
                }
            }
            return;                                              // the original returns no value here
        }
        // every other mode
        let i = 0;
        for (;;) {
            if (MENU_SOUND_FILES[i] !== 0) {
                if (this.soundSlots[i].loadSound(MENU_SOUND_FILES[i]) !== 0) {
                    msgBuf = format("%s (%ld) sound effect loading failed!", MENU_SOUND_FILES[i], i);
                    appendErrorLog(msgBuf, 0xbba);
                }
                const vol = this.config.getSoundVolume();
                this.soundSlots[i].setVolumeLevel(vol);
            } else {                                             // the branch above rejoins after the release
                this.soundSlots[i].unloadSound();
            }
            i = i + 1;
            if (!ult(i, 0xcd)) {
                break;
            }
        }
        return;                                                  // the original returns no value here
    }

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

    // Original: sub_41d5c0 at 0x41d5c0
    /** Forwards a click to the new-game screen; starts the net game or goes back. */
    handleNewGameScreenClick(hwnd: Hwnd, x: number, y: number) {
        let res = (this.newGameScreen as CNewGameScreen).handleClick(x, y);
        if (res === 1) {
            return res;
        }
        if (res === 2) {
            res = this.createNetworkGameWorld();
            if (res !== 0) {
                res = PostMessageA(hwnd, 0x10, 0, 0);
            }
            return res;
        }
        if (res !== 3) {
            return res;
        }
        if (this.teardownGameSession(0) !== 0) {
            PostMessageA(hwnd, 0x10, 0, 0);
        }
        let screen = new CStartNetScreen().initStartNetScreen();
        this.startNetScreen = screen;
        if (screen) {
            res = prepareStartNetScreen(screen);
            if (res !== 0) {
                return res;
            }
        }
        return PostMessageA(G.mainWindow, 0x10, 0, 0);
    }

    // Original: sub_41d670 at 0x41d670
    // An index >= 0xcd plays slot 0.
    /** Plays a sound slot (nothing when sound is off or the sound volume is 0). */
    playSound(slotIndex: number, loop: number) {
        let slotIdx = slotIndex;
        let res: any = this;
        if (this.audio === 0) {
            return res;
        }
        res = this.config.getSoundVolume();
        if (res === 0) {
            return res;
        }
        if (!(slotIdx < 0xcd)) {
            slotIdx = 0;
        }
        // slotIdx is never negative: every caller passes a non-negative index.
        return this.soundSlots[slotIdx].playSound(loop);
    }

    // Original: sub_41d700 at 0x41d700
    /** Drains received packets from the comm object and dispatches them by packet type. */
    processCommPackets() {
        // The last chat sender and text (char[0x34] and char[0x68] in the original); a chat message that does not
        // parse keeps what it did not reach.
        let chatSender = "";
        let chatText = "";
        // (only called while there is a comm object)
        let packet = (this.gameComm as GameCommunication).receiveMessagePacket();
        while (packet !== 0) {
            const msgType = packet.getControlMessageType();
            let deletePacket = true;
            switch (msgType) {
                case 0:
                    if (this.isHost === 0) {
                        this.createNetworkGameWorld();
                    }
                    break;
                case 5:
                    if (this.gameScreen !== 0 || this.gameEndScreen !== 0) {
                        const msgPos = pack16(0xffff, 0xffff);
                        const chat = packet.readChatMessage();
                        chatSender = chat.senderName ?? chatSender;
                        chatText = chat.text ?? chatText;
                        const chatLine = format("%s: %s", chatSender, chatText);
                        const gameScreen = this.gameScreen;
                        if (gameScreen) {
                            gameScreen.addMessage(MESSAGE_KIND.CHAT, chatLine, msgPos);
                        }
                        const endScreen = this.gameEndScreen;
                        if (endScreen) {
                            endScreen.addChatMessage(chatLine, msgPos);
                        }
                    }
                    break;
                case 9: {
                    const gameScreen = this.gameScreen;
                    if (gameScreen) {
                        gameScreen.addChatPacketMessage(packet);
                    }
                    break;
                }
                case 8:
                    if (this.isInGame !== 0 && this.world !== 0) {
                        // The original reads the two numbers into 16-bit variables 2 bytes apart, so a missing
                        // second number reads as the high half of the first. dropPlayerById reads only low words.
                        // UNVERIFIED: with both numbers missing the original reads stack garbage; 0 here.
                        const [playerId = 0, reasonFlag = playerId >> 16] = packet.readValuePairMessage()!;
                        this.world.dropPlayerById(playerId, reasonFlag);
                    }
                    break;
                case 7:
                default:
                    if (this.newGameScreen !== 0) {
                        this.newGameScreen.handleControlMessage(packet);
                        deletePacket = false;
                    } else {
                        const joinScreen = this.joinGameScreen;
                        if (joinScreen) {
                            joinScreen.handleNetworkPacket(packet);
                            deletePacket = false;
                        }
                    }
                    break;
            }
            if (deletePacket) {
                packet.destroy(1);
            }
            packet = (this.gameComm as GameCommunication).receiveMessagePacket();
        }
        return 0;
    }

    // Original: sub_41e140 at 0x41e140
    /** Creates the CWorld and players for a hosted or joined game; returns 0 or an error code. */
    createNetworkGameWorld() {
        if (this.isHost === 0) {
            const str = G.stringTable.getString(TEXT_GROUP.APP, 0x42);   // "Game starting! Building city! Please Wait!"
            this.clearScreen(1, str, 0);
            const world = new CWorld().initWorldB(this.gameComm, 0);
            this.world = world;
            if (!world) {
                return 5;
            }
            if (world.getInitError() !== 0) {
                return 6;
            }
            (this.world as CWorld).setNotifyCallback(onWorldLoadNotify, this);
            const slotList = (this.joinGameScreen as CJoinGameScreen).getPlayerSlotList();
            this.playerList.clearItems();
            let entry = slotList.popFirstItem();
            if (entry) {
                do {
                    this.playerList.appendItem(entry);
                    entry = slotList.popFirstItem();
                } while (entry);
            }
            if (this.joinGameScreen) {
                this.joinGameScreen.destroyJoinGameScreen();
                crtOperatorDelete(this.joinGameScreen);
            }
            this.joinGameScreen = 0;
            this.clearScreen(0, 0, 0);
            this.isInGame = 1;
            return 0;
        }
        const map = (this.newGameScreen as CNewGameScreen).getSelectedMapName(0);
        const mapPath = format("Maps\\%s.map", map);
        const peerId = (this.newGameScreen as CNewGameScreen).getRegisteredPeerId();
        const gameKey = (this.newGameScreen as CNewGameScreen).getRegisteredGameKey();
        if ((gameKey | 0) !== -1 && (peerId | 0) !== -1 && this.hasServerReply() !== 0) {
            const serverMsg = new CDatagram().initDatagram();
            if (!serverMsg) {
                return 1;
            }
            serverMsg.buildMsg7b(peerId, gameKey);
            this.packetQueue.enqueuePacket(serverMsg);
        }
        const listMsg = new CDatagram().initDatagram();
        if (!listMsg) {
            return 1;
        }
        const playerEntries = (this.newGameScreen as CNewGameScreen).getPlayerEntryList();
        // playerEntries is a CLobbyPlayerList; the count is read from its embedded CList
        const playerCount = playerEntries.items.getSignedCount();
        listMsg.buildMsg66(playerCount);
        (this.listCommunication as CCListCommunication).queueOutgoingMessage(listMsg);
        const str = G.stringTable.getString(TEXT_GROUP.APP, 0x41);   // "Starting game! Building city! Please, wait!"
        this.clearScreen(1, str, 1);
        const quitPacket = new CPacket().initPacket();
        if (!quitPacket) {
            return 5;
        }
        quitPacket.writeQuitMessage();
        if ((this.gameComm as GameCommunication).sendPacket(quitPacket) === 0) {   // hosting: there is one
            if (quitPacket) {
                quitPacket.destroy(1);
            }
            return 6;
        }
        const world = new CWorld().initWorld(this.gameComm);
        this.world = world;
        if (!world) {
            appendErrorLog("Game world creation failed!", 1);
            return 2;
        }
        world.setNotifyCallback(onWorldLoadNotify, this);
        let setupControl;
        if ((this.newGameScreen as CNewGameScreen).isTickBoxChecked() !== 0) {
            const control = new CMapSetupControl();
            const startingMoney = (this.newGameScreen as CNewGameScreen).getStartingMoney();
            setupControl = control.initMapSetupControl((this.world as CWorld), startingMoney, 1);
        } else {
            const control = new CMapSetupControl();
            const startingMoney = (this.newGameScreen as CNewGameScreen).getStartingMoney();
            setupControl = control.initMapSetupControl((this.world as CWorld), startingMoney, 0);
        }
        if (!setupControl || setupControl.loadMapFile(mapPath) === 0) {
            appendErrorLog("World creation failed!", 1);
            return 3;
        }
        (this.world as CWorld).issueCommand(setupControl);
        crtSleep(1);
        const entryList = (this.newGameScreen as CNewGameScreen).getPlayerEntryList();
        this.playerList.clearItems();
        let entry = entryList.popFirstItem();
        if (entry) {
            do {
                const control = new CAddPlayerControl();
                const playerName = entry.getPlayerName();
                const playerId = entry.getPlayerId();
                const addPlayer = control.initAddPlayerControl(playerId, 0, playerName);
                (this.world as CWorld).issueCommand(addPlayer);
                this.playerList.appendItem(entry);
                entry = entryList.popFirstItem();
            } while (entry);
        }
        if (this.newGameScreen) {
            this.newGameScreen.destroyNewGameScreen();
            crtOperatorDelete(this.newGameScreen);
        }
        this.newGameScreen = 0;
        this.clearScreen(0, 0, 0);
        return 0;
    }

    // Original: sub_41e590 at 0x41e590
    /** Forwards a click to the scenario screen; loads the chosen episode or returns to the menu. */
    handleScenarioScreenClick(hwnd: Hwnd, x: number, y: number) {
        let res: any = (this.scenarioScreen as CScenarioScreen).handleClick(x, y);
        if (res === 1) {
            G.selectedScenario = (this.scenarioScreen as CScenarioScreen).getSelectedScenario();
            const name = (this.scenarioScreen as CScenarioScreen).getSelectedMapText(0);
            G.selectedMapPath = format("Maps\\%s.map", name);
            const screen = this.scenarioScreen;
            if (screen) {
                screen.destroyScenarioScreen();
                crtOperatorDelete(this.scenarioScreen);
            }
            this.scenarioScreen = 0;
            const str = G.stringTable.getString(TEXT_GROUP.APP, 0x43);   // "Initializing single player game. Please, wait!"
            this.clearScreen(1, str, 0);
            const world = new CWorld().initWorldC(1, 0, 0);
            this.world = world;
            if (!world) {
                // "Game world creation failed!"
                appendErrorLog("Game world creation failed!", 1);
                res = PostMessageA(hwnd, 0x10, 0, 0);
                return res;
            }
            world.setNotifyCallback(onWorldLoadNotify, this);
            this.isHost = 1;
            this.playerList.clearItems();
            let loaded;
            if (G.selectedScenario === 0xa) {
                // G.selectedMapPath is the map path
                loaded = (this.world as CWorld).loadEpisode(G.selectedScenario, G.selectedMapPath);
            } else {
                loaded = (this.world as CWorld).loadEpisode(G.selectedScenario, 0);
            }
            if (loaded === 0) {
                // "Episode initialization failed!"
                appendErrorLog("Episode initialization failed!", 0xe0f);
                res = PostMessageA(hwnd, 0x10, 0, 0);
                return res;
            }
            res = this.clearScreen(0, 0, 0);
            return res;
        }
        if (res === 2) {
            this.clearScreen(1, 0, 0);
            const screen = this.scenarioScreen;
            if (screen) {
                screen.destroyScenarioScreen();
                crtOperatorDelete(this.scenarioScreen);
            }
            this.scenarioScreen = 0;
            const menu = new CMainMenuScreen().initMainMenu();
            this.mainMenu = menu;
            if (menu) {
                res = menu.openScreen();
                if (res !== 0) {
                    return res;
                }
            }
            res = PostMessageA(hwnd, 0x10, 0, 0);
            return res;
        }
        return res;
    }

    // Original: sub_41e790 at 0x41e790
    /** Forwards a click to preferences; on exit applies volumes and returns to the main menu. */
    handlePreferencesScreenClick(hwnd: Hwnd, x: number, y: number) {
        let res: any = (this.preferencesScreen as CPreferencesScreen).handleMouseDown(x, y);
        if (res !== 1) {
            return res;
        }
        const cfg = this.config;
        const musicVolume = cfg.getMusicVolume();
        G.cdAudio.setMusicLevel(musicVolume);
        const soundVolume = cfg.getSoundVolume();
        this.setSoundVolume(soundVolume);
        this.musicVolume = cfg.getMusicVolume();
        this.soundVolume = cfg.getSoundVolume();
        this.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        this.clearScreen(1, 0, 0);
        const prefs = this.preferencesScreen;
        if (prefs) {
            prefs.destroyPreferencesScreen();
            crtOperatorDelete(this.preferencesScreen);
        }
        this.preferencesScreen = 0;
        let menu = new CMainMenuScreen().initMainMenu();
        this.mainMenu = menu;
        if (menu && menu.openScreen() !== 0) {
            res = this.clearScreen(0, 0, 0);
            return res;
        }
        res = PostMessageA(hwnd, 0x10, 0, 0);
        return res;
    }

    // Original: sub_41e893 at 0x41e893
    /** Polls the start-net screen: joins, hosts or returns to the main menu. */
    pollStartNetScreen() {
        let res = (this.startNetScreen as CStartNetScreen).updateAndDraw();
        if (res === 1) {
            res = this.startNetSession(0);
            if (res === 0) {
                return res;
            }
            res = PostMessageA(G.mainWindow, 0x10, 0, 0);
            return res;
        }
        if (res === 2) {
            res = this.startNetSession(1);
            if (res === 0) {
                return res;
            }
            res = PostMessageA(G.mainWindow, 0x10, 0, 0);
            return res;
        }
        if (res === 3) {
            this.clearScreen(1, 0, 0);
            const screen = this.startNetScreen;
            if (screen) {
                screen.destroyStartNetScreen();
                crtOperatorDelete(this.startNetScreen);
            }
            this.startNetScreen = 0;
            let menu = new CMainMenuScreen().initMainMenu();
            this.mainMenu = menu;
            if (menu) {
                res = menu.openScreen();
                if (res !== 0) {
                    return res;
                }
            }
            res = PostMessageA(G.mainWindow, 0x10, 0, 0);
            return res;
        }
        return res;
    }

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

    // Original: sub_41e9c0 at 0x41e9c0
    /** Applies a volume level to every sound slot. */
    setSoundVolume(level: number) {
        let i = 0;
        do {
            this.soundSlots[i].setVolumeLevel(level);
            i = i + 1;
            // stops after the last of the 0xcd slots (stride 0x108)
        } while (ugt(0xd450, 0xe8 + Math.imul(i, 0x108)));
        return; // the original returns no value here
    }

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

    // Original: sub_41eaa0 at 0x41eaa0
    /** Stops a sound slot and rewinds it to position 0. */
    stopSound(slotIndex: number) {
        let idx = slotIndex;
        if (this.audio !== 0) {
            if (!((idx | 0) < 0xcd)) {
                idx = 0;
            }
            // UNVERIFIED: a negative index passes the signed bound check and indexes before the start of the
            // soundSlots array in the original; ported literally.
            const slot = this.soundSlots[idx];
            slot.stopSound();
            slot.rewind();
        }
        return; // the original returns no value here
    }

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

    // Original: sub_419a92 at 0x419a92
    /** Per-tick update of menu screens, server announce/keep-alive and the 5-second housekeeping. */
    tickMenusAndNetwork() {
        const now = readTickCount() | 0;
        if (this.newGameScreen) {
            this.newGameScreen.updateNetworkAnnouncements();
        }
        if (this.joinGameScreen) {
            this.joinGameScreen.updateJoinHandshake();
        }

        if (this.listCommunication !== 0) {
            if (this.packetQueue.isConnected() === 0) {
                const tick = readTickCount() | 0;
                const nextAnnounce = (this.lastAnnounceTick + 0x7d0) | 0;
                if (tick > nextAnnounce) {
                    const peerAddr = this.listCommunication.findFirstActivePeerAddress();
                    if (peerAddr) {
                        memmove(this.packetQueue.getServerAddress(), peerAddr, 0x10);
                        let packet = new CDatagram().initDatagram();
                        if (packet) {
                            const locationName = this.config.getLocationName();
                            const playerName = this.config.getPlayerName();
                            const clientId = this.listCommunication.getClientId();
                            // arguments are evaluated last to first, as in the original
                            const licenceId = this.listCommunication.getLicenceId();
                            packet.buildMsg78(licenceId, clientId, playerName, locationName);
                            this.packetQueue.enqueuePacket(packet);
                            this.lastAnnounceTick = readTickCount() | 0;
                        }
                    }
                }
            }
            this.packetQueue.updateQueue();
        }

        if (((this.lastHousekeepingTick + 0x1388) | 0) < now) {
            this.kickedGames.expireOldEntries();
            if (this.startNetScreen) {
                this.startNetScreen.checkServerReachable();
            }
            if (this.joinGameScreen !== 0 && this.isJoinPending !== 0) {
                this.joinRetryCount = (this.joinRetryCount + 1) | 0;
            }
            this.lastHousekeepingTick = now;
            if (G.housekeepingCounter > 4) {
                G.housekeepingCounter = 0;
            }
            G.housekeepingCounter = (G.housekeepingCounter + 1) | 0;
        }
        const netScreen = this.startNetScreen;
        if (netScreen) {
            return netScreen.resendPendingMessages();
        }
        return netScreen;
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

    // Original: sub_41d8f0 at 0x41d8f0
    // Finally runs tickMenusAndNetwork.
    /** Drains list-comm packets, dispatching each by type to screens, lists and info windows. */
    dispatchListCommPackets() {
        let message: any = 0;                              // the current incoming message (a CDatagram), or 0
        let infoWin: CInfoWindow | 0 = 0;                  // info window under construction
        let textBuf = "";
        let more = (message = (this.listCommunication as CCListCommunication).popIncomingMessage()) !== 0;

        // delete infoWin if it exists
        const discardNewInfoWindow = () => {
            if (infoWin !== 0) {
                if ((infoWin as CInfoWindow | 0) !== 0) {
                    infoWin.releaseSurface();
                    crtOperatorDelete(infoWin);
                }
            }
        };

        // delete the open info window and clear the pointer
        const deleteInfoWindow = () => {
            const openWindow = this.infoWindow;
            if (openWindow) {
                if (openWindow) {
                    (this.infoWindow as CInfoWindow).releaseSurface();
                    crtOperatorDelete(this.infoWindow);
                }
            }
            this.infoWindow = 0;
        };

        // new CInfoWindow with title string (9, strId) and an OK button
        const newInfoWindow = (strId: number) => {
            let win = new CInfoWindow();
            const str = G.stringTable.getString(TEXT_GROUP.APP, strId);
            win = win.initInfoWindow(str, 1);
            return win;
        };

        while (more) {
            let deletePacket = false;
            const msgType = message.getMessageType();
            if (msgType === 6) {
                const server = message.readMsg06TextAndPort();
                if (server !== null) {
                    this.hostAddress = server.host;
                    this.hostPort = server.port;
                }
                if (message !== 0) {
                    const pkt = message;
                    pkt.destroy(1);
                }
            } else if (msgType === 0xa) {
                if (this.isJoinPending !== 0) {
                    const win = newInfoWindow(0x27);             // string 9/0x27
                    infoWin = win;
                    if (win && win.openInfoWindow() !== 0) {
                        win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x28));   // "Selected game is deleted!"
                        win.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x29));   // "Try another game!"
                        this.replaceInfoWindow(win, 3);
                    } else {
                        discardNewInfoWindow();
                    }
                }
            } else if (msgType === 9) {
                if (this.infoWindow === 0) {
                    const win = newInfoWindow(0x2a);             // string 9/0x2a
                    if (win && win.openInfoWindow() !== 0) {
                        win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x2b));   // "Your game version is too old!"
                        const fmt = G.stringTable.getString(TEXT_GROUP.APP, 0x2c);   // "This version (%s) is not supported anymore!"
                        textBuf = format(fmt, MSG9_NAME_STRING);
                        win.setBodyLine(1, textBuf);
                        win.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x2d));   // "Your must update your game before you may play a..."
                        win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x2e));   // "Get current version from our www server."
                        win.setBodyLine(5, G.stringTable.getString(TEXT_GROUP.APP, 0x2f));   // "http://www.byteenchanters.net"
                        this.replaceInfoWindow(win, 4);
                    } else {
                        if (win) {
                            if (win) {
                                win.releaseSurface();
                                crtOperatorDelete(win);
                            }
                        }
                    }
                }
                deletePacket = true;
            } else if (msgType === 0x104) {
                deleteInfoWindow();
                const win = newInfoWindow(0x30);             // string 9/0x30
                infoWin = win;
                if (win && win.openInfoWindow() !== 0) {
                    win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x31));   // "There is already instance of game which has"
                    win.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0x32));   // "same license number as you."
                    win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x33));   // "License permits only one instance of game."
                    this.replaceInfoWindow(win, 4);
                } else {
                    discardNewInfoWindow();
                }
            } else if (msgType === 0x102) {
                deleteInfoWindow();
                const win = newInfoWindow(0x34);             // string 9/0x34
                infoWin = win;
                if (win && win.openInfoWindow() !== 0) {
                    win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x35));   // "Your game license is invalid!"
                    win.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x36));   // "Please, contact your license reseller."
                    win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x37));   // "Or our web site http://www.byteenchanters.net"
                    this.replaceInfoWindow(win, 4);
                } else {
                    discardNewInfoWindow();
                }
            } else if (msgType === 0x103) {
                deleteInfoWindow();
                const win = newInfoWindow(0x38);             // string 9/0x38
                infoWin = win;
                if (win && win.openInfoWindow() !== 0) {
                    win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x39));   // "Can't find your license!"
                    win.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0x3a));   // "Network game requires that you have obtained lic..."
                    win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x3b));   // "Contact your reseller or sales@byteenchanters.co..."
                    this.replaceInfoWindow(win, 7);
                } else {
                    discardNewInfoWindow();
                }
            } else if (msgType === 0x101) {
                deleteInfoWindow();
                const win = newInfoWindow(0x3c);             // string 9/0x3c
                infoWin = win;
                if (win && win.openInfoWindow() !== 0) {
                    win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x3d));   // "Can't verify your license!"
                    win.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0x3e));   // "Make sure that you have access to internet."
                    win.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x3f));   // "Firewall may prevent also your access to our ser..."
                    win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x40));   // "Check our web site http://www.byteenchanters.net"
                    this.replaceInfoWindow(win, 7);
                } else {
                    discardNewInfoWindow();
                }
            } else if (msgType === 0x7a || msgType === 0x7b) {
                const subType = message.readMsg7aOr7bSubWord();
                if (subType === null) {
                    deletePacket = true;
                } else {
                    const listKind = int16(subType);
                    if (listKind === 0) {
                        this.gameList.handleGameListPacket(message);
                    } else if (listKind === 1) {
                        this.serverList.processGameListPacket(message);
                    } else {
                        deletePacket = true;
                    }
                }
            } else if (msgType === 0x79) {
                const reply = message.readMsg79();
                if (reply !== null) {
                    if (int16(reply.status) === 1) {
                        const netScreen = this.startNetScreen;
                        if (netScreen) {
                            netScreen.setOnlinePlayerCount(reply.count);
                        }
                        if (this.packetQueue.isConnected() === 0) {
                            this.packetQueue.markConnected();
                            const blk = this.packetQueue.getServerAddress();
                            message.copyPeerAddressTo(blk);
                        }
                    }
                    this.packetQueue.handleServerReply(message);
                }
            } else if (msgType === 0x7c) {
                if (this.newGameScreen !== 0) {
                    handleNewGameScreenMessage(this.newGameScreen, message);
                }
            } else if (msgType === 0x7e) {
                this.packetQueue.handleServerReply(message);
            } else {
                if (this.newGameScreen !== 0) {
                    handleNewGameScreenMessage(this.newGameScreen, message);
                } else {
                    const netScreen = this.startNetScreen;
                    if (netScreen) {
                        netScreen.handleNetworkPacket(message);
                    } else {
                        deletePacket = true;
                    }
                }
            }
            if (deletePacket) {
                if (message !== 0) {
                    const pkt = message;
                    pkt.destroy(1);
                }
            }
            more = (message = (this.listCommunication as CCListCommunication).popIncomingMessage()) !== 0;
        }

        return this.tickMenusAndNetwork();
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

