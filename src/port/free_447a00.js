// free_447a00.js — free functions (no owning class per _owners_final.json), batch B_447a00.
// Strict port of: sub_447a00, sub_4481d1.
//
// Representations used in this file (_conventions.md §12):
//  - A `char*` source that may be an image VA or a byte view is read with cbyte() (§12b).
//  - A writable `char*` destination is a byte typed array (Uint8Array/Int8Array or a subarray of one);
//    `p[k] = v` is C `p[k] = v`.
// <imports>
import { cbyte } from "../runtime/mem.js";
import { strcpy } from "./crt.js";
// </imports>

// Port of sub_447a00 — PseudoC-result/sub_447a00.c; ghidra fcn.00447a00.c; disasm 0x447a00
// cdecl (caller cleanup, 2 slots): s0 = dst char* ([ebp+8]), s1 = src char* ([ebp+0xc]).
// Copies src into dst up to (not including) the first '\0' or '\n' (0xa), NUL-terminates dst,
// returns the number of bytes copied. Only caller: 0x447b6b (sub_447a97).
// The source pointer esi = s1 stays fixed; ebx walks it as s1 + off, so `ebx - esi` (0x447a2a) is `off`.
/** Copies src up to NUL or newline into dst, terminates it, returns the count. */
export function copyLine(dst, src) {
    let edi = 0;                                  // 0x447a09: xor edi, edi (count)
    let cl = cbyte(src, 0);                        // 0x447a0b: mov cl, byte ptr [esi]
    if (cl !== 0) {                               // 0x447a0d: test cl, cl; je 0x447a16
        if (cl !== 0xa) {                         // 0x447a11: cmp cl, 0xa; jne 0x447a24
            let off = 0;                          // 0x447a24: mov ebx, esi
            for (;;) {
                cl = cbyte(src, off);              // 0x447a26: mov cl, byte ptr [ebx]
                const edx = off;                  // 0x447a28..0x447a2a: edx = ebx - esi
                dst[edx] = cl;                     // 0x447a2c..0x447a2f: mov byte ptr [edx + eax], cl (eax = s0)
                off = off + 1;                    // 0x447a32: inc ebx
                edi = (edi + 1) | 0;              // 0x447a33: inc edi
                cl = cbyte(src, off);              // 0x447a34: mov cl, byte ptr [ebx]
                if (cl === 0) break;              // 0x447a36: test cl, cl; je 0x447a16
                if (cl === 0xa) break;            // 0x447a3a: cmp cl, 0xa; jne 0x447a26 / 0x447a3f: jmp 0x447a16
            }
        }
    }
    dst[edi] = 0;                                  // 0x447a16..0x447a19: mov byte ptr [eax + edi], 0x0 (eax = s0)
    // UNVERIFIED: original can overflow dst here (no capacity check; X8)
    return edi;                                   // 0x447a1d: mov eax, edi
}

// Port of sub_4481d1 — PseudoC-result/sub_4481d1.c; ghidra fcn.004481d1.c (absent); disasm 0x4481d1
// __thiscall, ret 8: ecx = this ([ebp-4]), s0 = src char* ([ebp+8]), s1 = int32 ([ebp+0xc]).
// No direct call site (Q10 ecx param). Offsets +0x4 (i32) and +0x8 (char[256]) match the CInfoWindow layout
// (_layouts.json, UIObjectsBig.md:498-499) but _owners_final.json lists this function as "free".
// Returns eax of strcpy (sub_469210 returns its dst = ecx + 8).
/** Stores an int at +0x4 and copies a string into +0x8 of an info-window record. */
export function setInfoTextAndValue(info, text, value) {
    info.field_0x4 = value | 0;                       // 0x4481d8..0x4481de: mov dword ptr [ecx + 0x4], eax (eax = [ebp+0xc])
    // UNVERIFIED: original can overflow field_0x8 (char[256]) here (unbounded strcpy; X8)
    return strcpy(info.field_0x8, text);         // 0x4481e1..0x4481e8: push [ebp+8]; push ecx+8; call 0x469210 (strcpy)
}
