// CApp — top-level game/app object, size 0x10844, no vtable.
// Part 1: accessors, ctor sub_419337, destroy sub_4194f5, timer tuning sub_4198a0, licence click sub_4199f0,
// periodic tick sub_419a92, back-buffer clear / message sub_419c00.
//
// Representations used in this file:
//  - Embedded sub-objects (+0x68, +0xd450, +0xe8b8, +0x107d8, +0x10810, +0x10824, +0x10834) are the nested
//    objects created by zeroInit(…, 'CApp'); `lea ecx,[this+off]` / `add eax, off` → `arg1.field_0xNN`.
//  - DirectDraw COM objects (+0x0 IDirectDraw, +0x4/+0x8 surfaces, +0xe4 IDirectSound) are host objects called
//    through `obj.vtable[off](obj, ...)`, as in free_402000.js / C45fd50.js.
//  - Win32 locals (SIZE, DDBLTFX) are zeroInit({}, 'W32_SIZE' / 'W32_DDBLTFX') objects with SDK-offset
//    `field_0xNN` keys.
//
// CApp — top-level game/app object, size 0x10844, no vtable.
// Part 2: screen teardown sub_419d00, second-phase init sub_419f10 (window, fonts, DirectDraw),
// DirectSound release/init sub_41a4d0/sub_41a4f0, menu-screen dispatch sub_41a7d6, game-screen message
// sub_41ab30, back-buffer getter sub_41ab62, font getter sub_41ab73, net-screen dispatch sub_41abb0,
// object-list lookup sub_41ad91.
//
// Representations used in this file:
//  - Embedded sub-objects (+0xd450 CAppConfig, +0x107d8, +0x10824) are the nested objects created by
//    zeroInit(…, 'CApp'); `lea ecx,[this+off]` → `arg1.field_0xNN`.
//  - DirectDraw / DirectSound COM objects (+0x0 IDirectDraw, +0x4/+0x8 surfaces, +0xe4 IDirectSound,
//    global 0x4a0f8c IDirectSoundBuffer) are host objects called through `obj.vtable[off](obj, ...)`.
//  - Out-params `&this->field_0xN` / `&data_4a0f8c` handed to COM / Win32 creators are `ref(obj, key)`.
//  - String literals and the window-proc code pointer are image VAs (numbers, §4).
//  - Win32 imports are called by API name (crt-library.json kind "win32-thunk").
//
// CApp — top-level game/app object, size 0x10844, no vtable.
// Part 3: the window-message handler sub_41adb0 (called from WndProc sub_4192b0 @0x4192d0 with ecx = app).
//
// The jump-table fragments sub_41b2f7, sub_41bd80, sub_41bf1c, sub_41c131, sub_41c1e7 (_abi.json "fragment_of":
// ["sub_41adb0"]; throwing stubs in free_4167a0.js / free_41bf1c.js) are switch-case bodies of this function and
// are ported inline here. Jump tables (read from the image, switched on by index with contents cited):
//   0x478da4 (WM_SETCURSOR, +0x20, 4)  = [0x41ae97, 0x41bbc2, 0x41bbd0, 0x41bbde]
//   0x478db4 (extended key - 0x21, 8)  = [0x41b2f7 x4, 0x41b29b, 0x41b2b2, 0x41b2c9, 0x41b2e0]
//   0x478dd4 (shift + key - 0x21, 4)   = [0x41b32e, 0x41bcf2, 0x41bd06, 0x41b33f]
//   0x478de4 (ctrl + key - 0x21, 4)    = [0x41bc94, 0x41c1c4, 0x41c1d8, 0x41bca5]
//   0x478df4 (+0xd888 - 1, 12)         = [0x41bd80, 0x41bdf0, 0x41c1e7, 0x41be41, 0x41be58, 0x41bf1c, 0x41bf7c,
//                                         0x41c046, 0x41bba9 x3, 0x41c131]
//
// Representations used in this file:
//  - Embedded sub-objects (+0xd450 CAppConfig, +0x10824 CObjList444920) and the embedded CSoundSlot[205] array at
//    +0xe8 (stride 0x108) are the nested objects/arrays created by zeroInit(…, 'CApp').
//  - +0x4 is the primary IDirectDrawSurface (host COM object, CApp.md:47); its slot 0x7c is SetPalette.
//  - [ebp+0x16] (pushed as a dword to the mouse handlers) is the high word of lParam (s3) in its low 16 bits; its
//    high 16 bits are the low word of the stack dword above the 4 argument slots (the caller's frame:
//    sub_4192b0's saved ebx). See the note at `s3hi` below.
//
// CApp — top-level game/app object, size 0x10844, no vtable.
// Part 4: network-session start sub_41c250, game-screen creation after world load sub_41c843, "server mode" test
// sub_41c916, join-screen result handler sub_41c951, join-by-address sub_41c9c3, host/join start sub_41cd36.
//
// Representations used in this file:
//  - Embedded sub-objects (+0x68 CAppSub68, +0xd450 CAppConfig, +0x10834 CAppSub10834) are the nested objects
//    created by zeroInit(…, 'CApp'); `lea ecx,[this+off]` → `arg1.field_0xNN`.
//  - +0x80 is the char[0x50] host-address buffer (Int8Array, §11 Strings).
//  - The word globals 0x476970 / 0x476972 are the low / high halves of the int32 property G.data_476970
//    (_globals.md 0x476970: lo16 = word flag 0x476970, hi16 = word 0x476972).
//  - +0xe0 comm objects (CCUDPGameServerComm vt 0x491780 / CCUDPGameCommunication vt 0x48dee4) are called through
//    obj.vtable; their classes are deferred (network, decision 2026-10-12), so these calls reach throwing stubs.
//  - String literals and code pointers are image VAs (numbers, §4). Win32 imports are called by API name:
// crt-library.md import table
//  - Stack-sharing: `push 1; push n; push 9; mov ecx,0x4a0cc0; call sub_467000` leaves the first `push 1`
//    on the stack (sub_467000 pops 2 slots), and it becomes the last argument of the following call.
//
// CApp — top-level game/app object, size 0x10844, no vtable.
// Part 5: licence-screen message sub_41d170, sound-effect table load/unload sub_41d255, info-window message
// sub_41d3e0, new-game-screen message sub_41d5c0, play sound effect sub_41d670, comm-object packet pump
// sub_41d700, CCListCommunication packet pump sub_41d8f0.
//
// Representations used in this file:
//  - The embedded CSoundSlot[0xcd] array at +0xe8 (stride 0x108) and the embedded sub-objects (+0x68 CAppSub68,
//    +0xd450 CAppConfig, +0x107d8 CAppSub107d8, +0x10810 CAppSub10810) are the nested objects/arrays created by
//    zeroInit(…, 'CApp'). Element `this+0xe8+i*0x108` → `app.soundSlots (+0xe8)[i]`; `lea ecx,[this+off]` of an
//    embedded struct → `app.field_0xNN`.
//  - `lea reg,[this+off]` of a scalar/pointer field kept in a register or stack temp ("local alias", CApp.md §1.3)
//    is a plain field access in JS.
//  - Stack char buffers are Uint8Arrays sized from the frame layout; string literals, string-table results
//    (sub_467000) and the static name tables 0x478700 / 0x477a1c are image VAs (numbers, §4, §6).
//  - Packet out-params (`lea eax,[ebp-N]; push eax` to a "get next packet" call) are localRef()s.
//  - Win32 imports are called by API name: [0x401fb8] = PostMessageA.
//
// CApp — top-level game/app object, size 0x10844, no vtable.
// Part 6: surface restore (sub_41e080), world/episode creation (sub_41e140, sub_41e590), dialog-result handlers
// (sub_41e790, sub_41e893), cursor/sound/info-window setters, Flip loop (sub_41ea50) and small getters.
//
// Representations used in this file:
//  - +0x4 is the primary IDirectDrawSurface (host COM object, CApp.md:47): slot 0x2c = Flip, 0x6c = Restore,
//    0x7c = SetPalette (DirectX 5 SDK IDirectDrawSurface slot order).
//  - Embedded members (+0xe8 CSoundSlot[205] stride 0x108, +0xd450 CAppConfig, +0xd88c char[], +0x107d8
//    CAppSub107d8, +0x10810 CAppSub10810, +0x10824 CObjList444920) are the nested objects/arrays created by
//    zeroInit(…, 'CApp'). `lea ecx, [this+off]` passed as `this` → this.field_0xNN.
//  - 0x4a0cc0 (string table), 0x4a0e54 (CCDAudio static instance), 0x4a0e78 (char[0x100] map path buffer):
//    the G.data_XXXXXX objects are passed where the original pushes / loads the address (as in CApp_part3.js).
//  - 0x4192f5 is a code pointer (callback registered with CWorld::sub_43af34) → passed as its VA.
//  - Imports 0x401fb8 = PostMessageA, 0x401fbc = SetCursor (CApp_part3.js).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32, ro_u8 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { byteN, cadd, cbyte, hi16s, hi16u, i16, i8, idiv32, lo16u, localRef, pack16, rd32, ref, setByteN, u16, uge, ugt, ule, ult, wr32 } from "../runtime/mem.js";
import { CreateFontA, CreateWindowExA, DefWindowProcA, DeleteObject, DirectDrawCreate, DirectSoundCreate, GetKeyState, GetStockObject, GetSystemMetrics, GetTextExtentPoint32A, KillTimer, LoadCursorA, LoadIconA, PostMessageA, PostQuitMessage, RegisterClassA, SelectObject, SetCursor, SetTimer, ShowWindow, Sleep, UpdateWindow } from "../runtime/win32.js";
import { C407300, C408ea0, C43c7f0, C4644a1, C4681e0, CBuffer256, CCDAudio, CCListCommunication, CCUDPGameCommunication, CCUDPGameServerComm, CCommand_Id36, CControl_Id01, CControl_Id02, CGameScreen, CInfoWindow, CJoinGameScreen, CLicenceScreen, CNewGameScreen, CPacket, CPreferencesScreen, CStartNetScreen, CWorld, destroySoundSlotArray, handleNewGameScreenMessage, prepareStartNetScreen } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, crtSleep, crtVecCtor, fclose, fopen, memmove, memset, sprintf, strcpy, strlen } from "./crt.js";
import { destructAppConfig } from "./free_402000.js";
import { readTickCount, setCdMusicMode } from "./free_407e51.js";
import { copyTextLineAlt, drawShadowedTextAligned, getGameRecordAddress, getGameRecordId, getListCountSigned, getPlayerEntryName, restoreAppSurfaces, shutdownAppWindow } from "./free_4167a0.js";
import { copyPacketPeerAddress, getGameRecordVersion } from "./free_41bf1c.js";
import { appendErrorLog } from "./free_433b20.js";
import { parseChatMessage, parseValuePairMessage } from "./free_4431c0.js";
import { popFirstPlayerItem } from "./free_443ae4.js";
import { emptyProcedure, translateCharCode } from "./free_4670a5.js";
// </imports>

// CApp has no vtable; its member functions are methods of this class (create one with new CApp()).
export class CApp {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_4072c0 at 0x4072c0
    // thiscall (this, s0), ret 4 (0x4072d6). Setter for +0xd874.
    /** Stores the focused text widget pointer (+0xd874) and returns it. */
    setFocusedWidget(widget: any): any {
        this.focusedWidget = widget;
        return widget;
    }

    // Original: sub_407800 at 0x407800
    // thiscall (this), ret (0x407810). Returns the primary surface pointer +0x4.
    /** Returns the DirectDraw primary surface (+0x4). */
    getPrimarySurface(): any {
        return this.primarySurface;
    }

    // Original: sub_407820 at 0x407820
    // thiscall (this), ret (0x40782f). Returns the IDirectDraw pointer +0x0.
    /** Returns the IDirectDraw object (+0x0). */
    getDirectDraw(): any {
        return this.directDraw;
    }

    // Original: sub_408d80 at 0x408d80
    // thiscall (this), ret (0x408dae). Returns 0x3f3 / +0xe89c when +0xe89c > 0, else 0xa.
    /** Returns 1011 / frame-timer period (+0xe89c), or 10 when the period is not positive. */
    getTicksPerSecond(): any {
        const periodMs = this.timerPeriodMs;
        if (periodMs > 0) {
            return idiv32(0x3f3, periodMs, 0x408da2);
        }
        return 0xa;
    }

    // Original: sub_408dd0 at 0x408dd0
    // thiscall (this), ret (0x408de0). Returns +0x4c (CGameScreen*).
    /** Returns the in-game CGameScreen (+0x4c). */
    getGameScreen(): any {
        return this.gameScreen;
    }

    // Original: sub_408e80 at 0x408e80
    // thiscall (this), ret (0x408e93). Returns +0xe0 (comm object pointer).
    /** Returns the network communication object (+0xe0). */
    getCommObject(): any {
        return this.gameComm;
    }

    // Original: sub_414b20 at 0x414b20
    // thiscall (this), ret (0x414b33). Returns +0xd878 (CWorld*).
    /** Returns the CWorld (+0xd878). */
    getWorld(): any {
        return this.world;
    }

    // Original: sub_414b40 at 0x414b40
    // thiscall (this), ret (0x414b52). Returns &this+0xd450 (embedded CAppConfig).
    /** Returns the embedded CAppConfig (+0xd450). */
    getConfig(): any {
        return this.config;
    }

    // Original: sub_414b80 at 0x414b80
    // thiscall (this), ret (0x414b98). Resets the embedded CAppStats (+0xe8b8) via sub_460b36.
    /** Resets the embedded CAppStats (+0xe8b8). */
    resetStats(): any {
        // thiscall, plain ret
        return this.stats.resetStats();
    }

    // Original: sub_414e50 at 0x414e50
    // thiscall (this), ret (0x414e62). Returns &this+0xe8b8 (embedded CAppStats).
    /** Returns the embedded CAppStats (+0xe8b8). */
    getStats(): any {
        return this.stats;
    }

    // Original: sub_414e70 at 0x414e70
    // thiscall (this), ret (0x414e87). Returns 1 if +0xd884 (CInfoWindow*) is non-NULL, else 0.
    /** Returns 1 if an info window (+0xd884) is open, else 0. */
    hasInfoWindow(): any {
        // CF = (ptr <u 1) = (ptr == NULL)
        const cf = (this.infoWindow === 0) ? 1 : 0;
        return ((-cf) + 1) | 0;
    }

    // Original: sub_419020 at 0x419020
    // thiscall (this), ret (0x419033). Getter for +0xd874.
    /** Returns the focused text widget pointer (+0xd874). */
    getFocusedWidget(): any {
        return this.focusedWidget;
    }

    // Original: sub_4192f5 at 0x4192f5
    // cdecl (3 slots). CWorld +0x17a notification callback `fn(ctx, a, b)` (WorldScheduler.md:167; stored at
    // 0x41c0b3 / 0x41e2c2 / 0x41e42d / 0x41e663). When the low word of s2 is 0x400, calls sub_41c843(ctx).
    /** World callback: on notification code 0x400 creates the game screen. */
    onWorldLoadNotify(unused1: any, code: any): any {
        if ((code & 0xffff) === 0x400) {
            this.createGameScreen();
        }
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax = sub_41c843 result on the 0x400 path)
    }

    // Original: sub_419310 at 0x419310
    // cdecl (3 slots). CWorld +0x17a notification callback (stored at 0x41c87f; WorldScheduler.md:167).
    // Unless the low word of s2 is 0x800, posts message 0x3e9 to the window G.data_477998 with
    // wParam = (int16)s2 sign-extended and lParam = s1.
    // Import [0x401fb8] = PostMessageA (IAT hint/name RVA 0x1c2e read from the image).
    // _abi.json returns "ax-only".
    /** World callback: posts message 0x3e9 (code, value) to the main window unless code is 0x800. */
    forwardWorldNotify(value: any, code: any): any {
        const code16 = code & 0xffff;
        if (code16 !== 0x800) {
            const postResult = PostMessageA(G.data_477998, 0x3e9, (code16 << 16) >> 16, value);
            // UNVERIFIED: on this path ax holds the low word of PostMessageA's result (no caller uses it).
            return postResult & 0xffff;
        }
        return code16;
    }

    // Original: sub_419337 at 0x419337
    // CApp ctor: thiscall (this), plain ret (0x4194f4), returns this. Alloc site 0x41ec48 in sub_41ebd5
    // (sub_46a378(0x10844) + zeroInit there, decision X2).
    /** CApp constructor: builds embedded sub-objects and zeroes the fields; returns this. */
    initApp(): any {
        this.peerList.initSortedList();
        // (cdecl __vec_ctor; its 0x14 bytes are popped at 0x4194ed). 0xcd CSoundSlot, stride 0x108, ctor sub_408550, no dtor.
        crtVecCtor(this.soundSlots, 0x108, 0xcd, 0x408550, 0);
        this.config.initAppConfig();
        this.stats.initStats();
        this.packetQueue.initPacketQueue();
        this.sessionList.initSortedList();
        this.playerList.initObjList();
        this.messageHistory.initMessageHistory();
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
    // CApp destroy (called by sub_419251 before operator delete): thiscall (this), plain ret (0x41989f).
    /** CApp destructor: deletes screens, world, comm, fonts, surfaces and sub-objects. */
    destroyApp(): any {
        // +0xd884 (CInfoWindow): 0x419501..0x419532
        if (this.infoWindow) {
            if (this.infoWindow) {
                this.infoWindow.releaseSurface();
                crtOperatorDelete(this.infoWindow);
            }
            this.infoWindow = 0;
        }
        // +0x64 (CCListCommunication): 0x419538..0x419573
        if (this.listCommunication) {
            this.listCommunication.stop();
            if (this.listCommunication) {
                this.listCommunication.destroyListCommunication();
                crtOperatorDelete(this.listCommunication);
            }
            this.listCommunication = 0;
        }
        // +0xe0 (comm object, polymorphic): 0x419579..0x41958f
        if (this.gameComm) {
            if (this.gameComm) {
                const obj = this.gameComm;
                obj.destroy(1);
            }
            this.gameComm = 0;
        }
        // +0xd878 (CWorld): 0x419599..0x4195c1
        if (this.world) {
            if (this.world) {
                this.world.destroy();
                crtOperatorDelete(this.world);
            }
            this.world = 0;
        }
        // Fonts +0x50..+0x60: DeleteObject (import 0x401f5c)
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
        // +0xe4 IDirectSound: Release (vt+8)
        if (this.directSound) {
            const obj = this.directSound;
            obj.release();
            this.directSound = 0;
        }
        if (this.directDraw !== 0) {
            // +0x40 (C4644a1): 0x419653..0x419678
            if (this.scenarioScreen) {
                if (this.scenarioScreen) {
                    this.scenarioScreen.destroyScenarioScreen();
                    crtOperatorDelete(this.scenarioScreen);
                }
                this.scenarioScreen = 0;
            }
            // +0xe8b4 (CLicenceScreen): 0x41967e..0x4196a6
            if (this.licenceScreen) {
                if (this.licenceScreen) {
                    this.licenceScreen.destroyLicenceScreen();
                    crtOperatorDelete(this.licenceScreen);
                }
                this.licenceScreen = 0;
            }
            // +0x24 (C408ea0): 0x4196ac..0x4196d1
            if (this.mainMenu) {
                if (this.mainMenu) {
                    this.mainMenu.releaseSurfaces();
                    crtOperatorDelete(this.mainMenu);
                }
                this.mainMenu = 0;
            }
            // +0x28 (C407300): 0x4196d7..0x4196fc
            if (this.creditsScreen) {
                if (this.creditsScreen) {
                    this.creditsScreen.releaseSurfaces();
                    crtOperatorDelete(this.creditsScreen);
                }
                this.creditsScreen = 0;
            }
            // +0x2c (CPreferencesScreen): 0x419702..0x419727
            if (this.preferencesScreen) {
                if (this.preferencesScreen) {
                    this.preferencesScreen.destroyPreferencesScreen();
                    crtOperatorDelete(this.preferencesScreen);
                }
                this.preferencesScreen = 0;
            }
            // +0x30 (CNewGameScreen): 0x41972d..0x419752
            if (this.newGameScreen) {
                if (this.newGameScreen) {
                    this.newGameScreen.destroyNewGameScreen();
                    crtOperatorDelete(this.newGameScreen);
                }
                this.newGameScreen = 0;
            }
            // +0x34 (CJoinGameScreen): 0x419758..0x41977d
            if (this.joinGameScreen) {
                if (this.joinGameScreen) {
                    this.joinGameScreen.destroyJoinGameScreen();
                    crtOperatorDelete(this.joinGameScreen);
                }
                this.joinGameScreen = 0;
            }
            // +0x38 (CStartNetScreen): 0x419783..0x4197a8
            if (this.startNetScreen) {
                if (this.startNetScreen) {
                    this.startNetScreen.destroyStartNetScreen();
                    crtOperatorDelete(this.startNetScreen);
                }
                this.startNetScreen = 0;
            }
            // +0x3c (C43c7f0): 0x4197ae..0x4197d3
            if (this.gameEndScreen) {
                if (this.gameEndScreen) {
                    this.gameEndScreen.destroyGameEndScreen();
                    crtOperatorDelete(this.gameEndScreen);
                }
                this.gameEndScreen = 0;
            }
            // +0x4c (CGameScreen): 0x4197d9..0x4197fe
            if (this.gameScreen) {
                if (this.gameScreen) {
                    this.gameScreen.destroyGameScreen();
                    crtOperatorDelete(this.gameScreen);
                }
                this.gameScreen = 0;
            }
            // +0x44 (C4681e0): 0x419804..0x419829
            if (this.videoPlayer) {
                if (this.videoPlayer) {
                    this.videoPlayer.destroyVideoWindow();
                    crtOperatorDelete(this.videoPlayer);
                }
                this.videoPlayer = 0;
            }
            // +0x4 primary surface: Release (vt+8)
            if (this.primarySurface) {
                const obj = this.primarySurface;
                obj.release();
                this.primarySurface = 0;
            }
            // +0x0 IDirectDraw: Release (vt+8), no NULL test (guarded by 0x41964a)
            const obj = this.directDraw;
            obj.release();
            this.directDraw = 0;
        }
        // Embedded member dtors, reverse construction order: 0x419851..0x419896
        this.messageHistory.destroyMessageHistory();
        this.playerList.destroyObjList();
        this.sessionList.destroySortedList();
        this.packetQueue.destroyPacketQueue();
        // call 0x405766. sub_405766 (0x405766..0x40576a: push ebp;
        // mov ebp, esp; pop ebp; ret) never reads ecx, so it takes no params (_abi.json params []).
        destructAppConfig();
        destroySoundSlotArray(this.soundSlots);
        return this.peerList.destroySortedList();
    }

    // Original: sub_4198a0 at 0x4198a0
    // thiscall (this), plain ret (0x4199ee). Recomputes the frame timing (+0xe894/+0xe898/+0xe89c) from the sample
    // accumulators and re-arms timer 1 on the main window. Only caller sub_41adb0 @0x41b18c ignores eax.
    /** Recomputes frame timing from sampled durations and re-arms window timer 1. */
    retuneFrameTimer(): any {
        if (this.syncPhaseSamples < 0xf) {
            return;                                         // eax not set: original returns caller's stale eax
        }
        const frameCount = this.frameSamples;
        if (frameCount > 0xa) {
            const avgMs = idiv32(this.frameTimeSum, frameCount, 0x4198d0);
            if (avgMs > 0x32) {
                this.avgFrameMs = avgMs;
            }
        }
        const oldPeriod = this.timerPeriodMs;
        let value: any = this.schedulerTimeSum;
        if (value > 0xa) {
            let avgMs: any = idiv32(value, this.syncPhaseSamples, 0x4198f8);
            if (avgMs > 0xf) {
                let divisor: any = idiv32((0x3e8 - ((avgMs + 0x32) | 0)) | 0, this.avgFrameMs, 0x419910);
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
            let ticksPerSec: any = idiv32(0x3f3, this.timerPeriodMs, 0x419963);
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
    // thiscall (this, s0 = HWND, s1, s2), ret 0xc (0x419a87 / 0x419a8f). s1/s2 are passed on unchanged to
    // sub_4076c0, which reads them as words. Only caller sub_41adb0 @0x41b861.
    /** Forwards a click to the credits screen; on exit returns to the main menu. */
    handleCreditsClick(hwnd: any, x: any, y: any): any {
        // No NULL test of +0x28 before the call.
        let res: any = this.creditsScreen.handleClick(x, y);
        if (res !== 1) {
            return res;
        }
        this.clearScreen(1, 0, 0);
        // delete +0x28 (C407300)
        const credits = this.creditsScreen;
        if (credits) {
            credits.releaseSurfaces();
            crtOperatorDelete(this.creditsScreen);
        }
        this.creditsScreen = 0;
        let menu: any = new C408ea0().initMainMenu();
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
    // thiscall (this, s0 = present flag, s1 = text (char*) or 0, s2 = sleep flag), ret 0xc (0x419cfb).
    // Clears the back buffer (+0x8) with a colour-fill Blt; if s0, optionally draws s1 centred, flips (sub_41ea50),
    // clears again and optionally sleeps 1 s.
    /** Clears the back buffer; optionally draws a centred message, flips and sleeps 1 s. */
    clearScreen(present: any, message: any, pause: any): any {
        // [ebp-0x70] DDBLTFX local (0x64 bytes): dwSize at +0x0, dwFillColor at +0x50 ([ebp-0x20]).
        // UNVERIFIED: the other DDBLTFX members are uninitialised stack in the original (never written here);
        // they are 0 in the port (§12d: keep the zero).
        const bltFx = zeroInit({}, 'W32_DDBLTFX');
        bltFx.field_0x0 = 0x64;
        bltFx.field_0x50 = 0;
        let surface: any = this.backBuffer;
        let res: any = surface.blt(0, 0, 0, 0x1000400, bltFx);
        if (present === 0) {
            return res;
        }
        const hdc = localRef(0);                          // [ebp-0xc] HDC out-param
        surface = this.backBuffer;
        res = surface.getDC(hdc);
        if (res === 0) {
            if (message) {
                res = G.data_477994.getFont(2);
                const oldFont = SelectObject(hdc.get(), res);
                // [ebp-0x8],[ebp-0x4]: SIZE local for GetTextExtentPoint32A (cx at +0x0, cy at +0x4).
                // Uninitialised stack in the original; GetTextExtentPoint32A writes it before the read at 0x419c92.
                const textSize = zeroInit({}, 'W32_SIZE');
                res = strlen(message);
                // (the &size pushed at 0x419c6f is its 4th argument)
                GetTextExtentPoint32A(hdc.get(), message, res, textSize);
                SelectObject(hdc.get(), oldFont);
                const boxW = (textSize.field_0x0 + 0xa) | 0;
                const half = (textSize.field_0x0 - (textSize.field_0x0 >> 31)) >> 1;
                const textX = (0x190 - half) | 0;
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
    // thiscall (this, s0), ret 4. Tears down the current game/net screens and the world; returns 0, or 1 when the
    // CBuffer256 allocation fails.
    /** Deletes game/net screens and the world (and the comm object unless keepComm). */
    teardownGameSession(keepComm: any): any {
        let gameKey: any = -1;
        let peerId: any = gameKey;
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
                let packet: any = new CBuffer256().initBuffer256();
                if (!packet) {
                    return 1;
                }
                packet.buildMsg7b(peerId, gameKey);
                this.packetQueue.enqueuePacket(packet);
            }
            // +0x4c (CGameScreen): 0x419dda..0x419dff
            if (this.gameScreen) {
                if (this.gameScreen) {
                    this.gameScreen.destroyGameScreen();
                    crtOperatorDelete(this.gameScreen);
                }
                this.gameScreen = 0;
            }
            // +0x30 (CNewGameScreen): 0x419e05..0x419e2e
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
            // +0x34 (CJoinGameScreen): 0x419e78..0x419e9d
            if (this.joinGameScreen) {
                if (this.joinGameScreen) {
                    this.joinGameScreen.destroyJoinGameScreen();
                    crtOperatorDelete(this.joinGameScreen);
                }
                this.joinGameScreen = 0;
            }
            // +0x4c (CGameScreen): 0x419ea3..0x419ec8
            if (this.gameScreen) {
                if (this.gameScreen) {
                    this.gameScreen.destroyGameScreen();
                    crtOperatorDelete(this.gameScreen);
                }
                this.gameScreen = 0;
            }
        }
        // +0xd878 (CWorld): 0x419ece..0x419ef6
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
    // thiscall (this, s0 = hInstance, s1 = nCmdShow, s2 = host flag, s3 = arg of sub_41cd36), ret 0x10.
    // Second-phase CApp init (caller sub_41ebd5 @0x41ec86): cursors, config load, CD audio, window class + window,
    // five fonts, DirectDraw (cooperative level, display mode, flipping primary + back buffer), then either the
    // network start (sub_41cd36) or the "Welcome.avi" player (C4681e0), and the frame timer.
    /** Second-phase init: cursors, config, window, fonts, DirectDraw, then intro or net start. */
    initWindowAndDisplay(hInstance: any, nCmdShow: any, launchNetwork: any, hostAddress: any): any {
        this.arrowCursor = LoadCursorA(hInstance, 0x478a53);
        this.gotoCursor = LoadCursorA(hInstance, 0x478a4b);       // "GotoCur"
        this.attackCursor = LoadCursorA(hInstance, 0x478a42);       // "AttackCu"
        this.protectCursor = LoadCursorA(hInstance, 0x478a38);       // "ProtectCu"
        // read-only ptr → 0x47799c "Capone.config"
        let esi: any = this.config.loadConfigFile(ro_u32(0x4779ac));
        if (G.data_4779b4 !== 0) {
            this.config.setPlayerName(G.data_4e4dcc);
        }
        this.musicVolume = this.config.getMusicVolume();
        this.soundVolume = this.config.getSoundVolume();
        if (G.data_4a0e54.openDevice() === 0) {
            appendErrorLog(0x478a5c, 0);                        // push 0x478a5c "Couldn't initialize CD Audio."
        }
        if (esi !== 0) {
            return 0;
        }
        // WNDCLASSA at [ebp-0xa4]..[ebp-0x7d] (0x28 bytes; _layouts_extra.json W32_WNDCLASSA, winuser.h offsets, §12d).
        // Every field is written (0x419fda..0x41a043) before RegisterClassA.
        const wndClass = zeroInit({}, 'W32_WNDCLASSA');
        wndClass.field_0x0 = 3;
        wndClass.field_0x4 = 0x4192b0;                        // lpfnWndProc, code VA
        const zeroVal = 0;
        wndClass.field_0x8 = zeroVal;
        wndClass.field_0xc = zeroVal;
        wndClass.field_0x10 = hInstance;
        wndClass.field_0x14 = LoadIconA(hInstance, 0x478a8f);
        wndClass.field_0x18 = LoadCursorA(0, 0x478a86);
        wndClass.field_0x1c = GetStockObject(4);
        wndClass.field_0x20 = 0;
        wndClass.field_0x24 = 0x478a7a;                       // mov dword [ebp-0x80], 0x478a7a "Legal Crime" (lpszClassName)
        RegisterClassA(wndClass);
        // push 0; call [0x401fa0] CreateWindowExA. SM_CYSCREEN (1) is queried before SM_CXSCREEN (0).
        const screenH = GetSystemMetrics(1);
        const screenW = GetSystemMetrics(0);
        esi = CreateWindowExA(0, 0x478a7a, 0x476950, 0x80000000, 0, 0, screenW, screenH, 0, 0, hInstance, 0);
        if (!esi) {
            appendErrorLog(0x478af6, 0x397);                    // push 0x478af6 "Window creation failed!"
            return 0;
        }
        G.data_477998 = esi;
        ShowWindow(esi, nCmdShow);
        UpdateWindow(esi);
        // Fonts: CreateFontA (import 0x401f30) (h, 0, 0, 0, weight, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96 "Arial")
        this.font14 = CreateFontA(0xe, 0, 0, 0, 0x190, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font14 === 0) {
            appendErrorLog(0x478b0e, 0x3ac);                    // "Font loading failed!"
            return shutdownAppWindow(esi);
        }
        this.font16 = CreateFontA(0x10, 0, 0, 0, 0x1f4, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font16 === 0) {
            appendErrorLog(0x478b0e, 0x3b8);
            return shutdownAppWindow(esi);                         // 0x41a382..0x41a390 (eax kept)
        }
        this.font24Bold = CreateFontA(0x18, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font24Bold === 0) {
            appendErrorLog(0x478b0e, 0x3c4);
            return shutdownAppWindow(esi);                         // 0x41a3a5..0x41a3b3 (eax kept)
        }
        this.font16Bold = CreateFontA(0x10, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font16Bold === 0) {
            appendErrorLog(0x478b0e, 0x3d0);
            return shutdownAppWindow(esi);                         // 0x41a3c8..0x41a3d6 (eax kept)
        }
        this.font28Bold = CreateFontA(0x1c, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96);
        if (this.font28Bold === 0) {
            appendErrorLog(0x478b0e, 0x3dd);
            return shutdownAppWindow(esi);                         // 0x41a3eb..0x41a3f9 (eax kept)
        }
        // &this->directDraw (+0x0) = lplpDD; thunk → DirectDrawCreate
        if (DirectDrawCreate(0, ref(this, 'field_0x0'), 0) !== 0) {
            appendErrorLog(0x478b23, 0x3e7);                    // "Direct draw initialization failed!"
            return shutdownAppWindow(esi);                         // 0x41a40e..0x41a41c (eax kept)
        }
        // IDirectDraw::SetCooperativeLevel(hwnd, DDSCL_EXCLUSIVE|DDSCL_FULLSCREEN = 0x11)
        const dd = this.directDraw;
        if (dd.setCooperativeLevel(esi, 0x11) !== 0) {
            appendErrorLog(0x478b46, 0x440);                    // "Direct draw cooperation level setting failed!"
            return shutdownAppWindow(esi);                         // 0x41a431..0x41a43f (eax kept)
        }
        // IDirectDraw::SetDisplayMode(800, 600, 16)
        const dd_2 = this.directDraw;
        if (dd_2.setDisplayMode(0x320, 0x258, 0x10) !== 0) {
            appendErrorLog(0x478b74, 0x44d);                    // "Can't set display mode to 800*600*8!"
            return shutdownAppWindow(esi);                         // 0x41a454..0x41a462 (eax kept)
        }
        // DDSURFACEDESC at [ebp-0x7c] (0x6c bytes, §12d).
        // UNVERIFIED: the original writes only dwSize, dwFlags, dwBackBufferCount and ddsCaps; every other field is
        // stack garbage passed to CreateSurface (zero here).
        const surfDesc = zeroInit({}, 'W32_DDSURFACEDESC');
        surfDesc.field_0x0 = 0x6c;
        surfDesc.field_0x4 = 0x21;
        surfDesc.field_0x68 = 0x218;
        surfDesc.field_0x14 = 1;
        // mov ecx, [ecx]; call [ecx+0x18] — IDirectDraw::CreateSurface(&ddsd, &this->primarySurface (+0x4), NULL)
        const dd_3 = this.directDraw;
        if (dd_3.createSurface(surfDesc, ref(this, 'field_0x4'), 0) !== 0) {
            appendErrorLog(0x478b99, 0x45b);                    // "Primary surface creation failed!"
            return shutdownAppWindow(esi);                         // 0x41a477..0x41a485 (eax kept)
        }
        // DDSCAPS at [ebp-0x10] (one DWORD dwCaps; _layouts_extra.json W32_DDSCAPS, ddraw.h, §12d).
        const bbCaps = zeroInit({}, 'W32_DDSCAPS');
        bbCaps.field_0x0 = 4;
        // mov ecx, [ecx]; call [ecx+0x30] — IDirectDrawSurface::GetAttachedSurface(&caps, &this->backBuffer (+0x8))
        const surf = this.primarySurface;
        if (surf.getAttachedSurface(bbCaps, ref(this, 'field_0x8')) !== 0) {
            appendErrorLog(0x478bba, 0x463);                    // "Back surface creation failed!"
            return shutdownAppWindow(esi);                         // 0x41a49a..0x41a4a8 (eax kept)
        }
        this.clearScreen(1, 0, 0);
        // → s2 of sub_419c00
        const loadingMsg = G.data_4a0cc0.getString(9, 0);
        this.clearScreen(1, loadingMsg, 0);
        if (launchNetwork !== 0) {
            if (this.startNetworkFromCommandLine(hostAddress) === 0) {
                appendErrorLog(0x478a9c, 0x46d);                // "KALI starting failed!"
                return shutdownAppWindow(esi);                     // 0x41a2a0..0x41a2ae (eax kept)
            }
        } else {
            let videoWin: any = new C4681e0().initVideoPlayer(0x478ab2);
            this.videoPlayer = videoWin;
            if (!(videoWin && videoWin.openVideoWindow(esi, hInstance) !== 0)) {
                appendErrorLog(0x478abe, 0x4a3);                // "Out of memory while allocation memory to video display!"
                return shutdownAppWindow(esi);                     // 0x41a2fa..0x41a308 (eax kept)
            }
        }
        if (SetTimer(esi, 1, this.timerPeriodMs, 0) === 0) {
            appendErrorLog(0x478bd8, 0x4b9);                    // "Flipping timer setting failed!"
            return shutdownAppWindow(esi);                         // 0x41a4bd..0x41a4cb (eax kept)
        }
        return 1;
    }

    // Original: sub_41a4d0 at 0x41a4d0
    // thiscall (this), plain ret. Releases the IDirectSound object (+0xe4) without a NULL test.
    /** Releases the IDirectSound object (+0xe4). */
    releaseDirectSound(): any {
        const sound = this.directSound;
        const refCount = sound.release();
        this.directSound = 0;
        return refCount;
    }

    // Original: sub_41a4f0 at 0x41a4f0
    // thiscall (this), plain ret. DirectSound init: WAVEFORMATEX 0x4a0f78 (PCM, 2 ch, 22050 Hz, 16 bit), primary
    // buffer DSBUFFERDESC 0x4a0f90 → IDirectSoundBuffer* 0x4a0f8c, then sub_41d255(0) loads the sound slots.
    // Every return leaves eax from the last call (callers 0x41b770/0x41bb23/0x41bc2f ignore it).
    /** Creates the DirectSound primary buffer (22050 Hz stereo 16-bit) and loads sound slots. */
    initDirectSound(): any {
        memset(G.data_4a0f78, 0, 0x12);
        G.data_4a0f78.field_0x0 = 1;                        // wFormatTag = PCM
        G.data_4a0f78.field_0x2 = 2;
        G.data_4a0f78.field_0x4 = 0x5622;
        const blockAlign = 4;
        G.data_4a0f78.field_0xc = blockAlign & 0xffff;
        G.data_4a0f78.field_0x8 = Math.imul(blockAlign & 0xffff, G.data_4a0f78.field_0x4) >>> 0;
        G.data_4a0f78.field_0xe = 0x10;
        // call memset. The 0x14 bytes span the IDirectSoundBuffer*
        // global 0x4a0f8c (4 bytes) and DSBUFFERDESC 0x4a0f90 +0x0..+0xf (_globals.md 0x4a0f8c note). G holds them as two
        // globals (data_4a0f8c scalar, data_4a0f90 struct), so the one memset is applied to both parts.
        // Equivalent split: 0x14 = 4 (0x4a0f8c, NULL pointer) + 0x10 (0x4a0f90 +0x0..+0xf); both parts end up zero, and
        // +0x10 (lpwfxFormat, 0x4a0fa0) lies outside the range in both forms.
        G.data_4a0f8c = 0;
        memset(G.data_4a0f90, 0, 0x10);
        G.data_4a0f90.field_0x0 = 0x14;
        G.data_4a0f90.field_0x4 = 1;
        G.data_4a0f90.field_0x8 = 0;
        const zeroVal = 0;
        G.data_4a0f90.field_0x10 = zeroVal;
        // thunk → DirectSoundCreate
        let hr: any = DirectSoundCreate(zeroVal, ref(this, 'field_0xe4'), zeroVal);
        if (hr !== 0) {
            return hr;
        }
        // call [ecx+0x18] — IDirectSound::SetCooperativeLevel(hwnd, DSSCL_PRIORITY = 2)
        const ds = this.directSound;
        if (ds.setCooperativeLevel(G.data_477998, 2) !== 0) {
            return appendErrorLog(0x478c47, 0x501);             // "Direct sound cooperation level setting failed!" (eax kept)
        }
        // mov eax, [eax]; call [eax+0xc] — IDirectSound::CreateSoundBuffer(&dsbd, &data_4a0f8c, NULL)
        const ds_2 = this.directSound;
        if (ds_2.createSoundBuffer(G.data_4a0f90, ref(G, 'data_4a0f8c'), 0) !== 0) {
            return appendErrorLog(0x478c1b, 0x4fa);             // "Couldn't create DirectSound primary buffer." (eax kept)
        }
        // IDirectSoundBuffer::SetFormat(&wfx)
        const buf = G.data_4a0f8c;
        if (buf.setFormat(G.data_4a0f78) !== 0) {
            return appendErrorLog(0x478bf7, 0x4f5);             // "Couldn't set correct output format." (eax kept)
        }
        this.loadSoundSlots(0);
        // IDirectSoundBuffer::SetVolume(0)
        const buf_2 = G.data_4a0f8c;
        hr = buf_2.setVolume(0);
        return hr;
    }

    // Port of sub_41a7d6 — no PseudoC-result/sub_41a7d6.c (jump-reached fragments merged); ghidra fcn.0041a7d6.c;
    // disasm 0x41a7d6
    // thiscall (this, s0 = hwnd, s1, s2), ret 0xc. Passes (s1, s2) to the menu object +0x24 (sub_4092a4) and acts on
    // its choice 1..5 through jump table 0x478cfc. The only caller (sub_41adb0 @0x41b842) ignores eax; every return
    // below keeps the eax of the original path.
    /** Forwards a click to the main menu and opens the chosen screen (licence, net, prefs...). */
    handleMainMenuClick(hwnd: any, x: any, y: any): any {
        let res: any = this.mainMenu.handleClick(x, y);
        let ebx: any = (res - 1) | 0;
        if (ugt(ebx, 4)) {
            return res;
        }
        // table 0x478cfc = {0x41a96c, 0x41a803, 0x41a9db, 0x41aa47, 0x41aabb}
        switch (ebx) {
        case 1: {                                           // → 0x41a803
            ebx = fopen(0x478c90, 0x478c9b);
            if (ebx === 0) {
                ebx = new CLicenceScreen().initLicenceScreen();
                this.licenceScreen = ebx;
                this.clearScreen(1, 0, 0);
                // +0x24 (C408ea0): 0x41a84e..0x41a871
                if (this.mainMenu) {
                    this.mainMenu.releaseSurfaces();
                    crtOperatorDelete(this.mainMenu);
                }
                this.mainMenu = 0;
                const screen = this.licenceScreen;
                if (!screen) {
                    return appendErrorLog(0x478cc2, 0x576);     // "Out of memory while allocation memory to licence input!" (eax kept)
                }
                res = screen.setupLicenceScreen(this.directDraw);
                if (res !== 0) {
                    return res;
                }
                return appendErrorLog(0x478c9d, 0x57b);         // "Licence input initialization failed!" (eax kept)
            }
            fclose(ebx);
            let skipToPost: any = false;                         // paths that jump to 0x41aaaa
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
                // +0x24 (C408ea0): 0x41a924..0x41a947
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
            break;                                          // → 0x41aaaa
        }
        case 0: {                                           // → 0x41a96c
            // +0x24 (C408ea0): 0x41a96c..0x41a991
            if (this.mainMenu) {
                this.mainMenu.releaseSurfaces();
                crtOperatorDelete(this.mainMenu);
            }
            const screen = 0;
            this.mainMenu = screen;
            this.clearScreen(1, screen, screen);
            ebx = new C4644a1().initScenarioScreen();
            this.scenarioScreen = ebx;
            if (ebx) {
                res = ebx.openScenarioScreen(this.directDraw);
                if (res !== 0) {
                    return res;
                }
            }
            break;
        }
        case 2: {                                           // → 0x41a9db
            this.clearScreen(1, 0, 0);
            // +0x24 (C408ea0): 0x41a9e8..0x41aa0b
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
        case 3: {                                           // → 0x41aa47
            this.clearScreen(1, 0, 0);
            // +0x24 (C408ea0): 0x41aa54..0x41aa77
            if (this.mainMenu) {
                this.mainMenu.releaseSurfaces();
                crtOperatorDelete(this.mainMenu);
            }
            this.mainMenu = 0;
            ebx = new C407300().initCreditsScreen();
            this.creditsScreen = ebx;
            if (ebx) {
                res = ebx.openScreen(this.directDraw);
                if (res !== 0) {
                    return res;
                }
            }
            // falls through to 0x41aaaa
            break;
        }
        case 4: {                                           // → 0x41aabb
            // +0x64 (CCListCommunication): 0x41aabb..0x41aaea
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
    // thiscall (this, s0 = hwnd, s1, s2), ret 0xc. Passes (s1, s2) to the game screen +0x4c (sub_411f84); on result 1
    // posts WM_CLOSE to s0.
    /** Forwards a click to the game screen; posts WM_CLOSE when it returns 1. */
    handleGameScreenClick(hwnd: any, x: any, y: any): any {
        let res: any = this.gameScreen.onLeftButtonDown(x, y);
        if (res === 1) {
            res = PostMessageA(hwnd, 0x10, 0, 0);
        }
        return res;
    }

    // Original: sub_41ab62 at 0x41ab62
    // thiscall (this), plain ret (0x41ab72). Returns the back-buffer surface pointer +0x8.
    /** Returns the back-buffer surface (+0x8). */
    getBackBuffer(): any {
        return this.backBuffer;
    }

    // Original: sub_41ab73 at 0x41ab73
    // thiscall (this, s0), ret 4. Font getter: jump table 0x478d10 on s0 (0..4), default (s0 >u 4) → +0x54.
    /** Returns font handle 0..4 (+0x50..+0x60); out-of-range indices give font 1. */
    getFont(fontIndex: any): any {
        if (ugt(fontIndex, 4)) {
            return this.font16;
        }
        // table 0x478d10 = {0x41ab86, 0x41aba6, 0x41ab8e, 0x41ab96, 0x41ab9e}
        switch (fontIndex) {
        case 0: return this.font14;
        case 1: return this.font16;
        case 2: return this.font24Bold;
        case 3: return this.font16Bold;
        case 4: return this.font28Bold;
        }
    }

    // Original: sub_41abb0 at 0x41abb0
    // thiscall (this, s0 = hwnd, s1, s2), ret 0xc. Passes (s1, s2) to the net-lobby object +0x3c (sub_43db50); on
    // result 1: if a comm object exists it sends a CPacket, stops and deletes the comm object; deletes +0x3c; then
    // opens either the start-net screen (+0x38, after the comm path) or the C4644a1 screen (+0x40). Posts WM_CLOSE
    // to s0 when the new screen fails.
    /** Forwards a click to the game-end screen; on exit opens the start-net or scenario screen. */
    handleGameEndScreenClick(hwnd: any, x: any, y: any): any {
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
        // +0x3c (C43c7f0): 0x41ac7d..0x41aca0
        if (this.gameEndScreen) {
            this.gameEndScreen.destroyGameEndScreen();
            crtOperatorDelete(this.gameEndScreen);
        }
        this.gameEndScreen = 0;
        if (esi === 0) {
            esi = new C4644a1().initScenarioScreen();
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
        let skipToPost: any = false;                             // paths that jump to 0x41ad25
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
    // thiscall (this, s0), ret 4. Lookup in the embedded object list +0x10824 (sub_444a21).
    /** Looks up an entry by id in the embedded player list (+0x10824). */
    findPlayerById(playerId: any): any {
        return this.playerList.findItemById(playerId);
    }

    // Original: sub_41adb0 at 0x41adb0
    // thiscall (this = app, s0 = hWnd, s1 = msg, s2 = wParam, s3 = lParam), ret 0x10 (0x41aeab / 0x41bbbf).
    /** Main window procedure: timer ticks, input, screen dispatch and app messages. */
    windowProc(hwnd: any, msg: any, wParam: any, lParam: any): any {
        let keyCode: any = wParam;
        let ebx: any = 0;
        let phaseChanged: any = 0;
        let elapsed: any = 0;                                    // [ebp-0x128]
        let clickResult: any = 0;                                    // [ebp-0x12c]
        let rc: any = 0;
        // [ebp+0x16] dword: low 16 bits = hi16(lParam) (bytes 2..3 of s3). UNVERIFIED: its high 16 bits come from the
        // caller's stack above the 4 argument slots (_abi.json notes "reads stack beyond ret 16 area"); that value
        // cannot be reproduced, 0 is used. The callees read only the low word of that slot (e.g. sub_41ab30,
        // sub_413350 @0x41335b `mov di, word [ebp+8]`, sub_4480c1 @0x4480cd, sub_435f75 @0x435f81).
        const s3hi = hi16u(lParam);

        // Shared tail blocks (targets of several jumps in the original); each is followed by `break dflt`.
        const loc_41b063 = () => {
            PostMessageA(hwnd, 0x10, 0, 0);
        };
        const loc_41be41 = () => {
            PostMessageA(G.data_477998, 0x10, 0, 0);
        };
        // CD track from the config, then sub_41d670(app, 0xa, 0)
        const loc_41bb74 = () => {
            const r = this.config.getMusicVolume();
            G.data_4a0e54.setMusicLevel(r);
            this.playSound(0xa, ebx);
        };
        // tail of the WM_TIMER handler; falls into 0x41b18a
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
        // apply +0x107d0 to every CSoundSlot of the array at +0xe8 (stride 0x108), until &this+0xd450
        const loc_41bcaf = () => {
            let i: any = 0;
            for (;;) {
                this.soundSlots[i].setVolumeLevel(this.soundVolume);
                i = i + 1;
                // 0xd450 <= 0xe8 + i*0x108, unsigned
                if (ule(0xd450, 0xe8 + Math.imul(i, 0x108))) {
                    break;
                }
            }
        };
        // 0x41bbfd..0x41bc7e (WM_KEYDOWN while +0x44 is set) and 0x41bb54..0x41bb6e (msg 0x4c8): new C408ea0 at +0x24
        // then 0x41bb74; on failure 0x41bc71 (PostMessageA WM_CLOSE) first.
        const newMenu408ea0 = () => {
            let p: any = new C408ea0().initMainMenu();
            this.mainMenu = p;
            // test ecx, ecx; je 0x41bc71; push [esi]; call 0x408f60; test eax, eax; je/jne
            if (p && p.openScreen(this.directDraw) !== 0) {
                loc_41bb74();
                return;
            }
            PostMessageA(hwnd, 0x10, ebx, ebx);
            loc_41bb74();
        };
        // 0x41be0a..0x41be53 (and 0x41c20c..0x41c244): new CStartNetScreen at +0x38; failure → 0x41be41
        const newScreen433db0 = () => {
            let p: any = new CStartNetScreen().initStartNetScreen();
            ebx = p;
            this.startNetScreen = p;
            if (p && prepareStartNetScreen(p, this.directDraw) !== 0) {
                return;
            }
            loc_41be41();
        };

        dflt: {
            // cmp/je chain on msg
            if (msg === 0x1c) {                              // WM_ACTIVATEAPP → 0x41ae6e
                this.isActive = keyCode;
                if (keyCode !== 0) {
                    break dflt;
                }
                this.primarySurface.setPalette(ebx);  // IDirectDrawSurface::SetPalette(0)
                break dflt;
            }
            if (msg === 0x1) {                               // WM_CREATE → 0x41bba9
                break dflt;
            }
            if (msg === 0x20) {                              // WM_SETCURSOR → 0x41ae88
                ebx = this.cursorIndex;
                if (ugt(ebx, 3)) {
                    SetCursor(this.arrowCursor);
                    return 1;
                }
                switch (ebx) {                              // table 0x478da4 = [0x41ae97, 0x41bbc2, 0x41bbd0, 0x41bbde]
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
            if (msg === 0x113) {                             // WM_TIMER → 0x41aeae
                if (this.world !== ebx) {
                    ebx = readTickCount();
                    this.world.runSchedulerTick(this.schedulerStepMs);
                    elapsed = (readTickCount() - ebx) | 0;
                    const lastPhase = this.lastSyncPhase;
                    rc = i8(this.world.getSyncPhase());
                    if (lastPhase !== rc) {
                        phaseChanged = 1;
                        this.syncPhaseSamples = (this.syncPhaseSamples + 1) | 0;
                        this.lastSyncPhase = i8(this.world.getSyncPhase());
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
                            if (i8(w.getSyncPhase()) > 0) {
                                this.hasGameStarted = 1;
                            }
                        }
                    }
                    if (this.gameScreen === 0) {
                        loc_41b174();
                        break dflt;
                    }
                    if (this.hasGameStarted !== 0 && this.world.isGameOver() === 0 && this.infoWindow === 0) {
                        ebx = this.world.getStartingMoney();
                        const str = G.data_4a0cc0.getString(9, 1);
                        // UNVERIFIED: original can overflow gameEndMessage (+0xd88c) here (unbounded strcpy, decision X8)
                        strcpy(this.gameEndMessage, str);
                        if (this.gameComm !== 0) {
                            this.teardownGameSession(1);
                        } else {
                            this.teardownGameSession(0);
                        }
                        let endScreen: any = new C43c7f0().initGameEndScreen(ebx);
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
                let c: any = this.scenarioScreen;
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
            if (msg === 0x102 || msg === 0x103) {             // WM_CHAR / WM_DEADCHAR → 0x41b196
                if (this.isCharTranslationOn !== ebx) {
                    keyCode = translateCharCode(keyCode);
                }
                const c = this.focusedWidget;
                // UNVERIFIED: for char codes outside the CRT ctype table the original reads past 0x49f45d (ported literally).
                if (c && c.getWidgetKind() === 0 && (ro_u8(0x49f45d + keyCode) & 0x20) === 0) {
                    this.focusedWidget.handleKey(keyCode, lParam);
                    break dflt;
                }
                if (keyCode !== 0x9) {
                    break dflt;
                }
                if (this.hasGameStarted === ebx) {
                    break dflt;
                }
                if (this.gameScreen === ebx) {
                    break dflt;
                }
                if (((i16(GetKeyState(0x11)) >>> 16) & 0xffff) !== 0) {
                    break dflt;
                }
                this.gameScreen.selectNextObject();
                break dflt;
            }
            if (msg === 0x100) {                             // WM_KEYDOWN → 0x41b209
                if (this.videoPlayer !== ebx) {
                    const edx = this.videoPlayer;
                    if (edx) {
                        edx.destroyVideoWindow();
                        crtOperatorDelete(this.videoPlayer);
                    }
                    this.videoPlayer = ebx;
                    this.clearScreen(1, ebx, ebx);
                    this.initDirectSound();
                    newMenu408ea0();                        // 0x41bc34..0x41bc7e ([ebp-0x120])
                    break dflt;
                }
                if (keyCode === 0xd) {
                    let c: any = this.gameScreen;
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
                    // table = [0x41b2f7 x4, 0x41b29b, 0x41b2b2, 0x41b2c9, 0x41b2e0]
                    switch (ebx) {
                        case 4: {                           // 0x41b29b (VK_LEFT)
                            const c = this.gameScreen;
                            if (c) {
                                c.scrollViewHalfPage(3);
                            }
                            break dflt;
                        }
                        case 5: {                           // 0x41b2b2 (VK_UP)
                            const c = this.gameScreen;
                            if (c) {
                                c.scrollViewHalfPage(0);
                            }
                            break dflt;
                        }
                        case 6: {                           // 0x41b2c9 (VK_RIGHT)
                            const c = this.gameScreen;
                            if (c) {
                                c.scrollViewHalfPage(1);
                            }
                            break dflt;
                        }
                        case 7: {                           // 0x41b2e0 (VK_DOWN)
                            const c = this.gameScreen;
                            if (c) {
                                c.scrollViewHalfPage(2);
                            }
                            break dflt;
                        }
                    }
                    // 0x41b2f7 (entries 0..3: VK_PRIOR, VK_NEXT, VK_END, VK_HOME)
                    if (((i16(GetKeyState(0x11)) >>> 16) & 0xffff) !== 0) {
                        ebx = (keyCode - 0x21) | 0;
                        if (!ugt(ebx, 3)) {
                            // table = [0x41bc94, 0x41c1c4, 0x41c1d8, 0x41bca5]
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
                    if (((i16(GetKeyState(0x10)) >>> 16) & 0xffff) !== 0) {
                        ebx = (keyCode - 0x21) | 0;
                        if (!ugt(ebx, 3)) {
                            // table = [0x41b32e, 0x41bcf2, 0x41bd06, 0x41b33f]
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
                // cmp/je chain on the virtual-key code
                if (keyCode === 0x1b) {                         // VK_ESCAPE → 0x41b3ee
                    if (this.mainMenu !== ebx) {
                        PostMessageA(hwnd, 0x10, ebx, ebx);
                    }
                    let c: any = this.gameScreen;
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
                if (keyCode >= 0x70 && keyCode <= 0x77) {           // VK_F1..VK_F8 → 0x41b449 .. 0x41b658 (eight identical blocks)
                    // k = 0..7 is the immediate each block pushes (0x41b476 push 0, 0x41b4d3 push 1, 0x41b51a push 2,
                    // 0x41b561 push 3, 0x41b5a8 push 4, 0x41b5ef push 5, 0x41b636 push 6, 0x41b67d push 7)
                    const k = (keyCode - 0x70) | 0;
                    if (this.isInGame === ebx) {           // e.g. 0x41b449..0x41b44c: cmp [esi+0x48], ebx; je 0x41bba9
                        break dflt;
                    }
                    if (this.world === ebx) {         // e.g. 0x41b452..0x41b458: cmp [esi+0xd878], ebx; je 0x41bba9
                        break dflt;
                    }
                    if (k === 0 && this.gameComm === ebx) {   // VK_F1 only: 0x41b45e..0x41b464: cmp [esi+0xe0], ebx; je 0x41b498
                        const c = this.gameScreen;
                        if (c) {
                            c.openInfoWindow(ebx);
                        }
                        break dflt;
                    }
                    ebx = new CCommand_Id36().initCommandId36(this.world, k);                 // e.g. 0x41b466..0x41b470: push 0x28; call 0x46a378; add esp, 4; mov ebx, eax
                    // e.g. 0x41b487..0x41b48e: push ebx; mov ecx, [esi+0xd878]; call 0x43b297
                    this.world.issueCommand(ebx);
                    break dflt;                             // e.g. 0x41b493: jmp 0x41bba9
                }
                if (keyCode === 0x78 || keyCode === 0x7a || keyCode === 0x7b) {   // VK_F9 → 0x41b69f, VK_F11 → 0x41b6b6, VK_F12 → 0x41b6cd
                    const c = this.gameScreen;
                    if (c) {
                        // 0x41b6aa push 9 / 0x41b6c1 push 0xb / 0x41b6d8 push 0xc; call 0x410ae5
                        c.openPrivateChatEntry(keyCode === 0x78 ? 0x9 : (keyCode === 0x7a ? 0xb : 0xc));
                    }
                    break dflt;
                }
                if (keyCode === 0x91) {                         // VK_SCROLL → 0x41b6e4
                    // u8 overlap of the dword field, _layouts.json
                    this.isCharTranslationOn = setByteN(this.isCharTranslationOn, 0, byteN(this.isCharTranslationOn, 0) ^ 1);
                    break dflt;
                }
                // 0x41b6f0 (other keys)
                const c = this.gameScreen;
                if (c) {
                    c.onKeyDown(keyCode, lParam);
                }
                break dflt;
            }
            if (msg === 0x201) {                             // WM_LBUTTONDOWN → 0x41b709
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
                    // table = [0x41bd80, 0x41bdf0, 0x41c1e7, 0x41be41, 0x41be58,
                    // 0x41bf1c, 0x41bf7c, 0x41c046, 0x41bba9, 0x41bba9, 0x41bba9, 0x41c131]
                    switch (ebx) {
                        case 0: {
                            this.clearScreen(1, 0, 0);
                            const e38 = this.startNetScreen;
                            if (e38) {
                                e38.destroyStartNetScreen();
                                crtOperatorDelete(this.startNetScreen);
                            }
                            this.startNetScreen = 0;
                            ebx = new C408ea0().initMainMenu();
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
                            // cdecl; add esp, 8 at 0x41be29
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
                            newScreen433db0();              // 0x41c20c..0x41c244 (same shape as 0x41be0a..0x41be3b)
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
                                    // sub_467000 pops 2 slots (9, 2); the push 0 @0x41be8e stays as s2 of sub_442d60
                                    // (stack sharing, _abi.md §8 row sub_41adb0 0x41bead).
                                    const str = G.data_4a0cc0.getString(9, 2);
                                    const r = this.config.getPlayerName();
                                    // pushes 0x41be8e, 0x41be9e, 0x41beaa
                                    ebx.writeNoticeMessage(r, str, 0);
                                    rc = this.gameComm.sendPacket(ebx);
                                    if (rc === 0 && ebx) {
                                        ebx.destroy(1);
                                    }
                                    Sleep(0x3e8);
                                }
                            }
                            this.teardownGameSession(0);
                            ebx = new C408ea0().initMainMenu();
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
                            let newEndScreen: any = new C43c7f0().initGameEndScreen(ebx);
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
                            let edx: any = this.startNetScreen;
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
                            ebx = new C408ea0().initMainMenu();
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
                            // sub_467000 pops 2 slots (9, 0x43); the push 0 @0x41c068 stays as s2 of sub_419c00
                            // (stack sharing, _abi.md §8 row sub_41adb0 0x41c07d).
                            const str = G.data_4a0cc0.getString(9, 0x43);
                            // pushes 0x41c068, 0x41c078, 0x41c079
                            this.clearScreen(1, str, 0);
                            ebx = new CWorld().initWorldC(1, 0, 0);
                            this.world = ebx;
                            if (!ebx) {
                                // "Game world creation failed!"
                                appendErrorLog(0x478d24, 1);
                                // pops sub_437280's 2 args
                                PostMessageA(hwnd, 0x10, 0, 0);
                                break dflt;
                            }
                            ebx.setNotifyCallback(0x4192f5, this);
                            this.isHost = 1;
                            this.playerList.clearItems();
                            if (G.data_4a0e74 === 0xa) {
                                // CWorld vtable 0x48d2f0 slot 0x0 = sub_43c2b1
                                // `push 0x4a0e78` is the ADDRESS of the char[0x100] map-path buffer (_globals.md 0x4a0e78),
                                // so the buffer object G.data_4a0e78 itself is passed (not a value read from it).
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
                            ebx = new C4681e0().initVideoPlayer(0x478d5f);
                            this.videoPlayer = ebx;
                            if (ebx) {
                                if (ebx.openVideoWindow(G.data_477998, G.data_4e49d0) !== 0) {
                                    break dflt;
                                }
                            }
                            // push 0x478d69 ("Out of memory while allocation memory to
                            // video display!"); call 0x437280; add esp, 8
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
                    let menuScreen: any = new C408ea0().initMainMenu();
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
            if (msg === 0x202) {                             // WM_LBUTTONUP → 0x41b905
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
                let c: any = this.scenarioScreen;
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
            if (msg === 0x204) {                             // WM_RBUTTONDOWN → 0x41b995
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
            if (msg === 0x200) {                             // WM_MOUSEMOVE → 0x41b9c5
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
                let c: any = this.scenarioScreen;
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
            if (msg === 0x3e9) {                             // app message 0x3e9 → 0x41ba9f
                if (this.isInGame === ebx) {
                    break dflt;
                }
                const c = this.gameScreen;
                if (c) {
                    c.handleObjectNotification(keyCode, lParam);
                }
                break dflt;
            }
            if (msg === 0x2) {                               // WM_DESTROY → 0x41bac1
                G.data_477998 = ebx;
                CCDAudio.prototype.stop.call(G.data_4a0e54);
                this.loadSoundSlots(2);
                PostQuitMessage(ebx);
                break dflt;
            }
            if (msg === 0x4c8) {                             // app message 0x4c8 → 0x41bae6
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
                newMenu408ea0();                            // 0x41bb33..0x41bb94 ([ebp-0x114]; failure → 0x41bc71)
                break dflt;
            }
            if (msg === 0x3b9) {                             // MM_MCINOTIFY → 0x41bb96
                if (keyCode !== 0x1) {
                    break dflt;
                }
                G.data_4a0e54.setMusicMode(1, 1);
                break dflt;
            }
        }
        return DefWindowProcA(hwnd, msg, keyCode, lParam);
    }

    // Original: sub_41c250 at 0x41c250
    // thiscall (ecx = app, s0 = host flag), ret 4. s0 != 0: create the comm object at +0xe0 (server or client, per
    // sub_41c916), start it, then the new-game screen at +0x30. s0 == 0: pick a received packet from the +0x68 list,
    // check its version against the words 0x476972 / 0x476970, then join (CBuffer256 packet + CJoinGameScreen at +0x34)
    // or show a CInfoWindow error. Returns 0 (ok), 1, 3, 4, 5, 6 or 7.
    /** Hosts (comm object + new-game screen) or joins a received game; returns 0 or an error code. */
    startNetSession(isHost: any): any {
        let zero: any = 0;
        this.joinViaServer = zero;
        this.isHost = isHost;
        if (isHost !== 0) {
            this.isJoinPending = zero;
            this.clearScreen(1, zero, zero);
            let esi: any;
            if (this.shouldUseServerComm() !== 0) {
                esi = new CCUDPGameServerComm().initCUDPGameServerComm();
                this.gameComm = esi;
            } else {
                esi = new CCUDPGameCommunication().initCUDPGameCommunication();
                this.gameComm = esi;
            }
            const comm = this.gameComm;
            if (!comm) {
                // push 0x478e24 "Game communication creation failed!"
                appendErrorLog(0x478e24, 1);
                return 3;
            }
            if (comm.openSocket() !== 0) {
                return 4;
            }
            Sleep(0x64);
            if (this.shouldUseServerComm() !== 0) {
                const cfg = this.config;
                const port = i16(cfg.getServerPort());
                const host = cfg.getHostAddress();
                const c = this.gameComm;
                if (c.start(host, port) !== 0) {
                    const str = G.data_4a0cc0.getString(9, 7);
                    // 3rd slot = the leftover push 1 @0x41c332
                    this.clearScreen(1, str, 1);
                    return 5;
                }
            } else {
                let c: any = this.gameComm;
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
                    // 3rd slot = the leftover push 1 @0x41c3c3
                    this.clearScreen(1, str, 1);
                    return 5;
                }
            }
            // delete +0x38 (CStartNetScreen)
            if (this.startNetScreen) {
                this.startNetScreen.destroyStartNetScreen();
                crtOperatorDelete(this.startNetScreen);
            }
            this.startNetScreen = 0;
            esi = new CNewGameScreen().initNewGameScreen();
            this.newGameScreen = esi;
            if (!esi || esi.loadMapListAndBitmaps(this.directDraw) === 0) {
                // push 0x478e48 "New game display creation failed!"
                appendErrorLog(0x478e48, 1);
                return 6;
            }
            this.clearScreen(0, 0, 0);
            return 0;
        }

        // s0 == 0; join path
        const peers = this.peerList;
        let esi: any = peers.getFirstOrNextItem(1);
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
        let edi: any = 0;                                        // InfoWindow / CBuffer256 pointer (edi)
        // Shared tail 0x41c751 (InfoWindow failure): delete it if present, then 0x41c52f (return 1).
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
        if (this.messageHistory.isDuplicateMessage(esi) !== 0) {
            // CInfoWindow with strings (9, 9..0xd)
            let w: any = new CInfoWindow();
            const str = G.data_4a0cc0.getString(9, 9);
            // 2nd slot = the leftover push 1 @0x41c65f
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
        // Shared block 0x41c711 (version mismatch): CInfoWindow with strings (9, 0xe..0x14)
        const loc_41c711 = () => {
            let w: any = new CInfoWindow();
            const str = G.data_4a0cc0.getString(9, 0xe);
            // 2nd slot = the leftover push 1 @0x41c724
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
        if (u16(getGameRecordVersion(esi)) !== hi16u(G.data_476970)) {
            const nextVersion = (hi16s(G.data_476970) + 1) | 0;
            if (nextVersion !== i16(getGameRecordVersion(esi))) {
                return loc_41c711();
            }
            // signed remainder v % 2
            const v = i16(getGameRecordVersion(esi));
            const sign = v >> 31;
            if (((sign + ((v ^ sign) & 1)) | 0) !== 0) {
                return loc_41c711();
            }
            if (lo16u(G.data_476970) !== 0) {
                return loc_41c711();
            }
            this.joinViaServer = 1;
        }
        // join request packet
        edi = new CBuffer256().initBuffer256();
        if (!edi) {
            return 1;
        }
        const t_164 = this.listCommunication.getClientId();
        const t_8 = getGameRecordId(esi);
        edi.buildMsg01(t_8, t_164);
        const t_f8 = getGameRecordAddress(esi);
        edi.setPeerAddress(t_f8);
        this.listCommunication.queueOutgoingMessage(edi);
        this.hostAddress[0] = 0;
        this.clearScreen(1, 0, 0);
        if (this.startNetScreen) {
            this.startNetScreen.destroyStartNetScreen();
            crtOperatorDelete(this.startNetScreen);
        }
        this.startNetScreen = 0;
        let joinScreen: any = new CJoinGameScreen().initJoinGameScreen();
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
    // thiscall (ecx = app), plain ret. Called from the world callback sub_4192f5 (code 0x400) @0x419303: passes the
    // player name to the world's +0x162 object, registers sub_419310 as world callback, creates the CGameScreen at
    // +0x4c (plus a CControl_Id03 added to the world when +0xd87c is set) and sets +0x48; on failure posts WM_CLOSE.
    // Returns eax as left by the last call (caller 0x419303 ignores it).
    /** Sets the player name, installs the world callback and creates the CGameScreen. */
    createGameScreen(): any {
        const localPlayer = this.world.getLocalPlayer();
        const name = this.config.getPlayerName();
        localPlayer.setName(name);
        this.clearScreen(1, 0, 0);
        // code pointer, cdecl callback
        this.world.setNotifyCallback(0x419310, this);
        let obj: any = new CGameScreen().initGameScreen();
        this.gameScreen = obj;
        let res: any = obj;
        if (obj) {
            res = obj.startScreen(this.directDraw);
            if (res !== 0) {
                if (this.isHost !== 0) {
                    obj = crtOperatorNew(0x10);
                    res = obj;
                    if (obj) {
                        zeroInit(obj, 'CControl_Id03');     // new memory is zero-filled (ctor sub_404660)
                        obj = obj.initControlId03();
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
    // thiscall (ecx = app, s0 = hWnd, s1, s2), ret 0xc. Forwards (s1, s2) to the join screen (+0x34) sub_418500; on
    // result 1 tears the screens down (sub_419d00(0)) and creates the CStartNetScreen at +0x38; on failure posts
    // WM_CLOSE to s0. Returns eax as left by the last call.
    /** Forwards a click to the join screen; on exit tears down and opens the start-net screen. */
    handleJoinScreenClick(hwnd: any, x: any, y: any): any {
        let res: any = this.joinGameScreen.handleMouseDown(x, y);
        if (res !== 1) {
            return res;
        }
        res = this.teardownGameSession(0);
        if (res === 0) {
            let screen: any = new CStartNetScreen().initStartNetScreen();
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
    // thiscall (ecx = app), plain ret. Join by address: if the +0x80 host string is set, drop everything up to and
    // including its first '/', create the client comm object at +0xe0 and connect to (+0x80, +0xd0); on connect
    // failure, or when the retry counter +0xdc exceeds 3, show a CInfoWindow. Returns eax as left on each path
    // (caller 0x41af50 ignores it).
    /** Creates a client comm object and connects to the host address; shows errors on failure. */
    tryJoinByAddress(): any {
        const textBuf = new Int8Array(0x100);               // stack char [ebp-0x110..ebp-0x11] (uninitialised; written by strcpy/sprintf before any read)
        let result: any = this.hostAddress;
        const hostBuf = this.hostAddress;
        let esi: any = 0;
        let edi: any = 0;
        // Shared tail 0x41cbbd: pop; ret
        // Shared tail 0x41cc62: delete the InfoWindow (edi) if present, then 0x41cbbd.
        const loc_41cc62 = () => {
            if (!edi) {
                return result;
            }
            edi.releaseSurface();
            crtOperatorDelete(edi);
            // jmp 0x41cbbd. UNVERIFIED: eax is operator delete's leftover (p - 4), not representable
            // the only caller (0x41af50) does not read it.
            return;
        };
        if (hostBuf[0] !== 0) {
            edi = 0;
            if (strlen(this.hostAddress) !== 0) {
                if (hostBuf[0] !== 0x2f) {
                    // esi as index into +0x80
                    let i: any = 0;
                    for (;;) {
                        i = i + 1;
                        // unsigned: &buf[len] <= &buf[i]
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
                esi = c.start(this.hostAddress, i16(this.hostPort));
            } else {
                let c: any = this.gameComm;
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
                esi = c.start(this.hostAddress, i16(this.hostPort));
            }
            if (esi !== 0) {
                // connect failed
                this.isJoinPending = 0;
                this.joinViaServer = 0;
                esi = crtOperatorNew(0x6c4);
                result = esi;
                if (esi) {
                    zeroInit(esi, 'CInfoWindow');           // new memory is zero-filled (ctor sub_447a41)
                    const str = G.data_4a0cc0.getString(9, 0x15);
                    // 2nd slot = the leftover push 1 @0x41cc2d
                    esi = esi.initInfoWindow(str, 1);
                    result = esi;
                }
                edi = esi;
                if (edi) {
                    result = esi.openInfoWindow(this.directDraw);
                    if (result !== 0) {
                        //                     (3 cdecl slots, popped by `add esp, 0xc` @0x41cd2c)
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
            zeroInit(esi, 'CInfoWindow');                   // new memory is zero-filled (ctor sub_447a41)
            const str = G.data_4a0cc0.getString(9, 0x18);
            // 2nd slot = the leftover push 1 @0x41cb84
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
    // thiscall (ecx = app, s0 = host address (char*) or 0), ret 4. Called from sub_419f10 @0x41a285.
    // Creates the CCListCommunication at +0x64 if missing. s0 == 0 (+0xd87c = 1, host): client comm object at +0xe0
    // configured from CAppConfig, started, then the new-game screen at +0x30. s0 != 0 (+0xd87c = 0, join): join screen
    // at +0x34, copy s0 to +0x80, comm object at +0xe0 connected to (+0x80, 0x2a08). Returns 1 on success, else 0.
    /** Hosts (no address) or joins the given host at launch; returns 1 on success. */
    startNetworkFromCommandLine(hostAddress: any): any {
        const msgBuf = new Int8Array(0x104);               // stack char [ebp-0x128..ebp-0x25] (uninitialised; written by sprintf before any read)
        let esi: any;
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
                // 2nd slot = the leftover push 1 @0x41d031
                appendErrorLog(str, 1);
                return 0;
            }
            if (esi.openSocket() !== 0) {
                return 0;
            }
            Sleep(0x64);
            const hostCfg = this.config;
            let r: any = hostCfg.getCommSetting(0);
            let c: any = this.gameComm;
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
                // 3rd slot = the leftover push 1 @0x41d054
                this.clearScreen(1, str, 1);
                return 0;
            }
            esi = new CNewGameScreen().initNewGameScreen();
            this.newGameScreen = esi;
            if (!esi || esi.loadMapListAndBitmaps(this.directDraw) === 0) {
                const str = G.data_4a0cc0.getString(9, 0x21);
                // 2nd slot = the leftover push 1 @0x41d078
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
        // 2 cdecl slots, popped by `add esp, 8` @0x41cf4e
        // UNVERIFIED: original can overflow +0x80 (char[0x50]) here — strcpy has no capacity check (X8).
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
        let r: any = joinCfg.getCommSetting(0);
        let c: any = this.gameComm;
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
        // index 2 here (the host path above uses 4 @0x41ce63)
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
        // 2nd slot = the leftover push 1 @0x41d0c2
        esi = esi.initInfoWindow(str, 1);
        if (esi && esi.openInfoWindow(this.directDraw) !== 0) {
            //                     (3 cdecl slots, popped by `add esp, 0xc` @0x41d163)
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
    // thiscall (this = app, s0 = hWnd, s1/s2 = message words passed on to the licence screen), ret 0xc.
    /** Forwards a click to the licence screen; on accept opens the start-net screen. */
    handleLicenceScreenClick(hwnd: any, x: any, y: any): any {
        let res: any = this.licenceScreen.handleClick(x, y);
        if (res <= 0) {
            return res;
        }
        let toClose: any = false;                                     // target 0x41d236
        if (this.listCommunication === 0) {
            let obj: any = new CCListCommunication().initListCommunication(0x31de);
            this.listCommunication = obj;
            if (!obj) {
                toClose = true;
            } else if (obj.start() !== 0) {
                toClose = true;
            }
        }
        if (!toClose) {
            let obj: any = new CStartNetScreen().initStartNetScreen();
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
    // thiscall (this = app, s0 = mode, read as `movsx eax, word [ebp+8]`), ret 4.
    // Mode 1: (re)load every slot from the name table 0x478700; mode 2: release every slot; any other mode: load
    // from the name table 0x477a1c (slots whose name pointer is 0 are released instead).
    /** Loads all sound slots from a name table (mode 1 or other) or releases them (mode 2). */
    loadSoundSlots(mode: any): any {
        const msgBuf = new Uint8Array(0x100);                   // [ebp-0x11c..ebp-0x1d]: sprintf buffer (frame layout, §12c)
        if (this.directSound === 0) {
            return;                                              // eax not set: original returns caller's stale eax
        }
        const kind = i16(mode);
        if (kind === 1) {
            // byte offset into the slot array
            let i: any = 0;
            let namePtr: any = 0x478700;
            for (;;) {
                const slot = this.soundSlots[i];
                slot.unloadSound();
                const name = ro_u32(namePtr);                        // read-only pointer table, _globals.md 0x478700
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
            return;                                              // eax not set by a final store: original returns stale eax
        }
        if (kind === 2) {
            let i: any = 0;                                         // element index of the pointer ebx
            for (;;) {
                this.soundSlots[i].unloadSound();
                i = i + 1;
                // &edx[0xd450] <= &edx[0xe8 + ebx*0x108], unsigned
                if (ule(0xd450, 0xe8 + Math.imul(i, 0x108))) {
                    break;
                }
            }
            return;                                              // eax not set by a final store: original returns stale eax
        }
        // every other mode
        let i: any = 0;
        let namePtr: any = 0x477a1c;
        for (;;) {
            if (ro_u32(namePtr) !== 0) {                             // read-only table, _globals.md 0x477a1c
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
        return;                                                  // eax not set by a final store: original returns stale eax
    }

    // Original: sub_41d3e0 at 0x41d3e0
    // thiscall (this = app, s0 = mode, s1 = char* message text, s2 = passed on to CGameScreen sub_40ffd0), ret 0xc.
    // Modes 2/3 open the info window at +0xd884 (if none is open) and fill up to 10 lines from s1.
    /** Opens an info window for kinds 2/3 and appends the message to the game screen log. */
    showGameMessage(kind: any, text: any, position: any): any {
        let result: any = kind;
        const lineBuf = new Uint8Array(0x100);                   // [ebp-0x10c..ebp-0xd]: line buffer (frame layout, §12c)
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
            // stack sharing: the `push 1` @0x41d467
            // left by sub_467000 is the second argument of sub_447a41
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
                    ebx = 0;                                     // byte offset into s1
                    let lineNo: any = 0;
                    if (cbyte(text, 0) !== 0) {
                        for (;;) {
                            lineBuf[0] = 0;
                            // char* s1 + ebx
                            // s1 is an image VA (e.g. a sub_467000 string) or a byte view (a caller's buffer): cadd.
                            const src = cadd(text, ebx);
                            const n = copyTextLineAlt(lineBuf, src);
                            ebx = (ebx + n) | 0;
                            if (cbyte(text, ebx) === 0xa) {
                                ebx = (ebx + 1) | 0;
                            }
                            if (strlen(lineBuf) !== 0) {
                                this.infoWindow.setBodyLine(i16(lineNo), lineBuf);
                            }
                            lineNo = (lineNo + 1) & 0xffff;
                            if (uge(lineNo, 0xa)) {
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
    // thiscall (this = app, s0 = hWnd, s1/s2 = message words passed on to the new-game screen +0x30), ret 0xc.
    /** Forwards a click to the new-game screen; starts the net game or goes back. */
    handleNewGameScreenClick(hwnd: any, x: any, y: any): any {
        let res: any = this.newGameScreen.handleClick(x, y);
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
        let screen: any = new CStartNetScreen().initStartNetScreen();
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
    // thiscall (this = app, s0 = sound slot index, s1 = passed to CSoundSlot::sub_408780), ret 8.
    // Plays slot s0 (index >= 0xcd → 0); if that fails, restores the slots one by one until one succeeds.
    /** Plays a sound slot; if that fails, restores slots until one succeeds. */
    playSound(slotIndex: any, loop: any): any {
        let slotIdx: any = slotIndex;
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
        // ebx is never negative: every caller passes s0 >= 0. Of the 64 call sites, 63 push constants 0/9/0xa (0x46500e
        // pushes ecx = 0); the other is sub_408a92 (0x408aac), whose callers push constants 0..0xcc, edx = rem(x, 5) +
        // 0x60..0xc5 (0x42e7b7..0x42e89a), ecx = 0 (0x411a97), or [0x484554 + 4*type] (0x42befe; the 13 entries
        // 0x484554..0x484587 are 3..64).
        res = this.soundSlots[slotIdx].playSound(loop);
        if (res !== 0) {
            return res;
        }
        slotIdx = 0;                                                 // element index of the pointer ebx
        for (;;) {
            res = this.soundSlots[slotIdx].restoreSoundBuffer(this.directSound);
            if (res !== 0) {
                break;
            }
            slotIdx = slotIdx + 1;
            // &this[0xd450] > &this[0xe8 + ebx*0x108], unsigned
            if (!ugt(0xe8 + 0xd368, 0xe8 + Math.imul(slotIdx, 0x108))) {
                break;
            }
        }
        return res;
    }

    // Original: sub_41d700 at 0x41d700
    // thiscall (this = app), plain ret. Drains the packets of the comm object at +0xe0 (its vt+0x20 "get next")
    // and dispatches them on sub_443fd0(packet) through the jump table 0x478e98.
    /** Drains received packets from the comm object and dispatches them by packet type. */
    processCommPackets(): any {
        const packetRef = localRef(0);                             // [ebp-0x15c]: packet pointer (out-param of vt+0x20)
        const chatSender = new Uint8Array(0x34);                    // [ebp-0x154..ebp-0x121]: string out-param of sub_443946 (frame layout)
        const chatText = new Uint8Array(0x68);                    // [ebp-0x120..ebp-0xb9]: string out-param of sub_443946 (frame layout)
        const chatLine = new Uint8Array(0x96);                     // [ebp-0xb8..ebp-0x23]: sprintf buffer (frame layout)
        // [ebp-0x22..ebp-0x1d]: the sscanf "%d %d" targets of sub_443230 — `lea ecx,[ebp-0x20]` and `lea ecx,[ebp-0x22]`
        // overlap (each %d stores a dword, the first one into -0x22..-0x1f). Kept as one raw 6-byte stack area
        // with dword refs at offsets 0 and 2, so the overlapping stores land exactly as in the original.
        // UNVERIFIED: the stack bytes are uninitialised in the original (stale if sscanf assigns fewer than 2); zero here.
        const pairBytes = new Uint8Array(6);
        const firstRef = { get: () => rd32(pairBytes, 0), set: (v: any) => { wr32(pairBytes, 0, v); } };
        const secondRef = { get: () => rd32(pairBytes, 2), set: (v: any) => { wr32(pairBytes, 2, v); } };
        let result: any = this.gameComm.receiveMessagePacket(packetRef);
        if (result === 0) {
            return result;
        }
        for (;;) {
            const msgType = packetRef.get().getControlMessageType();
            let deletePacket: any = true;                             // true → 0x41d78a, false → 0x41d79f
            // table 0x478e98 = [0x41d77b, 0x41d8d2, 0x41d8d2, 0x41d8d2, 0x41d8d2, 0x41d7bb, 0x41d8d2, 0x41d86c, 0x41d891,
            //                   0x41d852] (_globals.md 0x478e98); ebx > 9 (unsigned) → 0x41d8d2
            switch (msgType) {
                case 0:
                    if (this.isHost === 0) {
                        this.createNetworkGameWorld();
                    }
                    break;
                case 5:
                    if (this.gameScreen !== 0 || this.gameEndScreen !== 0) {
                        const msgPos = pack16(0xffff, 0xffff);  // the dword [ebp-0x158] pushed below = both words
                        parseChatMessage(packetRef.get(), chatSender, chatText);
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
                        parseValuePairMessage(packetRef.get(), firstRef, secondRef);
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
    // fastcall (ecx = app); returns 0 ok, 1/2/3/5/6 error codes. Plain ret.
    /** Creates the CWorld and players for a hosted or joined game; returns 0 or an error code. */
    createNetworkGameWorld(): any {
        const mapPath = new Int8Array(0x100);               // stack char [ebp-0x134..ebp-0x35]; written by sprintf below
        let ebx: any = 0;
        let edi: any = 0;
        let entryList: any = 0;                                     // [ebp-0x30]
        if (this.isHost === 0) {
            // sub_467000 pops 2 slots
            // (9, 0x42); the push 0 @0x41e3d1 stays as s2 of sub_419c00 (pushes 0x41e3d1, 0x41e3e1, 0x41e3e2).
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
            ebx = popFirstPlayerItem(entryList);
            if (ebx) {
                do {
                    this.playerList.appendItem(ebx);
                    ebx = popFirstPlayerItem(entryList);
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
        // (sprintf, caller cleanup: 3 slots popped by `add esp, 0xc` @0x41e188)
        sprintf(mapPath, 0x478ec0, map);
        edi = this.newGameScreen.getRegisteredPeerId();
        const gameKey = this.newGameScreen.getRegisteredGameKey();
        if ((gameKey | 0) !== -1 && (edi | 0) !== -1 && this.hasServerReply() !== 0) {
            ebx = new CBuffer256().initBuffer256();
            if (!ebx) {
                return 1;
            }
            ebx.buildMsg7b(edi, gameKey);
            this.packetQueue.enqueuePacket(ebx);
        }
        edi = new CBuffer256().initBuffer256();
        if (!edi) {
            return 1;
        }
        const r0e0 = this.newGameScreen.getPlayerEntryList();
        // call 0x419040. r0e0 = &CNewGameScreen+0x480 (CObjList444920); X5: sub_419040
        // is CList-typed (ecx straight to sub_414d80) → pass the wrapper's CList directDraw (+0x0)
        const r040 = getListCountSigned(r0e0.field_0x0);
        edi.buildMsg66(r040);
        this.listCommunication.queueOutgoingMessage(edi);
        // sub_467000 pops 2 slots
        // (9, 0x41); the push 1 @0x41e238 stays as s2 of sub_419c00 (pushes 0x41e238, 0x41e248, 0x41e249).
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
            ebx = new CControl_Id01();
            const r120 = this.newGameScreen.getStartingMoney();
            ebx = ebx.initControlId01(this.world, r120, 1);
            edi = ebx;
        } else {
            ebx = new CControl_Id01();
            const r120 = this.newGameScreen.getStartingMoney();
            ebx = ebx.initControlId01(this.world, r120, 0);
            edi = ebx;
        }
        if (!edi || edi.loadMapFile(mapPath) === 0) {
            appendErrorLog(0x478ecc, 1);                        // "World creation failed!"
            return 3;
        }
        this.world.issueCommand(edi);
        // call 0x46c310 (caller cleanup: `add esp, 4` @0x41e388, after the two register-only
        // calls below, which take no stack slots)
        crtSleep(1);
        entryList = this.newGameScreen.getPlayerEntryList();
        this.playerList.clearItems();
        ebx = popFirstPlayerItem(entryList);
        if (ebx) {
            do {
                edi = new CControl_Id02();
                const r0a0 = getPlayerEntryName(ebx);
                const r080 = ebx.getPlayerId();
                edi = edi.initControlId02(r080, 0, r0a0);
                this.world.issueCommand(edi);
                this.playerList.appendItem(ebx);
                ebx = popFirstPlayerItem(entryList);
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
    // thiscall (ecx = app, s0 = hWnd, s1/s2 = forwarded to sub_464e46), ret 0xc. Called from sub_41adb0 @0x41b823.
    /** Forwards a click to the scenario screen; loads the chosen episode or returns to the menu. */
    handleScenarioScreenClick(hwnd: any, x: any, y: any): any {
        let esi: any = 0;
        let res: any = this.scenarioScreen.handleClick(x, y);
        if (res === 1) {
            G.data_4a0e74 = this.scenarioScreen.getSelectedScenario();
            const name = this.scenarioScreen.getSelectedMapText(0);
            // (sprintf, caller cleanup: its 3 slots are popped by `add esp, 0xc` @0x41e655)
            sprintf(G.data_4a0e78, 0x478ec0, name);
            const screen = this.scenarioScreen;
            if (screen) {
                screen.destroyScenarioScreen();
                crtOperatorDelete(this.scenarioScreen);
            }
            this.scenarioScreen = 0;
            // sub_467000 pops 2 slots
            // (9, 0x43); the push 0 @0x41e619 stays as s2 of sub_419c00 (pushes 0x41e619, 0x41e629, 0x41e62a).
            const str = G.data_4a0cc0.getString(9, 0x43);
            this.clearScreen(1, str, 0);
            esi = new CWorld().initWorldC(1, 0, 0);
            // pops the sprintf slots pushed @0x41e5e2..0x41e5ed
            this.world = esi;
            if (!esi) {
                // "Game world creation failed!"
                appendErrorLog(0x478d24, 1);
                // pops sub_437280's 2 args
                res = PostMessageA(hwnd, 0x10, 0, 0);
                return res;
            }
            esi.setNotifyCallback(0x4192f5, this);
            this.isHost = 1;
            this.playerList.clearItems();
            if (G.data_4a0e74 === 0xa) {
                // CWorld vtable 0x48d2f0 slot 0x0 = sub_43c2b1
                // `push 0x4a0e78` is the ADDRESS of the char[0x100] map-path buffer, so the buffer object is passed.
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
            esi = new C408ea0().initMainMenu();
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
    // thiscall (ecx = app, s0 = hWnd, s1/s2 = forwarded to sub_433705), ret 0xc. Called from sub_41adb0 @0x41b880.
    /** Forwards a click to preferences; on exit applies volumes and returns to the main menu. */
    handlePreferencesScreenClick(hwnd: any, x: any, y: any): any {
        let res: any = this.preferencesScreen.handleMouseDown(x, y);
        if (res !== 1) {
            return res;
        }
        // call 0x41ef50 (sub_41ef50 never writes ecx, so ecx is still
        // &this->+0xd450 afterwards; CApp.md §0 (d))
        const cfg = this.config;
        const r350 = cfg.getMusicVolume();
        G.data_4a0e54.setMusicLevel(r350);
        const r34c = cfg.getSoundVolume();
        this.setSoundVolume(r34c);
        this.musicVolume = cfg.getMusicVolume();
        // ecx still = [ebp-4]: sub_41ef50 does not write ecx
        this.soundVolume = cfg.getSoundVolume();
        this.playSound(0, 0);
        this.clearScreen(1, 0, 0);
        const prefs = this.preferencesScreen;
        if (prefs) {
            prefs.destroyPreferencesScreen();
            crtOperatorDelete(this.preferencesScreen);
        }
        this.preferencesScreen = 0;
        let menu: any = new C408ea0().initMainMenu();
        this.mainMenu = menu;
        if (menu && menu.openScreen(this.directDraw) !== 0) {
            res = this.clearScreen(0, 0, 0);
            return res;
        }
        res = PostMessageA(hwnd, 0x10, 0, 0);
        return res;
    }

    // Original: sub_41e893 at 0x41e893
    // fastcall (ecx = app); called from sub_41adb0 @0x41b163. Plain ret.
    /** Polls the start-net screen: joins, hosts or returns to the main menu. */
    pollStartNetScreen(): any {
        let res: any = this.startNetScreen.updateAndDraw();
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
            res = PostMessageA(G.data_477998, 0x10, 0, 0);  // 0x41e8d9..0x41e8e5 (as above)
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
            let menu: any = new C408ea0().initMainMenu();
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
    // thiscall (ecx = app, s0 = cursor index 0..3), ret 4. Returns SetCursor's result.
    /** Records the cursor index (+0x20) and sets cursor 0..3 (arrow/goto/attack/protect). */
    setCursor(cursorIndex: any): any {
        this.cursorIndex = cursorIndex | 0;
        if (ugt(cursorIndex, 3)) {
            return SetCursor(this.arrowCursor);
        }
        switch (cursorIndex) {                                      // table 0x478ee4 = [0x41e9ac, 0x41e98b, 0x41e996, 0x41e9a1]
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
    // thiscall (ecx = app, s0 = volume level), ret 4: apply s0 to every CSoundSlot of the array at +0xe8
    // (stride 0x108) by a pointer loop ending at this+0xd450 (CApp.md §5 +0xe8).
    /** Applies a volume level to every sound slot. */
    setSoundVolume(level: any): any {
        let i: any = 0;
        do {
            this.soundSlots[i].setVolumeLevel(level);
            i = i + 1;
            // 0xd450 > 0xe8 + i*0x108, unsigned
        } while (ugt(0xd450, 0xe8 + Math.imul(i, 0x108)));
        return;                                             // eax not set: original returns caller's stale eax
    }

    // Original: sub_41ea00 at 0x41ea00
    // thiscall (ecx = app, s0 = new info window, s1 = mode), ret 8. Returns s1.
    /** Deletes the current info window and stores the new one and its mode; returns mode. */
    replaceInfoWindow(infoWindow: any, mode: any): any {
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
    // fastcall (ecx = app): Flip the primary surface, restoring it on DDERR_SURFACELOST and retrying while
    // DDERR_WASSTILLDRAWING. Plain ret.
    /** Flips the primary surface, restoring on surface loss and retrying while still drawing. */
    flipPrimarySurface(): any {
        if (this.videoPlayer !== 0) {
            return this;
        }
        let hr: any;
        for (;;) {
            // (IDirectDrawSurface::Flip(NULL, 0))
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
    // thiscall (ecx = app, s0 = sound slot index), ret 4.
    /** Stops a sound slot and rewinds it to position 0. */
    stopSound(slotIndex: any): any {
        let idx: any = slotIndex;
        if (this.directSound !== 0) {
            if (!((idx | 0) < 0xcd)) {
                idx = 0;
            }
            // UNVERIFIED: a negative s0 passes the signed bound check and indexes before the start of the +0xe8 array
            // (original reads/writes this+0xe8+s0*0x108); ported literally.
            const slot = this.soundSlots[idx];
            slot.stopSound();
            slot.setPlayPosition(0);
        }
        return;                                             // eax not set: original returns caller's stale eax
    }

    // Original: sub_43dd70 at 0x43dd70
    // fastcall (ecx = app): getter of +0xe890. Plain ret.
    /** Returns the game-won flag (+0xe890). */
    isGameWon(): any {
        return this.hasWon;
    }

    // Original: sub_43ddd0 at 0x43ddd0
    // fastcall (ecx = app): getter of &this->+0xd88c (char buffer; the array object itself is the pointer to its
    // first byte). Plain ret.
    /** Returns the game-end message text buffer (+0xd88c). */
    getGameEndText(): any {
        return this.gameEndMessage;
    }

    // Original: sub_419100 at 0x419100
    // thiscall (this), ret (0x419112). Returns &this+0x10834 (embedded CAppSub10834).
    /** Returns the embedded network message-history list at +0x10834 (CAppSub10834). */
    getMessageHistory(): any {
        return this.messageHistory;
    }

    // Original: sub_419120 at 0x419120
    // thiscall (this), ret (0x419130). Returns &this+0x68 (embedded CAppSub68).
    /** Returns the embedded sorted peer/announcement record list at +0x68 (CAppSub68). */
    getPeerList(): any {
        return this.peerList;
    }

    // Original: sub_419160 at 0x419160
    // thiscall (this), ret (0x419170). Returns +0x64 (CCListCommunication*).
    /** Returns the CCListCommunication object stored at +0x64. */
    getListCommunication(): any {
        return this.listCommunication;
    }

    // Original: sub_419a92 at 0x419a92
    // thiscall (this), plain ret (0x419bf9). Per-tick update of the menu screens and the comm keep-alive / 5-second work.
    /** Per-tick update of menu screens, server announce/keep-alive and the 5-second housekeeping. */
    tickMenusAndNetwork(): any {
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
                        // (cdecl; the 3 slots are popped at 0x419b35)
                        memmove(this.packetQueue.getServerAddress(), peerAddr, 0x10);
                        let packet: any = new CBuffer256().initBuffer256();
                        if (packet) {
                            // call 0x41eeb0 → push eax (s3)
                            const locationName = this.config.getLocationName();
                            // call 0x414e20 → push eax (s2)
                            const playerName = this.config.getPlayerName();
                            // call 0x419180 → push eax (s1)
                            const clientId = this.listCommunication.getClientId();
                            // call 0x41eed0 → push eax (s0)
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
            this.messageHistory.expireOldEntries();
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
    // thiscall (ecx = app), plain ret. Returns 0 when the word flag 0x476970 is set; otherwise +0xd8 if +0xd4 is set,
    // else 1 when the configured host string (CAppConfig +0x3c0) is non-empty.
    /** Returns nonzero when a server comm should be used (joined flag or configured host string). */
    shouldUseServerComm(): any {
        if (lo16u(G.data_476970) !== 0) {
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
    // thiscall (this = app), plain ret. Drains the packets of the CCListCommunication at +0x64 (sub_440fe0
    // "get next") and dispatches them on the packet type sub_41f040(packet); finally calls sub_419a92(this).
    /** Drains list-comm packets, dispatching each by type to screens, lists and info windows. */
    dispatchListCommPackets(): any {
        const pktRef = localRef(0);                              // [ebp-0x88]: packet pointer (out-param of sub_440fe0)
        let infoWin: any = 0;                                          // [ebp-0x84]: info window under construction
        const textBuf = new Uint8Array(0x52);                     // [ebp-0x80..ebp-0x2f]: sprintf buffer (frame layout, §12c)
        const subTypeOut = localRef(0);                              // [ebp-0x2e]: int16 out-param of sub_43fd95
        const kindOut = localRef(0);                              // [ebp-0x2c]: int16 out-param of sub_43fbd4
        const countOut = localRef(0);                              // [ebp-0x28]: int32 out-param of sub_43fbd4
        let more: any = this.listCommunication.popIncomingMessage(pktRef) !== 0;

        // delete the info window [ebp-0x84] if it exists
        const loc_41dee7 = () => {
            if (infoWin !== 0) {
                if (infoWin !== 0) {
                    infoWin.releaseSurface();
                    crtOperatorDelete(infoWin);
                }
            }
        };

        // delete the open info window +0xd884 and clear the pointer (0x41db17..0x41db3a and its copies)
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

        // new CInfoWindow(sub_467000(9, strId), 1) — push 1; push strId; push 9; mov ecx, 0x4a0cc0; call 0x467000;
        // push eax; mov ecx, esi; call 0x447a41. Stack sharing: the `push 1` left by sub_467000 (ret 8) is the
        // second argument of sub_447a41.
        const newInfoWindow = (strId: any) => {
            let win: any = new CInfoWindow();
            const str = G.data_4a0cc0.getString(9, strId);
            win = win.initInfoWindow(str, 1);
            return win;
        };

        while (more) {
            let deletePacket: any = false;                            // true → 0x41dd52, false → 0x41dd67
            const msgType = pktRef.get().getMessageType();
            // compare chain on the packet type
            if (msgType === 0x6) {
                pktRef.get().readMsg06TextAndPort(this.hostAddress, ref(this, 'field_0xd0'));
                if (pktRef.get() !== 0) {
                    const pkt = pktRef.get();
                    pkt.destroy(1);
                }
            } else if (msgType === 0xa) {
                if (this.isJoinPending !== 0) {
                    const win = newInfoWindow(0x27);             // 0x41da25..0x41da50 (string 9/0x27)
                    infoWin = win;
                    if (win && win.openInfoWindow(this.directDraw) !== 0) {
                        win.setBodyLine(0, G.data_4a0cc0.getString(9, 0x28));
                        // …
                        win.setBodyLine(2, G.data_4a0cc0.getString(9, 0x29));
                        this.replaceInfoWindow(win, 3);
                    } else {
                        loc_41dee7();
                    }
                }
            } else if (msgType === 0x9) {
                if (this.infoWindow === 0) {
                    const win = newInfoWindow(0x2a);             // 0x41dab0..0x41dadb (string 9/0x2a)
                    if (win && win.openInfoWindow(this.directDraw) !== 0) {
                        // …
                        win.setBodyLine(0, G.data_4a0cc0.getString(9, 0x2b));
                        // push eax; lea ecx, [ebp-0x80]; push ecx; call 0x46956c (sprintf: buf, fmt, [0x47696c]) — the three
                        // slots are freed by `add esp, 0xc` @0x41e076. 0x47696c is a read-only pointer (→ 0x47695d,
                        // _globals.md 0x47696c).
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
                const win = newInfoWindow(0x30);                 // 0x41db40..0x41db6b (string 9/0x30)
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
                const win = newInfoWindow(0x34);                 // 0x41ddae..0x41ddd9 (string 9/0x34)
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
                const win = newInfoWindow(0x38);                 // 0x41de28..0x41de53 (string 9/0x38)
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
                const win = newInfoWindow(0x3c);                 // 0x41de9f..0x41deca (string 9/0x3c)
                infoWin = win;
                if (win && win.openInfoWindow(this.directDraw) !== 0) {
                    win.setBodyLine(0, G.data_4a0cc0.getString(9, 0x3d));
                    win.setBodyLine(1, G.data_4a0cc0.getString(9, 0x3e));
                    win.setBodyLine(2, G.data_4a0cc0.getString(9, 0x3f));
                    win.setBodyLine(4, G.data_4a0cc0.getString(9, 0x40));
                    this.replaceInfoWindow(win, 7);
                } else {
                    loc_41dee7();                                // falls into 0x41dee7
                }
            } else if (msgType === 0x7a || msgType === 0x7b) {           // cmp eax, 0x7a / 0x7b
                if (pktRef.get().readMsg7aOr7bSubWord(subTypeOut) === 0) {
                    deletePacket = true;
                } else {
                    const w = i16(subTypeOut.get());
                    if (w === 0) {
                        this.peerList.handleGameListPacket(pktRef.get());
                    } else if (w === 1) {
                        this.sessionList.processGameListPacket(pktRef.get());
                    } else {
                        deletePacket = true;
                    }
                }
            } else if (msgType === 0x79) {
                if (pktRef.get().readMsg79(kindOut, countOut) !== 0) {
                    if (i16(kindOut.get()) === 1) {
                        const c38 = this.startNetScreen;
                        if (c38) {
                            c38.setOnlinePlayerCount(countOut.get());
                        }
                        if (this.packetQueue.isConnected() === 0) {
                            // ecx is still [ebp-0x1c] (= &ebx[0x107d8]): sub_41ee70 does not
                            // write ecx (0x41ee70..0x41ee80), CApp.md §0 (d)
                            this.packetQueue.markConnected();
                            const blk = this.packetQueue.getServerAddress();
                            copyPacketPeerAddress(pktRef.get(), blk);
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
    // fastcall (ecx = app); called only from sub_419290 @0x4192a2. Plain ret.
    /** Restores the primary surface and asks the active screens and info window to restore theirs. */
    restoreSurfaces(): any {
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
    // fastcall (ecx = app). Plain ret; returns sub_41ee70's eax.
    /** Returns the packet queue's server-reply flag (set by a 0x79 reply). */
    hasServerReply(): any {
        return this.packetQueue.isConnected();
    }

    // Original: sub_426a50 at 0x426a50
    // fastcall (ecx = app): getter of &this->+0x107d8 (embedded CAppSub107d8). Plain ret.
    /** Returns the embedded pending-packet queue at +0x107d8 (CAppSub107d8). */
    getPacketQueue(): any {
        return this.packetQueue;
    }

    // Original: sub_436c30 at 0x436c30
    // fastcall (ecx = app): getter of &this->+0x10810 (embedded CAppSub10810). Plain ret.
    /** Returns the embedded sorted session record list at +0x10810 (CAppSub10810). */
    getSessionList(): any {
        return this.sessionList;
    }

    // Original: sub_43e540 at 0x43e540
    // fastcall (ecx = app): getter of +0x48. Plain ret.
    /** Returns the flag at +0x48 that is set while the in-game screen is running. */
    isGameScreenActive(): any {
        return this.isInGame;
    }

    // Original: sub_43e560 at 0x43e560
    // fastcall (ecx = app): getter of +0xc (WM_ACTIVATEAPP wParam). Plain ret.
    /** Returns the last WM_ACTIVATEAPP wParam stored at +0xc. */
    isAppActive(): any {
        return this.isActive;
    }

    // Original: sub_468dc0 at 0x468dc0
    // fastcall (ecx = app): getter of +0xe4 (IDirectSound). Plain ret.
    /** Returns the IDirectSound interface stored at +0xe4. */
    getDirectSound(): any {
        return this.directSound;
    }
}

