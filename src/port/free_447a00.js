// free_447a00.js — free functions (no owning class per _owners_final.json), batch B_447a00.
// Strict port of: sub_447a00, sub_4481d1.
//
// Representations used in this file:
//  - A `char*` source that may be an image VA or a byte view is read with cbyte().
//  - A writable `char*` destination is a byte typed array (Uint8Array/Int8Array or a subarray of one);
//    `p[k] = v` is C `p[k] = v`.
// <imports>
import { cbyte } from "../runtime/mem.js";
import { strcpy } from "./crt.js";
// </imports>

// Original: sub_447a00 at 0x447a00
// cdecl (caller cleanup, 2 slots): s0 = dst char* ([ebp+8]), s1 = src char* ([ebp+0xc]).
// Copies src into dst up to (not including) the first '\0' or '\n' (0xa), NUL-terminates dst,
// returns the number of bytes copied. Only caller: 0x447b6b (sub_447a97).
// The source pointer esi = s1 stays fixed; ebx walks it as s1 + off, so `ebx - esi` (0x447a2a) is `off`.
/** Copies src up to NUL or newline into dst, terminates it, returns the count. */
export function copyLine(dst, src) {
    let len = 0;
    let ch = cbyte(src, 0);
    if (ch !== 0) {
        if (ch !== 0xa) {
            let off = 0;
            for (;;) {
                ch = cbyte(src, off);
                const dstPos = off;
                dst[dstPos] = ch;
                off = off + 1;
                len = (len + 1) | 0;
                ch = cbyte(src, off);
                if (ch === 0) break;
                if (ch === 0xa) break;            // jne 0x447a26 / 0x447a3f: jmp 0x447a16
            }
        }
    }
    dst[len] = 0;
    // UNVERIFIED: original can overflow dst here (no capacity check; X8)
    return len;
}

// Original: sub_4481d1 at 0x4481d1
// __thiscall, ret 8: ecx = this ([ebp-4]), s0 = src char* ([ebp+8]), s1 = int32 ([ebp+0xc]).
// No direct call site (Q10 ecx param). Offsets +0x4 (i32) and +0x8 (char[256]) match the CInfoWindow layout
// (_layouts.json, UIObjectsBig.md:498-499) but _owners_final.json lists this function as "free".
// Returns eax of strcpy (sub_469210 returns its dst = ecx + 8).
/** Stores an int at +0x4 and copies a string into +0x8 of an info-window record. */
export function setInfoTextAndValue(info, text, value) {
    info.field_0x4 = value | 0;
    // UNVERIFIED: original can overflow field_0x8 (char[256]) here (unbounded strcpy; X8)
    return strcpy(info.field_0x8, text);
}
