// free_4670a5.js — free functions (no owning class per _owners_final.json), batch B_4670a5.
// Strict port of: sub_4670a5, sub_468006, sub_468120, sub_468210, sub_468370.
//
// Representations used in this file:
//  - sub_4670a5 (episode-file loader) keeps its whole 0x48c-byte stack frame [ebp-0x48c .. ebp-1] as ONE raw
//    byte area `frame` (index = 0x48c - k for [ebp-k], see FR below). Its fscanf targets are word locals that sit
//    2 bytes apart while "%d"/"%ld"/"%f" store a full dword, so each store overwrites the following word, and the
//    original then pushes `dword [ebp-k]` of such a pair (= two packed words). A raw byte view with rd16s/rd32/wr32
//    reproduces those overlaps exactly (same technique as CMapSetupControl.js sub_403560 / CApp_part5.js sub_41d700).
//    The two pointer locals of that frame ([ebp-0x48c] FILE*, [ebp-0x18] object*) are JS variables instead; no
//    fscanf target overlaps them (except the unbounded "%[^\n]" overflow noted at its site).
//  - String locals (`lea eax,[ebp-k]` passed as char*) are `frame.subarray(FR - k)` (aliases, §12b).
//  - A float stack slot is passed as the float32 value (JS number); the callees do `fld dword [ebp+N]`.
// Helpers (not original functions): stackDwordRef / stackFloatRef — fscanf out-params that write a dword /
// float32 into the raw frame (§4 ref semantics on a raw byte area).
// [ebp-k] ↔ frame[FR - k] for sub_4670a5 (sub esp, 0x48c @0x4670a8)
// <imports>
import { ro_i32 } from "../runtime/image.js";
import { int16, rd32, setLo16, wr32 } from "../runtime/mem.js";
import { fclose, feof, fgetc, fopen, fscanf, strcmp } from "./crt.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

export const FR = 0x48c;

export function stackDwordRef(frame, off) {
    return {
        get: () => rd32(frame, off),
        set: (v) => { wr32(frame, off, v | 0); },
    };
}

export function stackFloatRef(frame, off) {
    const dv = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
    return {
        get: () => dv.getFloat32(off, true),
        set: (v) => { dv.setFloat32(off, v, true); },   // fscanf %f stores a float32 (fstp dword, 0x46d566)
    };
}

// Original: sub_468006 at 0x468006
// cdecl (plain ret): s0 = section name (char*), s1 = file name (char*), s2 = output buffer (char*, edi),
// s3 = buffer size (word, movsx [ebp+0x14]). Finds the token s0 in the file, skips " {", and copies the following
// characters up to '}' / EOF / s3-1 chars into s2 (NUL-terminated). Returns 1 on success, 0 otherwise.
/** Copies the braced text of a named section of an episode file into a buffer. */
export function readEpisodeSection(sectionName, fileName, outBuffer, bufferSize) {
    let nameOrCount = sectionName;
    const file = fopen(fileName, 0x49eee7);
    if (file === 0) {
        appendErrorLog(0x49eee9, 0x152);                                 // "Couldn't open episode file.", 0x152
        return 0;
    }
    const token = new Uint8Array(0x104);                           // [ebp-0x104]: token buffer (sub esp, 0x104 @0x468009)
    for (;;) {
        // fscanf(ebx, 0x49ee37 " %s ", &[ebp-0x104])
        // UNVERIFIED: original can overflow [ebp-0x104] here (unbounded %s, X8)
        fscanf(file, 0x49ee37, token);
        if (strcmp(token, nameOrCount) === 0) break;
        if (feof(file) !== 0) break;
    }
    if (feof(file) !== 0) {
        fclose(file);
        return 0;
    }
    fscanf(file, 0x49ef05);                                       // fscanf(ebx, 0x49ef05 " {")
    nameOrCount = 0;
    let ch = fgetc(file);
    if (ch !== -1 && ch !== 0x7d && (int16(bufferSize) - 1) > nameOrCount) {
        for (;;) {
            outBuffer[int16(nameOrCount)] = ch & 0xff;
            nameOrCount = setLo16(nameOrCount, nameOrCount + 1);
            ch = fgetc(file);
            if (ch === -1) break;
            if (ch === 0x7d) break;
            if (!((int16(bufferSize) - 1) > int16(nameOrCount))) break;
        }
    }
    outBuffer[int16(nameOrCount)] = 0;
    fclose(file);
    return 1;
}

// Original: sub_468120 at 0x468120
// cdecl (plain ret): s0 = file name (char*), s1 = output buffer (char*). s2 is the orphan slot the only caller
// pushes (0x4646df, _abi.json notes); it is never read. Finds the "MAP" token and reads the next token into s1.
// Returns 1 on success, 0 otherwise.
/** Reads the token following MAP in an episode file into a buffer. */
export function readEpisodeMapName(fileName, outMapName, unused1) {
    const file = fopen(fileName, 0x49eee7);
    if (file === 0) {
        appendErrorLog(0x49eee9, 0x179);                                 // "Couldn't open episode file.", 0x179
        return 0;
    }
    const token = new Uint8Array(0x100);                           // [ebp-0x100]: token buffer (sub esp, 0x100 @0x468123)
    for (;;) {
        // fscanf(ebx, 0x49ee37 " %s ", &[ebp-0x100])
        // UNVERIFIED: original can overflow [ebp-0x100] here (unbounded %s, X8)
        fscanf(file, 0x49ee37, token);
        // strcmp(&[ebp-0x100], 0x49ef08 "MAP")
        if (strcmp(token, 0x49ef08) === 0) break;
        if (feof(file) !== 0) break;
    }
    if (feof(file) !== 0) {
        fclose(file);
        return 0;
    }
    // UNVERIFIED: original can overflow the caller's buffer s1 here (unbounded %s, X8)
    fscanf(file, 0x49ee37, outMapName);
    fclose(file);
    return 1;
}

// Original: sub_468210 at 0x468210
// Empty body (push ebp / mov ebp,esp / pop ebp / ret); no inputs read.
/** Empty function; does nothing. */
export function emptyProcedure() {
    return; // eax not set: original returns caller's stale eax
}

// Original: sub_468370 at 0x468370
// cdecl (plain ret): s0 = character code. For 0x20..0x7e returns the dword at 0x49ef10 + 4*s0 (read-only table,
// _globals.json 0x49ef10 "mutable": false), otherwise returns s0 unchanged.
/** Maps a printable character code through the 0x49ef10 table; others pass through. */
export function translateCharCode(charCode) {
    if (charCode > 0x7e || charCode < 0x20) {
        return charCode;
    }
    return ro_i32(0x49ef10 + Math.imul(charCode, 4));
}
