// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 1: accessors, ctor sub_419337, destroy sub_4194f5, timer tuning sub_4198a0, licence click sub_4199f0,
// periodic tick sub_419a92, back-buffer clear / message sub_419c00.
//
// Representations used in this file:
//  - Embedded sub-objects (+0x68, +0xd450, +0xe8b8, +0x107d8, +0x10810, +0x10824, +0x10834) are the nested
//    objects created by zeroInit(…, 'CApp') (§4); `lea ecx,[this+off]` / `add eax, off` → `arg1.field_0xNN`.
//  - DirectDraw COM objects (+0x0 IDirectDraw, +0x4/+0x8 surfaces, +0xe4 IDirectSound) are host objects called
//    through `obj.vtable[off](obj, ...)` (§5), as in free_402000.js / C45fd50.js.
//  - Win32 locals (SIZE, DDBLTFX) are zeroInit({}, 'W32_SIZE' / 'W32_DDBLTFX') objects with SDK-offset
//    `field_0xNN` keys (_conventions.md §12d, _layouts_extra.json).
//
// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 2: screen teardown sub_419d00, second-phase init sub_419f10 (window, fonts, DirectDraw),
// DirectSound release/init sub_41a4d0/sub_41a4f0, menu-screen dispatch sub_41a7d6, game-screen message
// sub_41ab30, back-buffer getter sub_41ab62, font getter sub_41ab73, net-screen dispatch sub_41abb0,
// object-list lookup sub_41ad91.
//
// Representations used in this file:
//  - Embedded sub-objects (+0xd450 CAppConfig, +0x107d8, +0x10824) are the nested objects created by
//    zeroInit(…, 'CApp') (§4); `lea ecx,[this+off]` → `arg1.field_0xNN`.
//  - DirectDraw / DirectSound COM objects (+0x0 IDirectDraw, +0x4/+0x8 surfaces, +0xe4 IDirectSound,
//    global 0x4a0f8c IDirectSoundBuffer) are host objects called through `obj.vtable[off](obj, ...)` (§12d).
//  - Out-params `&this->field_0xN` / `&data_4a0f8c` handed to COM / Win32 creators are `ref(obj, key)` (§4).
//  - String literals and the window-proc code pointer are image VAs (numbers, §4).
//  - Win32 imports are called by API name (crt-library.json kind "win32-thunk").
//
// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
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
//    +0xe8 (stride 0x108) are the nested objects/arrays created by zeroInit(…, 'CApp') (§4).
//  - +0x4 is the primary IDirectDrawSurface (host COM object, CApp.md:47); its slot 0x7c is SetPalette.
//  - [ebp+0x16] (pushed as a dword to the mouse handlers) is the high word of lParam (s3) in its low 16 bits; its
//    high 16 bits are the low word of the stack dword above the 4 argument slots (the caller's frame:
//    sub_4192b0's saved ebx). See the note at `s3hi` below.
//
// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 4: network-session start sub_41c250, game-screen creation after world load sub_41c843, "server mode" test
// sub_41c916, join-screen result handler sub_41c951, join-by-address sub_41c9c3, host/join start sub_41cd36.
//
// Representations used in this file:
//  - Embedded sub-objects (+0x68 CAppSub68, +0xd450 CAppConfig, +0x10834 CAppSub10834) are the nested objects
//    created by zeroInit(…, 'CApp') (§4); `lea ecx,[this+off]` → `arg1.field_0xNN`.
//  - +0x80 is the char[0x50] host-address buffer (Int8Array, §11 Strings).
//  - The word globals 0x476970 / 0x476972 are the low / high halves of the int32 property G.data_476970
//    (_globals.md 0x476970: lo16 = word flag 0x476970, hi16 = word 0x476972).
//  - +0xe0 comm objects (CCUDPGameServerComm vt 0x491780 / CCUDPGameCommunication vt 0x48dee4) are called through
//    obj.vtable; their classes are deferred (network, decision 2026-10-12), so these calls reach throwing stubs.
//  - String literals and code pointers are image VAs (numbers, §4). Win32 imports are called by API name:
//    [0x401f14] = Sleep, [0x401fb8] = PostMessageA (crt-library.md import table).
//  - Stack-sharing (§7a): `push 1; push n; push 9; mov ecx,0x4a0cc0; call sub_467000` leaves the first `push 1`
//    on the stack (sub_467000 pops 2 slots), and it becomes the last argument of the following call.
//
// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 5: licence-screen message sub_41d170, sound-effect table load/unload sub_41d255, info-window message
// sub_41d3e0, new-game-screen message sub_41d5c0, play sound effect sub_41d670, comm-object packet pump
// sub_41d700, CCListCommunication packet pump sub_41d8f0.
//
// Representations used in this file:
//  - The embedded CSoundSlot[0xcd] array at +0xe8 (stride 0x108) and the embedded sub-objects (+0x68 CAppSub68,
//    +0xd450 CAppConfig, +0x107d8 CAppSub107d8, +0x10810 CAppSub10810) are the nested objects/arrays created by
//    zeroInit(…, 'CApp') (§4). Element `this+0xe8+i*0x108` → `app.field_0xe8[i]`; `lea ecx,[this+off]` of an
//    embedded struct → `app.field_0xNN`.
//  - `lea reg,[this+off]` of a scalar/pointer field kept in a register or stack temp ("local alias", CApp.md §1.3)
//    is a plain field access in JS.
//  - Stack char buffers are Uint8Arrays sized from the frame layout (§12c); string literals, string-table results
//    (sub_467000) and the static name tables 0x478700 / 0x477a1c are image VAs (numbers, §4, §6).
//  - Packet out-params (`lea eax,[ebp-N]; push eax` to a "get next packet" call) are localRef()s (§4).
//  - Win32 imports are called by API name: [0x401fb8] = PostMessageA.
//
// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 6: surface restore (sub_41e080), world/episode creation (sub_41e140, sub_41e590), dialog-result handlers
// (sub_41e790, sub_41e893), cursor/sound/info-window setters, Flip loop (sub_41ea50) and small getters.
//
// Representations used in this file:
//  - +0x4 is the primary IDirectDrawSurface (host COM object, CApp.md:47): slot 0x2c = Flip, 0x6c = Restore,
//    0x7c = SetPalette (DirectX 5 SDK IDirectDrawSurface slot order).
//  - Embedded members (+0xe8 CSoundSlot[205] stride 0x108, +0xd450 CAppConfig, +0xd88c char[], +0x107d8
//    CAppSub107d8, +0x10810 CAppSub10810, +0x10824 CObjList444920) are the nested objects/arrays created by
//    zeroInit(…, 'CApp') (§4). `lea ecx, [this+off]` passed as `this` → this.field_0xNN.
//  - 0x4a0cc0 (string table), 0x4a0e54 (CCDAudio static instance), 0x4a0e78 (char[0x100] map path buffer):
//    the G.data_XXXXXX objects are passed where the original pushes / loads the address (as in CApp_part3.js).
//  - 0x4192f5 is a code pointer (callback registered with CWorld::sub_43af34) → passed as its VA (§4).
//  - Imports 0x401fb8 = PostMessageA, 0x401fbc = SetCursor (CApp_part3.js).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32, ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { byteN, cadd, cbyte, hi16s, hi16u, i16, i8, idiv32, lo16u, localRef, pack16, rd32, ref, setByteN, u16, uge, ugt, ule, ult, wr32 } from "../runtime/mem.js";
import { CreateFontA, CreateWindowExA, DefWindowProcA, DeleteObject, DirectDrawCreate, DirectSoundCreate, GetKeyState, GetStockObject, GetSystemMetrics, GetTextExtentPoint32A, KillTimer, LoadCursorA, LoadIconA, PostMessageA, PostQuitMessage, RegisterClassA, SelectObject, SetCursor, SetTimer, ShowWindow, Sleep, UpdateWindow } from "../runtime/win32.js";
import { CCDAudio, destroySoundSlotArray, handleNewGameScreenMessage, prepareStartNetScreen } from "./classes.ts";
import { strcpy, strlen, memmove, sprintf, crtOperatorNew, fclose, crtOperatorDelete, fopen, memset, crtVecCtor, crtSleep } from "./crt.js";
import { destructAppConfig } from "./free_402000.js";
import { readTickCount, setCdMusicMode } from "./free_407e51.js";
import { getListCountSigned, getPlayerEntryName, getGameRecordId, getGameRecordAddress, copyTextLineAlt, restoreAppSurfaces, shutdownAppWindow, drawShadowedTextAligned } from "./free_4167a0.js";
import { getGameRecordVersion, copyPacketPeerAddress } from "./free_41bf1c.js";
import { appendErrorLog } from "./free_433b20.js";
import { parseValuePairMessage, parseChatMessage } from "./free_4431c0.js";
import { popFirstPlayerItem } from "./free_443ae4.js";
import { emptyProcedure, translateCharCode } from "./free_4670a5.js";
// </imports>

// CApp has no vtable; its member functions are methods of this class. zeroInit(obj, 'CApp') gives an object its prototype.
export class CApp {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_4072c0 — PseudoC-result/sub_4072c0.c; ghidra fcn.004072c0.c; disasm 0x4072c0
    // thiscall (this, s0), ret 4 (0x4072d6). Setter for +0xd874.
    /** Stores the focused text widget pointer (+0xd874) and returns it. */
    setFocusedWidget(widget: any): any {
        this.focusedWidget = widget;           // 0x4072c7..0x4072cd: mov eax, [ebp+8]; mov [ecx+0xd874], eax
        return widget;                        // eax = s0 (0x4072c7), not changed afterwards
    }

    // Port of sub_407800 — PseudoC-result/sub_407800.c; ghidra fcn.00407800.c; disasm 0x407800
    // thiscall (this), ret (0x407810). Returns the primary surface pointer +0x4.
    /** Returns the DirectDraw primary surface (+0x4). */
    getPrimarySurface(): any {
        return this.primarySurface;              // 0x40780a: mov eax, [eax+0x4]
    }

    // Port of sub_407820 — PseudoC-result/sub_407820.c; ghidra fcn.00407820.c; disasm 0x407820
    // thiscall (this), ret (0x40782f). Returns the IDirectDraw pointer +0x0.
    /** Returns the IDirectDraw object (+0x0). */
    getDirectDraw(): any {
        return this.directDraw;              // 0x40782a: mov eax, [eax]
    }

    // Port of sub_408d80 — PseudoC-result/sub_408d80.c; ghidra fcn.00408d80.c; disasm 0x408d80
    // thiscall (this), ret (0x408dae). Returns 0x3f3 / +0xe89c when +0xe89c > 0, else 0xa.
    /** Returns 1011 / frame-timer period (+0xe89c), or 10 when the period is not positive. */
    getTicksPerSecond(): any {
        const var_4 = this.timerPeriodMs;    // 0x408d8c..0x408d94: mov eax, [eax+0xe89c]; mov [ebp-4], eax
        if (var_4 > 0) {                    // 0x408d92: test eax, eax; 0x408d97: jle 0x408da6 (signed)
            return idiv32(0x3f3, var_4, 0x408da2); // 0x408d99..0x408da2: mov eax, 0x3f3; mov ecx, [ebp-4]; cdq; idiv ecx
        }
        return 0xa;                         // 0x408da6: mov eax, 0xa
    }

    // Port of sub_408dd0 — PseudoC-result/sub_408dd0.c; ghidra fcn.00408dd0.c; disasm 0x408dd0
    // thiscall (this), ret (0x408de0). Returns +0x4c (CGameScreen*).
    /** Returns the in-game CGameScreen (+0x4c). */
    getGameScreen(): any {
        return this.gameScreen;             // 0x408dda: mov eax, [eax+0x4c]
    }

    // Port of sub_408e80 — PseudoC-result/sub_408e80.c; ghidra fcn.00408e80.c; disasm 0x408e80
    // thiscall (this), ret (0x408e93). Returns +0xe0 (comm object pointer).
    /** Returns the network communication object (+0xe0). */
    getCommObject(): any {
        return this.gameComm;             // 0x408e8a: mov eax, [eax+0xe0]
    }

    // Port of sub_414b20 — PseudoC-result/sub_414b20.c; ghidra fcn.00414b20.c; disasm 0x414b20
    // thiscall (this), ret (0x414b33). Returns +0xd878 (CWorld*).
    /** Returns the CWorld (+0xd878). */
    getWorld(): any {
        return this.world;           // 0x414b2a: mov eax, [eax+0xd878]
    }

    // Port of sub_414b40 — PseudoC-result/sub_414b40.c; ghidra fcn.00414b40.c; disasm 0x414b40
    // thiscall (this), ret (0x414b52). Returns &this+0xd450 (embedded CAppConfig).
    /** Returns the embedded CAppConfig (+0xd450). */
    getConfig(): any {
        return this.config;           // 0x414b4a: add eax, 0xd450
    }

    // Port of sub_414b80 — PseudoC-result/sub_414b80.c; ghidra fcn.00414b80.c; disasm 0x414b80
    // thiscall (this), ret (0x414b98). Resets the embedded CAppStats (+0xe8b8) via sub_460b36.
    /** Resets the embedded CAppStats (+0xe8b8). */
    resetStats(): any {
        // 0x414b87..0x414b90: mov ecx, [ebp-4]; add ecx, 0xe8b8; call 0x460b36 (thiscall, plain ret)
        return this.stats.resetStats(); // eax = result of sub_460b36, not changed afterwards
    }

    // Port of sub_414e50 — PseudoC-result/sub_414e50.c; ghidra fcn.00414e50.c; disasm 0x414e50
    // thiscall (this), ret (0x414e62). Returns &this+0xe8b8 (embedded CAppStats).
    /** Returns the embedded CAppStats (+0xe8b8). */
    getStats(): any {
        return this.stats;           // 0x414e5a: add eax, 0xe8b8
    }

    // Port of sub_414e70 — PseudoC-result/sub_414e70.c; ghidra fcn.00414e70.c; disasm 0x414e70
    // thiscall (this), ret (0x414e87). Returns 1 if +0xd884 (CInfoWindow*) is non-NULL, else 0.
    /** Returns 1 if an info window (+0xd884) is open, else 0. */
    hasInfoWindow(): any {
        // 0x414e7a: cmp dword [eax+0xd884], 1 — CF = (ptr <u 1) = (ptr == NULL)
        const cf = (this.infoWindow === 0) ? 1 : 0;
        // 0x414e81: sbb eax, eax (eax = -CF); 0x414e83: inc eax
        return ((-cf) + 1) | 0;
    }

    // Port of sub_419020 — PseudoC-result/sub_419020.c; ghidra fcn.00419020.c; disasm 0x419020
    // thiscall (this), ret (0x419033). Getter for +0xd874.
    /** Returns the focused text widget pointer (+0xd874). */
    getFocusedWidget(): any {
        return this.focusedWidget;           // 0x41902a: mov eax, [eax+0xd874]
    }

    // Port of sub_4192f5 — PseudoC-result/sub_4192f5.c; ghidra (no fcn.004192f5.c); disasm 0x4192f5
    // cdecl (3 slots). CWorld +0x17a notification callback `fn(ctx, a, b)` (WorldScheduler.md:167; stored at
    // 0x41c0b3 / 0x41e2c2 / 0x41e42d / 0x41e663). When the low word of s2 is 0x400, calls sub_41c843(ctx).
    /** World callback: on notification code 0x400 creates the game screen. */
    onWorldLoadNotify(unused1: any, code: any): any {
        if ((code & 0xffff) === 0x400) {                           // 0x4192f8: cmp word [ebp+0x10], 0x400; jne 0x419308
            this.createGameScreen();                                      // 0x419300..0x419303: mov ecx, [ebp+8]; call 0x41c843
        }
        // 0x419308..0x419309: pop ebp; ret
        return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax = sub_41c843 result on the 0x400 path)
    }

    // Port of sub_419310 — PseudoC-result/sub_419310.c; ghidra (no fcn.00419310.c); disasm 0x419310
    // cdecl (3 slots). CWorld +0x17a notification callback (stored at 0x41c87f; WorldScheduler.md:167).
    // Unless the low word of s2 is 0x800, posts message 0x3e9 to the window G.data_477998 with
    // wParam = (int16)s2 sign-extended and lParam = s1.
    // Import [0x401fb8] = PostMessageA (IAT hint/name RVA 0x1c2e read from the image).
    // _abi.json returns "ax-only".
    /** World callback: posts message 0x3e9 (code, value) to the main window unless code is 0x800. */
    forwardWorldNotify(value: any, code: any): any {
        const ax = code & 0xffff;                                  // 0x419313: mov ax, word [ebp+0x10]
        if (ax !== 0x800) {                                      // 0x419317: cmp ax, 0x800; je 0x419335
            // 0x41931d..0x41932f: push [ebp+0xc]; movsx ecx,ax; push ecx; push 0x3e9; push [0x477998]; call [0x401fb8]
            const eax = PostMessageA(G.data_477998, 0x3e9, (ax << 16) >> 16, value);
            // UNVERIFIED: on this path ax holds the low word of PostMessageA's result (no caller uses it).
            return eax & 0xffff;                                 // 0x419335..0x419336: pop ebp; ret
        }
        return ax;                                               // 0x419335..0x419336: pop ebp; ret (ax = s2 low word)
    }

    // Port of sub_419337 — PseudoC-result/sub_419337.c; ghidra fcn.00419337.c; disasm 0x419337
    // CApp ctor: thiscall (this), plain ret (0x4194f4), returns this. Alloc site 0x41ec48 in sub_41ebd5
    // (sub_46a378(0x10844) + zeroInit there, decision X2).
    /** CApp constructor: builds embedded sub-objects and zeroes the fields; returns this. */
    initApp(): any {
        this.peerList.initSortedList();                         // 0x41933d..0x419340: lea ecx, [ebx+0x68]; call 0x43e0b0
        // 0x419345..0x41935d: push 0; push 0x408550; push 0xcd; push 0x108; push &this[0xe8]; call sub_46b8e8
        // (cdecl __vec_ctor; its 0x14 bytes are popped at 0x4194ed). 0xcd CSoundSlot, stride 0x108, ctor sub_408550, no dtor.
        crtVecCtor(this.soundSlots, 0x108, 0xcd, 0x408550, 0);
        this.config.initAppConfig();                       // 0x419362..0x419368: lea ecx, [ebx+0xd450]; call 0x405610
        this.stats.initStats();                       // 0x41936d..0x419373: lea ecx, [ebx+0xe8b8]; call 0x460b20
        this.packetQueue.initPacketQueue();                      // 0x419378..0x41937e: lea ecx, [ebx+0x107d8]; call 0x461180
        this.sessionList.initSortedList();                      // 0x419383..0x419389: lea ecx, [ebx+0x10810]; call 0x45ef50
        this.playerList.initObjList();                      // 0x41938e..0x419394: lea ecx, [ebx+0x10824]; call 0x444920
        this.messageHistory.initMessageHistory();                      // 0x419399..0x41939f: lea ecx, [ebx+0x10834]; call 0x4641b4
        this.directDraw = 0;                                  // 0x4193a4: mov dword [ebx], 0
        this.primarySurface = 0;                                  // 0x4193aa: mov dword [ebx+0x4], 0
        this.backBuffer = 0;                                  // 0x4193b1: mov dword [ebx+0x8], 0
        const eax = 0;                                      // 0x4193b8: xor eax, eax
        this.isActive = eax;                                // 0x4193ba
        this.arrowCursor = eax;                               // 0x4193bd
        this.gotoCursor = eax;                               // 0x4193c0
        this.attackCursor = eax;                               // 0x4193c3
        this.protectCursor = eax;                               // 0x4193c6
        this.mainMenu = eax;                               // 0x4193c9
        this.creditsScreen = eax;                               // 0x4193cc
        this.preferencesScreen = eax;                               // 0x4193cf
        this.newGameScreen = eax;                               // 0x4193d2
        this.joinGameScreen = eax;                               // 0x4193d5
        this.startNetScreen = eax;                               // 0x4193d8
        this.gameEndScreen = eax;                               // 0x4193db
        this.scenarioScreen = eax;                               // 0x4193de
        this.isInGame = eax;                               // 0x4193e1
        this.gameScreen = eax;                               // 0x4193e4
        this.videoPlayer = eax;                               // 0x4193e7
        this.font14 = eax;                               // 0x4193ea
        this.font16 = eax;                               // 0x4193ed
        this.font24Bold = eax;                               // 0x4193f0
        this.font16Bold = eax;                               // 0x4193f3
        this.font28Bold = eax;                               // 0x4193f6
        this.listCommunication = eax;                               // 0x4193f9
        this.world = eax;                             // 0x4193fc
        this.cursorIndex = eax;                               // 0x419402
        this.directSound = eax;                               // 0x419405
        this.focusedWidget = eax;                             // 0x41940b
        this.hasGameStarted = eax;                             // 0x419411
        this.lastHousekeepingTick = readTickCount() | 0;                  // 0x419417..0x41941c: call 0x408b87 (GetTickCount); mov [ebx+0x7c], eax
        this.isJoinPending = 0;                                 // 0x41941f
        this.joinViaServer = 0;                                 // 0x419429
        this.gameComm = 0;                                 // 0x419433
        this.isHost = 0;                               // 0x41943d
        this.infoWindow = 0;                               // 0x419447
        this.infoWindowMode = 0;                               // 0x419451
        this.schedulerStepMs = 0x64;                            // 0x41945b: mov dword [ebx+0xe894], 0x64
        this.timerPeriodMs = 0x7e;                            // 0x419465: mov dword [ebx+0xe89c], 0x7e
        this.syncPhaseSamples = 0;                               // 0x41946f
        this.frameSamples = 0;                               // 0x419479
        this.schedulerTimeSum = 0;                               // 0x419483
        this.frameTimeSum = 0;                               // 0x41948d
        this.lastSyncPhase = -1;                              // 0x419497: mov dword [ebx+0xe8a8], 0xffffffff
        this.avgFrameMs = 0x32;                            // 0x4194a1: mov dword [ebx+0xe898], 0x32
        this.licenceScreen = 0;                               // 0x4194ab
        this.hasWon = 0;                               // 0x4194b5
        const eax_2 = 0xa;                                  // 0x4194bf: mov eax, 0xa
        this.soundVolume = eax_2;                          // 0x4194c4
        this.musicVolume = eax_2;                          // 0x4194ca
        this.lastAnnounceTick = -10000;                         // 0x4194d0: mov dword [ebx+0x10808], 0xffffd8f0
        this.hostPort = 0x2a08;                            // 0x4194da: mov word [ebx+0xd0], 0x2a08
        this.isCharTranslationOn = 0;                              // 0x4194e3: mov dword [ebx+0x1080c], 0
        return this;                                         // 0x4194f0: mov eax, ebx
    }

    // Port of sub_4194f5 — PseudoC-result/sub_4194f5.c; ghidra fcn.004194f5.c; disasm 0x4194f5
    // CApp destroy (called by sub_419251 before operator delete): thiscall (this), plain ret (0x41989f).
    /** CApp destructor: deletes screens, world, comm, fonts, surfaces and sub-objects. */
    destroyApp(): any {
        // +0xd884 (CInfoWindow): 0x419501..0x419532
        if (this.infoWindow) {                             // 0x419507..0x419511: mov ecx, [eax]; test; je 0x419538
            if (this.infoWindow) {                         // 0x419513..0x419515: test ecx, ecx; je 0x41952c
                this.infoWindow.releaseSurface();               // 0x419517: call 0x447bf4 (ecx = ptr)
                crtOperatorDelete(this.infoWindow);               // 0x41951c..0x419524: push dword [eax]; call operator delete
            }
            this.infoWindow = 0;                           // 0x41952c..0x419532: mov dword [eax], 0
        }
        // +0x64 (CCListCommunication): 0x419538..0x419573
        if (this.listCommunication) {                               // 0x41953b..0x419545: mov ecx, [eax]; test; je 0x419579
            this.listCommunication.stop();                     // 0x419547: call 0x441e32 (ecx = ptr)
            if (this.listCommunication) {                           // 0x41954c..0x419556: mov ecx, [eax]; test; je 0x41956d
                this.listCommunication.destroyListCommunication();                 // 0x419558: call 0x4400f6
                crtOperatorDelete(this.listCommunication);                 // 0x41955d..0x419565: push dword [eax]; call operator delete
            }
            this.listCommunication = 0;                             // 0x41956d..0x419573
        }
        // +0xe0 (comm object, polymorphic): 0x419579..0x41958f
        if (this.gameComm) {                               // 0x419579..0x419581: test eax, eax; je 0x419599
            if (this.gameComm) {                           // 0x419583..0x419585: test eax, eax; je 0x41958f
                const eax = this.gameComm;
                eax.destroy(1);                    // 0x419587..0x41958d: push 1; mov ecx, eax; call [vt+0] (deleting dtor)
            }
            this.gameComm = 0;                             // 0x41958f
        }
        // +0xd878 (CWorld): 0x419599..0x4195c1
        if (this.world) {                             // 0x41959f..0x4195a6
            if (this.world) {                         // 0x4195a8..0x4195aa
                this.world.destroy();               // 0x4195ac: call 0x43a7c0 (non-virtual dtor)
                crtOperatorDelete(this.world);               // 0x4195b1..0x4195b6
            }
            this.world = 0;                           // 0x4195be..0x4195c1
        }
        // Fonts +0x50..+0x60: DeleteObject (import 0x401f5c)
        if (this.font14) {                               // 0x4195c7..0x4195cc
            DeleteObject(this.font14);                   // 0x4195ce..0x4195cf
            this.font14 = 0;                             // 0x4195d5
        }
        if (this.font16) {                               // 0x4195dc..0x4195e1
            DeleteObject(this.font16);                   // 0x4195e3..0x4195e4
            this.font16 = 0;                             // 0x4195ea
        }
        if (this.font24Bold) {                               // 0x4195f1..0x4195f6
            DeleteObject(this.font24Bold);                   // 0x4195f8..0x4195f9
            this.font24Bold = 0;                             // 0x4195ff
        }
        if (this.font16Bold) {                               // 0x419606..0x41960b
            DeleteObject(this.font16Bold);                   // 0x41960d..0x41960e
            this.font16Bold = 0;                             // 0x419614
        }
        if (this.font28Bold) {                               // 0x41961b..0x419620
            DeleteObject(this.font28Bold);                   // 0x419622..0x419623
            this.font28Bold = 0;                             // 0x419629
        }
        // +0xe4 IDirectSound: Release (vt+8)
        if (this.directSound) {                               // 0x419630..0x419638
            const eax = this.directSound;
            eax.release();                           // 0x41963a..0x41963d: push eax; mov eax, [eax]; call [eax+0x8]
            this.directSound = 0;                             // 0x419640
        }
        if (this.directDraw !== 0) {                          // 0x41964a: cmp dword [ebx], 0; je 0x419851
            // +0x40 (C4644a1): 0x419653..0x419678
            if (this.scenarioScreen) {
                if (this.scenarioScreen) {
                    this.scenarioScreen.destroyScenarioScreen();             // 0x419663
                    crtOperatorDelete(this.scenarioScreen);             // 0x419668..0x41966d
                }
                this.scenarioScreen = 0;                         // 0x419675..0x419678
            }
            // +0xe8b4 (CLicenceScreen): 0x41967e..0x4196a6
            if (this.licenceScreen) {
                if (this.licenceScreen) {
                    this.licenceScreen.destroyLicenceScreen();           // 0x419691
                    crtOperatorDelete(this.licenceScreen);           // 0x419696..0x41969b
                }
                this.licenceScreen = 0;                       // 0x4196a3..0x4196a6
            }
            // +0x24 (C408ea0): 0x4196ac..0x4196d1
            if (this.mainMenu) {
                if (this.mainMenu) {
                    this.mainMenu.releaseSurfaces();             // 0x4196bc
                    crtOperatorDelete(this.mainMenu);             // 0x4196c1..0x4196c6
                }
                this.mainMenu = 0;                         // 0x4196ce..0x4196d1
            }
            // +0x28 (C407300): 0x4196d7..0x4196fc
            if (this.creditsScreen) {
                if (this.creditsScreen) {
                    this.creditsScreen.releaseSurfaces();             // 0x4196e7
                    crtOperatorDelete(this.creditsScreen);             // 0x4196ec..0x4196f1
                }
                this.creditsScreen = 0;                         // 0x4196f9..0x4196fc
            }
            // +0x2c (CPreferencesScreen): 0x419702..0x419727
            if (this.preferencesScreen) {
                if (this.preferencesScreen) {
                    this.preferencesScreen.destroyPreferencesScreen();             // 0x419712
                    crtOperatorDelete(this.preferencesScreen);             // 0x419717..0x41971c
                }
                this.preferencesScreen = 0;                         // 0x419724..0x419727
            }
            // +0x30 (CNewGameScreen): 0x41972d..0x419752
            if (this.newGameScreen) {
                if (this.newGameScreen) {
                    this.newGameScreen.destroyNewGameScreen();             // 0x41973d
                    crtOperatorDelete(this.newGameScreen);             // 0x419742..0x419747
                }
                this.newGameScreen = 0;                         // 0x41974f..0x419752
            }
            // +0x34 (CJoinGameScreen): 0x419758..0x41977d
            if (this.joinGameScreen) {
                if (this.joinGameScreen) {
                    this.joinGameScreen.destroyJoinGameScreen();             // 0x419768
                    crtOperatorDelete(this.joinGameScreen);             // 0x41976d..0x419772
                }
                this.joinGameScreen = 0;                         // 0x41977a..0x41977d
            }
            // +0x38 (CStartNetScreen): 0x419783..0x4197a8
            if (this.startNetScreen) {
                if (this.startNetScreen) {
                    this.startNetScreen.destroyStartNetScreen();             // 0x419793
                    crtOperatorDelete(this.startNetScreen);             // 0x419798..0x41979d
                }
                this.startNetScreen = 0;                         // 0x4197a5..0x4197a8
            }
            // +0x3c (C43c7f0): 0x4197ae..0x4197d3
            if (this.gameEndScreen) {
                if (this.gameEndScreen) {
                    this.gameEndScreen.destroyGameEndScreen();             // 0x4197be
                    crtOperatorDelete(this.gameEndScreen);             // 0x4197c3..0x4197c8
                }
                this.gameEndScreen = 0;                         // 0x4197d0..0x4197d3
            }
            // +0x4c (CGameScreen): 0x4197d9..0x4197fe
            if (this.gameScreen) {
                if (this.gameScreen) {
                    this.gameScreen.destroyGameScreen();             // 0x4197e9
                    crtOperatorDelete(this.gameScreen);             // 0x4197ee..0x4197f3
                }
                this.gameScreen = 0;                         // 0x4197fb..0x4197fe
            }
            // +0x44 (C4681e0): 0x419804..0x419829
            if (this.videoPlayer) {
                if (this.videoPlayer) {
                    this.videoPlayer.destroyVideoWindow();             // 0x419814
                    crtOperatorDelete(this.videoPlayer);             // 0x419819..0x41981e
                }
                this.videoPlayer = 0;                         // 0x419826..0x419829
            }
            // +0x4 primary surface: Release (vt+8)
            if (this.primarySurface) {                            // 0x41982f..0x419834
                const eax = this.primarySurface;
                eax.release();                       // 0x419836..0x419839: push eax; mov eax, [eax]; call [eax+0x8]
                this.primarySurface = 0;                          // 0x41983c
            }
            // +0x0 IDirectDraw: Release (vt+8), no NULL test (guarded by 0x41964a)
            const eax = this.directDraw;                      // 0x419843: mov eax, [ebx]
            eax.release();                           // 0x419845..0x419848: push eax; mov eax, [eax]; call [eax+0x8]
            this.directDraw = 0;                              // 0x41984b: mov dword [ebx], 0
        }
        // Embedded member dtors, reverse construction order: 0x419851..0x419896
        this.messageHistory.destroyMessageHistory();                      // 0x419851..0x419857: lea ecx, [ebx+0x10834]; call 0x4641d0
        this.playerList.destroyObjList();                      // 0x41985c..0x419862: lea ecx, [ebx+0x10824]; call 0x444936
        this.sessionList.destroySortedList();                      // 0x419867..0x41986d: lea ecx, [ebx+0x10810]; call 0x45ef70
        this.packetQueue.destroyPacketQueue();                      // 0x419872..0x419878: lea ecx, [ebx+0x107d8]; call 0x4611b0
        // 0x41987d..0x419883: lea ecx, [ebx+0xd450]; call 0x405766. sub_405766 (0x405766..0x40576a: push ebp;
        // mov ebp, esp; pop ebp; ret) never reads ecx, so it takes no params (_abi.json params []).
        destructAppConfig();
        destroySoundSlotArray(this.soundSlots);                         // 0x419888..0x41988e: lea ecx, [ebx+0xe8]; call 0x41ee10
        return this.peerList.destroySortedList();                  // 0x419893..0x419896: lea ecx, [ebx+0x68]; call 0x43e0d0 (eax kept)
    }

    // Port of sub_4198a0 — PseudoC-result/sub_4198a0.c; ghidra fcn.004198a0.c; disasm 0x4198a0
    // thiscall (this), plain ret (0x4199ee). Recomputes the frame timing (+0xe894/+0xe898/+0xe89c) from the sample
    // accumulators and re-arms timer 1 on the main window. Only caller sub_41adb0 @0x41b18c ignores eax.
    /** Recomputes frame timing from sampled durations and re-arms window timer 1. */
    retuneFrameTimer(): any {
        if (this.syncPhaseSamples < 0xf) {                       // 0x4198ab: cmp dword [ebx+0xe8ac], 0xf; jl 0x4199e8 (signed)
            return;                                         // eax not set: original returns caller's stale eax
        }
        const var_4 = this.frameSamples;                     // 0x4198b8..0x4198c1: mov eax, [ebx+0xe8b0]; mov [ebp-4], eax
        if (var_4 > 0xa) {                                  // 0x4198be..0x4198c4: cmp eax, 0xa; jle 0x4198df (signed)
            const esi = idiv32(this.frameTimeSum, var_4, 0x4198d0); // 0x4198c6..0x4198d2: mov eax, [ebx+0xe8a4]; mov ecx, [ebp-4]; cdq; idiv ecx
            if (esi > 0x32) {                               // 0x4198d4: cmp esi, 0x32; jle 0x4198df (signed)
                this.avgFrameMs = esi;                     // 0x4198d9: mov [ebx+0xe898], esi
            }
        }
        const var_8 = this.timerPeriodMs;                     // 0x4198df..0x4198e5: mov eax, [ebx+0xe89c]; mov [ebp-8], eax
        let eax: any = this.schedulerTimeSum;                         // 0x4198e8: mov eax, [ebx+0xe8a0]
        if (eax > 0xa) {                                    // 0x4198ee..0x4198f1: cmp eax, 0xa; jle 0x419984 (signed)
            let esi: any = idiv32(eax, this.syncPhaseSamples, 0x4198f8); // 0x4198f7..0x4198fe: cdq; idiv dword [ebx+0xe8ac]; mov esi, eax
            if (esi > 0xf) {                                // 0x419900..0x419903: cmp esi, 0xf; jle 0x41992c (signed)
                // 0x419905..0x419910: mov eax, 0x3e8; lea ecx, [esi+0x32]; sub eax, ecx; cdq; idiv dword [ebx+0xe898]
                let edi: any = idiv32((0x3e8 - ((esi + 0x32) | 0)) | 0, this.avgFrameMs, 0x419910);
                if (edi < 1) {                              // 0x419918..0x41991f: mov ecx, 1; cmp edi, ecx; jge 0x419923
                    edi = 1;                                // 0x419921: mov edi, ecx
                }
                esi = idiv32(esi, edi, 0x419928);           // 0x419923..0x41992a: mov ecx, edi; mov eax, esi; cdq; idiv ecx; mov esi, eax
            }
            if (esi < 0xa) {                                // 0x41992c..0x419933: mov ecx, 0xa; cmp esi, ecx; jge 0x419937
                esi = 0xa;                                  // 0x419935: mov esi, ecx
            }
            this.schedulerStepMs = esi;                         // 0x419937: mov [ebx+0xe894], esi
            const ecx = (((this.avgFrameMs + esi) | 0) + 0xa) | 0; // 0x41993d..0x419945: mov ecx, [ebx+0xe898]; add ecx, esi; add ecx, 0xa
            this.timerPeriodMs = ecx;                         // 0x419948: mov [ebx+0xe89c], ecx
            if (ecx < 0x65) {                               // 0x41994e..0x419955: mov edx, 0x65; cmp ecx, edx; jge 0x41995d
                this.timerPeriodMs = 0x65;                    // 0x419957: mov [ebx+0xe89c], edx
            }
            let esi_2: any = idiv32(0x3f3, this.timerPeriodMs, 0x419963); // 0x41995d..0x419969: mov eax, 0x3f3; cdq; idiv dword [ebx+0xe89c]; mov esi, eax
            if (esi_2 < 3) {                                // 0x41996b..0x419972: mov ecx, 3; cmp esi, ecx; jge 0x419976
                esi_2 = 3;                                  // 0x419974: mov esi, ecx
            }
            this.timerPeriodMs = idiv32(0x3f3, esi_2, 0x41997c); // 0x419976..0x41997e: mov eax, 0x3f3; cdq; idiv esi; mov [ebx+0xe89c], eax
        }
        if (this.schedulerTimeSum === 0) {                       // 0x419984..0x41998b: cmp dword [ebx+0xe8a0], 0; jne 0x419997
            this.timerPeriodMs = 0x64;                        // 0x41998d: mov dword [ebx+0xe89c], 0x64
        }
        eax = 0;                                            // 0x419997: xor eax, eax
        this.schedulerTimeSum = eax;                             // 0x419999
        this.frameTimeSum = eax;                             // 0x41999f
        this.syncPhaseSamples = eax;                             // 0x4199a5
        this.frameSamples = eax;                             // 0x4199ab
        if (G.data_477998 === eax) {                        // 0x4199b1: cmp dword [0x477998], eax (HWND); je 0x4199e8
            return eax;
        }
        eax = this.timerPeriodMs;                             // 0x4199b9: mov eax, [ebx+0xe89c]
        if (eax === var_8) {                                // 0x4199bf: cmp eax, [ebp-8]; je 0x4199e8
            return eax;
        }
        KillTimer(G.data_477998, 1);                        // 0x4199c4..0x4199cc: push 1; push [0x477998]; call [0x401f8c] KillTimer
        // 0x4199d2..0x4199e2: push 0; push [ebx+0xe89c]; push 1; push [0x477998]; call [0x401fac] SetTimer
        return SetTimer(G.data_477998, 1, this.timerPeriodMs, 0);
    }

    // Port of sub_4199f0 — PseudoC-result/sub_4199f0.c; ghidra fcn.004199f0.c; disasm 0x4199f0
    // thiscall (this, s0 = HWND, s1, s2), ret 0xc (0x419a87 / 0x419a8f). s1/s2 are passed on unchanged to
    // sub_4076c0, which reads them as words (decision X1). Only caller sub_41adb0 @0x41b861.
    /** Forwards a click to the credits screen; on exit returns to the main menu. */
    handleCreditsClick(hwnd: any, x: any, y: any): any {
        // 0x4199f8..0x419a06: push [ebp+0x10]; push [ebp+0xc]; lea eax, [ebx+0x28]; mov ecx, [eax]; call 0x4076c0 (ret 8)
        // No NULL test of +0x28 before the call.
        let eax: any = this.creditsScreen.handleClick(x, y);
        if (eax !== 1) {                                    // 0x419a0b..0x419a12: mov ecx, 1; cmp eax, ecx; jne 0x419a8a
            return eax;                                     // 0x419a8a..0x419a8f: ret 0xc
        }
        // 0x419a14..0x419a1b: push 0; push 0; push ecx (=1); mov ecx, ebx; call 0x419c00 (ret 0xc)
        this.clearScreen(1, 0, 0);
        // 0x419a20..0x419a40: delete +0x28 (C407300)
        const edx = this.creditsScreen;                         // 0x419a20..0x419a23: mov ecx, [ebp-4]; mov edx, [ecx]
        if (edx) {                                          // 0x419a25..0x419a27: test edx, edx; je 0x419a3d
            edx.releaseSurfaces();                                // 0x419a29..0x419a2b: mov ecx, edx; call 0x407397
            crtOperatorDelete(this.creditsScreen);                     // 0x419a30..0x419a35: push dword [ecx]; call operator delete
        }
        this.creditsScreen = 0;                                 // 0x419a3d..0x419a40: mov dword [ecx], 0
        let esi: any = crtOperatorNew(0x40);                         // 0x419a46..0x419a50: push 0x40; call operator new; mov esi, eax
        if (esi) {                                          // 0x419a52..0x419a54: test esi, esi; je 0x419a5f
            zeroInit(esi, 'C408ea0');                       // decision X2: new memory is zero-filled
            esi = esi.initMainMenu();                          // 0x419a56..0x419a5d: mov ecx, esi; call 0x408ea0; mov esi, eax
        }
        this.mainMenu = esi;                               // 0x419a5f: mov [ebx+0x24], esi
        if (esi) {                                          // 0x419a62..0x419a64: test esi, esi; je 0x419a73
            eax = esi.openScreen(this.directDraw);           // 0x419a66..0x419a6a: push dword [ebx]; mov ecx, esi; call 0x408f60 (ret 4)
            if (eax !== 0) {                                // 0x419a6f..0x419a71: test eax, eax; jne 0x419a8a
                return eax;                                 // 0x419a8a..0x419a8f: ret 0xc
            }
        }
        // 0x419a73..0x419a7c: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
        return PostMessageA(hwnd, 0x10, 0, 0);              // 0x419a82..0x419a87: ret 0xc
    }

    // Port of sub_419c00 — PseudoC-result/sub_419c00.c; ghidra fcn.00419c00.c; disasm 0x419c00
    // thiscall (this, s0 = present flag, s1 = text (char*) or 0, s2 = sleep flag), ret 0xc (0x419cfb).
    // Clears the back buffer (+0x8) with a colour-fill Blt; if s0, optionally draws s1 centred, flips (sub_41ea50),
    // clears again and optionally sleeps 1 s.
    /** Clears the back buffer; optionally draws a centred message, flips and sleeps 1 s. */
    clearScreen(present: any, message: any, pause: any): any {
        // [ebp-0x70] DDBLTFX local (0x64 bytes): dwSize at +0x0, dwFillColor at +0x50 ([ebp-0x20]) (§12d).
        // UNVERIFIED: the other DDBLTFX members are uninitialised stack in the original (never written here);
        // they are 0 in the port (§12d: keep the zero).
        const var_70 = zeroInit({}, 'W32_DDBLTFX');
        var_70.field_0x0 = 0x64;                            // 0x419c0e: mov dword [ebp-0x70], 0x64
        var_70.field_0x50 = 0;                              // 0x419c15: mov dword [ebp-0x20], 0
        // 0x419c1c..0x419c31: push &fx; push 0x1000400 (DDBLT_COLORFILL|DDBLT_WAIT); push 0; push 0; push 0;
        // mov ecx, [ebx+0x8]; push ecx; call [vt+0x14] (IDirectDrawSurface::Blt)
        let ecx: any = this.backBuffer;
        let eax: any = ecx.blt(0, 0, 0, 0x1000400, var_70);
        if (present === 0) {                                   // 0x419c34..0x419c38: cmp dword [ebp+8], 0; je 0x419cf5
            return eax;
        }
        const var_c = localRef(0);                          // [ebp-0xc] HDC out-param
        ecx = this.backBuffer;                                // 0x419c3e..0x419c45: lea ecx, [ebp-0xc]; push ecx; mov ecx, [ebx+0x8]; push ecx
        eax = ecx.getDC(var_c);                 // 0x419c46..0x419c48: call [vt+0x44] (GetDC)
        if (eax === 0) {                                    // 0x419c4b..0x419c4d: test eax, eax; jne 0x419cc5
            if (message) {                                      // 0x419c4f..0x419c51: test esi, esi; je 0x419cb9
                // 0x419c53..0x419c5b: push 2; mov ecx, [0x477994]; call 0x41ab73 (ret 4)
                eax = G.data_477994.getFont(2);
                const edi = SelectObject(var_c.get(), eax); // 0x419c60..0x419c6a: push eax; push [ebp-0xc]; call [0x401f70] SelectObject; mov edi, eax
                // [ebp-0x8],[ebp-0x4]: SIZE local for GetTextExtentPoint32A (cx at +0x0, cy at +0x4) (§12d).
                // Uninitialised stack in the original; GetTextExtentPoint32A writes it before the read at 0x419c92.
                const var_8 = zeroInit({}, 'W32_SIZE');
                // 0x419c6c..0x419c76: lea ecx, [ebp-8]; push ecx; push esi; call strlen; add esp, 4
                eax = strlen(message);
                // 0x419c79..0x419c7e: push eax; push esi; push [ebp-0xc]; call [0x401f74] GetTextExtentPoint32A
                // (the &size pushed at 0x419c6f is its 4th argument)
                GetTextExtentPoint32A(var_c.get(), message, eax, var_8);
                SelectObject(var_c.get(), edi);             // 0x419c84..0x419c88: push edi; push [ebp-0xc]; call [0x401f70] SelectObject
                // 0x419c8e..0x419caf: push 2; push 2; push cx+0xa; push 0x122; push 0x190 - cx/2; push esi; push [ebp-0xc]
                const s4 = (var_8.field_0x0 + 0xa) | 0;     // 0x419c92..0x419c95: mov ecx, [ebp-8]; add ecx, 0xa
                // 0x419c9e..0x419cab: mov ecx, 0x190; mov eax, [ebp-8]; cdq; sub eax, edx; sar eax; sub ecx, eax
                const half = (var_8.field_0x0 - (var_8.field_0x0 >> 31)) >> 1;
                const s2 = (0x190 - half) | 0;
                // 0x419cb2..0x419cb4: mov ecx, ebx; call 0x41a648 (ret 0x1c; ecx not read by the callee)
                drawShadowedTextAligned(var_c.get(), message, s2, 0x122, s4, 2, 2);
            }
            // 0x419cb9..0x419cc2: push [ebp-0xc]; mov eax, [ebx+0x8]; push eax; call [vt+0x68] (ReleaseDC)
            const eax_r = this.backBuffer;
            eax_r.releaseDC(var_c.get());
        }
        this.flipPrimarySurface();                                    // 0x419cc5..0x419cc7: mov ecx, ebx; call 0x41ea50
        // 0x419ccc..0x419ce1: push &fx; push 0x1000400; push 0; push 0; push 0; push [ebx+0x8]; call [vt+0x14] (Blt)
        const eax_b = this.backBuffer;
        eax = eax_b.blt(0, 0, 0, 0x1000400, var_70);
        if (pause === 0) {                                   // 0x419ce4..0x419ce8: cmp dword [ebp+0x10], 0; je 0x419cf5
            return eax;
        }
        return Sleep(0x3e8);                                // 0x419cea..0x419cef: push 0x3e8; call [0x401f14] Sleep
    }

    // Port of sub_419d00 — PseudoC-result/sub_419d00.c; ghidra fcn.00419d00.c; disasm 0x419d00
    // thiscall (this, s0), ret 4. Tears down the current game/net screens and the world; returns 0, or 1 when the
    // CBuffer256 allocation fails.
    /** Deletes game/net screens and the world (and the comm object unless keepComm). */
    teardownGameSession(keepComm: any): any {
        let edi: any = -1;                                       // 0x419d0b: mov edi, 0xffffffff
        let var_44: any = edi;                                   // 0x419d10: mov [ebp-0x44], edi
        if (this.isHost !== 0) {                       // 0x419d13: cmp dword [ebx+0xd87c], 0; je 0x419e39
            this.clearScreen(1, 0, 0);                       // 0x419d20..0x419d28: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
            // 0x419d2d..0x419d3a: lea ecx, [ebx+0xe0]; mov edx, [ecx]; test edx, edx; je 0x419d63
            if (this.gameComm && keepComm === 0) {             // 0x419d3c: cmp dword [ebp+8], 0; jne 0x419d63
                const edx = this.gameComm;
                edx.stop();                      // 0x419d42..0x419d46: mov ecx, edx; mov edx, [ecx]; call [edx+0x24]
                const edx_2 = this.gameComm;               // 0x419d49..0x419d4c: mov ecx, [ebp-0x40]; mov edx, [ecx]
                if (edx_2) {                                // 0x419d4e: test edx, edx; je 0x419d5a
                    edx_2.destroy(1);            // 0x419d52..0x419d58: push 1; mov ecx, edx; mov edx, [ecx]; call [edx]
                }
                this.gameComm = 0;                         // 0x419d5a..0x419d5d: mov dword [ecx], 0
            }
            if (this.newGameScreen) {                           // 0x419d63..0x419d68: mov ecx, [ebx+0x30]; test ecx, ecx; je 0x419d7c
                edi = this.newGameScreen.getRegisteredGameKey();           // 0x419d6a..0x419d6f: call 0x41eef0; mov edi, eax
                var_44 = this.newGameScreen.getRegisteredPeerId();        // 0x419d71..0x419d79: mov ecx, [ebx+0x30]; call 0x41ef10; mov [ebp-0x44], eax
            }
            // 0x419d7c..0x419d93: mov ecx, -1; cmp edi, ecx; je; cmp [ebp-0x44], ecx; je; mov ecx, ebx; call 0x41ef30; test eax, eax; je 0x419dda
            if (edi !== -1 && var_44 !== -1 && this.hasServerReply() !== 0) {
                let esi: any = crtOperatorNew(0x11c);                // 0x419d95..0x419da2: push 0x11c; call operator new; add esp, 4; mov esi, eax
                if (esi) {                                  // 0x419da4..0x419da6: test esi, esi; je 0x419db1
                    zeroInit(esi, 'CBuffer256');            // decision X2: new memory is zero-filled (ctor sub_43e618 = CBuffer256)
                    esi = esi.initBuffer256();                  // 0x419da8..0x419daf: mov ecx, esi; call 0x43e618; mov esi, eax
                }
                if (!esi) {                                 // 0x419db1..0x419db3: test esi, esi; jne 0x419dc3
                    return 1;                               // 0x419db5: mov eax, 1; ret 4
                }
                esi.buildMsg7b(var_44, edi);               // 0x419dc3..0x419dc9: push edi; push [ebp-0x44]; mov ecx, esi; call 0x43f328
                this.packetQueue.enqueuePacket(esi);         // 0x419dce..0x419dd5: push esi; lea ecx, [ebx+0x107d8]; call 0x4611f3
            }
            // +0x4c (CGameScreen): 0x419dda..0x419dff
            if (this.gameScreen) {                           // 0x419dda..0x419de4: lea eax, [ebx+0x4c]; mov ecx, [eax]; test; je 0x419e05
                if (this.gameScreen) {                       // 0x419de6..0x419de8: test ecx, ecx; je 0x419dfc
                    this.gameScreen.destroyGameScreen();             // 0x419dea: call 0x409855
                    crtOperatorDelete(this.gameScreen);             // 0x419def..0x419df9: push dword [eax]; call operator delete; add esp, 4
                }
                this.gameScreen = 0;                         // 0x419dfc..0x419dff: mov dword [eax], 0
            }
            // +0x30 (CNewGameScreen): 0x419e05..0x419e2e
            if (this.newGameScreen) {                           // 0x419e05..0x419e0f: lea eax, [ebx+0x30]; mov ecx, [eax]; test; je 0x419ece
                if (this.newGameScreen) {                       // 0x419e15..0x419e17: test ecx, ecx; je 0x419e2b
                    this.newGameScreen.destroyNewGameScreen();             // 0x419e19: call 0x424880
                    crtOperatorDelete(this.newGameScreen);             // 0x419e1e..0x419e28: push dword [eax]; call operator delete; add esp, 4
                }
                this.newGameScreen = 0;                         // 0x419e2b..0x419e2e: mov dword [eax], 0
            }
            // 0x419e34: jmp 0x419ece
        } else {
            this.clearScreen(1, 0, 0);                       // 0x419e39..0x419e41: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
            // 0x419e46..0x419e53: lea eax, [ebx+0xe0]; mov ecx, [eax]; test ecx, ecx; je 0x419e78
            if (this.gameComm && keepComm === 0) {             // 0x419e55: cmp dword [ebp+8], 0; jne 0x419e78
                const ecx = this.gameComm;
                ecx.stop();                      // 0x419e5b..0x419e5d: mov edx, [ecx]; call [edx+0x24]
                const ecx_2 = this.gameComm;               // 0x419e60..0x419e63: mov eax, [ebp-0x20]; mov ecx, [eax]
                if (ecx_2) {                                // 0x419e65: test ecx, ecx; je 0x419e6f
                    ecx_2.destroy(1);            // 0x419e69..0x419e6d: push 1; mov edx, [ecx]; call [edx]
                }
                this.gameComm = 0;                         // 0x419e6f..0x419e72: mov dword [eax], 0
            }
            // +0x34 (CJoinGameScreen): 0x419e78..0x419e9d
            if (this.joinGameScreen) {                           // 0x419e78..0x419e82: lea eax, [ebx+0x34]; mov ecx, [eax]; test; je 0x419ea3
                if (this.joinGameScreen) {                       // 0x419e84..0x419e86: test ecx, ecx; je 0x419e9a
                    this.joinGameScreen.destroyJoinGameScreen();             // 0x419e88: call 0x417a32
                    crtOperatorDelete(this.joinGameScreen);             // 0x419e8d..0x419e97: push dword [eax]; call operator delete; add esp, 4
                }
                this.joinGameScreen = 0;                         // 0x419e9a..0x419e9d: mov dword [eax], 0
            }
            // +0x4c (CGameScreen): 0x419ea3..0x419ec8
            if (this.gameScreen) {                           // 0x419ea3..0x419ead: lea eax, [ebx+0x4c]; mov ecx, [eax]; test; je 0x419ece
                if (this.gameScreen) {                       // 0x419eaf..0x419eb1: test ecx, ecx; je 0x419ec5
                    this.gameScreen.destroyGameScreen();             // 0x419eb3: call 0x409855
                    crtOperatorDelete(this.gameScreen);             // 0x419eb8..0x419ec2: push dword [eax]; call operator delete; add esp, 4
                }
                this.gameScreen = 0;                         // 0x419ec5..0x419ec8: mov dword [eax], 0
            }
        }
        // +0xd878 (CWorld): 0x419ece..0x419ef6
        if (this.world) {                             // 0x419ece..0x419edb: lea eax, [ebx+0xd878]; mov ecx, [eax]; test; je 0x419efc
            if (this.world) {                         // 0x419edd..0x419edf: test ecx, ecx; je 0x419ef3
                this.world.destroy();               // 0x419ee1: call 0x43a7c0
                crtOperatorDelete(this.world);               // 0x419ee6..0x419ef0: push dword [eax]; call operator delete; add esp, 4
            }
            this.world = 0;                           // 0x419ef3..0x419ef6: mov dword [eax], 0
        }
        const eax = 0;                                      // 0x419efc: xor eax, eax
        this.hasGameStarted = eax;                             // 0x419efe: mov [ebx+0xd880], eax
        this.isInGame = eax;                               // 0x419f04: mov [ebx+0x48], eax
        return eax;                                         // 0x419f0d: ret 4 (eax = 0)
    }

    // Port of sub_419f10 — PseudoC-result/sub_419f10.c; ghidra fcn.00419f10.c; disasm 0x419f10
    // thiscall (this, s0 = hInstance, s1 = nCmdShow, s2 = host flag, s3 = arg of sub_41cd36), ret 0x10.
    // Second-phase CApp init (caller sub_41ebd5 @0x41ec86): cursors, config load, CD audio, window class + window,
    // five fonts, DirectDraw (cooperative level, display mode, flipping primary + back buffer), then either the
    // network start (sub_41cd36) or the "Welcome.avi" player (C4681e0), and the frame timer.
    /** Second-phase init: cursors, config, window, fonts, DirectDraw, then intro or net start. */
    initWindowAndDisplay(hInstance: any, nCmdShow: any, launchNetwork: any, hostAddress: any): any {
        this.arrowCursor = LoadCursorA(hInstance, 0x478a53);       // 0x419f1d..0x419f2b: push 0x478a53 "ArrowCur"; push [ebp+8]; call [0x401f94]
        this.gotoCursor = LoadCursorA(hInstance, 0x478a4b);       // 0x419f2e..0x419f3c: "GotoCur"
        this.attackCursor = LoadCursorA(hInstance, 0x478a42);       // 0x419f3f..0x419f4d: "AttackCu"
        this.protectCursor = LoadCursorA(hInstance, 0x478a38);       // 0x419f50..0x419f5e: "ProtectCu"
        // 0x419f61..0x419f75: push dword [0x4779ac] (read-only ptr → 0x47799c "Capone.config"); lea ecx, [ebx+0xd450];
        // call 0x405850; mov esi, eax
        let esi: any = this.config.loadConfigFile(ro_u32(0x4779ac));
        if (G.data_4779b4 !== 0) {                          // 0x419f77: cmp dword [0x4779b4], 0; je 0x419f8d
            this.config.setPlayerName(G.data_4e4dcc);    // 0x419f80..0x419f88: push 0x4e4dcc; mov ecx, [ebp-8]; call 0x405fc7
        }
        this.musicVolume = this.config.getMusicVolume();   // 0x419f8d..0x419f9b: lea ecx, [ebx+0xd450]; call 0x41ef50; mov [ebx+0x107d4], eax
        this.soundVolume = this.config.getSoundVolume();   // 0x419fa1..0x419fa9: mov ecx, [ebp-4]; call 0x41ef70; mov [ebx+0x107d0], eax
        if (G.data_4a0e54.openDevice() === 0) {              // 0x419faf..0x419fbb: mov ecx, 0x4a0e54; call 0x460890; test eax, eax; jne 0x419fcc
            appendErrorLog(0x478a5c, 0);                        // 0x419fbd..0x419fc9: push 0; push 0x478a5c "Couldn't initialize CD Audio."; call; add esp, 8
        }
        if (esi !== 0) {                                    // 0x419fcc..0x419fce: test esi, esi; je 0x419fda
            return 0;                                       // 0x419fd0: xor eax, eax; ret 0x10
        }
        // WNDCLASSA at [ebp-0xa4]..[ebp-0x7d] (0x28 bytes; _layouts_extra.json W32_WNDCLASSA, winuser.h offsets, §12d).
        // Every field is written (0x419fda..0x41a043) before RegisterClassA.
        const var_a4 = zeroInit({}, 'W32_WNDCLASSA');
        var_a4.field_0x0 = 3;                               // 0x419fda: mov dword [ebp-0xa4], 3 (style)
        var_a4.field_0x4 = 0x4192b0;                        // 0x419fe4..0x419fe9: mov ecx, 0x4192b0; mov [ebp-0xa0], ecx (lpfnWndProc, code VA)
        const ecx = 0;                                      // 0x419fef: xor ecx, ecx
        var_a4.field_0x8 = ecx;                             // 0x419ff1: mov [ebp-0x9c], ecx (cbClsExtra)
        var_a4.field_0xc = ecx;                             // 0x419ff7: mov [ebp-0x98], ecx (cbWndExtra)
        var_a4.field_0x10 = hInstance;                            // 0x41a000: mov [ebp-0x94], edx (hInstance)
        var_a4.field_0x14 = LoadIconA(hInstance, 0x478a8f);       // 0x41a006..0x41a012: push 0x478a8f "LCICON"; push edx; call [0x401f90] (hIcon)
        var_a4.field_0x18 = LoadCursorA(0, 0x478a86);       // 0x41a018..0x41a025: push 0x478a86 "ARRORCUR"; push 0; call [0x401f94] (hCursor)
        var_a4.field_0x1c = GetStockObject(4);              // 0x41a02b..0x41a033: push 4; call [0x401f2c] (hbrBackground)
        var_a4.field_0x20 = 0;                              // 0x41a039: mov dword [ebp-0x84], 0 (lpszMenuName)
        var_a4.field_0x24 = 0x478a7a;                       // 0x41a043: mov dword [ebp-0x80], 0x478a7a "Legal Crime" (lpszClassName)
        RegisterClassA(var_a4);                             // 0x41a04a..0x41a051: lea ecx, [ebp-0xa4]; push ecx; call [0x401f98]
        // 0x41a057..0x41a087: push 0; push [ebp+8]; push 0; push 0; push 1; call GetSystemMetrics; push eax;
        // push 0; call GetSystemMetrics; push eax; push 0; push 0; push 0x80000000; push 0x476950; push 0x478a7a;
        // push 0; call [0x401fa0] CreateWindowExA. SM_CYSCREEN (1) is queried before SM_CXSCREEN (0).
        const eax_cy = GetSystemMetrics(1);                 // 0x41a060..0x41a062
        const eax_cx = GetSystemMetrics(0);                 // 0x41a069..0x41a06b
        esi = CreateWindowExA(0, 0x478a7a, 0x476950, 0x80000000, 0, 0, eax_cx, eax_cy, 0, 0, hInstance, 0);
        if (!esi) {                                         // 0x41a08d..0x41a091: mov esi, eax; test esi, esi; je 0x41a331
            appendErrorLog(0x478af6, 0x397);                    // 0x41a331..0x41a340: push 0x397; push 0x478af6 "Window creation failed!"; call; add esp, 8
            return 0;                                       // 0x41a343: xor eax, eax; ret 0x10
        }
        G.data_477998 = esi;                                // 0x41a097: mov [0x477998], esi
        ShowWindow(esi, nCmdShow);                              // 0x41a09d..0x41a0a1: push [ebp+0xc]; push esi; call [0x401fa4]
        UpdateWindow(esi);                                  // 0x41a0a7..0x41a0a8: push esi; call [0x401fa8]
        // Fonts: CreateFontA (import 0x401f30) (h, 0, 0, 0, weight, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96 "Arial")
        this.font14 = CreateFontA(0xe, 0, 0, 0, 0x190, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a0ae..0x41a0d9
        if (this.font14 === 0) {                         // 0x41a0dc..0x41a0de: test eax, eax; je 0x41a34d
            appendErrorLog(0x478b0e, 0x3ac);                    // 0x41a34d..0x41a35c: "Font loading failed!"
            return shutdownAppWindow(esi);                         // 0x41a35f..0x41a36d: push esi; call 0x4192e0; add esp, 4; ret 0x10 (eax kept)
        }
        this.font16 = CreateFontA(0x10, 0, 0, 0, 0x1f4, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a0e4..0x41a10f
        if (this.font16 === 0) {                         // 0x41a112..0x41a114: test eax, eax; je 0x41a370
            appendErrorLog(0x478b0e, 0x3b8);                    // 0x41a370..0x41a37f
            return shutdownAppWindow(esi);                         // 0x41a382..0x41a390 (eax kept)
        }
        this.font24Bold = CreateFontA(0x18, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a11a..0x41a145
        if (this.font24Bold === 0) {                         // 0x41a148..0x41a14a: test eax, eax; je 0x41a393
            appendErrorLog(0x478b0e, 0x3c4);                    // 0x41a393..0x41a3a2
            return shutdownAppWindow(esi);                         // 0x41a3a5..0x41a3b3 (eax kept)
        }
        this.font16Bold = CreateFontA(0x10, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a150..0x41a17b
        if (this.font16Bold === 0) {                         // 0x41a17e..0x41a180: test eax, eax; je 0x41a3b6
            appendErrorLog(0x478b0e, 0x3d0);                    // 0x41a3b6..0x41a3c5
            return shutdownAppWindow(esi);                         // 0x41a3c8..0x41a3d6 (eax kept)
        }
        this.font28Bold = CreateFontA(0x1c, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a186..0x41a1b1
        if (this.font28Bold === 0) {                         // 0x41a1b4..0x41a1b6: test eax, eax; je 0x41a3d9
            appendErrorLog(0x478b0e, 0x3dd);                    // 0x41a3d9..0x41a3e8
            return shutdownAppWindow(esi);                         // 0x41a3eb..0x41a3f9 (eax kept)
        }
        // 0x41a1bc..0x41a1c1: push 0; push ebx (&this->field_0x0 = lplpDD); push 0; call 0x472b60 (thunk → DirectDrawCreate)
        if (DirectDrawCreate(0, ref(this, 'field_0x0'), 0) !== 0) { // 0x41a1c6..0x41a1c8: test eax, eax; jne 0x41a3fc
            appendErrorLog(0x478b23, 0x3e7);                    // 0x41a3fc..0x41a40b: "Direct draw initialization failed!"
            return shutdownAppWindow(esi);                         // 0x41a40e..0x41a41c (eax kept)
        }
        // 0x41a1ce..0x41a1d6: push 0x11; push esi; mov ecx, [ebx]; push ecx; mov ecx, [ecx]; call [ecx+0x50]
        // IDirectDraw::SetCooperativeLevel(hwnd, DDSCL_EXCLUSIVE|DDSCL_FULLSCREEN = 0x11)
        const dd = this.directDraw;
        if (dd.setCooperativeLevel(esi, 0x11) !== 0) {         // 0x41a1d9..0x41a1db: test eax, eax; jne 0x41a41f
            appendErrorLog(0x478b46, 0x440);                    // 0x41a41f..0x41a42e: "Direct draw cooperation level setting failed!"
            return shutdownAppWindow(esi);                         // 0x41a431..0x41a43f (eax kept)
        }
        // 0x41a1e1..0x41a1f2: push 0x10; push 0x258; push 0x320; mov ecx, [ebx]; push ecx; mov ecx, [ecx]; call [ecx+0x54]
        // IDirectDraw::SetDisplayMode(800, 600, 16)
        const dd_2 = this.directDraw;
        if (dd_2.setDisplayMode(0x320, 0x258, 0x10) !== 0) { // 0x41a1f5..0x41a1f7: test eax, eax; jne 0x41a442
            appendErrorLog(0x478b74, 0x44d);                    // 0x41a442..0x41a451: "Can't set display mode to 800*600*8!"
            return shutdownAppWindow(esi);                         // 0x41a454..0x41a462 (eax kept)
        }
        // DDSURFACEDESC at [ebp-0x7c] (0x6c bytes, §12d).
        // UNVERIFIED: the original writes only dwSize, dwFlags, dwBackBufferCount and ddsCaps; every other field is
        // stack garbage passed to CreateSurface (zero here).
        const var_7c = zeroInit({}, 'W32_DDSURFACEDESC');
        var_7c.field_0x0 = 0x6c;                            // 0x41a1fd: mov dword [ebp-0x7c], 0x6c (dwSize)
        var_7c.field_0x4 = 0x21;                            // 0x41a204: mov dword [ebp-0x78], 0x21 (DDSD_CAPS|DDSD_BACKBUFFERCOUNT)
        var_7c.field_0x68 = 0x218;                          // 0x41a20b: mov dword [ebp-0x14], 0x218 (ddsCaps: PRIMARYSURFACE|FLIP|COMPLEX)
        var_7c.field_0x14 = 1;                              // 0x41a212: mov dword [ebp-0x68], 1 (dwBackBufferCount)
        // 0x41a219..0x41a228: push 0; lea ecx, [ebx+4]; push ecx; lea ecx, [ebp-0x7c]; push ecx; mov ecx, [ebx]; push ecx;
        // mov ecx, [ecx]; call [ecx+0x18] — IDirectDraw::CreateSurface(&ddsd, &this->field_0x4, NULL)
        const dd_3 = this.directDraw;
        if (dd_3.createSurface(var_7c, ref(this, 'field_0x4'), 0) !== 0) { // 0x41a22b..0x41a22d: jne 0x41a465
            appendErrorLog(0x478b99, 0x45b);                    // 0x41a465..0x41a474: "Primary surface creation failed!"
            return shutdownAppWindow(esi);                         // 0x41a477..0x41a485 (eax kept)
        }
        // DDSCAPS at [ebp-0x10] (one DWORD dwCaps; _layouts_extra.json W32_DDSCAPS, ddraw.h, §12d).
        const var_10 = zeroInit({}, 'W32_DDSCAPS');
        var_10.field_0x0 = 4;                               // 0x41a233: mov dword [ebp-0x10], 4 (DDSCAPS_BACKBUFFER)
        // 0x41a23a..0x41a248: lea ecx, [ebx+8]; push ecx; lea ecx, [ebp-0x10]; push ecx; mov ecx, [ebx+4]; push ecx;
        // mov ecx, [ecx]; call [ecx+0x30] — IDirectDrawSurface::GetAttachedSurface(&caps, &this->field_0x8)
        const surf = this.primarySurface;
        if (surf.getAttachedSurface(var_10, ref(this, 'field_0x8')) !== 0) { // 0x41a24b..0x41a24d: jne 0x41a488
            appendErrorLog(0x478bba, 0x463);                    // 0x41a488..0x41a497: "Back surface creation failed!"
            return shutdownAppWindow(esi);                         // 0x41a49a..0x41a4a8 (eax kept)
        }
        this.clearScreen(1, 0, 0);                           // 0x41a253..0x41a25b: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        // 0x41a260..0x41a275: push 0 (→ s2 of sub_419c00); push 0; push 9; mov ecx, 0x4a0cc0; call 0x467000 (ret 8);
        // push eax; push 1; mov ecx, ebx; call 0x419c00
        const eax_str = G.data_4a0cc0.getString(9, 0);
        this.clearScreen(1, eax_str, 0);
        if (launchNetwork !== 0) {                                   // 0x41a27a: cmp dword [ebp+0x10], 0; je 0x41a2b1
            // 0x41a280..0x41a285: push [ebp+0x14]; mov ecx, ebx; call 0x41cd36
            if (this.startNetworkFromCommandLine(hostAddress) === 0) {              // 0x41a28a..0x41a28c: test eax, eax; jne 0x41a30b
                appendErrorLog(0x478a9c, 0x46d);                // 0x41a28e..0x41a29d: "KALI starting failed!"
                return shutdownAppWindow(esi);                     // 0x41a2a0..0x41a2ae (eax kept)
            }
        } else {
            let var_c: any = crtOperatorNew(0x8);                    // 0x41a2b1..0x41a2bd: push 8; call operator new; add esp, 4; mov [ebp-0xc], eax
            if (var_c) {                                    // 0x41a2bb..0x41a2c0: test eax, eax; je 0x41a2d1
                zeroInit(var_c, 'C4681e0');                 // decision X2: new memory is zero-filled (ctor sub_4681e0 = C4681e0)
                var_c = var_c.initVideoPlayer(0x478ab2);        // 0x41a2c2..0x41a2ce: push 0x478ab2 "Welcome.avi"; mov ecx, eax; call 0x4681e0
            }
            this.videoPlayer = var_c;                         // 0x41a2d1..0x41a2d4: mov ecx, [ebp-0xc]; mov [ebx+0x44], ecx
            // 0x41a2d7..0x41a2e6: test ecx, ecx; je 0x41a2e8; push [ebp+8]; push esi; call 0x468215; test eax, eax; jne 0x41a30b
            if (!(var_c && var_c.openVideoWindow(esi, hInstance) !== 0)) {
                appendErrorLog(0x478abe, 0x4a3);                // 0x41a2e8..0x41a2f7: "Out of memory while allocation memory to video display!"
                return shutdownAppWindow(esi);                     // 0x41a2fa..0x41a308 (eax kept)
            }
        }
        // 0x41a30b..0x41a316: push 0; push [ebx+0xe89c]; push 1; push esi; call [0x401fac] SetTimer
        if (SetTimer(esi, 1, this.timerPeriodMs, 0) === 0) {  // 0x41a31c..0x41a31e: test eax, eax; je 0x41a4ab
            appendErrorLog(0x478bd8, 0x4b9);                    // 0x41a4ab..0x41a4ba: "Flipping timer setting failed!"
            return shutdownAppWindow(esi);                         // 0x41a4bd..0x41a4cb (eax kept)
        }
        return 1;                                           // 0x41a324: mov eax, 1; ret 0x10
    }

    // Port of sub_41a4d0 — PseudoC-result/sub_41a4d0.c; ghidra fcn.0041a4d0.c; disasm 0x41a4d0
    // thiscall (this), plain ret. Releases the IDirectSound object (+0xe4) without a NULL test.
    /** Releases the IDirectSound object (+0xe4). */
    releaseDirectSound(): any {
        const eax = this.directSound;                         // 0x41a4d6: mov eax, [ebx+0xe4]
        const eax_2 = eax.release();                 // 0x41a4dc..0x41a4df: push eax; mov eax, [eax]; call [eax+0x8] (IUnknown::Release)
        this.directSound = 0;                                 // 0x41a4e2: mov dword [ebx+0xe4], 0
        return eax_2;                                       // 0x41a4ee: ret (eax = Release result)
    }

    // Port of sub_41a4f0 — PseudoC-result/sub_41a4f0.c; ghidra fcn.0041a4f0.c; disasm 0x41a4f0
    // thiscall (this), plain ret. DirectSound init: WAVEFORMATEX 0x4a0f78 (PCM, 2 ch, 22050 Hz, 16 bit), primary
    // buffer DSBUFFERDESC 0x4a0f90 → IDirectSoundBuffer* 0x4a0f8c, then sub_41d255(0) loads the sound slots.
    // Every return leaves eax from the last call (callers 0x41b770/0x41bb23/0x41bc2f ignore it).
    /** Creates the DirectSound primary buffer (22050 Hz stereo 16-bit) and loads sound slots. */
    initDirectSound(): any {
        memset(G.data_4a0f78, 0, 0x12);                 // 0x41a4f7..0x41a501: push 0x12; push 0; push 0x4a0f78; call memset
        G.data_4a0f78.field_0x0 = 1;                        // 0x41a506: mov word [0x4a0f78], 1 (wFormatTag = PCM)
        G.data_4a0f78.field_0x2 = 2;                        // 0x41a50f: mov word [0x4a0f7a], 2 (nChannels)
        G.data_4a0f78.field_0x4 = 0x5622;                   // 0x41a518: mov dword [0x4a0f7c], 0x5622 (nSamplesPerSec)
        const eax = 4;                                      // 0x41a522: mov eax, 4
        G.data_4a0f78.field_0xc = eax & 0xffff;             // 0x41a527: mov word [0x4a0f84], ax (nBlockAlign)
        // 0x41a52d..0x41a537: movzx ecx, ax; imul ecx, dword [0x4a0f7c]; mov [0x4a0f80], ecx (nAvgBytesPerSec)
        G.data_4a0f78.field_0x8 = Math.imul(eax & 0xffff, G.data_4a0f78.field_0x4) >>> 0;
        G.data_4a0f78.field_0xe = 0x10;                     // 0x41a53d: mov word [0x4a0f86], 0x10 (wBitsPerSample)
        // 0x41a546..0x41a550: push 0x14; push 0; push 0x4a0f8c; call memset. The 0x14 bytes span the IDirectSoundBuffer*
        // global 0x4a0f8c (4 bytes) and DSBUFFERDESC 0x4a0f90 +0x0..+0xf (_globals.md 0x4a0f8c note). G holds them as two
        // globals (data_4a0f8c scalar, data_4a0f90 struct), so the one memset is applied to both parts.
        // Equivalent split: 0x14 = 4 (0x4a0f8c, NULL pointer) + 0x10 (0x4a0f90 +0x0..+0xf); both parts end up zero, and
        // +0x10 (lpwfxFormat, 0x4a0fa0) lies outside the range in both forms.
        G.data_4a0f8c = 0;
        memset(G.data_4a0f90, 0, 0x10);
        G.data_4a0f90.field_0x0 = 0x14;                     // 0x41a555: mov dword [0x4a0f90], 0x14 (dwSize)
        G.data_4a0f90.field_0x4 = 1;                        // 0x41a55f: mov dword [0x4a0f94], 1 (DSBCAPS_PRIMARYBUFFER)
        G.data_4a0f90.field_0x8 = 0;                        // 0x41a569: mov dword [0x4a0f98], 0 (dwBufferBytes)
        const eax_2 = 0;                                    // 0x41a573: xor eax, eax
        G.data_4a0f90.field_0x10 = eax_2;                   // 0x41a575: mov [0x4a0fa0], eax (lpwfxFormat = NULL)
        // 0x41a57a: add esp, 0x18 (both memsets)
        // 0x41a57d..0x41a589: push eax; lea ecx, [ebx+0xe4]; push ecx; push eax; call 0x472b66 (thunk → DirectSoundCreate)
        let eax_3: any = DirectSoundCreate(eax_2, ref(this, 'field_0xe4'), eax_2);
        if (eax_3 !== 0) {                                  // 0x41a58e..0x41a590: test eax, eax; jne 0x41a5fe
            return eax_3;                                   // 0x41a5fe..0x41a602: ret (eax = DirectSoundCreate result)
        }
        // 0x41a592..0x41a5a2: push 2; push [0x477998]; mov eax, [ebp-4]; mov ecx, [eax]; push ecx; mov ecx, [ecx];
        // call [ecx+0x18] — IDirectSound::SetCooperativeLevel(hwnd, DSSCL_PRIORITY = 2)
        const ds = this.directSound;
        if (ds.setCooperativeLevel(G.data_477998, 2) !== 0) {  // 0x41a5a5..0x41a5a7: test eax, eax; jne 0x41a631
            return appendErrorLog(0x478c47, 0x501);             // 0x41a631..0x41a647: "Direct sound cooperation level setting failed!" (eax kept)
        }
        // 0x41a5ad..0x41a5c2: push 0; push 0x4a0f8c; push 0x4a0f90; mov eax, [ebp-4]; mov eax, [eax]; push eax;
        // mov eax, [eax]; call [eax+0xc] — IDirectSound::CreateSoundBuffer(&dsbd, &data_4a0f8c, NULL)
        const ds_2 = this.directSound;
        if (ds_2.createSoundBuffer(G.data_4a0f90, ref(G, 'data_4a0f8c'), 0) !== 0) { // 0x41a5c5..0x41a5c7: jne 0x41a61a
            return appendErrorLog(0x478c1b, 0x4fa);             // 0x41a61a..0x41a630: "Couldn't create DirectSound primary buffer." (eax kept)
        }
        // 0x41a5c9..0x41a5dc: push 0x4a0f78; push [0x4a0f8c]; mov eax, [0x4a0f8c]; mov eax, [eax]; call [eax+0x38]
        // IDirectSoundBuffer::SetFormat(&wfx)
        const buf = G.data_4a0f8c;
        if (buf.setFormat(G.data_4a0f78) !== 0) {   // 0x41a5df..0x41a5e1: test eax, eax; jne 0x41a603
            return appendErrorLog(0x478bf7, 0x4f5);             // 0x41a603..0x41a619: "Couldn't set correct output format." (eax kept)
        }
        this.loadSoundSlots(0);                                 // 0x41a5e3..0x41a5e7: push 0; mov ecx, ebx; call 0x41d255 (returns none)
        // 0x41a5ec..0x41a5fb: push 0; push [0x4a0f8c]; mov eax, [0x4a0f8c]; mov eax, [eax]; call [eax+0x3c]
        // IDirectSoundBuffer::SetVolume(0)
        const buf_2 = G.data_4a0f8c;
        eax_3 = buf_2.setVolume(0);
        return eax_3;                                       // 0x41a5fe..0x41a602: ret (eax = SetVolume result)
    }

    // Port of sub_41a7d6 — no PseudoC-result/sub_41a7d6.c (jump-reached fragments merged); ghidra fcn.0041a7d6.c;
    // disasm 0x41a7d6
    // thiscall (this, s0 = hwnd, s1, s2), ret 0xc. Passes (s1, s2) to the menu object +0x24 (sub_4092a4) and acts on
    // its choice 1..5 through jump table 0x478cfc. The only caller (sub_41adb0 @0x41b842) ignores eax; every return
    // below keeps the eax of the original path.
    /** Forwards a click to the main menu and opens the chosen screen (licence, net, prefs...). */
    handleMainMenuClick(hwnd: any, x: any, y: any): any {
        // 0x41a7e0..0x41a7e9: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [esi+0x24]; call 0x4092a4
        let eax: any = this.mainMenu.handleClick(x, y);
        let ebx: any = (eax - 1) | 0;                            // 0x41a7ee..0x41a7f0: mov ebx, eax; sub ebx, 1
        if (ugt(ebx, 4)) {                                  // 0x41a7f3..0x41a7f6: cmp ebx, 4; ja 0x41ab09 (unsigned)
            return eax;                                     // 0x41ab09..0x41ab0e: ret 0xc
        }
        // 0x41a7fc: jmp [4*ebx + 0x478cfc]; table 0x478cfc = {0x41a96c, 0x41a803, 0x41a9db, 0x41aa47, 0x41aabb}
        switch (ebx) {
        case 1: {                                           // → 0x41a803
            // 0x41a803..0x41a815: push 0x478c9b "r"; push 0x478c90 "LCData.bin"; call 0x46af58 (fopen); add esp, 8; mov ebx, eax
            ebx = fopen(0x478c90, 0x478c9b);
            if (ebx === 0) {                                // 0x41a817..0x41a819: test ebx, ebx; jne 0x41a8ae
                ebx = crtOperatorNew(0x228);                    // 0x41a81f..0x41a82c: push 0x228; call operator new; add esp, 4; mov ebx, eax
                if (ebx) {                                  // 0x41a82e..0x41a830: test ebx, ebx; je 0x41a83b
                    zeroInit(ebx, 'CLicenceScreen');        // decision X2: new memory is zero-filled (ctor sub_45c600 = CLicenceScreen)
                    ebx = ebx.initLicenceScreen();                  // 0x41a832..0x41a839: mov ecx, ebx; call 0x45c600; mov ebx, eax
                }
                this.licenceScreen = ebx;                     // 0x41a83b: mov [esi+0xe8b4], ebx
                this.clearScreen(1, 0, 0);                   // 0x41a841..0x41a849: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
                // +0x24 (C408ea0): 0x41a84e..0x41a871
                if (this.mainMenu) {                       // 0x41a84e..0x41a858: lea ecx, [esi+0x24]; mov edx, [ecx]; test edx, edx; je 0x41a86e
                    this.mainMenu.releaseSurfaces();             // 0x41a85a..0x41a85c: mov ecx, edx; call 0x408ef5
                    crtOperatorDelete(this.mainMenu);             // 0x41a861..0x41a86b: push dword [ecx]; call operator delete; add esp, 4
                }
                this.mainMenu = 0;                         // 0x41a86e..0x41a871: mov dword [ecx], 0
                const ecx = this.licenceScreen;               // 0x41a877: mov ecx, [esi+0xe8b4]
                if (!ecx) {                                 // 0x41a87d..0x41a87f: test ecx, ecx; je 0x41ab11
                    // 0x41ab11..0x41ab28: push 0x576; push 0x478cc2; call 0x437280; add esp, 8; ret 0xc
                    return appendErrorLog(0x478cc2, 0x576);     // "Out of memory while allocation memory to licence input!" (eax kept)
                }
                eax = ecx.setupLicenceScreen(this.directDraw);       // 0x41a885..0x41a887: push dword [esi]; call 0x45c920
                if (eax !== 0) {                            // 0x41a88c..0x41a88e: test eax, eax; jne 0x41ab09
                    return eax;                             // 0x41ab09: ret 0xc
                }
                // 0x41a894..0x41a8ab: push 0x57b; push 0x478c9d; call 0x437280; add esp, 8; ret 0xc
                return appendErrorLog(0x478c9d, 0x57b);         // "Licence input initialization failed!" (eax kept)
            }
            fclose(ebx);                                // 0x41a8ae..0x41a8b4: push ebx; call 0x46ae64 (fclose); add esp, 4
            let skipToPost: any = false;                         // paths that jump to 0x41aaaa
            if (this.listCommunication === 0) {                     // 0x41a8b7..0x41a8bb: cmp dword [esi+0x64], 0; jne 0x41a8f8
                ebx = crtOperatorNew(0x194);                    // 0x41a8bd..0x41a8ca: push 0x194; call operator new; add esp, 4; mov ebx, eax
                if (ebx) {                                  // 0x41a8cc..0x41a8ce: test ebx, ebx; je 0x41a8de
                    zeroInit(ebx, 'CCListCommunication');   // decision X2: new memory is zero-filled (ctor sub_440001 = CCListCommunication)
                    ebx = ebx.initListCommunication(0x31de);          // 0x41a8d0..0x41a8dc: push 0x31de; mov ecx, ebx; call 0x440001; mov ebx, eax
                }
                this.listCommunication = ebx;                       // 0x41a8de: mov [esi+0x64], ebx
                if (!ebx) {                                 // 0x41a8e1..0x41a8e3: test ebx, ebx; je 0x41aaaa
                    skipToPost = true;
                } else {
                    eax = ebx.start();                  // 0x41a8e9..0x41a8eb: mov ecx, ebx; call 0x440c90
                    if (eax !== 0) {                        // 0x41a8f0..0x41a8f2: test eax, eax; jne 0x41aaaa
                        skipToPost = true;
                    }
                }
            }
            if (!skipToPost) {
                ebx = crtOperatorNew(0x2dc);                    // 0x41a8f8..0x41a905: push 0x2dc; call operator new; add esp, 4; mov ebx, eax
                if (ebx) {                                  // 0x41a907..0x41a909: test ebx, ebx; je 0x41a914
                    zeroInit(ebx, 'CStartNetScreen');       // decision X2: new memory is zero-filled (ctor sub_433db0 = CStartNetScreen)
                    ebx = ebx.initStartNetScreen();                  // 0x41a90b..0x41a912: mov ecx, ebx; call 0x433db0; mov ebx, eax
                }
                this.startNetScreen = ebx;                       // 0x41a914: mov [esi+0x38], ebx
                this.clearScreen(1, 0, 0);                   // 0x41a917..0x41a91f: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
                // +0x24 (C408ea0): 0x41a924..0x41a947
                if (this.mainMenu) {                       // 0x41a924..0x41a92e: lea ecx, [esi+0x24]; mov edx, [ecx]; test; je 0x41a944
                    this.mainMenu.releaseSurfaces();             // 0x41a930..0x41a932: mov ecx, edx; call 0x408ef5
                    crtOperatorDelete(this.mainMenu);             // 0x41a937..0x41a941: push dword [ecx]; call operator delete; add esp, 4
                }
                this.mainMenu = 0;                         // 0x41a944..0x41a947: mov dword [ecx], 0
                const ecx = this.startNetScreen;                 // 0x41a94d: mov ecx, [esi+0x38]
                if (ecx) {                                  // 0x41a950..0x41a952: test ecx, ecx; je 0x41aaaa
                    eax = prepareStartNetScreen(ecx, this.directDraw);   // 0x41a958..0x41a95a: push dword [esi]; call 0x434340
                    if (eax !== 0) {                        // 0x41a95f..0x41a961: test eax, eax; jne 0x41ab09
                        return eax;                         // 0x41ab09: ret 0xc
                    }
                }
                // 0x41a967: jmp 0x41aaaa
            }
            break;                                          // → 0x41aaaa
        }
        case 0: {                                           // → 0x41a96c
            // +0x24 (C408ea0): 0x41a96c..0x41a991
            if (this.mainMenu) {                           // 0x41a96c..0x41a976: lea ecx, [esi+0x24]; mov edx, [ecx]; test; je 0x41a98c
                this.mainMenu.releaseSurfaces();                 // 0x41a978..0x41a97a: mov ecx, edx; call 0x408ef5
                crtOperatorDelete(this.mainMenu);                 // 0x41a97f..0x41a989: push dword [ecx]; call operator delete; add esp, 4
            }
            const ecx = 0;                                  // 0x41a98c: xor ecx, ecx
            this.mainMenu = ecx;                           // 0x41a98e..0x41a991: mov edx, [ebp-0x20]; mov [edx], ecx
            this.clearScreen(1, ecx, ecx);                   // 0x41a993..0x41a999: push ecx; push ecx; push 1; mov ecx, esi; call 0x419c00
            ebx = crtOperatorNew(0xc8);                         // 0x41a99e..0x41a9ab: push 0xc8; call operator new; add esp, 4; mov ebx, eax
            if (ebx) {                                      // 0x41a9ad..0x41a9af: test ebx, ebx; je 0x41a9ba
                zeroInit(ebx, 'C4644a1');                   // decision X2: new memory is zero-filled (ctor sub_4644a1 = C4644a1)
                ebx = ebx.initScenarioScreen();                      // 0x41a9b1..0x41a9b8: mov ecx, ebx; call 0x4644a1; mov ebx, eax
            }
            this.scenarioScreen = ebx;                           // 0x41a9ba: mov [esi+0x40], ebx
            if (ebx) {                                      // 0x41a9bd..0x41a9bf: test ebx, ebx; je 0x41aaaa
                eax = ebx.openScenarioScreen(this.directDraw);       // 0x41a9c5..0x41a9c9: push dword [esi]; mov ecx, ebx; call 0x4648c5
                if (eax !== 0) {                            // 0x41a9ce..0x41a9d0: test eax, eax; jne 0x41ab09
                    return eax;                             // 0x41ab09: ret 0xc
                }
            }
            // 0x41a9d6: jmp 0x41aaaa
            break;
        }
        case 2: {                                           // → 0x41a9db
            this.clearScreen(1, 0, 0);                       // 0x41a9db..0x41a9e3: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
            // +0x24 (C408ea0): 0x41a9e8..0x41aa0b
            if (this.mainMenu) {                           // 0x41a9e8..0x41a9f2: lea ecx, [esi+0x24]; mov edx, [ecx]; test; je 0x41aa08
                this.mainMenu.releaseSurfaces();                 // 0x41a9f4..0x41a9f6: mov ecx, edx; call 0x408ef5
                crtOperatorDelete(this.mainMenu);                 // 0x41a9fb..0x41aa05: push dword [ecx]; call operator delete; add esp, 4
            }
            this.mainMenu = 0;                             // 0x41aa08..0x41aa0b: mov dword [ecx], 0
            ebx = crtOperatorNew(0x288);                        // 0x41aa11..0x41aa1e: push 0x288; call operator new; add esp, 4; mov ebx, eax
            if (ebx) {                                      // 0x41aa20..0x41aa22: test ebx, ebx; je 0x41aa2d
                zeroInit(ebx, 'CPreferencesScreen');        // decision X2: new memory is zero-filled (ctor sub_432ee0 = CPreferencesScreen)
                ebx = ebx.initPreferencesScreen();                      // 0x41aa24..0x41aa2b: mov ecx, ebx; call 0x432ee0; mov ebx, eax
            }
            this.preferencesScreen = ebx;                           // 0x41aa2d: mov [esi+0x2c], ebx
            if (ebx) {                                      // 0x41aa30..0x41aa32: test ebx, ebx; je 0x41aaaa
                eax = ebx.openScreen(this.directDraw);       // 0x41aa34..0x41aa38: push dword [esi]; mov ecx, ebx; call 0x4332f0
                if (eax !== 0) {                            // 0x41aa3d..0x41aa3f: test eax, eax; jne 0x41ab09
                    return eax;                             // 0x41ab09: ret 0xc
                }
            }
            // 0x41aa45: jmp 0x41aaaa
            break;
        }
        case 3: {                                           // → 0x41aa47
            this.clearScreen(1, 0, 0);                       // 0x41aa47..0x41aa4f: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
            // +0x24 (C408ea0): 0x41aa54..0x41aa77
            if (this.mainMenu) {                           // 0x41aa54..0x41aa5e: lea ecx, [esi+0x24]; mov edx, [ecx]; test; je 0x41aa74
                this.mainMenu.releaseSurfaces();                 // 0x41aa60..0x41aa62: mov ecx, edx; call 0x408ef5
                crtOperatorDelete(this.mainMenu);                 // 0x41aa67..0x41aa71: push dword [ecx]; call operator delete; add esp, 4
            }
            this.mainMenu = 0;                             // 0x41aa74..0x41aa77: mov dword [ecx], 0
            ebx = crtOperatorNew(0x18);                         // 0x41aa7d..0x41aa87: push 0x18; call operator new; add esp, 4; mov ebx, eax
            if (ebx) {                                      // 0x41aa89..0x41aa8b: test ebx, ebx; je 0x41aa96
                zeroInit(ebx, 'C407300');                   // decision X2: new memory is zero-filled (ctor sub_407300 = C407300)
                ebx = ebx.initCreditsScreen();                      // 0x41aa8d..0x41aa94: mov ecx, ebx; call 0x407300; mov ebx, eax
            }
            this.creditsScreen = ebx;                           // 0x41aa96: mov [esi+0x28], ebx
            if (ebx) {                                      // 0x41aa99..0x41aa9b: test ebx, ebx; je 0x41aaaa
                eax = ebx.openScreen(this.directDraw);       // 0x41aa9d..0x41aaa1: push dword [esi]; mov ecx, ebx; call 0x4073f7
                if (eax !== 0) {                            // 0x41aaa6..0x41aaa8: test eax, eax; jne 0x41ab09
                    return eax;                             // 0x41ab09: ret 0xc
                }
            }
            // falls through to 0x41aaaa
            break;
        }
        case 4: {                                           // → 0x41aabb
            // +0x64 (CCListCommunication): 0x41aabb..0x41aaea
            if (this.listCommunication) {                           // 0x41aabb..0x41aac5: lea eax, [esi+0x64]; mov ecx, [eax]; test; je 0x41aaf0
                this.listCommunication.stop();                 // 0x41aac7: call 0x441e32
                if (this.listCommunication) {                       // 0x41aacc..0x41aad3: mov eax, [ebp-0x44]; mov ecx, [eax]; test; je 0x41aae7
                    this.listCommunication.destroyListCommunication();             // 0x41aad5: call 0x4400f6
                    crtOperatorDelete(this.listCommunication);             // 0x41aada..0x41aae4: push dword [eax]; call operator delete; add esp, 4
                }
                this.listCommunication = 0;                         // 0x41aae7..0x41aaea: mov dword [eax], 0
            }
            CCDAudio.prototype.stop.call(G.data_4a0e54);                      // 0x41aaf0..0x41aaf5: mov ecx, 0x4a0e54; call 0x460a91
            // 0x41aafa..0x41ab03: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
            eax = PostMessageA(hwnd, 0x10, 0, 0);
            return eax;                                     // 0x41ab09: ret 0xc
        }
        }
        // 0x41aaaa..0x41aab3: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
        eax = PostMessageA(hwnd, 0x10, 0, 0);
        return eax;                                         // 0x41aab9: jmp 0x41ab09; ret 0xc
    }

    // Port of sub_41ab30 — PseudoC-result/sub_41ab30.c; ghidra fcn.0041ab30.c; disasm 0x41ab30
    // thiscall (this, s0 = hwnd, s1, s2), ret 0xc. Passes (s1, s2) to the game screen +0x4c (sub_411f84); on result 1
    // posts WM_CLOSE to s0.
    /** Forwards a click to the game screen; posts WM_CLOSE when it returns 1. */
    handleGameScreenClick(hwnd: any, x: any, y: any): any {
        // 0x41ab37..0x41ab43: push [ebp+0x10]; push [ebp+0xc]; mov eax, [ebp-4]; mov ecx, [eax+0x4c]; call 0x411f84
        let eax: any = this.gameScreen.onLeftButtonDown(x, y);
        if (eax === 1) {                                    // 0x41ab48..0x41ab4b: cmp eax, 1; jne 0x41ab5c
            eax = PostMessageA(hwnd, 0x10, 0, 0);           // 0x41ab4d..0x41ab56: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
        }
        return eax;                                         // 0x41ab5c..0x41ab5f: ret 0xc
    }

    // Port of sub_41ab62 — PseudoC-result/sub_41ab62.c; ghidra fcn.0041ab62.c; disasm 0x41ab62
    // thiscall (this), plain ret (0x41ab72). Returns the back-buffer surface pointer +0x8.
    /** Returns the back-buffer surface (+0x8). */
    getBackBuffer(): any {
        return this.backBuffer;                             // 0x41ab69..0x41ab6c: mov eax, [ebp-4]; mov eax, [eax+0x8]
    }

    // Port of sub_41ab73 — PseudoC-result/sub_41ab73.c; ghidra fcn.0041ab73.c; disasm 0x41ab73
    // thiscall (this, s0), ret 4. Font getter: jump table 0x478d10 on s0 (0..4), default (s0 >u 4) → +0x54.
    /** Returns font handle 0..4 (+0x50..+0x60); out-of-range indices give font 1. */
    getFont(fontIndex: any): any {
        if (ugt(fontIndex, 4)) {                                  // 0x41ab7a..0x41ab7d: cmp ebx, 4; ja 0x41aba6 (unsigned)
            return this.font16;                         // 0x41aba6: mov eax, [ecx+0x54]
        }
        // 0x41ab7f: jmp [4*ebx + 0x478d10]; table 0x478d10 = {0x41ab86, 0x41aba6, 0x41ab8e, 0x41ab96, 0x41ab9e}
        switch (fontIndex) {
        case 0: return this.font14;                     // 0x41ab86: mov eax, [ecx+0x50]
        case 1: return this.font16;                     // 0x41aba6: mov eax, [ecx+0x54]
        case 2: return this.font24Bold;                     // 0x41ab8e: mov eax, [ecx+0x58]
        case 3: return this.font16Bold;                     // 0x41ab96: mov eax, [ecx+0x5c]
        case 4: return this.font28Bold;                     // 0x41ab9e: mov eax, [ecx+0x60]
        }
    }

    // Port of sub_41abb0 — PseudoC-result/sub_41abb0.c; ghidra fcn.0041abb0.c; disasm 0x41abb0
    // thiscall (this, s0 = hwnd, s1, s2), ret 0xc. Passes (s1, s2) to the net-lobby object +0x3c (sub_43db50); on
    // result 1: if a comm object exists it sends a CPacket, stops and deletes the comm object; deletes +0x3c; then
    // opens either the start-net screen (+0x38, after the comm path) or the C4644a1 screen (+0x40). Posts WM_CLOSE
    // to s0 when the new screen fails.
    /** Forwards a click to the game-end screen; on exit opens the start-net or scenario screen. */
    handleGameEndScreenClick(hwnd: any, x: any, y: any): any {
        let esi: any = 0;                                        // 0x41abba: xor esi, esi
        // 0x41abbc..0x41abc5: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [ebx+0x3c]; call 0x43db50
        let eax: any = this.gameEndScreen.handleClick(x, y);
        if (eax !== 1) {                                    // 0x41abca..0x41abcf: cmp eax, 1; je 0x41abd4; jmp 0x41ad34
            return eax;                                     // 0x41ad34..0x41ad39: ret 0xc
        }
        this.clearScreen(1, esi, esi);                       // 0x41abd4..0x41abda: push esi; push esi; push 1; mov ecx, ebx; call 0x419c00
        if (this.gameComm !== esi) {                       // 0x41abdf..0x41abe5: cmp [ebx+0xe0], esi; je 0x41ac7d
            esi = crtOperatorNew(0x10c);                        // 0x41abeb..0x41abf8: push 0x10c; call operator new; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41abfa..0x41abfc: test esi, esi; je 0x41ac07
                zeroInit(esi, 'CPacket');                   // decision X2: new memory is zero-filled (ctor sub_442b70 = CPacket)
                esi = esi.initPacket();                      // 0x41abfe..0x41ac05: mov ecx, esi; call 0x442b70; mov esi, eax
            }
            if (esi) {                                      // 0x41ac07..0x41ac09: test esi, esi; je 0x41ac4e
                // 0x41ac0b..0x41ac22: push 0; lea ecx, [ebx+0xd88c]; push ecx; lea ecx, [ebx+0xd450]; call 0x414e20;
                // push eax; mov ecx, esi; call 0x442d60
                const eax_name = this.config.getPlayerName();
                esi.writeNoticeMessage(eax_name, this.gameEndMessage, 0);
                const ecx = this.gameComm;                 // 0x41ac28: mov ecx, [ebx+0xe0]
                eax = ecx.sendPacket(esi);           // 0x41ac27..0x41ac30: push esi; mov edx, [ecx]; call [edx+0x28]
                if (eax === 0 && esi) {                     // 0x41ac33..0x41ac39: test eax, eax; jne 0x41ac43; test esi, esi; je 0x41ac43
                    esi.destroy(1);                // 0x41ac3b..0x41ac41: push 1; mov ecx, esi; mov edx, [esi]; call [edx]
                }
                Sleep(0x1f4);                               // 0x41ac43..0x41ac48: push 0x1f4; call [0x401f14]
            }
            // 0x41ac4e..0x41ac5b: lea ecx, [ebx+0xe0]; mov [ebp-0xc], ecx; mov ecx, [ecx]; mov edx, [ecx]; call [edx+0x24]
            const ecx_2 = this.gameComm;
            ecx_2.stop();
            const edx = this.gameComm;                     // 0x41ac5e..0x41ac61: mov ecx, [ebp-0xc]; mov edx, [ecx]
            if (edx) {                                      // 0x41ac63..0x41ac65: test edx, edx; je 0x41ac6f
                edx.destroy(1);                    // 0x41ac67..0x41ac6d: push 1; mov ecx, edx; mov edx, [ecx]; call [edx]
            }
            this.gameComm = 0;                             // 0x41ac6f..0x41ac72: mov dword [ecx], 0
            esi = 1;                                        // 0x41ac78: mov esi, 1
        }
        // +0x3c (C43c7f0): 0x41ac7d..0x41aca0
        if (this.gameEndScreen) {                               // 0x41ac7d..0x41ac87: lea ecx, [ebx+0x3c]; mov edx, [ecx]; test; je 0x41ac9d
            this.gameEndScreen.destroyGameEndScreen();                     // 0x41ac89..0x41ac8b: mov ecx, edx; call 0x43c891
            crtOperatorDelete(this.gameEndScreen);                     // 0x41ac90..0x41ac9a: push dword [ecx]; call operator delete; add esp, 4
        }
        this.gameEndScreen = 0;                                 // 0x41ac9d..0x41aca0: mov dword [ecx], 0
        if (esi === 0) {                                    // 0x41aca6..0x41aca8: test esi, esi; je 0x41ad3c
            esi = crtOperatorNew(0xc8);                         // 0x41ad3c..0x41ad49: push 0xc8; call operator new; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41ad4b..0x41ad4d: test esi, esi; je 0x41ad58
                zeroInit(esi, 'C4644a1');                   // decision X2: new memory is zero-filled (ctor sub_4644a1 = C4644a1)
                esi = esi.initScenarioScreen();                      // 0x41ad4f..0x41ad56: mov ecx, esi; call 0x4644a1; mov esi, eax
            }
            this.scenarioScreen = esi;                           // 0x41ad58: mov [ebx+0x40], esi
            this.clearScreen(1, 0, 0);                       // 0x41ad5b..0x41ad63: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
            const ecx = this.scenarioScreen;                     // 0x41ad68: mov ecx, [ebx+0x40]
            if (ecx) {                                      // 0x41ad6b..0x41ad6d: test ecx, ecx; je 0x41ad7a
                eax = ecx.openScenarioScreen(this.directDraw);       // 0x41ad6f..0x41ad71: push dword [ebx]; call 0x4648c5
                if (eax !== 0) {                            // 0x41ad76..0x41ad78: test eax, eax; jne 0x41ad34
                    return eax;                             // 0x41ad34: ret 0xc
                }
            }
            eax = PostMessageA(hwnd, 0x10, 0, 0);           // 0x41ad7a..0x41ad83: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
            return eax;                                     // 0x41ad89..0x41ad8e: ret 0xc
        }
        let skipToPost: any = false;                             // paths that jump to 0x41ad25
        if (this.listCommunication === 0) {                         // 0x41acae..0x41acb2: cmp dword [ebx+0x64], 0; jne 0x41ace7
            esi = crtOperatorNew(0x194);                        // 0x41acb4..0x41acc1: push 0x194; call operator new; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41acc3..0x41acc5: test esi, esi; je 0x41acd5
                zeroInit(esi, 'CCListCommunication');       // decision X2: new memory is zero-filled (ctor sub_440001 = CCListCommunication)
                esi = esi.initListCommunication(0x31de);              // 0x41acc7..0x41acd3: push 0x31de; mov ecx, esi; call 0x440001; mov esi, eax
            }
            this.listCommunication = esi;                           // 0x41acd5: mov [ebx+0x64], esi
            if (!esi) {                                     // 0x41acd8..0x41acda: test esi, esi; je 0x41ad25
                skipToPost = true;
            } else {
                eax = esi.start();                      // 0x41acdc..0x41acde: mov ecx, esi; call 0x440c90
                if (eax !== 0) {                            // 0x41ace3..0x41ace5: test eax, eax; jne 0x41ad25
                    skipToPost = true;
                }
            }
        }
        if (!skipToPost) {
            esi = crtOperatorNew(0x2dc);                        // 0x41ace7..0x41acf4: push 0x2dc; call operator new; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41acf6..0x41acf8: test esi, esi; je 0x41ad03
                zeroInit(esi, 'CStartNetScreen');           // decision X2: new memory is zero-filled (ctor sub_433db0 = CStartNetScreen)
                esi = esi.initStartNetScreen();                      // 0x41acfa..0x41ad01: mov ecx, esi; call 0x433db0; mov esi, eax
            }
            this.startNetScreen = esi;                           // 0x41ad03: mov [ebx+0x38], esi
            this.clearScreen(1, 0, 0);                       // 0x41ad06..0x41ad0e: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
            const ecx = this.startNetScreen;                     // 0x41ad13: mov ecx, [ebx+0x38]
            if (ecx) {                                      // 0x41ad16..0x41ad18: test ecx, ecx; je 0x41ad25
                eax = prepareStartNetScreen(ecx, this.directDraw);       // 0x41ad1a..0x41ad1c: push dword [ebx]; call 0x434340
                if (eax !== 0) {                            // 0x41ad21..0x41ad23: test eax, eax; jne 0x41ad34
                    return eax;                             // 0x41ad34: ret 0xc
                }
            }
        }
        eax = PostMessageA(hwnd, 0x10, 0, 0);               // 0x41ad25..0x41ad2e: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
        return eax;                                         // 0x41ad34..0x41ad39: ret 0xc
    }

    // Port of sub_41ad91 — PseudoC-result/sub_41ad91.c; ghidra fcn.0041ad91.c; disasm 0x41ad91
    // thiscall (this, s0), ret 4. Lookup in the embedded object list +0x10824 (sub_444a21).
    /** Looks up an entry by id in the embedded player list (+0x10824). */
    findPlayerById(playerId: any): any {
        // 0x41ad98..0x41ada4: push [ebp+8]; mov ecx, [ebp-4]; add ecx, 0x10824; call 0x444a21
        return this.playerList.findItemById(playerId);       // eax = result of sub_444a21, not changed afterwards
    }

    // Port of sub_41adb0 — PseudoC-result/sub_41adb0.c; ghidra fcn.0041adb0.c; disasm 0x41adb0
    // thiscall (this = app, s0 = hWnd, s1 = msg, s2 = wParam, s3 = lParam), ret 0x10 (0x41aeab / 0x41bbbf).
    /** Main window procedure: timer ticks, input, screen dispatch and app messages. */
    windowProc(hwnd: any, msg: any, wParam: any, lParam: any): any {
        let edi: any = wParam;                                       // 0x41adbe: mov edi, [ebp+0x10]
        let ebx: any = 0;                                        // 0x41adc1: xor ebx, ebx
        let var_130: any = 0;                                    // 0x41adc3: mov [ebp-0x130], ebx
        let var_128: any = 0;                                    // [ebp-0x128]
        let var_12c: any = 0;                                    // [ebp-0x12c]
        let eax: any = 0;
        // [ebp+0x16] dword: low 16 bits = hi16(lParam) (bytes 2..3 of s3). UNVERIFIED: its high 16 bits come from the
        // caller's stack above the 4 argument slots (_abi.json notes "reads stack beyond ret 16 area"); that value
        // cannot be reproduced, 0 is used. The callees read only the low word of that slot (e.g. sub_41ab30,
        // sub_413350 @0x41335b `mov di, word [ebp+8]`, sub_4480c1 @0x4480cd, sub_435f75 @0x435f81).
        const s3hi = hi16u(lParam);

        // Shared tail blocks (targets of several jumps in the original); each is followed by `break dflt`.
        // 0x41b063: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA; jmp 0x41bba9
        const loc_41b063 = () => {
            PostMessageA(hwnd, 0x10, 0, 0);
        };
        // 0x41be41: push 0; push 0; push 0x10; push [0x477998]; call [0x401fb8] PostMessageA; jmp 0x41bba9
        const loc_41be41 = () => {
            PostMessageA(G.data_477998, 0x10, 0, 0);
        };
        // 0x41bb74: CD track from the config, then sub_41d670(app, 0xa, 0); jmp 0x41bba9 (ebx = 0 on every path here)
        const loc_41bb74 = () => {
            const r = this.config.getMusicVolume();         // 0x41bb74..0x41bb7a: lea ecx, [esi+0xd450]; call 0x41ef50
            G.data_4a0e54.setMusicLevel(r);                   // 0x41bb7f..0x41bb85: push eax; mov ecx, 0x4a0e54; call 0x460a44
            this.playSound(0xa, ebx);                      // 0x41bb8a..0x41bb8f: push ebx; push 0xa; mov ecx, esi; call 0x41d670
        };
        // 0x41b174: tail of the WM_TIMER handler; falls into 0x41b18a
        const loc_41b174 = () => {
            const c = this.infoWindow;                     // 0x41b174: mov ecx, [esi+0xd884]
            if (c) {                                        // 0x41b17a..0x41b17c: test ecx, ecx; je 0x41b183
                c.drawInfoWindow();                              // 0x41b17e: call 0x447cb0
            }
            this.flipPrimarySurface();                                // 0x41b183..0x41b185: mov ecx, esi; call 0x41ea50
            this.retuneFrameTimer();                                // 0x41b18a..0x41b18c: mov ecx, esi; call 0x4198a0
        };
        // 0x41b349: push [esi+0x107d4]; mov ecx, 0x4a0e54; call 0x460a44; jmp 0x41bba9
        const loc_41b349 = () => {
            G.data_4a0e54.setMusicLevel(this.musicVolume);
        };
        // 0x41bcaf: apply +0x107d0 to every CSoundSlot of the array at +0xe8 (stride 0x108), until &this+0xd450
        const loc_41bcaf = () => {
            // 0x41bcaf..0x41bcc7: [ebp-0x110] = &esi[0x107d0]; ebx = &esi[0xe8]; [ebp-0x10c] = &esi[0xd450]
            let i: any = 0;                                      // ebx = element 0 of esi.field_0xe8
            for (;;) {
                // 0x41bccd..0x41bcd7: mov ecx, [ebp-0x110]; push [ecx]; mov ecx, ebx; call 0x4089a0
                this.soundSlots[i].setVolumeLevel(this.soundVolume);
                i = i + 1;                                  // 0x41bcdc: add ebx, 0x108
                // 0x41bce2..0x41bcea: mov ecx, [ebp-0x10c]; cmp ecx, ebx; jbe 0x41bba9 (0xd450 <= 0xe8 + i*0x108, unsigned)
                if (ule(0xd450, 0xe8 + Math.imul(i, 0x108))) {
                    break;
                }
            }                                               // 0x41bcf0: jmp 0x41bccd
        };
        // 0x41bbfd..0x41bc7e (WM_KEYDOWN while +0x44 is set) and 0x41bb54..0x41bb6e (msg 0x4c8): new C408ea0 at +0x24
        // then 0x41bb74; on failure 0x41bc71 (PostMessageA WM_CLOSE) first.
        const newMenu408ea0 = () => {
            let p: any = crtOperatorNew(0x40);                       // push 0x40; call 0x46a378 (operator new)
            // test eax, eax; mov [ebp-0x120 / -0x114], eax; je
            if (p) {
                zeroInit(p, 'C408ea0');                     // decision X2: new memory is zero-filled
                p = p.initMainMenu();                          // mov ecx, eax; call 0x408ea0; mov [ebp-0x120 / -0x114], eax
            }
            this.mainMenu = p;                             // mov ecx, [ebp-0x120 / -0x114]; mov [esi+0x24], ecx
            // test ecx, ecx; je 0x41bc71; push [esi]; call 0x408f60; test eax, eax; je/jne
            if (p && p.openScreen(this.directDraw) !== 0) {
                loc_41bb74();
                return;
            }
            // 0x41bc71..0x41bc78: push ebx; push ebx; push 0x10; push [ebp+8]; call [0x401fb8] PostMessageA
            PostMessageA(hwnd, 0x10, ebx, ebx);
            loc_41bb74();                                   // 0x41bc7e: jmp 0x41bb74
        };
        // 0x41be0a..0x41be53 (and 0x41c20c..0x41c244): new CStartNetScreen at +0x38; failure → 0x41be41
        const newScreen433db0 = () => {
            let p: any = crtOperatorNew(0x2dc);                      // 0x41be0a..0x41be17: push 0x2dc; call 0x46a378; mov ebx, eax
            if (p) {                                        // 0x41be19..0x41be1b: test ebx, ebx; je 0x41be26
                zeroInit(p, 'CStartNetScreen');             // decision X2: new memory is zero-filled
                p = p.initStartNetScreen();                          // 0x41be1d..0x41be24: mov ecx, ebx; call 0x433db0; mov ebx, eax
            }
            ebx = p;
            this.startNetScreen = p;                             // 0x41be26: mov [esi+0x38], ebx
            // 0x41be2c..0x41be3b: test ebx; je 0x41be41; push [esi]; mov ecx, ebx; call 0x434340; test eax; jne 0x41bba9
            if (p && prepareStartNetScreen(p, this.directDraw) !== 0) {
                return;
            }
            loc_41be41();                                   // 0x41be41..0x41be53
        };

        dflt: {
            // 0x41adc9..0x41ae69: mov eax, [ebp+0xc]; cmp/je chain on msg
            if (msg === 0x1c) {                              // WM_ACTIVATEAPP → 0x41ae6e
                this.isActive = edi;                        // 0x41ae6e: mov [esi+0xc], edi
                if (edi !== 0) {                            // 0x41ae71..0x41ae73: test edi, edi; jne 0x41bba9
                    break dflt;
                }
                // 0x41ae79..0x41ae80: push ebx; mov ecx, [esi+4]; push ecx; mov ecx, [ecx]; call [ecx+0x7c]
                this.primarySurface.setPalette(ebx);  // IDirectDrawSurface::SetPalette(0)
                break dflt;                                 // 0x41ae83: jmp 0x41bba9
            }
            if (msg === 0x1) {                               // WM_CREATE → 0x41bba9
                break dflt;
            }
            if (msg === 0x20) {                              // WM_SETCURSOR → 0x41ae88
                ebx = this.cursorIndex;                       // 0x41ae88: mov ebx, [esi+0x20]
                // 0x41ae8b..0x41ae90: cmp ebx, 3; ja 0x41ae97; jmp [4*ebx + 0x478da4]
                if (ugt(ebx, 3)) {
                    SetCursor(this.arrowCursor);              // 0x41ae97..0x41ae9a: push [esi+0x10]; call [0x401fbc] SetCursor
                    return 1;                               // 0x41aea0..0x41aeab: mov eax, 1; ret 0x10
                }
                switch (ebx) {                              // table 0x478da4 = [0x41ae97, 0x41bbc2, 0x41bbd0, 0x41bbde]
                    case 0:
                        SetCursor(this.arrowCursor);          // 0x41ae97..0x41ae9a: push [esi+0x10]; call [0x401fbc]
                        break;
                    case 1:
                        SetCursor(this.gotoCursor);          // 0x41bbc2..0x41bbc5: push [esi+0x14]; call [0x401fbc]
                        break;                              // 0x41bbcb: jmp 0x41aea0
                    case 2:
                        SetCursor(this.attackCursor);          // 0x41bbd0..0x41bbd3: push [esi+0x18]; call [0x401fbc]
                        break;                              // 0x41bbd9: jmp 0x41aea0
                    case 3:
                        SetCursor(this.protectCursor);          // 0x41bbde..0x41bbe1: push [esi+0x1c]; call [0x401fbc]
                        break;                              // 0x41bbe7: jmp 0x41aea0
                }
                return 1;                                   // 0x41aea0..0x41aeab: mov eax, 1; ret 0x10
            }
            if (msg === 0x113) {                             // WM_TIMER → 0x41aeae
                // 0x41aeae..0x41aeb9: lea ecx, [esi+0xd878]; cmp [ecx], ebx; mov [ebp-4], ecx; je 0x41af28
                if (this.world !== ebx) {
                    ebx = readTickCount();                     // 0x41aebb..0x41aec0: call 0x408b87; mov ebx, eax
                    // 0x41aec2..0x41aecd: push [esi+0xe894]; mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x43abd0
                    this.world.runSchedulerTick(this.schedulerStepMs);
                    var_128 = (readTickCount() - ebx) | 0;     // 0x41aed2..0x41aed9: call 0x408b87; sub eax, ebx; mov [ebp-0x128], eax
                    const ecx_e8a8 = this.lastSyncPhase;      // 0x41aedf..0x41aee5: mov ecx, [esi+0xe8a8]; push ecx
                    // 0x41aee6..0x41aef3: mov ecx, [[ebp-4]]; call 0x414ba0; movsx eax, al; pop ecx
                    eax = i8(this.world.getSyncPhase());
                    if (ecx_e8a8 !== eax) {                 // 0x41aef4..0x41aef6: cmp ecx, eax; je 0x41af1c
                        var_130 = 1;                        // 0x41aef8..0x41aefd: mov ecx, 1; mov [ebp-0x130], ecx
                        this.syncPhaseSamples = (this.syncPhaseSamples + 1) | 0;   // 0x41af03: inc dword [esi+0xe8ac]
                        // 0x41af09..0x41af16: mov ecx, [[ebp-4]]; call 0x414ba0; movsx eax, al; mov [esi+0xe8a8], eax
                        this.lastSyncPhase = i8(this.world.getSyncPhase());
                    }
                    // 0x41af1c..0x41af22: mov ecx, [ebp-0x128]; add [esi+0xe8a0], ecx
                    this.schedulerTimeSum = (this.schedulerTimeSum + var_128) | 0;
                }
                if (this.listCommunication !== 0) {                 // 0x41af28..0x41af2c: cmp dword [esi+0x64], 0; je 0x41af35
                    this.dispatchListCommPackets();                        // 0x41af2e..0x41af30: mov ecx, esi; call 0x41d8f0
                }
                if (this.gameComm !== 0) {                 // 0x41af35..0x41af3c: cmp dword [esi+0xe0], 0; je 0x41af45
                    this.processCommPackets();                        // 0x41af3e..0x41af40: mov ecx, esi; call 0x41d700
                }
                if (this.isJoinPending !== 0) {                 // 0x41af45..0x41af4c: cmp dword [esi+0xd4], 0; je 0x41af55
                    this.tryJoinByAddress();                        // 0x41af4e..0x41af50: mov ecx, esi; call 0x41c9c3
                }
                const ecx_38 = this.startNetScreen;              // 0x41af55: mov ecx, [esi+0x38]
                if (ecx_38) {                               // 0x41af58..0x41af5a: test ecx, ecx; je 0x41af69
                    ecx_38.resendPendingMessages();                     // 0x41af5c: call 0x434700
                    this.startNetScreen.updateGameConnection();             // 0x41af61..0x41af64: mov ecx, [esi+0x38]; call 0x4368a0
                }
                if (this.isActive === 0) {                  // 0x41af69..0x41af6d: cmp dword [esi+0xc], 0; je 0x41b18a
                    this.retuneFrameTimer();                        // 0x41b18a..0x41b18c: mov ecx, esi; call 0x4198a0
                    break dflt;                             // 0x41b191: jmp 0x41bba9
                }
                if (this.isInGame !== 0) {                 // 0x41af73..0x41af77: cmp dword [esi+0x48], 0; je 0x41b0f8
                    // 0x41af7d..0x41af97: cmp [esi+0xd880], 0; jne; mov ecx, [esi+0xd878]; test; je; call 0x414ba0;
                    // test al, al; jle 0x41afa3 (signed)
                    if (this.hasGameStarted === 0) {
                        const w = this.world;
                        if (w) {
                            if (i8(w.getSyncPhase()) > 0) {
                                this.hasGameStarted = 1;       // 0x41af99: mov dword [esi+0xd880], 1
                            }
                        }
                    }
                    if (this.gameScreen === 0) {             // 0x41afa3..0x41afa7: cmp dword [esi+0x4c], 0; je 0x41b174
                        loc_41b174();
                        break dflt;
                    }
                    // 0x41afad..0x41afd4: cmp [esi+0xd880], 0; je 0x41b0c0; mov ecx, [esi+0xd878]; call 0x43b340;
                    // test eax, eax; jne 0x41b0c0; cmp [esi+0xd884], 0; jne 0x41b0c0
                    if (this.hasGameStarted !== 0 && this.world.isGameOver() === 0 && this.infoWindow === 0) {
                        ebx = this.world.getStartingMoney(); // 0x41afda..0x41afe5: mov ecx, [esi+0xd878]; call 0x404c20; mov ebx, eax
                        // 0x41afe7..0x41aff0: push 1; push 9; mov ecx, 0x4a0cc0; call 0x467000
                        const str = G.data_4a0cc0.getString(9, 1);
                        // 0x41aff5..0x41b002: push eax; lea ecx, [esi+0xd88c]; push ecx; call 0x469210 (strcpy); add esp, 8
                        // UNVERIFIED: original can overflow field_0xd88c here (unbounded strcpy, decision X8)
                        strcpy(this.gameEndMessage, str);
                        if (this.gameComm !== 0) {         // 0x41b005..0x41b00c: cmp dword [esi+0xe0], 0; je 0x41b019
                            this.teardownGameSession(1);             // 0x41b00e..0x41b012: push 1; mov ecx, esi; call 0x419d00
                        } else {
                            this.teardownGameSession(0);             // 0x41b019..0x41b01d: push 0; mov ecx, esi; call 0x419d00
                        }
                        let var_124: any = crtOperatorNew(0x80);     // 0x41b022..0x41b031: push 0x80; call 0x46a378; mov [ebp-0x124], eax
                        if (var_124) {                      // 0x41b02f..0x41b037: test eax, eax; je 0x41b047
                            zeroInit(var_124, 'C43c7f0');   // decision X2: new memory is zero-filled
                            var_124 = var_124.initGameEndScreen(ebx);  // 0x41b039..0x41b041: push ebx; mov ecx, eax; call 0x43c7f0
                        }
                        this.gameEndScreen = var_124;           // 0x41b047..0x41b04d: mov ecx, [ebp-0x124]; mov [esi+0x3c], ecx
                        // 0x41b050..0x41b05d: test ecx, ecx; je 0x41b063; push [esi]; call 0x43c930; test eax, eax; jne 0x41b174
                        if (var_124 && var_124.openScreen(this.directDraw) !== 0) {
                            loc_41b174();
                            break dflt;
                        }
                        loc_41b063();
                        break dflt;                         // 0x41b072: jmp 0x41bba9
                    }
                    // 0x41b0c0
                    ebx = readTickCount();                     // 0x41b0c0..0x41b0c5: call 0x408b87; mov ebx, eax
                    // 0x41b0c7..0x41b0d0: push [ebp-0x130]; mov ecx, [esi+0x4c]; call 0x410110
                    this.gameScreen.runFrame(var_130);
                    var_128 = (readTickCount() - ebx) | 0;     // 0x41b0d5..0x41b0dc: call 0x408b87; sub eax, ebx; mov [ebp-0x128], eax
                    if (var_128 > 0) {                      // 0x41b0e2..0x41b0e4: test eax, eax; jle 0x41b174 (signed)
                        this.frameTimeSum = (this.frameTimeSum + var_128) | 0;  // 0x41b0ea: add [esi+0xe8a4], eax
                        this.frameSamples = (this.frameSamples + 1) | 0;        // 0x41b0f0: inc dword [esi+0xe8b0]
                    }
                    loc_41b174();                           // 0x41b0f6: jmp 0x41b174
                    break dflt;
                }
                // 0x41b0f8: no game running — tick the menu screens
                let c: any = this.scenarioScreen;                     // 0x41b0f8: mov ecx, [esi+0x40]
                if (c) {                                    // 0x41b0fb..0x41b0fd: test ecx, ecx; je 0x41b104
                    c.drawScenarioScreen();                          // 0x41b0ff: call 0x464ae0
                }
                c = this.licenceScreen;                       // 0x41b104: mov ecx, [esi+0xe8b4]
                if (c) {                                    // 0x41b10a..0x41b10c
                    c.drawLicenceScreen();                          // 0x41b10e: call 0x45cab2
                }
                c = this.mainMenu;                         // 0x41b113: mov ecx, [esi+0x24]
                if (c) {                                    // 0x41b116..0x41b118
                    c.drawScreen();                          // 0x41b11a: call 0x4090d0
                }
                c = this.creditsScreen;                         // 0x41b11f: mov ecx, [esi+0x28]
                if (c) {                                    // 0x41b122..0x41b124
                    c.drawScreen();                          // 0x41b126: call 0x407573
                }
                c = this.preferencesScreen;                         // 0x41b12b: mov ecx, [esi+0x2c]
                if (c) {                                    // 0x41b12e..0x41b130
                    c.drawScreen();                          // 0x41b132: call 0x4334b7
                }
                c = this.newGameScreen;                         // 0x41b137: mov ecx, [esi+0x30]
                if (c) {                                    // 0x41b13a..0x41b13c
                    c.drawScreen();                          // 0x41b13e: call 0x424c51
                }
                c = this.joinGameScreen;                         // 0x41b143: mov ecx, [esi+0x34]
                if (c) {                                    // 0x41b146..0x41b148
                    c.drawFrame();                          // 0x41b14a: call 0x417c90
                }
                c = this.videoPlayer;                         // 0x41b14f: mov ecx, [esi+0x44]
                if (c) {                                    // 0x41b152..0x41b154
                    // 0x41b156: call 0x468210 — ecx = +0x44 is loaded but sub_468210 takes no params (_abi.json [])
                    emptyProcedure();
                }
                if (this.startNetScreen !== 0) {                 // 0x41b15b..0x41b15f: cmp dword [esi+0x38], 0; je 0x41b168
                    this.pollStartNetScreen();                        // 0x41b161..0x41b163: mov ecx, esi; call 0x41e893
                }
                c = this.gameEndScreen;                         // 0x41b168: mov ecx, [esi+0x3c]
                if (c) {                                    // 0x41b16b..0x41b16d
                    c.drawScreen();                          // 0x41b16f: call 0x43ccd0
                }
                loc_41b174();
                break dflt;
            }
            if (msg === 0x102 || msg === 0x103) {             // WM_CHAR / WM_DEADCHAR → 0x41b196
                if (this.isCharTranslationOn !== ebx) {            // 0x41b196..0x41b19c: cmp [esi+0x1080c], ebx; je 0x41b1a9
                    edi = translateCharCode(edi);                  // 0x41b19e..0x41b1a6: push edi; call 0x468370; mov edi, eax; add esp, 4
                }
                const c = this.focusedWidget;                 // 0x41b1a9: mov ecx, [esi+0xd874]
                // 0x41b1af..0x41b1c3: test ecx, ecx; je 0x41b1c9; call 0x41ef90; test eax, eax; jne 0x41b1c9;
                // test byte [edi+0x49f45d], 0x20; je 0x41bbec
                // UNVERIFIED: for char codes outside the CRT ctype table the original reads past 0x49f45d (ported literally).
                if (c && c.getWidgetKind() === 0 && (ro_u8(0x49f45d + edi) & 0x20) === 0) {
                    // 0x41bbec..0x41bbf8: push [ebp+0x14]; push edi; mov ecx, [esi+0xd874]; mov edx, [ecx]; call [edx+4]
                    this.focusedWidget.handleKey(edi, lParam);
                    break dflt;                             // 0x41bbfb: jmp 0x41bba9
                }
                // 0x41b1c9
                if (edi !== 0x9) {                          // 0x41b1c9..0x41b1cc: cmp edi, 9; jne 0x41bba9
                    break dflt;
                }
                if (this.hasGameStarted === ebx) {             // 0x41b1d2..0x41b1d8: cmp [esi+0xd880], ebx; je 0x41bba9
                    break dflt;
                }
                if (this.gameScreen === ebx) {               // 0x41b1de..0x41b1e1: cmp [esi+0x4c], ebx; je 0x41bba9
                    break dflt;
                }
                // 0x41b1e7..0x41b1f6: push 0x11 (VK_CONTROL); call [0x401fd8] GetKeyState; cwde; shr eax, 0x10;
                // test ax, ax; jne 0x41bba9
                if (((i16(GetKeyState(0x11)) >>> 16) & 0xffff) !== 0) {
                    break dflt;
                }
                this.gameScreen.selectNextObject();                 // 0x41b1fc..0x41b1ff: mov ecx, [esi+0x4c]; call 0x414855
                break dflt;                                 // 0x41b204: jmp 0x41bba9
            }
            if (msg === 0x100) {                             // WM_KEYDOWN → 0x41b209
                if (this.videoPlayer !== ebx) {               // 0x41b209..0x41b20c: cmp [esi+0x44], ebx; jne 0x41bbfd
                    // 0x41bbfd..0x41bc07: lea ecx, [esi+0x44]; mov edx, [ecx]; test edx, edx; mov [ebp-0x14], ecx; je 0x41bc1d
                    const edx = this.videoPlayer;
                    if (edx) {
                        edx.destroyVideoWindow();                    // 0x41bc09..0x41bc0b: mov ecx, edx; call 0x4681f8
                        crtOperatorDelete(this.videoPlayer);         // 0x41bc10..0x41bc15: push [ecx]; call 0x46af0c (operator delete)
                    }
                    this.videoPlayer = ebx;                   // 0x41bc1d..0x41bc20: mov ecx, [ebp-0x14]; mov [ecx], ebx
                    this.clearScreen(1, ebx, ebx);           // 0x41bc22..0x41bc28: push ebx; push ebx; push 1; mov ecx, esi; call 0x419c00
                    this.initDirectSound();                        // 0x41bc2d..0x41bc2f: mov ecx, esi; call 0x41a4f0
                    newMenu408ea0();                        // 0x41bc34..0x41bc7e ([ebp-0x120])
                    break dflt;
                }
                if (edi === 0xd) {                          // 0x41b212..0x41b215: cmp edi, 0xd (VK_RETURN); jne 0x41b23d
                    let c: any = this.gameScreen;                 // 0x41b217: mov ecx, [esi+0x4c]
                    if (c) {                                // 0x41b21a..0x41b21c
                        c.toggleChatEntry(ebx);                 // 0x41b21e..0x41b21f: push ebx; call 0x40f2b7
                    }
                    c = this.startNetScreen;                     // 0x41b224: mov ecx, [esi+0x38]
                    if (c) {                                // 0x41b227..0x41b229
                        c.sendChatInput();                      // 0x41b22b: call 0x434366
                    }
                    c = this.gameEndScreen;                     // 0x41b230: mov ecx, [esi+0x3c]
                    if (c) {                                // 0x41b233..0x41b235
                        c.submitChatText(ebx);                 // 0x41b237..0x41b238: push ebx; call 0x43ca14
                    }
                }
                // 0x41b23d..0x41b260: mov ecx, [esi+0xd874]; test; je 0x41b279; call 0x41ef90; test eax; jne 0x41b279;
                // test byte [edi+0x49f45d], 0x20; jne 0x41b262; test [ebp+0x14], 0x1000000; je 0x41b279
                // UNVERIFIED: for key codes outside the CRT ctype table the original reads past 0x49f45d (ported literally).
                const c874 = this.focusedWidget;
                if (c874 && c874.getWidgetKind() === 0 &&
                    ((ro_u8(0x49f45d + edi) & 0x20) !== 0 || (lParam & 0x1000000) !== 0)) {
                    // 0x41b262..0x41b26e: push [ebp+0x14]; push edi; mov ecx, [esi+0xd874]; mov edx, [ecx]; call [edx+4]
                    eax = this.focusedWidget.handleKey(edi, lParam);
                    if (eax !== 0) {                        // 0x41b271..0x41b273: test eax, eax; jne 0x41bba9
                        break dflt;
                    }
                }
                if ((lParam & 0x1000000) !== 0) {               // 0x41b279..0x41b280: test [ebp+0x14], 0x1000000 (extended key); je 0x41b374
                    ebx = (edi - 0x21) | 0;                 // 0x41b286..0x41b288: mov ebx, edi; sub ebx, 0x21
                    if (ugt(ebx, 7)) {                      // 0x41b28b..0x41b28e: cmp ebx, 7; ja 0x41bba9
                        break dflt;
                    }
                    // 0x41b294: jmp [4*ebx + 0x478db4]; table = [0x41b2f7 x4, 0x41b29b, 0x41b2b2, 0x41b2c9, 0x41b2e0]
                    switch (ebx) {
                        case 4: {                           // 0x41b29b (VK_LEFT)
                            const c = this.gameScreen;       // 0x41b29b: mov ecx, [esi+0x4c]
                            if (c) {                        // 0x41b29e..0x41b2a0: test; je 0x41bba9
                                c.scrollViewHalfPage(3);           // 0x41b2a6..0x41b2a8: push 3; call 0x413725
                            }
                            break dflt;                     // 0x41b2ad: jmp 0x41bba9
                        }
                        case 5: {                           // 0x41b2b2 (VK_UP)
                            const c = this.gameScreen;       // 0x41b2b2: mov ecx, [esi+0x4c]
                            if (c) {                        // 0x41b2b5..0x41b2b7
                                c.scrollViewHalfPage(0);           // 0x41b2bd..0x41b2bf: push 0; call 0x413725
                            }
                            break dflt;                     // 0x41b2c4
                        }
                        case 6: {                           // 0x41b2c9 (VK_RIGHT)
                            const c = this.gameScreen;       // 0x41b2c9: mov ecx, [esi+0x4c]
                            if (c) {                        // 0x41b2cc..0x41b2ce
                                c.scrollViewHalfPage(1);           // 0x41b2d4..0x41b2d6: push 1; call 0x413725
                            }
                            break dflt;                     // 0x41b2db
                        }
                        case 7: {                           // 0x41b2e0 (VK_DOWN)
                            const c = this.gameScreen;       // 0x41b2e0: mov ecx, [esi+0x4c]
                            if (c) {                        // 0x41b2e3..0x41b2e5
                                c.scrollViewHalfPage(2);           // 0x41b2eb..0x41b2ed: push 2; call 0x413725
                            }
                            break dflt;                     // 0x41b2f2
                        }
                    }
                    // 0x41b2f7 (entries 0..3: VK_PRIOR, VK_NEXT, VK_END, VK_HOME)
                    // 0x41b2f7..0x41b306: push 0x11 (VK_CONTROL); call [0x401fd8] GetKeyState; cwde; shr eax, 0x10;
                    // test ax, ax; jne 0x41bc83
                    if (((i16(GetKeyState(0x11)) >>> 16) & 0xffff) !== 0) {
                        ebx = (edi - 0x21) | 0;             // 0x41bc83..0x41bc85: mov ebx, edi; sub ebx, 0x21
                        if (!ugt(ebx, 3)) {                 // 0x41bc88..0x41bc8b: cmp ebx, 3; ja 0x41bcaf
                            // 0x41bc8d: jmp [4*ebx + 0x478de4]; table = [0x41bc94, 0x41c1c4, 0x41c1d8, 0x41bca5]
                            switch (ebx) {
                                case 0:                     // 0x41bc94
                                    this.soundVolume = (this.soundVolume + 1) | 0;  // 0x41bc94: inc dword [esi+0x107d0]
                                    // 0x41bc9a..0x41bca3: mov ecx, [esi+0x107d0]; cmp ecx, 0xf; jle 0x41bcaf (signed)
                                    if (this.soundVolume > 0xf) {
                                        this.soundVolume = 0xf;   // 0x41bca5: mov dword [esi+0x107d0], 0xf
                                    }
                                    break;
                                case 1:                     // 0x41c1c4
                                    this.soundVolume = (this.soundVolume - 1) | 0;  // 0x41c1c4: dec dword [esi+0x107d0]
                                    // 0x41c1ca..0x41c1d2: mov ecx, [esi+0x107d0]; test ecx, ecx; jns 0x41bcaf
                                    if (this.soundVolume < 0) {
                                        this.soundVolume = 0;     // 0x41c1d8: mov dword [esi+0x107d0], 0
                                    }
                                    break;                  // 0x41c1e2: jmp 0x41bcaf
                                case 2:                     // 0x41c1d8
                                    this.soundVolume = 0;  // 0x41c1d8: mov dword [esi+0x107d0], 0
                                    break;                  // 0x41c1e2: jmp 0x41bcaf
                                case 3:                     // 0x41bca5
                                    this.soundVolume = 0xf;   // 0x41bca5: mov dword [esi+0x107d0], 0xf
                                    break;
                            }
                        }
                        loc_41bcaf();
                        break dflt;
                    }
                    // 0x41b30c..0x41b31b: push 0x10 (VK_SHIFT); call [0x401fd8] GetKeyState; cwde; shr eax, 0x10;
                    // test ax, ax; je 0x41b35e
                    if (((i16(GetKeyState(0x10)) >>> 16) & 0xffff) !== 0) {
                        ebx = (edi - 0x21) | 0;             // 0x41b31d..0x41b31f: mov ebx, edi; sub ebx, 0x21
                        if (!ugt(ebx, 3)) {                 // 0x41b322..0x41b325: cmp ebx, 3; ja 0x41b349
                            // 0x41b327: jmp [4*ebx + 0x478dd4]; table = [0x41b32e, 0x41bcf2, 0x41bd06, 0x41b33f]
                            switch (ebx) {
                                case 0:                     // 0x41b32e
                                    this.musicVolume = (this.musicVolume + 1) | 0;  // 0x41b32e: inc dword [esi+0x107d4]
                                    // 0x41b334..0x41b33d: mov ecx, [esi+0x107d4]; cmp ecx, 0xf; jle 0x41b349 (signed)
                                    if (this.musicVolume > 0xf) {
                                        this.musicVolume = 0xf;   // 0x41b33f: mov dword [esi+0x107d4], 0xf
                                    }
                                    break;
                                case 1:                     // 0x41bcf2
                                    this.musicVolume = (this.musicVolume - 1) | 0;  // 0x41bcf2: dec dword [esi+0x107d4]
                                    // 0x41bcf8..0x41bd00: mov ecx, [esi+0x107d4]; test ecx, ecx; jns 0x41b349
                                    if (this.musicVolume < 0) {
                                        this.musicVolume = 0;     // 0x41bd06: mov dword [esi+0x107d4], 0
                                    }
                                    break;                  // 0x41bd10: jmp 0x41b349
                                case 2:                     // 0x41bd06
                                    this.musicVolume = 0;  // 0x41bd06: mov dword [esi+0x107d4], 0
                                    break;                  // 0x41bd10: jmp 0x41b349
                                case 3:                     // 0x41b33f
                                    this.musicVolume = 0xf;   // 0x41b33f: mov dword [esi+0x107d4], 0xf
                                    break;
                            }
                        }
                        loc_41b349();
                        break dflt;
                    }
                    // 0x41b35e
                    const c4c = this.gameScreen;             // 0x41b35e: mov ecx, [esi+0x4c]
                    if (c4c) {                              // 0x41b361..0x41b363: test; je 0x41bba9
                        c4c.zoomViewByKey(edi);               // 0x41b369..0x41b36a: push edi; call 0x4138a6
                    }
                    break dflt;                             // 0x41b36f: jmp 0x41bba9
                }
                // 0x41b374: mov eax, edi; cmp/je chain on the virtual-key code
                if (edi === 0x1b) {                         // VK_ESCAPE → 0x41b3ee
                    if (this.mainMenu !== ebx) {           // 0x41b3ee..0x41b3f1: cmp [esi+0x24], ebx; je 0x41b400
                        PostMessageA(hwnd, 0x10, ebx, ebx);   // 0x41b3f3..0x41b3fa: push ebx; push ebx; push 0x10; push [ebp+8]; call [0x401fb8]
                    }
                    let c: any = this.gameScreen;                 // 0x41b400: mov ecx, [esi+0x4c]
                    if (c) {                                // 0x41b403..0x41b405
                        c.toggleChatEntry(1);                   // 0x41b407..0x41b409: push 1; call 0x40f2b7
                    }
                    c = this.gameEndScreen;                     // 0x41b40e: mov ecx, [esi+0x3c]
                    if (c) {                                // 0x41b411..0x41b413
                        c.submitChatText(1);                   // 0x41b415..0x41b417: push 1; call 0x43ca14
                    }
                    c = this.newGameScreen;                     // 0x41b41c: mov ecx, [esi+0x30]
                    if (c) {                                // 0x41b41f..0x41b421
                        c.clearFocusedTextInput();                      // 0x41b423: call 0x4249a0
                    }
                    c = this.joinGameScreen;                     // 0x41b428: mov ecx, [esi+0x34]
                    if (c) {                                // 0x41b42b..0x41b42d
                        c.clearFocusedChatInput();                      // 0x41b42f: call 0x417ae6
                    }
                    c = this.startNetScreen;                     // 0x41b434: mov ecx, [esi+0x38]
                    if (c) {                                // 0x41b437..0x41b439: test; je 0x41bba9
                        c.clearChatInput();                      // 0x41b43f: call 0x434420
                    }
                    break dflt;                             // 0x41b444: jmp 0x41bba9
                }
                if (edi >= 0x70 && edi <= 0x77) {           // VK_F1..VK_F8 → 0x41b449 .. 0x41b658 (eight identical blocks)
                    // k = 0..7 is the immediate each block pushes (0x41b476 push 0, 0x41b4d3 push 1, 0x41b51a push 2,
                    // 0x41b561 push 3, 0x41b5a8 push 4, 0x41b5ef push 5, 0x41b636 push 6, 0x41b67d push 7)
                    const k = (edi - 0x70) | 0;
                    if (this.isInGame === ebx) {           // e.g. 0x41b449..0x41b44c: cmp [esi+0x48], ebx; je 0x41bba9
                        break dflt;
                    }
                    if (this.world === ebx) {         // e.g. 0x41b452..0x41b458: cmp [esi+0xd878], ebx; je 0x41bba9
                        break dflt;
                    }
                    if (k === 0 && this.gameComm === ebx) {   // VK_F1 only: 0x41b45e..0x41b464: cmp [esi+0xe0], ebx; je 0x41b498
                        const c = this.gameScreen;           // 0x41b498: mov ecx, [esi+0x4c]
                        if (c) {                            // 0x41b49b..0x41b49d: test; je 0x41bba9
                            c.openInfoWindow(ebx);             // 0x41b4a3..0x41b4a4: push ebx; call 0x414760
                        }
                        break dflt;                         // 0x41b4a9: jmp 0x41bba9
                    }
                    ebx = crtOperatorNew(0x28);                 // e.g. 0x41b466..0x41b470: push 0x28; call 0x46a378; add esp, 4; mov ebx, eax
                    if (ebx) {                              // e.g. 0x41b472..0x41b474: test ebx, ebx; je 0x41b487
                        zeroInit(ebx, 'CCommand_Id36');     // decision X2: new memory is zero-filled
                        // e.g. 0x41b476..0x41b485: push k; push [esi+0xd878]; mov ecx, ebx; call 0x447930; mov ebx, eax
                        ebx = ebx.initCommandId36(this.world, k);
                    }
                    // e.g. 0x41b487..0x41b48e: push ebx; mov ecx, [esi+0xd878]; call 0x43b297
                    this.world.issueCommand(ebx);
                    break dflt;                             // e.g. 0x41b493: jmp 0x41bba9
                }
                if (edi === 0x78 || edi === 0x7a || edi === 0x7b) {   // VK_F9 → 0x41b69f, VK_F11 → 0x41b6b6, VK_F12 → 0x41b6cd
                    const c = this.gameScreen;               // 0x41b69f / 0x41b6b6 / 0x41b6cd: mov ecx, [esi+0x4c]
                    if (c) {                                // test ecx, ecx; je 0x41bba9
                        // 0x41b6aa push 9 / 0x41b6c1 push 0xb / 0x41b6d8 push 0xc; call 0x410ae5
                        c.openPrivateChatEntry(edi === 0x78 ? 0x9 : (edi === 0x7a ? 0xb : 0xc));
                    }
                    break dflt;                             // jmp 0x41bba9
                }
                if (edi === 0x91) {                         // VK_SCROLL → 0x41b6e4
                    // 0x41b6e4: xor byte [esi+0x1080c], 1 (u8 overlap of the dword field, _layouts.json)
                    this.isCharTranslationOn = setByteN(this.isCharTranslationOn, 0, byteN(this.isCharTranslationOn, 0) ^ 1);
                    break dflt;                             // 0x41b6eb: jmp 0x41bba9
                }
                // 0x41b6f0 (other keys)
                const c = this.gameScreen;                   // 0x41b6f0: mov ecx, [esi+0x4c]
                if (c) {                                    // 0x41b6f3..0x41b6f5: test; je 0x41bba9
                    c.onKeyDown(edi, lParam);                 // 0x41b6fb..0x41b6ff: push [ebp+0x14]; push edi; call 0x410ec3
                }
                break dflt;                                 // 0x41b704: jmp 0x41bba9
            }
            if (msg === 0x201) {                             // WM_LBUTTONDOWN → 0x41b709
                if (this.infoWindow !== ebx) {             // 0x41b709..0x41b70f: cmp [esi+0xd884], ebx; jne 0x41bd15
                    // 0x41bd15..0x41bd29: push [ebp+0x16]; push [ebp+0x14]; lea ecx, [esi+0xd884]; mov [ebp-0xa4], ecx;
                    // mov ecx, [ecx]; call 0x448010
                    var_12c = this.infoWindow.handleClick(lParam, s3hi);
                    if (var_12c === 0) {                    // 0x41bd2e..0x41bd36: test eax, eax; mov [ebp-0x12c], eax; je 0x41bba9
                        break dflt;
                    }
                    const edx = this.infoWindow;           // 0x41bd3c..0x41bd42: mov ecx, [ebp-0xa4]; mov edx, [ecx]
                    if (edx) {                              // 0x41bd44..0x41bd46: test edx, edx; je 0x41bd5f
                        edx.releaseSurface();                    // 0x41bd48..0x41bd4a: mov ecx, edx; call 0x447bf4
                        crtOperatorDelete(this.infoWindow);       // 0x41bd4f..0x41bd57: push [ecx]; call 0x46af0c (operator delete)
                    }
                    this.infoWindow = ebx;                 // 0x41bd5f..0x41bd65: mov ecx, [ebp-0xa4]; mov [ecx], ebx
                    ebx = (this.infoWindowMode - 1) | 0;       // 0x41bd67..0x41bd6d: mov ebx, [esi+0xd888]; sub ebx, 1
                    if (ugt(ebx, 0xb)) {                    // 0x41bd70..0x41bd73: cmp ebx, 0xb; ja 0x41bba9
                        break dflt;
                    }
                    // 0x41bd79: jmp [4*ebx + 0x478df4]; table = [0x41bd80, 0x41bdf0, 0x41c1e7, 0x41be41, 0x41be58,
                    // 0x41bf1c, 0x41bf7c, 0x41c046, 0x41bba9, 0x41bba9, 0x41bba9, 0x41c131]
                    switch (ebx) {
                        case 0: {                           // 0x41bd80
                            this.clearScreen(1, 0, 0);       // 0x41bd80..0x41bd88: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
                            // 0x41bd8d..0x41bd97: lea ecx, [esi+0x38]; mov edx, [ecx]; test edx, edx; mov [ebp-0x6c], ecx; je 0x41bdad
                            const e38 = this.startNetScreen;
                            if (e38) {
                                e38.destroyStartNetScreen();            // 0x41bd99..0x41bd9b: mov ecx, edx; call 0x434260
                                crtOperatorDelete(this.startNetScreen); // 0x41bda0..0x41bda5: push [ecx]; call 0x46af0c (operator delete)
                            }
                            this.startNetScreen = 0;             // 0x41bdad..0x41bdb0: mov ecx, [ebp-0x6c]; mov dword [ecx], 0
                            ebx = crtOperatorNew(0x40);         // 0x41bdb6..0x41bdc0: push 0x40; call 0x46a378; mov ebx, eax
                            if (ebx) {                      // 0x41bdc2..0x41bdc4: test ebx, ebx; je 0x41bdcf
                                zeroInit(ebx, 'C408ea0');   // decision X2: new memory is zero-filled
                                ebx = ebx.initMainMenu();      // 0x41bdc6..0x41bdcd: mov ecx, ebx; call 0x408ea0; mov ebx, eax
                            }
                            this.mainMenu = ebx;           // 0x41bdcf: mov [esi+0x24], ebx
                            // 0x41bdd2..0x41bdeb: test ebx; je 0x41b063; push [esi]; mov ecx, ebx; call 0x408f60;
                            // test eax; jne 0x41bba9; jmp 0x41b063
                            if (ebx && ebx.openScreen(this.directDraw) !== 0) {
                                break dflt;
                            }
                            loc_41b063();
                            break dflt;
                        }
                        case 1:                             // 0x41bdf0
                            // 0x41bdf0..0x41bdfb: push 0; mov ecx, esi; call 0x419d00; test eax, eax; jne 0x41b063
                            if (this.teardownGameSession(0) !== 0) {
                                loc_41b063();
                                break dflt;
                            }
                            // 0x41be01..0x41be05: push 1; push 1; call 0x408be2 (cdecl; add esp, 8 at 0x41be29)
                            setCdMusicMode(1, 1);
                            newScreen433db0();
                            break dflt;
                        case 2:                             // 0x41c1e7
                            // 0x41c1e7..0x41c1f2: push 0; mov ecx, esi; call 0x419d00; test eax, eax; jne 0x41be41
                            if (this.teardownGameSession(0) !== 0) {
                                loc_41be41();
                                break dflt;
                            }
                            this.isJoinPending = 0;             // 0x41c1f8: mov dword [esi+0xd4], 0
                            this.joinViaServer = 0;             // 0x41c202: mov dword [esi+0xd8], 0
                            newScreen433db0();              // 0x41c20c..0x41c244 (same shape as 0x41be0a..0x41be3b)
                            break dflt;
                        case 3:                             // 0x41be41
                            loc_41be41();
                            break dflt;
                        case 4: {                           // 0x41be58
                            if (var_12c !== 1) {            // 0x41be58..0x41be5f: cmp dword [ebp-0x12c], 1; jne 0x41bba9
                                break dflt;
                            }
                            if (this.gameComm !== 0) {     // 0x41be65..0x41be6c: cmp dword [esi+0xe0], 0; je 0x41bed9
                                ebx = crtOperatorNew(0x10c);    // 0x41be6e..0x41be7b: push 0x10c; call 0x46a378; mov ebx, eax
                                if (ebx) {                  // 0x41be7d..0x41be7f: test ebx, ebx; je 0x41be8a
                                    zeroInit(ebx, 'CPacket');   // decision X2: new memory is zero-filled
                                    ebx = ebx.initPacket();  // 0x41be81..0x41be88: mov ecx, ebx; call 0x442b70; mov ebx, eax
                                }
                                if (ebx) {                  // 0x41be8a..0x41be8c: test ebx, ebx; je 0x41bed9
                                    // 0x41be8e..0x41be99: push 0; push 2; push 9; mov ecx, 0x4a0cc0; call 0x467000 —
                                    // sub_467000 pops 2 slots (9, 2); the push 0 @0x41be8e stays as s2 of sub_442d60
                                    // (stack sharing, _abi.md §8 row sub_41adb0 0x41bead).
                                    const str = G.data_4a0cc0.getString(9, 2);
                                    // 0x41be9e..0x41bea5: push eax; lea ecx, [esi+0xd450]; call 0x414e20
                                    const r = this.config.getPlayerName();
                                    // 0x41beaa..0x41bead: push eax; mov ecx, ebx; call 0x442d60 (pushes 0x41be8e, 0x41be9e, 0x41beaa)
                                    ebx.writeNoticeMessage(r, str, 0);
                                    // 0x41beb2..0x41bebb: push ebx; mov ecx, [esi+0xe0]; mov edx, [ecx]; call [edx+0x28]
                                    eax = this.gameComm.sendPacket(ebx);
                                    // 0x41bebe..0x41bec4: test eax, eax; jne 0x41bece; test ebx, ebx; je 0x41bece
                                    if (eax === 0 && ebx) {
                                        ebx.destroy(1);    // 0x41bec6..0x41becc: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx] (deleting dtor)
                                    }
                                    Sleep(0x3e8);           // 0x41bece..0x41bed3: push 0x3e8; call [0x401f14] Sleep
                                }
                            }
                            // 0x41bed9
                            this.teardownGameSession(0);             // 0x41bed9..0x41bedd: push 0; mov ecx, esi; call 0x419d00
                            ebx = crtOperatorNew(0x40);         // 0x41bee2..0x41beec: push 0x40; call 0x46a378; mov ebx, eax
                            if (ebx) {                      // 0x41beee..0x41bef0: test ebx, ebx; je 0x41befb
                                zeroInit(ebx, 'C408ea0');   // decision X2: new memory is zero-filled
                                ebx = ebx.initMainMenu();      // 0x41bef2..0x41bef9: mov ecx, ebx; call 0x408ea0; mov ebx, eax
                            }
                            this.mainMenu = ebx;           // 0x41befb: mov [esi+0x24], ebx
                            // 0x41befe..0x41bf17: test ebx; je 0x41b063; push [esi]; mov ecx, ebx; call 0x408f60;
                            // test eax; jne 0x41bba9; jmp 0x41b063
                            if (ebx && ebx.openScreen(this.directDraw) !== 0) {
                                break dflt;
                            }
                            loc_41b063();
                            break dflt;
                        }
                        case 5: {                           // 0x41bf1c
                            ebx = this.world.getStartingMoney();  // 0x41bf1c..0x41bf27: mov ecx, [esi+0xd878]; call 0x404c20; mov ebx, eax
                            this.teardownGameSession(1);             // 0x41bf29..0x41bf2d: push 1; mov ecx, esi; call 0x419d00
                            let var_11c: any = crtOperatorNew(0x80); // 0x41bf32..0x41bf41: push 0x80; call 0x46a378; mov [ebp-0x11c], eax
                            if (var_11c) {                  // 0x41bf3f..0x41bf47: test eax, eax; je 0x41bf57
                                zeroInit(var_11c, 'C43c7f0');   // decision X2: new memory is zero-filled
                                var_11c = var_11c.initGameEndScreen(ebx);  // 0x41bf49..0x41bf51: push ebx; mov ecx, eax; call 0x43c7f0
                            }
                            this.gameEndScreen = var_11c;       // 0x41bf57..0x41bf5d: mov ecx, [ebp-0x11c]; mov [esi+0x3c], ecx
                            // 0x41bf60..0x41bf77: test ecx; je 0x41b063; push [esi]; call 0x43c930; test eax;
                            // jne 0x41bba9; jmp 0x41b063
                            if (var_11c && var_11c.openScreen(this.directDraw) !== 0) {
                                break dflt;
                            }
                            loc_41b063();
                            break dflt;
                        }
                        case 6: {                           // 0x41bf7c
                            // 0x41bf7c..0x41bf87: push 0; mov ecx, esi; call 0x419d00; test eax, eax; jne 0x41b063
                            if (this.teardownGameSession(0) !== 0) {
                                loc_41b063();
                                break dflt;
                            }
                            // 0x41bf8d..0x41bf9a: lea ecx, [esi+0x38]; mov edx, [ecx]; test edx, edx; mov [ebp-0x94], ecx; je 0x41c00c
                            let edx: any = this.startNetScreen;
                            if (edx) {
                                if (edx) {                  // 0x41bf9c..0x41bf9e: test edx, edx; je 0x41bfb7 (redundant re-test)
                                    edx.destroyStartNetScreen();        // 0x41bfa0..0x41bfa2: mov ecx, edx; call 0x434260
                                    crtOperatorDelete(this.startNetScreen);  // 0x41bfa7..0x41bfaf: push [ecx]; call 0x46af0c (operator delete)
                                }
                                this.startNetScreen = 0;         // 0x41bfb7..0x41bfbf: xor ecx, ecx; mov edx, [ebp-0x94]; mov [edx], ecx
                                // 0x41bfc1..0x41bfd4: lea edx, [esi+0x64]; mov eax, [edx]; test eax, eax; mov [ebp-0x8c], eax;
                                // mov [ebp-0x88], edx; je 0x41c00c
                                const var_8c = this.listCommunication;
                                if (var_8c) {
                                    var_8c.stop();     // 0x41bfd6..0x41bfd8: mov ecx, eax; call 0x441e32
                                    edx = this.listCommunication;   // 0x41bfdd..0x41bfe3: mov ecx, [ebp-0x88]; mov edx, [ecx]
                                    if (edx) {              // 0x41bfe5..0x41bfe7: test edx, edx; je 0x41c000
                                        edx.destroyListCommunication();    // 0x41bfe9..0x41bfeb: mov ecx, edx; call 0x4400f6
                                        crtOperatorDelete(this.listCommunication);  // 0x41bff0..0x41bff8: push [ecx]; call 0x46af0c (operator delete)
                                    }
                                    this.listCommunication = 0;     // 0x41c000..0x41c006: mov ecx, [ebp-0x88]; mov dword [ecx], 0
                                }
                            }
                            // 0x41c00c
                            ebx = crtOperatorNew(0x40);         // 0x41c00c..0x41c016: push 0x40; call 0x46a378; mov ebx, eax
                            if (ebx) {                      // 0x41c018..0x41c01a: test ebx, ebx; je 0x41c025
                                zeroInit(ebx, 'C408ea0');   // decision X2: new memory is zero-filled
                                ebx = ebx.initMainMenu();      // 0x41c01c..0x41c023: mov ecx, ebx; call 0x408ea0; mov ebx, eax
                            }
                            this.mainMenu = ebx;           // 0x41c025: mov [esi+0x24], ebx
                            // 0x41c028..0x41c041: test ebx; je 0x41b063; push [esi]; mov ecx, ebx; call 0x408f60;
                            // test eax; jne 0x41bba9; jmp 0x41b063
                            if (ebx && ebx.openScreen(this.directDraw) !== 0) {
                                break dflt;
                            }
                            loc_41b063();
                            break dflt;
                        }
                        case 7: {                           // 0x41c046
                            // 0x41c046..0x41c051: mov ecx, 1; cmp [ebp-0x12c], ecx; jne 0x41bba9
                            if (var_12c !== 1) {
                                break dflt;
                            }
                            // 0x41c057..0x41c062: push 0; mov ecx, esi; call 0x419d00; test eax, eax; jne 0x41b063
                            if (this.teardownGameSession(0) !== 0) {
                                loc_41b063();
                                break dflt;
                            }
                            // 0x41c068..0x41c073: push 0; push 0x43; push 9; mov ecx, 0x4a0cc0; call 0x467000 —
                            // sub_467000 pops 2 slots (9, 0x43); the push 0 @0x41c068 stays as s2 of sub_419c00
                            // (stack sharing, _abi.md §8 row sub_41adb0 0x41c07d).
                            const str = G.data_4a0cc0.getString(9, 0x43);
                            // 0x41c078..0x41c07d: push eax; push 1; mov ecx, esi; call 0x419c00 (pushes 0x41c068, 0x41c078, 0x41c079)
                            this.clearScreen(1, str, 0);
                            ebx = crtOperatorNew(0x50c);        // 0x41c082..0x41c08f: push 0x50c; call 0x46a378; mov ebx, eax
                            if (ebx) {                      // 0x41c091..0x41c093: test ebx, ebx; je 0x41c0a4
                                zeroInit(ebx, 'CWorld');    // decision X2: new memory is zero-filled
                                // 0x41c095..0x41c0a2: push 0; push 0; push 1; mov ecx, ebx; call 0x43a5a7; mov ebx, eax
                                ebx = ebx.initWorldC(1, 0, 0);
                            }
                            this.world = ebx;         // 0x41c0a4: mov [esi+0xd878], ebx
                            if (!ebx) {                     // 0x41c0aa..0x41c0ac: test ebx, ebx; je 0x41b077
                                // 0x41b077..0x41b07e: push 1; push 0x478d24 ("Game world creation failed!"); call 0x437280
                                appendErrorLog(0x478d24, 1);
                                // 0x41b083..0x41b08c: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8] PostMessageA;
                                // 0x41b092: add esp, 8 (pops sub_437280's 2 args)
                                PostMessageA(hwnd, 0x10, 0, 0);
                                break dflt;                 // 0x41b095: jmp 0x41bba9
                            }
                            // 0x41c0b2..0x41c0ba: push esi; push 0x4192f5 (code pointer); mov ecx, ebx; call 0x43af34
                            ebx.setNotifyCallback(0x4192f5, this);
                            this.isHost = 1;           // 0x41c0bf: mov dword [esi+0xd87c], 1
                            this.playerList.clearItems();  // 0x41c0c9..0x41c0cf: lea ecx, [esi+0x10824]; call 0x4449b0
                            if (G.data_4a0e74 === 0xa) {    // 0x41c0d4..0x41c0db: cmp dword [0x4a0e74], 0xa; jne 0x41c0fa
                                // 0x41c0dd..0x41c0f2: push 0x4a0e78; push [0x4a0e74]; mov ecx, [esi+0xd878]; mov edx, [ecx];
                                // call [edx] (CWorld vtable 0x48d2f0 slot 0x0 = sub_43c2b1); mov [ebp-0x12c], eax
                                // `push 0x4a0e78` is the ADDRESS of the char[0x100] map-path buffer (_globals.md 0x4a0e78),
                                // so the buffer object G.data_4a0e78 itself is passed (not a value read from it).
                                var_12c = this.world.loadEpisode(G.data_4a0e74, G.data_4a0e78);
                            } else {
                                // 0x41c0fa..0x41c10c: push 0; push [0x4a0e74]; mov ecx, [esi+0xd878]; mov edx, [ecx];
                                // call [edx]; mov [ebp-0x12c], eax
                                var_12c = this.world.loadEpisode(G.data_4a0e74, 0);
                            }
                            if (var_12c === 0) {            // 0x41c112..0x41c119: cmp dword [ebp-0x12c], 0; je 0x41b09a
                                // 0x41b09a..0x41b0a4: push 0x8b0; push 0x478d40 ("Episode initialization failed!"); call 0x437280
                                appendErrorLog(0x478d40, 0x8b0);
                                // 0x41b0a9..0x41b0b2: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8] PostMessageA;
                                // 0x41b0b8: add esp, 8
                                PostMessageA(hwnd, 0x10, 0, 0);
                                break dflt;                 // 0x41b0bb: jmp 0x41bba9
                            }
                            this.clearScreen(0, 0, 0);       // 0x41c11f..0x41c127: push 0; push 0; push 0; mov ecx, esi; call 0x419c00
                            break dflt;                     // 0x41c12c: jmp 0x41bba9
                        }
                        case 8:
                        case 9:
                        case 10:                            // 0x41bba9
                            break dflt;
                        case 11: {                          // 0x41c131
                            this.world.getStartingMoney();   // 0x41c131..0x41c137: mov ecx, [esi+0xd878]; call 0x404c20 (result unused)
                            this.teardownGameSession(1);             // 0x41c13c..0x41c140: push 1; mov ecx, esi; call 0x419d00
                            this.releaseDirectSound();                // 0x41c145..0x41c147: mov ecx, esi; call 0x41a4d0
                            Sleep(0x3e8);                   // 0x41c14c..0x41c151: push 0x3e8; call [0x401f14] Sleep
                            ebx = crtOperatorNew(0x8);          // 0x41c157..0x41c161: push 8; call 0x46a378; mov ebx, eax
                            if (ebx) {                      // 0x41c163..0x41c165: test ebx, ebx; je 0x41c175
                                zeroInit(ebx, 'C4681e0');   // decision X2: new memory is zero-filled
                                // 0x41c167..0x41c173: push 0x478d5f ("Final.avi"); mov ecx, ebx; call 0x4681e0; mov ebx, eax
                                ebx = ebx.initVideoPlayer(0x478d5f);
                            }
                            this.videoPlayer = ebx;           // 0x41c175: mov [esi+0x44], ebx
                            if (ebx) {                      // 0x41c178..0x41c17a: test ebx, ebx; je 0x41c197
                                // 0x41c17c..0x41c18a: push [0x4e49d0]; push [0x477998]; mov ecx, ebx; call 0x468215
                                if (ebx.openVideoWindow(G.data_477998, G.data_4e49d0) !== 0) {   // 0x41c18f..0x41c191: test eax; jne 0x41bba9
                                    break dflt;
                                }
                            }
                            // 0x41c197..0x41c1a6: push 0x8c0; push 0x478d69 ("Out of memory while allocation memory to
                            // video display!"); call 0x437280; add esp, 8
                            appendErrorLog(0x478d69, 0x8c0);
                            break dflt;                     // 0x41c1a9: jmp 0x41bba9
                        }
                    }
                    break dflt;
                }
                if (this.isInGame !== ebx) {               // 0x41b715..0x41b718: cmp [esi+0x48], ebx; je 0x41b738
                    if (this.gameScreen === ebx) {           // 0x41b71a..0x41b71d: cmp [esi+0x4c], ebx; je 0x41bba9
                        break dflt;
                    }
                    // 0x41b723..0x41b72e: push [ebp+0x16]; push [ebp+0x14]; push [ebp+8]; mov ecx, esi; call 0x41ab30
                    this.handleGameScreenClick(hwnd, lParam, s3hi);
                    break dflt;                             // 0x41b733: jmp 0x41bba9
                }
                // 0x41b738..0x41b745: lea ecx, [esi+0x44]; mov edx, [ecx]; test edx, edx; mov [ebp-0xb4], ecx; je 0x41b7eb
                const edx44 = this.videoPlayer;
                if (edx44) {
                    if (edx44) {                            // 0x41b74b..0x41b74d: test edx, edx; je 0x41b766 (redundant re-test)
                        edx44.destroyVideoWindow();                  // 0x41b74f..0x41b751: mov ecx, edx; call 0x4681f8
                        crtOperatorDelete(this.videoPlayer);         // 0x41b756..0x41b75e: push [ecx]; call 0x46af0c (operator delete)
                    }
                    this.videoPlayer = ebx;                   // 0x41b766..0x41b76c: mov ecx, [ebp-0xb4]; mov [ecx], ebx
                    this.initDirectSound();                        // 0x41b76e..0x41b770: mov ecx, esi; call 0x41a4f0
                    ebx = (ebx + 1) | 0;                    // 0x41b775: inc ebx (ebx = 1 from here on)
                    this.clearScreen(ebx, 0, 0);             // 0x41b776..0x41b77d: push 0; push 0; push ebx; mov ecx, esi; call 0x419c00
                    let var_118: any = crtOperatorNew(0x40);         // 0x41b782..0x41b78e: push 0x40; call 0x46a378; mov [ebp-0x118], eax
                    if (var_118) {                          // 0x41b78c..0x41b794: test eax, eax; je 0x41b7a3
                        zeroInit(var_118, 'C408ea0');       // decision X2: new memory is zero-filled
                        var_118 = var_118.initMainMenu();      // 0x41b796..0x41b79d: mov ecx, eax; call 0x408ea0; mov [ebp-0x118], eax
                    }
                    this.mainMenu = var_118;               // 0x41b7a3..0x41b7a9: mov ecx, [ebp-0x118]; mov [esi+0x24], ecx
                    // 0x41b7ac..0x41b7b9: test ecx; je 0x41b7bb; push [esi]; call 0x408f60; test eax; jne 0x41b7ca
                    if (!(var_118 && var_118.openScreen(this.directDraw) !== 0)) {
                        PostMessageA(hwnd, 0x10, 0, 0);       // 0x41b7bb..0x41b7c4: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
                    }
                    const r = this.config.getMusicVolume(); // 0x41b7ca..0x41b7d0: lea ecx, [esi+0xd450]; call 0x41ef50
                    G.data_4a0e54.setMusicLevel(r);           // 0x41b7d5..0x41b7db: push eax; mov ecx, 0x4a0e54; call 0x460a44
                    this.playSound(0xa, 0);                // 0x41b7e0..0x41b7e6: push 0; push 0xa; mov ecx, esi; call 0x41d670
                }
                // 0x41b7eb: offer the click to the open screen; ebx = "handled" (1 already after the movie branch above)
                if (this.licenceScreen !== 0) {               // 0x41b7eb..0x41b7f2: cmp dword [esi+0xe8b4], 0; je 0x41b809 (no ebx test)
                    ebx = 1;                                // 0x41b7f4: mov ebx, 1
                    this.handleLicenceScreenClick(hwnd, lParam, s3hi);          // 0x41b7f9..0x41b804: push [ebp+0x16]; push [ebp+0x14]; push [ebp+8]; call 0x41d170
                }
                if (this.scenarioScreen !== 0 && ebx === 0) {    // 0x41b809..0x41b811: cmp dword [esi+0x40], 0; je; test ebx, ebx; jne 0x41b828
                    ebx = 1;                                // 0x41b813: mov ebx, 1
                    this.handleScenarioScreenClick(hwnd, lParam, s3hi);          // 0x41b818..0x41b823: call 0x41e590
                }
                if (this.mainMenu !== 0 && ebx === 0) {    // 0x41b828..0x41b830: cmp dword [esi+0x24], 0; je; test ebx, ebx; jne 0x41b847
                    ebx = 1;                                // 0x41b832: mov ebx, 1
                    this.handleMainMenuClick(hwnd, lParam, s3hi);          // 0x41b837..0x41b842: call 0x41a7d6
                }
                if (this.creditsScreen !== 0 && ebx === 0) {    // 0x41b847..0x41b84f: cmp dword [esi+0x28], 0; je; test ebx, ebx; jne 0x41b866
                    ebx = 1;                                // 0x41b851: mov ebx, 1
                    this.handleCreditsClick(hwnd, lParam, s3hi);          // 0x41b856..0x41b861: call 0x4199f0
                }
                if (this.preferencesScreen !== 0 && ebx === 0) {    // 0x41b866..0x41b86e: cmp dword [esi+0x2c], 0; je; test ebx, ebx; jne 0x41b885
                    ebx = 1;                                // 0x41b870: mov ebx, 1
                    this.handlePreferencesScreenClick(hwnd, lParam, s3hi);          // 0x41b875..0x41b880: call 0x41e790
                }
                if (this.newGameScreen !== 0 && ebx === 0) {    // 0x41b885..0x41b88d: cmp dword [esi+0x30], 0; je; test ebx, ebx; jne 0x41b8a4
                    ebx = 1;                                // 0x41b88f: mov ebx, 1
                    this.handleNewGameScreenClick(hwnd, lParam, s3hi);          // 0x41b894..0x41b89f: call 0x41d5c0
                }
                if (this.joinGameScreen !== 0 && ebx === 0) {    // 0x41b8a4..0x41b8ac: cmp dword [esi+0x34], 0; je; test ebx, ebx; jne 0x41b8c3
                    ebx = 1;                                // 0x41b8ae: mov ebx, 1
                    this.handleJoinScreenClick(hwnd, lParam, s3hi);          // 0x41b8b3..0x41b8be: call 0x41c951
                }
                const c38 = this.startNetScreen;                 // 0x41b8c3: mov ecx, [esi+0x38]
                if (c38 && ebx === 0) {                     // 0x41b8c6..0x41b8cc: test ecx, ecx; je; test ebx, ebx; jne 0x41b8de
                    ebx = 1;                                // 0x41b8ce: mov ebx, 1
                    c38.handleMouseDown(lParam, s3hi);              // 0x41b8d3..0x41b8d9: push [ebp+0x16]; push [ebp+0x14]; call 0x435f75
                }
                // 0x41b8de..0x41b8ea: cmp dword [esi+0x3c], 0; je 0x41bba9; test ebx, ebx; jne 0x41bba9
                if (this.gameEndScreen !== 0 && ebx === 0) {
                    this.handleGameEndScreenClick(hwnd, lParam, s3hi);          // 0x41b8f0..0x41b8fb: push [ebp+0x16]; push [ebp+0x14]; push [ebp+8]; call 0x41abb0
                }
                break dflt;                                 // 0x41b900: jmp 0x41bba9
            }
            if (msg === 0x202) {                             // WM_LBUTTONUP → 0x41b905
                if (this.infoWindow !== ebx) {             // 0x41b905..0x41b90b: cmp [esi+0xd884], ebx; jne 0x41bba9
                    break dflt;
                }
                if (this.isInGame !== ebx) {               // 0x41b911..0x41b914: cmp [esi+0x48], ebx; je 0x41b932
                    const c = this.gameScreen;               // 0x41b916: mov ecx, [esi+0x4c]
                    if (c) {                                // 0x41b919..0x41b91b: test; je 0x41bba9
                        // 0x41b921..0x41b928: push edi; push [ebp+0x16]; push [ebp+0x14]; call 0x413350
                        c.onMouseButtonUp(lParam, s3hi, edi);
                    }
                    break dflt;                             // 0x41b92d: jmp 0x41bba9
                }
                let c: any = this.scenarioScreen;                     // 0x41b932: mov ecx, [esi+0x40]
                if (c) {                                    // 0x41b935..0x41b937
                    c.handleMouseRelease(lParam, s3hi);                // 0x41b939..0x41b93f: push [ebp+0x16]; push [ebp+0x14]; call 0x465018
                }
                c = this.preferencesScreen;                         // 0x41b944: mov ecx, [esi+0x2c]
                if (c) {                                    // 0x41b947..0x41b949
                    c.handleMouseUp(lParam, s3hi);                // 0x41b94b..0x41b951: call 0x433986
                }
                c = this.newGameScreen;                         // 0x41b956: mov ecx, [esi+0x30]
                if (c) {                                    // 0x41b959..0x41b95b
                    c.handleMouseUp(lParam, s3hi);                // 0x41b95d..0x41b963: call 0x4260b8
                }
                c = this.joinGameScreen;                         // 0x41b968: mov ecx, [esi+0x34]
                if (c) {                                    // 0x41b96b..0x41b96d
                    c.handleMouseUp(lParam, s3hi);                // 0x41b96f..0x41b975: call 0x418741
                }
                c = this.startNetScreen;                         // 0x41b97a: mov ecx, [esi+0x38]
                if (c) {                                    // 0x41b97d..0x41b97f: test; je 0x41bba9
                    c.handleMouseUp(lParam, s3hi);                // 0x41b985..0x41b98b: call 0x436502
                }
                break dflt;                                 // 0x41b990: jmp 0x41bba9
            }
            if (msg === 0x204) {                             // WM_RBUTTONDOWN → 0x41b995
                if (this.infoWindow !== ebx) {             // 0x41b995..0x41b99b: cmp [esi+0xd884], ebx; jne 0x41bba9
                    break dflt;
                }
                if (this.isInGame === ebx) {               // 0x41b9a1..0x41b9a4: cmp [esi+0x48], ebx; je 0x41bba9
                    break dflt;
                }
                const c = this.gameScreen;                   // 0x41b9aa: mov ecx, [esi+0x4c]
                if (c) {                                    // 0x41b9ad..0x41b9af: test; je 0x41bba9
                    c.onRightButtonDown(lParam, s3hi);                // 0x41b9b5..0x41b9bb: push [ebp+0x16]; push [ebp+0x14]; call 0x413ea2
                }
                break dflt;                                 // 0x41b9c0: jmp 0x41bba9
            }
            if (msg === 0x200) {                             // WM_MOUSEMOVE → 0x41b9c5
                if (this.infoWindow !== ebx) {             // 0x41b9c5..0x41b9cb: cmp [esi+0xd884], ebx; jne 0x41c1ae
                    // 0x41c1ae..0x41c1ba: push [ebp+0x16]; push [ebp+0x14]; mov ecx, [esi+0xd884]; call 0x4480c1
                    this.infoWindow.updateHoveredButton(lParam, s3hi);
                    break dflt;                             // 0x41c1bf: jmp 0x41bba9
                }
                if (this.isInGame !== ebx) {               // 0x41b9d1..0x41b9d4: cmp [esi+0x48], ebx; je 0x41b9f1
                    const c = this.gameScreen;               // 0x41b9d6: mov ecx, [esi+0x4c]
                    if (c) {                                // 0x41b9d9..0x41b9db: test; je 0x41bba9
                        c.onMouseMove(lParam, s3hi);            // 0x41b9e1..0x41b9e7: push [ebp+0x16]; push [ebp+0x14]; call 0x413a04
                    }
                    break dflt;                             // 0x41b9ec: jmp 0x41bba9
                }
                let c: any = this.scenarioScreen;                     // 0x41b9f1: mov ecx, [esi+0x40]
                if (c) {                                    // 0x41b9f4..0x41b9f6
                    c.updateHoveredButton(lParam, s3hi);                // 0x41b9f8..0x41b9fe: call 0x465040
                }
                c = this.licenceScreen;                       // 0x41ba03: mov ecx, [esi+0xe8b4]
                if (c) {                                    // 0x41ba09..0x41ba0b
                    c.handleMouseMove(lParam, s3hi);                // 0x41ba0d..0x41ba13: call 0x45cfb0
                }
                c = this.mainMenu;                         // 0x41ba18: mov ecx, [esi+0x24]
                if (c) {                                    // 0x41ba1b..0x41ba1d
                    c.handleMouseMove(lParam, s3hi);                // 0x41ba1f..0x41ba25: call 0x409380
                }
                c = this.preferencesScreen;                         // 0x41ba2a: mov ecx, [esi+0x2c]
                if (c) {                                    // 0x41ba2d..0x41ba2f
                    c.handleMouseMove(lParam, s3hi);                // 0x41ba31..0x41ba37: call 0x4339e7
                }
                c = this.startNetScreen;                         // 0x41ba3c: mov ecx, [esi+0x38]
                if (c) {                                    // 0x41ba3f..0x41ba41
                    c.handleMouseMove(lParam, s3hi);                // 0x41ba43..0x41ba49: call 0x436560
                }
                c = this.newGameScreen;                         // 0x41ba4e: mov ecx, [esi+0x30]
                if (c) {                                    // 0x41ba51..0x41ba53
                    c.handleMouseMove(lParam, s3hi);                // 0x41ba55..0x41ba5b: call 0x426150
                }
                c = this.joinGameScreen;                         // 0x41ba60: mov ecx, [esi+0x34]
                if (c) {                                    // 0x41ba63..0x41ba65
                    c.handleMouseMove(lParam, s3hi);                // 0x41ba67..0x41ba6d: call 0x418765
                }
                c = this.gameEndScreen;                         // 0x41ba72: mov ecx, [esi+0x3c]
                if (c) {                                    // 0x41ba75..0x41ba77
                    c.handleMouseMove(lParam, s3hi);                // 0x41ba79..0x41ba7f: call 0x43dcc0
                }
                c = this.creditsScreen;                         // 0x41ba84: mov ecx, [esi+0x28]
                if (c) {                                    // 0x41ba87..0x41ba89: test; je 0x41bba9
                    c.handleMouseMove(lParam, s3hi);                // 0x41ba8f..0x41ba95: call 0x407760
                }
                break dflt;                                 // 0x41ba9a: jmp 0x41bba9
            }
            if (msg === 0x3e9) {                             // app message 0x3e9 → 0x41ba9f
                if (this.isInGame === ebx) {               // 0x41ba9f..0x41baa2: cmp [esi+0x48], ebx; je 0x41bba9
                    break dflt;
                }
                const c = this.gameScreen;                   // 0x41baa8: mov ecx, [esi+0x4c]
                if (c) {                                    // 0x41baab..0x41baad: test; je 0x41bba9
                    c.handleObjectNotification(edi, lParam);                 // 0x41bab3..0x41bab7: push [ebp+0x14]; push edi; call 0x4143e8
                }
                break dflt;                                 // 0x41babc: jmp 0x41bba9
            }
            if (msg === 0x2) {                               // WM_DESTROY → 0x41bac1
                G.data_477998 = ebx;                        // 0x41bac1: mov [0x477998], ebx
                CCDAudio.prototype.stop.call(G.data_4a0e54);                  // 0x41bac7..0x41bacc: mov ecx, 0x4a0e54; call 0x460a91
                this.loadSoundSlots(2);                         // 0x41bad1..0x41bad5: push 2; mov ecx, esi; call 0x41d255
                PostQuitMessage(ebx);                       // 0x41bada..0x41badb: push ebx; call [0x401fb0] PostQuitMessage
                break dflt;                                 // 0x41bae1: jmp 0x41bba9
            }
            if (msg === 0x4c8) {                             // app message 0x4c8 → 0x41bae6
                if (lParam !== 0x20d) {                         // 0x41bae6..0x41baed: cmp dword [ebp+0x14], 0x20d; jne 0x41bba9
                    break dflt;
                }
                // 0x41baf3..0x41bb00: lea ecx, [esi+0x44]; mov edx, [ecx]; test edx, edx; mov [ebp-0x108], ecx; je 0x41bb19
                const edx = this.videoPlayer;
                if (edx) {
                    edx.destroyVideoWindow();                        // 0x41bb02..0x41bb04: mov ecx, edx; call 0x4681f8
                    crtOperatorDelete(this.videoPlayer);             // 0x41bb09..0x41bb11: push [ecx]; call 0x46af0c (operator delete)
                }
                this.videoPlayer = ebx;                       // 0x41bb19..0x41bb1f: mov ecx, [ebp-0x108]; mov [ecx], ebx
                this.initDirectSound();                            // 0x41bb21..0x41bb23: mov ecx, esi; call 0x41a4f0
                this.clearScreen(1, ebx, ebx);               // 0x41bb28..0x41bb2e: push ebx; push ebx; push 1; mov ecx, esi; call 0x419c00
                newMenu408ea0();                            // 0x41bb33..0x41bb94 ([ebp-0x114]; failure → 0x41bc71)
                break dflt;
            }
            if (msg === 0x3b9) {                             // MM_MCINOTIFY → 0x41bb96
                if (edi !== 0x1) {                          // 0x41bb96..0x41bb99: cmp edi, 1 (MCI_NOTIFY_SUCCESSFUL); jne 0x41bba9
                    break dflt;
                }
                G.data_4a0e54.setMusicMode(1, 1);            // 0x41bb9b..0x41bba4: push 1; push 1; mov ecx, 0x4a0e54; call 0x460a10
                break dflt;
            }
            // 0x41ae69: jmp 0x41bba9
        }
        // 0x41bba9..0x41bbb3: push [ebp+0x14]; push edi; push [ebp+0xc]; push [ebp+8]; call [0x401fb4] DefWindowProcA
        return DefWindowProcA(hwnd, msg, edi, lParam);             // 0x41bbb9..0x41bbbf: ret 0x10
    }

    // Port of sub_41c250 — PseudoC-result/sub_41c250.c; ghidra fcn.0041c250.c; disasm 0x41c250
    // thiscall (ecx = app, s0 = host flag), ret 4. s0 != 0: create the comm object at +0xe0 (server or client, per
    // sub_41c916), start it, then the new-game screen at +0x30. s0 == 0: pick a received packet from the +0x68 list,
    // check its version against the words 0x476972 / 0x476970, then join (CBuffer256 packet + CJoinGameScreen at +0x34)
    // or show a CInfoWindow error. Returns 0 (ok), 1, 3, 4, 5, 6 or 7.
    /** Hosts (comm object + new-game screen) or joins a received game; returns 0 or an error code. */
    startNetSession(isHost: any): any {
        let eax: any = 0;                                        // 0x41c25b: xor eax, eax
        this.joinViaServer = eax;                               // 0x41c25d: mov [ebx+0xd8], eax
        this.isHost = isHost;                              // 0x41c263..0x41c266: mov ecx, [ebp+8]; mov [ebx+0xd87c], ecx
        if (isHost !== 0) {                                     // 0x41c26c..0x41c26e: test ecx, ecx; je 0x41c45c
            this.isJoinPending = eax;                           // 0x41c274: mov [ebx+0xd4], eax
            this.clearScreen(1, eax, eax);                   // 0x41c27a..0x41c280: push eax; push eax; push 1; mov ecx, ebx; call 0x419c00
            let esi: any;
            if (this.shouldUseServerComm() !== 0) {                    // 0x41c285..0x41c28e: mov ecx, ebx; call 0x41c916; test eax, eax; je 0x41c2b4
                esi = crtOperatorNew(0x208);                    // 0x41c290..0x41c29d: push 0x208; call 0x46a378; add esp, 4; mov esi, eax
                if (esi) {                                  // 0x41c29f..0x41c2a1: test esi, esi; je 0x41c2ac
                    zeroInit(esi, 'CCUDPGameServerComm');   // decision X2: new memory is zero-filled (ctor sub_4651e4)
                    esi = esi.initCUDPGameServerComm();                  // 0x41c2a3..0x41c2aa: mov ecx, esi; call 0x4651e4; mov esi, eax
                }
                this.gameComm = esi;                       // 0x41c2ac: mov [ebx+0xe0], esi
                // 0x41c2b2: jmp 0x41c2d6
            } else {
                esi = crtOperatorNew(0x2c8);                    // 0x41c2b4..0x41c2c1: push 0x2c8; call 0x46a378; add esp, 4; mov esi, eax
                if (esi) {                                  // 0x41c2c3..0x41c2c5: test esi, esi; je 0x41c2d0
                    zeroInit(esi, 'CCUDPGameCommunication'); // decision X2: new memory is zero-filled (ctor sub_458200)
                    esi = esi.initCUDPGameCommunication();                  // 0x41c2c7..0x41c2ce: mov ecx, esi; call 0x458200; mov esi, eax
                }
                this.gameComm = esi;                       // 0x41c2d0: mov [ebx+0xe0], esi
            }
            const comm = this.gameComm;                    // 0x41c2d6: mov eax, [ebx+0xe0]
            if (!comm) {                                    // 0x41c2dc..0x41c2de: test eax, eax; je 0x41c604
                // 0x41c604..0x41c610: push 1; push 0x478e24 "Game communication creation failed!"; call 0x437280; add esp, 8
                appendErrorLog(0x478e24, 1);
                return 3;                                   // 0x41c613..0x41c61e: mov eax, 3; ret 4
            }
            if (comm.openSocket() !== 0) {             // 0x41c2e4..0x41c2ed: mov ecx, eax; mov eax, [eax]; call [eax+0xc]; test eax, eax; jne 0x41c621
                return 4;                                   // 0x41c621..0x41c62c: mov eax, 4; ret 4
            }
            Sleep(0x64);                                    // 0x41c2f3..0x41c2f5: push 0x64; call [0x401f14] Sleep
            if (this.shouldUseServerComm() !== 0) {                    // 0x41c2fb..0x41c304: mov ecx, ebx; call 0x41c916; test eax, eax; je 0x41c35a
                const var_1c = this.config;            // 0x41c306..0x41c30c: lea ecx, [ebx+0xd450]; mov [ebp-0x1c], ecx
                const port = i16(var_1c.getServerPort());       // 0x41c30f..0x41c314: call 0x41efb0; cwde
                // push eax (0x41c315)
                const host = var_1c.getHostAddress();            // 0x41c316..0x41c319: mov ecx, [ebp-0x1c]; call 0x41efd0
                // push eax (0x41c31e)
                const c = this.gameComm;                   // 0x41c31f..0x41c325: mov ecx, [ebx+0xe0]; mov eax, [ecx]
                if (c.start(host, port) !== 0) {  // 0x41c327..0x41c32c: call [eax+0x14]; test eax, eax; je 0x41c3eb
                    // 0x41c332..0x41c33d: push 1; push 7; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                    const str = G.data_4a0cc0.getString(9, 7);
                    // 0x41c342..0x41c347: push eax; push 1; mov ecx, ebx; call 0x419c00 (3rd slot = the leftover push 1 @0x41c332)
                    this.clearScreen(1, str, 1);
                    return 5;                               // 0x41c34c..0x41c357: mov eax, 5; ret 4
                }
            } else {
                // 0x41c35a..0x41c36e: push 0x12c; push 0; lea eax, [ebx+0xe0]; mov ecx, [eax]; mov edx, [ecx];
                //                     mov [ebp-0x18], eax; call [edx+0x2c]
                let c: any = this.gameComm;
                c.setRetryTimeout(0, 0x12c);
                c = this.gameComm;                         // 0x41c371..0x41c37f: push 0x3e8; push 1; mov eax, [ebp-0x18]; mov ecx, [eax]; call [edx+0x2c]
                c.setRetryTimeout(1, 0x3e8);
                c = this.gameComm;                         // 0x41c382..0x41c390: push 0x7d0; push 2; ...; call [edx+0x2c]
                c.setRetryTimeout(2, 0x7d0);
                c = this.gameComm;                         // 0x41c393..0x41c39f: push 0x5dc; ...; call [edx+0x30]
                c.vt30(0x5dc);
                c = this.gameComm;                         // 0x41c3a2..0x41c3ab: push 2; ...; call [edx+0x38]
                c.vt38(2);
                c = this.gameComm;                         // 0x41c3ae..0x41c3bc: push 0x2a08; push 0; ...; call [eax+0x14]
                if (c.start(0, 0x2a08) !== 0) {   // 0x41c3bf..0x41c3c1: test eax, eax; je 0x41c3eb
                    // 0x41c3c3..0x41c3ce: push 1; push 8; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                    const str = G.data_4a0cc0.getString(9, 8);
                    // 0x41c3d3..0x41c3d8: push eax; push 1; mov ecx, ebx; call 0x419c00 (3rd slot = the leftover push 1 @0x41c3c3)
                    this.clearScreen(1, str, 1);
                    return 5;                               // 0x41c3dd..0x41c3e8: mov eax, 5; ret 4
                }
            }
            // 0x41c3eb: delete +0x38 (CStartNetScreen)
            // 0x41c3eb..0x41c3f5: lea ecx, [ebx+0x38]; mov edx, [ecx]; test edx, edx; mov [ebp-0x14], ecx; je 0x41c40b
            if (this.startNetScreen) {
                this.startNetScreen.destroyStartNetScreen();                 // 0x41c3f7..0x41c3f9: mov ecx, edx; call 0x434260
                crtOperatorDelete(this.startNetScreen);                 // 0x41c3fe..0x41c408: mov ecx, [ebp-0x14]; push [ecx]; call 0x46af0c; add esp, 4
            }
            this.startNetScreen = 0;                             // 0x41c40b..0x41c410: xor ecx, ecx; mov edx, [ebp-0x14]; mov [edx], ecx
            esi = crtOperatorNew(0x510);                        // 0x41c412..0x41c41f: push 0x510; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41c421..0x41c423: test esi, esi; je 0x41c42e
                zeroInit(esi, 'CNewGameScreen');            // decision X2: new memory is zero-filled (ctor sub_424360)
                esi = esi.initNewGameScreen();                      // 0x41c425..0x41c42c: mov ecx, esi; call 0x424360; mov esi, eax
            }
            this.newGameScreen = esi;                           // 0x41c42e: mov [ebx+0x30], esi
            // 0x41c431..0x41c444: test esi, esi; je 0x41c62f; push [ebx]; mov ecx, esi; call 0x424950; test eax, eax; je 0x41c62f
            if (!esi || esi.loadMapListAndBitmaps(this.directDraw) === 0) {
                // 0x41c62f..0x41c63b: push 1; push 0x478e48 "New game display creation failed!"; call 0x437280; add esp, 8
                appendErrorLog(0x478e48, 1);
                return 6;                                   // 0x41c63e..0x41c649: mov eax, 6; ret 4
            }
            this.clearScreen(0, 0, 0);                       // 0x41c44a..0x41c452: push 0; push 0; push 0; mov ecx, ebx; call 0x419c00
            return 0;                                       // 0x41c457: jmp 0x41c5f9; 0x41c5f9..0x41c601: xor eax, eax; ret 4
        }

        // 0x41c45c: s0 == 0 — join path
        const var_8 = this.peerList;                       // 0x41c45e..0x41c461: lea ecx, [ebx+0x68]; mov [ebp-8], ecx
        let esi: any = var_8.getFirstOrNextItem(1);                     // 0x41c45c..0x41c469: push 1; call 0x43e305; mov esi, eax
        // 0x41c46b..0x41c478: test esi, esi; je 0x41c497; mov ecx, esi; call 0x419140; test eax, eax; jne 0x41c497
        if (esi && esi.isSessionChosen() === 0) {
            const edi = var_8;                              // 0x41c47a: mov edi, [ebp-8]
            for (;;) {
                esi = edi.getFirstOrNextItem(0);                   // 0x41c47d..0x41c486: push 0; mov ecx, edi; call 0x43e305; mov esi, eax
                if (!esi) {                                 // 0x41c488..0x41c48a: test esi, esi; je 0x41c497
                    break;
                }
                if (esi.isSessionChosen() !== 0) {                // 0x41c48c..0x41c495: mov ecx, esi; call 0x419140; test eax, eax; je 0x41c47d
                    break;
                }
            }
        }
        if (!esi) {                                         // 0x41c497..0x41c499: test esi, esi; je 0x41c52f
            return 1;                                       // 0x41c52f..0x41c53a: mov eax, 1; ret 4
        }
        let edi: any = 0;                                        // InfoWindow / CBuffer256 pointer (edi)
        // Shared tail 0x41c751 (InfoWindow failure): delete it if present, then 0x41c52f (return 1).
        const loc_41c751 = () => {
            if (!edi) {                                     // 0x41c751..0x41c753: test edi, edi; je 0x41c52f
                return 1;
            }
            if (!edi) {                                     // 0x41c759..0x41c75b: test edi, edi; je 0x41c52f
                return 1;
            }
            edi.releaseSurface();                                // 0x41c761..0x41c763: mov ecx, edi; call 0x447bf4
            crtOperatorDelete(edi);                                // 0x41c768..0x41c76e: push edi; call 0x46af0c; add esp, 4
            return 1;                                       // 0x41c771: jmp 0x41c52f; mov eax, 1; ret 4
        };
        // 0x41c49f..0x41c4ad: push esi; lea ecx, [ebx+0x10834]; call 0x464280; test eax, eax; jne 0x41c64c
        if (this.messageHistory.isDuplicateMessage(esi) !== 0) {
            // 0x41c64c: CInfoWindow with strings (9, 9..0xd)
            let w: any = crtOperatorNew(0x6c4);                      // 0x41c64c..0x41c659: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
            if (w) {                                        // 0x41c65b..0x41c65d: test esi, esi; je 0x41c679
                zeroInit(w, 'CInfoWindow');                 // decision X2: new memory is zero-filled (ctor sub_447a41)
                // 0x41c65f..0x41c66a: push 1; push 9; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                const str = G.data_4a0cc0.getString(9, 9);
                // 0x41c66f..0x41c677: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41c65f); mov esi, eax
                w = w.initInfoWindow(str, 1);
            }
            esi = w;
            edi = esi;                                      // 0x41c679: mov edi, esi
            // 0x41c67b..0x41c68e: test edi, edi; je 0x41c751; push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; je 0x41c751
            if (!edi || esi.openInfoWindow(this.directDraw) === 0) {
                return loc_41c751();
            }
            esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0xa));  // 0x41c694..0x41c6a7: push 0xa; push 9; call 0x467000; push eax; push 0; mov ecx, esi; call 0x4481a5
            esi.setBodyLine(1, G.data_4a0cc0.getString(9, 0xb));  // 0x41c6ac..0x41c6bf: push 0xb; push 9; ...; push 1; call 0x4481a5
            esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0xc));  // 0x41c6c4..0x41c6d7: push 0xc; push 9; ...; push 2; call 0x4481a5
            esi.setBodyLine(4, G.data_4a0cc0.getString(9, 0xd));  // 0x41c6dc..0x41c6ef: push 0xd; push 9; ...; push 4; call 0x4481a5
            this.replaceInfoWindow(esi, 0);                        // 0x41c6f4..0x41c6f9: push 0; push esi; mov ecx, ebx; call 0x41ea00
            this.startNetScreen.clearChosenButton();                     // 0x41c6fe..0x41c701: mov ecx, [ebx+0x38]; call 0x434322
            return 0;                                       // 0x41c706..0x41c70e: xor eax, eax; ret 4
        }
        // Shared block 0x41c711 (version mismatch): CInfoWindow with strings (9, 0xe..0x14)
        const loc_41c711 = () => {
            let w: any = crtOperatorNew(0x6c4);                      // 0x41c711..0x41c71e: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
            if (w) {                                        // 0x41c720..0x41c722: test esi, esi; je 0x41c73e
                zeroInit(w, 'CInfoWindow');                 // decision X2: new memory is zero-filled (ctor sub_447a41)
                // 0x41c724..0x41c72f: push 1; push 0xe; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                const str = G.data_4a0cc0.getString(9, 0xe);
                // 0x41c734..0x41c73c: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41c724); mov esi, eax
                w = w.initInfoWindow(str, 1);
            }
            esi = w;
            edi = esi;                                      // 0x41c73e: mov edi, esi
            // 0x41c740..0x41c74f: test edi, edi; je 0x41c751; push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41c776
            if (!edi || esi.openInfoWindow(this.directDraw) === 0) {
                return loc_41c751();
            }
            esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0xf));   // 0x41c776..0x41c789: push 0xf; push 9; call 0x467000; push eax; push 0; mov ecx, esi; call 0x4481a5
            esi.setBodyLine(1, G.data_4a0cc0.getString(9, 0x10));  // 0x41c78e..0x41c7a1: push 0x10; push 9; ...; push 1
            esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x11));  // 0x41c7a6..0x41c7b9: push 0x11; push 9; ...; push 2
            esi.setBodyLine(3, G.data_4a0cc0.getString(9, 0x12));  // 0x41c7be..0x41c7d1: push 0x12; push 9; ...; push 3
            esi.setBodyLine(5, G.data_4a0cc0.getString(9, 0x13));  // 0x41c7d6..0x41c7e9: push 0x13; push 9; ...; push 5
            esi.setBodyLine(6, G.data_4a0cc0.getString(9, 0x14));  // 0x41c7ee..0x41c801: push 0x14; push 9; ...; push 6
            this.replaceInfoWindow(esi, 0);                        // 0x41c806..0x41c80b: push 0; push esi; mov ecx, ebx; call 0x41ea00
            this.startNetScreen.clearChosenButton();                     // 0x41c810..0x41c813: mov ecx, [ebx+0x38]; call 0x434322
            return 0;                                       // 0x41c818..0x41c820: xor eax, eax; ret 4
        };
        // 0x41c4b3..0x41c4c1: mov ecx, esi; call 0x41eff0; cmp ax, word [0x476972]; je 0x41c50f (16-bit compare)
        if (u16(getGameRecordVersion(esi)) !== hi16u(G.data_476970)) {
            // 0x41c4c3..0x41c4d7: movsx ecx, word [0x476972]; inc ecx; push ecx; mov ecx, esi; call 0x41eff0; cwde; pop ecx;
            //                     cmp ecx, eax; jne 0x41c711
            const ecx_1 = (hi16s(G.data_476970) + 1) | 0;
            if (ecx_1 !== i16(getGameRecordVersion(esi))) {
                return loc_41c711();
            }
            // 0x41c4dd..0x41c4f1: mov ecx, esi; call 0x41eff0; cwde; cdq; xor eax, edx; and eax, 1; add edx, eax;
            //                     test edx, edx; jne 0x41c711 (signed remainder v % 2)
            const v = i16(getGameRecordVersion(esi));
            const edx = v >> 31;
            if (((edx + ((v ^ edx) & 1)) | 0) !== 0) {
                return loc_41c711();
            }
            if (lo16u(G.data_476970) !== 0) {               // 0x41c4f7..0x41c4ff: cmp word [0x476970], 0; jne 0x41c711
                return loc_41c711();
            }
            this.joinViaServer = 1;                             // 0x41c505: mov dword [ebx+0xd8], 1
        }
        // 0x41c50f: join request packet
        edi = crtOperatorNew(0x11c);                            // 0x41c50f..0x41c51c: push 0x11c; call 0x46a378; add esp, 4; mov edi, eax
        if (edi) {                                          // 0x41c51e..0x41c520: test edi, edi; je 0x41c52b
            zeroInit(edi, 'CBuffer256');                    // decision X2: new memory is zero-filled (ctor sub_43e618)
            edi = edi.initBuffer256();                          // 0x41c522..0x41c529: mov ecx, edi; call 0x43e618; mov edi, eax
        }
        if (!edi) {                                         // 0x41c52b..0x41c52d: test edi, edi; jne 0x41c53d
            return 1;                                       // 0x41c52f..0x41c53a: mov eax, 1; ret 4
        }
        const t_164 = this.listCommunication.getClientId();           // 0x41c53d..0x41c540: mov ecx, [ebx+0x64]; call 0x419180
        // push eax (0x41c545)
        const t_8 = getGameRecordId(esi);                        // 0x41c546..0x41c548: mov ecx, esi; call 0x4191a0
        // push eax (0x41c54d)
        edi.buildMsg01(t_8, t_164);                        // 0x41c54e..0x41c550: mov ecx, edi; call 0x43edc7
        const t_f8 = getGameRecordAddress(esi);                       // 0x41c555..0x41c557: mov ecx, esi; call 0x4191c0
        edi.setPeerAddress(t_f8);                              // 0x41c55c..0x41c55f: push eax; mov ecx, edi; call 0x4191e0
        this.listCommunication.queueOutgoingMessage(edi);                    // 0x41c564..0x41c568: push edi; mov ecx, [ebx+0x64]; call 0x4420a5
        this.hostAddress[0] = 0;                              // 0x41c56d: mov byte [ebx+0x80], 0
        this.clearScreen(1, 0, 0);                           // 0x41c574..0x41c57c: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        // 0x41c581..0x41c58b: lea ecx, [ebx+0x38]; mov edx, [ecx]; test edx, edx; mov [ebp-4], ecx; je 0x41c5a1
        if (this.startNetScreen) {
            this.startNetScreen.destroyStartNetScreen();                     // 0x41c58d..0x41c58f: mov ecx, edx; call 0x434260
            crtOperatorDelete(this.startNetScreen);                     // 0x41c594..0x41c59e: mov ecx, [ebp-4]; push [ecx]; call 0x46af0c; add esp, 4
        }
        this.startNetScreen = 0;                                 // 0x41c5a1..0x41c5a4: mov ecx, [ebp-4]; mov dword [ecx], 0
        let var_24: any = crtOperatorNew(0x29c);                     // 0x41c5aa..0x41c5b9: push 0x29c; call 0x46a378; add esp, 4; test eax, eax; mov [ebp-0x24], eax
        if (var_24) {                                       // 0x41c5bc: je 0x41c5c8
            zeroInit(var_24, 'CJoinGameScreen');            // decision X2: new memory is zero-filled (ctor sub_417860)
            var_24 = var_24.initJoinGameScreen();                    // 0x41c5be..0x41c5c5: mov ecx, eax; call 0x417860; mov [ebp-0x24], eax
        }
        this.joinGameScreen = var_24;                            // 0x41c5c8..0x41c5cb: mov ecx, [ebp-0x24]; mov [ebx+0x34], ecx
        // 0x41c5ce..0x41c5df: test ecx, ecx; je 0x41c823; push [ebx]; call 0x417ac0; test eax, eax; je 0x41c823
        if (!var_24 || var_24.prepareSurfaces(this.directDraw) === 0) {
            // 0x41c823..0x41c82f: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
            PostMessageA(G.data_477998, 0x10, 0, 0);
            return 7;                                       // 0x41c835..0x41c840: mov eax, 7; ret 4
        }
        this.isJoinPending = 1;                                 // 0x41c5e5: mov dword [ebx+0xd4], 1
        this.joinRetryCount = 0;                                 // 0x41c5ef: mov dword [ebx+0xdc], 0
        return 0;                                           // 0x41c5f9..0x41c601: xor eax, eax; ret 4
    }

    // Port of sub_41c843 — PseudoC-result/sub_41c843.c; ghidra fcn.0041c843.c; disasm 0x41c843
    // thiscall (ecx = app), plain ret. Called from the world callback sub_4192f5 (code 0x400) @0x419303: passes the
    // player name to the world's +0x162 object, registers sub_419310 as world callback, creates the CGameScreen at
    // +0x4c (plus a CControl_Id03 added to the world when +0xd87c is set) and sets +0x48; on failure posts WM_CLOSE.
    // Returns eax as left by the last call (caller 0x419303 ignores it).
    /** Sets the player name, installs the world callback and creates the CGameScreen. */
    createGameScreen(): any {
        // 0x41c84c..0x41c852: lea ecx, [ebx+0xd878]; mov [ebp-4], ecx  (&this->field_0xd878)
        const edi = this.world.getLocalPlayer();           // 0x41c855..0x41c85c: mov ecx, [ecx]; call 0x43c184; mov edi, eax
        const name = this.config.getPlayerName();          // 0x41c85e..0x41c864: lea ecx, [ebx+0xd450]; call 0x414e20
        edi.setName(name);                        // 0x41c869..0x41c86e: push eax; mov ecx, edi; mov edx, [edi]; call [edx+0x78]
        this.clearScreen(1, 0, 0);                           // 0x41c871..0x41c879: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        // 0x41c87e..0x41c889: push ebx; push 0x419310 (code pointer, cdecl callback); mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x43af34
        this.world.setNotifyCallback(0x419310, this);
        let esi: any = crtOperatorNew(0xaf4);                        // 0x41c88e..0x41c89b: push 0xaf4; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                          // 0x41c89d..0x41c89f: test esi, esi; je 0x41c8aa
            zeroInit(esi, 'CGameScreen');                   // decision X2: new memory is zero-filled (ctor sub_4094b0)
            esi = esi.initGameScreen();                          // 0x41c8a1..0x41c8a8: mov ecx, esi; call 0x4094b0; mov esi, eax
        }
        this.gameScreen = esi;                               // 0x41c8aa: mov [ebx+0x4c], esi
        let eax: any = esi;
        if (esi) {                                          // 0x41c8ad..0x41c8af: test esi, esi; je 0x41c8fd
            eax = esi.startScreen(this.directDraw);           // 0x41c8b1..0x41c8b5: push [ebx]; mov ecx, esi; call 0x40a160
            if (eax !== 0) {                                // 0x41c8ba..0x41c8bc: test eax, eax; je 0x41c8fd
                if (this.isHost !== 0) {               // 0x41c8be..0x41c8c5: cmp dword [ebx+0xd87c], 0; je 0x41c8ef
                    esi = crtOperatorNew(0x10);                 // 0x41c8c7..0x41c8d1: push 0x10; call 0x46a378; add esp, 4; mov esi, eax
                    eax = esi;
                    if (esi) {                              // 0x41c8d3..0x41c8d5: test esi, esi; je 0x41c8e0
                        zeroInit(esi, 'CControl_Id03');     // decision X2: new memory is zero-filled (ctor sub_404660)
                        esi = esi.initControlId03();              // 0x41c8d7..0x41c8de: mov ecx, esi; call 0x404660; mov esi, eax
                        eax = esi;
                    }
                    if (!esi) {                             // 0x41c8e0..0x41c8e2: test esi, esi; je 0x41c8fd
                        // 0x41c8fd..0x41c909: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
                        return PostMessageA(G.data_477998, 0x10, 0, 0);  // 0x41c90f..0x41c915: ret (eax = PostMessageA result)
                    }
                    // 0x41c8e4..0x41c8ea: push esi; mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x43b297
                    eax = this.world.issueCommand(esi);
                }
                this.isInGame = 1;                         // 0x41c8ef: mov dword [ebx+0x48], 1
                return eax;                                 // 0x41c8f6..0x41c8fc: ret
            }
        }
        // 0x41c8fd..0x41c909: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
        return PostMessageA(G.data_477998, 0x10, 0, 0);     // 0x41c90f..0x41c915: ret (eax = PostMessageA result)
    }

    // Port of sub_41c951 — PseudoC-result/sub_41c951.c; ghidra fcn.0041c951.c; disasm 0x41c951
    // thiscall (ecx = app, s0 = hWnd, s1, s2), ret 0xc. Forwards (s1, s2) to the join screen (+0x34) sub_418500; on
    // result 1 tears the screens down (sub_419d00(0)) and creates the CStartNetScreen at +0x38; on failure posts
    // WM_CLOSE to s0. Returns eax as left by the last call.
    /** Forwards a click to the join screen; on exit tears down and opens the start-net screen. */
    handleJoinScreenClick(hwnd: any, x: any, y: any): any {
        // 0x41c958..0x41c961: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [ebx+0x34]; call 0x418500
        let eax: any = this.joinGameScreen.handleMouseDown(x, y);
        if (eax !== 1) {                                    // 0x41c966..0x41c969: cmp eax, 1; jne 0x41c9bd
            return eax;                                     // 0x41c9bd..0x41c9c0: ret 0xc
        }
        eax = this.teardownGameSession(0);                           // 0x41c96b..0x41c96f: push 0; mov ecx, ebx; call 0x419d00
        if (eax === 0) {                                    // 0x41c974..0x41c976: test eax, eax; jne 0x41c9a8
            let esi: any = crtOperatorNew(0x2dc);                    // 0x41c978..0x41c985: push 0x2dc; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41c987..0x41c989: test esi, esi; je 0x41c994
                zeroInit(esi, 'CStartNetScreen');           // decision X2: new memory is zero-filled (ctor sub_433db0)
                esi = esi.initStartNetScreen();                      // 0x41c98b..0x41c992: mov ecx, esi; call 0x433db0; mov esi, eax
            }
            this.startNetScreen = esi;                           // 0x41c994: mov [ebx+0x38], esi
            if (esi) {                                      // 0x41c997..0x41c999: test esi, esi; je 0x41c9a8
                eax = prepareStartNetScreen(esi, this.directDraw);       // 0x41c99b..0x41c99f: push [ebx]; mov ecx, esi; call 0x434340
                if (eax !== 0) {                            // 0x41c9a4..0x41c9a6: test eax, eax; jne 0x41c9bd
                    return eax;                             // 0x41c9bd..0x41c9c0: ret 0xc
                }
            }
        }
        // 0x41c9a8..0x41c9b1: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
        return PostMessageA(hwnd, 0x10, 0, 0);                // 0x41c9b7..0x41c9ba: ret 0xc (eax = PostMessageA result)
    }

    // Port of sub_41c9c3 — PseudoC-result/sub_41c9c3.c; ghidra fcn.0041c9c3.c; disasm 0x41c9c3
    // thiscall (ecx = app), plain ret. Join by address: if the +0x80 host string is set, drop everything up to and
    // including its first '/', create the client comm object at +0xe0 and connect to (+0x80, +0xd0); on connect
    // failure, or when the retry counter +0xdc exceeds 3, show a CInfoWindow. Returns eax as left on each path
    // (caller 0x41af50 ignores it).
    /** Creates a client comm object and connects to the host address; shows errors on failure. */
    tryJoinByAddress(): any {
        const var_110 = new Int8Array(0x100);               // stack char [ebp-0x110..ebp-0x11] (uninitialised; written by strcpy/sprintf before any read)
        let eax: any = this.hostAddress;                           // 0x41c9d1: lea eax, [ebx+0x80]
        const var_10 = this.hostAddress;                      // 0x41c9da: mov [ebp-0x10], eax
        let esi: any = 0;
        let edi: any = 0;
        // Shared tail 0x41cbbd: pop; ret
        // Shared tail 0x41cc62: delete the InfoWindow (edi) if present, then 0x41cbbd.
        const loc_41cc62 = () => {
            if (!edi) {                                     // 0x41cc62..0x41cc64: test edi, edi; je 0x41cbbd
                return eax;
            }
            edi.releaseSurface();                                // 0x41cc6a..0x41cc6c: mov ecx, edi; call 0x447bf4
            crtOperatorDelete(edi);                                // 0x41cc71..0x41cc77: push edi; call 0x46af0c; add esp, 4
            // 0x41cc7a: jmp 0x41cbbd. UNVERIFIED: eax is operator delete's leftover (p - 4), not representable;
            // the only caller (0x41af50) does not read it.
            return;
        };
        if (var_10[0] !== 0) {                              // 0x41c9d7..0x41c9dd: cmp byte [eax], 0; je 0x41cb5a
            edi = 0;                                        // 0x41c9e3: xor edi, edi
            // 0x41c9e5..0x41c9f0: push eax; call 0x469274 strlen; add esp, 4; test eax, eax; je 0x41c9fe
            if (strlen(this.hostAddress) !== 0) {
                if (var_10[0] !== 0x2f) {                   // 0x41c9f2..0x41c9f8: mov ecx, [ebp-0x10]; cmp byte [ecx], 0x2f; jne 0x41cbc4
                    // 0x41cbc4..0x41cbc7: mov edi, [ebp-0x10]; mov esi, [ebp-0x10]  (esi as index into +0x80)
                    let i: any = 0;
                    for (;;) {
                        i = i + 1;                          // 0x41cbca: inc esi
                        // 0x41cbcb..0x41cbdd: push edi; call 0x469274; add esp, 4; add eax, ebx; add eax, 0x80;
                        //                     cmp eax, esi; jbe 0x41cbe4 (unsigned: &buf[len] <= &buf[i])
                        if (ule(strlen(var_10), i)) {
                            break;
                        }
                        if (var_10[i] === 0x2f) {           // 0x41cbdf..0x41cbe2: cmp byte [esi], 0x2f; jne 0x41cbca
                            break;
                        }
                    }
                    edi = i;                                // 0x41cbe4..0x41cbec: mov edi, esi; lea ecx, [ebx+0x80]; sub edi, ecx
                    // 0x41cbee: jmp 0x41c9fe
                }
            }
            // 0x41c9fe..0x41ca12: lea ecx, [ebx+0x80]; push ecx; mov [ebp-0xc], ecx; call 0x469274; add esp, 4;
            //                     cmp eax, edi; jbe 0x41ca3e (unsigned)
            const var_c = this.hostAddress;
            if (ugt(strlen(var_c), edi)) {
                // 0x41ca14..0x41ca26: mov ecx, ebx; add ecx, edi; add ecx, 0x81; push ecx; lea ecx, [ebp-0x110]; push ecx; call 0x469210 strcpy
                strcpy(var_110, this.hostAddress.subarray(edi + 1));
                // 0x41ca2b..0x41ca3b: lea ecx, [ebp-0x110]; push ecx; mov ecx, [ebp-0xc]; push ecx; call 0x469210 strcpy; add esp, 0x10
                strcpy(var_c, var_110);
            }
            if (this.shouldUseServerComm() !== 0) {                    // 0x41ca3e..0x41ca47: mov ecx, ebx; call 0x41c916; test eax, eax; je 0x41ca6d
                esi = crtOperatorNew(0x208);                    // 0x41ca49..0x41ca56: push 0x208; call 0x46a378; add esp, 4; mov esi, eax
                if (esi) {                                  // 0x41ca58..0x41ca5a: test esi, esi; je 0x41ca65
                    zeroInit(esi, 'CCUDPGameServerComm');   // decision X2: new memory is zero-filled (ctor sub_4651e4)
                    esi = esi.initCUDPGameServerComm();                  // 0x41ca5c..0x41ca63: mov ecx, esi; call 0x4651e4; mov esi, eax
                }
                this.gameComm = esi;                       // 0x41ca65: mov [ebx+0xe0], esi
                // 0x41ca6b: jmp 0x41ca8f
            } else {
                esi = crtOperatorNew(0x2c8);                    // 0x41ca6d..0x41ca7a: push 0x2c8; call 0x46a378; add esp, 4; mov esi, eax
                if (esi) {                                  // 0x41ca7c..0x41ca7e: test esi, esi; je 0x41ca89
                    zeroInit(esi, 'CCUDPGameCommunication'); // decision X2: new memory is zero-filled (ctor sub_458200)
                    esi = esi.initCUDPGameCommunication();                  // 0x41ca80..0x41ca87: mov ecx, esi; call 0x458200; mov esi, eax
                }
                this.gameComm = esi;                       // 0x41ca89: mov [ebx+0xe0], esi
            }
            const comm = this.gameComm;                    // 0x41ca8f: mov eax, [ebx+0xe0]
            // 0x41ca95..0x41caa6: test eax, eax; je 0x41cbf3; mov ecx, eax; mov eax, [eax]; call [eax+0xc]; test eax, eax; jne 0x41cbf3
            if (!comm || comm.openSocket() !== 0) {
                // 0x41cbf3..0x41cbff: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
                return PostMessageA(G.data_477998, 0x10, 0, 0);  // 0x41cc05..0x41cc0b: ret
            }
            if (this.shouldUseServerComm() !== 0) {                    // 0x41caac..0x41cab5: mov ecx, ebx; call 0x41c916; test eax, eax; je 0x41cad5
                // 0x41cab7..0x41cad1: movsx ecx, word [ebx+0xd0]; push ecx; lea ecx, [ebx+0x80]; push ecx;
                //                     mov ecx, [ebx+0xe0]; mov edx, [ecx]; call [edx+0x14]; mov esi, eax
                const c = this.gameComm;
                esi = c.start(this.hostAddress, i16(this.hostPort));
                // 0x41cad3: jmp 0x41cb44
            } else {
                // 0x41cad5..0x41cae9: push 0x12c; push 0; lea ecx, [ebx+0xe0]; mov [ebp-4], ecx; mov ecx, [ecx]; mov edx, [ecx]; call [edx+0x2c]
                let c: any = this.gameComm;
                c.setRetryTimeout(0, 0x12c);
                c = this.gameComm;                         // 0x41caec..0x41cafa: push 0x3e8; push 1; mov ecx, [ebp-4]; mov ecx, [ecx]; call [edx+0x2c]
                c.setRetryTimeout(1, 0x3e8);
                c = this.gameComm;                         // 0x41cafd..0x41cb0b: push 0x7d0; push 2; ...; call [edx+0x2c]
                c.setRetryTimeout(2, 0x7d0);
                c = this.gameComm;                         // 0x41cb0e..0x41cb1a: push 0x5dc; ...; call [edx+0x30]
                c.vt30(0x5dc);
                c = this.gameComm;                         // 0x41cb1d..0x41cb26: push 2; ...; call [edx+0x38]
                c.vt38(2);
                // 0x41cb29..0x41cb42: movsx ecx, word [ebx+0xd0]; push ecx; lea ecx, [ebx+0x80]; push ecx;
                //                     mov ecx, [ebp-4]; mov ecx, [ecx]; mov edx, [ecx]; call [edx+0x14]; mov esi, eax
                c = this.gameComm;
                esi = c.start(this.hostAddress, i16(this.hostPort));
            }
            if (esi !== 0) {                                // 0x41cb44..0x41cb46: test esi, esi; jne 0x41cc0c
                // 0x41cc0c: connect failed
                this.isJoinPending = 0;                         // 0x41cc0c..0x41cc0e: xor ecx, ecx; mov [ebx+0xd4], ecx
                this.joinViaServer = 0;                         // 0x41cc14: mov [ebx+0xd8], ecx
                esi = crtOperatorNew(0x6c4);                    // 0x41cc1a..0x41cc27: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
                eax = esi;
                if (esi) {                                  // 0x41cc29..0x41cc2b: test esi, esi; je 0x41cc47
                    zeroInit(esi, 'CInfoWindow');           // decision X2: new memory is zero-filled (ctor sub_447a41)
                    // 0x41cc2d..0x41cc38: push 1; push 0x15; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                    const str = G.data_4a0cc0.getString(9, 0x15);
                    // 0x41cc3d..0x41cc45: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41cc2d); mov esi, eax
                    esi = esi.initInfoWindow(str, 1);
                    eax = esi;
                }
                edi = esi;                                  // 0x41cc47: mov edi, esi
                if (edi) {                                  // 0x41cc49..0x41cc4b: test edi, edi; je 0x41cc5a
                    eax = esi.openInfoWindow(this.directDraw);   // 0x41cc4d..0x41cc51: push [ebx]; mov ecx, esi; call 0x447c10
                    if (eax !== 0) {                        // 0x41cc56..0x41cc58: test eax, eax; jne 0x41ccd8
                        // 0x41ccd8..0x41ccf5: lea ecx, [ebx+0x80]; push ecx; push 0x16; push 9; mov ecx, 0x4a0cc0; call 0x467000;
                        //                     push eax; lea ecx, [ebp-0x110]; push ecx; call 0x46956c sprintf
                        //                     (3 cdecl slots, popped by `add esp, 0xc` @0x41cd2c)
                        sprintf(var_110, G.data_4a0cc0.getString(9, 0x16), this.hostAddress);
                        esi.setBodyLine(0, var_110);        // 0x41ccfa..0x41cd05: lea ecx, [ebp-0x110]; push ecx; push 0; mov ecx, esi; call 0x4481a5
                        esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x17));  // 0x41cd0a..0x41cd1d: push 0x17; push 9; call 0x467000; push eax; push 2; call 0x4481a5
                        return this.replaceInfoWindow(esi, 3);     // 0x41cd22..0x41cd35: push 3; push esi; mov ecx, ebx; call 0x41ea00; add esp, 0xc; ret
                    }
                }
                if (!esi) {                                 // 0x41cc5a..0x41cc5c: test esi, esi; je 0x41cbbd
                    return eax;
                }
                return loc_41cc62();                        // 0x41cc62
            }
            eax = 0;                                        // 0x41cb4c: xor eax, eax
            this.isJoinPending = eax;                           // 0x41cb4e: mov [ebx+0xd4], eax
            this.joinViaServer = eax;                           // 0x41cb54: mov [ebx+0xd8], eax
        }
        // 0x41cb5a: retry counter
        if (this.joinRetryCount <= 3) {                          // 0x41cb5a..0x41cb61: cmp dword [ebx+0xdc], 3; jle 0x41cbbd (signed)
            return eax;                                     // 0x41cbbd..0x41cbc3: ret
        }
        this.isJoinPending = 0;                                 // 0x41cb63..0x41cb65: xor ecx, ecx; mov [ebx+0xd4], ecx
        this.joinViaServer = 0;                                 // 0x41cb6b: mov [ebx+0xd8], ecx
        esi = crtOperatorNew(0x6c4);                            // 0x41cb71..0x41cb7e: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
        eax = esi;
        if (esi) {                                          // 0x41cb80..0x41cb82: test esi, esi; je 0x41cb9e
            zeroInit(esi, 'CInfoWindow');                   // decision X2: new memory is zero-filled (ctor sub_447a41)
            // 0x41cb84..0x41cb8f: push 1; push 0x18; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
            const str = G.data_4a0cc0.getString(9, 0x18);
            // 0x41cb94..0x41cb9c: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41cb84); mov esi, eax
            esi = esi.initInfoWindow(str, 1);
            eax = esi;
        }
        edi = esi;                                          // 0x41cb9e: mov edi, esi
        if (edi) {                                          // 0x41cba0..0x41cba2: test edi, edi; je 0x41cbb5
            eax = esi.openInfoWindow(this.directDraw);           // 0x41cba4..0x41cba8: push [ebx]; mov ecx, esi; call 0x447c10
            if (eax !== 0) {                                // 0x41cbad..0x41cbaf: test eax, eax; jne 0x41cc7f
                esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0x19));  // 0x41cc7f..0x41cc92: push 0x19; push 9; call 0x467000; push eax; push 0; mov ecx, esi; call 0x4481a5
                esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x1a));  // 0x41cc97..0x41ccaa: push 0x1a; push 9; ...; push 2
                esi.setBodyLine(3, G.data_4a0cc0.getString(9, 0x1b));  // 0x41ccaf..0x41ccc2: push 0x1b; push 9; ...; push 3
                return this.replaceInfoWindow(esi, 3);             // 0x41ccc7..0x41ccd7: push 3; push esi; mov ecx, ebx; call 0x41ea00; ret
            }
        }
        if (esi) {                                          // 0x41cbb5..0x41cbb7: test esi, esi; jne 0x41cc62
            return loc_41cc62();
        }
        return eax;                                         // 0x41cbbd..0x41cbc3: ret
    }

    // Port of sub_41cd36 — PseudoC-result/sub_41cd36.c; ghidra fcn.0041cd36.c; disasm 0x41cd36
    // thiscall (ecx = app, s0 = host address (char*) or 0), ret 4. Called from sub_419f10 @0x41a285.
    // Creates the CCListCommunication at +0x64 if missing. s0 == 0 (+0xd87c = 1, host): client comm object at +0xe0
    // configured from CAppConfig, started, then the new-game screen at +0x30. s0 != 0 (+0xd87c = 0, join): join screen
    // at +0x34, copy s0 to +0x80, comm object at +0xe0 connected to (+0x80, 0x2a08). Returns 1 on success, else 0.
    /** Hosts (no address) or joins the given host at launch; returns 1 on success. */
    startNetworkFromCommandLine(hostAddress: any): any {
        const var_128 = new Int8Array(0x104);               // stack char [ebp-0x128..ebp-0x25] (uninitialised; written by sprintf before any read)
        let esi: any;
        if (this.listCommunication === 0) {                         // 0x41cd43..0x41cd47: cmp dword [ebx+0x64], 0; jne 0x41cd84
            esi = crtOperatorNew(0x194);                        // 0x41cd49..0x41cd56: push 0x194; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41cd58..0x41cd5a: test esi, esi; je 0x41cd6a
                zeroInit(esi, 'CCListCommunication');       // decision X2: new memory is zero-filled (ctor sub_440001)
                esi = esi.initListCommunication(0x31de);              // 0x41cd5c..0x41cd68: push 0x31de; mov ecx, esi; call 0x440001; mov esi, eax
            }
            this.listCommunication = esi;                           // 0x41cd6a: mov [ebx+0x64], esi
            if (!esi) {                                     // 0x41cd6d..0x41cd6f: test esi, esi; je 0x41d105
                return 0;                                   // 0x41d105..0x41d10c: xor eax, eax; ret 4
            }
            if (esi.start() !== 0) {                    // 0x41cd75..0x41cd7e: mov ecx, esi; call 0x440c90; test eax, eax; jne 0x41d105
                return 0;                                   // 0x41d105..0x41d10c: xor eax, eax; ret 4
            }
        }
        if (hostAddress === 0) {                                     // 0x41cd84..0x41cd88: cmp dword [ebp+8], 0; jne 0x41cd96
            this.isHost = 1;                           // 0x41cd8a: mov dword [ebx+0xd87c], 1
        } else {
            this.isHost = 0;                           // 0x41cd96: mov dword [ebx+0xd87c], 0
        }
        if (this.isHost !== 0) {                       // 0x41cda0..0x41cda7: cmp dword [ebx+0xd87c], 0; je 0x41cedb
            this.clearScreen(1, 0, 0);                       // 0x41cdad..0x41cdb5: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
            esi = crtOperatorNew(0x2c8);                        // 0x41cdba..0x41cdc7: push 0x2c8; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41cdc9..0x41cdcb: test esi, esi; je 0x41cdd6
                zeroInit(esi, 'CCUDPGameCommunication');    // decision X2: new memory is zero-filled (ctor sub_458200)
                esi = esi.initCUDPGameCommunication();                      // 0x41cdcd..0x41cdd4: mov ecx, esi; call 0x458200; mov esi, eax
            }
            // 0x41cdd6..0x41cde3: lea ecx, [ebx+0xe0]; mov [ecx], esi; test esi, esi; mov [ebp-0x24], ecx; mov [ebp-0x20], esi
            this.gameComm = esi;
            if (!esi) {                                     // 0x41cde6: je 0x41d031
                // 0x41d031..0x41d03c: push 1; push 0x1f; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                const str = G.data_4a0cc0.getString(9, 0x1f);
                // 0x41d041..0x41d047: push eax; call 0x437280 (2nd slot = the leftover push 1 @0x41d031); add esp, 8
                appendErrorLog(str, 1);
                return 0;                                   // 0x41d04a..0x41d051: xor eax, eax; ret 4
            }
            if (esi.openSocket() !== 0) {               // 0x41cdec..0x41cdf5: mov ecx, esi; mov eax, [ecx]; call [eax+0xc]; test eax, eax; jne 0x41d105
                return 0;                                   // 0x41d105..0x41d10c: xor eax, eax; ret 4
            }
            Sleep(0x64);                                    // 0x41cdfb..0x41cdfd: push 0x64; call [0x401f14] Sleep
            const var_1c = this.config;                // 0x41ce05..0x41ce0b: lea ecx, [ebx+0xd450]; mov [ebp-0x1c], ecx
            let r: any = var_1c.getCommSetting(0);                  // 0x41ce03..0x41ce0e: push 0; call 0x41f010
            let c: any = this.gameComm;                         // 0x41ce13..0x41ce1d: push eax; push 0; mov eax, [ebp-0x24]; mov ecx, [eax]; mov edx, [ecx]; call [edx+0x2c]
            c.setRetryTimeout(0, r);
            r = var_1c.getCommSetting(1);                      // 0x41ce20..0x41ce25: push 1; mov ecx, [ebp-0x1c]; call 0x41f010
            c = this.gameComm;                             // 0x41ce2a..0x41ce34: push eax; push 1; ...; call [edx+0x2c]
            c.setRetryTimeout(1, r);
            r = var_1c.getCommSetting(2);                      // 0x41ce37..0x41ce3c: push 2; mov ecx, [ebp-0x1c]; call 0x41f010
            c = this.gameComm;                             // 0x41ce41..0x41ce4b: push eax; push 2; ...; call [edx+0x2c]
            c.setRetryTimeout(2, r);
            r = var_1c.getCommSetting(3);                      // 0x41ce4e..0x41ce53: push 3; mov ecx, [ebp-0x1c]; call 0x41f010
            c = this.gameComm;                             // 0x41ce58..0x41ce60: push eax; ...; call [edx+0x30]
            c.vt30(r);
            r = var_1c.getCommSetting(4);                      // 0x41ce63..0x41ce68: push 4; mov ecx, [ebp-0x1c]; call 0x41f010
            c = this.gameComm;                             // 0x41ce6d..0x41ce75: push eax; ...; call [edx+0x38]
            c.vt38(r);
            c = this.gameComm;                             // 0x41ce78..0x41ce86: push 0x2a08; push 0; mov eax, [ebp-0x24]; mov ecx, [eax]; mov eax, [ecx]; call [eax+0x14]
            if (c.start(0, 0x2a08) !== 0) {       // 0x41ce89..0x41ce8b: test eax, eax; jne 0x41d054
                // 0x41d054..0x41d05f: push 1; push 0x20; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                const str = G.data_4a0cc0.getString(9, 0x20);
                // 0x41d064..0x41d069: push eax; push 1; mov ecx, ebx; call 0x419c00 (3rd slot = the leftover push 1 @0x41d054)
                this.clearScreen(1, str, 1);
                return 0;                                   // 0x41d06e..0x41d075: xor eax, eax; ret 4
            }
            esi = crtOperatorNew(0x510);                        // 0x41ce91..0x41ce9e: push 0x510; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41cea0..0x41cea2: test esi, esi; je 0x41cead
                zeroInit(esi, 'CNewGameScreen');            // decision X2: new memory is zero-filled (ctor sub_424360)
                esi = esi.initNewGameScreen();                      // 0x41cea4..0x41ceab: mov ecx, esi; call 0x424360; mov esi, eax
            }
            this.newGameScreen = esi;                           // 0x41cead: mov [ebx+0x30], esi
            // 0x41ceb0..0x41cec3: test esi, esi; je 0x41d078; push [ebx]; mov ecx, esi; call 0x424950; test eax, eax; je 0x41d078
            if (!esi || esi.loadMapListAndBitmaps(this.directDraw) === 0) {
                // 0x41d078..0x41d083: push 1; push 0x21; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                const str = G.data_4a0cc0.getString(9, 0x21);
                // 0x41d088..0x41d08e: push eax; call 0x437280 (2nd slot = the leftover push 1 @0x41d078); add esp, 8
                appendErrorLog(str, 1);
                return 0;                                   // 0x41d091..0x41d098: xor eax, eax; ret 4
            }
            this.clearScreen(0, 0, 0);                       // 0x41cec9..0x41ced1: push 0; push 0; push 0; mov ecx, ebx; call 0x419c00
            return 1;                                       // 0x41ced6: jmp 0x41d024; 0x41d024..0x41d02e: mov eax, 1; ret 4
        }

        // 0x41cedb: join path
        this.clearScreen(1, 0, 0);                           // 0x41cedb..0x41cee3: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        esi = crtOperatorNew(0x29c);                            // 0x41cee8..0x41cef5: push 0x29c; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                          // 0x41cef7..0x41cef9: test esi, esi; je 0x41cf04
            zeroInit(esi, 'CJoinGameScreen');               // decision X2: new memory is zero-filled (ctor sub_417860)
            esi = esi.initJoinGameScreen();                          // 0x41cefb..0x41cf02: mov ecx, esi; call 0x417860; mov esi, eax
        }
        this.joinGameScreen = esi;                               // 0x41cf04: mov [ebx+0x34], esi
        if (!esi) {                                         // 0x41cf07..0x41cf09: test esi, esi; je 0x41d105
            return 0;                                       // 0x41d105..0x41d10c: xor eax, eax; ret 4
        }
        if (esi.prepareSurfaces(this.directDraw) === 0) {         // 0x41cf0f..0x41cf1a: push [ebx]; mov ecx, esi; call 0x417ac0; test eax, eax; je 0x41d105
            return 0;                                       // 0x41d105..0x41d10c: xor eax, eax; ret 4
        }
        const var_10 = this.hostAddress;                      // 0x41cf23..0x41cf2a: lea ecx, [ebx+0x80]; push ecx; mov [ebp-0x10], ecx
        // 0x41cf20..0x41cf2d: push [ebp+8]; ...; call 0x469210 strcpy (2 cdecl slots, popped by `add esp, 8` @0x41cf4e)
        // UNVERIFIED: original can overflow +0x80 (char[0x50]) here — strcpy has no capacity check (X8).
        strcpy(var_10, hostAddress);
        esi = crtOperatorNew(0x2c8);                            // 0x41cf32..0x41cf3f: push 0x2c8; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                          // 0x41cf41..0x41cf43: test esi, esi; je 0x41cf4e
            zeroInit(esi, 'CCUDPGameCommunication');        // decision X2: new memory is zero-filled (ctor sub_458200)
            esi = esi.initCUDPGameCommunication();                          // 0x41cf45..0x41cf4c: mov ecx, esi; call 0x458200; mov esi, eax
        }
        // 0x41cf4e..0x41cf5e: add esp, 8; lea ecx, [ebx+0xe0]; mov [ecx], esi; test esi, esi; mov [ebp-0xc], ecx; mov [ebp-8], esi
        this.gameComm = esi;
        if (!esi) {                                         // 0x41cf61: je 0x41d105
            return 0;                                       // 0x41d105..0x41d10c: xor eax, eax; ret 4
        }
        if (esi.openSocket() !== 0) {                   // 0x41cf67..0x41cf70: mov ecx, esi; mov eax, [ecx]; call [eax+0xc]; test eax, eax; jne 0x41d105
            return 0;                                       // 0x41d105..0x41d10c: xor eax, eax; ret 4
        }
        const var_4 = this.config;                     // 0x41cf78..0x41cf7e: lea ecx, [ebx+0xd450]; mov [ebp-4], ecx
        let r: any = var_4.getCommSetting(0);                       // 0x41cf76..0x41cf81: push 0; call 0x41f010
        let c: any = this.gameComm;                             // 0x41cf86..0x41cf90: push eax; push 0; mov eax, [ebp-0xc]; mov ecx, [eax]; mov edx, [ecx]; call [edx+0x2c]
        c.setRetryTimeout(0, r);
        r = var_4.getCommSetting(1);                           // 0x41cf93..0x41cf98: push 1; mov ecx, [ebp-4]; call 0x41f010
        c = this.gameComm;                                 // 0x41cf9d..0x41cfa7: push eax; push 1; ...; call [edx+0x2c]
        c.setRetryTimeout(1, r);
        r = var_4.getCommSetting(2);                           // 0x41cfaa..0x41cfaf: push 2; mov ecx, [ebp-4]; call 0x41f010
        c = this.gameComm;                                 // 0x41cfb4..0x41cfbe: push eax; push 2; ...; call [edx+0x2c]
        c.setRetryTimeout(2, r);
        r = var_4.getCommSetting(3);                           // 0x41cfc1..0x41cfc6: push 3; mov ecx, [ebp-4]; call 0x41f010
        c = this.gameComm;                                 // 0x41cfcb..0x41cfd3: push eax; ...; call [edx+0x30]
        c.vt30(r);
        // 0x41cfd6..0x41cfdb: push 2; mov ecx, [ebp-4]; call 0x41f010 — index 2 here (the host path above uses 4 @0x41ce63)
        r = var_4.getCommSetting(2);
        c = this.gameComm;                                 // 0x41cfe0..0x41cfe8: push eax; ...; call [edx+0x38]
        c.vt38(r);
        c = this.gameComm;                                 // 0x41cfeb..0x41cffb: push 0x2a08; mov eax, [ebp-0x10]; push eax; mov eax, [ebp-0xc]; mov ecx, [eax]; mov eax, [ecx]; call [eax+0x14]
        if (c.start(var_10, 0x2a08) === 0) {      // 0x41cffe..0x41d000: test eax, eax; jne 0x41d09b
            this.joinRetryCount = 0;                             // 0x41d006: mov dword [ebx+0xdc], 0
            this.isJoinPending = 0;                             // 0x41d010: mov dword [ebx+0xd4], 0
            this.joinViaServer = 0;                             // 0x41d01a: mov dword [ebx+0xd8], 0
            return 1;                                       // 0x41d024..0x41d02e: mov eax, 1; ret 4
        }
        // 0x41d09b: connect failed
        this.isJoinPending = 0;                                 // 0x41d09b..0x41d09d: xor ecx, ecx; mov [ebx+0xd4], ecx
        this.joinViaServer = 0;                                 // 0x41d0a3: mov [ebx+0xd8], ecx
        this.joinRetryCount = 0;                                 // 0x41d0a9: mov [ebx+0xdc], ecx
        esi = crtOperatorNew(0x6c4);                            // 0x41d0af..0x41d0bc: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                          // 0x41d0be..0x41d0c0: test esi, esi; je 0x41d0dc
            zeroInit(esi, 'CInfoWindow');                   // decision X2: new memory is zero-filled (ctor sub_447a41)
            // 0x41d0c2..0x41d0cd: push 1; push 0x22; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
            const str = G.data_4a0cc0.getString(9, 0x22);
            // 0x41d0d2..0x41d0da: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41d0c2); mov esi, eax
            esi = esi.initInfoWindow(str, 1);
        }
        // 0x41d0dc..0x41d0eb: test esi, esi; je 0x41d0ed; push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41d10f
        if (esi && esi.openInfoWindow(this.directDraw) !== 0) {
            // 0x41d10f..0x41d12c: lea ecx, [ebx+0x80]; push ecx; push 0x23; push 9; mov ecx, 0x4a0cc0; call 0x467000;
            //                     push eax; lea ecx, [ebp-0x128]; push ecx; call 0x46956c sprintf
            //                     (3 cdecl slots, popped by `add esp, 0xc` @0x41d163)
            sprintf(var_128, G.data_4a0cc0.getString(9, 0x23), this.hostAddress);
            esi.setBodyLine(0, var_128);                    // 0x41d131..0x41d13c: lea ecx, [ebp-0x128]; push ecx; push 0; mov ecx, esi; call 0x4481a5
            esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x24));  // 0x41d141..0x41d154: push 0x24; push 9; call 0x467000; push eax; push 2; call 0x4481a5
            this.replaceInfoWindow(esi, 3);                        // 0x41d159..0x41d15e: push 3; push esi; mov ecx, ebx; call 0x41ea00
            return 0;                                       // 0x41d166..0x41d16d: xor eax, eax; ret 4
        }
        if (esi) {                                          // 0x41d0ed..0x41d0ef: test esi, esi; je 0x41d105
            if (esi) {                                      // 0x41d0f1..0x41d0f3: test esi, esi; je 0x41d105
                esi.releaseSurface();                            // 0x41d0f5..0x41d0f7: mov ecx, esi; call 0x447bf4
                crtOperatorDelete(esi);                            // 0x41d0fc..0x41d102: push esi; call 0x46af0c; add esp, 4
            }
        }
        return 0;                                           // 0x41d105..0x41d10c: xor eax, eax; ret 4
    }

    // Port of sub_41d170 — PseudoC-result/sub_41d170.c; ghidra fcn.0041d170.c; disasm 0x41d170
    // thiscall (this = app, s0 = hWnd, s1/s2 = message words passed on to the licence screen), ret 0xc.
    /** Forwards a click to the licence screen; on accept opens the start-net screen. */
    handleLicenceScreenClick(hwnd: any, x: any, y: any): any {
        // 0x41d17a..0x41d186: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [ebx+0xe8b4]; call 0x45cd91
        let eax: any = this.licenceScreen.handleClick(x, y);
        if (eax <= 0) {                                          // 0x41d18b..0x41d18d: test eax, eax; jle 0x41d24d (signed)
            return eax;                                          // 0x41d24d..0x41d252: ret 0xc
        }
        let toClose: any = false;                                     // target 0x41d236
        if (this.listCommunication === 0) {                              // 0x41d193..0x41d197: cmp dword [ebx+0x64], 0; jne 0x41d1cc
            let esi: any = crtOperatorNew(0x194);                         // 0x41d199..0x41d1a6: push 0x194; call 0x46a378 (operator new)
            if (esi) {                                           // 0x41d1a8..0x41d1aa: test esi, esi; je 0x41d1ba
                zeroInit(esi, 'CCListCommunication');            // decision X2: new memory is zero-filled
                esi = esi.initListCommunication(0x31de);                   // 0x41d1ac..0x41d1b8: push 0x31de; mov ecx, esi; call 0x440001; mov esi, eax
            }
            this.listCommunication = esi;                                // 0x41d1ba: mov [ebx+0x64], esi
            if (!esi) {                                          // 0x41d1bd..0x41d1bf: test esi, esi; je 0x41d236
                toClose = true;
            } else if (esi.start() !== 0) {                  // 0x41d1c1..0x41d1ca: mov ecx, esi; call 0x440c90; test eax, eax; jne 0x41d236
                toClose = true;
            }
        }
        if (!toClose) {
            // 0x41d1cc
            let esi: any = crtOperatorNew(0x2dc);                         // 0x41d1cc..0x41d1d9: push 0x2dc; call 0x46a378 (operator new)
            if (esi) {                                           // 0x41d1db..0x41d1dd: test esi, esi; je 0x41d1e8
                zeroInit(esi, 'CStartNetScreen');                // decision X2: new memory is zero-filled
                esi = esi.initStartNetScreen();                           // 0x41d1df..0x41d1e6: mov ecx, esi; call 0x433db0; mov esi, eax
            }
            this.startNetScreen = esi;                                // 0x41d1e8: mov [ebx+0x38], esi
            this.clearScreen(1, 0, 0);                            // 0x41d1eb..0x41d1f3: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
            // 0x41d1f8..0x41d202: lea ecx, [ebx+0xe8b4]; mov edx, [ecx]; test edx, edx; mov [ebp-4], ecx
            const edx = this.licenceScreen;
            if (edx) {                                           // 0x41d205: je 0x41d21b
                edx.destroyLicenceScreen();                                 // 0x41d207..0x41d209: mov ecx, edx; call 0x45c8b1
                crtOperatorDelete(this.licenceScreen);                    // 0x41d20e..0x41d218: mov ecx, [ebp-4]; push [ecx]; call 0x46af0c; add esp, 4
            }
            this.licenceScreen = 0;                                // 0x41d21b..0x41d21e: mov ecx, [ebp-4]; mov dword [ecx], 0
            const c = this.startNetScreen;                            // 0x41d224: mov ecx, [ebx+0x38]
            if (c) {                                             // 0x41d227..0x41d229: test ecx, ecx; je 0x41d236
                eax = prepareStartNetScreen(c, this.directDraw);              // 0x41d22b..0x41d22d: push [ebx]; call 0x434340
                if (eax !== 0) {                                 // 0x41d232..0x41d234: test eax, eax; jne 0x41d24d
                    return eax;                                  // 0x41d24d..0x41d252: ret 0xc
                }
            }
        }
        // 0x41d236..0x41d23f: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
        return PostMessageA(hwnd, 0x10, 0, 0);                     // 0x41d245..0x41d24a: ret 0xc (eax = PostMessageA result)
    }

    // Port of sub_41d255 — PseudoC-result/sub_41d255.c; ghidra fcn.0041d255.c; disasm 0x41d255
    // thiscall (this = app, s0 = mode, read as `movsx eax, word [ebp+8]`), ret 4.
    // Mode 1: (re)load every slot from the name table 0x478700; mode 2: release every slot; any other mode: load
    // from the name table 0x477a1c (slots whose name pointer is 0 are released instead).
    /** Loads all sound slots from a name table (mode 1 or other) or releases them (mode 2). */
    loadSoundSlots(mode: any): any {
        const var_11c = new Uint8Array(0x100);                   // [ebp-0x11c..ebp-0x1d]: sprintf buffer (frame layout, §12c)
        if (this.directSound === 0) {                              // 0x41d263..0x41d26a: cmp dword [edx+0xe4], 0; je 0x41d383
            return;                                              // eax not set: original returns caller's stale eax
        }
        const eax = i16(mode);                                     // 0x41d270: movsx eax, word [ebp+8]
        if (eax === 1) {                                         // 0x41d274..0x41d277: cmp eax, 1; je 0x41d287
            // 0x41d287..0x41d2a6: ebx = 0; [ebp-0x1c] = &edx[0xe8]; [ebp-0x18] = &edx[0xe4]; [ebp-0x14] = &edx[0xd450];
            // esi = 0 (byte offset into the slot array); edi = 0x478700 (name table)
            let ebx: any = 0;
            let edi: any = 0x478700;
            for (;;) {
                const slot = this.soundSlots[ebx];                // 0x41d2ab..0x41d2b0: mov ecx, esi; add ecx, [ebp-0x1c]; mov [ebp-4], ecx
                slot.unloadSound();                                // 0x41d2b3: call 0x4085b3
                const name = ro_u32(edi);                        // 0x41d2b8: mov ecx, [edi] (read-only pointer table, _globals.md 0x478700)
                if (name !== 0) {                                // 0x41d2ba..0x41d2bc: test ecx, ecx; je 0x41d30b
                    // 0x41d2be..0x41d2c7: mov edx, [ebp-0x18]; push [edx]; push ecx; mov ecx, [ebp-4]; call 0x4085f6
                    if (slot.loadSound(name, this.directSound) !== 0) { // 0x41d2cc..0x41d2ce: test eax, eax; je 0x41d2f8
                        // 0x41d2d0..0x41d2df: push ebx; push [edi]; push 0x478e6a ("%s (%ld) sound effect loading failed!");
                        // lea ecx, [ebp-0x11c]; push ecx; call 0x46956c (sprintf)
                        sprintf(var_11c, 0x478e6a, ro_u32(edi), ebx);
                        appendErrorLog(var_11c, 0xba6);              // 0x41d2e4..0x41d2f5: push 0xba6; lea ecx, [ebp-0x11c]; push ecx; call 0x437280; add esp, 0x18
                    }
                    const vol = this.config.getSoundVolume();    // 0x41d2f8..0x41d2fb: mov ecx, [ebp-0x14]; call 0x41ef70
                    this.soundSlots[ebx].setVolumeLevel(vol);        // 0x41d300..0x41d306: push eax; mov ecx, esi; add ecx, [ebp-0x1c]; call 0x4089a0
                }
                // 0x41d30b..0x41d314: add esi, 0x108; add edi, 4; inc ebx
                edi = edi + 4;
                ebx = ebx + 1;
                if (uge(ebx, 0xcd)) {                            // 0x41d315..0x41d31b: cmp ebx, 0xcd; jae 0x41d383
                    break;
                }
            }                                                    // 0x41d31d: jmp 0x41d2ab
            return;                                              // 0x41d383..0x41d389: ret 4 — eax not set by a final store: original returns stale eax
        }
        if (eax === 2) {                                         // 0x41d279..0x41d27c: cmp eax, 2; je 0x41d31f
            // 0x41d31f..0x41d325: ebx = &edx[0xe8]; esi = &edx[0xd450]
            let ebx: any = 0;                                         // element index of the pointer ebx
            for (;;) {
                this.soundSlots[ebx].unloadSound();                 // 0x41d32b..0x41d32d: mov ecx, ebx; call 0x4085b3
                ebx = ebx + 1;                                   // 0x41d332: add ebx, 0x108
                // 0x41d338..0x41d33a: cmp esi, ebx; jbe 0x41d383 (&edx[0xd450] <= &edx[0xe8 + ebx*0x108], unsigned)
                if (ule(0xd450, 0xe8 + Math.imul(ebx, 0x108))) {
                    break;
                }
            }                                                    // 0x41d33c: jmp 0x41d32b
            return;                                              // 0x41d383..0x41d389: ret 4 — eax not set by a final store: original returns stale eax
        }
        // 0x41d282: jmp 0x41d33e (every other mode)
        // 0x41d33e..0x41d35d: ebx = 0; [ebp-0x10] = &edx[0xe8]; [ebp-0xc] = &edx[0xe4]; [ebp-8] = &edx[0xd450];
        // esi = 0; edi = 0x477a1c (name table)
        let ebx: any = 0;
        let edi: any = 0x477a1c;
        for (;;) {
            if (ro_u32(edi) !== 0) {                             // 0x41d362..0x41d365: cmp dword [edi], 0; jne 0x41d38c (read-only table, _globals.md 0x477a1c)
                // 0x41d38c..0x41d398: mov ecx, [ebp-0xc]; push [ecx]; push [edi]; mov ecx, esi; add ecx, [ebp-0x10]; call 0x4085f6
                if (this.soundSlots[ebx].loadSound(ro_u32(edi), this.directSound) !== 0) { // 0x41d39d..0x41d39f: test eax, eax; je 0x41d3c9
                    // 0x41d3a1..0x41d3b0: push ebx; push [edi]; push 0x478e6a; lea ecx, [ebp-0x11c]; push ecx; call 0x46956c (sprintf)
                    sprintf(var_11c, 0x478e6a, ro_u32(edi), ebx);
                    appendErrorLog(var_11c, 0xbba);                  // 0x41d3b5..0x41d3c6: push 0xbba; lea ecx, [ebp-0x11c]; push ecx; call 0x437280; add esp, 0x18
                }
                const vol = this.config.getSoundVolume();        // 0x41d3c9..0x41d3cc: mov ecx, [ebp-8]; call 0x41ef70
                this.soundSlots[ebx].setVolumeLevel(vol);            // 0x41d3d1..0x41d3d7: push eax; mov ecx, esi; add ecx, [ebp-0x10]; call 0x4089a0
            } else {                                             // 0x41d3dc: jmp 0x41d371 (the branch above rejoins after the release)
                this.soundSlots[ebx].unloadSound();                 // 0x41d367..0x41d36c: mov ecx, esi; add ecx, [ebp-0x10]; call 0x4085b3
            }
            // 0x41d371..0x41d37a: add esi, 0x108; add edi, 4; inc ebx
            edi = edi + 4;
            ebx = ebx + 1;
            if (!ult(ebx, 0xcd)) {                               // 0x41d37b..0x41d381: cmp ebx, 0xcd; jb 0x41d362
                break;
            }
        }
        return;                                                  // 0x41d383..0x41d389: ret 4 — eax not set by a final store: original returns stale eax
    }

    // Port of sub_41d3e0 — PseudoC-result/sub_41d3e0.c; ghidra fcn.0041d3e0.c; disasm 0x41d3e0
    // thiscall (this = app, s0 = mode, s1 = char* message text, s2 = passed on to CGameScreen sub_40ffd0), ret 0xc.
    // Modes 2/3 open the info window at +0xd884 (if none is open) and fill up to 10 lines from s1.
    /** Opens an info window for kinds 2/3 and appends the message to the game screen log. */
    showGameMessage(kind: any, text: any, position: any): any {
        let eax: any = kind;                                            // 0x41d3f5: mov eax, [ebp+8]
        const var_10c = new Uint8Array(0x100);                   // [ebp-0x10c..ebp-0xd]: line buffer (frame layout, §12c)
        // 0x41d3f8..0x41d400: cmp eax, 2; je 0x41d406; cmp eax, 3; jne 0x41d528
        // 0x41d406..0x41d413: mov ecx, [ebp-0x110]; cmp dword [ecx+0xd884], 0; jne 0x41d528
        if ((eax === 2 || eax === 3) && this.infoWindow === 0) {
            if (eax === 3) {                                     // 0x41d419..0x41d41c: cmp eax, 3; jne 0x41d430
                this.hasWon = 1;                        // 0x41d41e..0x41d424: mov dword [eax+0xe890], 1
            } else {
                this.hasWon = 0;                        // 0x41d430..0x41d436: mov dword [eax+0xe890], 0
            }
            this.gameEndMessage[0] = 0x20;                      // 0x41d446: mov byte [ecx+0xd88c], 0x20
            this.gameEndMessage[1] = 0;                         // 0x41d44d: mov byte [ecx+0xd88d], 0
            let ebx: any = crtOperatorNew(0x6c4);                         // 0x41d454..0x41d461: push 0x6c4; call 0x46a378 (operator new); mov ebx, eax
            if (ebx) {                                           // 0x41d463..0x41d465: test ebx, ebx; je 0x41d481
                zeroInit(ebx, 'CInfoWindow');                    // decision X2: new memory is zero-filled
                // 0x41d467..0x41d472: push 1; push 0x25; push 9; mov ecx, 0x4a0cc0; call 0x467000 (ret 8: pops 9, 0x25)
                const str = G.data_4a0cc0.getString(9, 0x25);
                // 0x41d477..0x41d47a: push eax; mov ecx, ebx; call 0x447a41 — stack sharing (§7a): the `push 1` @0x41d467
                // left by sub_467000 is the second argument of sub_447a41
                ebx = ebx.initInfoWindow(str, 1);                   // 0x41d47f: mov ebx, eax
            }
            this.infoWindow = ebx;                          // 0x41d481..0x41d487: mov ecx, [ebp-0x110]; mov [ecx+0xd884], ebx
            if (ebx) {                                           // 0x41d48d..0x41d48f: test ebx, ebx; je 0x41d528
                // 0x41d495..0x41d499: push [ecx]; mov ecx, ebx; call 0x447c10
                if (ebx.openInfoWindow(this.directDraw) === 0) {  // 0x41d49e..0x41d4a0: test eax, eax; je 0x41d4f9
                    // 0x41d4f9..0x41d508: eax = &[ebp-0x110][0xd884]; ecx = [eax]; test ecx, ecx; mov [ebp-4], eax
                    const p = this.infoWindow;
                    if (p) {                                     // 0x41d50b: je 0x41d51f
                        p.releaseSurface();                           // 0x41d50d: call 0x447bf4
                        crtOperatorDelete(this.infoWindow);        // 0x41d512..0x41d51c: mov eax, [ebp-4]; push [eax]; call 0x46af0c; add esp, 4
                    }
                    this.infoWindow = 0;                    // 0x41d51f..0x41d522: mov eax, [ebp-4]; mov dword [eax], 0
                } else {
                    ebx = 0;                                     // 0x41d4a2: xor ebx, ebx (byte offset into s1)
                    let edi: any = 0;                                 // 0x41d4a4: xor edi, edi (di = line number, 16-bit)
                    if (cbyte(text, 0) !== 0) {                   // 0x41d4a6..0x41d4a8: cmp byte [esi], bl; jne 0x41d54c
                        // 0x41d54c..0x41d558: ecx = &[ebp-0x110][0xd884]; mov [ebp-0xc], ecx
                        for (;;) {
                            var_10c[0] = 0;                      // 0x41d55b: mov byte [ebp-0x10c], 0
                            // 0x41d562..0x41d564: mov ecx, ebx; add ecx, esi (char* s1 + ebx)
                            // s1 is an image VA (e.g. a sub_467000 string) or a byte view (a caller's buffer): cadd (§12b).
                            const src = cadd(text, ebx);
                            // 0x41d566..0x41d56e: push ecx; lea ecx, [ebp-0x10c]; push ecx; call 0x419210
                            const n = copyTextLineAlt(var_10c, src);
                            ebx = (ebx + n) | 0;                 // 0x41d573: add ebx, eax (0x41d575: add esp, 8)
                            if (cbyte(text, ebx) === 0xa) {       // 0x41d578..0x41d57c: cmp byte [ebx+esi], 0xa; jne 0x41d57f
                                ebx = (ebx + 1) | 0;             // 0x41d57e: inc ebx
                            }
                            // 0x41d57f..0x41d58b: lea ecx, [ebp-0x10c]; push ecx; call 0x469274 (strlen); add esp, 4
                            if (strlen(var_10c) !== 0) {     // 0x41d58e..0x41d590: test eax, eax; je 0x41d5a7
                                // 0x41d592..0x41d5a2: lea ecx, [ebp-0x10c]; push ecx; movsx ecx, di; push ecx;
                                // mov ecx, [ebp-0xc]; mov ecx, [ecx]; call 0x4481a5
                                this.infoWindow.setBodyLine(i16(edi), var_10c);
                            }
                            edi = (edi + 1) & 0xffff;            // 0x41d5a7: inc di
                            if (uge(edi, 0xa)) {                 // 0x41d5a9..0x41d5ad: cmp di, 0xa; jae 0x41d4ae
                                break;
                            }
                            if (cbyte(text, ebx) === 0) {         // 0x41d5b3..0x41d5b7: cmp byte [ebx+esi], 0; jne 0x41d55b
                                break;                           // 0x41d5b9: jmp 0x41d4ae
                            }
                        }
                    }
                    // 0x41d4ae
                    // 0x41d4ae..0x41d4bb: cmp dword [eax+0xe890], 0; je 0x41d4e7
                    // 0x41d4bd..0x41d4c4: cmp dword [0x4a0e74], 0x14; jne 0x41d4e7
                    // 0x41d4c6..0x41d4d3: mov ecx, [eax+0xd878]; call 0x414da0; test eax, eax; jne 0x41d4e7
                    if (this.hasWon !== 0 && G.data_4a0e74 === 0x14 && this.world.isCommandRelayEnabled() === 0) {
                        this.infoWindowMode = 0xc;              // 0x41d4d5..0x41d4db: mov dword [eax+0xd888], 0xc
                    } else {
                        this.infoWindowMode = 6;                // 0x41d4e7..0x41d4ed: mov dword [eax+0xd888], 6
                    }
                }
            }
        }
        // 0x41d528
        eax = this.gameScreen;                                // 0x41d528..0x41d52e: mov eax, [ebp-0x110]; mov eax, [eax+0x4c]
        if (eax) {                                               // 0x41d531..0x41d533: test eax, eax; je 0x41d543
            // 0x41d535..0x41d53e: push [ebp+0x10]; push esi; push [ebp+8]; mov ecx, eax; call 0x40ffd0
            eax = eax.addMessage(kind, text, position);
        }
        return eax;                                              // 0x41d543..0x41d549: ret 0xc
    }

    // Port of sub_41d5c0 — PseudoC-result/sub_41d5c0.c; ghidra fcn.0041d5c0.c; disasm 0x41d5c0
    // thiscall (this = app, s0 = hWnd, s1/s2 = message words passed on to the new-game screen +0x30), ret 0xc.
    /** Forwards a click to the new-game screen; starts the net game or goes back. */
    handleNewGameScreenClick(hwnd: any, x: any, y: any): any {
        // 0x41d5c7..0x41d5d0: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [ebx+0x30]; call 0x425983
        let eax: any = this.newGameScreen.handleClick(x, y);
        // 0x41d5d5..0x41d5e4: cmp eax, 1; je 0x41d600; cmp eax, 2; je 0x41d5e6; cmp eax, 3; je 0x41d606; jmp 0x41d600
        if (eax === 1) {
            return eax;                                          // 0x41d600..0x41d603: ret 0xc
        }
        if (eax === 2) {
            eax = this.createNetworkGameWorld();                               // 0x41d5e6..0x41d5e8: mov ecx, ebx; call 0x41e140
            if (eax !== 0) {                                     // 0x41d5ed..0x41d5ef: test eax, eax; je 0x41d600
                // 0x41d5f1..0x41d5fa: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
                eax = PostMessageA(hwnd, 0x10, 0, 0);
            }
            return eax;                                          // 0x41d600..0x41d603: ret 0xc
        }
        if (eax !== 3) {
            return eax;                                          // 0x41d600..0x41d603: ret 0xc
        }
        // 0x41d606
        if (this.teardownGameSession(0) !== 0) {                          // 0x41d606..0x41d611: push 0; mov ecx, ebx; call 0x419d00; test eax, eax; je 0x41d622
            PostMessageA(hwnd, 0x10, 0, 0);                        // 0x41d613..0x41d61c: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
        }
        let esi: any = crtOperatorNew(0x2dc);                             // 0x41d622..0x41d62f: push 0x2dc; call 0x46a378 (operator new); mov esi, eax
        if (esi) {                                               // 0x41d631..0x41d633: test esi, esi; je 0x41d63e
            zeroInit(esi, 'CStartNetScreen');                    // decision X2: new memory is zero-filled
            esi = esi.initStartNetScreen();                               // 0x41d635..0x41d63c: mov ecx, esi; call 0x433db0; mov esi, eax
        }
        this.startNetScreen = esi;                                    // 0x41d63e: mov [ebx+0x38], esi
        if (esi) {                                               // 0x41d641..0x41d643: test esi, esi; je 0x41d652
            eax = prepareStartNetScreen(esi, this.directDraw);                // 0x41d645..0x41d649: push [ebx]; mov ecx, esi; call 0x434340
            if (eax !== 0) {                                     // 0x41d64e..0x41d650: test eax, eax; jne 0x41d600
                return eax;                                      // 0x41d600..0x41d603: ret 0xc
            }
        }
        // 0x41d652..0x41d65e: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
        return PostMessageA(G.data_477998, 0x10, 0, 0);          // 0x41d664..0x41d667: ret 0xc
    }

    // Port of sub_41d670 — PseudoC-result/sub_41d670.c; ghidra fcn.0041d670.c; disasm 0x41d670
    // thiscall (this = app, s0 = sound slot index, s1 = passed to CSoundSlot::sub_408780), ret 8.
    // Plays slot s0 (index >= 0xcd → 0); if that fails, restores the slots one by one until one succeeds.
    /** Plays a sound slot; if that fails, restores slots until one succeeds. */
    playSound(slotIndex: any, loop: any): any {
        let ebx: any = slotIndex;                                            // 0x41d67a: mov ebx, [ebp+8]
        let eax: any = this;                                         // 0x41d67d: mov eax, [ebp-4]
        if (this.directSound === 0) {                            // 0x41d680..0x41d687: cmp dword [eax+0xe4], 0; je 0x41d6f1
            return eax;                                          // 0x41d6f1..0x41d6f7: ret 8 (eax = this)
        }
        eax = this.config.getSoundVolume();                    // 0x41d689..0x41d691: mov ecx, eax; add ecx, 0xd450; call 0x41ef70
        if (eax === 0) {                                         // 0x41d696..0x41d698: test eax, eax; je 0x41d6f1
            return eax;
        }
        if (!(ebx < 0xcd)) {                                     // 0x41d69a..0x41d6a0: cmp ebx, 0xcd; jl 0x41d6a4 (signed)
            ebx = 0;                                             // 0x41d6a2: xor ebx, ebx
        }
        // 0x41d6a4..0x41d6b8: push [ebp+0xc]; imul ecx, ebx, 0x108; add ecx, [ebp-4]; add ecx, 0xe8; call 0x408780
        // ebx is never negative: every caller passes s0 >= 0. Of the 64 call sites, 63 push constants 0/9/0xa (0x46500e
        // pushes ecx = 0); the other is sub_408a92 (0x408aac), whose callers push constants 0..0xcc, edx = rem(x, 5) +
        // 0x60..0xc5 (0x42e7b7..0x42e89a), ecx = 0 (0x411a97), or [0x484554 + 4*type] (0x42befe; the 13 entries
        // 0x484554..0x484587 are 3..64).
        eax = this.soundSlots[ebx].playSound(loop);
        if (eax !== 0) {                                         // 0x41d6bd..0x41d6bf: test eax, eax; jne 0x41d6f1
            return eax;
        }
        // 0x41d6c1..0x41d6d4: esi = &this[0xe4]; ebx = &this[0xe8]; edi = ebx + 0xd368 (= &this[0xd450])
        ebx = 0;                                                 // element index of the pointer ebx
        for (;;) {
            // 0x41d6da..0x41d6de: push [esi]; mov ecx, ebx; call 0x408810
            eax = this.soundSlots[ebx].restoreSoundBuffer(this.directSound);
            if (eax !== 0) {                                     // 0x41d6e3..0x41d6e5: test eax, eax; jne 0x41d6f1
                break;
            }
            ebx = ebx + 1;                                       // 0x41d6e7: add ebx, 0x108
            // 0x41d6ed..0x41d6ef: cmp edi, ebx; ja 0x41d6da (&this[0xd450] > &this[0xe8 + ebx*0x108], unsigned)
            if (!ugt(0xe8 + 0xd368, 0xe8 + Math.imul(ebx, 0x108))) {
                break;
            }
        }
        return eax;                                              // 0x41d6f1..0x41d6f7: ret 8
    }

    // Port of sub_41d700 — PseudoC-result/sub_41d700.c; ghidra fcn.0041d700.c; disasm 0x41d700
    // thiscall (this = app), plain ret. Drains the packets of the comm object at +0xe0 (its vt+0x20 "get next")
    // and dispatches them on sub_443fd0(packet) through the jump table 0x478e98.
    /** Drains received packets from the comm object and dispatches them by packet type. */
    processCommPackets(): any {
        const var_15c = localRef(0);                             // [ebp-0x15c]: packet pointer (out-param of vt+0x20)
        const var_154 = new Uint8Array(0x34);                    // [ebp-0x154..ebp-0x121]: string out-param of sub_443946 (frame layout)
        const var_120 = new Uint8Array(0x68);                    // [ebp-0x120..ebp-0xb9]: string out-param of sub_443946 (frame layout)
        const var_b8 = new Uint8Array(0x96);                     // [ebp-0xb8..ebp-0x23]: sprintf buffer (frame layout)
        // [ebp-0x22..ebp-0x1d]: the sscanf "%d %d" targets of sub_443230 — `lea ecx,[ebp-0x20]` and `lea ecx,[ebp-0x22]`
        // overlap (each %d stores a dword, the first one into -0x22..-0x1f). Kept as one raw 6-byte stack area (§12b/§12c)
        // with dword refs at offsets 0 and 2, so the overlapping stores land exactly as in the original.
        // UNVERIFIED: the stack bytes are uninitialised in the original (stale if sscanf assigns fewer than 2); zero here.
        const var_22 = new Uint8Array(6);
        const ref_22 = { get: () => rd32(var_22, 0), set: (v: any) => { wr32(var_22, 0, v); } };
        const ref_20 = { get: () => rd32(var_22, 2), set: (v: any) => { wr32(var_22, 2, v); } };
        // 0x41d70e..0x41d71d: lea eax, [ebp-0x15c]; push eax; mov ecx, [edi+0xe0]; mov eax, [ecx]; call [eax+0x20]
        let eax: any = this.gameComm.receiveMessagePacket(var_15c);
        if (eax === 0) {                                         // 0x41d720..0x41d722: test eax, eax; je 0x41d7b4
            return eax;                                          // 0x41d7b4..0x41d7ba: ret
        }
        // 0x41d728..0x41d75b: [ebp-0x1c] = &edi[0x48]; [ebp-0x18] = &edi[0xd878]; [ebp-0x14] = &edi[0x30];
        // esi = &edi[0x4c]; [ebp-0x10] = &edi[0x3c]; [ebp-0xc] = &edi[0xd87c]; [ebp-8] = &edi[0x34]; [ebp-4] = &edi[0xe0]
        for (;;) {
            // 0x41d75e
            const ebx = var_15c.get().getControlMessageType();               // 0x41d75e..0x41d769: mov ecx, [ebp-0x15c]; call 0x443fd0; mov ebx, eax
            let deletePacket: any = true;                             // true → 0x41d78a, false → 0x41d79f
            // 0x41d76b..0x41d774: cmp ebx, 9; ja 0x41d8d2; jmp [4*ebx + 0x478e98]
            // table 0x478e98 = [0x41d77b, 0x41d8d2, 0x41d8d2, 0x41d8d2, 0x41d8d2, 0x41d7bb, 0x41d8d2, 0x41d86c, 0x41d891,
            //                   0x41d852] (_globals.md 0x478e98); ebx > 9 (unsigned) → 0x41d8d2
            switch (ebx) {
                case 0:                                          // 0x41d77b
                    if (this.isHost === 0) {                // 0x41d77b..0x41d781: mov ecx, [ebp-0xc]; cmp dword [ecx], 0; jne 0x41d78a
                        this.createNetworkGameWorld();                         // 0x41d783..0x41d785: mov ecx, edi; call 0x41e140
                    }
                    break;
                case 5:                                          // 0x41d7bb
                    // 0x41d7bb..0x41d7c4: cmp dword [esi], 0; jne 0x41d7c6; cmp dword [edi+0x3c], 0; je 0x41d78a
                    if (this.gameScreen !== 0 || this.gameEndScreen !== 0) {
                        // 0x41d7c6..0x41d7d2: mov ecx, 0xffffffff; mov word [ebp-0x158], cx; mov word [ebp-0x156], cx
                        const var_158 = pack16(0xffff, 0xffff);  // the dword [ebp-0x158] pushed below = both words
                        // 0x41d7d9..0x41d7ed: lea ecx, [ebp-0x120]; push ecx; lea edx, [ebp-0x154]; push edx;
                        // mov ecx, [ebp-0x15c]; call 0x443946
                        parseChatMessage(var_15c.get(), var_154, var_120);
                        // 0x41d7f2..0x41d811: push &[ebp-0x120]; push &[ebp-0x154]; push 0x478e90 ("%s: %s");
                        // push &[ebp-0xb8]; call 0x46956c (sprintf); add esp, 0x10
                        sprintf(var_b8, 0x478e90, var_154, var_120);
                        const c4c = this.gameScreen;              // 0x41d814: mov ecx, [esi]
                        if (c4c) {                               // 0x41d816..0x41d818: test ecx, ecx; je 0x41d82e
                            // 0x41d81a..0x41d829: push [ebp-0x158]; lea edx, [ebp-0xb8]; push edx; push 4; call 0x40ffd0
                            c4c.addMessage(4, var_b8, var_158);
                        }
                        const c3c = this.gameEndScreen;              // 0x41d82e..0x41d831: mov ecx, [ebp-0x10]; mov ecx, [ecx]
                        if (c3c) {                               // 0x41d833..0x41d835: test ecx, ecx; je 0x41d78a
                            // 0x41d83b..0x41d848: push [ebp-0x158]; lea edx, [ebp-0xb8]; push edx; call 0x43ccb0
                            c3c.addChatMessage(var_b8, var_158);
                        }
                    }
                    break;                                       // 0x41d84d: jmp 0x41d78a
                case 9: {                                        // 0x41d852
                    const c4c = this.gameScreen;                  // 0x41d852: mov ecx, [esi]
                    if (c4c) {                                   // 0x41d854..0x41d856: test ecx, ecx; je 0x41d78a
                        c4c.addChatPacketMessage(var_15c.get());          // 0x41d85c..0x41d862: push [ebp-0x15c]; call 0x410080
                    }
                    break;                                       // 0x41d867: jmp 0x41d78a
                }
                case 8:                                          // 0x41d891
                    // 0x41d891..0x41d897: mov ecx, [ebp-0x1c]; cmp dword [ecx], 0; je 0x41d78a
                    // 0x41d89d..0x41d8a4: cmp dword [edi+0xd878], 0; je 0x41d78a
                    if (this.isInGame !== 0 && this.world !== 0) {
                        // 0x41d8aa..0x41d8b8: lea ecx, [ebp-0x20]; push ecx; lea ecx, [ebp-0x22]; push ecx;
                        // mov ecx, [ebp-0x15c]; call 0x443230
                        parseValuePairMessage(var_15c.get(), ref_22, ref_20);
                        // 0x41d8bd..0x41d8c8: push [ebp-0x20]; push [ebp-0x22]; mov ecx, [ebp-0x18]; mov ecx, [ecx]; call 0x43c052
                        this.world.dropPlayerById(rd32(var_22, 0), rd32(var_22, 2));
                    }
                    break;                                       // 0x41d8cd: jmp 0x41d78a
                case 7:                                          // 0x41d86c: mov ecx, [ebp-0x14]; cmp dword [ecx], 0; jne 0x41d8da
                default:                                         // 0x41d8d2: mov ecx, [ebp-0x14]; cmp dword [ecx], 0; je 0x41d874
                    if (this.newGameScreen !== 0) {
                        // 0x41d8da..0x41d8e5: push [ebp-0x15c]; mov ecx, [ebp-0x14]; mov ecx, [ecx]; call 0x426280
                        this.newGameScreen.handleControlMessage(var_15c.get());
                        deletePacket = false;                    // 0x41d8ea: jmp 0x41d79f
                    } else {
                        // 0x41d874
                        const c34 = this.joinGameScreen;              // 0x41d874..0x41d877: mov ecx, [ebp-8]; mov ecx, [ecx]
                        if (c34) {                               // 0x41d879..0x41d87b: test ecx, ecx; je 0x41d78a
                            c34.handleNetworkPacket(var_15c.get());      // 0x41d881..0x41d887: push [ebp-0x15c]; call 0x4187d7
                            deletePacket = false;                // 0x41d88c: jmp 0x41d79f
                        }
                    }
                    break;
            }
            if (deletePacket) {
                // 0x41d78a
                if (var_15c.get() !== 0) {                       // 0x41d78a..0x41d791: cmp dword [ebp-0x15c], 0; je 0x41d79f
                    // 0x41d793..0x41d79d: push 1; mov ecx, [ebp-0x15c]; mov edx, [ecx]; call [edx]
                    const pkt = var_15c.get();
                    pkt.destroy(1);
                }
            }
            // 0x41d79f..0x41d7ad: lea ecx, [ebp-0x15c]; push ecx; mov ecx, [ebp-4]; mov ecx, [ecx]; mov edx, [ecx]; call [edx+0x20]
            eax = this.gameComm.receiveMessagePacket(var_15c);
            if (eax === 0) {                                     // 0x41d7b0..0x41d7b2: test eax, eax; jne 0x41d75e
                break;
            }
        }
        return eax;                                              // 0x41d7b4..0x41d7ba: ret
    }

    // Port of sub_41e140 — PseudoC-result/sub_41e140.c; ghidra fcn.0041e140.c; disasm 0x41e140
    // fastcall (ecx = app); returns 0 ok, 1/2/3/5/6 error codes. Plain ret.
    /** Creates the CWorld and players for a hosted or joined game; returns 0 or an error code. */
    createNetworkGameWorld(): any {
        const var_134 = new Int8Array(0x100);               // stack char [ebp-0x134..ebp-0x35]; written by sprintf below
        let ebx: any = 0;
        let edi: any = 0;
        let var_30: any = 0;                                     // [ebp-0x30]
        if (this.isHost === 0) {                       // 0x41e14e..0x41e155: cmp dword [esi+0xd87c], 0; je 0x41e3d1
            // 0x41e3d1..0x41e3dc: push 0; push 0x42; push 9; mov ecx, 0x4a0cc0; call 0x467000 — sub_467000 pops 2 slots
            // (9, 0x42); the push 0 @0x41e3d1 stays as s2 of sub_419c00 (pushes 0x41e3d1, 0x41e3e1, 0x41e3e2).
            const str = G.data_4a0cc0.getString(9, 0x42);
            this.clearScreen(1, str, 0);                     // 0x41e3e1..0x41e3e6: push eax; push 1; mov ecx, esi; call 0x419c00
            ebx = crtOperatorNew(0x50c);                        // 0x41e3eb..0x41e3f8: push 0x50c; call 0x46a378; mov ebx, eax
            if (ebx) {                                      // 0x41e3fa..0x41e3fc: test ebx, ebx; je 0x41e40f
                zeroInit(ebx, 'CWorld');                    // decision X2: new memory is zero-filled
                // 0x41e3fe..0x41e40d: push 0; push [esi+0xe0]; mov ecx, ebx; call 0x43a365; mov ebx, eax
                ebx = ebx.initWorldB(this.gameComm, 0);
            }
            this.world = ebx;                         // 0x41e40f: mov [esi+0xd878], ebx
            if (!ebx) {                                     // 0x41e415..0x41e417: test ebx, ebx; je 0x41e556
                return 5;                                   // 0x41e556: mov eax, 5
            }
            if (ebx.getInitError() !== 0) {                    // 0x41e41d..0x41e426: mov ecx, ebx; call 0x41f140; test eax; jne 0x41e562
                return 6;                                   // 0x41e562: mov eax, 6
            }
            // 0x41e42c..0x41e438: push esi; push 0x4192f5 (code pointer); mov ecx, [esi+0xd878]; call 0x43af34
            this.world.setNotifyCallback(0x4192f5, this);
            var_30 = this.joinGameScreen.getPlayerSlotList();            // 0x41e43d..0x41e445: mov ecx, [esi+0x34]; call 0x41f160; mov [ebp-0x30], eax
            // 0x41e448..0x41e451: lea ecx, [esi+0x10824]; mov [ebp-8], ecx; call 0x4449b0
            this.playerList.clearItems();
            ebx = popFirstPlayerItem(var_30);                       // 0x41e456..0x41e45e: mov ecx, [ebp-0x30]; call 0x444cf0; mov ebx, eax
            if (ebx) {                                      // 0x41e460..0x41e462: test ebx, ebx; jne 0x41e56e
                // 0x41e56e: mov edi, [ebp-8]
                do {
                    this.playerList.appendItem(ebx);     // 0x41e571..0x41e574: push ebx; mov ecx, edi; call 0x444980
                    ebx = popFirstPlayerItem(var_30);               // 0x41e579..0x41e581: mov ecx, [ebp-0x30]; call 0x444cf0; mov ebx, eax
                } while (ebx);                              // 0x41e583..0x41e585: test ebx, ebx; jne 0x41e571
            }                                               // 0x41e587: jmp 0x41e468
            // 0x41e468..0x41e472: lea eax, [esi+0x34]; mov ecx, [eax]; test ecx, ecx; mov [ebp-4], eax; je 0x41e486
            if (this.joinGameScreen) {
                this.joinGameScreen.destroyJoinGameScreen();                 // 0x41e474: call 0x417a32
                crtOperatorDelete(this.joinGameScreen);                 // 0x41e479..0x41e483: mov eax, [ebp-4]; push [eax]; call 0x46af0c; add esp, 4
            }
            this.joinGameScreen = 0;                             // 0x41e486..0x41e48b: xor eax, eax; mov ecx, [ebp-4]; mov [ecx], eax
            this.clearScreen(0, 0, 0);                       // 0x41e48d..0x41e492: push eax x3; mov ecx, esi; call 0x419c00
            this.isInGame = 1;                             // 0x41e497: mov dword [esi+0x48], 1
            return 0;                                       // 0x41e49e: xor eax, eax
        }
        // 0x41e15b..0x41e165: push 0; lea ecx, [esi+0x30]; mov [ebp-0x24], ecx; mov ecx, [ecx]; call 0x4249e7
        const map = this.newGameScreen.getSelectedMapName(0);
        // 0x41e16a..0x41e177: push eax; push 0x478ec0 ("Maps\%s.map"); lea ecx, [ebp-0x134]; push ecx; call 0x46956c
        // (sprintf, caller cleanup: 3 slots popped by `add esp, 0xc` @0x41e188)
        sprintf(var_134, 0x478ec0, map);
        edi = this.newGameScreen.getRegisteredPeerId();                   // 0x41e17c..0x41e186: mov ecx, [[ebp-0x24]]; call 0x41ef10; mov edi, eax
        const var_34 = this.newGameScreen.getRegisteredGameKey();          // 0x41e18b..0x41e195: mov ecx, [[ebp-0x24]]; call 0x41eef0; mov [ebp-0x34], eax
        // 0x41e198..0x41e1ae: mov ecx, -1; cmp eax, ecx; je 0x41e1e7; cmp edi, ecx; je 0x41e1e7;
        // mov ecx, esi; call 0x41ef30; test eax, eax; je 0x41e1e7
        if ((var_34 | 0) !== -1 && (edi | 0) !== -1 && this.hasServerReply() !== 0) {
            ebx = crtOperatorNew(0x11c);                        // 0x41e1b0..0x41e1bd: push 0x11c; call 0x46a378; add esp, 4; mov ebx, eax
            if (ebx) {                                      // 0x41e1bf..0x41e1c1: test ebx, ebx; je 0x41e1cc
                zeroInit(ebx, 'CBuffer256');                // decision X2: new memory is zero-filled
                ebx = ebx.initBuffer256();                      // 0x41e1c3..0x41e1ca: mov ecx, ebx; call 0x43e618; mov ebx, eax
            }
            if (!ebx) {                                     // 0x41e1cc..0x41e1ce: test ebx, ebx; je 0x41e207
                return 1;                                   // 0x41e207: mov eax, 1
            }
            ebx.buildMsg7b(edi, var_34);                   // 0x41e1d0..0x41e1d6: push [ebp-0x34]; push edi; mov ecx, ebx; call 0x43f328
            this.packetQueue.enqueuePacket(ebx);             // 0x41e1db..0x41e1e2: push ebx; lea ecx, [esi+0x107d8]; call 0x4611f3
        }
        edi = crtOperatorNew(0x11c);                            // 0x41e1e7..0x41e1f4: push 0x11c; call 0x46a378; add esp, 4; mov edi, eax
        if (edi) {                                          // 0x41e1f6..0x41e1f8: test edi, edi; je 0x41e203
            zeroInit(edi, 'CBuffer256');                    // decision X2: new memory is zero-filled
            edi = edi.initBuffer256();                          // 0x41e1fa..0x41e201: mov ecx, edi; call 0x43e618; mov edi, eax
        }
        if (!edi) {                                         // 0x41e203..0x41e205: test edi, edi; jne 0x41e213
            return 1;                                       // 0x41e207: mov eax, 1
        }
        // 0x41e213..0x41e21b: lea ecx, [esi+0x30]; mov [ebp-0x20], ecx; mov ecx, [ecx]; call 0x41f0e0
        const r0e0 = this.newGameScreen.getPlayerEntryList();
        // 0x41e220..0x41e222: mov ecx, eax; call 0x419040. r0e0 = &CNewGameScreen+0x480 (CObjList444920); X5: sub_419040
        // is CList-typed (ecx straight to sub_414d80) → pass the wrapper's CList field_0x0
        const r040 = getListCountSigned(r0e0.field_0x0);
        edi.buildMsg66(r040);                              // 0x41e227..0x41e22a: push eax; mov ecx, edi; call 0x43ec60
        this.listCommunication.queueOutgoingMessage(edi);                    // 0x41e22f..0x41e233: push edi; mov ecx, [esi+0x64]; call 0x4420a5
        // 0x41e238..0x41e243: push 1; push 0x41; push 9; mov ecx, 0x4a0cc0; call 0x467000 — sub_467000 pops 2 slots
        // (9, 0x41); the push 1 @0x41e238 stays as s2 of sub_419c00 (pushes 0x41e238, 0x41e248, 0x41e249).
        const str = G.data_4a0cc0.getString(9, 0x41);
        this.clearScreen(1, str, 1);                         // 0x41e248..0x41e24d: push eax; push 1; mov ecx, esi; call 0x419c00
        ebx = crtOperatorNew(0x10c);                            // 0x41e252..0x41e25f: push 0x10c; call 0x46a378; add esp, 4; mov ebx, eax
        if (ebx) {                                          // 0x41e261..0x41e263: test ebx, ebx; je 0x41e26e
            zeroInit(ebx, 'CPacket');                       // decision X2: new memory is zero-filled
            ebx = ebx.initPacket();                          // 0x41e265..0x41e26c: mov ecx, ebx; call 0x442b70; mov ebx, eax
        }
        if (!ebx) {                                         // 0x41e26e..0x41e270: test ebx, ebx; je 0x41e556
            return 5;                                       // 0x41e556: mov eax, 5
        }
        ebx.writeQuitMessage();                                    // 0x41e276..0x41e278: mov ecx, ebx; call 0x4430b0
        // 0x41e27d..0x41e28b: push ebx; mov ecx, [esi+0xe0]; mov edx, [ecx]; call [edx+0x28]; test eax, eax; je 0x41e4a7
        if (this.gameComm.sendPacket(ebx) === 0) {
            if (ebx) {                                      // 0x41e4a7..0x41e4a9: test ebx, ebx; je 0x41e4b3
                ebx.destroy(1);                    // 0x41e4ab..0x41e4b1: push 1; mov ecx, ebx; mov eax, [ebx]; call [eax]
            }
            return 6;                                       // 0x41e4b3: mov eax, 6
        }
        ebx = crtOperatorNew(0x50c);                            // 0x41e291..0x41e29e: push 0x50c; call 0x46a378; add esp, 4; mov ebx, eax
        if (ebx) {                                          // 0x41e2a0..0x41e2a2: test ebx, ebx; je 0x41e2b3
            zeroInit(ebx, 'CWorld');                        // decision X2: new memory is zero-filled
            ebx = ebx.initWorld(this.gameComm);          // 0x41e2a4..0x41e2b1: push [esi+0xe0]; mov ecx, ebx; call 0x43a100; mov ebx, eax
        }
        this.world = ebx;                             // 0x41e2b3: mov [esi+0xd878], ebx
        if (!ebx) {                                         // 0x41e2b9..0x41e2bb: test ebx, ebx; je 0x41e4bf
            appendErrorLog(0x478d24, 1);                        // 0x41e4bf..0x41e4cb: push 1; push 0x478d24 ("Game world creation failed!"); call 0x437280; add esp, 8
            return 2;                                       // 0x41e4ce: mov eax, 2
        }
        ebx.setNotifyCallback(0x4192f5, this);                     // 0x41e2c1..0x41e2c9: push esi; push 0x4192f5 (code pointer); mov ecx, ebx; call 0x43af34
        // 0x41e2ce..0x41e2da: mov eax, [ebp-0x20]; mov ecx, [eax]; call 0x41f100; test eax, eax; je 0x41e30f
        if (this.newGameScreen.isTickBoxChecked() !== 0) {
            ebx = crtOperatorNew(0x7878);                       // 0x41e2dc..0x41e2e9: push 0x7878; call 0x46a378; add esp, 4; mov ebx, eax
            if (ebx) {                                      // 0x41e2eb..0x41e2ed: test ebx, ebx; je 0x41e30b
                zeroInit(ebx, 'CControl_Id01');             // decision X2: new memory is zero-filled
                // 0x41e2ef..0x41e2f6: push 1; mov ecx, [ebp-0x20]; mov ecx, [ecx]; call 0x41f120
                const r120 = this.newGameScreen.getStartingMoney();
                // 0x41e2fb..0x41e309: push eax; push [esi+0xd878]; mov ecx, ebx; call 0x403d46; mov ebx, eax
                ebx = ebx.initControlId01(this.world, r120, 1);
            }
            edi = ebx;                                      // 0x41e30b: mov edi, ebx; jmp 0x41e33e
        } else {
            ebx = crtOperatorNew(0x7878);                       // 0x41e30f..0x41e31c: push 0x7878; call 0x46a378; add esp, 4; mov ebx, eax
            if (ebx) {                                      // 0x41e31e..0x41e320: test ebx, ebx; je 0x41e33c
                zeroInit(ebx, 'CControl_Id01');             // decision X2: new memory is zero-filled
                const r120 = this.newGameScreen.getStartingMoney();    // 0x41e322..0x41e327: push 0; mov ecx, [esi+0x30]; call 0x41f120
                // 0x41e32c..0x41e33a: push eax; push [esi+0xd878]; mov ecx, ebx; call 0x403d46; mov ebx, eax
                ebx = ebx.initControlId01(this.world, r120, 0);
            }
            edi = ebx;                                      // 0x41e33c: mov edi, ebx
        }
        // 0x41e33e..0x41e356: test edi, edi; je 0x41e4da; lea ecx, [ebp-0x134]; push ecx; mov ecx, edi; mov edx, [edi];
        // call [edx+0x70]; test eax, eax; je 0x41e4da
        if (!edi || edi.loadMapFile(var_134) === 0) {
            appendErrorLog(0x478ecc, 1);                        // 0x41e4da..0x41e4e6: push 1; push 0x478ecc ("World creation failed!"); call 0x437280; add esp, 8
            return 3;                                       // 0x41e4e9: mov eax, 3
        }
        this.world.issueCommand(edi);                  // 0x41e35c..0x41e363: push edi; mov ecx, [esi+0xd878]; call 0x43b297
        // 0x41e368..0x41e36a: push 1; call 0x46c310 (caller cleanup: `add esp, 4` @0x41e388, after the two register-only
        // calls below, which take no stack slots)
        crtSleep(1);
        var_30 = this.newGameScreen.getPlayerEntryList();                // 0x41e36f..0x41e377: mov ecx, [esi+0x30]; call 0x41f0e0; mov [ebp-0x30], eax
        // 0x41e37a..0x41e383: lea ecx, [esi+0x10824]; mov [ebp-0x18], ecx; call 0x4449b0
        this.playerList.clearItems();
        ebx = popFirstPlayerItem(var_30);                           // 0x41e38b..0x41e393: mov ecx, [ebp-0x30]; call 0x444cf0; mov ebx, eax
        if (ebx) {                                          // 0x41e395..0x41e397: test ebx, ebx; jne 0x41e4f5
            // 0x41e4f5..0x41e501: [ebp-0x2c] = &esi[0xd878]; [ebp-0x28] = [ebp-0x18] (= &esi[0x10824])
            do {
                edi = crtOperatorNew(0x78);                     // 0x41e504..0x41e50e: push 0x78; call 0x46a378; add esp, 4; mov edi, eax
                if (edi) {                                  // 0x41e510..0x41e512: test edi, edi; je 0x41e52f
                    zeroInit(edi, 'CControl_Id02');         // decision X2: new memory is zero-filled
                    const r0a0 = getPlayerEntryName(ebx);           // 0x41e514..0x41e516: mov ecx, ebx; call 0x4190a0
                    // 0x41e51b..0x41e520: push eax; push 0; mov ecx, ebx; call 0x419080
                    const r080 = ebx.getPlayerId();
                    // 0x41e525..0x41e52d: push eax; mov ecx, edi; call 0x404352; mov edi, eax
                    edi = edi.initControlId02(r080, 0, r0a0);
                }
                this.world.issueCommand(edi);          // 0x41e52f..0x41e535: push edi; mov ecx, [[ebp-0x2c]]; call 0x43b297
                this.playerList.appendItem(ebx);         // 0x41e53a..0x41e53e: push ebx; mov ecx, [ebp-0x28]; call 0x444980
                ebx = popFirstPlayerItem(var_30);                   // 0x41e543..0x41e54b: mov ecx, [ebp-0x30]; call 0x444cf0; mov ebx, eax
            } while (ebx);                                  // 0x41e54d..0x41e54f: test ebx, ebx; jne 0x41e504
        }                                                   // 0x41e551: jmp 0x41e39d
        // 0x41e39d..0x41e3a7: lea eax, [esi+0x30]; mov ecx, [eax]; test ecx, ecx; mov [ebp-0x14], eax; je 0x41e3bb
        if (this.newGameScreen) {
            this.newGameScreen.destroyNewGameScreen();                     // 0x41e3a9: call 0x424880
            crtOperatorDelete(this.newGameScreen);                     // 0x41e3ae..0x41e3b8: mov eax, [ebp-0x14]; push [eax]; call 0x46af0c; add esp, 4
        }
        this.newGameScreen = 0;                                 // 0x41e3bb..0x41e3c0: xor eax, eax; mov ecx, [ebp-0x14]; mov [ecx], eax
        this.clearScreen(0, 0, 0);                           // 0x41e3c2..0x41e3c7: push eax x3; mov ecx, esi; call 0x419c00
        return 0;                                           // 0x41e3cc: jmp 0x41e49e; 0x41e49e: xor eax, eax
    }

    // Port of sub_41e590 — PseudoC-result/sub_41e590.c; ghidra fcn.0041e590.c; disasm 0x41e590
    // thiscall (ecx = app, s0 = hWnd, s1/s2 = forwarded to sub_464e46), ret 0xc. Called from sub_41adb0 @0x41b823.
    /** Forwards a click to the scenario screen; loads the chosen episode or returns to the menu. */
    handleScenarioScreenClick(hwnd: any, x: any, y: any): any {
        let esi: any = 0;
        // 0x41e59e..0x41e5ac: push [ebp+0x10]; push [ebp+0xc]; lea ecx, [ebx+0x40]; mov [ebp-0x10], ecx; mov ecx, [ecx];
        // call 0x464e46
        let eax: any = this.scenarioScreen.handleClick(x, y);
        if (eax === 1) {                                    // 0x41e5b1..0x41e5b4: cmp eax, 1; je 0x41e5c4
            // 0x41e5c4..0x41e5cc: lea ecx, [ebx+0x40]; mov [ebp-4], ecx; mov ecx, [ecx]; call 0x41f180
            G.data_4a0e74 = this.scenarioScreen.getSelectedScenario();     // 0x41e5d1: mov [0x4a0e74], eax
            // 0x41e5d6..0x41e5dd: push 0; mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x464918
            const name = this.scenarioScreen.getSelectedMapText(0);
            // 0x41e5e2..0x41e5ee: push eax; push 0x478ec0 ("Maps\%s.map"); mov ecx, 0x4a0e78; push ecx; call 0x46956c
            // (sprintf, caller cleanup: its 3 slots are popped by `add esp, 0xc` @0x41e655)
            sprintf(G.data_4a0e78, 0x478ec0, name);
            const edx = this.scenarioScreen;                     // 0x41e5f3..0x41e5f6: mov ecx, [ebp-4]; mov edx, [ecx]
            if (edx) {                                      // 0x41e5f8..0x41e5fa: test edx, edx; je 0x41e610
                edx.destroyScenarioScreen();                            // 0x41e5fc..0x41e5fe: mov ecx, edx; call 0x464848
                crtOperatorDelete(this.scenarioScreen);                 // 0x41e603..0x41e60d: mov ecx, [ebp-4]; push [ecx]; call 0x46af0c; add esp, 4
            }
            this.scenarioScreen = 0;                             // 0x41e610..0x41e613: mov ecx, [ebp-4]; mov dword [ecx], 0
            // 0x41e619..0x41e624: push 0; push 0x43; push 9; mov ecx, 0x4a0cc0; call 0x467000 — sub_467000 pops 2 slots
            // (9, 0x43); the push 0 @0x41e619 stays as s2 of sub_419c00 (pushes 0x41e619, 0x41e629, 0x41e62a).
            const str = G.data_4a0cc0.getString(9, 0x43);
            this.clearScreen(1, str, 0);                     // 0x41e629..0x41e62e: push eax; push 1; mov ecx, ebx; call 0x419c00
            esi = crtOperatorNew(0x50c);                        // 0x41e633..0x41e640: push 0x50c; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41e642..0x41e644: test esi, esi; je 0x41e655
                zeroInit(esi, 'CWorld');                    // decision X2: new memory is zero-filled
                // 0x41e646..0x41e653: push 0; push 0; push 1; mov ecx, esi; call 0x43a5a7; mov esi, eax
                esi = esi.initWorldC(1, 0, 0);
            }
            // 0x41e655: add esp, 0xc (pops the sprintf slots pushed @0x41e5e2..0x41e5ed)
            this.world = esi;                         // 0x41e658: mov [ebx+0xd878], esi
            if (!esi) {                                     // 0x41e65e..0x41e660: test esi, esi; je 0x41e6d5
                // 0x41e6d5..0x41e6dc: push 1; push 0x478d24 ("Game world creation failed!"); call 0x437280
                appendErrorLog(0x478d24, 1);
                // 0x41e6e1..0x41e6e8: push 0; push 0; push 0x10 (WM_CLOSE); push edi; call [0x401fb8] PostMessageA;
                // 0x41e6ee: add esp, 8 (pops sub_437280's 2 args)
                eax = PostMessageA(hwnd, 0x10, 0, 0);
                return eax;                                 // 0x41e6f1: jmp 0x41e6cc; ret 0xc
            }
            esi.setNotifyCallback(0x4192f5, this);                 // 0x41e662..0x41e66a: push ebx; push 0x4192f5 (code pointer); mov ecx, esi; call 0x43af34
            this.isHost = 1;                           // 0x41e66f: mov dword [ebx+0xd87c], 1
            this.playerList.clearItems();                  // 0x41e679..0x41e67f: lea ecx, [ebx+0x10824]; call 0x4449b0
            if (G.data_4a0e74 === 0xa) {                    // 0x41e684..0x41e68b: cmp dword [0x4a0e74], 0xa; jne 0x41e6a7
                // 0x41e68d..0x41e6a3: mov ecx, 0x4a0e78; push ecx; push [0x4a0e74]; mov ecx, [ebx+0xd878]; mov edx, [ecx];
                // call [edx] (CWorld vtable 0x48d2f0 slot 0x0 = sub_43c2b1); mov esi, eax
                // `push 0x4a0e78` is the ADDRESS of the char[0x100] map-path buffer, so the buffer object is passed.
                esi = this.world.loadEpisode(G.data_4a0e74, G.data_4a0e78);
            } else {
                // 0x41e6a7..0x41e6b9: push 0; push [0x4a0e74]; mov ecx, [ebx+0xd878]; mov edx, [ecx]; call [edx]; mov esi, eax
                esi = this.world.loadEpisode(G.data_4a0e74, 0);
            }
            if (esi === 0) {                                // 0x41e6bb..0x41e6bd: test esi, esi; je 0x41e6f3
                // 0x41e6f3..0x41e6fd: push 0xe0f; push 0x478d40 ("Episode initialization failed!"); call 0x437280
                appendErrorLog(0x478d40, 0xe0f);
                // 0x41e702..0x41e709: push 0; push 0; push 0x10; push edi; call [0x401fb8] PostMessageA; 0x41e70f: add esp, 8
                eax = PostMessageA(hwnd, 0x10, 0, 0);
                return eax;                                 // 0x41e712: jmp 0x41e6cc; ret 0xc
            }
            eax = this.clearScreen(0, 0, 0);                 // 0x41e6bf..0x41e6c7: push 0; push 0; push 0; mov ecx, ebx; call 0x419c00
            return eax;                                     // 0x41e6cc..0x41e6d2: ret 0xc
        }
        if (eax === 2) {                                    // 0x41e5b6..0x41e5b9: cmp eax, 2; je 0x41e714
            this.clearScreen(1, 0, 0);                     // 0x41e714..0x41e71c: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
            const edx = this.scenarioScreen;                     // 0x41e721..0x41e724: mov ecx, [ebp-0x10]; mov edx, [ecx]
            if (edx) {                                      // 0x41e726..0x41e728: test edx, edx; je 0x41e73e
                edx.destroyScenarioScreen();                            // 0x41e72a..0x41e72c: mov ecx, edx; call 0x464848
                crtOperatorDelete(this.scenarioScreen);                 // 0x41e731..0x41e73b: mov ecx, [ebp-0x10]; push [ecx]; call 0x46af0c; add esp, 4
            }
            this.scenarioScreen = 0;                             // 0x41e73e..0x41e741: mov ecx, [ebp-0x10]; mov dword [ecx], 0
            esi = crtOperatorNew(0x40);                         // 0x41e747..0x41e751: push 0x40; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41e753..0x41e755: test esi, esi; je 0x41e760
                zeroInit(esi, 'C408ea0');                   // decision X2: new memory is zero-filled
                esi = esi.initMainMenu();                      // 0x41e757..0x41e75e: mov ecx, esi; call 0x408ea0; mov esi, eax
            }
            this.mainMenu = esi;                           // 0x41e760: mov [ebx+0x24], esi
            if (esi) {                                      // 0x41e763..0x41e765: test esi, esi; je 0x41e778
                eax = esi.openScreen(this.directDraw);       // 0x41e767..0x41e76b: push [ebx]; mov ecx, esi; call 0x408f60
                if (eax !== 0) {                            // 0x41e770..0x41e772: test eax, eax; jne 0x41e6cc
                    return eax;                             // 0x41e6cc..0x41e6d2: ret 0xc
                }
            }
            // 0x41e778..0x41e77f: push 0; push 0; push 0x10 (WM_CLOSE); push edi; call [0x401fb8] PostMessageA
            eax = PostMessageA(hwnd, 0x10, 0, 0);
            return eax;                                     // 0x41e785..0x41e78b: ret 0xc
        }
        return eax;                                         // 0x41e5bf: jmp 0x41e6cc; ret 0xc (eax = sub_464e46 result)
    }

    // Port of sub_41e790 — PseudoC-result/sub_41e790.c; ghidra fcn.0041e790.c; disasm 0x41e790
    // thiscall (ecx = app, s0 = hWnd, s1/s2 = forwarded to sub_433705), ret 0xc. Called from sub_41adb0 @0x41b880.
    /** Forwards a click to preferences; on exit applies volumes and returns to the main menu. */
    handlePreferencesScreenClick(hwnd: any, x: any, y: any): any {
        // 0x41e79a..0x41e7a8: push [ebp+0x10]; push [ebp+0xc]; lea eax, [ebx+0x2c]; mov ecx, [eax]; mov [ebp-8], eax;
        // call 0x433705
        let eax: any = this.preferencesScreen.handleMouseDown(x, y);
        if (eax !== 1) {                                    // 0x41e7ad..0x41e7b4: mov ecx, 1; cmp eax, ecx; jne 0x41e874
            return eax;                                     // 0x41e874..0x41e879: ret 0xc
        }
        // 0x41e7ba..0x41e7c0: lea ecx, [ebx+0xd450]; call 0x41ef50 (sub_41ef50 never writes ecx, so ecx is still
        // &this->+0xd450 afterwards; CApp.md §0 (d))
        const cfg = this.config;                       // 0x41e7c6: mov [ebp-4], ecx
        const r350 = cfg.getMusicVolume();
        G.data_4a0e54.setMusicLevel(r350);                    // 0x41e7c5..0x41e7ce: push eax; mov ecx, 0x4a0e54; call 0x460a44
        const r34c = cfg.getSoundVolume();                       // 0x41e7d3..0x41e7d6: mov ecx, [ebp-4]; call 0x41ef70
        this.setSoundVolume(r34c);                              // 0x41e7db..0x41e7de: push eax; mov ecx, ebx; call 0x41e9c0
        this.musicVolume = cfg.getMusicVolume();                // 0x41e7e3..0x41e7eb: mov ecx, [ebp-4]; call 0x41ef50; mov [ebx+0x107d4], eax
        // 0x41e7f1: call 0x41ef70 (ecx still = [ebp-4]: sub_41ef50 does not write ecx); mov [ebx+0x107d0], eax
        this.soundVolume = cfg.getSoundVolume();
        this.playSound(0, 0);                              // 0x41e7fc..0x41e802: push 0; push 0; mov ecx, ebx; call 0x41d670
        this.clearScreen(1, 0, 0);                           // 0x41e807..0x41e80f: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        const edx = this.preferencesScreen;                         // 0x41e814..0x41e817: mov ecx, [ebp-8]; mov edx, [ecx]
        if (edx) {                                          // 0x41e819..0x41e81b: test edx, edx; je 0x41e831
            edx.destroyPreferencesScreen();                                // 0x41e81d..0x41e81f: mov ecx, edx; call 0x433250
            crtOperatorDelete(this.preferencesScreen);                     // 0x41e824..0x41e82e: mov ecx, [ebp-8]; push [ecx]; call 0x46af0c; add esp, 4
        }
        this.preferencesScreen = 0;                                 // 0x41e831..0x41e834: mov ecx, [ebp-8]; mov dword [ecx], 0
        let esi: any = crtOperatorNew(0x40);                         // 0x41e83a..0x41e844: push 0x40; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                          // 0x41e846..0x41e848: test esi, esi; je 0x41e853
            zeroInit(esi, 'C408ea0');                       // decision X2: new memory is zero-filled
            esi = esi.initMainMenu();                          // 0x41e84a..0x41e851: mov ecx, esi; call 0x408ea0; mov esi, eax
        }
        this.mainMenu = esi;                               // 0x41e853: mov [ebx+0x24], esi
        // 0x41e856..0x41e865: test esi, esi; je 0x41e87c; push [ebx]; mov ecx, esi; call 0x408f60; test eax, eax; je 0x41e87c
        if (esi && esi.openScreen(this.directDraw) !== 0) {
            eax = this.clearScreen(0, 0, 0);                 // 0x41e867..0x41e86f: push 0; push 0; push 0; mov ecx, ebx; call 0x419c00
            return eax;                                     // 0x41e874..0x41e879: ret 0xc
        }
        // 0x41e87c..0x41e885: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
        eax = PostMessageA(hwnd, 0x10, 0, 0);
        return eax;                                         // 0x41e88b..0x41e890: ret 0xc
    }

    // Port of sub_41e893 — PseudoC-result/sub_41e893.c; ghidra fcn.0041e893.c; disasm 0x41e893
    // fastcall (ecx = app); called from sub_41adb0 @0x41b163. Plain ret.
    /** Polls the start-net screen: joins, hosts or returns to the main menu. */
    pollStartNetScreen(): any {
        // 0x41e89b..0x41e8a3: lea eax, [ebx+0x38]; mov ecx, [eax]; mov [ebp-4], eax; call 0x434720
        let eax: any = this.startNetScreen.updateAndDraw();
        if (eax === 1) {                                    // 0x41e8a8..0x41e8ab: cmp eax, 1; je 0x41e8b9
            eax = this.startNetSession(0);                       // 0x41e8b9..0x41e8bd: push 0; mov ecx, ebx; call 0x41c250
            if (eax === 0) {                                // 0x41e8c2..0x41e8c4: test eax, eax; jne 0x41e8d9
                return eax;                                 // 0x41e8c6..0x41e8cb: ret
            }
            // 0x41e8d9..0x41e8e5: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
            eax = PostMessageA(G.data_477998, 0x10, 0, 0);
            return eax;                                     // 0x41e8eb: jmp 0x41e8c6; ret
        }
        if (eax === 2) {                                    // 0x41e8ad..0x41e8b0: cmp eax, 2; je 0x41e8cc
            eax = this.startNetSession(1);                       // 0x41e8cc..0x41e8d0: push 1; mov ecx, ebx; call 0x41c250
            if (eax === 0) {                                // 0x41e8d5..0x41e8d7: test eax, eax; je 0x41e8c6
                return eax;                                 // 0x41e8c6..0x41e8cb: ret
            }
            eax = PostMessageA(G.data_477998, 0x10, 0, 0);  // 0x41e8d9..0x41e8e5 (as above)
            return eax;                                     // 0x41e8eb: jmp 0x41e8c6; ret
        }
        if (eax === 3) {                                    // 0x41e8b2..0x41e8b5: cmp eax, 3; je 0x41e8ed
            this.clearScreen(1, 0, 0);                     // 0x41e8ed..0x41e8f5: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
            const edx = this.startNetScreen;                     // 0x41e8fa..0x41e8fd: mov ecx, [ebp-4]; mov edx, [ecx]
            if (edx) {                                      // 0x41e8ff..0x41e901: test edx, edx; je 0x41e917
                edx.destroyStartNetScreen();                            // 0x41e903..0x41e905: mov ecx, edx; call 0x434260
                crtOperatorDelete(this.startNetScreen);                 // 0x41e90a..0x41e914: mov ecx, [ebp-4]; push [ecx]; call 0x46af0c; add esp, 4
            }
            this.startNetScreen = 0;                             // 0x41e917..0x41e91a: mov ecx, [ebp-4]; mov dword [ecx], 0
            let esi: any = crtOperatorNew(0x40);                     // 0x41e920..0x41e92a: push 0x40; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                      // 0x41e92c..0x41e92e: test esi, esi; je 0x41e939
                zeroInit(esi, 'C408ea0');                   // decision X2: new memory is zero-filled
                esi = esi.initMainMenu();                      // 0x41e930..0x41e937: mov ecx, esi; call 0x408ea0; mov esi, eax
            }
            this.mainMenu = esi;                           // 0x41e939: mov [ebx+0x24], esi
            if (esi) {                                      // 0x41e93c..0x41e93e: test esi, esi; je 0x41e951
                eax = esi.openScreen(this.directDraw);       // 0x41e940..0x41e944: push [ebx]; mov ecx, esi; call 0x408f60
                if (eax !== 0) {                            // 0x41e949..0x41e94b: test eax, eax; jne 0x41e8c6
                    return eax;                             // 0x41e8c6..0x41e8cb: ret
                }
            }
            // 0x41e951..0x41e95d: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
            eax = PostMessageA(G.data_477998, 0x10, 0, 0);
            return eax;                                     // 0x41e963..0x41e968: ret
        }
        return eax;                                         // 0x41e8b7: jmp 0x41e8c6; ret (eax = sub_434720 result)
    }

    // Port of sub_41e970 — PseudoC-result/sub_41e970.c; ghidra fcn.0041e970.c; disasm 0x41e970
    // thiscall (ecx = app, s0 = cursor index 0..3), ret 4. Returns SetCursor's result.
    /** Records the cursor index (+0x20) and sets cursor 0..3 (arrow/goto/attack/protect). */
    setCursor(cursorIndex: any): any {
        this.cursorIndex = cursorIndex | 0;                           // 0x41e97a: mov [esi+0x20], eax
        // 0x41e97f..0x41e984: cmp ebx, 3; ja 0x41e9ac; jmp [4*ebx + 0x478ee4]
        if (ugt(cursorIndex, 3)) {
            return SetCursor(this.arrowCursor);               // 0x41e9ac..0x41e9af: push [esi+0x10]; call [0x401fbc] SetCursor
        }
        switch (cursorIndex) {                                      // table 0x478ee4 = [0x41e9ac, 0x41e98b, 0x41e996, 0x41e9a1]
            case 0:
                return SetCursor(this.arrowCursor);           // 0x41e9ac..0x41e9af: push [esi+0x10]; call [0x401fbc]
            case 1:
                return SetCursor(this.gotoCursor);           // 0x41e98b..0x41e98e: push [esi+0x14]; call [0x401fbc]; jmp 0x41e9b5
            case 2:
                return SetCursor(this.attackCursor);           // 0x41e996..0x41e999: push [esi+0x18]; call [0x401fbc]; jmp 0x41e9b5
            case 3:
                return SetCursor(this.protectCursor);           // 0x41e9a1..0x41e9a4: push [esi+0x1c]; call [0x401fbc]; jmp 0x41e9b5
        }
    }

    // Port of sub_41e9c0 — PseudoC-result/sub_41e9c0.c; ghidra fcn.0041e9c0.c; disasm 0x41e9c0
    // thiscall (ecx = app, s0 = volume level), ret 4: apply s0 to every CSoundSlot of the array at +0xe8
    // (stride 0x108) by a pointer loop ending at this+0xd450 (CApp.md §5 +0xe8).
    /** Applies a volume level to every sound slot. */
    setSoundVolume(level: any): any {
        let i: any = 0;                                          // 0x41e9cd..0x41e9d0: ebx = [ebp-4] + 0xe8 (element 0)
        // 0x41e9d6..0x41e9d9: esi = [ebp-4] + 0xd450
        do {
            this.soundSlots[i].setVolumeLevel(level);           // 0x41e9df..0x41e9e2: push edi; mov ecx, ebx; call 0x4089a0
            i = i + 1;                                      // 0x41e9e7: add ebx, 0x108
            // 0x41e9ed..0x41e9ef: cmp esi, ebx; ja 0x41e9df (0xd450 > 0xe8 + i*0x108, unsigned)
        } while (ugt(0xd450, 0xe8 + Math.imul(i, 0x108)));
        return;                                             // eax not set: original returns caller's stale eax
    }

    // Port of sub_41ea00 — PseudoC-result/sub_41ea00.c; ghidra fcn.0041ea00.c; disasm 0x41ea00
    // thiscall (ecx = app, s0 = new info window, s1 = mode), ret 8. Returns s1.
    /** Deletes the current info window and stores the new one and its mode; returns mode. */
    replaceInfoWindow(infoWindow: any, mode: any): any {
        // 0x41ea07..0x41ea14: lea eax, [ebx+0xd884]; mov ecx, [eax]; test ecx, ecx; mov [ebp-4], eax; je 0x41ea35
        const c = this.infoWindow;
        if (c) {
            if (c) {                                        // 0x41ea16..0x41ea18: test ecx, ecx; je 0x41ea2c
                c.releaseSurface();                              // 0x41ea1a: call 0x447bf4
                crtOperatorDelete(this.infoWindow);               // 0x41ea1f..0x41ea29: mov eax, [ebp-4]; push [eax]; call 0x46af0c; add esp, 4
            }
            this.infoWindow = 0;                           // 0x41ea2c..0x41ea2f: mov eax, [ebp-4]; mov dword [eax], 0
        }
        this.infoWindow = infoWindow;                              // 0x41ea35..0x41ea38: mov eax, [ebp+8]; mov [ebx+0xd884], eax
        this.infoWindowMode = mode | 0;                          // 0x41ea3e..0x41ea41: mov eax, [ebp+0xc]; mov [ebx+0xd888], eax
        return mode;                                          // eax = [ebp+0xc]; ret 8
    }

    // Port of sub_41ea50 — PseudoC-result/sub_41ea50.c; ghidra fcn.0041ea50.c; disasm 0x41ea50
    // fastcall (ecx = app): Flip the primary surface, restoring it on DDERR_SURFACELOST and retrying while
    // DDERR_WASSTILLDRAWING. Plain ret.
    /** Flips the primary surface, restoring on surface loss and retrying while still drawing. */
    flipPrimarySurface(): any {
        if (this.videoPlayer !== 0) {                         // 0x41ea5c..0x41ea60: cmp dword [eax+0x44], 0; jne 0x41ea94
            return this;                                     // 0x41ea94..0x41ea99: ret (eax = this)
        }
        let ebx: any;
        for (;;) {
            // 0x41ea67..0x41ea70: push 0; push 0; mov ecx, [esi]; push ecx; mov ecx, [ecx]; call [ecx+0x2c]
            // (IDirectDrawSurface::Flip(NULL, 0))
            ebx = this.primarySurface.flip(0, 0);   // 0x41ea73: mov ebx, eax
            if (ebx === 0) {                                // 0x41ea75..0x41ea77: test ebx, ebx; je 0x41ea94
                return ebx;
            }
            if ((ebx >>> 0) === 0x887601c2) {               // 0x41ea79..0x41ea7f: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x41ea8c
                ebx = restoreAppSurfaces();                         // 0x41ea81..0x41ea86: call 0x419290; mov ebx, eax
                if (ebx !== 0) {                            // 0x41ea88..0x41ea8a: test ebx, ebx; jne 0x41ea94
                    return ebx;
                }
            }
            // 0x41ea8c..0x41ea92: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x41ea67
            if ((ebx >>> 0) !== 0x8876021c) {
                return ebx;                                 // 0x41ea94..0x41ea99: ret (eax = ebx)
            }
        }
    }

    // Port of sub_41eaa0 — PseudoC-result/sub_41eaa0.c; ghidra fcn.0041eaa0.c; disasm 0x41eaa0
    // thiscall (ecx = app, s0 = sound slot index), ret 4.
    /** Stops a sound slot and rewinds it to position 0. */
    stopSound(slotIndex: any): any {
        let ebx: any = slotIndex;                                       // 0x41eaa8: mov ebx, [ebp+8]
        if (this.directSound !== 0) {                         // 0x41eaab..0x41eab2: cmp dword [esi+0xe4], 0; je 0x41eae0
            if (!((ebx | 0) < 0xcd)) {                      // 0x41eab4..0x41eaba: cmp ebx, 0xcd; jl 0x41eabe (signed)
                ebx = 0;                                    // 0x41eabc: xor ebx, ebx
            }
            // 0x41eabe..0x41eace: mov ecx, ebx; imul ecx, ecx, 0x108; add ecx, esi; add ecx, 0xe8; mov [ebp-4], ecx
            // UNVERIFIED: a negative s0 passes the signed bound check and indexes before the start of the +0xe8 array
            // (original reads/writes this+0xe8+s0*0x108); ported literally.
            const slot = this.soundSlots[ebx];
            slot.stopSound();                               // 0x41ead1: call 0x408a40
            slot.setPlayPosition(0);                            // 0x41ead6..0x41eadb: push 0; mov ecx, [ebp-4]; call 0x408980
        }
        return;                                             // eax not set: original returns caller's stale eax
    }

    // Port of sub_43dd70 — PseudoC-result/sub_43dd70.c; ghidra fcn.0043dd70.c; disasm 0x43dd70
    // fastcall (ecx = app): getter of +0xe890. Plain ret.
    /** Returns the game-won flag (+0xe890). */
    isGameWon(): any {
        return this.hasWon;                          // 0x43dd77..0x43dd7a: mov eax, [ebp-4]; mov eax, [eax+0xe890]
    }

    // Port of sub_43ddd0 — PseudoC-result/sub_43ddd0.c; ghidra fcn.0043ddd0.c; disasm 0x43ddd0
    // fastcall (ecx = app): getter of &this->+0xd88c (char buffer; the array object itself is the pointer to its
    // first byte). Plain ret.
    /** Returns the game-end message text buffer (+0xd88c). */
    getGameEndText(): any {
        return this.gameEndMessage;                          // 0x43ddd7..0x43ddda: mov eax, [ebp-4]; add eax, 0xd88c
    }

    // Port of sub_419100 — PseudoC-result/sub_419100.c; ghidra fcn.00419100.c; disasm 0x419100
    // thiscall (this), ret (0x419112). Returns &this+0x10834 (embedded CAppSub10834).
    /** Returns the embedded network message-history list at +0x10834 (CAppSub10834). */
    getMessageHistory(): any {
        return this.messageHistory;          // 0x41910a: add eax, 0x10834
    }

    // Port of sub_419120 — PseudoC-result/sub_419120.c; ghidra fcn.00419120.c; disasm 0x419120
    // thiscall (this), ret (0x419130). Returns &this+0x68 (embedded CAppSub68).
    /** Returns the embedded sorted peer/announcement record list at +0x68 (CAppSub68). */
    getPeerList(): any {
        return this.peerList;             // 0x41912a: add eax, 0x68
    }

    // Port of sub_419160 — PseudoC-result/sub_419160.c; ghidra fcn.00419160.c; disasm 0x419160
    // thiscall (this), ret (0x419170). Returns +0x64 (CCListCommunication*).
    /** Returns the CCListCommunication object stored at +0x64. */
    getListCommunication(): any {
        return this.listCommunication;             // 0x41916a: mov eax, [eax+0x64]
    }

    // Port of sub_419a92 — PseudoC-result/sub_419a92.c; ghidra fcn.00419a92.c; disasm 0x419a92
    // thiscall (this), plain ret (0x419bf9). Per-tick update of the menu screens and the comm keep-alive / 5-second work.
    /** Per-tick update of menu screens, server announce/keep-alive and the 5-second housekeeping. */
    tickMenusAndNetwork(): any {
        const edi = readTickCount() | 0;                       // 0x419a9d..0x419aa2: call 0x408b87 (GetTickCount); mov edi, eax
        if (this.newGameScreen) {                               // 0x419aa4..0x419aa9: mov ecx, [ebx+0x30]; test; je 0x419ab0
            this.newGameScreen.updateNetworkAnnouncements();                     // 0x419aab: call 0x426325
        }
        if (this.joinGameScreen) {                               // 0x419ab0..0x419ab5: mov ecx, [ebx+0x34]; test; je 0x419abc
            this.joinGameScreen.updateJoinHandshake();                     // 0x419ab7: call 0x418b30
        }

        // 0x419abc..0x419ac5: lea ecx, [ebx+0x64]; cmp dword [ecx], 0; mov [ebp-0xc], ecx; je 0x419b90
        if (this.listCommunication !== 0) {
            // 0x419acb..0x419ad4: lea ecx, [ebx+0x107d8]; mov [ebp-8], ecx; call 0x41ee70
            // 0x419ad9..0x419adb: test eax, eax; jne 0x419b85
            if (this.packetQueue.isConnected() === 0) {
                const eax_2 = readTickCount() | 0;             // 0x419ae1: call 0x408b87 (GetTickCount)
                const ecx_2 = (this.lastAnnounceTick + 0x7d0) | 0; // 0x419ae6..0x419aec: mov ecx, [ebx+0x10808]; add ecx, 0x7d0
                if (eax_2 > ecx_2) {                        // 0x419af2..0x419af4: cmp eax, ecx; jle 0x419b85 (signed)
                    const eax_3 = this.listCommunication.findFirstActivePeerAddress(); // 0x419afa..0x419aff: mov ecx, [ebp-0xc]; mov ecx, [ecx]; call 0x440c40
                    if (eax_3) {                            // 0x419b04..0x419b06: test eax, eax; je 0x419b85
                        // 0x419b08..0x419b14: push 0x10; push eax; mov ecx, [ebp-8]; call 0x41ee90; push eax; call memmove
                        // (cdecl; the 3 slots are popped at 0x419b35)
                        memmove(this.packetQueue.getServerAddress(), eax_3, 0x10);
                        let esi: any = crtOperatorNew(0x11c);        // 0x419b19..0x419b26: push 0x11c; call operator new; add esp, 4; mov esi, eax
                        if (esi) {                          // 0x419b28..0x419b2a: test esi, esi; je 0x419b35
                            zeroInit(esi, 'CBuffer256');    // decision X2: new memory is zero-filled
                            esi = esi.initBuffer256();          // 0x419b2c..0x419b33: mov ecx, esi; call 0x43e618; mov esi, eax
                        }
                        if (esi) {                          // 0x419b38..0x419b3a: test esi, esi; je 0x419b85
                            // 0x419b3c..0x419b45: lea ecx, [ebx+0xd450]; mov [ebp-4], ecx; call 0x41eeb0 → push eax (s3)
                            const eax_7 = this.config.getLocationName();
                            // 0x419b4b..0x419b4e: mov ecx, [ebp-4]; call 0x414e20 → push eax (s2)
                            const eax_8 = this.config.getPlayerName();
                            // 0x419b54..0x419b59: mov ecx, [ebp-0xc]; mov ecx, [ecx]; call 0x419180 → push eax (s1)
                            const eax_9 = this.listCommunication.getClientId();
                            // 0x419b5f..0x419b64: mov ecx, [ebp-0xc]; mov ecx, [ecx]; call 0x41eed0 → push eax (s0)
                            const eax_10 = this.listCommunication.getLicenceId();
                            esi.buildMsg78(eax_10, eax_9, eax_8, eax_7); // 0x419b6a..0x419b6c: mov ecx, esi; call 0x43f386 (ret 0x10)
                            this.packetQueue.enqueuePacket(esi); // 0x419b71..0x419b75: push esi; mov ecx, [ebp-8]; call 0x4611f3 (ret 4)
                            this.lastAnnounceTick = readTickCount() | 0; // 0x419b7a..0x419b7f: call 0x408b87; mov [ebx+0x10808], eax
                        }
                    }
                }
            }
            this.packetQueue.updateQueue();                  // 0x419b85..0x419b8b: lea ecx, [ebx+0x107d8]; call 0x461350
        }

        // 0x419b90..0x419b9b: mov ecx, [ebx+0x7c]; add ecx, 0x1388; cmp ecx, edi; jge 0x419be5 (signed)
        if (((this.lastHousekeepingTick + 0x1388) | 0) < edi) {
            this.messageHistory.expireOldEntries();                  // 0x419b9d..0x419ba3: lea ecx, [ebx+0x10834]; call 0x464307
            if (this.startNetScreen) {                           // 0x419ba8..0x419bad: mov ecx, [ebx+0x38]; test; je 0x419bb4
                this.startNetScreen.checkServerReachable();                 // 0x419baf: call 0x436ae2
            }
            // 0x419bb4..0x419bc1: cmp dword [ebx+0x34], 0; je 0x419bc9; cmp dword [ebx+0xd4], 0; je 0x419bc9
            if (this.joinGameScreen !== 0 && this.isJoinPending !== 0) {
                this.joinRetryCount = (this.joinRetryCount + 1) | 0;  // 0x419bc3: inc dword [ebx+0xdc]
            }
            this.lastHousekeepingTick = edi;                           // 0x419bc9: mov [ebx+0x7c], edi
            if (G.data_478a34 > 4) {                        // 0x419bcc..0x419bd3: cmp dword [0x478a34], 4; jle 0x419bdf (signed)
                G.data_478a34 = 0;                          // 0x419bd5: mov dword [0x478a34], 0
            }
            G.data_478a34 = (G.data_478a34 + 1) | 0;        // 0x419bdf: inc dword [0x478a34]
        }
        const eax = this.startNetScreen;                         // 0x419be5: mov eax, [ebx+0x38]
        if (eax) {                                          // 0x419be8..0x419bea: test eax, eax; je 0x419bf3
            return eax.resendPendingMessages();                         // 0x419bec..0x419bee: mov ecx, eax; call 0x434700 (eax kept)
        }
        return eax;                                         // eax = 0 (+0x38 NULL)
    }

    // Port of sub_41c916 — PseudoC-result/sub_41c916.c; ghidra fcn.0041c916.c; disasm 0x41c916
    // thiscall (ecx = app), plain ret. Returns 0 when the word flag 0x476970 is set; otherwise +0xd8 if +0xd4 is set,
    // else 1 when the configured host string (CAppConfig +0x3c0) is non-empty.
    /** Returns nonzero when a server comm should be used (joined flag or configured host string). */
    shouldUseServerComm(): any {
        if (lo16u(G.data_476970) !== 0) {                   // 0x41c91b..0x41c923: cmp word [0x476970], 0; jne 0x41c94d
            return 0;                                       // 0x41c94d..0x41c950: xor eax, eax; ret
        }
        if (this.isJoinPending !== 0) {                         // 0x41c925..0x41c92c: cmp dword [edx+0xd4], 0; je 0x41c936
            return this.joinViaServer;                          // 0x41c92e..0x41c935: mov eax, [edx+0xd8]; ret
        }
        const p = this.config.getHostAddress();             // 0x41c936..0x41c93c: lea ecx, [edx+0xd450]; call 0x41efd0
        if (cbyte(p, 0) !== 0) {                            // 0x41c941..0x41c944: cmp byte [eax], 0; je 0x41c94d
            return 1;                                       // 0x41c946..0x41c94c: mov eax, 1; ret
        }
        return 0;                                           // 0x41c94d..0x41c950: xor eax, eax; ret
    }

    // Port of sub_41d8f0 — PseudoC-result/sub_41d8f0.c; ghidra fcn.0041d8f0.c; disasm 0x41d8f0
    // thiscall (this = app), plain ret. Drains the packets of the CCListCommunication at +0x64 (sub_440fe0
    // "get next") and dispatches them on the packet type sub_41f040(packet); finally calls sub_419a92(this).
    /** Drains list-comm packets, dispatching each by type to screens, lists and info windows. */
    dispatchListCommPackets(): any {
        const var_88 = localRef(0);                              // [ebp-0x88]: packet pointer (out-param of sub_440fe0)
        let var_84: any = 0;                                          // [ebp-0x84]: info window under construction
        const var_80 = new Uint8Array(0x52);                     // [ebp-0x80..ebp-0x2f]: sprintf buffer (frame layout, §12c)
        const var_2e = localRef(0);                              // [ebp-0x2e]: int16 out-param of sub_43fd95
        const var_2c = localRef(0);                              // [ebp-0x2c]: int16 out-param of sub_43fbd4
        const var_28 = localRef(0);                              // [ebp-0x28]: int32 out-param of sub_43fbd4
        // 0x41d8fe..0x41d908: lea eax, [ebp-0x88]; push eax; mov ecx, [ebx+0x64]; call 0x440fe0
        let more: any = this.listCommunication.popIncomingMessage(var_88) !== 0;     // 0x41d90d..0x41d90f: test eax, eax; jne 0x41d91f
        // 0x41d91f..0x41d967: [ebp-0x24] = &ebx[0x30]; [ebp-0x20] = &ebx[0x38]; [ebp-0x1c] = &ebx[0x107d8];
        // [ebp-0x18] = &ebx[0x10810]; [ebp-0x14] = &ebx[0x68]; edi = &ebx[0xd884]; [ebp-0x10] = &ebx[0xd4];
        // [ebp-0xc] = &ebx[0xd0]; [ebp-8] = &ebx[0x80]; [ebp-4] = &ebx[0x64]

        // 0x41dee7: delete the info window [ebp-0x84] if it exists; jmp 0x41dd67
        const loc_41dee7 = () => {
            if (var_84 !== 0) {                                  // 0x41dee7..0x41deee: cmp dword [ebp-0x84], 0; je 0x41dd67
                if (var_84 !== 0) {                              // 0x41def4..0x41defb: cmp dword [ebp-0x84], 0; je 0x41dd67
                    var_84.releaseSurface();                          // 0x41df01..0x41df07: mov ecx, [ebp-0x84]; call 0x447bf4
                    crtOperatorDelete(var_84);                          // 0x41df0c..0x41df17: push [ebp-0x84]; call 0x46af0c; add esp, 4
                }
            }
        };

        // delete the open info window +0xd884 and clear the pointer (0x41db17..0x41db3a and its copies)
        const deleteInfoWindow = () => {
            const c = this.infoWindow;                          // mov ecx, [edi]
            if (c) {                                             // test ecx, ecx; je
                if (c) {                                         // test ecx, ecx; je
                    this.infoWindow.releaseSurface();                // mov ecx, [ebx+0xd884]; call 0x447bf4
                    crtOperatorDelete(this.infoWindow);                // push [ebx+0xd884]; call 0x46af0c; add esp, 4
                }
            }
            this.infoWindow = 0;                                // mov dword [edi], 0
        };

        // new CInfoWindow(sub_467000(9, strId), 1) — push 1; push strId; push 9; mov ecx, 0x4a0cc0; call 0x467000;
        // push eax; mov ecx, esi; call 0x447a41. Stack sharing (§7a): the `push 1` left by sub_467000 (ret 8) is the
        // second argument of sub_447a41.
        const newInfoWindow = (strId: any) => {
            let esi: any = crtOperatorNew(0x6c4);                         // push 0x6c4; call 0x46a378 (operator new); mov esi, eax
            if (esi) {                                           // test esi, esi; je
                zeroInit(esi, 'CInfoWindow');                    // decision X2: new memory is zero-filled
                const str = G.data_4a0cc0.getString(9, strId);
                esi = esi.initInfoWindow(str, 1);                   // mov esi, eax
            }
            return esi;
        };

        while (more) {
            // 0x41d96a
            let deletePacket: any = false;                            // true → 0x41dd52, false → 0x41dd67
            const eax = var_88.get().getMessageType();                // 0x41d96a..0x41d970: mov ecx, [ebp-0x88]; call 0x41f040
            // 0x41d975..0x41d9e5: compare chain on the packet type
            if (eax === 0x6) {                                   // 0x41d975..0x41d978: cmp eax, 6; je 0x41d9ea
                // 0x41d9ea..0x41d9f6: push [ebp-0xc] (&ebx[0xd0]); push [ebp-8] (&ebx[0x80]); mov ecx, [ebp-0x88]; call 0x43fab0
                var_88.get().readMsg06TextAndPort(this.hostAddress, ref(this, 'field_0xd0'));
                if (var_88.get() !== 0) {                        // 0x41d9fb..0x41da02: cmp dword [ebp-0x88], 0; je 0x41dd67
                    // 0x41da08..0x41da12: push 1; mov ecx, [ebp-0x88]; mov edx, [ecx]; call [edx]
                    const pkt = var_88.get();
                    pkt.destroy(1);
                }
            } else if (eax === 0xa) {                            // 0x41d97a..0x41d97d: cmp eax, 0xa; je 0x41da19
                // 0x41da19
                if (this.isJoinPending !== 0) {                      // 0x41da19..0x41da1f: mov ecx, [ebp-0x10]; cmp dword [ecx], 0; je 0x41dd67
                    const esi = newInfoWindow(0x27);             // 0x41da25..0x41da50 (string 9/0x27)
                    var_84 = esi;                                // 0x41da52..0x41da54: test esi, esi; mov [ebp-0x84], esi
                    // 0x41da5a: je 0x41dee7; 0x41da60..0x41da6b: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; je 0x41dee7
                    if (esi && esi.openInfoWindow(this.directDraw) !== 0) {
                        // 0x41da71..0x41da84: push 0x28; push 9; mov ecx, 0x4a0cc0; call 0x467000; push eax; push 0; mov ecx, esi; call 0x4481a5
                        esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0x28));
                        // 0x41da89..0x41da9c: push 0x29; push 9; …; push eax; push 2; mov ecx, esi; call 0x4481a5
                        esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x29));
                        this.replaceInfoWindow(esi, 3);                 // 0x41daa1..0x41daa6: push 3; push esi; mov ecx, ebx; call 0x41ea00
                    } else {
                        loc_41dee7();
                    }
                }
            } else if (eax === 0x9) {                            // 0x41d983..0x41d986: cmp eax, 9; je 0x41dd49
                // 0x41dd49..0x41dd4c: cmp dword [edi], 0; je 0x41dab0 (else 0x41dd52)
                if (this.infoWindow === 0) {
                    // 0x41dab0
                    const esi = newInfoWindow(0x2a);             // 0x41dab0..0x41dadb (string 9/0x2a)
                    // 0x41dadd..0x41daec: test esi, esi; je 0x41daf2; push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41dfe1
                    if (esi && esi.openInfoWindow(this.directDraw) !== 0) {
                        // 0x41dfe1..0x41dff4: push 0x2b; push 9; …; push eax; push 0; mov ecx, esi; call 0x4481a5
                        esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0x2b));
                        // 0x41dff9..0x41e012: push [0x47696c]; push 0x2c; push 9; mov ecx, 0x4a0cc0; call 0x467000 (ret 8);
                        // push eax; lea ecx, [ebp-0x80]; push ecx; call 0x46956c (sprintf: buf, fmt, [0x47696c]) — the three
                        // slots are freed by `add esp, 0xc` @0x41e076. 0x47696c is a read-only pointer (→ 0x47695d,
                        // _globals.md 0x47696c).
                        const fmt = G.data_4a0cc0.getString(9, 0x2c);
                        sprintf(var_80, fmt, ro_u32(0x47696c));
                        esi.setBodyLine(1, var_80);              // 0x41e017..0x41e01f: lea ecx, [ebp-0x80]; push ecx; push 1; mov ecx, esi; call 0x4481a5
                        esi.setBodyLine(3, G.data_4a0cc0.getString(9, 0x2d)); // 0x41e024..0x41e037
                        esi.setBodyLine(4, G.data_4a0cc0.getString(9, 0x2e)); // 0x41e03c..0x41e04f
                        esi.setBodyLine(5, G.data_4a0cc0.getString(9, 0x2f)); // 0x41e054..0x41e067
                        this.replaceInfoWindow(esi, 4);                 // 0x41e06c..0x41e071: push 4; push esi; mov ecx, ebx; call 0x41ea00
                        // 0x41e076..0x41e079: add esp, 0xc; jmp 0x41dd52
                    } else {
                        // 0x41daf2..0x41dafc: test esi, esi; je 0x41dd52; test esi, esi; je 0x41dd52
                        if (esi) {
                            if (esi) {
                                esi.releaseSurface();                 // 0x41db02..0x41db04: mov ecx, esi; call 0x447bf4
                                crtOperatorDelete(esi);                 // 0x41db09..0x41db0f: push esi; call 0x46af0c; add esp, 4
                            }
                        }
                        // 0x41db12: jmp 0x41dd52
                    }
                }
                deletePacket = true;                             // 0x41dd52
            } else if (eax === 0x104) {                          // 0x41d98c..0x41d991: cmp eax, 0x104; je 0x41db17
                deleteInfoWindow();                              // 0x41db17..0x41db3a
                const esi = newInfoWindow(0x30);                 // 0x41db40..0x41db6b (string 9/0x30)
                var_84 = esi;                                    // 0x41db6d..0x41db6f: test esi, esi; mov [ebp-0x84], esi
                // 0x41db75: je 0x41dee7; 0x41db7b..0x41db86: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; je 0x41dee7
                if (esi && esi.openInfoWindow(this.directDraw) !== 0) {
                    esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0x31)); // 0x41db8c..0x41db9f
                    esi.setBodyLine(1, G.data_4a0cc0.getString(9, 0x32)); // 0x41dba4..0x41dbb7
                    esi.setBodyLine(4, G.data_4a0cc0.getString(9, 0x33)); // 0x41dbbc..0x41dbcf
                    this.replaceInfoWindow(esi, 4);                     // 0x41dbd4..0x41dbd9: push 4; push esi; mov ecx, ebx; call 0x41ea00
                } else {
                    loc_41dee7();
                }
            } else if (eax === 0x102) {                          // 0x41d997..0x41d99c: cmp eax, 0x102; je 0x41dd85
                deleteInfoWindow();                              // 0x41dd85..0x41dda8
                const esi = newInfoWindow(0x34);                 // 0x41ddae..0x41ddd9 (string 9/0x34)
                var_84 = esi;                                    // 0x41dddb..0x41dddd: test esi, esi; mov [ebp-0x84], esi
                // 0x41dde3: je 0x41dee7; 0x41dde9..0x41ddf4: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41dbe3
                if (esi && esi.openInfoWindow(this.directDraw) !== 0) {
                    // 0x41dbe3
                    esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0x35)); // 0x41dbe3..0x41dbf6
                    esi.setBodyLine(3, G.data_4a0cc0.getString(9, 0x36)); // 0x41dbfb..0x41dc0e
                    esi.setBodyLine(4, G.data_4a0cc0.getString(9, 0x37)); // 0x41dc13..0x41dc26
                    this.replaceInfoWindow(esi, 4);                     // 0x41dc2b..0x41dc30: push 4; push esi; mov ecx, ebx; call 0x41ea00
                } else {
                    loc_41dee7();                                // 0x41ddfa: jmp 0x41dee7
                }
            } else if (eax === 0x103) {                          // 0x41d9a2..0x41d9a7: cmp eax, 0x103; je 0x41ddff
                deleteInfoWindow();                              // 0x41ddff..0x41de22
                const esi = newInfoWindow(0x38);                 // 0x41de28..0x41de53 (string 9/0x38)
                var_84 = esi;                                    // 0x41de55..0x41de57: test esi, esi; mov [ebp-0x84], esi
                // 0x41de5d: je 0x41dee7; 0x41de63..0x41de6e: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41dc3a
                if (esi && esi.openInfoWindow(this.directDraw) !== 0) {
                    // 0x41dc3a
                    esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0x39)); // 0x41dc3a..0x41dc4d
                    esi.setBodyLine(1, G.data_4a0cc0.getString(9, 0x3a)); // 0x41dc52..0x41dc65
                    esi.setBodyLine(4, G.data_4a0cc0.getString(9, 0x3b)); // 0x41dc6a..0x41dc7d
                    this.replaceInfoWindow(esi, 7);                     // 0x41dc82..0x41dc87: push 7; push esi; mov ecx, ebx; call 0x41ea00
                } else {
                    loc_41dee7();                                // 0x41de74: jmp 0x41dee7
                }
            } else if (eax === 0x101) {                          // 0x41d9ad..0x41d9b2: cmp eax, 0x101; je 0x41de76
                deleteInfoWindow();                              // 0x41de76..0x41de99
                const esi = newInfoWindow(0x3c);                 // 0x41de9f..0x41deca (string 9/0x3c)
                var_84 = esi;                                    // 0x41decc..0x41dece: test esi, esi; mov [ebp-0x84], esi
                // 0x41ded4: je 0x41dee7; 0x41ded6..0x41dee1: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41dc91
                if (esi && esi.openInfoWindow(this.directDraw) !== 0) {
                    // 0x41dc91
                    esi.setBodyLine(0, G.data_4a0cc0.getString(9, 0x3d)); // 0x41dc91..0x41dca4
                    esi.setBodyLine(1, G.data_4a0cc0.getString(9, 0x3e)); // 0x41dca9..0x41dcbc
                    esi.setBodyLine(2, G.data_4a0cc0.getString(9, 0x3f)); // 0x41dcc1..0x41dcd4
                    esi.setBodyLine(4, G.data_4a0cc0.getString(9, 0x40)); // 0x41dcd9..0x41dcec
                    this.replaceInfoWindow(esi, 7);                     // 0x41dcf1..0x41dcf6: push 7; push esi; mov ecx, ebx; call 0x41ea00
                } else {
                    loc_41dee7();                                // falls into 0x41dee7
                }
            } else if (eax === 0x7a || eax === 0x7b) {           // 0x41d9b8..0x41d9c4: cmp eax, 0x7a / 0x7b; je 0x41df1f
                // 0x41df1f..0x41df29: lea ecx, [ebp-0x2e]; push ecx; mov ecx, [ebp-0x88]; call 0x43fd95
                if (var_88.get().readMsg7aOr7bSubWord(var_2e) === 0) {    // 0x41df2e..0x41df30: test eax, eax; je 0x41dd52
                    deletePacket = true;
                } else {
                    const w = i16(var_2e.get());                 // 0x41df36: movsx ecx, word [ebp-0x2e]
                    if (w === 0) {                               // 0x41df3a..0x41df3c: test ecx, ecx; je 0x41df48
                        // 0x41df48..0x41df51: push [ebp-0x88]; mov ecx, [ebp-0x14]; call 0x43e332
                        this.peerList.handleGameListPacket(var_88.get());
                    } else if (w === 1) {                        // 0x41df3e..0x41df41: cmp ecx, 1; je 0x41df5b
                        // 0x41df5b..0x41df64: push [ebp-0x88]; mov ecx, [ebp-0x18]; call 0x45f0f8
                        this.sessionList.processGameListPacket(var_88.get());
                    } else {
                        deletePacket = true;                     // 0x41df43: jmp 0x41dd52
                    }
                }
            } else if (eax === 0x79) {                           // 0x41d9ca..0x41d9cd: cmp eax, 0x79; je 0x41df6e
                // 0x41df6e..0x41df7c: lea ecx, [ebp-0x28]; push ecx; lea ecx, [ebp-0x2c]; push ecx; mov ecx, [ebp-0x88]; call 0x43fbd4
                if (var_88.get().readMsg79(var_2c, var_28) !== 0) { // 0x41df81..0x41df83: test eax, eax; je 0x41dd67
                    if (i16(var_2c.get()) === 1) {               // 0x41df89..0x41df8e: cmp word [ebp-0x2c], 1; je 0x41dcfd
                        // 0x41dcfd
                        const c38 = this.startNetScreen;              // 0x41dcfd..0x41dd00: mov ecx, [ebp-0x20]; mov ecx, [ecx]
                        if (c38) {                               // 0x41dd02..0x41dd04: test ecx, ecx; je 0x41dd0e
                            c38.setOnlinePlayerCount(var_28.get());       // 0x41dd06..0x41dd09: push [ebp-0x28]; call 0x41f070
                        }
                        // 0x41dd0e..0x41dd18: mov ecx, [ebp-0x1c]; call 0x41ee70; test eax, eax; jne 0x41df94
                        if (this.packetQueue.isConnected() === 0) {
                            // 0x41dd1e: call 0x41f090 — ecx is still [ebp-0x1c] (= &ebx[0x107d8]): sub_41ee70 does not
                            // write ecx (0x41ee70..0x41ee80), CApp.md §0 (d)
                            this.packetQueue.markConnected();
                            // 0x41dd23..0x41dd32: mov ecx, [ebp-0x1c]; call 0x41ee90; push eax; mov ecx, [ebp-0x88]; call 0x41f0b0
                            const blk = this.packetQueue.getServerAddress();
                            copyPacketPeerAddress(var_88.get(), blk);
                        }
                        // 0x41dd37: jmp 0x41df94
                    }
                    // 0x41df94..0x41df9d: push [ebp-0x88]; mov ecx, [ebp-0x1c]; call 0x461288
                    this.packetQueue.handleServerReply(var_88.get());
                }
            } else if (eax === 0x7c) {                           // 0x41d9d3..0x41d9d6: cmp eax, 0x7c; je 0x41dd3c
                // 0x41dd3c..0x41dd42: mov ecx, [ebp-0x24]; cmp dword [ecx], 0; je 0x41dd67; 0x41dd44: jmp 0x41dfaf
                if (this.newGameScreen !== 0) {
                    // 0x41dfaf..0x41dfba: push [ebp-0x88]; mov ecx, [ebp-0x24]; mov ecx, [ecx]; call 0x4262e0
                    handleNewGameScreenMessage(this.newGameScreen, var_88.get());
                }
            } else if (eax === 0x7e) {                           // 0x41d9dc..0x41d9df: cmp eax, 0x7e; je 0x41df94
                // 0x41df94..0x41df9d: push [ebp-0x88]; mov ecx, [ebp-0x1c]; call 0x461288
                this.packetQueue.handleServerReply(var_88.get());
            } else {                                             // 0x41d9e5: jmp 0x41dfa7
                // 0x41dfa7..0x41dfad: mov ecx, [ebp-0x24]; cmp dword [ecx], 0; je 0x41dfc4
                if (this.newGameScreen !== 0) {
                    // 0x41dfaf..0x41dfba: push [ebp-0x88]; mov ecx, [ebp-0x24]; mov ecx, [ecx]; call 0x4262e0
                    handleNewGameScreenMessage(this.newGameScreen, var_88.get());
                } else {
                    const c38 = this.startNetScreen;                  // 0x41dfc4..0x41dfc7: mov ecx, [ebp-0x20]; mov ecx, [ecx]
                    if (c38) {                                   // 0x41dfc9..0x41dfcb: test ecx, ecx; je 0x41dd52
                        c38.handleNetworkPacket(var_88.get());           // 0x41dfd1..0x41dfd7: push [ebp-0x88]; call 0x4366a5
                    } else {
                        deletePacket = true;
                    }
                }
            }
            if (deletePacket) {
                // 0x41dd52
                if (var_88.get() !== 0) {                        // 0x41dd52..0x41dd59: cmp dword [ebp-0x88], 0; je 0x41dd67
                    // 0x41dd5b..0x41dd65: push 1; mov ecx, [ebp-0x88]; mov edx, [ecx]; call [edx]
                    const pkt = var_88.get();
                    pkt.destroy(1);
                }
            }
            // 0x41dd67..0x41dd73: lea ecx, [ebp-0x88]; push ecx; mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x440fe0
            more = this.listCommunication.popIncomingMessage(var_88) !== 0;     // 0x41dd78..0x41dd80: test eax, eax; jne 0x41d96a; jmp 0x41d911
        }

        // 0x41d911..0x41d913: mov ecx, ebx; call 0x419a92
        return this.tickMenusAndNetwork();                                  // 0x41d918..0x41d91e: ret (eax = sub_419a92 result)
    }

    // Port of sub_41e080 — PseudoC-result/sub_41e080.c; ghidra fcn.0041e080.c; disasm 0x41e080
    // fastcall (ecx = app); called only from sub_419290 @0x4192a2. Plain ret.
    /** Restores the primary surface and asks the active screens and info window to restore theirs. */
    restoreSurfaces(): any {
        // 0x41e087..0x41e08d: mov ecx, [ebx+4]; push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore)
        const esi = this.primarySurface.restore();   // 0x41e090: mov esi, eax
        // 0x41e092..0x41e09a: push 0; mov ecx, [ebx+4]; push ecx; mov ecx, [ecx]; call [ecx+0x7c] (SetPalette(NULL))
        this.primarySurface.setPalette(0);
        if (esi !== 0) {                                    // 0x41e09d..0x41e09f: test esi, esi; jne 0x41e137
            return esi;                                     // 0x41e137: mov eax, esi
        }
        if (this.isInGame !== 0) {                         // 0x41e0a5..0x41e0a9: cmp dword [ebx+0x48], 0; je 0x41e0b9
            const c4c = this.gameScreen;                     // 0x41e0ab: mov ecx, [ebx+0x4c]
            if (c4c) {                                      // 0x41e0ae..0x41e0b0: test ecx, ecx; je 0x41e128
                c4c.reloadScreenResources();                            // 0x41e0b2: call 0x414580
            }                                               // 0x41e0b7: jmp 0x41e128
        } else {
            const c40 = this.scenarioScreen;                     // 0x41e0b9: mov ecx, [ebx+0x40]
            if (c40) {                                      // 0x41e0bc..0x41e0be: test ecx, ecx; je 0x41e0c5
                c40.restoreScenarioSurfaces();                            // 0x41e0c0: call 0x4650e0
            }
            const ce8b4 = this.licenceScreen;                 // 0x41e0c5: mov ecx, [ebx+0xe8b4]
            if (ce8b4) {                                    // 0x41e0cb..0x41e0cd: test ecx, ecx; je 0x41e0d4
                ce8b4.restoreSurfaces();                          // 0x41e0cf: call 0x45d020
            }
            const c24 = this.mainMenu;                     // 0x41e0d4: mov ecx, [ebx+0x24]
            if (c24) {                                      // 0x41e0d7..0x41e0d9: test ecx, ecx; je 0x41e0e0
                c24.restoreSurfaces();                            // 0x41e0db: call 0x4093f7
            }
            const c28 = this.creditsScreen;                     // 0x41e0e0: mov ecx, [ebx+0x28]
            if (c28) {                                      // 0x41e0e3..0x41e0e5: test ecx, ecx; je 0x41e0ec
                c28.restoreSurfaces();                            // 0x41e0e7: call 0x4077c0
            }
            const c2c = this.preferencesScreen;                     // 0x41e0ec: mov ecx, [ebx+0x2c]
            if (c2c) {                                      // 0x41e0ef..0x41e0f1: test ecx, ecx; je 0x41e0f8
                c2c.restoreSurfaces();                            // 0x41e0f3: call 0x433ab3
            }
            const c30 = this.newGameScreen;                     // 0x41e0f8: mov ecx, [ebx+0x30]
            if (c30) {                                      // 0x41e0fb..0x41e0fd: test ecx, ecx; je 0x41e104
                c30.restoreSurfaces();                            // 0x41e0ff: call 0x426894
            }
            const c34 = this.joinGameScreen;                     // 0x41e104: mov ecx, [ebx+0x34]
            if (c34) {                                      // 0x41e107..0x41e109: test ecx, ecx; je 0x41e110
                c34.restoreSurfaces();                            // 0x41e10b: call 0x418f07
            }
            const c38 = this.startNetScreen;                     // 0x41e110: mov ecx, [ebx+0x38]
            if (c38) {                                      // 0x41e113..0x41e115: test ecx, ecx; je 0x41e11c
                c38.restoreSurfaces();                            // 0x41e117: call 0x436674
            }
            const c3c = this.gameEndScreen;                     // 0x41e11c: mov ecx, [ebx+0x3c]
            if (c3c) {                                      // 0x41e11f..0x41e121: test ecx, ecx; je 0x41e128
                c3c.restoreSurfaces();                            // 0x41e123: call 0x43dd22
            }
        }
        const cd884 = this.infoWindow;                     // 0x41e128: mov ecx, [ebx+0xd884]
        if (cd884) {                                        // 0x41e12e..0x41e130: test ecx, ecx; je 0x41e137
            cd884.restoreSurface();                              // 0x41e132: call 0x448183
        }
        return esi;                                         // 0x41e137: mov eax, esi; ret
    }

    // Port of sub_41ef30 — PseudoC-result/sub_41ef30.c; ghidra fcn.0041ef30.c; disasm 0x41ef30
    // fastcall (ecx = app). Plain ret; returns sub_41ee70's eax.
    /** Returns the packet queue's server-reply flag (set by a 0x79 reply). */
    hasServerReply(): any {
        // 0x41ef37..0x41ef40: mov ecx, [ebp-4]; add ecx, 0x107d8; call 0x41ee70
        return this.packetQueue.isConnected();
    }

    // Port of sub_426a50 — PseudoC-result/sub_426a50.c; ghidra fcn.00426a50.c; disasm 0x426a50
    // fastcall (ecx = app): getter of &this->+0x107d8 (embedded CAppSub107d8). Plain ret.
    /** Returns the embedded pending-packet queue at +0x107d8 (CAppSub107d8). */
    getPacketQueue(): any {
        return this.packetQueue;                         // 0x426a57..0x426a5a: mov eax, [ebp-4]; add eax, 0x107d8
    }

    // Port of sub_436c30 — PseudoC-result/sub_436c30.c; ghidra fcn.00436c30.c; disasm 0x436c30
    // fastcall (ecx = app): getter of &this->+0x10810 (embedded CAppSub10810). Plain ret.
    /** Returns the embedded sorted session record list at +0x10810 (CAppSub10810). */
    getSessionList(): any {
        return this.sessionList;                         // 0x436c37..0x436c3a: mov eax, [ebp-4]; add eax, 0x10810
    }

    // Port of sub_43e540 — PseudoC-result/sub_43e540.c; ghidra fcn.0043e540.c; disasm 0x43e540
    // fastcall (ecx = app): getter of +0x48. Plain ret.
    /** Returns the flag at +0x48 that is set while the in-game screen is running. */
    isGameScreenActive(): any {
        return this.isInGame;                            // 0x43e547..0x43e54a: mov eax, [ebp-4]; mov eax, [eax+0x48]
    }

    // Port of sub_43e560 — PseudoC-result/sub_43e560.c; ghidra fcn.0043e560.c; disasm 0x43e560
    // fastcall (ecx = app): getter of +0xc (WM_ACTIVATEAPP wParam). Plain ret.
    /** Returns the last WM_ACTIVATEAPP wParam stored at +0xc. */
    isAppActive(): any {
        return this.isActive;                             // 0x43e567..0x43e56a: mov eax, [ebp-4]; mov eax, [eax+0xc]
    }

    // Port of sub_468dc0 — PseudoC-result/sub_468dc0.c; ghidra fcn.00468dc0.c; disasm 0x468dc0
    // fastcall (ecx = app): getter of +0xe4 (IDirectSound). Plain ret.
    /** Returns the IDirectSound interface stored at +0xe4. */
    getDirectSound(): any {
        return this.directSound;                            // 0x468dc7..0x468dca: mov eax, [ebp-4]; mov eax, [eax+0xe4]
    }
}

