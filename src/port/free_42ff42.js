// free_42ff42.js — free functions (no owning class per _owners_final.json), batch B_42ff42.
// Strict port of: the sub_42fe20 jump-table fragments sub_42ff42, sub_42ff62, sub_42ff82, sub_42ffa2,
// sub_42ffc2, sub_42ffe2, sub_430002, sub_430022, sub_430042, sub_430065, sub_430088, sub_4300a8, sub_4300c8,
// sub_4300e8, sub_430108, sub_430128, sub_430148, sub_430165, sub_430182, sub_43019f and its shared epilogue
// sub_4301d0 (stubs; their code is inlined in sub_42fe20, free_427c28.js), then sub_4301d6, sub_430be8,
// sub_432dc0, sub_433af0.
//
// Representations used in this file (_conventions.md §4 / §12):
//  - A pointer into a read-only image table (sub_430be8's s0 = 0x4881cc / 0x4881f4) is its VA as a number,
//    read with ro_i32 / ro_f32 (§4, §6).
//  - x87 values are X87 objects (§12a).
//  - Out-params (`lea eax,[ebp-x]; push eax` of a scalar local) are localRef() (§4).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_i32 } from "../runtime/image.js";
import { i16, localRef, unported } from "../runtime/mem.js";
import { Ordinal_WSOCK32_12 } from "../runtime/win32.js";
import { fromDouble, toFloat32 } from "../runtime/x87.js";
// </imports>

// Port of sub_42ff42 — PseudoC-result/sub_42ff42.c; ghidra fcn.0042ff42.c (absent); disasm 0x42ff42
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 19 of the jump table at 0x485890 (id 20;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*19). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_42ff42 = unported('sub_42ff42'); // fragment of sub_42fe20 (jump-table case 19), not an entry point

// Port of sub_42ff62 — PseudoC-result/sub_42ff62.c; ghidra fcn.0042ff62.c (absent); disasm 0x42ff62
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 20 of the jump table at 0x485890 (id 21;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*20). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_42ff62 = unported('sub_42ff62'); // fragment of sub_42fe20 (jump-table case 20), not an entry point

// Port of sub_42ff82 — PseudoC-result/sub_42ff82.c; ghidra fcn.0042ff82.c (absent); disasm 0x42ff82
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 21 of the jump table at 0x485890 (id 22;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*21). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_42ff82 = unported('sub_42ff82'); // fragment of sub_42fe20 (jump-table case 21), not an entry point

// Port of sub_42ffa2 — PseudoC-result/sub_42ffa2.c; ghidra fcn.0042ffa2.c (absent); disasm 0x42ffa2
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 22 of the jump table at 0x485890 (id 23;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*22). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_42ffa2 = unported('sub_42ffa2'); // fragment of sub_42fe20 (jump-table case 22), not an entry point

// Port of sub_42ffc2 — PseudoC-result/sub_42ffc2.c; ghidra fcn.0042ffc2.c (absent); disasm 0x42ffc2
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 23 of the jump table at 0x485890 (id 24;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*23). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_42ffc2 = unported('sub_42ffc2'); // fragment of sub_42fe20 (jump-table case 23), not an entry point

// Port of sub_42ffe2 — PseudoC-result/sub_42ffe2.c; ghidra fcn.0042ffe2.c (absent); disasm 0x42ffe2
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 25 of the jump table at 0x485890 (id 26;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*25). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_42ffe2 = unported('sub_42ffe2'); // fragment of sub_42fe20 (jump-table case 25), not an entry point

// Port of sub_430002 — PseudoC-result/sub_430002.c; ghidra fcn.00430002.c (absent); disasm 0x430002
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 26 of the jump table at 0x485890 (id 27;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*26). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430002 = unported('sub_430002'); // fragment of sub_42fe20 (jump-table case 26), not an entry point

// Port of sub_430022 — PseudoC-result/sub_430022.c; ghidra fcn.00430022.c (absent); disasm 0x430022
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 29 of the jump table at 0x485890 (id 30;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*29). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430022 = unported('sub_430022'); // fragment of sub_42fe20 (jump-table case 29), not an entry point

// Port of sub_430042 — PseudoC-result/sub_430042.c; ghidra fcn.00430042.c (absent); disasm 0x430042
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 30 of the jump table at 0x485890 (id 31;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*30). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430042 = unported('sub_430042'); // fragment of sub_42fe20 (jump-table case 30), not an entry point

// Port of sub_430065 — PseudoC-result/sub_430065.c; ghidra fcn.00430065.c (absent); disasm 0x430065
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 31 of the jump table at 0x485890 (id 32;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*31). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430065 = unported('sub_430065'); // fragment of sub_42fe20 (jump-table case 31), not an entry point

// Port of sub_430088 — PseudoC-result/sub_430088.c; ghidra fcn.00430088.c (absent); disasm 0x430088
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 32 of the jump table at 0x485890 (id 33;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*32). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430088 = unported('sub_430088'); // fragment of sub_42fe20 (jump-table case 32), not an entry point

// Port of sub_4300a8 — PseudoC-result/sub_4300a8.c; ghidra fcn.004300a8.c (absent); disasm 0x4300a8
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 33 of the jump table at 0x485890 (id 34;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*33). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_4300a8 = unported('sub_4300a8'); // fragment of sub_42fe20 (jump-table case 33), not an entry point

// Port of sub_4300c8 — PseudoC-result/sub_4300c8.c; ghidra fcn.004300c8.c (absent); disasm 0x4300c8
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 35 of the jump table at 0x485890 (id 36;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*35). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_4300c8 = unported('sub_4300c8'); // fragment of sub_42fe20 (jump-table case 35), not an entry point

// Port of sub_4300e8 — PseudoC-result/sub_4300e8.c; ghidra fcn.004300e8.c (absent); disasm 0x4300e8
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 36 of the jump table at 0x485890 (id 37;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*36). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_4300e8 = unported('sub_4300e8'); // fragment of sub_42fe20 (jump-table case 36), not an entry point

// Port of sub_430108 — PseudoC-result/sub_430108.c; ghidra fcn.00430108.c (absent); disasm 0x430108
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 37 of the jump table at 0x485890 (id 38;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*37). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430108 = unported('sub_430108'); // fragment of sub_42fe20 (jump-table case 37), not an entry point

// Port of sub_430128 — PseudoC-result/sub_430128.c; ghidra fcn.00430128.c (absent); disasm 0x430128
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 38 of the jump table at 0x485890 (id 39;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*38). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430128 = unported('sub_430128'); // fragment of sub_42fe20 (jump-table case 38), not an entry point

// Port of sub_430148 — PseudoC-result/sub_430148.c; ghidra fcn.00430148.c (absent); disasm 0x430148
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 39 of the jump table at 0x485890 (id 40;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*39). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430148 = unported('sub_430148'); // fragment of sub_42fe20 (jump-table case 39), not an entry point

// Port of sub_430165 — PseudoC-result/sub_430165.c; ghidra fcn.00430165.c (absent); disasm 0x430165
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 40 of the jump table at 0x485890 (id 41;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*40). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430165 = unported('sub_430165'); // fragment of sub_42fe20 (jump-table case 40), not an entry point

// Port of sub_430182 — PseudoC-result/sub_430182.c; ghidra fcn.00430182.c (absent); disasm 0x430182
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 41 of the jump table at 0x485890 (id 42;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*41). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_430182 = unported('sub_430182'); // fragment of sub_42fe20 (jump-table case 41), not an entry point

// Port of sub_43019f — PseudoC-result/sub_43019f.c; ghidra fcn.0043019f.c (absent); disasm 0x43019f
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 49 of the jump table at 0x485890 (id 50;
// reko Capone_CRT_XIA_0000.asm 0x485890 + 4*49). Its code is ported inline in sub_42fe20 (free_427c28.js).
export const sub_43019f = unported('sub_43019f'); // fragment of sub_42fe20 (jump-table case 49), not an entry point

// Port of sub_4301d0 — PseudoC-result/sub_4301d0.c; ghidra fcn.004301d0.c (absent); disasm 0x4301d0
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; the shared epilogue of sub_42fe20 (mov eax, esi;
// pop esi; pop ebx; pop ebp; ret) reached by the `jmp 0x4301d0` at the end of every jump-table case.
// Ported inline as the `return esi` of sub_42fe20 (free_427c28.js).
export const sub_4301d0 = unported('sub_4301d0'); // fragment of sub_42fe20 (epilogue), not an entry point

// Port of sub_4301d6 — PseudoC-result/sub_4301d6.c; ghidra fcn.004301d6.c (absent); disasm 0x4301d6
// cdecl, no params, plain ret. Fills the tag pointers (+0x0) of entries 0..2 of the {char* tag; fn} table
// G.data_485858 (_globals.md 0x485858) with the read-only image pointers at 0x475764 ("BUIL"),
// 0x488990 ("ROAD") and 0x476ae0 ("FRPL") (_globals.md: ptr file fixups, mutable: false).
/** Fills the BUIL/ROAD/FRPL tag pointers of the map object tag table. */
export function initMapObjectTagTable() {
    let eax = ro_i32(0x475764);                          // 0x4301d9: mov eax, dword [0x475764]
    G.data_485858[0].field_0x0 = eax;                    // 0x4301de: mov dword [0x485858], eax
    eax = ro_i32(0x488990);                              // 0x4301e3: mov eax, dword [0x488990]
    G.data_485858[1].field_0x0 = eax;                    // 0x4301e8: mov dword [0x485860], eax (entry 1 +0x0)
    eax = ro_i32(0x476ae0);                              // 0x4301ed: mov eax, dword [0x476ae0]
    G.data_485858[2].field_0x0 = eax;                    // 0x4301f2: mov dword [0x485868], eax (entry 2 +0x0)
    return eax;                                          // 0x4301f8: ret (eax = last loaded pointer)
}

// Port of sub_430be8 — PseudoC-result/sub_430be8.c; ghidra fcn.00430be8.c; disasm 0x430be8
// cdecl (s0 = VA of a read-only table of {int32 key; float32 value} pairs terminated by key -1,
// e.g. 0x4881cc / 0x4881f4 pushed at 0x430d60 / 0x430d82; s1 = int32 lookup value), plain ret, returns st0.
// Step-table lookup: starts with entry 0's value, then walks entries 1.. while key <= s1 (signed jg exit),
// taking each entry's value. Entry 0's key is never read.
/** Returns the float of the last {key, value} step-table entry whose key is <= value. */
export function lookupStepTable(tableAddr, value) {
    const eax = value | 0;                                  // 0x430bf1: mov eax, dword [ebp+0xc] (int32, signed jg below)
    let bx = 1;                                          // 0x430bf4: mov ebx, 0x1 (used as 16-bit bx)
    // 0x430bf9..0x430bfc: fld dword [esi+0x4]; fstp dword [ebp-0x4]
    let var_4 = toFloat32(fromDouble(ro_f32(tableAddr + 4)));
    if (ro_i32(tableAddr + 8) !== -1) {                         // 0x430bff: cmp dword [esi+0x8], -0x1; jne 0x430c0e
        for (;;) {
            // 0x430c0e..0x430c14: movsx ecx, bx; lea ecx, [esi + 8*ecx]; mov edx, dword [ecx]
            const ecx = (tableAddr + Math.imul(bx, 8)) | 0;
            const edx = ro_i32(ecx);
            if (edx > eax) {                             // 0x430c16: cmp edx, eax; jg 0x430c05 (signed)
                break;
            }
            var_4 = toFloat32(fromDouble(ro_f32(ecx + 4))); // 0x430c1a..0x430c1d: fld dword [ecx+0x4]; fstp dword [ebp-0x4]
            bx = i16(bx + 1);                            // 0x430c20: inc bx
            // 0x430c22..0x430c25: movsx ecx, bx; cmp dword [esi + 8*ecx], -0x1; jne 0x430c0e
            if (ro_i32((tableAddr + Math.imul(bx, 8)) | 0) === -1) {
                break;                                   // 0x430c2b: jmp 0x430c05
            }
        }
    }
    return fromDouble(var_4);                            // 0x430c05: fld dword [ebp-0x4]; 0x430c0d: ret (st0)
}

// Port of sub_432dc0 — PseudoC-result/sub_432dc0.c; ghidra fcn.00432dc0.c; disasm 0x432dc0
// cdecl (s0, s1 = two dwords compared for equality), plain ret. Returns 1 if equal, else 0.
/** Returns 1 if the two time dwords are equal, else 0. */
export function isGameTimeEqual(firstTime, secondTime) {
    // 0x432dc3..0x432dce: mov eax, [ebp+0x8]; cmp eax, [ebp+0xc]; mov eax, 0x1; je 0x432dd2
    if (firstTime === secondTime) {
        return 1;                                        // 0x432dd2: ret (eax = 1)
    }
    return 0;                                            // 0x432dd0: xor eax, eax
}

// Port of sub_433af0 — PseudoC-result/sub_433af0.c; ghidra fcn.00433af0.c; disasm 0x433af0
// cdecl (s0 = SOCKET), plain ret. Sets the socket non-blocking: ioctlsocket(s0, FIONBIO = 0x8004667e, &1)
// through the WSOCK32 ordinal 12 thunk sub_472c56 (crt-library.json sub_472c56). Returns s0, or -1 if the
// call's result is negative (js).
/** Puts a socket into non-blocking mode; returns the socket or -1 on error. */
export function setSocketNonBlocking(socket) {
    const var_4 = localRef(1);                           // 0x433af4: mov dword [ebp-0x4], 0x1
    // 0x433afb..0x433b07: lea eax, [ebp-0x4]; push eax; push 0x8004667e; push dword [ebp+0x8]; call 0x472c56
    let eax = Ordinal_WSOCK32_12(socket, 0x8004667e, var_4);
    if ((eax | 0) < 0) {                                 // 0x433b0c: test eax, eax; 0x433b13: js 0x433b18
        eax = -1;                                        // 0x433b0e: mov eax, 0xffffffff
        return eax;                                      // 0x433b18: ret
    }
    eax = socket;                                            // 0x433b15: mov eax, dword [ebp+0x8]
    return eax;                                          // 0x433b1b: ret
}
