// Helpers that go through the global app object: messages, sounds, banner, HUD buttons, comm status,
// the window procedure, WinMain's command-line parser and the CD audio global. (WinMain itself is in
// host/winmain.ts.)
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

// Original: sub_408a70 at 0x408a70
// Callers pass up to 9 arguments; only the first three are read.
/** Forwards a message of the given kind (MESSAGE_KIND) to the app's game-message display, if the app exists. */
export function postGameMessage(kind: number, position: number, text: CText | 0, unused1?: any, unused2?: any, unused3?: any,
                                unused4?: any, unused5?: any, unused6?: any): void {
    if ((G.app as CApp | 0) !== 0) {
        G.app.showGameMessage(kind, text, position);
    }
    return; // the original returns no value
}

// Original: sub_408a92 at 0x408a92
// loop is read as a signed 16-bit value.
/** Plays the app sound slot (loop read as int16), if the app exists. */
export function playGameSound(slotIndex: number, loop: number): void {
    if ((G.app as CApp | 0) !== 0) {
        const loopFlag = int16(loop);
        G.app.playSound(slotIndex, loopFlag);
    }
    return; // the original returns no value
}

// Original: sub_408ab3 at 0x408ab3
/** Stops the app sound slot, if the app exists. */
export function stopGameSound(slotIndex: number): void {
    if ((G.app as CApp | 0) !== 0) {
        G.app.stopSound(slotIndex);
    }
    return; // the original returns no value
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
    return; // the original returns no value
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
    return; // the original returns no value
}

// Original: sub_408ca0 at 0x408ca0
/** Returns 1 if the network player slot with this id has a negative status. */
export function isNetPlayerStatusNegative(playerId: number): number {
    if ((G.app as CApp | 0) !== 0) {
        const player = G.app.findPlayerById(playerId);
        if (player !== 0) {
            if (player.isStatusNegative() !== 0) {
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
    if ((G.app as CApp | 0) !== result) {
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
    if ((G.app as CApp | 0) !== result) {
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
        if ((G.app as CApp | 0) !== 0) {
            G.app.destroyApp();
            crtOperatorDelete(G.app);
        }
        G.app = 0 as unknown as CApp;
    }
    return; // the original returns no value
}

// Original: sub_4192b0 at 0x4192b0
// Registered as the window class's lpfnWndProc (address 0x4192b0).
/** Main window procedure: forwards messages to the global app, else returns 0. */
export function mainWindowProc(hwnd: Hwnd, msg: number, wParam: number, lParam: any): number {
    let result = 0;
    if ((G.app as CApp | 0) !== result) {
        result = G.app.windowProc(hwnd, msg, wParam, lParam);
    }
    return result;
}

// Original: sub_4192e0 at 0x4192e0
/** Frees the global app, destroys the window and returns 0. */
export function shutdownAppWindow(hwnd: Hwnd): number {
    destroyGlobalApp();
    DestroyWindow(hwnd);
    return 0;
}

// Original: sub_41eae8 at 0x41eae8
// Finds optionName in cmdLine and reads the following word (or "quoted string"), at most maxLength chars; with
// maxLength null only checks that the option is there. status: 0 = ok, 1 = option not found, 2/3 = no value after
// it, 4 = unterminated quote. (The original copies the value into a buffer it is given, or none, and returns the
// status; on status 4 the buffer holds the characters read so far.)
/** Finds an option in the command line: { status 0-4, value (its word or quoted value) }. */
export function parseCommandLineOption(cmdLine: CText, optionName: string, maxLength: number | null): { status: number, value: string } {
    const bytes: number[] = [];
    const match = strstr(cmdLine, optionName);
    if (match === 0) {
        return { status: 1, value: "" };
    }
    if (maxLength === null) {
        return { status: 0, value: "" };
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
        return { status: 2, value: cString(Uint8Array.from(bytes)) };
    }
    if (cbyte(match, p) === 0x20) {
        do {
            p++;
        } while (cbyte(match, p) === 0x20);
    }
    if (cbyte(match, p) === 0) {
        return { status: 3, value: cString(Uint8Array.from(bytes)) };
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
            return { status: 4, value: cString(Uint8Array.from(bytes)) };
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
    return { status: 0, value: cString(Uint8Array.from(bytes)) };
}

// Original: sub_41ede4 at 0x41ede4
// Registered by constructCDAudioGlobal.
/** atexit callback that destroys the static CD audio object. */
export function destroyCdAudioAtExit(): void {
    G.cdAudio.destroy();
    return; // the original returns no value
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
    return; // the original returns no value
}

// Original: sub_4383b0 at 0x4383b0
/** Configures a HUD command button on the game screen. */
export function setGameHudButton(commandCode: number, buttonIndex: number, spriteIndex: number, text: CText | 0, hotkey: number): void {
    const screen = G.app.getGameScreen() as CGameScreen;
    screen.setHudButton(commandCode, buttonIndex, spriteIndex, text, hotkey);
    return; // the original returns no value
}

// The game-rank window's close box (exclusive bounds; RECT at 0x48e4dc).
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
