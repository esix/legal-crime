// Helpers that go through the global app object: messages, sounds, banner, HUD buttons, comm status,
// the window procedure, WinMain and the CD audio global.
// <imports>
import { DispatchMessageA, MessageBoxA, TranslateMessage } from "../host/user32.js";
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, csbyte, int16 } from "../runtime/mem.js";
import { DestroyWindow, GetMessageA } from "../runtime/win32.js";
import { CApp } from "./classes.ts";
import { atexit, crtOperatorDelete, strstr } from "./crt.js";
// </imports>

// Original: sub_408a70 at 0x408a70
// cdecl, caller cleanup. _abi.json: 9 params (callers push/clean up to 9 slots); the body reads s0..s2 only.
/** Forwards a message of the given kind to the app's game-message display, if the app exists. */
export function postGameMessage(kind, position, text, unused1, unused2, unused3, unused4, unused5, unused6) {
    if (G.data_477994 !== 0) {
        // callee pops 3 slots
        G.data_477994.showGameMessage(kind, text, position);
    }
    return; // eax not set: original returns caller's stale eax (0x408a90; _abi.json returns "none")
}

// Original: sub_408a92 at 0x408a92
// cdecl; s1 is read as a signed word.
/** Plays the app sound slot (loop read as int16), if the app exists. */
export function playGameSound(slotIndex, loop) {
    if (G.data_477994 !== 0) {
        const loopFlag = int16(loop);
        G.data_477994.playSound(slotIndex, loopFlag);
    }
    return; // eax not set: original returns caller's stale eax (0x408ab1; _abi.json returns "none")
}

// Original: sub_408ab3 at 0x408ab3
/** Stops the app sound slot, if the app exists. */
export function stopGameSound(slotIndex) {
    if (G.data_477994 !== 0) {
        G.data_477994.stopSound(slotIndex);
    }
    return; // eax not set: original returns caller's stale eax (0x408acd; _abi.json returns "none")
}

// Original: sub_408be2 at 0x408be2
// cdecl; s1 is read as a signed word.
/** Sets the CD audio music mode (restart read as int16). */
export function setCdMusicMode(mode, restart) {
    const restartFlag = int16(restart);
    return G.data_4a0e54.setMusicMode(mode, restartFlag); // eax passed through
}

// Original: sub_408c00 at 0x408c00
/** Returns the CD audio music mode. */
export function getCdMusicMode() {
    // eax passed through
    return G.data_4a0e54.getMusicMode();
}

// Original: sub_408c10 at 0x408c10
/** Sets the game screen's banner text, if the app and game screen exist. */
export function showBannerText(text) {
    if (G.data_477994 !== 0) {
        if (G.data_477994.getGameScreen() !== 0) {
            const screen = G.data_477994.getGameScreen();
            screen.setBannerText(text);
        }
    }
    return; // eax not set: original returns caller's stale eax (0x408c40; _abi.json returns "none")
}

// Original: sub_408c42 at 0x408c42
/** Hides the game screen's banner, if the app and game screen exist. */
export function hideBannerText() {
    if (G.data_477994 !== 0) {
        if (G.data_477994.getGameScreen() !== 0) {
            const screen = G.data_477994.getGameScreen();
            screen.hideBanner();
        }
    }
    return; // eax not set: original returns caller's stale eax (0x408c6f; _abi.json returns "none")
}

// Original: sub_408c71 at 0x408c71
/** Returns the +0x60 status of the network player slot with this id, or -1. */
export function getNetPlayerStatus(playerId) {
    if (G.data_477994 !== 0) {
        const player = G.data_477994.findPlayerById(playerId);
        if (player !== 0) {
            return player.getStatus();          // eax passed through
        }
    }
    return -1;
}

// Original: sub_408ca0 at 0x408ca0
/** Returns 1 if the network player slot with this id has a negative +0x60 status. */
export function isNetPlayerStatusNegative(playerId) {
    if (G.data_477994 !== 0) {
        const player = G.data_477994.findPlayerById(playerId);
        if (player !== 0) {
            if (player.isStatusNegative() !== 0) {
                return 1;
            }
        }
    }
    return 0;
}

// Original: sub_408cd4 at 0x408cd4
/** Returns the app comm object's vtable +0x40 result, or 0 without app/comm. */
export function queryCommStatus() {
    let result = 0;
    if (G.data_477994 !== result) {
        if (G.data_477994.getCommObject() !== 0) {
            const comm = G.data_477994.getCommObject();
            result = comm.vt40();
        }
    }
    return result;
}

// Original: sub_408d10 at 0x408d10
/** Returns the app comm object's vtable +0x44 result, or 0 without app/comm. */
export function queryCommError() {
    let result = 0;
    if (G.data_477994 !== result) {
        if (G.data_477994.getCommObject() !== 0) {
            const comm = G.data_477994.getCommObject();
            result = comm.vt44();
        }
    }
    return result;
}

// Original: sub_419251 at 0x419251
// cdecl, no params. Destroys and frees the game object G.data_477994, then clears the pointer.
/** Destroys and frees the global app object and clears its pointer. */
export function destroyGlobalApp() {
    if (G.data_477994 !== 0) {
        if (G.data_477994 !== 0) {
            G.data_477994.destroyApp();
            crtOperatorDelete(G.data_477994);
        }
        G.data_477994 = 0;
    }
    return; // eax not set: original returns caller's stale eax (eax = sub_46af0c result / [0x477994] on some paths)
}

// Original: sub_419290 at 0x419290
// cdecl, no params. Returns sub_41e080(G.data_477994), or 0 when there is no game object.
/** Restores the global app's DirectDraw surfaces; returns 0 when there is no app. */
export function restoreAppSurfaces() {
    if (G.data_477994 !== 0) {
        return G.data_477994.restoreSurfaces();
    }
    return 0;
}

// Original: sub_4192b0 at 0x4192b0
// __stdcall, ret 0x10 (4 slots). Window procedure (its address is loaded at 0x419fe4: mov ecx, 0x4192b0).
// Forwards the 4 arguments to sub_41adb0(G.data_477994, ...) when the game object exists, else returns 0.
/** Main window procedure: forwards messages to the global app, else returns 0. */
export function mainWindowProc(hwnd, msg, wParam, lParam) {
    let result = 0;
    if (G.data_477994 !== result) {
        result = G.data_477994.windowProc(hwnd, msg, wParam, lParam);
    }
    return result;
}

// Original: sub_4192e0 at 0x4192e0
// cdecl (1 slot): s0 = HWND. Frees the game object, destroys the window, returns 0.
// Import [0x401f88] = DestroyWindow (IAT hint/name RVA 0x1b72 read from the image).
/** Frees the global app, destroys the window and returns 0. */
export function shutdownAppWindow(hwnd) {
    destroyGlobalApp();
    DestroyWindow(hwnd);
    return 0;
}

// Original: sub_41eae8 at 0x41eae8
// cdecl (s0 = string to search, s1 = option name, s2 = output buffer or NULL, s3 = max chars), plain ret.
// Finds option s1 in s0 and copies the following word (or "quoted string") into s2.
// Returns 0 = ok, 1 = option not found, 2/3 = no value after it, 4 = unterminated quote.
/** Finds an option in the command line and copies its word or quoted value; returns 0-4. */
export function parseCommandLineOption(cmdLine, optionName, outValue, maxLength) {
    const match = strstr(cmdLine, optionName);                     // strstr(s0, s1) → ebx
    if (match === 0) {
        return 1;
    }
    if (outValue === 0) {
        return 0;
    }
    let p = 0;                                          // byte index into the strstr result
    let ch = cbyte(match, p);
    if (ch !== 0 && ch !== 0x20) {                      // je / cmp cl,0x20
        do {
            p++;
            ch = cbyte(match, p);
            if (ch === 0) break;
        } while (ch !== 0x20);
    }
    if (cbyte(match, p) === 0) {
        return 2;
    }
    if (cbyte(match, p) === 0x20) {
        do {
            p++;
        } while (cbyte(match, p) === 0x20);
    }
    if (cbyte(match, p) === 0) {
        return 3;
    }
    let len = 0;
    ch = 0x22;
    if (cbyte(match, p) === ch) {
        p++;
        if (maxLength > len) {
            const first = cbyte(match, p);
            if (first !== 0 && first !== ch) {                // je / cmp al,cl
                do {
                    outValue[len] = cbyte(match, p);
                    p++;
                    len++;
                    if (len >= maxLength) break;
                    ch = cbyte(match, p);
                    if (ch === 0) break;
                } while (ch !== 0x22);                  // else jmp 0x41eb73
            }
        }
        if (cbyte(match, p) !== 0x22) {
            return 4;
        }
    } else {
        if (maxLength > len) {
            ch = cbyte(match, p);
            if (ch !== 0 && ch !== 0x20) {              // je / cmp cl,0x20
                do {
                    outValue[len] = cbyte(match, p);
                    p++;
                    len++;
                    if (len >= maxLength) break;
                    ch = cbyte(match, p);
                    if (ch === 0) break;
                } while (ch !== 0x20);                  // else jmp 0x41eb91
            }
        }
    }
    outValue[len] = 0;
    return 0;
}

// Original: sub_41ebd5 at 0x41ebd5
// stdcall WinMain(s0 = hInstance, s1 = hPrevInstance (unused), s2 = lpCmdLine, s3 = nCmdShow), ret 0x10.
// Includes the jump-table case bodies sub_41ed90 (0x41ed90) and sub_41edba (0x41edba).
/** WinMain: parses -host/-client/-name, creates the app and runs the message loop. */
export function winMain(hInstance, unused1, cmdLine, nCmdShow) {
    let result;
    const msg = zeroInit({}, 'W32_MSG');            // [ebp-0x11c]: MSG (wParam at [ebp-0x114])
    const hostBuf = new Uint8Array(0xfc);                // [ebp-0xfc]: char buffer (0xfc bytes up to ebp)
    let zero = 0;
    let hostArg = zero;
    G.data_4e49d0 = hInstance;                                 // mov [0x4e49d0], hInstance
    if (parseCommandLineOption(cmdLine, 0x478ef4, zero, zero) !== 0) {
        result = parseCommandLineOption(cmdLine, 0x478f00, hostBuf, 0x14);
        // table 0x478f1c (image) = [0x41ed3d, 0x41ec14, 0x41ed90, 0x41ed90, 0x41ed90]
        switch (result) {
            case 0: {
                const firstChar = csbyte(hostBuf, 0);
                if (firstChar < 0x30 || firstChar > 0x39) {           // jl / cmp al,0x39
                    MessageBoxA(0, G.data_4a0cc0.getString(9, 0x44), 0x476950, 0);
                    return 1;
                }
                hostArg = hostBuf;
                G.data_4779b0 = 1;
                break;
            }
            case 1:
                break;
            case 2:
            case 3:
            case 4:                                     // 0x41ed90 (fragment sub_41ed90)
                MessageBoxA(0, G.data_4a0cc0.getString(9, 0x45), 0x476950, 0);
                return 1;
            default:                                    // ebx > 4 unsigned, incl. negative
                break;
        }
    } else {
        G.data_4779b0 = 1;
    }
    result = parseCommandLineOption(cmdLine, 0x478efa, G.data_4e4dcc, 0x13);
    // table 0x478f08 (image) = [0x41ec39, 0x41ec43, 0x41edba, 0x41edba, 0x41edba]
    switch (result) {
        case 0:
            G.data_4779b4 = 1;
            break;                                      // falls into 0x41ec43
        case 1:
            break;
        case 2:
        case 3:
        case 4:                                         // 0x41edba (fragment sub_41edba)
            MessageBoxA(0, G.data_4a0cc0.getString(9, 0x46), 0x476950, 0);
            return 1;
        default:                                        // ebx > 4 unsigned, incl. negative
            break;
    }
    result = new CApp().initApp();
    G.data_477994 = result;
    if (result === 0) {
        return 0;
    }
    if (result.initWindowAndDisplay(hInstance, nCmdShow, G.data_4779b0, hostArg) === 0) {
        MessageBoxA(0, G.data_4a0cc0.getString(9, 0x47), 0x476950, 0);
        return 0;
    }
    if (GetMessageA(msg, 0, 0, 0) !== 0) {
        do {
            TranslateMessage(msg);
            DispatchMessageA(msg);
            // GetMessageA(&msg, 0, 0, 0)
        } while (GetMessageA(msg, 0, 0, 0) !== 0);
    }
    // 0x41eccd (reached also by jmp 0x41eccd @0x41ed10)
    destroyGlobalApp();
    return msg.field_0x8;
}

// Original: sub_41ede4 at 0x41ede4
// atexit callback (registered by `push 0x41ede4; call 0x46c1c0` @0x41ee00 in sub_41edf3): destroys the
// static CCDAudio instance at 0x4a0e54.
/** atexit callback that destroys the static CD audio object. */
export function destroyCdAudioAtExit() {
    G.data_4a0e54.destroy();
    return; // eax not set: original returns caller's stale eax (0x41edf2: ret; sub_460868 returns none)
}

// Original: sub_41edf3 at 0x41edf3
// cdecl, no params; eax = the atexit result (nothing after the call writes eax).
/** Static initializer: constructs the global CD audio object and registers its atexit dtor. */
export function constructCDAudioGlobal() {
    G.data_4a0e54.initCDAudio();                          // CCDAudio ctor
    return atexit(0x41ede4);
}

// Original: sub_437760 at 0x437760
// stdcall (ret 4), s0. Stack sharing: s0 is pushed @0x437763 before sub_408dd0 (0 slots, caller cleanup)
// and is consumed as the stack argument of sub_40a118 (ret 4).
/** Clears a HUD command button on the game screen. */
export function clearGameHudButton(buttonIndex) {
    const screen = G.data_477994.getGameScreen();
    screen.clearHudButton(buttonIndex);
    return; // eax not set: original returns caller's stale eax (_abi.json: returns none)
}

// Original: sub_4378e6 at 0x4378e6
// stdcall (ret 0x10), no direct callers. Stack sharing: the five pushes @0x4378ea..0x4378f5
// (0x11, s3, s2, s1, s0) are left on the stack across sub_41ab62 (0 slots) and become the arguments of the COM call
// IDirectDrawSurface::BltFast (slot 0x1c) on the surface sub_41ab62 returns: BltFast(surf, s0 x, s1 y, s2 srcSurface,
// s3 srcRect, 0x11 = DDBLTFAST_SRCCOLORKEY | DDBLTFAST_WAIT). Returns BltFast's HRESULT.
/** BltFasts a color-keyed source rectangle onto the app back buffer. */
export function bltFastToBackBuffer(x, y, srcSurface, srcRect) {
    const backBuffer = G.data_477994.getBackBuffer();
    return backBuffer.bltFast(x, y, srcSurface, srcRect, 0x11);
}

// Original: sub_4383b0 at 0x4383b0
// stdcall (ret 0x14), 5 slots. Stack sharing: the five pushes @0x4383b3..0x4383bf are left across
// sub_408dd0 (0 slots) and are consumed by sub_414683 (ret 0x14).
/** Configures a HUD command button on the game screen. */
export function setGameHudButton(commandCode, buttonIndex, spriteIndex, text, hotkey) {
    const screen = G.data_477994.getGameScreen();
    screen.setHudButton(commandCode, buttonIndex, spriteIndex, text, hotkey);
    return; // eax not set: original returns caller's stale eax (_abi.json: returns none)
}

// Original: sub_4603a2 at 0x4603a2
// __stdcall, ret 8: s0 = x (low word read, movzx), s1 = y (low word read, movzx). If the point lies
// strictly inside the rectangle (0x48e4dc, 0x48e4e0)-(0x48e4e4, 0x48e4e8) (read-only int32 globals,
// file values 350, 468, 450, 493), calls sub_41d670(app, 0, 0) and returns 1; else returns 0.
/** If the point is inside the game-rank window's close box, plays a click and returns 1. */
export function handleRankWindowCloseClick(x, y) {
    let coord = y & 0xffff;
    if (coord <= ro_i32(0x48e4e0)) return 0;
    if (coord >= ro_i32(0x48e4e8)) return 0;
    coord = x & 0xffff;
    if (coord <= ro_i32(0x48e4dc)) return 0;
    if (coord >= ro_i32(0x48e4e4)) return 0;
    G.data_477994.playSound(0, 0);
    return 1;
}
