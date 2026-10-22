// free_427c28.js — free functions (no owning class per _owners_final.json), batch B_427c28.
// Strict port of: sub_427c28, sub_427c58, sub_427c82, sub_427cc0, sub_427df6, sub_427ef5, sub_428116,
// sub_428686 (fragment stub), sub_4298b0, sub_4298d0, sub_429b50, sub_42fc20, sub_42fd50, sub_42fd72,
// sub_42fd94, sub_42fdb6, sub_42fe20, and the sub_42fe20 jump-table fragments sub_42fe3f, sub_42fe62,
// sub_42fe82, sub_42fea2, sub_42fec2, sub_42fee2, sub_42ff02, sub_42ff22 (stubs; their code is inlined in sub_42fe20).
//
// Representations used in this file (_conventions.md §7a / §12):
//  - A packed cell position (x | y<<16 in one stack slot) is one JS int32; x = lo16s(v), y = hi16s(v).
//  - The 4-word stack array [ebp-0x20..ebp-0x1a] of sub_427ef5 is an Int16Array(4) (w[0] = [ebp-0x20]).
//    A `push dword ptr [ebp-0x20+2*i]` pushes w[i] | w[i+1]<<16, ported as pack16(w[i], w[i+1]).
//  - Stack CPtr locals are zeroInit({}, 'CPtr') (decision X2 / X3).
//  - x87 values are X87 objects (§12a).
// <imports>
import { callAddr } from "../runtime/fnreg.js";
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { hi16s, i8, lo16s, pack16, setHi16, setLo16, u16, ugt, ult, unported } from "../runtime/mem.js";
import { abs, add, div, fcomSW, fromDouble, fromInt32, mul, sqrt, sub, toDouble, toFloat32 } from "../runtime/x87.js";
import { sub_402cb0, sub_429870 } from "./CPtr.js";
import { sub_403cf0, sub_403de5, sub_403f72, sub_404326, sub_404660, sub_404700, sub_4047c0, sub_404890, sub_4049b0, sub_404a80, sub_414ba0, sub_428bf3, sub_429ae0, sub_430200, sub_430260, sub_430280, sub_4302a0, sub_4302c0, sub_4302e0, sub_430310, sub_430340, sub_430360, sub_430380, sub_4303a0, sub_4303d0, sub_4303f0, sub_430410, sub_430430, sub_430450, sub_430470, sub_430490, sub_4304b0, sub_43ab00, sub_43b187, sub_43bfb0, sub_43c150 } from "./classes.ts";
import { sub_4691c0, sub_469fd4, sub_46a378, sub_46afe8 } from "./crt.js";
import { sub_402cd0 } from "./free_402000.js";
import { sub_402d20 } from "./free_402d20.js";
import { sub_416790 } from "./free_40f126.js";
import { sub_420b10, sub_427be3 } from "./free_41bf1c.js";
// </imports>

// Port of sub_427c28 — PseudoC-result/sub_427c28.c; ghidra fcn.00427c28.c; disasm 0x427c28
// cdecl (s0 = packed cell x | y<<16, s1 = direction (read as word)), plain ret. Steps the cell one square in
// direction s1 and returns the modified packed dword. Jump table 0x4837e8 (4 entries, read from the image):
// [0]=0x427c3c (x-1), [1]=0x427c48 (y+1), [2]=0x427c42 (x+1), [3]=0x427c4e (y-1).
export function sub_427c28(s0, s1) {
    let v = s0;                                          // [ebp+0x8] (modified in place by the original)
    const ebx = lo16s(s1);                               // 0x427c2c: movsx ebx, word [ebp+0xc]
    if (!ugt(ebx, 0x3)) {                                // 0x427c30: cmp ebx, 3; ja 0x427c52 (unsigned)
        // 0x427c35: jmp dword [4*ebx + 0x4837e8]
        switch (ro_u32(0x4837e8 + Math.imul(ebx, 4))) {
            case 0x427c3c:                               // 0x427c3c: dec word [ebp+0x8]
                v = setLo16(v, lo16s(v) - 1);
                break;                                   // 0x427c40: jmp 0x427c52
            case 0x427c42:                               // 0x427c42: inc word [ebp+0x8]
                v = setLo16(v, lo16s(v) + 1);
                break;                                   // 0x427c46: jmp 0x427c52
            case 0x427c48:                               // 0x427c48: inc word [ebp+0xa]
                v = setHi16(v, hi16s(v) + 1);
                break;                                   // 0x427c4c: jmp 0x427c52
            case 0x427c4e:                               // 0x427c4e: dec word [ebp+0xa]
                v = setHi16(v, hi16s(v) - 1);
                break;
            default:
                throw new Error('sub_427c28: unexpected jump target in table 0x4837e8');
        }
    }
    return v;                                            // 0x427c52: mov eax, dword [ebp+0x8]
}


// Port of sub_427c58 — PseudoC-result/sub_427c58.c; ghidra fcn.00427c58.c; disasm 0x427c58
// cdecl (s0 = CWorld*, s1 = object, s2 = direction), plain ret.
// Returns sub_427be3(s0, s1, <s1's position (slot 0x60) stepped in direction s2>).
export function sub_427c58(s0, s1, s2) {
    const ebx = s1;                                      // 0x427c5c: mov ebx, [ebp+0xc]
    // 0x427c5f: push [ebp+0x10] (s2; stays on the stack for sub_427c28, _abi.md §8 0x427c6a)
    // 0x427c62..0x427c66: mov ecx, ebx; mov eax,[ebx]; call [eax+0x60]
    const eax_60 = ebx.getPosition();
    const eax_1 = sub_427c28(eax_60, s2);                // 0x427c69..0x427c6f: push eax; call 0x427c28; add esp, 8
    // 0x427c72..0x427c7c: push eax; push ebx; push [ebp+0x8]; call 0x427be3; add esp, 0xc
    return sub_427be3(s0, ebx, eax_1);                   // eax = sub_427be3 result
}


// Port of sub_427c82 — PseudoC-result/sub_427c82.c; ghidra fcn.00427c82.c (absent); disasm 0x427c82
// cdecl (s0 = packed cell, s1 = packed cell, s2 = direction), plain ret. No reference to 0x427c82 exists in
// the binary (no call, no code pointer); it is not listed in _open_questions.md §X6, so it is ported.
// Returns 1 if stepping s0 in direction s2 gives s1, else 0.
export function sub_427c82(s0, s1, s2) {
    // 0x427c85: push eax (reserves [ebp-0x4]); 0x427c86..0x427c8c: push [ebp+0x10]; push [ebp+0x8]; call 0x427c28
    const var_4 = sub_427c28(s0, s2);                    // 0x427c91: mov [ebp-0x4], eax
    let eax;
    // 0x427c97..0x427c9f: mov ax, word [ebp-0x4]; cmp ax, word [ebp+0xc]; jne 0x427cab
    // 0x427ca1..0x427ca9: mov ax, word [ebp-0x2]; cmp ax, word [ebp+0xe]; je 0x427caf
    if (lo16s(var_4) === lo16s(s1) && hi16s(var_4) === hi16s(s1)) {
        eax = 1;                                         // 0x427caf: mov eax, 1
    } else {
        eax = 0;                                         // 0x427cab: xor eax, eax
    }
    // 0x427cb4..0x427cb9: cmp eax, 1; sbb eax, eax; inc eax  (eax = (eax <u 1) ? 0 : 1)
    eax = ((ult(eax, 1) ? -1 : 0) + 1) | 0;
    return eax;
}


// Port of sub_427cc0 — PseudoC-result/sub_427cc0.c; ghidra fcn.00427cc0.c; disasm 0x427cc0
// cdecl (s0 = CWorld*, s1 = moving object, s2 = packed target cell, s3 = packed goal cell), plain ret.
// Classifies the target cell s2: 0 invalid/blocked, 1..5 occupant classes, 6 = s2 is the goal s3.
export function sub_427cc0(s0, s1, s2, s3) {
    const var_10 = zeroInit({}, 'CPtr');                 // [ebp-0x10] stack CPtr (decision X2 / X3)
    const var_14 = zeroInit({}, 'CPtr');                 // [ebp-0x14] stack CPtr
    const var_c = zeroInit({}, 'CPtr');                  // [ebp-0xc] stack CPtr
    const var_8 = zeroInit({}, 'CPtr');                  // [ebp-0x8] stack CPtr
    const var_4 = zeroInit({}, 'CPtr');                  // [ebp-0x4] stack CPtr
    // 0x427cc6..0x427ccc: push [ebp+0x10]; mov ecx, [ebp+0x8]; call 0x43bfb0
    if (sub_43bfb0(s0, s2) === 0) {                      // 0x427cd1: test eax, eax; je 0x427d1e
        return 0;                                        // 0x427d1e: xor eax, eax
    }
    // 0x427cd5..0x427cdb: push [ebp+0x10]; mov ecx, [ebp+0x8]; call 0x43ab00
    const eax_1 = sub_43ab00(s0, s2);
    // 0x427ce0..0x427ce6: push eax; mov ecx, [ebp+0x8]; mov eax, [ecx]; call [eax+0x4]
    const var_1c = s0.getObjectById(eax_1);            // 0x427ce9: mov [ebp-0x1c], eax
    // 0x427cec..0x427cf4: mov ax, word [ebp+0x10]; cmp ax, word [ebp+0x14]; jne 0x427d09
    // 0x427cf6..0x427cfe: mov ax, word [ebp+0x12]; cmp ax, word [ebp+0x16]; jne 0x427d09
    if (lo16s(s2) === lo16s(s3) && hi16s(s2) === hi16s(s3)) {
        return 6;                                        // 0x427d00: mov eax, 6
    }
    // 0x427d09..0x427d17: push [ebp+0x10]; push [ebp+0xc]; push [ebp+0x8]; call 0x427be3; add esp, 0xc
    if (sub_427be3(s0, s1, s2) === 0) {                  // 0x427d1a: test eax, eax; jne 0x427d24
        return 0;                                        // 0x427d1e: xor eax, eax
    }
    // 0x427d24..0x427d29: mov ecx, [ebp-0x1c]; mov eax, [ecx]; call [eax+0x134]
    const ax_134 = u16(var_1c.countLiveOccupants());
    if (ax_134 === 0) {                                  // 0x427d2f: test ax, ax; je 0x427dd8
        // 0x427dd8..0x427ddd: mov ecx, [ebp-0x1c]; mov eax, [ecx]; call [eax]
        if (var_1c.getKind() === 2) {          // 0x427ddf: cmp eax, 2; jne 0x427ded
            return 5;                                    // 0x427de4: mov eax, 5
        }
        return 4;                                        // 0x427ded: mov eax, 4
    }
    if (ax_134 !== 1) {                                  // 0x427d38..0x427d40: mov ecx, 1; cmp ax, cx; je 0x427d48
        return 1;                                        // 0x427d42: mov eax, ecx
    }
    // 0x427d48..0x427d4d: mov ecx, [ebp-0x1c]; mov eax, [ecx]; call [eax+0x130]
    const eax_130 = var_1c.getFirstOccupant();
    // 0x427d53..0x427d57: mov ecx, eax; mov eax, [ecx]; call [eax+0xa0]
    const var_18 = eax_130.getCurrentCommand();        // 0x427d5f: mov [ebp-0x18], eax
    if (!var_18) {                                       // 0x427d5d: test eax, eax; jne 0x427d6d
        return 2;                                        // 0x427d64: mov eax, 2
    }
    // 0x427d6d..0x427d72: mov ecx, [ebp-0x18]; mov eax, [ecx]; call [eax+0x50]
    if ((var_18.getFactoryId() & 0xff) === 0x17) { // 0x427d75: cmp al, 0x17; jne 0x427dcf
        // 0x427d79..0x427d7c: lea eax, [ebp-0x8]; push eax (stays on the stack for sub_429870, _abi.md §8 0x427d8b)
        // 0x427d7d..0x427d84: lea eax, [ebp-0xc]; push eax; mov ecx, [ebp+0x8]; call 0x43c150 (ret 4, pops &var_c)
        const eax_2 = sub_43c150(s0, var_c);
        // 0x427d89..0x427d8b: mov ecx, eax; call 0x429870 (ret 4, pops &var_8 pushed at 0x427d7c)
        const eax_3 = sub_429870(eax_2, var_8);
        // 0x427d90: push dword [eax] (stays on the stack for sub_420b10, _abi.md §8 0x427dc3)
        const push_d90 = eax_3.field_0x0;
        const eax_4 = sub_416790();                      // 0x427d92: call 0x416790
        // 0x427d97..0x427d9b: push eax; lea ecx, [ebp-0x10]; call 0x402cb0 (ret 4)
        const eax_5 = sub_402cb0(var_10, eax_4);
        // 0x427da0: push dword [eax] (stays on the stack for sub_402d20, _abi.md §8 0x427db0)
        const push_da0 = eax_5.field_0x0;
        // 0x427da2..0x427da9: lea eax, [ebp-0x14]; push eax; mov ecx, [ebp-0x18]; call 0x4298b0 (ret 4)
        const eax_6 = sub_4298b0(var_18, var_14);
        // 0x427dae..0x427db5: push dword [eax]; call 0x402d20; add esp, 8 (pops [eax] and push_da0)
        const eax_7 = sub_402d20(eax_6.field_0x0, push_da0);
        // 0x427db8..0x427dbc: push eax; lea ecx, [ebp-0x4]; call 0x402cb0 (ret 4)
        const eax_8 = sub_402cb0(var_4, eax_7);
        // 0x427dc1..0x427dc8: push dword [eax]; call 0x420b10; add esp, 8 (pops [eax] and push_d90)
        if (sub_420b10(eax_8.field_0x0, push_d90) !== 0) { // 0x427dcb: test eax, eax; jne 0x427ded
            return 4;                                    // 0x427ded: mov eax, 4
        }
    }
    return 3;                                            // 0x427dcf: mov eax, 3
}


// Port of sub_427df6 — PseudoC-result/sub_427df6.c; ghidra fcn.00427df6.c; disasm 0x427df6
// cdecl (s0 = CWorld*, s1 = moving object, s2 = packed cell, s3 = packed goal cell, s4 = direction (read as
// word)), plain ret. Tries the two perpendicular directions (random order) around s4; returns the first
// direction whose step is passable and whose further step in direction s4 is valid, else 5.
export function sub_427df6(s0, s1, s2, s3, s4) {
    const edi = s0;                                      // 0x427dff: mov edi, [ebp+0x8]
    // 0x427e02: mov bx, word [ebp+0x18]. Only bx is loaded; the upper half of ebx is the caller's stale ebx.
    const bx = lo16s(s4);
    // 0x427e06..0x427e0a: push 2; mov ecx, edi; call 0x43b187 (ret 4; does not read ecx, _abi.json params [s0])
    let esi = sub_43b187(0x2);
    esi = (esi + esi) | 0;                               // 0x427e11: add esi, esi
    esi = (esi + 1) | 0;                                 // 0x427e13: inc esi
    // 0x427e14: push [ebp+0x14] (s3; stays on the stack for sub_427cc0, _abi.md §8 0x427e3b)
    // 0x427e17..0x427e25: movsx eax, bx; movsx ecx, si; add eax, ecx; mov ecx, 4; cdq; idiv ecx
    const var_8 = (((bx + lo16s(esi)) | 0) % 4) | 0;     // edx (signed remainder; | 0 keeps int32, no -0)
    // 0x427e27..0x427e30: push edx; push [ebp+0x10]; call 0x427c28; add esp, 8
    const eax_1 = sub_427c28(s2, var_8);
    // 0x427e33..0x427e40: push eax; push [ebp+0xc]; push edi; [ebp-0x8] = edx (preserved by sub_427c28);
    // call 0x427cc0; add esp, 0x10
    const eax_2 = sub_427cc0(edi, s1, eax_1, s3);
    if (lo16s(eax_2) > 0x3) {                            // 0x427e43: cmp ax, 3; jle 0x427e7d (signed)
        // 0x427e49: push ebx (stays on the stack for the second sub_427c28, _abi.md §8 0x427e5a). That callee
        // reads only word [ebp+0xc] (movsx), so the stale upper half of ebx is never used: bx is passed.
        // 0x427e4a..0x427e56: mov ecx, [ebp-0x8]; push ecx; push [ebp+0x10]; call 0x427c28; add esp, 8
        const eax_3 = sub_427c28(s2, var_8);
        const eax_4 = sub_427c28(eax_3, bx);             // 0x427e59..0x427e5f: push eax; call 0x427c28; add esp, 8
        // 0x427e62..0x427e6c: push eax; push [ebp+0xc]; push edi; call 0x427be3; add esp, 0xc
        if (sub_427be3(edi, s1, eax_4) !== 0) {          // 0x427e6f: test eax, eax; je 0x427e7d
            return var_8;                                // 0x427e73: mov eax, [ebp-0x8]
        }
    }
    // 0x427e7d: push [ebp+0x14] (s3; stays on the stack for sub_427cc0, _abi.md §8 0x427ea7)
    // 0x427e80..0x427e91: movsx eax, bx; movsx ecx, si; add eax, ecx; add eax, 2; mov ecx, 4; cdq; idiv ecx
    const var_4 = (((((bx + lo16s(esi)) | 0) + 0x2) | 0) % 4) | 0; // edx (signed remainder; int32, no -0)
    // 0x427e93..0x427e9c: push edx; push [ebp+0x10]; call 0x427c28; add esp, 8
    const eax_5 = sub_427c28(s2, var_4);
    // 0x427e9f..0x427eac: push eax; push [ebp+0xc]; push edi; [ebp-0x4] = edx; call 0x427cc0; add esp, 0x10
    const eax_6 = sub_427cc0(edi, s1, eax_5, s3);
    if (lo16s(eax_6) > 0x3) {                            // 0x427eaf: cmp ax, 3; jle 0x427ee9 (signed)
        // 0x427eb5: push ebx (stays on the stack for the second sub_427c28, _abi.md §8 0x427ec6; low word read only)
        // 0x427eb6..0x427ec2: mov ecx, [ebp-0x4]; push ecx; push [ebp+0x10]; call 0x427c28; add esp, 8
        const eax_7 = sub_427c28(s2, var_4);
        const eax_8 = sub_427c28(eax_7, bx);             // 0x427ec5..0x427ecb: push eax; call 0x427c28; add esp, 8
        // 0x427ece..0x427ed8: push eax; push [ebp+0xc]; push edi; call 0x427be3; add esp, 0xc
        if (sub_427be3(edi, s1, eax_8) !== 0) {          // 0x427edb: test eax, eax; je 0x427ee9
            return var_4;                                // 0x427edf: mov eax, [ebp-0x4]
        }
    }
    return 5;                                            // 0x427ee9: mov eax, 5
}


// Port of sub_427ef5 — PseudoC-result/sub_427ef5.c; ghidra fcn.00427ef5.c; disasm 0x427ef5
// cdecl (s0 = CWorld*, s1 = moving object, s2 = packed current cell, s3 = packed goal cell, s4/s5 = packed
// cells forwarded to sub_428116), plain ret. Picks the next step direction (0..3) toward s3; 4 = at the goal or
// blocked, 5 = no move. Returns eax at 0x42800e/0x428060/0x42808a and ax only (word of the local array) at
// 0x42806b/0x4280f9/0x428115 (_abi.json returns_detail): the ax-only results are returned as the 16-bit value
// (upper eax bits = stale register contents, see the comments at those returns).
export function sub_427ef5(s0, s1, s2, s3, s4, s5) {
    const edi = s0;                                      // 0x427efe: mov edi, [ebp+0x8]
    let si = 0;                                          // 0x427f01: xor esi, esi (only si is used)
    const w = new Int16Array(4);                         // [ebp-0x20], [ebp-0x1e], [ebp-0x1c], [ebp-0x1a]
    // 0x427f03..0x427f0b: mov cx, word [ebp+0x14]; cmp word [ebp+0x10], cx; jne 0x427f1b
    // 0x427f0d..0x427f15: mov dx, word [ebp+0x12]; cmp dx, word [ebp+0x16]; je 0x42807f
    if (lo16s(s2) === lo16s(s3) && hi16s(s2) === hi16s(s3)) {
        return 4;                                        // 0x42807f: mov eax, 4
    }
    w[0] = 5;                                            // 0x427f1b..0x427f20: mov edx, 5; mov word [ebp-0x20], dx
    w[1] = 5;                                            // 0x427f24: mov word [ebp-0x1e], dx
    if (lo16s(s2) < lo16s(s3)) {                         // 0x427f28: cmp word [ebp+0x10], cx; jge 0x427f3c (signed)
        // 0x427f2e..0x427f35: mov ecx, esi; inc si; movsx ecx, cx; mov word [ebp+2*ecx-0x20], 2
        const i = si; si = (si + 1) & 0xffff; w[lo16s(i)] = 0x2;
    }
    if (lo16s(s2) > lo16s(s3)) {                         // 0x427f3c..0x427f44: cmp cx, word [ebp+0x14]; jle (signed)
        // 0x427f46..0x427f4d: mov ecx, esi; inc si; movsx ecx, cx; mov word [ebp+2*ecx-0x20], 0
        const i = si; si = (si + 1) & 0xffff; w[lo16s(i)] = 0x0;
    }
    if (hi16s(s2) < hi16s(s3)) {                         // 0x427f54..0x427f5c: cmp cx, word [ebp+0x16]; jge (signed)
        // 0x427f5e..0x427f6a: mov ecx, 1; mov edx, esi; inc si; movsx edx, dx; mov word [ebp+2*edx-0x20], cx
        const i = si; si = (si + 1) & 0xffff; w[lo16s(i)] = 0x1;
    }
    if (hi16s(s2) > hi16s(s3)) {                         // 0x427f6f..0x427f77: cmp cx, word [ebp+0x16]; jle (signed)
        // 0x427f79..0x427f80: mov ecx, esi; inc si; movsx ecx, cx; mov word [ebp+2*ecx-0x20], 3
        const i = si; si = (si + 1) & 0xffff; w[lo16s(i)] = 0x3;
    }
    w[2] = 0;                                            // 0x427f87..0x427f89: xor ecx, ecx; mov word [ebp-0x1c], cx
    w[3] = 0;                                            // 0x427f8d: mov word [ebp-0x1a], cx
    let bx = 0;                                          // 0x427f91: mov ebx, ecx
    if (lo16s(si) > 0) {                                 // 0x427f93: cmp si, cx; jle 0x427fce (signed)
        do {
            // 0x427f98: push [ebp+0x14] (s3; stays on the stack for sub_427cc0, _abi.md §8 0x427fb7)
            // 0x427f9b..0x427fa0: movsx ecx, bx; add ecx, ecx; push dword [ebp+ecx-0x20] (w[bx] | w[bx+1]<<16;
            // sub_427c28 reads only the low word)
            const ecx = lo16s(bx);
            // 0x427fa4..0x427fac: push [ebp+0x10]; call 0x427c28; add esp, 8
            const eax_1 = sub_427c28(s2, pack16(w[ecx], w[ecx + 1]));
            // 0x427faf..0x427fb7: push eax; push [ebp+0xc]; push edi; [ebp-0x4] = ecx; call 0x427cc0
            const eax_2 = sub_427cc0(edi, s1, eax_1, s3);
            w[2 + ecx] = eax_2;                          // 0x427fbc..0x427fbf: mov word [ebp+ecx-0x1c], ax (ecx = 2*bx)
            bx = (bx + 1) & 0xffff;                      // 0x427fc4: inc bx; 0x427fc6: add esp, 0x10
        } while (lo16s(bx) < lo16s(si));                 // 0x427fc9: cmp bx, si; jl 0x427f98 (signed)
    }
    // 0x427fce..0x427fd6: mov ax, word [ebp-0x1a]; cmp word [ebp-0x1c], ax; jge 0x427ff4 (signed)
    if (w[2] < w[3]) {
        const bx_1 = w[2];                               // 0x427fd8: mov bx, word [ebp-0x1c]
        const si_1 = w[0];                               // 0x427fdc: mov si, word [ebp-0x20]
        w[2] = w[3];                                     // 0x427fe0: mov word [ebp-0x1c], ax
        w[0] = w[1];                                     // 0x427fe4..0x427fe8: mov cx, word [ebp-0x1e]; mov word [ebp-0x20], cx
        w[3] = bx_1;                                     // 0x427fec: mov word [ebp-0x1a], bx
        w[1] = si_1;                                     // 0x427ff0: mov word [ebp-0x1e], si
    }
    // 0x427ff4: mov ax, word [ebp-0x1c]
    if (w[2] === 0x6) {                                  // 0x427ff8: cmp ax, 6; je 0x42806c
        // ---- 0x42806c ----
        // 0x42806c..0x428078: push dword [ebp-0x20] (w[0] | w[1]<<16); push [ebp+0xc]; push edi; call 0x427c58; add esp, 0xc
        if (sub_427c58(edi, s1, pack16(w[0], w[1])) !== 0) { // 0x42807b: test eax, eax; jne 0x428061
            // 0x428061: mov ax, word [ebp-0x20] — ax-only (upper eax = upper half of sub_427c58's result)
            return w[0];
        }
        return 4;                                        // 0x42807f: mov eax, 4
    }
    if (w[2] === 0) {                                    // 0x427ffe: test ax, ax; jne 0x42800f
        return 5;                                        // 0x428003: mov eax, 5
    }
    // 0x42800f..0x428017: mov ax, word [ebp-0x1a]; cmp word [ebp-0x1c], ax; je 0x42808b
    if (w[2] !== w[3]) {
        // 0x428019: test ax, ax; jne 0x428061. 0x42801e: cmp word [ebp-0x1c], 4; jge 0x428061 (signed)
        if (w[3] === 0 && w[2] < 0x4) {
            // 0x428025..0x428027: mov ecx, edi; call 0x414ba0 (al-only result)
            // 0x42802c..0x428035: movsx eax, al; mov ecx, 3; cdq; idiv ecx
            const edx = i8(sub_414ba0(edi)) % 3;
            if (edx !== 0) {                             // 0x428037: test edx, edx; je 0x428061
                // 0x42803b..0x42804d: push dword [ebp-0x20] (w[0] | w[1]<<16); push [ebp+0x14]; push [ebp+0x10];
                // push [ebp+0xc]; push edi; call 0x427df6; add esp, 0x14
                const ebx = sub_427df6(edi, s1, s2, s3, pack16(w[0], w[1])); // 0x428050: mov ebx, eax
                if (lo16s(ebx) !== 0x5) {                // 0x428052: cmp bx, 5; je 0x428061
                    return ebx;                          // 0x428058: mov eax, ebx
                }
            }
        }
        // 0x428061: mov ax, word [ebp-0x20] — ax-only (upper eax = stale: from w[3]'s load / sub_414ba0 /
        // the idiv quotient / sub_427df6's result, depending on the path)
        return w[0];
    }
    // ---- 0x42808b ----
    // 0x42808b..0x428090: mov ecx, [ebp+0xc]; mov eax, [ecx]; call [eax+0x60]
    const var_10 = s1.getPosition();                  // 0x428093: mov [ebp-0x10], eax
    // 0x428096..0x42809a: push dword [ebp-0x20] (w[0] | w[1]<<16); push eax; call 0x427c28 (no cleanup here)
    const var_18 = sub_427c28(var_10, pack16(w[0], w[1])); // 0x42809f: mov [ebp-0x18], eax
    // 0x4280a2..0x4280a8: push dword [ebp-0x1e] (w[1] | w[2]<<16); push [ebp-0x10]; call 0x427c28
    const var_14 = sub_427c28(var_10, pack16(w[1], w[2])); // 0x4280ad: mov [ebp-0x14], eax
    // 0x4280b0..0x4280b9: push [ebp-0x18]; push [ebp+0x1c]; push [ebp+0x18]; call 0x428116
    // 0x4280be: fstp dword [ebp-0xc]; 0x4280c1: add esp, 0x1c (cleans the 7 slots of the three calls)
    const var_c = toFloat32(sub_428116(s4, s5, var_18));
    // 0x4280c4..0x4280d2: push [ebp-0x14]; push [ebp+0x1c]; push [ebp+0x18]; call 0x428116; add esp, 0xc
    const st0 = sub_428116(s4, s5, var_14);
    const var_8 = toFloat32(st0);                        // 0x4280d5: fst dword [ebp-0x8] (st0 kept)
    // 0x4280d8: fld dword [ebp-0xc]; 0x4280db: fucompp (st0 = var_c vs st1 = the unrounded second result)
    const sw = fcomSW(fromDouble(var_c), st0);           // 0x4280dd..0x4280df: fnstsw ax; sahf
    // 0x4280e0: jne 0x4280fa (ZF = C3); 0x4280e2: jp 0x4280fa (PF = C2)
    if ((sw & 0x4000) !== 0 && (sw & 0x400) === 0) {
        // 0x4280e4..0x4280e8: push 2; mov ecx, edi; call 0x43b187 (does not read ecx)
        const eax_r = sub_43b187(0x2);
        // 0x4280ed: cwde; 0x4280ee: mov ax, word [ebp+2*eax-0x20] — ax-only (upper eax = sign of the cwde)
        // sub_43b187(2) is rand() % 2 (0x43b18a..0x43b196), so the index is 0 or 1.
        return w[lo16s(eax_r)];
    }
    // 0x4280fa: fld dword [ebp-0xc]; 0x4280fd: fcomp dword [ebp-0x8]; 0x428100..0x428102: fnstsw ax; sahf
    const sw_2 = fcomSW(fromDouble(var_c), fromDouble(var_8));
    if ((sw_2 & 0x400) === 0) {                          // 0x428103: jp 0x42810b
        if ((sw_2 & 0x100) !== 0) {                      // 0x428105: jb 0x428061 (CF = C0)
            // 0x428061: mov ax, word [ebp-0x20] — ax-only (upper eax = upper half of the fnstsw eax)
            return w[0];
        }
    }
    // 0x42810b: mov ax, word [ebp-0x1e] — ax-only (upper eax = upper half of the fnstsw eax)
    return w[1];
}


// Port of sub_428116 — PseudoC-result/sub_428116.c; ghidra fcn.00428116.c; disasm 0x428116
// cdecl (s0 = packed (a, b), s1 = packed (c, d), s2 = packed (e, f); all words signed), plain ret.
// Returns st0 (X87): the distance from point (e, f) to the line through (a, b) and (c, d) (|c-e| / |d-f| for
// the axis-parallel cases). Every intermediate x87 step is one X87 operation (§12a); float32 locals are
// stored with toFloat32 and reloaded exactly.
export function sub_428116(s0, s1, s2) {
    const a = lo16s(s0);                                 // word [ebp+0x8]
    const b = hi16s(s0);                                 // word [ebp+0xa]
    const c = lo16s(s1);                                 // word [ebp+0xc]
    const d = hi16s(s1);                                 // word [ebp+0xe]
    const e = lo16s(s2);                                 // word [ebp+0x10]
    const f = hi16s(s2);                                 // word [ebp+0x12]
    // 0x42811d..0x428125: mov ax, word [ebp+0xc]; cmp word [ebp+0x8], ax; jne 0x42813d
    if (a === c) {
        // 0x428127..0x42812e: movsx ecx, ax; movsx eax, word [ebp+0x10]; sub ecx, eax
        // 0x428130..0x428136: mov [ebp-0x30], ecx; fild dword [ebp-0x30]; fabs
        return abs(fromInt32((c - e) | 0));
    }
    // 0x42813d..0x428145: mov ax, word [ebp+0xe]; cmp word [ebp+0xa], ax; jne 0x42815d
    if (b === d) {
        // 0x428147..0x428156: movsx ecx, ax; movsx eax, word [ebp+0x12]; sub ecx, eax; fild; fabs
        return abs(fromInt32((d - f) | 0));
    }
    // 0x42815d..0x42816a: fild word [ebp+0xa]; fild dword (d); fsubp st(1), st  → b - d
    const t1 = sub(fromInt32(b), fromInt32(d));
    // 0x42816c..0x428179: fild word [ebp+0x8]; fild dword (c, eax = movsx c kept); fsubp st(1), st → a - c
    const t2 = sub(fromInt32(a), fromInt32(c));
    // 0x42817b: fdivp st(1), st → (b - d) / (a - c); 0x42817d: fstp dword [ebp-0x28]
    const var_28 = toFloat32(div(t1, t2));
    // 0x428180..0x428183: fld dword [ebp-0x28]; fmul dword [ebp-0x28]
    const t3 = mul(fromDouble(var_28), fromDouble(var_28));
    // 0x428186..0x428190: movsx ecx, word [ebp+0x12]; fild dword (f); fmulp st(1), st
    const t4 = mul(t3, fromInt32(f));
    // 0x428192..0x42819c: movsx edx, word [ebp+0x10]; fild dword (e); fmul dword [ebp-0x28]
    const t5 = mul(fromInt32(e), fromDouble(var_28));
    const t6 = add(t4, t5);                              // 0x42819f: faddp st(1), st
    // 0x4281a1..0x4281ae: fild word [ebp+0xe]; movsx ebx, word [ebp+0x8]; fild dword (a); fmulp st(1), st
    const t7 = mul(fromInt32(d), fromInt32(a));
    // 0x4281b0..0x4281ba: movsx ebx, word [ebp+0xa]; [ebp-0xc] = eax (c); [ebp-0x8] = edx (e); imul ebx (eax = c*b)
    const cb = Math.imul(c, b);
    // 0x4281bc..0x4281c2: mov [ebp-0x30], eax; fild dword [ebp-0x30]; fsubp st(1), st
    const t8 = sub(t7, fromInt32(cb));
    // 0x4281c4..0x4281d0: fild word [ebp+0x8]; eax = [ebp-0xc] (c); fild dword; fsubp st(1), st → a - c
    const t9 = sub(fromInt32(a), fromInt32(c));
    const t10 = div(t8, t9);                             // 0x4281d2: fdivp st(1), st
    const var_24 = toFloat32(t10);                       // 0x4281d4: fst dword [ebp-0x24] (st0 kept)
    const t11 = add(t6, t10);                            // 0x4281d7: faddp st(1), st
    // 0x4281d9..0x4281dc: fld dword [ebp-0x28]; fmul dword [ebp-0x28]
    const t12 = mul(fromDouble(var_28), fromDouble(var_28));
    const t13 = add(t12, fromInt32(1));                  // 0x4281df..0x4281e1: fld1; faddp st(1), st
    const t14 = div(t11, t13);                           // 0x4281e3: fdivp st(1), st
    const var_1c = toFloat32(t14);                       // 0x4281e5: fst dword [ebp-0x1c] (st0 kept)
    const t15 = sub(t14, fromDouble(var_24));            // 0x4281e8: fsub dword [ebp-0x24]
    const t16 = div(t15, fromDouble(var_28));            // 0x4281eb: fdiv dword [ebp-0x28]
    const var_20 = toFloat32(t16);                       // 0x4281ee: fstp dword [ebp-0x20]
    // 0x4281f1..0x4281f6: push 0x40000000; push 0 → second pow argument = 2.0 (double)
    // 0x4281f8..0x428201: eax = [ebp-0x8] (e); fild dword; fsub dword [ebp-0x20]
    // 0x428204..0x428207: sub esp, 8; fstp qword [esp]; 0x42820b: [ebp-0x4] = ecx (f)
    const x1 = toDouble(sub(fromInt32(e), fromDouble(var_20)));
    const st0_1 = sub_469fd4(x1, 2.0);                   // 0x42820e: call 0x469fd4 (pow, X87 result)
    // 0x428213..0x428218: push 0x40000000; push 0 → 2.0
    // 0x42821a..0x428223: eax = [ebp-0x4] (f); fild dword; fsub dword [ebp-0x1c]
    // 0x428226..0x428229: sub esp, 8; fstp qword [esp]
    const x2 = toDouble(sub(fromInt32(f), fromDouble(var_1c)));
    // 0x42822d: fstp tbyte [ebp-0x18] (first pow result kept as the X87 value)
    const var_18 = st0_1;
    const st0_2 = sub_469fd4(x2, 2.0);                   // 0x428230: call 0x469fd4
    // 0x428235: fld tbyte [ebp-0x18] → st0 = var_18, st1 = st0_2; 0x428238: faddp st(1), st
    // 0x42823a: fsqrt; 0x42823c: add esp, 0x20
    return sqrt(add(st0_2, var_18));
}


// Port of sub_428686 — PseudoC-result/sub_428686.c; ghidra fcn.00428686.c (absent); disasm 0x428686
// Not a function: _abi.json "fragment_of": ["sub_428500"] (reached only by jumps / the jump table inside
// sub_428500). Its code belongs to sub_428500's port; kept as a throwing stub (not an entry point).
export const sub_428686 = unported('sub_428686'); // fragment of sub_428500, not an entry point


// Port of sub_4298b0 — PseudoC-result/sub_4298b0.c; ghidra fcn.004298b0.c; disasm 0x4298b0
// __thiscall (ecx = this, a CCommandEx-derived object; field_0x54 is a CPtr), ret 4: s0 = out CPtr.
// *out = this->field_0x54; returns out.
export function sub_4298b0(ecx, s0) {
    const var_4 = ecx;                                   // 0x4298b4: mov [ebp-0x4], ecx
    const eax = var_4.field_0x54.field_0x0;              // 0x4298b7..0x4298ba: mov eax, [eax+0x54] (CPtr dword)
    s0.field_0x0 = eax >>> 0;                            // 0x4298bd..0x4298c0: mov ecx, [ebp+0x8]; mov [ecx], eax (u32)
    return s0;                                           // 0x4298c2: mov eax, ecx
}


// Port of sub_4298d0 — PseudoC-result/sub_4298d0.c; ghidra fcn.004298d0.c; disasm 0x4298d0
// No params; returns sub_416790()'s eax.
export function sub_4298d0() {
    return sub_416790();                                 // 0x4298d3: call 0x416790; eax passed through
}


// Port of sub_429b50 — PseudoC-result/sub_429b50.c; ghidra fcn.00429b50.c; disasm 0x429b50
// cdecl (s0, s1), plain ret. Returns 1 if s0 > s1 (unsigned), else 0.
export function sub_429b50(s0, s1) {
    // 0x429b53..0x429b5e: mov eax, [ebp+0x8]; cmp eax, [ebp+0xc]; mov eax, 1; ja 0x429b62
    if (ugt(s0, s1)) {
        return 1;
    }
    return 0;                                            // 0x429b60: xor eax, eax
}


// Port of sub_42fc20 — PseudoC-result/sub_42fc20.c; ghidra fcn.0042fc20.c; disasm 0x42fc20
// No params; returns sub_402cd0()'s eax.
export function sub_42fc20() {
    return sub_402cd0();                                 // 0x42fc23: call 0x402cd0; eax passed through
}


// Port of sub_42fd50 — PseudoC-result/sub_42fd50.c; ghidra fcn.0042fd50.c (absent); disasm 0x42fd50
// No params. Factory entry 0 of the table 0x485858 (+4 code pointer 0x42fd50 in the file): new CResidentialBuilding.
export function sub_42fd50() {
    // 0x42fd54..0x42fd5b: push 0x48; call 0x46a378 (operator new); add esp, 4
    let ebx = sub_46a378(0x48);                          // 0x42fd5e: mov ebx, eax
    if (ebx) {                                           // 0x42fd60: test ebx, ebx; je 0x42fd6d
        zeroInit(ebx, 'CResidentialBuilding');           // decision X2 (ctor sub_430200 = CResidentialBuilding, size 0x48)
        ebx = sub_430200(ebx);                           // 0x42fd64..0x42fd6b: mov ecx, ebx; call 0x430200; mov ebx, eax
    }
    return ebx;                                          // 0x42fd6d: mov eax, ebx
}


// Port of sub_42fd72 — PseudoC-result/sub_42fd72.c; ghidra fcn.0042fd72.c (absent); disasm 0x42fd72
// No params. Factory entry 1 of the table 0x485858 (+4 code pointer 0x42fd72 in the file): new CRoad.
export function sub_42fd72() {
    // 0x42fd76..0x42fd7d: push 0x44; call 0x46a378 (operator new); add esp, 4
    let ebx = sub_46a378(0x44);                          // 0x42fd80: mov ebx, eax
    if (ebx) {                                           // 0x42fd82: test ebx, ebx; je 0x42fd8f
        zeroInit(ebx, 'CRoad');                          // decision X2 (ctor sub_430260 = CRoad, size 0x44)
        ebx = sub_430260(ebx);                           // 0x42fd86..0x42fd8d: mov ecx, ebx; call 0x430260; mov ebx, eax
    }
    return ebx;                                          // 0x42fd8f: mov eax, ebx
}


// Port of sub_42fd94 — PseudoC-result/sub_42fd94.c; ghidra fcn.0042fd94.c (absent); disasm 0x42fd94
// No params. Factory entry 2 of the table 0x485858 (+4 code pointer 0x42fd94 in the file): new CEmptyLot.
export function sub_42fd94() {
    // 0x42fd98..0x42fd9f: push 0x44; call 0x46a378 (operator new); add esp, 4
    let ebx = sub_46a378(0x44);                          // 0x42fda2: mov ebx, eax
    if (ebx) {                                           // 0x42fda4: test ebx, ebx; je 0x42fdb1
        zeroInit(ebx, 'CEmptyLot');                      // decision X2 (ctor sub_430280 = CEmptyLot, size 0x44)
        ebx = sub_430280(ebx);                           // 0x42fda8..0x42fdaf: mov ecx, ebx; call 0x430280; mov ebx, eax
    }
    return ebx;                                          // 0x42fdb1: mov eax, ebx
}


// Port of sub_42fdb6 — PseudoC-result/sub_42fdb6.c; ghidra fcn.0042fdb6.c; disasm 0x42fdb6
// cdecl (s0 = char* tag), plain ret. Looks s0 up in the {char* tag; code ptr} table 0x485858 (G.data_485858,
// _globals.md: tags patched by sub_4301d6, terminator {0,0}) with strcmp and calls the matching factory
// (no arguments); returns its eax, or 0 if no tag matches.
export function sub_42fdb6(s0) {
    const esi = s0;                                      // 0x42fdbb: mov esi, [ebp+0x8]
    let bx = 0;                                          // 0x42fdbe: xor ebx, ebx (only bx is used)
    // 0x42fdc0: cmp dword [0x485858], ebx; je 0x42fdf9
    if (G.data_485858[0].field_0x0 !== 0) {
        // 0x42fdc8..0x42fdd4: push esi; push dword [0x485858]; call 0x4691c0 (strcmp); add esp, 8
        if (sub_4691c0(G.data_485858[0].field_0x0, esi) !== 0) { // 0x42fdd7: test eax, eax; je 0x42fdf9
            for (;;) {
                bx = (bx + 1) & 0xffff;                  // 0x42fddb: inc bx
                // 0x42fddd..0x42fde0: movsx ecx, bx; mov ecx, [8*ecx + 0x485858]
                const ecx = G.data_485858[lo16s(bx)].field_0x0;
                if (ecx === 0) {                         // 0x42fde7: test ecx, ecx; je 0x42fdf9
                    break;
                }
                // 0x42fdeb..0x42fdf2: push esi; push ecx; call 0x4691c0; add esp, 8
                if (sub_4691c0(ecx, esi) === 0) {        // 0x42fdf5: test eax, eax; jne 0x42fddb
                    break;
                }
            }
        }
    }
    // 0x42fdf9..0x42fdfc: movsx eax, bx; cmp dword [8*eax + 0x485858], 0; jne 0x42fe0c
    if (G.data_485858[lo16s(bx)].field_0x0 === 0) {
        return 0;                                        // 0x42fe06: xor eax, eax
    }
    // 0x42fe0c..0x42fe0f: movsx eax, bx; call dword [8*eax + 0x48585c] (code pointer, no arguments)
    return callAddr(G.data_485858[lo16s(bx)].field_0x4);
}


// Port of sub_42fe20 — PseudoC-result/sub_42fe20.c; ghidra fcn.0042fe20.c; disasm 0x42fe20
// cdecl (s0 = object type id, read as byte), plain ret. Object factory (World\OBJCREAT.CPP): allocates and
// constructs the control/command class for the id via the jump table 0x485890 (50 entries, index id-1, read
// from the image). Unknown ids hit __assert("0", "World\\OBJCREAT.CPP", 0x103). The jump-table cases
// (fragments sub_42fe3f, sub_42fe62, sub_42fe82, sub_42fea2, sub_42fec2, sub_42fee2, sub_42ff02, sub_42ff22
// and the further unnamed ones up to 0x43019f) are ported inline below.
export function sub_42fe20(s0) {
    let esi = 0;                                         // 0x42fe25: xor esi, esi
    // 0x42fe27..0x42fe2c: xor ebx, ebx; mov bl, byte [ebp+0x8]; sub ebx, 1
    const ebx = ((s0 & 0xff) - 1) | 0;
    // 0x42fe2f..0x42fe32: cmp ebx, 0x31; ja 0x4301bc (unsigned); 0x42fe38: jmp dword [4*ebx + 0x485890]
    const target = ugt(ebx, 0x31) ? 0x4301bc : ro_u32(0x485890 + Math.imul(ebx, 4));
    let p;
    switch (target) {
        case 0x42fe3f:                                   // ---- 0x42fe3f (fragment sub_42fe3f), id 1 ----
            // 0x42fe3f..0x42fe49: push 0x7878; call 0x46a378; add esp, 4; 0x42fe4c: mov ebx, eax
            p = sub_46a378(0x7878);
            if (p) {                                     // 0x42fe4e: test ebx, ebx; je 0x42fe5b
                zeroInit(p, 'CControl_Id01');            // decision X2 (ctor sub_403cf0 = CControl_Id01)
                p = sub_403cf0(p);                       // 0x42fe52..0x42fe59: mov ecx, ebx; call 0x403cf0; mov ebx, eax
            }
            esi = p;                                     // 0x42fe5b: mov esi, ebx; 0x42fe5d: jmp 0x4301d0
            break;
        case 0x42fe62:                                   // ---- 0x42fe62 (fragment sub_42fe62), id 2 ----
            p = sub_46a378(0x78);                        // 0x42fe62..0x42fe6c: push 0x78; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42fe6e: test ebx, ebx; je 0x42fe7b
                zeroInit(p, 'CControl_Id02');            // decision X2 (ctor sub_404326 = CControl_Id02)
                p = sub_404326(p);                       // 0x42fe72..0x42fe79: mov ecx, ebx; call 0x404326; mov ebx, eax
            }
            esi = p;                                     // 0x42fe7b: mov esi, ebx; 0x42fe7d: jmp 0x4301d0
            break;
        case 0x42fe82:                                   // ---- 0x42fe82 (fragment sub_42fe82), id 3 ----
            p = sub_46a378(0x10);                        // 0x42fe82..0x42fe8c: push 0x10; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42fe8e: test ebx, ebx; je 0x42fe9b
                zeroInit(p, 'CControl_Id03');            // decision X2 (ctor sub_404660 = CControl_Id03)
                p = sub_404660(p);                       // 0x42fe92..0x42fe99: mov ecx, ebx; call 0x404660; mov ebx, eax
            }
            esi = p;                                     // 0x42fe9b: mov esi, ebx; 0x42fe9d: jmp 0x4301d0
            break;
        case 0x42fea2:                                   // ---- 0x42fea2 (fragment sub_42fea2), id 4 ----
            p = sub_46a378(0x14);                        // 0x42fea2..0x42feac: push 0x14; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42feae: test ebx, ebx; je 0x42febb
                zeroInit(p, 'CControl_Id04');            // decision X2 (ctor sub_404700 = CControl_Id04)
                p = sub_404700(p);                       // 0x42feb2..0x42feb9: mov ecx, ebx; call 0x404700; mov ebx, eax
            }
            esi = p;                                     // 0x42febb: mov esi, ebx; 0x42febd: jmp 0x4301d0
            break;
        case 0x42fec2:                                   // ---- 0x42fec2 (fragment sub_42fec2), id 5 ----
            p = sub_46a378(0x14);                        // 0x42fec2..0x42fecc: push 0x14; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42fece: test ebx, ebx; je 0x42fedb
                zeroInit(p, 'CControl_Id05');            // decision X2 (ctor sub_4047c0 = CControl_Id05)
                p = sub_4047c0(p);                       // 0x42fed2..0x42fed9: mov ecx, ebx; call 0x4047c0; mov ebx, eax
            }
            esi = p;                                     // 0x42fedb: mov esi, ebx; 0x42fedd: jmp 0x4301d0
            break;
        case 0x42fee2:                                   // ---- 0x42fee2 (fragment sub_42fee2), id 6 ----
            p = sub_46a378(0x18);                        // 0x42fee2..0x42feec: push 0x18; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42feee: test ebx, ebx; je 0x42fefb
                zeroInit(p, 'CControl_Id06');            // decision X2 (ctor sub_404890 = CControl_Id06)
                p = sub_404890(p);                       // 0x42fef2..0x42fef9: mov ecx, ebx; call 0x404890; mov ebx, eax
            }
            esi = p;                                     // 0x42fefb: mov esi, ebx; 0x42fefd: jmp 0x4301d0
            break;
        case 0x42ff02:                                   // ---- 0x42ff02 (fragment sub_42ff02), id 7 ----
            p = sub_46a378(0x18);                        // 0x42ff02..0x42ff0c: push 0x18; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42ff0e: test ebx, ebx; je 0x42ff1b
                zeroInit(p, 'CControl_Id07');            // decision X2 (ctor sub_4049b0 = CControl_Id07)
                p = sub_4049b0(p);                       // 0x42ff12..0x42ff19: mov ecx, ebx; call 0x4049b0; mov ebx, eax
            }
            esi = p;                                     // 0x42ff1b: mov esi, ebx; 0x42ff1d: jmp 0x4301d0
            break;
        case 0x42ff22:                                   // ---- 0x42ff22 (fragment sub_42ff22), id 19 ----
            p = sub_46a378(0x18);                        // 0x42ff22..0x42ff2c: push 0x18; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42ff2e: test ebx, ebx; je 0x42ff3b
                zeroInit(p, 'CControl_Id19');            // decision X2 (ctor sub_4302a0 = CControl_Id19)
                p = sub_4302a0(p);                       // 0x42ff32..0x42ff39: mov ecx, ebx; call 0x4302a0; mov ebx, eax
            }
            esi = p;                                     // 0x42ff3b: mov esi, ebx; 0x42ff3d: jmp 0x4301d0
            break;
        case 0x42ff42:                                   // ---- 0x42ff42, id 20 ----
            p = sub_46a378(0x28);                        // 0x42ff42..0x42ff4c: push 0x28; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42ff4e: test ebx, ebx; je 0x42ff5b
                zeroInit(p, 'CCommand_Id20');            // decision X2 (ctor sub_4302c0 = CCommand_Id20)
                p = sub_4302c0(p);                       // 0x42ff52..0x42ff59: mov ecx, ebx; call 0x4302c0; mov ebx, eax
            }
            esi = p;                                     // 0x42ff5b: mov esi, ebx; 0x42ff5d: jmp 0x4301d0
            break;
        case 0x42ff62:                                   // ---- 0x42ff62, id 21 ----
            p = sub_46a378(0x38);                        // 0x42ff62..0x42ff6c: push 0x38; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42ff6e: test ebx, ebx; je 0x42ff7b
                zeroInit(p, 'CCommand_Id21');            // decision X2 (ctor sub_4302e0 = CCommand_Id21)
                p = sub_4302e0(p);                       // 0x42ff72..0x42ff79: mov ecx, ebx; call 0x4302e0; mov ebx, eax
            }
            esi = p;                                     // 0x42ff7b: mov esi, ebx; 0x42ff7d: jmp 0x4301d0
            break;
        case 0x42ff82:                                   // ---- 0x42ff82, id 22 ----
            p = sub_46a378(0x38);                        // 0x42ff82..0x42ff8c: push 0x38; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42ff8e: test ebx, ebx; je 0x42ff9b
                zeroInit(p, 'CCommand_Id22');            // decision X2 (ctor sub_430310 = CCommand_Id22)
                p = sub_430310(p);                       // 0x42ff92..0x42ff99: mov ecx, ebx; call 0x430310; mov ebx, eax
            }
            esi = p;                                     // 0x42ff9b: mov esi, ebx; 0x42ff9d: jmp 0x4301d0
            break;
        case 0x42ffa2:                                   // ---- 0x42ffa2, id 23 ----
            p = sub_46a378(0x60);                        // 0x42ffa2..0x42ffac: push 0x60; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42ffae: test ebx, ebx; je 0x42ffbb
                zeroInit(p, 'CCommand_Id23');            // decision X2 (ctor sub_429ae0 = CCommand_Id23)
                p = sub_429ae0(p);                       // 0x42ffb2..0x42ffb9: mov ecx, ebx; call 0x429ae0; mov ebx, eax
            }
            esi = p;                                     // 0x42ffbb: mov esi, ebx; 0x42ffbd: jmp 0x4301d0
            break;
        case 0x42ffc2:                                   // ---- 0x42ffc2, id 24 ----
            p = sub_46a378(0x28);                        // 0x42ffc2..0x42ffcc: push 0x28; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42ffce: test ebx, ebx; je 0x42ffdb
                zeroInit(p, 'CCommand_Id24');            // decision X2 (ctor sub_430340 = CCommand_Id24)
                p = sub_430340(p);                       // 0x42ffd2..0x42ffd9: mov ecx, ebx; call 0x430340; mov ebx, eax
            }
            esi = p;                                     // 0x42ffdb: mov esi, ebx; 0x42ffdd: jmp 0x4301d0
            break;
        case 0x42ffe2:                                   // ---- 0x42ffe2, id 26 ----
            p = sub_46a378(0x28);                        // 0x42ffe2..0x42ffec: push 0x28; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x42ffee: test ebx, ebx; je 0x42fffb
                zeroInit(p, 'CCommand_Id26');            // decision X2 (ctor sub_430360 = CCommand_Id26)
                p = sub_430360(p);                       // 0x42fff2..0x42fff9: mov ecx, ebx; call 0x430360; mov ebx, eax
            }
            esi = p;                                     // 0x42fffb: mov esi, ebx; 0x42fffd: jmp 0x4301d0
            break;
        case 0x430002:                                   // ---- 0x430002, id 27 ----
            p = sub_46a378(0x28);                        // 0x430002..0x43000c: push 0x28; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x43000e: test ebx, ebx; je 0x43001b
                zeroInit(p, 'CCommand_Id27');            // decision X2 (ctor sub_430380 = CCommand_Id27)
                p = sub_430380(p);                       // 0x430012..0x430019: mov ecx, ebx; call 0x430380; mov ebx, eax
            }
            esi = p;                                     // 0x43001b: mov esi, ebx; 0x43001d: jmp 0x4301d0
            break;
        case 0x430022:                                   // ---- 0x430022, id 30 ----
            p = sub_46a378(0x30);                        // 0x430022..0x43002c: push 0x30; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x43002e: test ebx, ebx; je 0x43003b
                zeroInit(p, 'CCommand_Id30');            // decision X2 (ctor sub_4303a0 = CCommand_Id30)
                p = sub_4303a0(p);                       // 0x430032..0x430039: mov ecx, ebx; call 0x4303a0; mov ebx, eax
            }
            esi = p;                                     // 0x43003b: mov esi, ebx; 0x43003d: jmp 0x4301d0
            break;
        case 0x430042:                                   // ---- 0x430042, id 31 ----
            p = sub_46a378(0x8c);                        // 0x430042..0x43004f: push 0x8c; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x430051: test ebx, ebx; je 0x43005e
                zeroInit(p, 'CControl_Id31');            // decision X2 (ctor sub_403de5 = CControl_Id31)
                p = sub_403de5(p);                       // 0x430055..0x43005c: mov ecx, ebx; call 0x403de5; mov ebx, eax
            }
            esi = p;                                     // 0x43005e: mov esi, ebx; 0x430060: jmp 0x4301d0
            break;
        case 0x430065:                                   // ---- 0x430065, id 32 ----
            p = sub_46a378(0x8c);                        // 0x430065..0x430072: push 0x8c; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x430074: test ebx, ebx; je 0x430081
                zeroInit(p, 'CControl_Id32');            // decision X2 (ctor sub_403f72 = CControl_Id32)
                p = sub_403f72(p);                       // 0x430078..0x43007f: mov ecx, ebx; call 0x403f72; mov ebx, eax
            }
            esi = p;                                     // 0x430081: mov esi, ebx; 0x430083: jmp 0x4301d0
            break;
        case 0x430088:                                   // ---- 0x430088, id 33 ----
            p = sub_46a378(0x6c);                        // 0x430088..0x430092: push 0x6c; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x430094: test ebx, ebx; je 0x4300a1
                zeroInit(p, 'CCommand_Id33');            // decision X2 (ctor sub_4303d0 = CCommand_Id33)
                p = sub_4303d0(p);                       // 0x430098..0x43009f: mov ecx, ebx; call 0x4303d0; mov ebx, eax
            }
            esi = p;                                     // 0x4300a1: mov esi, ebx; 0x4300a3: jmp 0x4301d0
            break;
        case 0x4300a8:                                   // ---- 0x4300a8, id 34 ----
            p = sub_46a378(0x64);                        // 0x4300a8..0x4300b2: push 0x64; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x4300b4: test ebx, ebx; je 0x4300c1
                zeroInit(p, 'CCommand_Id34');            // decision X2 (ctor sub_428bf3 = CCommand_Id34)
                p = sub_428bf3(p);                       // 0x4300b8..0x4300bf: mov ecx, ebx; call 0x428bf3; mov ebx, eax
            }
            esi = p;                                     // 0x4300c1: mov esi, ebx; 0x4300c3: jmp 0x4301d0
            break;
        case 0x4300c8:                                   // ---- 0x4300c8, id 36 ----
            p = sub_46a378(0x28);                        // 0x4300c8..0x4300d2: push 0x28; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x4300d4: test ebx, ebx; je 0x4300e1
                zeroInit(p, 'CCommand_Id36');            // decision X2 (ctor sub_4303f0 = CCommand_Id36)
                p = sub_4303f0(p);                       // 0x4300d8..0x4300df: mov ecx, ebx; call 0x4303f0; mov ebx, eax
            }
            esi = p;                                     // 0x4300e1: mov esi, ebx; 0x4300e3: jmp 0x4301d0
            break;
        case 0x4300e8:                                   // ---- 0x4300e8, id 37 ----
            p = sub_46a378(0x28);                        // 0x4300e8..0x4300f2: push 0x28; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x4300f4: test ebx, ebx; je 0x430101
                zeroInit(p, 'CCommand_Id37');            // decision X2 (ctor sub_430410 = CCommand_Id37)
                p = sub_430410(p);                       // 0x4300f8..0x4300ff: mov ecx, ebx; call 0x430410; mov ebx, eax
            }
            esi = p;                                     // 0x430101: mov esi, ebx; 0x430103: jmp 0x4301d0
            break;
        case 0x430108:                                   // ---- 0x430108, id 38 ----
            p = sub_46a378(0x60);                        // 0x430108..0x430112: push 0x60; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x430114: test ebx, ebx; je 0x430121
                zeroInit(p, 'CCommand_Id38');            // decision X2 (ctor sub_430430 = CCommand_Id38)
                p = sub_430430(p);                       // 0x430118..0x43011f: mov ecx, ebx; call 0x430430; mov ebx, eax
            }
            esi = p;                                     // 0x430121: mov esi, ebx; 0x430123: jmp 0x4301d0
            break;
        case 0x430128:                                   // ---- 0x430128, id 39 ----
            p = sub_46a378(0x68);                        // 0x430128..0x430132: push 0x68; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x430134: test ebx, ebx; je 0x430141
                zeroInit(p, 'CCommand_Id39');            // decision X2 (ctor sub_430450 = CCommand_Id39)
                p = sub_430450(p);                       // 0x430138..0x43013f: mov ecx, ebx; call 0x430450; mov ebx, eax
            }
            esi = p;                                     // 0x430141: mov esi, ebx; 0x430143: jmp 0x4301d0
            break;
        case 0x430148:                                   // ---- 0x430148, id 40 ----
            p = sub_46a378(0x60);                        // 0x430148..0x430152: push 0x60; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x430154: test ebx, ebx; je 0x430161
                zeroInit(p, 'CCommand_Id40');            // decision X2 (ctor sub_430470 = CCommand_Id40)
                p = sub_430470(p);                       // 0x430158..0x43015f: mov ecx, ebx; call 0x430470; mov ebx, eax
            }
            esi = p;                                     // 0x430161: mov esi, ebx; 0x430163: jmp 0x4301d0
            break;
        case 0x430165:                                   // ---- 0x430165, id 41 ----
            p = sub_46a378(0x28);                        // 0x430165..0x43016f: push 0x28; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x430171: test ebx, ebx; je 0x43017e
                zeroInit(p, 'CCommand_Id41');            // decision X2 (ctor sub_430490 = CCommand_Id41)
                p = sub_430490(p);                       // 0x430175..0x43017c: mov ecx, ebx; call 0x430490; mov ebx, eax
            }
            esi = p;                                     // 0x43017e: mov esi, ebx; 0x430180: jmp 0x4301d0
            break;
        case 0x430182:                                   // ---- 0x430182, id 42 ----
            p = sub_46a378(0x28);                        // 0x430182..0x43018c: push 0x28; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x43018e: test ebx, ebx; je 0x43019b
                zeroInit(p, 'CCommand_Id42');            // decision X2 (ctor sub_4304b0 = CCommand_Id42)
                p = sub_4304b0(p);                       // 0x430192..0x430199: mov ecx, ebx; call 0x4304b0; mov ebx, eax
            }
            esi = p;                                     // 0x43019b: mov esi, ebx; 0x43019d: jmp 0x4301d0
            break;
        case 0x43019f:                                   // ---- 0x43019f, id 50 ----
            p = sub_46a378(0x10);                        // 0x43019f..0x4301a9: push 0x10; call 0x46a378; mov ebx, eax
            if (p) {                                     // 0x4301ab: test ebx, ebx; je 0x4301b8
                zeroInit(p, 'CControl_Id50');            // decision X2 (ctor sub_404a80 = CControl_Id50)
                p = sub_404a80(p);                       // 0x4301af..0x4301b6: mov ecx, ebx; call 0x404a80; mov ebx, eax
            }
            esi = p;                                     // 0x4301b8: mov esi, ebx; 0x4301ba: jmp 0x4301d0
            break;
        case 0x4301bc:                                   // ---- 0x4301bc: default (ids 8..18, 25, 28, 29, 35, 43..49, other) ----
            // 0x4301bc..0x4301cb: push 0x103; push 0x48587a ("World\\OBJCREAT.CPP"); push 0x485878 ("0");
            // call 0x46afe8 (__assert, noreturn: throws HostExit, §12e)
            sub_46afe8(0x485878, 0x48587a, 0x103);
            break;                                       // falls through to 0x4301d0 (never reached)
        default:
            throw new Error('sub_42fe20: unexpected jump target in table 0x485890');
    }
    return esi;                                          // 0x4301d0: mov eax, esi
}


// Port of sub_42fe3f — PseudoC-result/sub_42fe3f.c; ghidra fcn.0042fe3f.c (absent); disasm 0x42fe3f
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 0 of the jump table at 0x485890 (id 1).
// Its code is ported inline in sub_42fe20.
export const sub_42fe3f = unported('sub_42fe3f'); // fragment of sub_42fe20 (jump-table case 0), not an entry point


// Port of sub_42fe62 — PseudoC-result/sub_42fe62.c; ghidra fcn.0042fe62.c (absent); disasm 0x42fe62
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 1 of the jump table at 0x485890 (id 2).
export const sub_42fe62 = unported('sub_42fe62'); // fragment of sub_42fe20 (jump-table case 1), not an entry point


// Port of sub_42fe82 — PseudoC-result/sub_42fe82.c; ghidra fcn.0042fe82.c (absent); disasm 0x42fe82
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 2 of the jump table at 0x485890 (id 3).
export const sub_42fe82 = unported('sub_42fe82'); // fragment of sub_42fe20 (jump-table case 2), not an entry point


// Port of sub_42fea2 — PseudoC-result/sub_42fea2.c; ghidra fcn.0042fea2.c (absent); disasm 0x42fea2
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 3 of the jump table at 0x485890 (id 4).
export const sub_42fea2 = unported('sub_42fea2'); // fragment of sub_42fe20 (jump-table case 3), not an entry point


// Port of sub_42fec2 — PseudoC-result/sub_42fec2.c; ghidra fcn.0042fec2.c (absent); disasm 0x42fec2
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 4 of the jump table at 0x485890 (id 5).
export const sub_42fec2 = unported('sub_42fec2'); // fragment of sub_42fe20 (jump-table case 4), not an entry point


// Port of sub_42fee2 — PseudoC-result/sub_42fee2.c; ghidra fcn.0042fee2.c (absent); disasm 0x42fee2
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 5 of the jump table at 0x485890 (id 6).
export const sub_42fee2 = unported('sub_42fee2'); // fragment of sub_42fe20 (jump-table case 5), not an entry point


// Port of sub_42ff02 — PseudoC-result/sub_42ff02.c; ghidra fcn.0042ff02.c (absent); disasm 0x42ff02
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 6 of the jump table at 0x485890 (id 7).
export const sub_42ff02 = unported('sub_42ff02'); // fragment of sub_42fe20 (jump-table case 6), not an entry point


// Port of sub_42ff22 — PseudoC-result/sub_42ff22.c; ghidra fcn.0042ff22.c (absent); disasm 0x42ff22
// Not a function: _abi.json "fragment_of": ["sub_42fe20"]; entry 18 of the jump table at 0x485890 (id 19).
export const sub_42ff22 = unported('sub_42ff22'); // fragment of sub_42fe20 (jump-table case 18), not an entry point
