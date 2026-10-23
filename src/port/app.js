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
// Callers pass up to 9 arguments; only the first three are read.
/** Forwards a message of the given kind to the app's game-message display, if the app exists. */
export function postGameMessage(kind, position, text, unused1, unused2, unused3, unused4, unused5, unused6) {
    if (G.data_477994 !== 0) {
        G.data_477994.showGameMessage(kind, text, position);
    }
    return; // the original returns no value
}

// Original: sub_408a92 at 0x408a92
// loop is read as a signed 16-bit value.
/** Plays the app sound slot (loop read as int16), if the app exists. */
export function playGameSound(slotIndex, loop) {
    if (G.data_477994 !== 0) {
        const loopFlag = int16(loop);
        G.data_477994.playSound(slotIndex, loopFlag);
    }
    return; // the original returns no value
}

// Original: sub_408ab3 at 0x408ab3
/** Stops the app sound slot, if the app exists. */
export function stopGameSound(slotIndex) {
    if (G.data_477994 !== 0) {
        G.data_477994.stopSound(slotIndex);
    }
    return; // the original returns no value
}

// Original: sub_408be2 at 0x408be2
// restart is read as a signed 16-bit value.
/** Sets the CD audio music mode (restart read as int16). */
export function setCdMusicMode(mode, restart) {
    const restartFlag = int16(restart);
    return G.data_4a0e54.setMusicMode(mode, restartFlag);
}

// Original: sub_408c00 at 0x408c00
/** Returns the CD audio music mode. */
export function getCdMusicMode() {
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
    return; // the original returns no value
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
    return; // the original returns no value
}

// Original: sub_408c71 at 0x408c71
/** Returns the status of the network player slot with this id, or -1. */
export function getNetPlayerStatus(playerId) {
    if (G.data_477994 !== 0) {
        const player = G.data_477994.findPlayerById(playerId);
        if (player !== 0) {
            return player.getStatus();
        }
    }
    return -1;
}

// Original: sub_408ca0 at 0x408ca0
/** Returns 1 if the network player slot with this id has a negative status. */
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
/** Destroys and frees the global app object and clears its pointer. */
export function destroyGlobalApp() {
    if (G.data_477994 !== 0) {
        if (G.data_477994 !== 0) {
            G.data_477994.destroyApp();
            crtOperatorDelete(G.data_477994);
        }
        G.data_477994 = 0;
    }
    return; // the original returns no value
}

// Original: sub_419290 at 0x419290
/** Restores the global app's DirectDraw surfaces; returns 0 when there is no app. */
export function restoreAppSurfaces() {
    if (G.data_477994 !== 0) {
        return G.data_477994.restoreSurfaces();
    }
    return 0;
}

// Original: sub_4192b0 at 0x4192b0
// Registered as the window class's lpfnWndProc (address 0x4192b0).
/** Main window procedure: forwards messages to the global app, else returns 0. */
export function mainWindowProc(hwnd, msg, wParam, lParam) {
    let result = 0;
    if (G.data_477994 !== result) {
        result = G.data_477994.windowProc(hwnd, msg, wParam, lParam);
    }
    return result;
}

// Original: sub_4192e0 at 0x4192e0
/** Frees the global app, destroys the window and returns 0. */
export function shutdownAppWindow(hwnd) {
    destroyGlobalApp();
    DestroyWindow(hwnd);
    return 0;
}

// Original: sub_41eae8 at 0x41eae8
// Finds optionName in cmdLine and copies the following word (or "quoted string") into outValue (may be NULL),
// at most maxLength chars.
// Returns 0 = ok, 1 = option not found, 2/3 = no value after it, 4 = unterminated quote.
/** Finds an option in the command line and copies its word or quoted value; returns 0-4. */
export function parseCommandLineOption(cmdLine, optionName, outValue, maxLength) {
    const match = strstr(cmdLine, optionName);
    if (match === 0) {
        return 1;
    }
    if (outValue === 0) {
        return 0;
    }
    let p = 0;                                          // byte index into the strstr result
    let ch = cbyte(match, p);
    if (ch !== 0 && ch !== 0x20) {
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
            if (first !== 0 && first !== ch) {
                do {
                    outValue[len] = cbyte(match, p);
                    p++;
                    len++;
                    if (len >= maxLength) break;
                    ch = cbyte(match, p);
                    if (ch === 0) break;
                } while (ch !== 0x22);
            }
        }
        if (cbyte(match, p) !== 0x22) {
            return 4;
        }
    } else {
        if (maxLength > len) {
            ch = cbyte(match, p);
            if (ch !== 0 && ch !== 0x20) {
                do {
                    outValue[len] = cbyte(match, p);
                    p++;
                    len++;
                    if (len >= maxLength) break;
                    ch = cbyte(match, p);
                    if (ch === 0) break;
                } while (ch !== 0x20);
            }
        }
    }
    outValue[len] = 0;
    return 0;
}

// Original: sub_41ebd5 at 0x41ebd5
// Not called in the browser: src/host/winmain.js runs the same steps around a non-blocking message pump.
/** WinMain: parses -host/-client/-name, creates the app and runs the message loop. */
export function winMain(hInstance, unused1, cmdLine, nCmdShow) {
    let result;
    const msg = zeroInit({}, 'W32_MSG');
    const hostBuf = new Uint8Array(0xfc);                // char buffer (0xfc bytes)
    let zero = 0;
    let hostArg = zero;
    G.data_4e49d0 = hInstance;
    if (parseCommandLineOption(cmdLine, 0x478ef4, zero, zero) !== 0) {
        result = parseCommandLineOption(cmdLine, 0x478f00, hostBuf, 0x14);
        switch (result) {
            case 0: {
                const firstChar = csbyte(hostBuf, 0);
                if (firstChar < 0x30 || firstChar > 0x39) {           // must start with a digit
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
            case 4:
                MessageBoxA(0, G.data_4a0cc0.getString(9, 0x45), 0x476950, 0);
                return 1;
            default:                                    // > 4 unsigned, incl. negative
                break;
        }
    } else {
        G.data_4779b0 = 1;
    }
    result = parseCommandLineOption(cmdLine, 0x478efa, G.data_4e4dcc, 0x13);
    switch (result) {
        case 0:
            G.data_4779b4 = 1;
            break;
        case 1:
            break;
        case 2:
        case 3:
        case 4:
            MessageBoxA(0, G.data_4a0cc0.getString(9, 0x46), 0x476950, 0);
            return 1;
        default:                                        // > 4 unsigned, incl. negative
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
        } while (GetMessageA(msg, 0, 0, 0) !== 0);
    }
    destroyGlobalApp();
    return msg.field_0x8;
}

// Original: sub_41ede4 at 0x41ede4
// Registered by constructCDAudioGlobal.
/** atexit callback that destroys the static CD audio object. */
export function destroyCdAudioAtExit() {
    G.data_4a0e54.destroy();
    return; // the original returns no value
}

// Original: sub_41edf3 at 0x41edf3
// Returns the atexit result.
/** Static initializer: constructs the global CD audio object and registers its atexit dtor. */
export function constructCDAudioGlobal() {
    G.data_4a0e54.initCDAudio();
    return atexit(0x41ede4);
}

// Original: sub_437760 at 0x437760
/** Clears a HUD command button on the game screen. */
export function clearGameHudButton(buttonIndex) {
    const screen = G.data_477994.getGameScreen();
    screen.clearHudButton(buttonIndex);
    return; // the original returns no value
}

// Original: sub_4378e6 at 0x4378e6
// No direct callers. Flags 0x11 = DDBLTFAST_SRCCOLORKEY | DDBLTFAST_WAIT. Returns BltFast's HRESULT.
/** BltFasts a color-keyed source rectangle onto the app back buffer. */
export function bltFastToBackBuffer(x, y, srcSurface, srcRect) {
    const backBuffer = G.data_477994.getBackBuffer();
    return backBuffer.bltFast(x, y, srcSurface, srcRect, 0x11);
}

// Original: sub_4383b0 at 0x4383b0
/** Configures a HUD command button on the game screen. */
export function setGameHudButton(commandCode, buttonIndex, spriteIndex, text, hotkey) {
    const screen = G.data_477994.getGameScreen();
    screen.setHudButton(commandCode, buttonIndex, spriteIndex, text, hotkey);
    return; // the original returns no value
}

// Original: sub_4603a2 at 0x4603a2
// Only the low 16 bits of x and y are used. If the point lies strictly inside the rectangle
// (350, 468)-(450, 493) (read-only int32 table at 0x48e4dc), plays sound 0 and returns 1; else returns 0.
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
