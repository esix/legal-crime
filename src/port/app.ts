// Free functions of the original that reach the game through the global app object G.app, so that game code without
// an app pointer can use them:
//   - game messages (postGameMessage, NO_MESSAGE_POS), sounds, the banner, CD music mode, HUD buttons;
//   - the comm status queries and the network player test of the setup controls;
//   - destroying the app, the main window procedure (mainWindowProc, registered by CApp) and its WM_DESTROY helper;
//   - WinMain's command-line parser (parseCommandLineOption, CMDLINE_OPTION; WinMain itself is in host/winmain.ts);
//   - the static constructor and atexit destructor of the CD audio object G.cdAudio;
//   - the rank window's close-box test (handleRankWindowCloseClick).
// <imports>
import { G } from "../runtime/globals.ts";
import { cbyte, int16 } from "../runtime/mem.ts";
import { DestroyWindow } from "../runtime/win32.ts";
import { atexit, crtOperatorDelete, cString, strstr } from "./crt.ts";
import { SOUND } from "./soundIds.ts";
// </imports>
import type { CApp, CGameScreen, GameCommunication } from "./classes.ts";
import type { CText } from "../host/draw.ts";
import type { Hwnd } from "../host/state.ts";

/** The position argument of postGameMessage for "no map position" ((-1, -1) as a packed cell). */
export const NO_MESSAGE_POS = -1;
/** NO_MESSAGE_POS as the uint32 some routines pass. Both spellings act the same: the game screen's addMessage tests
 *  only the signed 16-bit halves and replaces a negative position before CMsgLog stores it. */
export const NO_MESSAGE_POS_U32 = 0xffffffff;

// Original: sub_408a70 at 0x408a70
// position is a packed map cell x | y << 16 (NO_MESSAGE_POS: none). Only the first three arguments are read. Some
// callers pass more: values that were left on the stack after the original formatted the text (the format, its
// arguments); the rest parameter accepts them and nothing reads them.
/** Forwards a message of the given kind (MESSAGE_KIND) to the app's game-message display, if the app exists. */
export function postGameMessage(kind: number, position: number, text: CText | 0, ..._staleArgs: unknown[]): void {
    if ((G.app as CApp | 0) !== 0) {
        G.app.showGameMessage(kind, text, position);
    }
}

// Original: sub_408a92 at 0x408a92
// loop is read as a signed 16-bit value.
/** Plays the app sound slot (loop read as int16), if the app exists. */
export function playGameSound(slotIndex: number, loop: number): void {
    if ((G.app as CApp | 0) !== 0) {
        const loopFlag = int16(loop);
        G.app.playSound(slotIndex, loopFlag);
    }
}

// Original: sub_408ab3 at 0x408ab3
/** Stops the app sound slot, if the app exists. */
export function stopGameSound(slotIndex: number): void {
    if ((G.app as CApp | 0) !== 0) {
        G.app.stopSound(slotIndex);
    }
}

// Original: sub_408be2 at 0x408be2
// restart is read as a signed 16-bit value.
/** Sets the CD audio music mode (restart read as int16). */
export function setCdMusicMode(mode: number, restart: number) {
    const restartFlag = int16(restart);
    return G.cdAudio.setMusicMode(mode, restartFlag);
}

// Original: sub_408c10 at 0x408c10
/** Sets the game screen's banner text, if the app and game screen exist. */
export function showBannerText(text: CText | 0): void {
    if ((G.app as CApp | 0) !== 0) {
        if (G.app.getGameScreen() !== 0) {
            const screen = G.app.getGameScreen() as CGameScreen;
            screen.setBannerText(text);
        }
    }
}

// Original: sub_408c42 at 0x408c42
/** Hides the game screen's banner, if the app and game screen exist. */
export function hideBannerText(): void {
    if ((G.app as CApp | 0) !== 0) {
        if (G.app.getGameScreen() !== 0) {
            const screen = G.app.getGameScreen() as CGameScreen;
            screen.hideBanner();
        }
    }
}

// Original: sub_408ca0 at 0x408ca0
/** Returns 1 if the network player slot with this id has a negative status. */
export function isNetPlayerStatusNegative(playerId: number): number {
    if ((G.app as CApp | 0) !== 0) {
        const player = G.app.findPlayerById(playerId);
        if (player !== 0) {
            if (player.isDemoPlayer() !== 0) {
                return 1;
            }
        }
    }
    return 0;
}

// Original: sub_408cd4 at 0x408cd4
/** The app comm object's getCommStatus(), or 0 without app/comm. */
export function queryCommStatus(): number {
    let result = 0;
    if ((G.app as CApp | 0) !== 0) {
        if (G.app.getCommObject() !== 0) {
            const comm = G.app.getCommObject() as GameCommunication;
            result = comm.getCommStatus();
        }
    }
    return result;
}

// Original: sub_408d10 at 0x408d10
/** The app comm object's getCommError(), or 0 without app/comm. */
export function queryCommError(): number {
    let result = 0;
    if ((G.app as CApp | 0) !== 0) {
        if (G.app.getCommObject() !== 0) {
            const comm = G.app.getCommObject() as GameCommunication;
            // a CCUDPGameServerComm returns undefined here (a stale value in the original); the callers take uint16() of
            // it, which is 0
            result = comm.getCommError() as number;
        }
    }
    return result;
}

// Original: sub_419251 at 0x419251
/** Destroys and frees the global app object and clears its pointer. */
export function destroyGlobalApp(): void {
    if ((G.app as CApp | 0) !== 0) {
        G.app.destroyApp();
        crtOperatorDelete(G.app);
        G.app = 0 as unknown as CApp;
    }
}

// Original: sub_4192b0 at 0x4192b0
// Registered as the window class's lpfnWndProc (address 0x4192b0).
/** Main window procedure: forwards messages to the global app, else returns 0. */
export function mainWindowProc(hwnd: Hwnd, msg: number, wParam: number, lParam: any): number {
    if ((G.app as CApp | 0) !== 0) {
        return G.app.windowProc(hwnd, msg, wParam, lParam);
    }
    return 0;
}

// Original: sub_4192e0 at 0x4192e0
/** Frees the global app, destroys the window and returns 0. */
export function shutdownAppWindow(hwnd: Hwnd): number {
    destroyGlobalApp();
    DestroyWindow(hwnd);
    return 0;
}

/** The status results of parseCommandLineOption. */
export const CMDLINE_OPTION = {
    /** The option is there (and so is its value, when one was asked for). */
    FOUND: 0,
    /** The option is not in the command line. */
    MISSING: 1,
    /** The command line ends right after the option. */
    NO_VALUE: 2,
    /** Only spaces follow the option. */
    NO_VALUE_AFTER_SPACES: 3,
    /** The value starts with a quote that is never closed. */
    UNTERMINATED_QUOTE: 4,
};

// Original: sub_41eae8 at 0x41eae8
// Finds optionName in cmdLine and reads the following word (or "quoted string"), at most maxLength chars; with
// maxLength null only checks that the option is there. (The original copies the value into a buffer it is given,
// or none, and returns the status; on UNTERMINATED_QUOTE the buffer holds the characters read so far.)
/** Finds an option in the command line: { status (CMDLINE_OPTION), value (its word or quoted value) }. */
export function parseCommandLineOption(cmdLine: CText, optionName: string, maxLength: number | null): { status: number, value: string } {
    const bytes: number[] = [];
    const match = strstr(cmdLine, optionName);
    if (match === 0) {
        return { status: CMDLINE_OPTION.MISSING, value: "" };
    }
    if (maxLength === null) {
        return { status: CMDLINE_OPTION.FOUND, value: "" };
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
        return { status: CMDLINE_OPTION.NO_VALUE, value: cString(Uint8Array.from(bytes)) };
    }
    if (cbyte(match, p) === 0x20) {
        do {
            p++;
        } while (cbyte(match, p) === 0x20);
    }
    if (cbyte(match, p) === 0) {
        return { status: CMDLINE_OPTION.NO_VALUE_AFTER_SPACES, value: cString(Uint8Array.from(bytes)) };
    }
    let len = 0;
    ch = 0x22;
    if (cbyte(match, p) === ch) {
        p++;
        if (maxLength > len) {
            const first = cbyte(match, p);
            if (first !== 0 && first !== ch) {
                do {
                    bytes.push(cbyte(match, p));
                    p++;
                    len++;
                    if (len >= maxLength) break;
                    ch = cbyte(match, p);
                    if (ch === 0) break;
                } while (ch !== 0x22);
            }
        }
        if (cbyte(match, p) !== 0x22) {
            return { status: CMDLINE_OPTION.UNTERMINATED_QUOTE, value: cString(Uint8Array.from(bytes)) };
        }
    } else {
        if (maxLength > len) {
            ch = cbyte(match, p);
            if (ch !== 0 && ch !== 0x20) {
                do {
                    bytes.push(cbyte(match, p));
                    p++;
                    len++;
                    if (len >= maxLength) break;
                    ch = cbyte(match, p);
                    if (ch === 0) break;
                } while (ch !== 0x20);
            }
        }
    }
    return { status: CMDLINE_OPTION.FOUND, value: cString(Uint8Array.from(bytes)) };
}

// Original: sub_41ede4 at 0x41ede4
// Registered by constructCDAudioGlobal.
/** atexit callback that destroys the static CD audio object. */
export function destroyCdAudioAtExit(): void {
    G.cdAudio.destroy();
}

// Original: sub_41edf3 at 0x41edf3
// Returns the atexit result.
/** Static initializer: constructs the global CD audio object and registers its atexit dtor. */
export function constructCDAudioGlobal(): number {
    G.cdAudio.initCDAudio();
    return atexit(destroyCdAudioAtExit);
}

// Original: sub_437760 at 0x437760
/** Clears a HUD command button on the game screen. */
export function clearGameHudButton(buttonIndex: number): void {
    const screen = G.app.getGameScreen() as CGameScreen;
    screen.clearHudButton(buttonIndex);
}

// Original: sub_4383b0 at 0x4383b0
/** Configures a HUD command button on the game screen. */
export function setGameHudButton(commandCode: number, buttonIndex: number, spriteIndex: number, text: CText | 0, hotkey: number): void {
    const screen = G.app.getGameScreen() as CGameScreen;
    screen.setHudButton(commandCode, buttonIndex, spriteIndex, text, hotkey);
}

// The game-rank window's close box (exclusive bounds; RECT at 0x48e4dc).
// TODO(r13): the same rectangle as CLOSE_BOX in CRankWindow.ts; move this test into CRankWindow and share it.
const RANK_CLOSE_BOX = { left: 350, top: 468, right: 450, bottom: 493 };

// Original: sub_4603a2 at 0x4603a2
// Only the low 16 bits of x and y are used. If the point lies strictly inside RANK_CLOSE_BOX, plays Click.wav and
// returns 1; else returns 0.
/** If the point is inside the game-rank window's close box, plays a click and returns 1. */
export function handleRankWindowCloseClick(x: number, y: number): number {
    let coord = y & 0xffff;
    if (coord <= RANK_CLOSE_BOX.top) return 0;
    if (coord >= RANK_CLOSE_BOX.bottom) return 0;
    coord = x & 0xffff;
    if (coord <= RANK_CLOSE_BOX.left) return 0;
    if (coord >= RANK_CLOSE_BOX.right) return 0;
    G.app.playSound(SOUND.CLICK, 0);
    return 1;
}
