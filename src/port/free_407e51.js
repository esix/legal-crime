// free_407e51.js — free functions (no owning class per _owners_final.json), batch B_407e51.
// Strict port of: sub_407e51, sub_407e65, sub_408226, sub_408a70, sub_408a92, sub_408ab3, sub_408ad0,
// sub_408b87, sub_408b92, sub_408bb2, sub_408be2, sub_408c00, sub_408c10, sub_408c42, sub_408c71,
// sub_408ca0, sub_408cd4, sub_408d10, sub_408d50, sub_408e40, sub_408e60, sub_40c433, sub_40c512,
// sub_40c5f1, sub_40c6d0.
//
// Representations used in this file (_conventions.md §12):
//  - A BITMAPINFOHEADER / BITMAPCOREHEADER pointer (sub_407e51, sub_407e65) is a raw byte buffer
//    (Uint8Array): its callers pass the fread-filled stack local `bi` of sub_407ed0 (CDib.js, 0x407fbb) or
//    the CDib heap DIB blob field_0x4 (sub_408226 0x408230), both kept as bytes (CDib.js header, §12b).
//    Multi-byte reads go through rd32 / rd16u from mem.js.
//  - G.data_477994 is the game/app object pointer (_globals.md 0x477994); G.data_4a0e54 is the embedded
//    CCDAudio object and G.data_4a0cc0 the embedded CStringTable object (_globals.md); G.data_4a0dec is the
//    char[0x60] formatted-number buffer (Uint8Array(96), _globals.md 0x4a0dec), returned by sub_408ad0 as
//    the pointer to its first byte.
//  - Image addresses (format string 0x476974 "%ld") are VAs as numbers (§4).
// <imports>
import { G } from "../runtime/globals.js";
import { lo16s, rd16u, rd32, unported } from "../runtime/mem.js";
import { GetTickCount } from "../runtime/win32.js";
import { sprintf, strcpy, strlen } from "./crt.js";
// </imports>

// Port of sub_407e51 — PseudoC-result/sub_407e51.c; ghidra fcn.00407e51.c; disasm 0x407e51
// cdecl; s0 = BITMAPINFOHEADER bytes. Returns 1 if biSize == 0x28 (BITMAPINFOHEADER) else 0.
/** Returns 1 if the DIB header's size field is 0x28 (BITMAPINFOHEADER), else 0. */
export function isBitmapInfoHeader(header) {
    // 0x407e54: mov eax, [ebp+0x8]
    // 0x407e57: cmp dword [eax], 0x28 (biSize)
    // 0x407e5a: mov eax, 1; 0x407e5f: je 0x407e63; 0x407e61: xor eax, eax
    if (rd32(header, 0x0) === 0x28) {
        return 1;
    }
    return 0;
}

// Port of sub_407e65 — PseudoC-result/sub_407e65.c; ghidra fcn.00407e65.c; disasm 0x407e65
// cdecl; s0 = BITMAPINFOHEADER (biSize 0x28) or BITMAPCOREHEADER bytes. Returns the palette entry count:
// bit count 1/4/8 → 2/0x10/0x100, anything else → 0; then, for a BITMAPINFOHEADER with biClrUsed != 0,
// biClrUsed.
/** Returns the palette entry count of a DIB header from its bit count or biClrUsed. */
export function getDibHeaderColorCount(header) {
    const ecx = header;                          // 0x407e68: mov ecx, [ebp+0x8]
    let edx;
    // 0x407e6b..0x407e74: push ecx; call sub_407e51; add esp,4; test eax,eax
    if (isBitmapInfoHeader(ecx) !== 0) {
        edx = rd16u(ecx, 0xe);               // 0x407e78: movzx edx, word [ecx+0xe] (biBitCount)
    } else {
        edx = rd16u(ecx, 0xa);               // 0x407e7e: movzx edx, word [ecx+0xa] (bcBitCount)
    }
    const eax = edx;                         // 0x407e82: mov eax, edx
    if (eax === 0x1) {                       // 0x407e84..0x407e87: cmp eax,1; je 0x407e9a
        edx = 0x2;                           // 0x407e9a: mov edx, 2
    } else if (eax === 0x4) {                // 0x407e89..0x407e8c: cmp eax,4; je 0x407ea1
        edx = 0x10;                          // 0x407ea1: mov edx, 0x10
    } else if (eax === 0x8) {                // 0x407e8e..0x407e91: cmp eax,8; je 0x407ea8
        edx = 0x100;                         // 0x407ea8: mov edx, 0x100
    } else {                                 // 0x407e93..0x407e98: cmp eax,0x18; je / jmp 0x407eaf (both)
        edx = 0;                             // 0x407eaf: xor edx, edx
    }
    // 0x407eb1..0x407ebc: push ecx; call sub_407e51; add esp,4; test eax,eax; je 0x407ec7
    if (isBitmapInfoHeader(ecx) !== 0) {
        if (rd32(ecx, 0x20) !== 0) {         // 0x407ebe..0x407ec2: cmp dword [ecx+0x20], 0 (biClrUsed); je 0x407ec7
            edx = rd32(ecx, 0x20);           // 0x407ec4: mov edx, [ecx+0x20]
        }
    }
    return edx;                              // 0x407ec7: mov eax, edx
}

// Port of sub_408226 — PseudoC-result/sub_408226.c; ghidra fcn.00408226.c; disasm 0x408226
// CDib method with no direct call site (_abi.json Q10: ecx taken as param). Returns the palette entry
// count of the DIB blob's header.
/** Returns the palette entry count of a CDib's header blob. */
export function getDibColorCount(dib) {
    const var_4 = dib;                       // 0x40822a: mov [ebp-0x4], ecx
    // 0x40822d..0x408233: mov eax,[ebp-0x4]; push dword [eax+0x4]; call sub_407e65
    return getDibHeaderColorCount(var_4.field_0x4);      // 0x408238: add esp,4; eax passed through
}

// Port of sub_408a70 — PseudoC-result/sub_408a70.c; ghidra fcn.00408a70.c; disasm 0x408a70
// cdecl, caller cleanup. _abi.json: 9 params (callers push/clean up to 9 slots); the body reads s0..s2 only.
/** Forwards a message of the given kind to the app's game-message display, if the app exists. */
export function postGameMessage(kind, position, text, unused1, unused2, unused3, unused4, unused5, unused6) {
    if (G.data_477994 !== 0) {               // 0x408a73..0x408a7a: cmp dword [0x477994], 0; je 0x408a90
        // 0x408a7c: push [ebp+0xc] (s1); 0x408a7f: push [ebp+0x10] (s2); 0x408a82: push [ebp+0x8] (s0)
        // 0x408a85..0x408a8b: mov ecx, [0x477994]; call sub_41d3e0 (callee pops 3 slots)
        G.data_477994.showGameMessage(kind, text, position);
    }
    return; // eax not set: original returns caller's stale eax (0x408a90; _abi.json returns "none")
}

// Port of sub_408a92 — PseudoC-result/sub_408a92.c; ghidra fcn.00408a92.c; disasm 0x408a92
// cdecl; s1 is read as a signed word.
/** Plays the app sound slot (loop read as int16), if the app exists. */
export function playGameSound(slotIndex, loop) {
    if (G.data_477994 !== 0) {               // 0x408a95..0x408a9c: cmp dword [0x477994], 0; je 0x408ab1
        const eax = lo16s(loop);               // 0x408a9e: movsx eax, word [ebp+0xc]
        // 0x408aa2: push eax; 0x408aa3: push [ebp+0x8]; 0x408aa6..0x408aac: mov ecx,[0x477994]; call sub_41d670
        G.data_477994.playSound(slotIndex, eax);
    }
    return; // eax not set: original returns caller's stale eax (0x408ab1; _abi.json returns "none")
}

// Port of sub_408ab3 — PseudoC-result/sub_408ab3.c; ghidra fcn.00408ab3.c; disasm 0x408ab3
/** Stops the app sound slot, if the app exists. */
export function stopGameSound(slotIndex) {
    if (G.data_477994 !== 0) {               // 0x408ab6..0x408abd: cmp dword [0x477994], 0; je 0x408acd
        // 0x408abf: push [ebp+0x8]; 0x408ac2..0x408ac8: mov ecx,[0x477994]; call sub_41eaa0
        G.data_477994.stopSound(slotIndex);
    }
    return; // eax not set: original returns caller's stale eax (0x408acd; _abi.json returns "none")
}

// Port of sub_408ad0 — PseudoC-result/sub_408ad0.c; ghidra fcn.00408ad0.c; disasm 0x408ad0
// cdecl; formats s0 with "%ld" and, for 4+ characters, inserts a space (0x20) before every group of three
// digits counted from the end (never before the first digit). Result in the static buffer 0x4a0dec.
/** Formats an integer with spaces between 3-digit groups into a static buffer. */
export function formatNumberWithSpaces(value) {
    const var_54 = new Uint8Array(0x50);     // [ebp-0x54..ebp-0x5]: char[0x50] local (ghidra var_58h)
    let var_4 = 0x1;                         // 0x408ad9: mov dword [ebp-0x4], 1
    // 0x408ae0..0x408aec: push [ebp+0x8]; push 0x476974 ("%ld", _globals.md 0x476974); push &var_54; call sub_46956c (sprintf)
    sprintf(var_54, 0x476974, value);
    // 0x408af4..0x408b00: push &var_54; call sub_469274 (strlen); mov edi, eax
    const edi = strlen(var_54) | 0;
    if (edi < 0x4) {                         // 0x408b02..0x408b05: cmp edi, 4; jge 0x408b25 (signed)
        // 0x408b07..0x408b11: push &var_54; mov eax,0x4a0dec; push eax; call sub_469210 (strcpy)
        strcpy(G.data_4a0dec, var_54);
        return G.data_4a0dec;                // 0x408b19: mov eax, 0x4a0dec
    }
    let esi = 0;                             // 0x408b25: xor esi, esi
    let ebx = 0;                             // 0x408b27: xor ebx, ebx
    const cl = 0x2d;                         // 0x408b29: mov cl, 0x2d ('-')
    if (var_54[0] === cl) {                  // 0x408b2b..0x408b2e: cmp byte [ebp-0x54], cl; jne 0x408b39
        G.data_4a0dec[0] = cl;               // 0x408b30: mov byte [0x4a0dec], cl
        ebx = (ebx + 1) | 0;                 // 0x408b36: inc ebx
        esi = ebx;                           // 0x408b37: mov esi, ebx
    }
    if (ebx < edi) {                         // 0x408b39..0x408b3b: cmp ebx, edi; jl 0x408b50 (signed)
        do {
            if (var_4 === 0) {               // 0x408b50..0x408b54: cmp dword [ebp-0x4], 0; jne 0x408b6e
                // 0x408b56..0x408b64: mov eax,edi; sub eax,ebx; mov ecx,3; cdq; idiv ecx; test edx,edx; jne 0x408b6e
                if (((edi - ebx) | 0) % 3 === 0) {
                    G.data_4a0dec[esi] = 0x20;   // 0x408b66: mov byte [esi+0x4a0dec], 0x20
                    esi = (esi + 1) | 0;         // 0x408b6d: inc esi
                }
            }
            G.data_4a0dec[esi] = var_54[ebx];    // 0x408b6e..0x408b72: mov cl,[ebp+ebx-0x54]; mov [esi+0x4a0dec], cl
            var_4 = 0;                           // 0x408b78: mov dword [ebp-0x4], 0
            ebx = (ebx + 1) | 0;                 // 0x408b7f: inc ebx
            esi = (esi + 1) | 0;                 // 0x408b80: inc esi
        } while (ebx < edi);                     // 0x408b81..0x408b83: cmp ebx, edi; jl 0x408b50; 0x408b85: jmp 0x408b3d
    }
    G.data_4a0dec[esi] = 0;                  // 0x408b3d: mov byte [esi+0x4a0dec], 0
    return G.data_4a0dec;                    // 0x408b44: mov eax, 0x4a0dec
}

// Port of sub_408b87 — PseudoC-result/sub_408b87.c; ghidra fcn.00408b87.c; disasm 0x408b87
/** Returns GetTickCount(). */
export function readTickCount() {
    // 0x408b8a: call dword [0x401ef0] (KERNEL32 GetTickCount, reko Capone_idata.asm "__imp__GetTickCount ; 00401EF0")
    return GetTickCount();
}

// Port of sub_408b92 — PseudoC-result/sub_408b92.c; ghidra fcn.00408b92.c; disasm 0x408b92
/** Returns the app's ticks-per-second value, or 10 when there is no app. */
export function getAppTicksPerSecond() {
    if (G.data_477994 !== 0) {               // 0x408b95..0x408b9c: cmp dword [0x477994], 0; je 0x408bab
        // 0x408b9e..0x408ba4: mov ecx, [0x477994]; call sub_408d80; eax passed through
        return G.data_477994.getTicksPerSecond();
    }
    return 0xa;                              // 0x408bab: mov eax, 0xa
}

// Port of sub_408bb2 — PseudoC-result/sub_408bb2.c; ghidra fcn.00408bb2.c; disasm 0x408bb2
// Countdown 0x4a0e4c: decrement; when it drops below 1, reload it with GetTickCount() % 100 and return 1.
/** Decrements the global countdown; on expiry reloads it from tick count % 100 and returns 1. */
export function tickRandomCountdown() {
    G.data_4a0e4c = (G.data_4a0e4c - 1) | 0; // 0x408bb5: dec dword [0x4a0e4c]
    if (G.data_4a0e4c < 0x1) {               // 0x408bbb..0x408bc2: cmp dword [0x4a0e4c], 1; jge 0x408bde (signed)
        const eax = readTickCount() | 0;        // 0x408bc4: call sub_408b87
        // 0x408bc9..0x408bd1: mov ecx, 0x64; cdq; idiv ecx; mov [0x4a0e4c], edx (signed remainder)
        G.data_4a0e4c = (eax % 0x64) | 0;
        return 0x1;                          // 0x408bd7: mov eax, 1
    }
    return 0;                                // 0x408bde: xor eax, eax
}

// Port of sub_408be2 — PseudoC-result/sub_408be2.c; ghidra fcn.00408be2.c; disasm 0x408be2
// cdecl; s1 is read as a signed word.
/** Sets the CD audio music mode (restart read as int16). */
export function setCdMusicMode(mode, restart) {
    const eax = lo16s(restart);                   // 0x408be5: movsx eax, word [ebp+0xc]
    // 0x408be9: push eax; 0x408bea: push [ebp+0x8]; 0x408bed..0x408bf2: mov ecx, 0x4a0e54 (CCDAudio); call sub_460a10
    return G.data_4a0e54.setMusicMode(mode, eax); // eax passed through
}

// Port of sub_408c00 — PseudoC-result/sub_408c00.c; ghidra fcn.00408c00.c; disasm 0x408c00
/** Returns the CD audio music mode. */
export function getCdMusicMode() {
    // 0x408c03..0x408c08: mov ecx, 0x4a0e54 (CCDAudio); call sub_408db0; eax passed through
    return G.data_4a0e54.getMusicMode();
}

// Port of sub_408c10 — PseudoC-result/sub_408c10.c; ghidra fcn.00408c10.c; disasm 0x408c10
/** Sets the game screen's banner text, if the app and game screen exist. */
export function showBannerText(text) {
    if (G.data_477994 !== 0) {               // 0x408c13..0x408c1a: cmp dword [0x477994], 0; je 0x408c40
        // 0x408c1c..0x408c29: mov ecx, [0x477994]; call sub_408dd0; test eax, eax; je 0x408c40
        if (G.data_477994.getGameScreen() !== 0) {
            // 0x408c2b: push [ebp+0x8]
            const eax = G.data_477994.getGameScreen(); // 0x408c2e..0x408c34: mov ecx, [0x477994]; call sub_408dd0
            eax.setBannerText(text);                   // 0x408c39..0x408c3b: mov ecx, eax; call sub_408df0 (ret 4)
        }
    }
    return; // eax not set: original returns caller's stale eax (0x408c40; _abi.json returns "none")
}

// Port of sub_408c42 — PseudoC-result/sub_408c42.c; ghidra fcn.00408c42.c; disasm 0x408c42
/** Hides the game screen's banner, if the app and game screen exist. */
export function hideBannerText() {
    if (G.data_477994 !== 0) {               // 0x408c45..0x408c4c: cmp dword [0x477994], 0; je 0x408c6f
        // 0x408c4e..0x408c5b: mov ecx, [0x477994]; call sub_408dd0; test eax, eax; je 0x408c6f
        if (G.data_477994.getGameScreen() !== 0) {
            const eax = G.data_477994.getGameScreen(); // 0x408c5d..0x408c63: mov ecx, [0x477994]; call sub_408dd0
            eax.hideBanner();                       // 0x408c68..0x408c6a: mov ecx, eax; call sub_408e20
        }
    }
    return; // eax not set: original returns caller's stale eax (0x408c6f; _abi.json returns "none")
}

// Port of sub_408c71 — PseudoC-result/sub_408c71.c; ghidra fcn.00408c71.c; disasm 0x408c71
/** Returns the +0x60 status of the network player slot with this id, or -1. */
export function getNetPlayerStatus(playerId) {
    if (G.data_477994 !== 0) {               // 0x408c74..0x408c7b: cmp dword [0x477994], 0; je 0x408c98
        // 0x408c7d: push [ebp+0x8]; 0x408c80..0x408c86: mov ecx, [0x477994]; call sub_41ad91
        const eax = G.data_477994.findPlayerById(playerId);
        if (eax !== 0) {                     // 0x408c8b..0x408c8d: test eax, eax; je 0x408c98
            return getPlayerSlotStatus(eax);          // 0x408c8f..0x408c91: mov ecx, eax; call sub_408e40; eax passed through
        }
    }
    return -1;                               // 0x408c98: mov eax, 0xffffffff
}

// Port of sub_408ca0 — PseudoC-result/sub_408ca0.c; ghidra fcn.00408ca0.c; disasm 0x408ca0
/** Returns 1 if the network player slot with this id has a negative +0x60 status. */
export function isNetPlayerStatusNegative(playerId) {
    if (G.data_477994 !== 0) {               // 0x408ca3..0x408caa: cmp dword [0x477994], 0; je 0x408cd0
        // 0x408cac: push [ebp+0x8]; 0x408caf..0x408cb5: mov ecx, [0x477994]; call sub_41ad91
        const eax = G.data_477994.findPlayerById(playerId);
        if (eax !== 0) {                     // 0x408cba..0x408cbc: test eax, eax; je 0x408cd0
            // 0x408cbe..0x408cc7: mov ecx, eax; call sub_408e60; test eax, eax; je 0x408cd0
            if (isPlayerSlotStatusNegative(eax) !== 0) {
                return 0x1;                  // 0x408cc9: mov eax, 1
            }
        }
    }
    return 0;                                // 0x408cd0: xor eax, eax
}

// Port of sub_408cd4 — PseudoC-result/sub_408cd4.c; ghidra fcn.00408cd4.c; disasm 0x408cd4
/** Returns the app comm object's vtable +0x40 result, or 0 without app/comm. */
export function queryCommStatus() {
    let ebx = 0;                             // 0x408cd9: xor ebx, ebx
    if (G.data_477994 !== ebx) {             // 0x408cdb..0x408ce1: cmp dword [0x477994], ebx; je 0x408d08
        // 0x408ce3..0x408cf0: mov ecx, [0x477994]; call sub_408e80; test eax, eax; je 0x408d08
        if (G.data_477994.getCommObject() !== 0) {
            const esi = G.data_477994.getCommObject(); // 0x408cf2..0x408cfd: mov ecx, [0x477994]; call sub_408e80; mov esi, eax
            // 0x408cff..0x408d06: mov ecx, esi; mov edx, [esi]; call dword [edx+0x40]; mov ebx, eax
            ebx = esi.vt40();
        }
    }
    return ebx;                              // 0x408d08: mov eax, ebx
}

// Port of sub_408d10 — PseudoC-result/sub_408d10.c; ghidra fcn.00408d10.c; disasm 0x408d10
/** Returns the app comm object's vtable +0x44 result, or 0 without app/comm. */
export function queryCommError() {
    let ebx = 0;                             // 0x408d15: xor ebx, ebx
    if (G.data_477994 !== ebx) {             // 0x408d17..0x408d1d: cmp dword [0x477994], ebx; je 0x408d44
        // 0x408d1f..0x408d2c: mov ecx, [0x477994]; call sub_408e80; test eax, eax; je 0x408d44
        if (G.data_477994.getCommObject() !== 0) {
            const esi = G.data_477994.getCommObject(); // 0x408d2e..0x408d39: mov ecx, [0x477994]; call sub_408e80; mov esi, eax
            // 0x408d3b..0x408d42: mov ecx, esi; mov edx, [esi]; call dword [edx+0x44]; mov ebx, eax
            ebx = esi.vt44();
        }
    }
    return ebx;                              // 0x408d44: mov eax, ebx
}

// Port of sub_408d50 — PseudoC-result/sub_408d50.c; ghidra fcn.00408d50.c; disasm 0x408d50
// No direct call site. eax at return is the idiv quotient GetTickCount() / 100 (0x408d6a), returned as such.
/** Initializes the string table and seeds the global countdown from the tick count. */
export function initStringTableAndCountdown() {
    // 0x408d53..0x408d5a: push 2; mov ecx, 0x4a0cc0 (CStringTable); call sub_466db0 (ret 4; result unused)
    G.data_4a0cc0.initStringTable(0x2);
    const eax = readTickCount() | 0;            // 0x408d5f: call sub_408b87
    // 0x408d64..0x408d6c: mov ecx, 0x64; cdq; idiv ecx; mov [0x4a0e4c], edx (signed remainder)
    G.data_4a0e4c = (eax % 0x64) | 0;
    return (eax / 0x64) | 0;                 // 0x408d72: ret with eax = quotient of idiv 0x408d6a
}

// Port of sub_408e40 — PseudoC-result/sub_408e40.c; ghidra fcn.00408e40.c; disasm 0x408e40
// __thiscall getter on the object returned by sub_41ad91 (sub_408c71 0x408c91).
/** Returns the dword at +0x60 of a network player slot. */
export function getPlayerSlotStatus(slot) {
    const var_4 = slot;                       // 0x408e44: mov [ebp-0x4], ecx
    return var_4.field_0x60;                 // 0x408e47..0x408e4a: mov eax,[ebp-0x4]; mov eax, [eax+0x60]
}

// Port of sub_408e60 — PseudoC-result/sub_408e60.c; ghidra fcn.00408e60.c; disasm 0x408e60
// __thiscall; returns the sign bit of the dword at +0x60.
/** Returns the sign bit of a network player slot's +0x60 dword. */
export function isPlayerSlotStatusNegative(slot) {
    const var_4 = slot;                       // 0x408e64: mov [ebp-0x4], ecx
    // 0x408e67..0x408e6d: mov eax,[ebp-0x4]; mov eax, [eax+0x60]; shr eax, 0x1f
    return var_4.field_0x60 >>> 31;
}

// Port of sub_40c433 — PseudoC-result/sub_40c433.c; disasm 0x40c433
// Not a function: _abi.json "fragment_of": ["sub_40c2c2"]. 0x40c433 is entry 1 of the jump table at
// 0x476e78 (image dwords: 0x40c3d0, 0x40c433, 0x40c512, 0x40c5f1, 0x40c6d0, 0x40c989) used by
// `jmp dword [4*ebx + 0x476e78]` at 0x40c3c9 inside sub_40c2c2; no call, vtable slot or code pointer refers
// to it. Its code belongs to sub_40c2c2 (assigned to CGameScreen_part3.js, wave 0 batch 6). Kept as a throwing stub.
export const sub_40c433 = unported('sub_40c433'); // fragment of sub_40c2c2 (jump-table case 1), not an entry point

// Port of sub_40c512 — PseudoC-result/sub_40c512.c; disasm 0x40c512
// Not a function: _abi.json "fragment_of": ["sub_40c2c2"]; entry 2 of the jump table at 0x476e78
// (dispatch 0x40c3c9). Its code belongs to sub_40c2c2. Kept as a throwing stub.
export const sub_40c512 = unported('sub_40c512'); // fragment of sub_40c2c2 (jump-table case 2), not an entry point

// Port of sub_40c5f1 — PseudoC-result/sub_40c5f1.c; disasm 0x40c5f1
// Not a function: _abi.json "fragment_of": ["sub_40c2c2"]; entry 3 of the jump table at 0x476e78
// (dispatch 0x40c3c9). Its code belongs to sub_40c2c2. Kept as a throwing stub.
export const sub_40c5f1 = unported('sub_40c5f1'); // fragment of sub_40c2c2 (jump-table case 3), not an entry point

// Port of sub_40c6d0 — PseudoC-result/sub_40c6d0.c; disasm 0x40c6d0
// Not a function: _abi.json "fragment_of": ["sub_40c2c2"]; entry 4 of the jump table at 0x476e78
// (dispatch 0x40c3c9). Its code belongs to sub_40c2c2. Kept as a throwing stub.
export const sub_40c6d0 = unported('sub_40c6d0'); // fragment of sub_40c2c2 (jump-table case 4), not an entry point
