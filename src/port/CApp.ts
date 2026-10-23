// The application object: owns DirectDraw, DirectSound, the main window and its message handler, the fonts and
// cursors, the menu/game screens, sound effects, settings (CAppConfig) and the network session startup.
// Embedded sub-objects (config, stats, lists, sound slots) are nested objects created by the layout initializer.
// Original: size 0x10844, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32, ro_u8 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { byteN, cadd, cbyte, highInt16, highUint16, idiv32, int16, int8, localRef, pack16, rd32, ref, setByteN, uge, ugt, uint16, ule, ult, wr32 } from "../runtime/mem.js";
import { CreateFontA, CreateWindowExA, DefWindowProcA, DeleteObject, DirectDrawCreate, DirectSoundCreate, GetKeyState, GetStockObject, GetSystemMetrics, GetTextExtentPoint32A, KillTimer, LoadCursorA, LoadIconA, PostMessageA, PostQuitMessage, RegisterClassA, SelectObject, SetCursor, SetTimer, ShowWindow, Sleep, UpdateWindow } from "../runtime/win32.js";
import { restoreAppSurfaces, setCdMusicMode, shutdownAppWindow } from "./app.js";
import { CAddPlayerControl, CCDAudio, CCListCommunication, CCUDPGameCommunication, CCUDPGameServerComm, CCreditsScreen, CDatagram, CGameEndScreen, CGameScreen, CInfoWindow, CJoinGameScreen, CLicenceScreen, CMainMenuScreen, CMapSetupControl, CNewGameScreen, CPacket, CPreferencesScreen, CScenarioScreen, CStartNetScreen, CVideoPlayer, CVoiceMessageCommand, CWorld, destroySoundSlotArray, handleNewGameScreenMessage, prepareStartNetScreen } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, crtSleep, crtVecCtor, fclose, fopen, memmove, memset, sprintf, strcpy, strlen } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { copyTextLineAlt, drawShadowedTextAligned, translateCharCode } from "./text.js";
import { appendErrorLog } from "./textLog.js";
import { emptyAppConfigDtor, emptyProcedure } from "./trivial.js";
// </imports>
import type { CGameObject, CTextWidget } from "./classes.ts";

// CApp has no vtable; its member functions are methods of this class (create one with new CApp()).
export class CApp {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4072c0 at 0x4072c0
    /** Stores the focused text widget pointer and returns it. */
    setFocusedWidget(widget: CTextWidget | 0) {
        this.focusedWidget = widget;
        return widget;
    }

    // Original: sub_407800 at 0x407800
    /** Returns the DirectDraw primary surface. */
    getPrimarySurface() {
        return this.primarySurface;
    }

    // Original: sub_407820 at 0x407820
    /** Returns the IDirectDraw object. */
    getDirectDraw() {
        return this.directDraw;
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
    // CWorld notification callback, registered while a world loads. On code 0x400 it creates the game screen.
    /** World callback: on notification code 0x400 creates the game screen. */
    onWorldLoadNotify(unused1: number, code: number) {
        if ((code & 0xffff) === 0x400) {
            this.createGameScreen();
        }
        return; // the original returns no value here
    }

    // Original: sub_419310 at 0x419310
    // CWorld notification callback used once the game screen exists. Unless the low word of code is 0x800, posts
    // message 0x3e9 to the main window with wParam = (int16)code sign-extended and lParam = value.
    // Returns a 16-bit value.
    /** World callback: posts message 0x3e9 (code, value) to the main window unless code is 0x800. */
    forwardWorldNotify(value: CGameObject, code: number) {
        const code16 = code & 0xffff;
        if (code16 !== 0x800) {
            const postResult = PostMessageA(G.data_477998, 0x3e9, (code16 << 16) >> 16, value);
            // UNVERIFIED: on this path the original returns the low word of PostMessageA's result (no caller uses it).
            return postResult & 0xffff;
        }
        return code16;
    }

    // Original: sub_419337 at 0x419337
    /** CApp constructor: builds embedded sub-objects and zeroes the fields; returns this. */
    initApp(): any {
        this.gameList.initSortedList();
        // 0xcd CSoundSlot, stride 0x108, ctor sub_408550, no dtor.
        crtVecCtor(this.soundSlots, 0x108, 0xcd, 0x408550, 0);
        this.config.initAppConfig();
        this.stats.initStats();
        this.packetQueue.initPacketQueue();
        this.serverList.initSortedList();
        this.playerList.initObjList();
        this.kickedGames.initKickedGameList();
        this.directDraw = 0;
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
        this.directSound = zeroVal;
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
    /** CApp destructor: deletes screens, world, comm, fonts, surfaces and sub-objects. */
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
                const obj = this.gameComm;
                obj.destroy(1);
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
        if (this.font14) {
            DeleteObject(this.font14);
            this.font14 = 0;
        }
        if (this.font16) {
            DeleteObject(this.font16);
            this.font16 = 0;
        }
        if (this.font24Bold) {
            DeleteObject(this.font24Bold);
            this.font24Bold = 0;
        }
        if (this.font16Bold) {
            DeleteObject(this.font16Bold);
            this.font16Bold = 0;
        }
        if (this.font28Bold) {
            DeleteObject(this.font28Bold);
            this.font28Bold = 0;
        }
        if (this.directSound) {
            const obj = this.directSound;
            obj.release();
            this.directSound = 0;
        }
        if (this.directDraw !== 0) {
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
            if (this.primarySurface) {
                const obj = this.primarySurface;
                obj.release();
                this.primarySurface = 0;
            }
            // no null test (guarded by the check above)
            const obj = this.directDraw;
            obj.release();
            this.directDraw = 0;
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
        if (G.data_477998 === value) {
            return value;
        }
        value = this.timerPeriodMs;
        if (value === oldPeriod) {
            return value;
        }
        KillTimer(G.data_477998, 1);
        return SetTimer(G.data_477998, 1, this.timerPeriodMs, 0);
    }

    // Original: sub_4199f0 at 0x4199f0
    // x and y are read as 16-bit values by the credits screen.
    /** Forwards a click to the credits screen; on exit returns to the main menu. */
    handleCreditsClick(hwnd: any, x: number, y: number) {
        // No null test of creditsScreen before the call.
        let res = this.creditsScreen.handleClick(x, y);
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
            res = menu.openScreen(this.directDraw);
            if (res !== 0) {
                return res;
            }
        }
        return PostMessageA(hwnd, 0x10, 0, 0);
    }

    // Original: sub_419c00 at 0x419c00
    // Clears the back buffer with a colour-fill Blt; if present, optionally draws message centred, flips, clears
    // again and optionally sleeps 1 s.
    /** Clears the back buffer; optionally draws a centred message, flips and sleeps 1 s. */
    clearScreen(present: number, message: number, pause: number) {
        // DDBLTFX: dwSize = field_0x0, dwFillColor = field_0x50.
        // UNVERIFIED: the other DDBLTFX members are uninitialised in the original (never written here); 0 here.
        const bltFx = zeroInit({}, 'W32_DDBLTFX');
        bltFx.field_0x0 = 0x64;
        bltFx.field_0x50 = 0;
        let surface = this.backBuffer;
        let res = surface.blt(0, 0, 0, 0x1000400, bltFx);
        if (present === 0) {
            return res;
        }
        const hdc = localRef(0);                          // HDC out-param
        surface = this.backBuffer;
        res = surface.getDC(hdc);
        if (res === 0) {
            if (message) {
                res = G.data_477994.getFont(2);
                const oldFont = SelectObject(hdc.get(), res);
                // SIZE (cx = field_0x0, cy = field_0x4); GetTextExtentPoint32A writes it before it is read.
                const textSize = zeroInit({}, 'W32_SIZE');
                res = strlen(message);
                GetTextExtentPoint32A(hdc.get(), message, res, textSize);
                SelectObject(hdc.get(), oldFont);
                const boxW = (textSize.field_0x0 + 0xa) | 0;
                const half = (textSize.field_0x0 - (textSize.field_0x0 >> 31)) >> 1;
                const textX = 0x190 - half;
                drawShadowedTextAligned(hdc.get(), message, textX, 0x122, boxW, 2, 2);
            }
            const dcSurface = this.backBuffer;
            dcSurface.releaseDC(hdc.get());
        }
        this.flipPrimarySurface();
        const fillSurface = this.backBuffer;
        res = fillSurface.blt(0, 0, 0, 0x1000400, bltFx);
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
    // DirectDraw (cooperative level, display mode, flipping primary + back buffer), then either the network start
    // or the "Welcome.avi" player (CVideoPlayer), and the frame timer.
    /** Second-phase init: cursors, config, window, fonts, DirectDraw, then intro or net start. */
    initWindowAndDisplay(hInstance: any, nCmdShow: number, launchNetwork: number, hostAddress: number): any {
        this.arrowCursor = LoadCursorA(hInstance, 0x478a53);       // "ArrowCur"
        this.gotoCursor = LoadCursorA(hInstance, 0x478a4b);       // "GotoCur"
        this.attackCursor = LoadCursorA(hInstance, 0x478a42);       // "AttackCu"
        this.protectCursor = LoadCursorA(hInstance, 0x478a38);       // "ProtectCu"
        // "Capone.config"
        let esi = this.config.loadConfigFile(ro_u32(0x4779ac));
        if (G.data_4779b4 !== 0) {
            this.config.setPlayerName(G.data_4e4dcc);
        }
        this.musicVolume = this.config.getMusicVolume();
        this.soundVolume = this.config.getSoundVolume();
        if (G.data_4a0e54.openDevice() === 0) {
            appendErrorLog(0x478a5c, 0);                        // "Couldn't initialize CD Audio."
        }
        if (esi !== 0) {
            return 0;
        }
        // Every WNDCLASSA field is written before RegisterClassA.
        const wndClass = zeroInit({}, 'W32_WNDCLASSA');
        wndClass.field_0x0 = 3;
        wndClass.field_0x4 = 0x4192b0;                        // lpfnWndProc, as a code address
        const zeroVal = 0;
        wndClass.field_0x8 = zeroVal;
        wndClass.field_0xc = zeroVal;
        wndClass.field_0x10 = hInstance;
        wndClass.field_0x14 = LoadIconA(hInstance, 0x478a8f);
        wndClass.field_0x18 = LoadCursorA(0, 0x478a86);
        wndClass.field_0x1c = GetStockObject(4);
        wndClass.field_0x20 = 0;
        wndClass.field_0x24 = 0x478a7a;                       // lpszClassName "Legal Crime"
        RegisterClassA(wndClass);
        // SM_CYSCREEN (1) is queried before SM_CXSCREEN (0).
        const screenH = GetSystemMetrics(1);
        const screenW = GetSystemMetrics(0);
        esi = CreateWindowExA(0, 0x478a7a, 0x476950, 0x80000000, 0, 0, screenW, screenH, 0, 0, hInstance, 0);
        if (!esi) {
            appendErrorLog(0x478af6, 0x397);                    // "Window creation failed!"
            return 0;
        }
        G.data_477998 = esi;
        ShowWindow(esi, nCmdShow);
        UpdateWindow(esi);
        // Fonts: all "Arial", charset 0xcc (Cyrillic)
        this.font14 = CreateFontA(0xe, 0, 0, 0, 0x190, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font14 === 0) {
            appendErrorLog(0x478b0e, 0x3ac);                    // "Font loading failed!"
            return shutdownAppWindow(esi);
        }
        this.font16 = CreateFontA(0x10, 0, 0, 0, 0x1f4, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font16 === 0) {
            appendErrorLog(0x478b0e, 0x3b8);
            return shutdownAppWindow(esi);
        }
        this.font24Bold = CreateFontA(0x18, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font24Bold === 0) {
            appendErrorLog(0x478b0e, 0x3c4);
            return shutdownAppWindow(esi);
        }
        this.font16Bold = CreateFontA(0x10, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font16Bold === 0) {
            appendErrorLog(0x478b0e, 0x3d0);
            return shutdownAppWindow(esi);
        }
        this.font28Bold = CreateFontA(0x1c, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font28Bold === 0) {
            appendErrorLog(0x478b0e, 0x3dd);
            return shutdownAppWindow(esi);
        }
        // writes directDraw
        if (DirectDrawCreate(0, ref(this, 'field_0x0'), 0) !== 0) {
            appendErrorLog(0x478b23, 0x3e7);                    // "Direct draw initialization failed!"
            return shutdownAppWindow(esi);
        }
        // DDSCL_EXCLUSIVE | DDSCL_FULLSCREEN
        const dd = this.directDraw;
        if (dd.setCooperativeLevel(esi, 0x11) !== 0) {
            appendErrorLog(0x478b46, 0x440);                    // "Direct draw cooperation level setting failed!"
            return shutdownAppWindow(esi);
        }
        // 800x600, 16 bpp
        const dd_2 = this.directDraw;
        if (dd_2.setDisplayMode(0x320, 0x258, 0x10) !== 0) {
            appendErrorLog(0x478b74, 0x44d);                    // "Can't set display mode to 800*600*8!"
            return shutdownAppWindow(esi);
        }
        // UNVERIFIED: the original writes only DDSURFACEDESC dwSize, dwFlags, dwBackBufferCount and ddsCaps; every
        // other field is stack garbage passed to CreateSurface (zero here).
        const surfDesc = zeroInit({}, 'W32_DDSURFACEDESC');
        surfDesc.field_0x0 = 0x6c;
        surfDesc.field_0x4 = 0x21;
        surfDesc.field_0x68 = 0x218;
        surfDesc.field_0x14 = 1;
        // writes primarySurface
        const dd_3 = this.directDraw;
        if (dd_3.createSurface(surfDesc, ref(this, 'field_0x4'), 0) !== 0) {
            appendErrorLog(0x478b99, 0x45b);                    // "Primary surface creation failed!"
            return shutdownAppWindow(esi);
        }
        // DDSCAPS dwCaps = DDSCAPS_BACKBUFFER
        const bbCaps = zeroInit({}, 'W32_DDSCAPS');
        bbCaps.field_0x0 = 4;
        // writes backBuffer
        const surf = this.primarySurface;
        if (surf.getAttachedSurface(bbCaps, ref(this, 'field_0x8')) !== 0) {
            appendErrorLog(0x478bba, 0x463);                    // "Back surface creation failed!"
            return shutdownAppWindow(esi);
        }
        this.clearScreen(1, 0, 0);
        const loadingMsg = G.data_4a0cc0.getString(9, 0);
        this.clearScreen(1, loadingMsg, 0);
        if (launchNetwork !== 0) {
            if (this.startNetworkFromCommandLine(hostAddress) === 0) {
                appendErrorLog(0x478a9c, 0x46d);                // "KALI starting failed!"
                return shutdownAppWindow(esi);
            }
        } else {
            let videoWin = new CVideoPlayer().initVideoPlayer(0x478ab2);
            this.videoPlayer = videoWin;
            if (!(videoWin && videoWin.openVideoWindow(esi, hInstance) !== 0)) {
                appendErrorLog(0x478abe, 0x4a3);                // "Out of memory while allocation memory to video display!"
                return shutdownAppWindow(esi);
            }
        }
        if (SetTimer(esi, 1, this.timerPeriodMs, 0) === 0) {
            appendErrorLog(0x478bd8, 0x4b9);                    // "Flipping timer setting failed!"
            return shutdownAppWindow(esi);
        }
        return 1;
    }

    // Original: sub_41a4d0 at 0x41a4d0
    // No null test.
    /** Releases the IDirectSound object. */
    releaseDirectSound() {
        const sound = this.directSound;
        const refCount = sound.release();
        this.directSound = 0;
        return refCount;
    }

    // Original: sub_41a4f0 at 0x41a4f0
    // Fills the global WAVEFORMATEX (PCM, 2 ch, 22050 Hz, 16 bit) and DSBUFFERDESC, creates the primary buffer
    // (G.data_4a0f8c), then loads the sound slots. Returns the result of the last call; callers ignore it.
    /** Creates the DirectSound primary buffer (22050 Hz stereo 16-bit) and loads sound slots. */
    initDirectSound(): any {
        memset(G.data_4a0f78, 0, 0x12);
        G.data_4a0f78.field_0x0 = 1;                        // wFormatTag = PCM
        G.data_4a0f78.field_0x2 = 2;
        G.data_4a0f78.field_0x4 = 0x5622;
        const blockAlign = 4;
        G.data_4a0f78.field_0xc = blockAlign;
        G.data_4a0f78.field_0x8 = Math.imul(blockAlign, G.data_4a0f78.field_0x4) >>> 0;
        G.data_4a0f78.field_0xe = 0x10;
        // The original clears 0x14 bytes in one memset, spanning the buffer pointer G.data_4a0f8c and the first
        // 0x10 bytes of the DSBUFFERDESC G.data_4a0f90; here they are two globals, so it is split in two.
        G.data_4a0f8c = 0;
        memset(G.data_4a0f90, 0, 0x10);
        G.data_4a0f90.field_0x0 = 0x14;
        G.data_4a0f90.field_0x4 = 1;
        G.data_4a0f90.field_0x8 = 0;
        const zeroVal = 0;
        G.data_4a0f90.field_0x10 = zeroVal;
        // writes directSound
        let hr = DirectSoundCreate(zeroVal, ref(this, 'field_0xe4'), zeroVal);
        if (hr !== 0) {
            return hr;
        }
        // DSSCL_PRIORITY
        const ds = this.directSound;
        if (ds.setCooperativeLevel(G.data_477998, 2) !== 0) {
            return appendErrorLog(0x478c47, 0x501);             // "Direct sound cooperation level setting failed!"
        }
        const ds_2 = this.directSound;
        if (ds_2.createSoundBuffer(G.data_4a0f90, ref(G, 'data_4a0f8c'), 0) !== 0) {
            return appendErrorLog(0x478c1b, 0x4fa);             // "Couldn't create DirectSound primary buffer."
        }
        const buf = G.data_4a0f8c;
        if (buf.setFormat(G.data_4a0f78) !== 0) {
            return appendErrorLog(0x478bf7, 0x4f5);             // "Couldn't set correct output format."
        }
        this.loadSoundSlots(0);
        const buf_2 = G.data_4a0f8c;
        hr = buf_2.setVolume(0);
        return hr;
    }

    // Original: sub_41a7d6 at 0x41a7d6
    // Acts on the menu's choice 1..5. Each return keeps the original's return value; the caller ignores it.
    /** Forwards a click to the main menu and opens the chosen screen (licence, net, prefs...). */
    handleMainMenuClick(hwnd: any, x: number, y: number) {
        let res: any = this.mainMenu.handleClick(x, y);
        let ebx: any = (res - 1) | 0;
        if (ugt(ebx, 4)) {
            return res;
        }
        switch (ebx) {
        case 1: {
            ebx = fopen(0x478c90, 0x478c9b);
            if (ebx === 0) {
                ebx = new CLicenceScreen().initLicenceScreen();
                this.licenceScreen = ebx;
                this.clearScreen(1, 0, 0);
                if (this.mainMenu) {
                    this.mainMenu.releaseSurfaces();
                    crtOperatorDelete(this.mainMenu);
                }
                this.mainMenu = 0;
                const screen = this.licenceScreen;
                if (!screen) {
                    return appendErrorLog(0x478cc2, 0x576);     // "Out of memory while allocation memory to licence input!"
                }
                res = screen.setupLicenceScreen(this.directDraw);
                if (res !== 0) {
                    return res;
                }
                return appendErrorLog(0x478c9d, 0x57b);         // "Licence input initialization failed!"
            }
            fclose(ebx);
            let skipToPost = false;                         // skip straight to the WM_CLOSE post below
            if (this.listCommunication === 0) {
                ebx = new CCListCommunication().initListCommunication(0x31de);
                this.listCommunication = ebx;
                if (!ebx) {
                    skipToPost = true;
                } else {
                    res = ebx.start();
                    if (res !== 0) {
                        skipToPost = true;
                    }
                }
            }
            if (!skipToPost) {
                ebx = new CStartNetScreen().initStartNetScreen();
                this.startNetScreen = ebx;
                this.clearScreen(1, 0, 0);
                if (this.mainMenu) {
                    this.mainMenu.releaseSurfaces();
                    crtOperatorDelete(this.mainMenu);
                }
                this.mainMenu = 0;
                const screen = this.startNetScreen;
                if (screen) {
                    res = prepareStartNetScreen(screen, this.directDraw);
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
            const screen = 0;
            this.mainMenu = screen;
            this.clearScreen(1, screen, screen);
            ebx = new CScenarioScreen().initScenarioScreen();
            this.scenarioScreen = ebx;
            if (ebx) {
                res = ebx.openScenarioScreen(this.directDraw);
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
            ebx = new CPreferencesScreen().initPreferencesScreen();
            this.preferencesScreen = ebx;
            if (ebx) {
                res = ebx.openScreen(this.directDraw);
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
            ebx = new CCreditsScreen().initCreditsScreen();
            this.creditsScreen = ebx;
            if (ebx) {
                res = ebx.openScreen(this.directDraw);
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
            CCDAudio.prototype.stop.call(G.data_4a0e54);
            res = PostMessageA(hwnd, 0x10, 0, 0);
            return res;
        }
        }
        res = PostMessageA(hwnd, 0x10, 0, 0);
        return res;
    }

    // Original: sub_41ab30 at 0x41ab30
    /** Forwards a click to the game screen; posts WM_CLOSE when it returns 1. */
    handleGameScreenClick(hwnd: any, x: number, y: number) {
        let res = this.gameScreen.onLeftButtonDown(x, y);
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
    /** Returns font handle 0..4; out-of-range indices give font 1. */
    getFont(fontIndex: number) {
        if (ugt(fontIndex, 4)) {
            return this.font16;
        }
        switch (fontIndex) {
        case 0: return this.font14;
        case 1: return this.font16;
        case 2: return this.font24Bold;
        case 3: return this.font16Bold;
        case 4: return this.font28Bold;
        }
    }

    // Original: sub_41abb0 at 0x41abb0
    // On result 1: if a comm object exists it sends a CPacket, stops and deletes the comm object; deletes the
    // game-end screen; then opens either the start-net screen (after the comm path) or the scenario screen. Posts
    // WM_CLOSE to hwnd when the new screen fails.
    /** Forwards a click to the game-end screen; on exit opens the start-net or scenario screen. */
    handleGameEndScreenClick(hwnd: any, x: number, y: number) {
        let esi: any = 0;
        let res: any = this.gameEndScreen.handleClick(x, y);
        if (res !== 1) {
            return res;
        }
        this.clearScreen(1, esi, esi);
        if (this.gameComm !== esi) {
            esi = new CPacket().initPacket();
            if (esi) {
                const playerName = this.config.getPlayerName();
                esi.writeNoticeMessage(playerName, this.gameEndMessage, 0);
                const obj = this.gameComm;
                res = obj.sendPacket(esi);
                if (res === 0 && esi) {
                    esi.destroy(1);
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
            esi = 1;
        }
        if (this.gameEndScreen) {
            this.gameEndScreen.destroyGameEndScreen();
            crtOperatorDelete(this.gameEndScreen);
        }
        this.gameEndScreen = 0;
        if (esi === 0) {
            esi = new CScenarioScreen().initScenarioScreen();
            this.scenarioScreen = esi;
            this.clearScreen(1, 0, 0);
            const obj = this.scenarioScreen;
            if (obj) {
                res = obj.openScenarioScreen(this.directDraw);
                if (res !== 0) {
                    return res;
                }
            }
            res = PostMessageA(hwnd, 0x10, 0, 0);
            return res;
        }
        let skipToPost = false;                             // skip straight to the WM_CLOSE post below
        if (this.listCommunication === 0) {
            esi = new CCListCommunication().initListCommunication(0x31de);
            this.listCommunication = esi;
            if (!esi) {
                skipToPost = true;
            } else {
                res = esi.start();
                if (res !== 0) {
                    skipToPost = true;
                }
            }
        }
        if (!skipToPost) {
            esi = new CStartNetScreen().initStartNetScreen();
            this.startNetScreen = esi;
            this.clearScreen(1, 0, 0);
            const obj = this.startNetScreen;
            if (obj) {
                res = prepareStartNetScreen(obj, this.directDraw);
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
    windowProc(hwnd: any, msg: number, wParam: any, lParam: any) {
        let keyCode = wParam;
        let ebx: any = 0;
        let phaseChanged = 0;
        let elapsed = 0;
        let clickResult = 0;
        let rc = 0;
        // The mouse y passed to the click handlers: the original pushes a dword whose low 16 bits are hi16(lParam).
        // UNVERIFIED: its high 16 bits come from the caller's stack and cannot be reproduced; 0 is used. The callees
        // read only the low word.
        const s3hi = highUint16(lParam);

        // Shared tail blocks (targets of several jumps in the original), named by their original address; each
        // is followed by `break dflt`.
        const loc_41b063 = () => {
            PostMessageA(hwnd, 0x10, 0, 0);
        };
        const loc_41be41 = () => {
            PostMessageA(G.data_477998, 0x10, 0, 0);
        };
        // CD music level from the config, then sound 0xa
        const loc_41bb74 = () => {
            const r = this.config.getMusicVolume();
            G.data_4a0e54.setMusicLevel(r);
            this.playSound(0xa, ebx);
        };
        // tail of the WM_TIMER handler
        const loc_41b174 = () => {
            const c = this.infoWindow;
            if (c) {
                c.drawInfoWindow();
            }
            this.flipPrimarySurface();
            this.retuneFrameTimer();
        };
        const loc_41b349 = () => {
            G.data_4a0e54.setMusicLevel(this.musicVolume);
        };
        // apply soundVolume to every sound slot
        const loc_41bcaf = () => {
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
        // Opens a new main menu (WM_KEYDOWN while the video plays, and message 0x4c8), then loc_41bb74; on failure
        // posts WM_CLOSE first.
        const newMenu408ea0 = () => {
            let p = new CMainMenuScreen().initMainMenu();
            this.mainMenu = p;
            if (p && p.openScreen(this.directDraw) !== 0) {
                loc_41bb74();
                return;
            }
            PostMessageA(hwnd, 0x10, ebx, ebx);
            loc_41bb74();
        };
        // Opens a new start-net screen; on failure posts WM_CLOSE (loc_41be41).
        const newScreen433db0 = () => {
            let p = new CStartNetScreen().initStartNetScreen();
            ebx = p;
            this.startNetScreen = p;
            if (p && prepareStartNetScreen(p, this.directDraw) !== 0) {
                return;
            }
            loc_41be41();
        };

        dflt: {
            if (msg === 0x1c) {                              // WM_ACTIVATEAPP
                this.isActive = keyCode;
                if (keyCode !== 0) {
                    break dflt;
                }
                this.primarySurface.setPalette(ebx);  // ebx is 0 here
                break dflt;
            }
            if (msg === 1) {                               // WM_CREATE
                break dflt;
            }
            if (msg === 0x20) {                              // WM_SETCURSOR
                ebx = this.cursorIndex;
                if (ugt(ebx, 3)) {
                    SetCursor(this.arrowCursor);
                    return 1;
                }
                switch (ebx) {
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
                if (this.world !== ebx) {
                    ebx = readTickCount();
                    this.world.runSchedulerTick(this.schedulerStepMs);
                    elapsed = (readTickCount() - ebx) | 0;
                    const lastPhase = this.lastSyncPhase;
                    rc = int8(this.world.getSyncPhase());
                    if (lastPhase !== rc) {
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
                    this.startNetScreen.updateGameConnection();
                }
                if (this.isActive === 0) {
                    this.retuneFrameTimer();
                    break dflt;
                }
                if (this.isInGame !== 0) {
                    if (this.hasGameStarted === 0) {
                        const w = this.world;
                        if (w) {
                            if (int8(w.getSyncPhase()) > 0) {
                                this.hasGameStarted = 1;
                            }
                        }
                    }
                    if (this.gameScreen === 0) {
                        loc_41b174();
                        break dflt;
                    }
                    if (this.hasGameStarted !== 0 && this.world.isGameRunning() === 0 && this.infoWindow === 0) {
                        ebx = this.world.getStartingMoney();
                        const str = G.data_4a0cc0.getString(9, 1);
                        // UNVERIFIED: original can overflow gameEndMessage here (unbounded strcpy)
                        strcpy(this.gameEndMessage, str);
                        if (this.gameComm !== 0) {
                            this.teardownGameSession(1);
                        } else {
                            this.teardownGameSession(0);
                        }
                        let endScreen = new CGameEndScreen().initGameEndScreen(ebx);
                        this.gameEndScreen = endScreen;
                        if (endScreen && endScreen.openScreen(this.directDraw) !== 0) {
                            loc_41b174();
                            break dflt;
                        }
                        loc_41b063();
                        break dflt;
                    }
                    ebx = readTickCount();
                    this.gameScreen.runFrame(phaseChanged);
                    elapsed = (readTickCount() - ebx) | 0;
                    if (elapsed > 0) {
                        this.frameTimeSum = (this.frameTimeSum + elapsed) | 0;
                        this.frameSamples = (this.frameSamples + 1) | 0;
                    }
                    loc_41b174();
                    break dflt;
                }
                // no game running; tick the menu screens
                let c = this.scenarioScreen;
                if (c) {
                    c.drawScenarioScreen();
                }
                c = this.licenceScreen;
                if (c) {
                    c.drawLicenceScreen();
                }
                c = this.mainMenu;
                if (c) {
                    c.drawScreen();
                }
                c = this.creditsScreen;
                if (c) {
                    c.drawScreen();
                }
                c = this.preferencesScreen;
                if (c) {
                    c.drawScreen();
                }
                c = this.newGameScreen;
                if (c) {
                    c.drawScreen();
                }
                c = this.joinGameScreen;
                if (c) {
                    c.drawFrame();
                }
                c = this.videoPlayer;
                if (c) {
                    emptyProcedure();
                }
                if (this.startNetScreen !== 0) {
                    this.pollStartNetScreen();
                }
                c = this.gameEndScreen;
                if (c) {
                    c.drawScreen();
                }
                loc_41b174();
                break dflt;
            }
            if (msg === 0x102 || msg === 0x103) {             // WM_CHAR / WM_DEADCHAR
                if (this.isCharTranslationOn !== ebx) {
                    keyCode = translateCharCode(keyCode);
                }
                const c = this.focusedWidget;
                // UNVERIFIED: for char codes outside the CRT ctype table the original reads past 0x49f45d (ported literally).
                if (c && c.getWidgetKind() === 0 && (ro_u8(0x49f45d + keyCode) & 0x20) === 0) {
                    this.focusedWidget.handleKey(keyCode, lParam);
                    break dflt;
                }
                if (keyCode !== 9) {
                    break dflt;
                }
                if (this.hasGameStarted === ebx) {
                    break dflt;
                }
                if (this.gameScreen === ebx) {
                    break dflt;
                }
                if ((int16(GetKeyState(0x11)) >>> 16) !== 0) {
                    break dflt;
                }
                this.gameScreen.selectNextObject();
                break dflt;
            }
            if (msg === 0x100) {                             // WM_KEYDOWN
                if (this.videoPlayer !== ebx) {
                    const edx = this.videoPlayer;
                    if (edx) {
                        edx.destroyVideoWindow();
                        crtOperatorDelete(this.videoPlayer);
                    }
                    this.videoPlayer = ebx;
                    this.clearScreen(1, ebx, ebx);
                    this.initDirectSound();
                    newMenu408ea0();
                    break dflt;
                }
                if (keyCode === 0xd) {
                    let c = this.gameScreen;
                    if (c) {
                        c.toggleChatEntry(ebx);
                    }
                    c = this.startNetScreen;
                    if (c) {
                        c.sendChatInput();
                    }
                    c = this.gameEndScreen;
                    if (c) {
                        c.submitChatText(ebx);
                    }
                }
                // UNVERIFIED: for key codes outside the CRT ctype table the original reads past 0x49f45d (ported literally).
                const c874 = this.focusedWidget;
                if (c874 && c874.getWidgetKind() === 0 &&
                    ((ro_u8(0x49f45d + keyCode) & 0x20) !== 0 || (lParam & 0x1000000) !== 0)) {
                    rc = this.focusedWidget.handleKey(keyCode, lParam);
                    if (rc !== 0) {
                        break dflt;
                    }
                }
                if ((lParam & 0x1000000) !== 0) {
                    ebx = (keyCode - 0x21) | 0;
                    if (ugt(ebx, 7)) {
                        break dflt;
                    }
                    switch (ebx) {
                        case 4: {                           // VK_LEFT
                            const c = this.gameScreen;
                            if (c) {
                                c.scrollViewHalfPage(3);
                            }
                            break dflt;
                        }
                        case 5: {                           // VK_UP
                            const c = this.gameScreen;
                            if (c) {
                                c.scrollViewHalfPage(0);
                            }
                            break dflt;
                        }
                        case 6: {                           // VK_RIGHT
                            const c = this.gameScreen;
                            if (c) {
                                c.scrollViewHalfPage(1);
                            }
                            break dflt;
                        }
                        case 7: {                           // VK_DOWN
                            const c = this.gameScreen;
                            if (c) {
                                c.scrollViewHalfPage(2);
                            }
                            break dflt;
                        }
                    }
                    // entries 0..3: VK_PRIOR, VK_NEXT, VK_END, VK_HOME
                    if ((int16(GetKeyState(0x11)) >>> 16) !== 0) {
                        ebx = (keyCode - 0x21) | 0;
                        if (!ugt(ebx, 3)) {
                            switch (ebx) {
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
                        loc_41bcaf();
                        break dflt;
                    }
                    if ((int16(GetKeyState(0x10)) >>> 16) !== 0) {
                        ebx = (keyCode - 0x21) | 0;
                        if (!ugt(ebx, 3)) {
                            switch (ebx) {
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
                        loc_41b349();
                        break dflt;
                    }
                    const c4c = this.gameScreen;
                    if (c4c) {
                        c4c.zoomViewByKey(keyCode);
                    }
                    break dflt;
                }
                if (keyCode === 0x1b) {                         // VK_ESCAPE
                    if (this.mainMenu !== ebx) {
                        PostMessageA(hwnd, 0x10, ebx, ebx);
                    }
                    let c = this.gameScreen;
                    if (c) {
                        c.toggleChatEntry(1);
                    }
                    c = this.gameEndScreen;
                    if (c) {
                        c.submitChatText(1);
                    }
                    c = this.newGameScreen;
                    if (c) {
                        c.clearFocusedTextInput();
                    }
                    c = this.joinGameScreen;
                    if (c) {
                        c.clearFocusedChatInput();
                    }
                    c = this.startNetScreen;
                    if (c) {
                        c.clearChatInput();
                    }
                    break dflt;
                }
                if (keyCode >= 0x70 && keyCode <= 0x77) {           // VK_F1..VK_F8 (eight identical blocks)
                    // k = 0..7 is the voice message each block sends
                    const k = (keyCode - 0x70) | 0;
                    if (this.isInGame === ebx) {
                        break dflt;
                    }
                    if (this.world === ebx) {
                        break dflt;
                    }
                    if (k === 0 && this.gameComm === ebx) {   // VK_F1 only
                        const c = this.gameScreen;
                        if (c) {
                            c.openInfoWindow(ebx);
                        }
                        break dflt;
                    }
                    ebx = new CVoiceMessageCommand().initVoiceMessageCommand(this.world, k);
                    this.world.issueCommand(ebx);
                    break dflt;
                }
                if (keyCode === 0x78 || keyCode === 0x7a || keyCode === 0x7b) {   // VK_F9, VK_F11, VK_F12
                    const c = this.gameScreen;
                    if (c) {
                        c.openPrivateChatEntry(keyCode === 0x78 ? 9 : (keyCode === 0x7a ? 0xb : 0xc));
                    }
                    break dflt;
                }
                if (keyCode === 0x91) {                         // VK_SCROLL
                    // toggles only the low byte of the field
                    this.isCharTranslationOn = setByteN(this.isCharTranslationOn, 0, byteN(this.isCharTranslationOn, 0) ^ 1);
                    break dflt;
                }
                // other keys
                const c = this.gameScreen;
                if (c) {
                    c.onKeyDown(keyCode, lParam);
                }
                break dflt;
            }
            if (msg === 0x201) {                             // WM_LBUTTONDOWN
                if (this.infoWindow !== ebx) {
                    clickResult = this.infoWindow.handleClick(lParam, s3hi);
                    if (clickResult === 0) {
                        break dflt;
                    }
                    const edx = this.infoWindow;
                    if (edx) {
                        edx.releaseSurface();
                        crtOperatorDelete(this.infoWindow);
                    }
                    this.infoWindow = ebx;
                    ebx = (this.infoWindowMode - 1) | 0;
                    if (ugt(ebx, 0xb)) {
                        break dflt;
                    }
                    // dispatch on infoWindowMode 1..12
                    switch (ebx) {
                        case 0: {
                            this.clearScreen(1, 0, 0);
                            const e38 = this.startNetScreen;
                            if (e38) {
                                e38.destroyStartNetScreen();
                                crtOperatorDelete(this.startNetScreen);
                            }
                            this.startNetScreen = 0;
                            ebx = new CMainMenuScreen().initMainMenu();
                            this.mainMenu = ebx;
                            if (ebx && ebx.openScreen(this.directDraw) !== 0) {
                                break dflt;
                            }
                            loc_41b063();
                            break dflt;
                        }
                        case 1:
                            if (this.teardownGameSession(0) !== 0) {
                                loc_41b063();
                                break dflt;
                            }
                            setCdMusicMode(1, 1);
                            newScreen433db0();
                            break dflt;
                        case 2:
                            if (this.teardownGameSession(0) !== 0) {
                                loc_41be41();
                                break dflt;
                            }
                            this.isJoinPending = 0;
                            this.joinViaServer = 0;
                            newScreen433db0();
                            break dflt;
                        case 3:
                            loc_41be41();
                            break dflt;
                        case 4: {
                            if (clickResult !== 1) {
                                break dflt;
                            }
                            if (this.gameComm !== 0) {
                                ebx = new CPacket().initPacket();
                                if (ebx) {
                                    const str = G.data_4a0cc0.getString(9, 2);
                                    const r = this.config.getPlayerName();
                                    ebx.writeNoticeMessage(r, str, 0);
                                    rc = this.gameComm.sendPacket(ebx);
                                    if (rc === 0 && ebx) {
                                        ebx.destroy(1);
                                    }
                                    Sleep(0x3e8);
                                }
                            }
                            this.teardownGameSession(0);
                            ebx = new CMainMenuScreen().initMainMenu();
                            this.mainMenu = ebx;
                            if (ebx && ebx.openScreen(this.directDraw) !== 0) {
                                break dflt;
                            }
                            loc_41b063();
                            break dflt;
                        }
                        case 5: {
                            ebx = this.world.getStartingMoney();
                            this.teardownGameSession(1);
                            let newEndScreen = new CGameEndScreen().initGameEndScreen(ebx);
                            this.gameEndScreen = newEndScreen;
                            if (newEndScreen && newEndScreen.openScreen(this.directDraw) !== 0) {
                                break dflt;
                            }
                            loc_41b063();
                            break dflt;
                        }
                        case 6: {
                            if (this.teardownGameSession(0) !== 0) {
                                loc_41b063();
                                break dflt;
                            }
                            let edx = this.startNetScreen;
                            if (edx) {
                                if (edx) {
                                    edx.destroyStartNetScreen();
                                    crtOperatorDelete(this.startNetScreen);
                                }
                                this.startNetScreen = 0;
                                const listComm = this.listCommunication;
                                if (listComm) {
                                    listComm.stop();
                                    edx = this.listCommunication;
                                    if (edx) {
                                        edx.destroyListCommunication();
                                        crtOperatorDelete(this.listCommunication);
                                    }
                                    this.listCommunication = 0;
                                }
                            }
                            ebx = new CMainMenuScreen().initMainMenu();
                            this.mainMenu = ebx;
                            if (ebx && ebx.openScreen(this.directDraw) !== 0) {
                                break dflt;
                            }
                            loc_41b063();
                            break dflt;
                        }
                        case 7: {
                            if (clickResult !== 1) {
                                break dflt;
                            }
                            if (this.teardownGameSession(0) !== 0) {
                                loc_41b063();
                                break dflt;
                            }
                            const str = G.data_4a0cc0.getString(9, 0x43);
                            this.clearScreen(1, str, 0);
                            ebx = new CWorld().initWorldC(1, 0, 0);
                            this.world = ebx;
                            if (!ebx) {
                                // "Game world creation failed!"
                                appendErrorLog(0x478d24, 1);
                                PostMessageA(hwnd, 0x10, 0, 0);
                                break dflt;
                            }
                            ebx.setNotifyCallback(0x4192f5, this);
                            this.isHost = 1;
                            this.playerList.clearItems();
                            if (G.data_4a0e74 === 0xa) {
                                // G.data_4a0e78 is the char[0x100] map-path buffer
                                clickResult = this.world.loadEpisode(G.data_4a0e74, G.data_4a0e78);
                            } else {
                                clickResult = this.world.loadEpisode(G.data_4a0e74, 0);
                            }
                            if (clickResult === 0) {
                                // "Episode initialization failed!"
                                appendErrorLog(0x478d40, 0x8b0);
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
                            this.world.getStartingMoney();
                            this.teardownGameSession(1);
                            this.releaseDirectSound();
                            Sleep(0x3e8);
                            ebx = new CVideoPlayer().initVideoPlayer(0x478d5f);
                            this.videoPlayer = ebx;
                            if (ebx) {
                                if (ebx.openVideoWindow(G.data_477998, G.data_4e49d0) !== 0) {
                                    break dflt;
                                }
                            }
                            // "Out of memory while allocation memory to video display!"
                            appendErrorLog(0x478d69, 0x8c0);
                            break dflt;
                        }
                    }
                    break dflt;
                }
                if (this.isInGame !== ebx) {
                    if (this.gameScreen === ebx) {
                        break dflt;
                    }
                    this.handleGameScreenClick(hwnd, lParam, s3hi);
                    break dflt;
                }
                const edx44 = this.videoPlayer;
                if (edx44) {
                    if (edx44) {
                        edx44.destroyVideoWindow();
                        crtOperatorDelete(this.videoPlayer);
                    }
                    this.videoPlayer = ebx;
                    this.initDirectSound();
                    ebx = (ebx + 1) | 0;
                    this.clearScreen(ebx, 0, 0);
                    let menuScreen = new CMainMenuScreen().initMainMenu();
                    this.mainMenu = menuScreen;
                    if (!(menuScreen && menuScreen.openScreen(this.directDraw) !== 0)) {
                        PostMessageA(hwnd, 0x10, 0, 0);
                    }
                    const r = this.config.getMusicVolume();
                    G.data_4a0e54.setMusicLevel(r);
                    this.playSound(0xa, 0);
                }
                // offer the click to the open screen; 1 already after the movie branch above
                if (this.licenceScreen !== 0) {               // no ebx test
                    ebx = 1;
                    this.handleLicenceScreenClick(hwnd, lParam, s3hi);
                }
                if (this.scenarioScreen !== 0 && ebx === 0) {
                    ebx = 1;
                    this.handleScenarioScreenClick(hwnd, lParam, s3hi);
                }
                if (this.mainMenu !== 0 && ebx === 0) {
                    ebx = 1;
                    this.handleMainMenuClick(hwnd, lParam, s3hi);
                }
                if (this.creditsScreen !== 0 && ebx === 0) {
                    ebx = 1;
                    this.handleCreditsClick(hwnd, lParam, s3hi);
                }
                if (this.preferencesScreen !== 0 && ebx === 0) {
                    ebx = 1;
                    this.handlePreferencesScreenClick(hwnd, lParam, s3hi);
                }
                if (this.newGameScreen !== 0 && ebx === 0) {
                    ebx = 1;
                    this.handleNewGameScreenClick(hwnd, lParam, s3hi);
                }
                if (this.joinGameScreen !== 0 && ebx === 0) {
                    ebx = 1;
                    this.handleJoinScreenClick(hwnd, lParam, s3hi);
                }
                const c38 = this.startNetScreen;
                if (c38 && ebx === 0) {
                    ebx = 1;
                    c38.handleMouseDown(lParam, s3hi);
                }
                if (this.gameEndScreen !== 0 && ebx === 0) {
                    this.handleGameEndScreenClick(hwnd, lParam, s3hi);
                }
                break dflt;
            }
            if (msg === 0x202) {                             // WM_LBUTTONUP
                if (this.infoWindow !== ebx) {
                    break dflt;
                }
                if (this.isInGame !== ebx) {
                    const c = this.gameScreen;
                    if (c) {
                        c.onMouseButtonUp(lParam, s3hi, keyCode);
                    }
                    break dflt;
                }
                let c = this.scenarioScreen;
                if (c) {
                    c.handleMouseRelease(lParam, s3hi);
                }
                c = this.preferencesScreen;
                if (c) {
                    c.handleMouseUp(lParam, s3hi);
                }
                c = this.newGameScreen;
                if (c) {
                    c.handleMouseUp(lParam, s3hi);
                }
                c = this.joinGameScreen;
                if (c) {
                    c.handleMouseUp(lParam, s3hi);
                }
                c = this.startNetScreen;
                if (c) {
                    c.handleMouseUp(lParam, s3hi);
                }
                break dflt;
            }
            if (msg === 0x204) {                             // WM_RBUTTONDOWN
                if (this.infoWindow !== ebx) {
                    break dflt;
                }
                if (this.isInGame === ebx) {
                    break dflt;
                }
                const c = this.gameScreen;
                if (c) {
                    c.onRightButtonDown(lParam, s3hi);
                }
                break dflt;
            }
            if (msg === 0x200) {                             // WM_MOUSEMOVE
                if (this.infoWindow !== ebx) {
                    this.infoWindow.updateHoveredButton(lParam, s3hi);
                    break dflt;
                }
                if (this.isInGame !== ebx) {
                    const c = this.gameScreen;
                    if (c) {
                        c.onMouseMove(lParam, s3hi);
                    }
                    break dflt;
                }
                let c = this.scenarioScreen;
                if (c) {
                    c.updateHoveredButton(lParam, s3hi);
                }
                c = this.licenceScreen;
                if (c) {
                    c.handleMouseMove(lParam, s3hi);
                }
                c = this.mainMenu;
                if (c) {
                    c.handleMouseMove(lParam, s3hi);
                }
                c = this.preferencesScreen;
                if (c) {
                    c.handleMouseMove(lParam, s3hi);
                }
                c = this.startNetScreen;
                if (c) {
                    c.handleMouseMove(lParam, s3hi);
                }
                c = this.newGameScreen;
                if (c) {
                    c.handleMouseMove(lParam, s3hi);
                }
                c = this.joinGameScreen;
                if (c) {
                    c.handleMouseMove(lParam, s3hi);
                }
                c = this.gameEndScreen;
                if (c) {
                    c.handleMouseMove(lParam, s3hi);
                }
                c = this.creditsScreen;
                if (c) {
                    c.handleMouseMove(lParam, s3hi);
                }
                break dflt;
            }
            if (msg === 0x3e9) {                             // app message 0x3e9
                if (this.isInGame === ebx) {
                    break dflt;
                }
                const c = this.gameScreen;
                if (c) {
                    c.handleObjectNotification(keyCode, lParam);
                }
                break dflt;
            }
            if (msg === 2) {                               // WM_DESTROY
                G.data_477998 = ebx;
                CCDAudio.prototype.stop.call(G.data_4a0e54);
                this.loadSoundSlots(2);
                PostQuitMessage(ebx);
                break dflt;
            }
            if (msg === 0x4c8) {                             // app message 0x4c8
                if (lParam !== 0x20d) {
                    break dflt;
                }
                const edx = this.videoPlayer;
                if (edx) {
                    edx.destroyVideoWindow();
                    crtOperatorDelete(this.videoPlayer);
                }
                this.videoPlayer = ebx;
                this.initDirectSound();
                this.clearScreen(1, ebx, ebx);
                newMenu408ea0();
                break dflt;
            }
            if (msg === 0x3b9) {                             // MM_MCINOTIFY
                if (keyCode !== 1) {
                    break dflt;
                }
                G.data_4a0e54.setMusicMode(1, 1);
                break dflt;
            }
        }
        return DefWindowProcA(hwnd, msg, keyCode, lParam);
    }

    // Original: sub_41c250 at 0x41c250
    // Host: create the comm object (server or client, per shouldUseServerComm), start it, then the new-game
    // screen. Join: pick a received packet from the game list, check its version against G.data_476970 (low word
    // a flag, high word the version), then join (CDatagram packet + CJoinGameScreen) or show a CInfoWindow error.
    // Returns 0 (ok), 1, 3, 4, 5, 6 or 7.
    /** Hosts (comm object + new-game screen) or joins a received game; returns 0 or an error code. */
    startNetSession(isHost: any) {
        let zero = 0;
        this.joinViaServer = zero;
        this.isHost = isHost;
        if (isHost !== 0) {
            this.isJoinPending = zero;
            this.clearScreen(1, zero, zero);
            let esi;
            if (this.shouldUseServerComm() !== 0) {
                esi = new CCUDPGameServerComm().initCUDPGameServerComm();
                this.gameComm = esi;
            } else {
                esi = new CCUDPGameCommunication().initCUDPGameCommunication();
                this.gameComm = esi;
            }
            const comm = this.gameComm;
            if (!comm) {
                // "Game communication creation failed!"
                appendErrorLog(0x478e24, 1);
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
                const c = this.gameComm;
                if (c.start(host, port) !== 0) {
                    const str = G.data_4a0cc0.getString(9, 7);
                    this.clearScreen(1, str, 1);
                    return 5;
                }
            } else {
                let c = this.gameComm;
                c.setRetryTimeout(0, 0x12c);
                c = this.gameComm;
                c.setRetryTimeout(1, 0x3e8);
                c = this.gameComm;
                c.setRetryTimeout(2, 0x7d0);
                c = this.gameComm;
                c.vt30(0x5dc);
                c = this.gameComm;
                c.vt38(2);
                c = this.gameComm;
                if (c.start(0, 0x2a08) !== 0) {
                    const str = G.data_4a0cc0.getString(9, 8);
                    this.clearScreen(1, str, 1);
                    return 5;
                }
            }
            if (this.startNetScreen) {
                this.startNetScreen.destroyStartNetScreen();
                crtOperatorDelete(this.startNetScreen);
            }
            this.startNetScreen = 0;
            esi = new CNewGameScreen().initNewGameScreen();
            this.newGameScreen = esi;
            if (!esi || esi.loadMapListAndBitmaps(this.directDraw) === 0) {
                // "New game display creation failed!"
                appendErrorLog(0x478e48, 1);
                return 6;
            }
            this.clearScreen(0, 0, 0);
            return 0;
        }

        // join path
        const peers = this.gameList;
        let esi = peers.getFirstOrNextItem(1);
        if (esi && esi.isSessionChosen() === 0) {
            for (;;) {
                esi = peers.getFirstOrNextItem(0);
                if (!esi) {
                    break;
                }
                if (esi.isSessionChosen() !== 0) {
                    break;
                }
            }
        }
        if (!esi) {
            return 1;
        }
        let edi: any = 0;                                        // InfoWindow / CDatagram pointer
        // Shared tail (InfoWindow failure): delete it if present, then return 1.
        const loc_41c751 = () => {
            if (!edi) {
                return 1;
            }
            if (!edi) {
                return 1;
            }
            edi.releaseSurface();
            crtOperatorDelete(edi);
            return 1;
        };
        if (this.kickedGames.isKickedFrom(esi) !== 0) {
            // CInfoWindow with strings (9, 9..0xd)
            let w = new CInfoWindow();
            const str = G.data_4a0cc0.getString(9, 9);
            w = w.initInfoWindow(str, 1);
            esi = w;
            edi = esi;
            if (!edi || esi.openInfoWindow(this.directDraw) === 0) {
                return loc_41c751();
            }
            esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0xa));
            esi.setBodyLine(1, G.data_4a0cc0.getString(9, 0xb));
            esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0xc));
            esi.setBodyLine(4, G.data_4a0cc0.getString(9, 0xd));
            this.replaceInfoWindow(esi, 0);
            this.startNetScreen.clearChosenButton();
            return 0;
        }
        // Shared block (version mismatch): CInfoWindow with strings (9, 0xe..0x14)
        const loc_41c711 = () => {
            let w = new CInfoWindow();
            const str = G.data_4a0cc0.getString(9, 0xe);
            w = w.initInfoWindow(str, 1);
            esi = w;
            edi = esi;
            if (!edi || esi.openInfoWindow(this.directDraw) === 0) {
                return loc_41c751();
            }
            esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0xf));
            esi.setBodyLine(1, G.data_4a0cc0.getString(9, 0x10));
            esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x11));
            esi.setBodyLine(3, G.data_4a0cc0.getString(9, 0x12));
            esi.setBodyLine(5, G.data_4a0cc0.getString(9, 0x13));
            esi.setBodyLine(6, G.data_4a0cc0.getString(9, 0x14));
            this.replaceInfoWindow(esi, 0);
            this.startNetScreen.clearChosenButton();
            return 0;
        };
        if (uint16(esi.getVersionCode()) !== highUint16(G.data_476970)) {
            const nextVersion = highInt16(G.data_476970) + 1;
            if (nextVersion !== int16(esi.getVersionCode())) {
                return loc_41c711();
            }
            // signed remainder v % 2
            const v = int16(esi.getVersionCode());
            const sign = v >> 31;
            if ((sign + ((v ^ sign) & 1)) !== 0) {
                return loc_41c711();
            }
            if (uint16(G.data_476970) !== 0) {
                return loc_41c711();
            }
            this.joinViaServer = 1;
        }
        // join request packet
        edi = new CDatagram().initDatagram();
        if (!edi) {
            return 1;
        }
        const t_164 = this.listCommunication.getClientId();
        const t_8 = esi.getSessionId();
        edi.buildMsg01(t_8, t_164);
        const t_f8 = esi.getHostAddress();
        edi.setPeerAddress(t_f8);
        this.listCommunication.queueOutgoingMessage(edi);
        this.hostAddress[0] = 0;
        this.clearScreen(1, 0, 0);
        if (this.startNetScreen) {
            this.startNetScreen.destroyStartNetScreen();
            crtOperatorDelete(this.startNetScreen);
        }
        this.startNetScreen = 0;
        let joinScreen = new CJoinGameScreen().initJoinGameScreen();
        this.joinGameScreen = joinScreen;
        if (!joinScreen || joinScreen.prepareSurfaces(this.directDraw) === 0) {
            PostMessageA(G.data_477998, 0x10, 0, 0);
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
        const localPlayer = this.world.getLocalPlayer();
        const name = this.config.getPlayerName();
        localPlayer.setName(name);
        this.clearScreen(1, 0, 0);
        // forwardWorldNotify, as a code address
        this.world.setNotifyCallback(0x419310, this);
        let obj = new CGameScreen().initGameScreen();
        this.gameScreen = obj;
        let res = obj;
        if (obj) {
            res = obj.startScreen(this.directDraw);
            if (res !== 0) {
                if (this.isHost !== 0) {
                    obj = crtOperatorNew(0x10);
                    res = obj;
                    if (obj) {
                        zeroInit(obj, 'CStartGameControl');     // new memory is zero-filled
                        obj = obj.initStartGameControl();
                        res = obj;
                    }
                    if (!obj) {
                        return PostMessageA(G.data_477998, 0x10, 0, 0);
                    }
                    res = this.world.issueCommand(obj);
                }
                this.isInGame = 1;
                return res;
            }
        }
        return PostMessageA(G.data_477998, 0x10, 0, 0);
    }

    // Original: sub_41c951 at 0x41c951
    // On failure posts WM_CLOSE to hwnd. Returns the result of the last call.
    /** Forwards a click to the join screen; on exit tears down and opens the start-net screen. */
    handleJoinScreenClick(hwnd: any, x: any, y: any) {
        let res = this.joinGameScreen.handleMouseDown(x, y);
        if (res !== 1) {
            return res;
        }
        res = this.teardownGameSession(0);
        if (res === 0) {
            let screen = new CStartNetScreen().initStartNetScreen();
            this.startNetScreen = screen;
            if (screen) {
                res = prepareStartNetScreen(screen, this.directDraw);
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
        const textBuf = new Int8Array(0x100);               // written by strcpy/sprintf before any read
        let result: any = this.hostAddress;
        const hostBuf = this.hostAddress;
        let esi: any = 0;
        let edi: any = 0;
        // Shared tail: delete the InfoWindow (edi) if present, then return.
        const loc_41cc62 = () => {
            if (!edi) {
                return result;
            }
            edi.releaseSurface();
            crtOperatorDelete(edi);
            // UNVERIFIED: the original returns operator delete's leftover value, not representable; the only
            // caller does not read it.
            return;
        };
        if (hostBuf[0] !== 0) {
            edi = 0;
            if (strlen(this.hostAddress) !== 0) {
                if (hostBuf[0] !== 0x2f) {
                    // index into hostAddress
                    let i = 0;
                    for (;;) {
                        i = i + 1;
                        // unsigned compare
                        if (ule(strlen(hostBuf), i)) {
                            break;
                        }
                        if (hostBuf[i] === 0x2f) {
                            break;
                        }
                    }
                    edi = i;
                }
            }
            const host = this.hostAddress;
            if (ugt(strlen(host), edi)) {
                strcpy(textBuf, this.hostAddress.subarray(edi + 1));
                strcpy(host, textBuf);
            }
            if (this.shouldUseServerComm() !== 0) {
                esi = new CCUDPGameServerComm().initCUDPGameServerComm();
                this.gameComm = esi;
            } else {
                esi = new CCUDPGameCommunication().initCUDPGameCommunication();
                this.gameComm = esi;
            }
            const comm = this.gameComm;
            if (!comm || comm.openSocket() !== 0) {
                return PostMessageA(G.data_477998, 0x10, 0, 0);
            }
            if (this.shouldUseServerComm() !== 0) {
                const c = this.gameComm;
                esi = c.start(this.hostAddress, int16(this.hostPort));
            } else {
                let c = this.gameComm;
                c.setRetryTimeout(0, 0x12c);
                c = this.gameComm;
                c.setRetryTimeout(1, 0x3e8);
                c = this.gameComm;
                c.setRetryTimeout(2, 0x7d0);
                c = this.gameComm;
                c.vt30(0x5dc);
                c = this.gameComm;
                c.vt38(2);
                c = this.gameComm;
                esi = c.start(this.hostAddress, int16(this.hostPort));
            }
            if (esi !== 0) {
                // connect failed
                this.isJoinPending = 0;
                this.joinViaServer = 0;
                esi = crtOperatorNew(0x6c4);
                result = esi;
                if (esi) {
                    zeroInit(esi, 'CInfoWindow');           // new memory is zero-filled
                    const str = G.data_4a0cc0.getString(9, 0x15);
                    esi = esi.initInfoWindow(str, 1);
                    result = esi;
                }
                edi = esi;
                if (edi) {
                    result = esi.openInfoWindow(this.directDraw);
                    if (result !== 0) {
                        sprintf(textBuf, G.data_4a0cc0.getString(9, 0x16), this.hostAddress);
                        esi.setBodyLine(0, textBuf);
                        esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x17));
                        return this.replaceInfoWindow(esi, 3);
                    }
                }
                if (!esi) {
                    return result;
                }
                return loc_41cc62();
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
        esi = crtOperatorNew(0x6c4);
        result = esi;
        if (esi) {
            zeroInit(esi, 'CInfoWindow');                   // new memory is zero-filled
            const str = G.data_4a0cc0.getString(9, 0x18);
            esi = esi.initInfoWindow(str, 1);
            result = esi;
        }
        edi = esi;
        if (edi) {
            result = esi.openInfoWindow(this.directDraw);
            if (result !== 0) {
                esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0x19));
                esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x1a));
                esi.setBodyLine(3, G.data_4a0cc0.getString(9, 0x1b));
                return this.replaceInfoWindow(esi, 3);
            }
        }
        if (esi) {
            return loc_41cc62();
        }
        return result;
    }

    // Original: sub_41cd36 at 0x41cd36
    // Called from initWindowAndDisplay. Creates the CCListCommunication if missing. hostAddress == 0 (host):
    // client comm object configured from CAppConfig, started, then the new-game screen. Otherwise (join): join
    // screen, copy hostAddress to this.hostAddress, comm object connected to (hostAddress, 0x2a08).
    // Returns 1 on success, else 0.
    /** Hosts (no address) or joins the given host at launch; returns 1 on success. */
    startNetworkFromCommandLine(hostAddress: any) {
        const msgBuf = new Int8Array(0x104);               // written by sprintf before any read
        let esi;
        if (this.listCommunication === 0) {
            esi = new CCListCommunication().initListCommunication(0x31de);
            this.listCommunication = esi;
            if (!esi) {
                return 0;
            }
            if (esi.start() !== 0) {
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
            esi = new CCUDPGameCommunication().initCUDPGameCommunication();
            this.gameComm = esi;
            if (!esi) {
                const str = G.data_4a0cc0.getString(9, 0x1f);
                appendErrorLog(str, 1);
                return 0;
            }
            if (esi.openSocket() !== 0) {
                return 0;
            }
            Sleep(0x64);
            const hostCfg = this.config;
            let r = hostCfg.getCommSetting(0);
            let c = this.gameComm;
            c.setRetryTimeout(0, r);
            r = hostCfg.getCommSetting(1);
            c = this.gameComm;
            c.setRetryTimeout(1, r);
            r = hostCfg.getCommSetting(2);
            c = this.gameComm;
            c.setRetryTimeout(2, r);
            r = hostCfg.getCommSetting(3);
            c = this.gameComm;
            c.vt30(r);
            r = hostCfg.getCommSetting(4);
            c = this.gameComm;
            c.vt38(r);
            c = this.gameComm;
            if (c.start(0, 0x2a08) !== 0) {
                const str = G.data_4a0cc0.getString(9, 0x20);
                this.clearScreen(1, str, 1);
                return 0;
            }
            esi = new CNewGameScreen().initNewGameScreen();
            this.newGameScreen = esi;
            if (!esi || esi.loadMapListAndBitmaps(this.directDraw) === 0) {
                const str = G.data_4a0cc0.getString(9, 0x21);
                appendErrorLog(str, 1);
                return 0;
            }
            this.clearScreen(0, 0, 0);
            return 1;
        }

        // join path
        this.clearScreen(1, 0, 0);
        esi = new CJoinGameScreen().initJoinGameScreen();
        this.joinGameScreen = esi;
        if (!esi) {
            return 0;
        }
        if (esi.prepareSurfaces(this.directDraw) === 0) {
            return 0;
        }
        const hostBuf = this.hostAddress;
        // UNVERIFIED: original can overflow hostAddress (char[0x50]) here (unbounded strcpy).
        strcpy(hostBuf, hostAddress);
        esi = new CCUDPGameCommunication().initCUDPGameCommunication();
        this.gameComm = esi;
        if (!esi) {
            return 0;
        }
        if (esi.openSocket() !== 0) {
            return 0;
        }
        const joinCfg = this.config;
        let r = joinCfg.getCommSetting(0);
        let c = this.gameComm;
        c.setRetryTimeout(0, r);
        r = joinCfg.getCommSetting(1);
        c = this.gameComm;
        c.setRetryTimeout(1, r);
        r = joinCfg.getCommSetting(2);
        c = this.gameComm;
        c.setRetryTimeout(2, r);
        r = joinCfg.getCommSetting(3);
        c = this.gameComm;
        c.vt30(r);
        // the original uses index 2 here (the host path above uses 4)
        r = joinCfg.getCommSetting(2);
        c = this.gameComm;
        c.vt38(r);
        c = this.gameComm;
        if (c.start(hostBuf, 0x2a08) === 0) {
            this.joinRetryCount = 0;
            this.isJoinPending = 0;
            this.joinViaServer = 0;
            return 1;
        }
        // connect failed
        this.isJoinPending = 0;
        this.joinViaServer = 0;
        this.joinRetryCount = 0;
        esi = new CInfoWindow();
        const str = G.data_4a0cc0.getString(9, 0x22);
        esi = esi.initInfoWindow(str, 1);
        if (esi && esi.openInfoWindow(this.directDraw) !== 0) {
            sprintf(msgBuf, G.data_4a0cc0.getString(9, 0x23), this.hostAddress);
            esi.setBodyLine(0, msgBuf);
            esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x24));
            this.replaceInfoWindow(esi, 3);
            return 0;
        }
        if (esi) {
            if (esi) {
                esi.releaseSurface();
                crtOperatorDelete(esi);
            }
        }
        return 0;
    }

    // Original: sub_41d170 at 0x41d170
    /** Forwards a click to the licence screen; on accept opens the start-net screen. */
    handleLicenceScreenClick(hwnd: any, x: any, y: any) {
        let res = this.licenceScreen.handleClick(x, y);
        if (res <= 0) {
            return res;
        }
        let toClose = false;                                     // skip to the WM_CLOSE post
        if (this.listCommunication === 0) {
            let obj = new CCListCommunication().initListCommunication(0x31de);
            this.listCommunication = obj;
            if (!obj) {
                toClose = true;
            } else if (obj.start() !== 0) {
                toClose = true;
            }
        }
        if (!toClose) {
            let obj = new CStartNetScreen().initStartNetScreen();
            this.startNetScreen = obj;
            this.clearScreen(1, 0, 0);
            const licence = this.licenceScreen;
            if (licence) {
                licence.destroyLicenceScreen();
                crtOperatorDelete(this.licenceScreen);
            }
            this.licenceScreen = 0;
            const c = this.startNetScreen;
            if (c) {
                res = prepareStartNetScreen(c, this.directDraw);
                if (res !== 0) {
                    return res;
                }
            }
        }
        return PostMessageA(hwnd, 0x10, 0, 0);
    }

    // Original: sub_41d255 at 0x41d255
    // mode is read as a signed 16-bit value. Mode 1: (re)load every slot from the name table 0x478700; mode 2:
    // release every slot; any other mode: load from the name table 0x477a1c (slots whose name pointer is 0 are
    // released instead).
    /** Loads all sound slots from a name table (mode 1 or other) or releases them (mode 2). */
    loadSoundSlots(mode: number) {
        const msgBuf = new Uint8Array(0x100);                   // sprintf buffer
        if (this.directSound === 0) {
            return; // the original returns no value here
        }
        const kind = int16(mode);
        if (kind === 1) {
            let i = 0;
            let namePtr = 0x478700;
            for (;;) {
                const slot = this.soundSlots[i];
                slot.unloadSound();
                const name = ro_u32(namePtr);                        // read-only pointer table
                if (name !== 0) {
                    if (slot.loadSound(name, this.directSound) !== 0) {
                        // "%s (%ld) sound effect loading failed!"
                        sprintf(msgBuf, 0x478e6a, ro_u32(namePtr), i);
                        appendErrorLog(msgBuf, 0xba6);
                    }
                    const vol = this.config.getSoundVolume();
                    this.soundSlots[i].setVolumeLevel(vol);
                }
                namePtr = namePtr + 4;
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
        let namePtr = 0x477a1c;
        for (;;) {
            if (ro_u32(namePtr) !== 0) {                             // read-only pointer table
                if (this.soundSlots[i].loadSound(ro_u32(namePtr), this.directSound) !== 0) {
                    sprintf(msgBuf, 0x478e6a, ro_u32(namePtr), i);
                    appendErrorLog(msgBuf, 0xbba);
                }
                const vol = this.config.getSoundVolume();
                this.soundSlots[i].setVolumeLevel(vol);
            } else {                                             // the branch above rejoins after the release
                this.soundSlots[i].unloadSound();
            }
            namePtr = namePtr + 4;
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
    showGameMessage(kind: any, text: any, position: any) {
        let result = kind;
        const lineBuf = new Uint8Array(0x100);
        if ((result === 2 || result === 3) && this.infoWindow === 0) {
            if (result === 3) {
                this.hasWon = 1;
            } else {
                this.hasWon = 0;
            }
            this.gameEndMessage[0] = 0x20;
            this.gameEndMessage[1] = 0;
            let ebx: any = new CInfoWindow();
            const str = G.data_4a0cc0.getString(9, 0x25);
            ebx = ebx.initInfoWindow(str, 1);
            this.infoWindow = ebx;
            if (ebx) {
                if (ebx.openInfoWindow(this.directDraw) === 0) {
                    const p = this.infoWindow;
                    if (p) {
                        p.releaseSurface();
                        crtOperatorDelete(this.infoWindow);
                    }
                    this.infoWindow = 0;
                } else {
                    ebx = 0;                                     // byte offset into text
                    let lineNo = 0;
                    if (cbyte(text, 0) !== 0) {
                        for (;;) {
                            lineBuf[0] = 0;
                            // text is an image VA (e.g. a string-table entry) or a byte view (a caller's buffer)
                            const src = cadd(text, ebx);
                            const n = copyTextLineAlt(lineBuf, src);
                            ebx = (ebx + n) | 0;
                            if (cbyte(text, ebx) === 0xa) {
                                ebx = (ebx + 1) | 0;
                            }
                            if (strlen(lineBuf) !== 0) {
                                this.infoWindow.setBodyLine(int16(lineNo), lineBuf);
                            }
                            lineNo = (lineNo + 1) & 0xffff;
                            if (lineNo >= 0xa) {
                                break;
                            }
                            if (cbyte(text, ebx) === 0) {
                                break;
                            }
                        }
                    }
                    if (this.hasWon !== 0 && G.data_4a0e74 === 0x14 && this.world.isCommandRelayEnabled() === 0) {
                        this.infoWindowMode = 0xc;
                    } else {
                        this.infoWindowMode = 6;
                    }
                }
            }
        }
        result = this.gameScreen;
        if (result) {
            result = result.addMessage(kind, text, position);
        }
        return result;
    }

    // Original: sub_41d5c0 at 0x41d5c0
    /** Forwards a click to the new-game screen; starts the net game or goes back. */
    handleNewGameScreenClick(hwnd: any, x: any, y: any) {
        let res = this.newGameScreen.handleClick(x, y);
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
            res = prepareStartNetScreen(screen, this.directDraw);
            if (res !== 0) {
                return res;
            }
        }
        return PostMessageA(G.data_477998, 0x10, 0, 0);
    }

    // Original: sub_41d670 at 0x41d670
    // An index >= 0xcd plays slot 0. If playing fails, restores the slots one by one until one succeeds.
    /** Plays a sound slot; if that fails, restores slots until one succeeds. */
    playSound(slotIndex: number, loop: number) {
        let slotIdx = slotIndex;
        let res: any = this;
        if (this.directSound === 0) {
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
        res = this.soundSlots[slotIdx].playSound(loop);
        if (res !== 0) {
            return res;
        }
        slotIdx = 0;
        for (;;) {
            res = this.soundSlots[slotIdx].restoreSoundBuffer(this.directSound);
            if (res !== 0) {
                break;
            }
            slotIdx = slotIdx + 1;
            // stops after the last of the 0xcd slots (stride 0x108)
            if (!ugt(0xe8 + 0xd368, 0xe8 + Math.imul(slotIdx, 0x108))) {
                break;
            }
        }
        return res;
    }

    // Original: sub_41d700 at 0x41d700
    /** Drains received packets from the comm object and dispatches them by packet type. */
    processCommPackets() {
        const packetRef = localRef(0);                             // packet out-param
        const chatSender = new Uint8Array(0x34);
        const chatText = new Uint8Array(0x68);
        const chatLine = new Uint8Array(0x96);                     // sprintf buffer
        // Original quirk: the two sscanf "%d %d" targets of readValuePairMessage overlap (they are 2 bytes apart and
        // each %d stores a dword). Kept as one raw 6-byte area with dword refs at offsets 0 and 2, so the overlapping
        // stores land exactly as in the original.
        // UNVERIFIED: the bytes are uninitialised in the original (stale if sscanf assigns fewer than 2); zero here.
        const pairBytes = new Uint8Array(6);
        const firstRef = { get: () => rd32(pairBytes, 0), set: (v: any) => { wr32(pairBytes, 0, v); } };
        const secondRef = { get: () => rd32(pairBytes, 2), set: (v: any) => { wr32(pairBytes, 2, v); } };
        let result = this.gameComm.receiveMessagePacket(packetRef);
        if (result === 0) {
            return result;
        }
        for (;;) {
            const msgType = packetRef.get().getControlMessageType();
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
                        packetRef.get().readChatMessage(chatSender, chatText);
                        sprintf(chatLine, 0x478e90, chatSender, chatText);
                        const c4c = this.gameScreen;
                        if (c4c) {
                            c4c.addMessage(4, chatLine, msgPos);
                        }
                        const c3c = this.gameEndScreen;
                        if (c3c) {
                            c3c.addChatMessage(chatLine, msgPos);
                        }
                    }
                    break;
                case 9: {
                    const c4c = this.gameScreen;
                    if (c4c) {
                        c4c.addChatPacketMessage(packetRef.get());
                    }
                    break;
                }
                case 8:
                    if (this.isInGame !== 0 && this.world !== 0) {
                        packetRef.get().readValuePairMessage(firstRef, secondRef);
                        this.world.dropPlayerById(rd32(pairBytes, 0), rd32(pairBytes, 2));
                    }
                    break;
                case 7:
                default:
                    if (this.newGameScreen !== 0) {
                        this.newGameScreen.handleControlMessage(packetRef.get());
                        deletePacket = false;
                    } else {
                        const c34 = this.joinGameScreen;
                        if (c34) {
                            c34.handleNetworkPacket(packetRef.get());
                            deletePacket = false;
                        }
                    }
                    break;
            }
            if (deletePacket) {
                if (packetRef.get() !== 0) {
                    const pkt = packetRef.get();
                    pkt.destroy(1);
                }
            }
            result = this.gameComm.receiveMessagePacket(packetRef);
            if (result === 0) {
                break;
            }
        }
        return result;
    }

    // Original: sub_41e140 at 0x41e140
    /** Creates the CWorld and players for a hosted or joined game; returns 0 or an error code. */
    createNetworkGameWorld() {
        const mapPath = new Int8Array(0x100);               // written by sprintf below
        let ebx: any = 0;
        let edi: any = 0;
        let entryList: any = 0;
        if (this.isHost === 0) {
            const str = G.data_4a0cc0.getString(9, 0x42);
            this.clearScreen(1, str, 0);
            ebx = new CWorld().initWorldB(this.gameComm, 0);
            this.world = ebx;
            if (!ebx) {
                return 5;
            }
            if (ebx.getInitError() !== 0) {
                return 6;
            }
            this.world.setNotifyCallback(0x4192f5, this);
            entryList = this.joinGameScreen.getPlayerSlotList();
            this.playerList.clearItems();
            ebx = entryList.popFirstItem();
            if (ebx) {
                do {
                    this.playerList.appendItem(ebx);
                    ebx = entryList.popFirstItem();
                } while (ebx);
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
        const map = this.newGameScreen.getSelectedMapName(0);
        sprintf(mapPath, 0x478ec0, map);
        edi = this.newGameScreen.getRegisteredPeerId();
        const gameKey = this.newGameScreen.getRegisteredGameKey();
        if ((gameKey | 0) !== -1 && (edi | 0) !== -1 && this.hasServerReply() !== 0) {
            ebx = new CDatagram().initDatagram();
            if (!ebx) {
                return 1;
            }
            ebx.buildMsg7b(edi, gameKey);
            this.packetQueue.enqueuePacket(ebx);
        }
        edi = new CDatagram().initDatagram();
        if (!edi) {
            return 1;
        }
        const r0e0 = this.newGameScreen.getPlayerEntryList();
        // r0e0 is a CLobbyPlayerList; the count is read from its embedded CList
        const r040 = r0e0.field_0x0.getSignedCount();
        edi.buildMsg66(r040);
        this.listCommunication.queueOutgoingMessage(edi);
        const str = G.data_4a0cc0.getString(9, 0x41);
        this.clearScreen(1, str, 1);
        ebx = new CPacket().initPacket();
        if (!ebx) {
            return 5;
        }
        ebx.writeQuitMessage();
        if (this.gameComm.sendPacket(ebx) === 0) {
            if (ebx) {
                ebx.destroy(1);
            }
            return 6;
        }
        ebx = new CWorld().initWorld(this.gameComm);
        this.world = ebx;
        if (!ebx) {
            appendErrorLog(0x478d24, 1);                        // "Game world creation failed!"
            return 2;
        }
        ebx.setNotifyCallback(0x4192f5, this);
        if (this.newGameScreen.isTickBoxChecked() !== 0) {
            ebx = new CMapSetupControl();
            const r120 = this.newGameScreen.getStartingMoney();
            ebx = ebx.initMapSetupControl(this.world, r120, 1);
            edi = ebx;
        } else {
            ebx = new CMapSetupControl();
            const r120 = this.newGameScreen.getStartingMoney();
            ebx = ebx.initMapSetupControl(this.world, r120, 0);
            edi = ebx;
        }
        if (!edi || edi.loadMapFile(mapPath) === 0) {
            appendErrorLog(0x478ecc, 1);                        // "World creation failed!"
            return 3;
        }
        this.world.issueCommand(edi);
        crtSleep(1);
        entryList = this.newGameScreen.getPlayerEntryList();
        this.playerList.clearItems();
        ebx = entryList.popFirstItem();
        if (ebx) {
            do {
                edi = new CAddPlayerControl();
                const r0a0 = ebx.getPlayerName();
                const r080 = ebx.getPlayerId();
                edi = edi.initAddPlayerControl(r080, 0, r0a0);
                this.world.issueCommand(edi);
                this.playerList.appendItem(ebx);
                ebx = entryList.popFirstItem();
            } while (ebx);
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
    handleScenarioScreenClick(hwnd: any, x: number, y: number) {
        let esi: any = 0;
        let res: any = this.scenarioScreen.handleClick(x, y);
        if (res === 1) {
            G.data_4a0e74 = this.scenarioScreen.getSelectedScenario();
            const name = this.scenarioScreen.getSelectedMapText(0);
            sprintf(G.data_4a0e78, 0x478ec0, name);
            const screen = this.scenarioScreen;
            if (screen) {
                screen.destroyScenarioScreen();
                crtOperatorDelete(this.scenarioScreen);
            }
            this.scenarioScreen = 0;
            const str = G.data_4a0cc0.getString(9, 0x43);
            this.clearScreen(1, str, 0);
            esi = new CWorld().initWorldC(1, 0, 0);
            this.world = esi;
            if (!esi) {
                // "Game world creation failed!"
                appendErrorLog(0x478d24, 1);
                res = PostMessageA(hwnd, 0x10, 0, 0);
                return res;
            }
            esi.setNotifyCallback(0x4192f5, this);
            this.isHost = 1;
            this.playerList.clearItems();
            if (G.data_4a0e74 === 0xa) {
                // G.data_4a0e78 is the char[0x100] map-path buffer
                esi = this.world.loadEpisode(G.data_4a0e74, G.data_4a0e78);
            } else {
                esi = this.world.loadEpisode(G.data_4a0e74, 0);
            }
            if (esi === 0) {
                // "Episode initialization failed!"
                appendErrorLog(0x478d40, 0xe0f);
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
            esi = new CMainMenuScreen().initMainMenu();
            this.mainMenu = esi;
            if (esi) {
                res = esi.openScreen(this.directDraw);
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
    handlePreferencesScreenClick(hwnd: any, x: number, y: number) {
        let res = this.preferencesScreen.handleMouseDown(x, y);
        if (res !== 1) {
            return res;
        }
        const cfg = this.config;
        const r350 = cfg.getMusicVolume();
        G.data_4a0e54.setMusicLevel(r350);
        const r34c = cfg.getSoundVolume();
        this.setSoundVolume(r34c);
        this.musicVolume = cfg.getMusicVolume();
        this.soundVolume = cfg.getSoundVolume();
        this.playSound(0, 0);
        this.clearScreen(1, 0, 0);
        const prefs = this.preferencesScreen;
        if (prefs) {
            prefs.destroyPreferencesScreen();
            crtOperatorDelete(this.preferencesScreen);
        }
        this.preferencesScreen = 0;
        let menu = new CMainMenuScreen().initMainMenu();
        this.mainMenu = menu;
        if (menu && menu.openScreen(this.directDraw) !== 0) {
            res = this.clearScreen(0, 0, 0);
            return res;
        }
        res = PostMessageA(hwnd, 0x10, 0, 0);
        return res;
    }

    // Original: sub_41e893 at 0x41e893
    /** Polls the start-net screen: joins, hosts or returns to the main menu. */
    pollStartNetScreen() {
        let res = this.startNetScreen.updateAndDraw();
        if (res === 1) {
            res = this.startNetSession(0);
            if (res === 0) {
                return res;
            }
            res = PostMessageA(G.data_477998, 0x10, 0, 0);
            return res;
        }
        if (res === 2) {
            res = this.startNetSession(1);
            if (res === 0) {
                return res;
            }
            res = PostMessageA(G.data_477998, 0x10, 0, 0);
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
                res = menu.openScreen(this.directDraw);
                if (res !== 0) {
                    return res;
                }
            }
            res = PostMessageA(G.data_477998, 0x10, 0, 0);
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
    replaceInfoWindow(infoWindow: CInfoWindow, mode: number) {
        const c = this.infoWindow;
        if (c) {
            if (c) {
                c.releaseSurface();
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
        for (;;) {
            hr = this.primarySurface.flip(0, 0);
            if (hr === 0) {
                return hr;
            }
            if ((hr >>> 0) === 0x887601c2) {
                hr = restoreAppSurfaces();
                if (hr !== 0) {
                    return hr;
                }
            }
            if ((hr >>> 0) !== 0x8876021c) {
                return hr;
            }
        }
    }

    // Original: sub_41eaa0 at 0x41eaa0
    /** Stops a sound slot and rewinds it to position 0. */
    stopSound(slotIndex: number) {
        let idx = slotIndex;
        if (this.directSound !== 0) {
            if (!((idx | 0) < 0xcd)) {
                idx = 0;
            }
            // UNVERIFIED: a negative index passes the signed bound check and indexes before the start of the
            // soundSlots array in the original; ported literally.
            const slot = this.soundSlots[idx];
            slot.stopSound();
            slot.setPlayPosition(0);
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
            if (G.data_478a34 > 4) {
                G.data_478a34 = 0;
            }
            G.data_478a34 = (G.data_478a34 + 1) | 0;
        }
        const netScreen = this.startNetScreen;
        if (netScreen) {
            return netScreen.resendPendingMessages();
        }
        return netScreen;
    }

    // Original: sub_41c916 at 0x41c916
    // Returns 0 when the low word of G.data_476970 is set; otherwise joinViaServer if a join is pending, else 1
    // when the configured host address is non-empty.
    /** Returns nonzero when a server comm should be used (joined flag or configured host string). */
    shouldUseServerComm() {
        if (uint16(G.data_476970) !== 0) {
            return 0;
        }
        if (this.isJoinPending !== 0) {
            return this.joinViaServer;
        }
        const p = this.config.getHostAddress();
        if (cbyte(p, 0) !== 0) {
            return 1;
        }
        return 0;
    }

    // Original: sub_41d8f0 at 0x41d8f0
    // Finally runs tickMenusAndNetwork.
    /** Drains list-comm packets, dispatching each by type to screens, lists and info windows. */
    dispatchListCommPackets() {
        const pktRef = localRef(0);                              // packet out-param
        let infoWin: any = 0;                                          // info window under construction
        const textBuf = new Uint8Array(0x52);                     // sprintf buffer
        const subTypeOut = localRef(0);                              // int16 out-param
        const kindOut = localRef(0);                              // int16 out-param
        const countOut = localRef(0);                              // int32 out-param
        let more = this.listCommunication.popIncomingMessage(pktRef) !== 0;

        // delete infoWin if it exists
        const loc_41dee7 = () => {
            if (infoWin !== 0) {
                if (infoWin !== 0) {
                    infoWin.releaseSurface();
                    crtOperatorDelete(infoWin);
                }
            }
        };

        // delete the open info window and clear the pointer
        const deleteInfoWindow = () => {
            const c = this.infoWindow;
            if (c) {
                if (c) {
                    this.infoWindow.releaseSurface();
                    crtOperatorDelete(this.infoWindow);
                }
            }
            this.infoWindow = 0;
        };

        // new CInfoWindow with title string (9, strId) and an OK button
        const newInfoWindow = (strId: any) => {
            let win = new CInfoWindow();
            const str = G.data_4a0cc0.getString(9, strId);
            win = win.initInfoWindow(str, 1);
            return win;
        };

        while (more) {
            let deletePacket = false;
            const msgType = pktRef.get().getMessageType();
            if (msgType === 6) {
                pktRef.get().readMsg06TextAndPort(this.hostAddress, ref(this, 'field_0xd0'));
                if (pktRef.get() !== 0) {
                    const pkt = pktRef.get();
                    pkt.destroy(1);
                }
            } else if (msgType === 0xa) {
                if (this.isJoinPending !== 0) {
                    const win = newInfoWindow(0x27);             // string 9/0x27
                    infoWin = win;
                    if (win && win.openInfoWindow(this.directDraw) !== 0) {
                        win.setBodyLine(0, G.data_4a0cc0.getString(9, 0x28));
                        win.setBodyLine(2, G.data_4a0cc0.getString(9, 0x29));
                        this.replaceInfoWindow(win, 3);
                    } else {
                        loc_41dee7();
                    }
                }
            } else if (msgType === 9) {
                if (this.infoWindow === 0) {
                    const win = newInfoWindow(0x2a);             // string 9/0x2a
                    if (win && win.openInfoWindow(this.directDraw) !== 0) {
                        win.setBodyLine(0, G.data_4a0cc0.getString(9, 0x2b));
                        // 0x47696c holds a read-only string pointer
                        const fmt = G.data_4a0cc0.getString(9, 0x2c);
                        sprintf(textBuf, fmt, ro_u32(0x47696c));
                        win.setBodyLine(1, textBuf);
                        win.setBodyLine(3, G.data_4a0cc0.getString(9, 0x2d));
                        win.setBodyLine(4, G.data_4a0cc0.getString(9, 0x2e));
                        win.setBodyLine(5, G.data_4a0cc0.getString(9, 0x2f));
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
                if (win && win.openInfoWindow(this.directDraw) !== 0) {
                    win.setBodyLine(0, G.data_4a0cc0.getString(9, 0x31));
                    win.setBodyLine(1, G.data_4a0cc0.getString(9, 0x32));
                    win.setBodyLine(4, G.data_4a0cc0.getString(9, 0x33));
                    this.replaceInfoWindow(win, 4);
                } else {
                    loc_41dee7();
                }
            } else if (msgType === 0x102) {
                deleteInfoWindow();
                const win = newInfoWindow(0x34);             // string 9/0x34
                infoWin = win;
                if (win && win.openInfoWindow(this.directDraw) !== 0) {
                    win.setBodyLine(0, G.data_4a0cc0.getString(9, 0x35));
                    win.setBodyLine(3, G.data_4a0cc0.getString(9, 0x36));
                    win.setBodyLine(4, G.data_4a0cc0.getString(9, 0x37));
                    this.replaceInfoWindow(win, 4);
                } else {
                    loc_41dee7();
                }
            } else if (msgType === 0x103) {
                deleteInfoWindow();
                const win = newInfoWindow(0x38);             // string 9/0x38
                infoWin = win;
                if (win && win.openInfoWindow(this.directDraw) !== 0) {
                    win.setBodyLine(0, G.data_4a0cc0.getString(9, 0x39));
                    win.setBodyLine(1, G.data_4a0cc0.getString(9, 0x3a));
                    win.setBodyLine(4, G.data_4a0cc0.getString(9, 0x3b));
                    this.replaceInfoWindow(win, 7);
                } else {
                    loc_41dee7();
                }
            } else if (msgType === 0x101) {
                deleteInfoWindow();
                const win = newInfoWindow(0x3c);             // string 9/0x3c
                infoWin = win;
                if (win && win.openInfoWindow(this.directDraw) !== 0) {
                    win.setBodyLine(0, G.data_4a0cc0.getString(9, 0x3d));
                    win.setBodyLine(1, G.data_4a0cc0.getString(9, 0x3e));
                    win.setBodyLine(2, G.data_4a0cc0.getString(9, 0x3f));
                    win.setBodyLine(4, G.data_4a0cc0.getString(9, 0x40));
                    this.replaceInfoWindow(win, 7);
                } else {
                    loc_41dee7();
                }
            } else if (msgType === 0x7a || msgType === 0x7b) {
                if (pktRef.get().readMsg7aOr7bSubWord(subTypeOut) === 0) {
                    deletePacket = true;
                } else {
                    const w = int16(subTypeOut.get());
                    if (w === 0) {
                        this.gameList.handleGameListPacket(pktRef.get());
                    } else if (w === 1) {
                        this.serverList.processGameListPacket(pktRef.get());
                    } else {
                        deletePacket = true;
                    }
                }
            } else if (msgType === 0x79) {
                if (pktRef.get().readMsg79(kindOut, countOut) !== 0) {
                    if (int16(kindOut.get()) === 1) {
                        const c38 = this.startNetScreen;
                        if (c38) {
                            c38.setOnlinePlayerCount(countOut.get());
                        }
                        if (this.packetQueue.isConnected() === 0) {
                            this.packetQueue.markConnected();
                            const blk = this.packetQueue.getServerAddress();
                            pktRef.get().copyPeerAddressTo(blk);
                        }
                    }
                    this.packetQueue.handleServerReply(pktRef.get());
                }
            } else if (msgType === 0x7c) {
                if (this.newGameScreen !== 0) {
                    handleNewGameScreenMessage(this.newGameScreen, pktRef.get());
                }
            } else if (msgType === 0x7e) {
                this.packetQueue.handleServerReply(pktRef.get());
            } else {
                if (this.newGameScreen !== 0) {
                    handleNewGameScreenMessage(this.newGameScreen, pktRef.get());
                } else {
                    const c38 = this.startNetScreen;
                    if (c38) {
                        c38.handleNetworkPacket(pktRef.get());
                    } else {
                        deletePacket = true;
                    }
                }
            }
            if (deletePacket) {
                if (pktRef.get() !== 0) {
                    const pkt = pktRef.get();
                    pkt.destroy(1);
                }
            }
            more = this.listCommunication.popIncomingMessage(pktRef) !== 0;
        }

        return this.tickMenusAndNetwork();
    }

    // Original: sub_41e080 at 0x41e080
    /** Restores the primary surface and asks the active screens and info window to restore theirs. */
    restoreSurfaces() {
        const hr = this.primarySurface.restore();
        this.primarySurface.setPalette(0);
        if (hr !== 0) {
            return hr;
        }
        if (this.isInGame !== 0) {
            const c4c = this.gameScreen;
            if (c4c) {
                c4c.reloadScreenResources();
            }
        } else {
            const c40 = this.scenarioScreen;
            if (c40) {
                c40.restoreScenarioSurfaces();
            }
            const ce8b4 = this.licenceScreen;
            if (ce8b4) {
                ce8b4.restoreSurfaces();
            }
            const c24 = this.mainMenu;
            if (c24) {
                c24.restoreSurfaces();
            }
            const c28 = this.creditsScreen;
            if (c28) {
                c28.restoreSurfaces();
            }
            const c2c = this.preferencesScreen;
            if (c2c) {
                c2c.restoreSurfaces();
            }
            const c30 = this.newGameScreen;
            if (c30) {
                c30.restoreSurfaces();
            }
            const c34 = this.joinGameScreen;
            if (c34) {
                c34.restoreSurfaces();
            }
            const c38 = this.startNetScreen;
            if (c38) {
                c38.restoreSurfaces();
            }
            const c3c = this.gameEndScreen;
            if (c3c) {
                c3c.restoreSurfaces();
            }
        }
        const cd884 = this.infoWindow;
        if (cd884) {
            cd884.restoreSurface();
        }
        return hr;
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

    // Original: sub_468dc0 at 0x468dc0
    /** Returns the IDirectSound interface. */
    getDirectSound() {
        return this.directSound;
    }
}

