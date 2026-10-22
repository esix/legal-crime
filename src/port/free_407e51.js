// free_407e51.js — free functions (no owning class per _owners_final.json), batch B_407e51.
// Strict port of: sub_407e51, sub_407e65, sub_408226, sub_408a70, sub_408a92, sub_408ab3, sub_408ad0,
// sub_408b87, sub_408b92, sub_408bb2, sub_408be2, sub_408c00, sub_408c10, sub_408c42, sub_408c71,
// sub_408ca0, sub_408cd4, sub_408d10, sub_408d50, sub_408e40, sub_408e60, sub_40c433, sub_40c512,
// sub_40c5f1, sub_40c6d0.
//
// Representations used in this file:
//  - A BITMAPINFOHEADER / BITMAPCOREHEADER pointer (sub_407e51, sub_407e65) is a raw byte buffer
//    (Uint8Array): its callers pass the fread-filled stack local `bi` of sub_407ed0 (CDib.js, 0x407fbb) or
//    the CDib heap DIB blob field_0x4 (sub_408226 0x408230), both kept as bytes (CDib.js header, §12b).
//    Multi-byte reads go through rd32 / rd16u from mem.js.
//  - G.data_477994 is the game/app object pointer (_globals.md 0x477994); G.data_4a0e54 is the embedded
//    CCDAudio object and G.data_4a0cc0 the embedded CStringTable object; G.data_4a0dec is the
//    char[0x60] formatted-number buffer (Uint8Array(96), _globals.md 0x4a0dec), returned by sub_408ad0 as
//    the pointer to its first byte.
//  - Image addresses (format string 0x476974 "%ld") are VAs as numbers.
// <imports>
import { G } from "../runtime/globals.js";
import { lo16s, rd16u, rd32, unported } from "../runtime/mem.js";
import { GetTickCount } from "../runtime/win32.js";
import { sprintf, strcpy, strlen } from "./crt.js";
// </imports>

// Original: sub_407e51 at 0x407e51
// cdecl; s0 = BITMAPINFOHEADER bytes. Returns 1 if biSize == 0x28 (BITMAPINFOHEADER) else 0.
/** Returns 1 if the DIB header's size field is 0x28 (BITMAPINFOHEADER), else 0. */
export function isBitmapInfoHeader(header) {
    if (rd32(header, 0x0) === 0x28) {
        return 1;
    }
    return 0;
}

// Original: sub_407e65 at 0x407e65
// cdecl; s0 = BITMAPINFOHEADER (biSize 0x28) or BITMAPCOREHEADER bytes. Returns the palette entry count:
// bit count 1/4/8 → 2/0x10/0x100, anything else → 0; then, for a BITMAPINFOHEADER with biClrUsed != 0,
// biClrUsed.
/** Returns the palette entry count of a DIB header from its bit count or biClrUsed. */
export function getDibHeaderColorCount(header) {
    let count;
    if (isBitmapInfoHeader(header) !== 0) {
        count = rd16u(header, 0xe);
    } else {
        count = rd16u(header, 0xa);
    }
    const bitCount = count;
    if (bitCount === 0x1) {
        count = 0x2;
    } else if (bitCount === 0x4) {
        count = 0x10;
    } else if (bitCount === 0x8) {
        count = 0x100;
    } else {                                 // je / jmp 0x407eaf (both)
        count = 0;
    }
    if (isBitmapInfoHeader(header) !== 0) {
        if (rd32(header, 0x20) !== 0) {
            count = rd32(header, 0x20);
        }
    }
    return count;
}

// Original: sub_408226 at 0x408226
// CDib method with no direct call site (_abi.json Q10: ecx taken as param). Returns the palette entry
// count of the DIB blob's header.
/** Returns the palette entry count of a CDib's header blob. */
export function getDibColorCount(dib) {
    return getDibHeaderColorCount(dib.field_0x4);      // eax passed through
}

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
        const loopFlag = lo16s(loop);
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

// Original: sub_408ad0 at 0x408ad0
// cdecl; formats s0 with "%ld" and, for 4+ characters, inserts a space (0x20) before every group of three
// digits counted from the end (never before the first digit). Result in the static buffer 0x4a0dec.
/** Formats an integer with spaces between 3-digit groups into a static buffer. */
export function formatNumberWithSpaces(value) {
    const digits = new Uint8Array(0x50);     // [ebp-0x54..ebp-0x5]: char[0x50] local (ghidra var_58h)
    let first = 0x1;
    // "%ld", _globals.md 0x476974
    sprintf(digits, 0x476974, value);
    const len = strlen(digits) | 0;
    if (len < 0x4) {
        strcpy(G.data_4a0dec, digits);
        return G.data_4a0dec;
    }
    let dst = 0;
    let src = 0;
    const minus = 0x2d;
    if (digits[0] === minus) {
        G.data_4a0dec[0] = minus;
        src = (src + 1) | 0;
        dst = src;
    }
    if (src < len) {
        do {
            if (first === 0) {
                if (((len - src) | 0) % 3 === 0) {
                    G.data_4a0dec[dst] = 0x20;
                    dst = (dst + 1) | 0;
                }
            }
            G.data_4a0dec[dst] = digits[src];
            first = 0;
            src = (src + 1) | 0;
            dst = (dst + 1) | 0;
        } while (src < len);
    }
    G.data_4a0dec[dst] = 0;
    return G.data_4a0dec;
}

// Original: sub_408b87 at 0x408b87
/** Returns GetTickCount(). */
export function readTickCount() {
    // KERNEL32 GetTickCount, reko Capone_idata.asm "__imp__GetTickCount ; 00401EF0"
    return GetTickCount();
}

// Original: sub_408b92 at 0x408b92
/** Returns the app's ticks-per-second value, or 10 when there is no app. */
export function getAppTicksPerSecond() {
    if (G.data_477994 !== 0) {
        // eax passed through
        return G.data_477994.getTicksPerSecond();
    }
    return 0xa;
}

// Original: sub_408bb2 at 0x408bb2
// Countdown 0x4a0e4c: decrement; when it drops below 1, reload it with GetTickCount() % 100 and return 1.
/** Decrements the global countdown; on expiry reloads it from tick count % 100 and returns 1. */
export function tickRandomCountdown() {
    G.data_4a0e4c = (G.data_4a0e4c - 1) | 0;
    if (G.data_4a0e4c < 0x1) {
        const ticks = readTickCount() | 0;
        G.data_4a0e4c = (ticks % 0x64) | 0;
        return 0x1;
    }
    return 0;
}

// Original: sub_408be2 at 0x408be2
// cdecl; s1 is read as a signed word.
/** Sets the CD audio music mode (restart read as int16). */
export function setCdMusicMode(mode, restart) {
    const restartFlag = lo16s(restart);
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
            return getPlayerSlotStatus(player);          // eax passed through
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
            if (isPlayerSlotStatusNegative(player) !== 0) {
                return 0x1;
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

// Original: sub_408d50 at 0x408d50
// No direct call site. eax at return is the idiv quotient GetTickCount() / 100 (0x408d6a), returned as such.
/** Initializes the string table and seeds the global countdown from the tick count. */
export function initStringTableAndCountdown() {
    G.data_4a0cc0.initStringTable(0x2);
    const ticks = readTickCount() | 0;
    G.data_4a0e4c = (ticks % 0x64) | 0;
    return (ticks / 0x64) | 0;                 // ret with eax = quotient of idiv 0x408d6a
}

// Original: sub_408e40 at 0x408e40
// __thiscall getter on the object returned by sub_41ad91 (sub_408c71 0x408c91).
/** Returns the dword at +0x60 of a network player slot. */
export function getPlayerSlotStatus(slot) {
    return slot.field_0x60;
}

// Original: sub_408e60 at 0x408e60
// __thiscall; returns the sign bit of the dword at +0x60.
/** Returns the sign bit of a network player slot's +0x60 dword. */
export function isPlayerSlotStatusNegative(slot) {
    return slot.field_0x60 >>> 31;
}

// Original: sub_40c433 at 0x40c433
// Not a function: _abi.json "fragment_of": ["sub_40c2c2"]. 0x40c433 is entry 1 of the jump table at
// 0x476e78 (image dwords: 0x40c3d0, 0x40c433, 0x40c512, 0x40c5f1, 0x40c6d0, 0x40c989) used by
// `jmp dword [4*ebx + 0x476e78]` at 0x40c3c9 inside sub_40c2c2; no call, vtable slot or code pointer refers
// to it. Its code belongs to sub_40c2c2 (assigned to CGameScreen_part3.js, wave 0 batch 6). Kept as a throwing stub.
export const sub_40c433 = unported('sub_40c433'); // fragment of sub_40c2c2 (jump-table case 1), not an entry point

// Original: sub_40c512 at 0x40c512
// Not a function: _abi.json "fragment_of": ["sub_40c2c2"]; entry 2 of the jump table at 0x476e78
// (dispatch 0x40c3c9). Its code belongs to sub_40c2c2. Kept as a throwing stub.
export const sub_40c512 = unported('sub_40c512'); // fragment of sub_40c2c2 (jump-table case 2), not an entry point

// Original: sub_40c5f1 at 0x40c5f1
// Not a function: _abi.json "fragment_of": ["sub_40c2c2"]; entry 3 of the jump table at 0x476e78
// (dispatch 0x40c3c9). Its code belongs to sub_40c2c2. Kept as a throwing stub.
export const sub_40c5f1 = unported('sub_40c5f1'); // fragment of sub_40c2c2 (jump-table case 3), not an entry point

// Original: sub_40c6d0 at 0x40c6d0
// Not a function: _abi.json "fragment_of": ["sub_40c2c2"]; entry 4 of the jump table at 0x476e78
// (dispatch 0x40c3c9). Its code belongs to sub_40c2c2. Kept as a throwing stub.
export const sub_40c6d0 = unported('sub_40c6d0'); // fragment of sub_40c2c2 (jump-table case 4), not an entry point
