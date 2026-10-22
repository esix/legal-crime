// free_4670a5.js — free functions (no owning class per _owners_final.json), batch B_4670a5.
// Strict port of: sub_4670a5, sub_468006, sub_468120, sub_468210, sub_468370.
//
// Representations used in this file (_conventions.md §4, §12b):
//  - sub_4670a5 (episode-file loader) keeps its whole 0x48c-byte stack frame [ebp-0x48c .. ebp-1] as ONE raw
//    byte area `frame` (index = 0x48c - k for [ebp-k], see FR below). Its fscanf targets are word locals that sit
//    2 bytes apart while "%d"/"%ld"/"%f" store a full dword, so each store overwrites the following word, and the
//    original then pushes `dword [ebp-k]` of such a pair (= two packed words). A raw byte view with rd16s/rd32/wr32
//    reproduces those overlaps exactly (same technique as CControl_Id01.js sub_403560 / CApp_part5.js sub_41d700).
//    The two pointer locals of that frame ([ebp-0x48c] FILE*, [ebp-0x18] object*) are JS variables instead; no
//    fscanf target overlaps them (except the unbounded "%[^\n]" overflow noted at its site).
//  - String locals (`lea eax,[ebp-k]` passed as char*) are `frame.subarray(FR - k)` (aliases, §12b).
//  - A float stack slot is passed as the float32 value (JS number); the callees do `fld dword [ebp+N]`.
// Helpers (not original functions): stackDwordRef / stackFloatRef — fscanf out-params that write a dword /
// float32 into the raw frame (§4 ref semantics on a raw byte area).
// [ebp-k] ↔ frame[FR - k] for sub_4670a5 (sub esp, 0x48c @0x4670a8)
// <imports>
import { ro_i32 } from "../runtime/image.js";
import { lo16s, rd32, setLo16, wr32 } from "../runtime/mem.js";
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

// Port of sub_468006 — PseudoC-result/sub_468006.c; ghidra fcn.00468006.c; disasm 0x468006
// cdecl (plain ret): s0 = section name (char*), s1 = file name (char*), s2 = output buffer (char*, edi),
// s3 = buffer size (word, movsx [ebp+0x14]). Finds the token s0 in the file, skips " {", and copies the following
// characters up to '}' / EOF / s3-1 chars into s2 (NUL-terminated). Returns 1 on success, 0 otherwise.
/** Copies the braced text of a named section of an episode file into a buffer. */
export function readEpisodeSection(sectionName, fileName, outBuffer, bufferSize) {
    let esi = sectionName;                                                    // 0x468012: mov esi, [ebp+8]
    const edi = outBuffer;                                                  // 0x468015: mov edi, [ebp+0x10]
    // 0x468018..0x468025: push 0x49eee7 ("r"); push [ebp+0xc]; call 0x46af58 (fopen); add esp, 8
    const ebx = fopen(fileName, 0x49eee7);
    if (ebx === 0) {                                                 // 0x46802a: test ebx, ebx; jne 0x468049
        appendErrorLog(0x49eee9, 0x152);                                 // 0x46802e..0x468038: "Couldn't open episode file.", 0x152
        return 0;                                                    // 0x468040: xor eax, eax
    }
    const var_104 = new Uint8Array(0x104);                           // [ebp-0x104]: token buffer (sub esp, 0x104 @0x468009)
    for (;;) {
        // 0x468049..0x46805b: fscanf(ebx, 0x49ee37 " %s ", &[ebp-0x104]); add esp, 0xc
        // UNVERIFIED: original can overflow [ebp-0x104] here (unbounded %s, X8)
        fscanf(ebx, 0x49ee37, var_104);
        // 0x46805e..0x468070: push esi; push &[ebp-0x104]; call 0x4691c0 (strcmp); test eax, eax; je 0x46807f
        if (strcmp(var_104, esi) === 0) break;
        // 0x468072..0x46807d: push ebx; call 0x404b90 (feof); test eax, eax; je 0x468049
        if (feof(ebx) !== 0) break;
    }
    // 0x46807f..0x46808a: push ebx; call 0x404b90 (feof); test eax, eax; jne 0x4680db
    if (feof(ebx) !== 0) {
        fclose(ebx);                                             // 0x4680db..0x4680dc: push ebx; call 0x46ae64 (fclose)
        return 0;                                                    // 0x4680e4: xor eax, eax
    }
    fscanf(ebx, 0x49ef05);                                       // 0x46808c..0x468092: fscanf(ebx, 0x49ef05 " {")
    esi = 0;                                                         // 0x468097: xor esi, esi (si = char count)
    let var_4 = fgetc(ebx);                                     // 0x46809c..0x4680a5: push ebx; call 0x46cf88 (fgetc); [ebp-4] = eax
    // 0x4680a8..0x4680bd: cmp eax, -1; je 0x4680bf; cmp eax, 0x7d; je 0x4680bf;
    // movsx edx, word [ebp+0x14]; dec edx; cmp edx, esi; jg 0x4680ed (signed)
    if (var_4 !== -1 && var_4 !== 0x7d && (lo16s(bufferSize) - 1) > esi) {
        for (;;) {
            // 0x4680ed..0x4680f3: mov cl, byte [ebp-4]; movsx edx, si; mov byte [edx+edi], cl
            edi[lo16s(esi)] = var_4 & 0xff;
            esi = setLo16(esi, esi + 1);                             // 0x4680f6: inc si
            var_4 = fgetc(ebx);                                 // 0x4680f8..0x468101: push ebx; call 0x46cf88 (fgetc); [ebp-4] = eax
            if (var_4 === -1) break;                                 // 0x468104..0x46810b: cmp eax, -1; je 0x4680bf
            if (var_4 === 0x7d) break;                               // 0x46810d..0x468110: cmp eax, 0x7d; je 0x4680bf
            // 0x468112..0x46811c: movsx edx, word [ebp+0x14]; dec edx; movsx ecx, si; cmp edx, ecx; jg 0x4680ed
            if (!((lo16s(bufferSize) - 1) > lo16s(esi))) break;              // 0x46811e: jmp 0x4680bf
        }
    }
    // 0x4680bf..0x4680c2: movsx ecx, si; mov byte [ecx+edi], 0
    edi[lo16s(esi)] = 0;
    fclose(ebx);                                                 // 0x4680c6..0x4680c7: push ebx; call 0x46ae64 (fclose)
    return 1;                                                        // 0x4680cf: mov eax, 1
}

// Port of sub_468120 — PseudoC-result/sub_468120.c; ghidra fcn.00468120.c; disasm 0x468120
// cdecl (plain ret): s0 = file name (char*), s1 = output buffer (char*). s2 is the orphan slot the only caller
// pushes (0x4646df, _abi.json notes); it is never read. Finds the "MAP" token and reads the next token into s1.
// Returns 1 on success, 0 otherwise.
/** Reads the token following MAP in an episode file into a buffer. */
export function readEpisodeMapName(fileName, outMapName, unused1) {
    // 0x46812a..0x468137: push 0x49eee7 ("r"); push [ebp+8]; call 0x46af58 (fopen); add esp, 8
    const ebx = fopen(fileName, 0x49eee7);
    if (ebx === 0) {                                                 // 0x46813c: test ebx, ebx; jne 0x468159
        appendErrorLog(0x49eee9, 0x179);                                 // 0x468140..0x46814a: "Couldn't open episode file.", 0x179
        return 0;                                                    // 0x468152: xor eax, eax
    }
    const var_100 = new Uint8Array(0x100);                           // [ebp-0x100]: token buffer (sub esp, 0x100 @0x468123)
    for (;;) {
        // 0x468159..0x46816b: fscanf(ebx, 0x49ee37 " %s ", &[ebp-0x100]); add esp, 0xc
        // UNVERIFIED: original can overflow [ebp-0x100] here (unbounded %s, X8)
        fscanf(ebx, 0x49ee37, var_100);
        // 0x46816e..0x468184: strcmp(&[ebp-0x100], 0x49ef08 "MAP"); test eax, eax; je 0x468193
        if (strcmp(var_100, 0x49ef08) === 0) break;
        // 0x468186..0x468191: push ebx; call 0x404b90 (feof); test eax, eax; je 0x468159
        if (feof(ebx) !== 0) break;
    }
    // 0x468193..0x46819e: push ebx; call 0x404b90 (feof); test eax, eax; jne 0x4681c1
    if (feof(ebx) !== 0) {
        fclose(ebx);                                             // 0x4681c1..0x4681c2: push ebx; call 0x46ae64 (fclose)
        return 0;                                                    // 0x4681ca: xor eax, eax
    }
    // 0x4681a0..0x4681a9: push [ebp+0xc]; push 0x49ee37 (" %s "); push ebx; call 0x46a3a4 (fscanf)
    // UNVERIFIED: original can overflow the caller's buffer s1 here (unbounded %s, X8)
    fscanf(ebx, 0x49ee37, outMapName);
    fclose(ebx);                                                 // 0x4681ae..0x4681af: push ebx; call 0x46ae64 (fclose); add esp, 0x10
    return 1;                                                        // 0x4681b7: mov eax, 1
}

// Port of sub_468210 — PseudoC-result/sub_468210.c; ghidra fcn.00468210.c; disasm 0x468210
// Empty body (push ebp / mov ebp,esp / pop ebp / ret); no inputs read.
/** Empty function; does nothing. */
export function emptyProcedure() {
    // 0x468214: ret
    return; // eax not set: original returns caller's stale eax
}

// Port of sub_468370 — PseudoC-result/sub_468370.c; ghidra fcn.00468370.c; disasm 0x468370
// cdecl (plain ret): s0 = character code. For 0x20..0x7e returns the dword at 0x49ef10 + 4*s0 (read-only table,
// _globals.json 0x49ef10 "mutable": false), otherwise returns s0 unchanged.
/** Maps a printable character code through the 0x49ef10 table; others pass through. */
export function translateCharCode(charCode) {
    const ecx = charCode;                                                  // 0x468373: mov ecx, [ebp+8]
    // 0x468376..0x46837e: cmp ecx, 0x7e; jg 0x468380; cmp ecx, 0x20; jge 0x468384 (signed)
    if (ecx > 0x7e || ecx < 0x20) {
        return ecx;                                                  // 0x468380: mov eax, ecx
    }
    return ro_i32(0x49ef10 + Math.imul(ecx, 4));                     // 0x468384: mov eax, [4*ecx + 0x49ef10]
}
