// free_4565be.js — free functions (no owning class per _owners_final.json), batch B_4565be.
// Strict port of: sub_4565be, sub_456d98.
//
// Representations used in this file (_conventions.md §12):
//  - The byte grids are the buffers the caller passes. sub_447870 @0x4478ea: `mov ecx, 0x4e3058; push ecx`
//    → G.data_4e3058, a Uint8Array (_globals.md 0x4e3058, uint8[31*31] scratch grid). sub_4565be writes the
//    7x7 window (row stride 7, bytes 0x0..0x30) at its start; sub_456d98 combines it into the caller's grid
//    (sub_447870's arg2: G.data_4a0fa4 / G.data_4a14b4 / CCharacter field_0xe4 — byte buffers).
//  - The 16-bit registers ax/bx/dx and the stack locals are JS numbers holding the sign-extended low word
//    (lo16s). Dword locals [ebp-N] that receive a full register (`mov dword [ebp-N], edx`) carry a stale upper
//    half in the original; every read-back uses only the low word (`mov eax,[ebp-N]` followed by a 16-bit use),
//    so only the low word is modelled.
//  - [ebp-0x24] (lo word var_24, hi word var_22) is the packed (x, y) slot pushed as one dword (§7a pack16).
// Helper (not an original function): one unrolled cell probe of sub_4565be. Every probe in the original is
// the same 20-instruction sequence (first one: 0x4565fe..0x456633):
//   push dword [ebp-0x24]; mov ecx, esi; call sub_43bfb0; test eax, eax; je L0
//   push dword [ebp-0x24]; mov ecx, esi; call sub_43ab00; push eax; mov ecx, esi; mov eax,[ecx]; call [eax+0x4]
//   mov ecx, eax; mov eax,[eax]; call [eax+0x168]; test eax, eax; jne L1
//   L0: xor eax, eax; jmp L2;  L1: mov eax, 0x1;  L2:
// <imports>
import { hi16s, lo16s, pack16 } from "../runtime/mem.js";
import { sub_43ab00, sub_43bfb0 } from "./classes.ts";
// </imports>

function cellTest_4565be(world, xy) {
    if (sub_43bfb0(world, xy) === 0) {            // call 0x43bfb0 (CWorld, ret 4); test eax, eax; je L0
        return 0;                                 // L0: xor eax, eax
    }
    const idx = sub_43ab00(world, xy);            // call 0x43ab00 (CWorld, ret 4)
    const cell = world.getObjectById(idx);   // push eax; mov ecx, esi; call [vt+0x4] (CWorld vt 0x48d2f0+0x4 = sub_43ab22)
    if (cell.isSeeThrough() !== 0) {         // mov ecx, eax; call [vt+0x168]; test eax, eax; jne L1
        return 1;                                 // L1: mov eax, 0x1
    }
    return 0;                                     // xor eax, eax
}

// Port of sub_4565be — PseudoC-result/sub_4565be.c; ghidra fcn.004565be.c; disasm 0x4565be..0x456d97
// cdecl (caller cleans: sub_447870 0x447902 add esp, 0x14 covers this call's 3 slots + the next call's 2).
// s0 = CWorld* (esi, 0x4565c5), s1 = byte grid (edi, 0x4565c8), s2 = packed (x = [ebp+0x10], y = [ebp+0x12]).
// Fully unrolled in the original: 25 cell probes (x-2..x+2 by y-2..y+2) + 24 constant-zero border cells
// = 49 bytes (7x7, stride 7). Returns eax = the result of the last probe (0x456d70), unchanged by the
// trailing zero stores (0x456d73..0x456d8f store the immediate 0x0, not al).
export function sub_4565be(s0, s1, s2) {
    // 0x4565be: enter 0x24, 0; push ebx/esi/edi; 0x4565c5: esi = s0; 0x4565c8: edi = s1
    let eax = 0, ax = 0, bx = 0, dx = 0;
    let var_24 = 0, var_22 = 0;                   // [ebp-0x24] lo / [ebp-0x22] hi (packed coordinate slot)
    let var_20 = 0, var_18 = 0, var_14 = 0, var_10 = 0, var_c = 0, var_8 = 0, var_4 = 0; // dword locals [ebp-N] (low word only)
    eax = 0;                                  // 0x4565cb: xor eax, eax
    s1[0x0] = eax;                          // 0x4565cd..0x4565cf: mov ecx, edi; mov byte [ecx+0x0], al
    s1[0x7] = eax;                          // 0x4565d1: mov byte [ecx+0x7], al
    s1[0xe] = eax;                          // 0x4565d4: mov byte [ecx+0xe], al
    s1[0x15] = eax;                         // 0x4565d7: mov byte [ecx+0x15], al
    s1[0x1c] = eax;                         // 0x4565da: mov byte [ecx+0x1c], al
    s1[0x23] = eax;                         // 0x4565dd: mov byte [ecx+0x23], al
    s1[0x2a] = eax;                         // 0x4565e0: mov byte [ecx+0x2a], al
    s1[0x1] = eax;                          // 0x4565e3: mov byte [ecx+0x1], al
    dx = lo16s(s2);                         // 0x4565e6: mov dx, word [ebp+0x10]
    dx = lo16s(dx + -2);                    // 0x4565ea: add dx, -0x2
    var_24 = dx;                            // 0x4565ee: mov word ptr [ebp - 0x24], dx
    bx = hi16s(s2);                         // 0x4565f2: mov bx, word [ebp+0x12]
    bx = lo16s(bx + -2);                    // 0x4565f6: add bx, -0x2
    var_22 = bx;                            // 0x4565fa: mov word ptr [ebp - 0x22], bx
    var_20 = dx;                            // 0x456603: mov dword ptr [ebp - 0x20], edx (only the low word is ever read back)
    // 0x4565fe..0x456633: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x8] = eax;                          // 0x456638..0x45663a: mov ecx, edi; mov byte [ecx+0x8], al
    ax = var_20;                            // 0x45663d: mov eax, dword ptr [ebp - 0x20] (low word used)
    var_24 = ax;                            // 0x456640: mov word ptr [ebp - 0x24], ax
    dx = hi16s(s2);                         // 0x456644: mov dx, word [ebp+0x12]
    dx = lo16s(dx + -1);                    // 0x456648: dec dx
    var_22 = dx;                            // 0x45664a: mov word ptr [ebp - 0x22], dx
    var_18 = dx;                            // 0x456653: mov dword ptr [ebp - 0x18], edx (only the low word is ever read back)
    // 0x45664e..0x456683: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0xf] = eax;                          // 0x456688..0x45668a: mov ecx, edi; mov byte [ecx+0xf], al
    ax = var_20;                            // 0x45668d: mov eax, dword ptr [ebp - 0x20] (low word used)
    var_24 = ax;                            // 0x456690: mov word ptr [ebp - 0x24], ax
    dx = hi16s(s2);                         // 0x456694: mov dx, word [ebp+0x12]
    var_22 = dx;                            // 0x456698: mov word ptr [ebp - 0x22], dx
    // 0x45669c..0x4566ce: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x16] = eax;                         // 0x4566d3..0x4566d5: mov ecx, edi; mov byte [ecx+0x16], al
    ax = var_20;                            // 0x4566d8: mov eax, dword ptr [ebp - 0x20] (low word used)
    var_24 = ax;                            // 0x4566db: mov word ptr [ebp - 0x24], ax
    dx = hi16s(s2);                         // 0x4566df: mov dx, word [ebp+0x12]
    dx = lo16s(dx + 1);                     // 0x4566e3: inc dx
    var_22 = dx;                            // 0x4566e5: mov word ptr [ebp - 0x22], dx
    var_14 = dx;                            // 0x4566ee: mov dword ptr [ebp - 0x14], edx (only the low word is ever read back)
    // 0x4566e9..0x45671e: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x1d] = eax;                         // 0x456723..0x456725: mov ecx, edi; mov byte [ecx+0x1d], al
    ax = var_20;                            // 0x456728: mov eax, dword ptr [ebp - 0x20] (low word used)
    var_24 = ax;                            // 0x45672b: mov word ptr [ebp - 0x24], ax
    ax = hi16s(s2);                         // 0x45672f: mov ax, word [ebp+0x12]
    ax = lo16s(ax + 2);                     // 0x456733: add ax, 0x2
    var_22 = ax;                            // 0x456737: mov word ptr [ebp - 0x22], ax
    var_10 = ax;                            // 0x456740: mov dword ptr [ebp - 0x10], eax (only the low word is ever read back)
    // 0x45673b..0x456770: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x24] = eax;                         // 0x456775..0x456777: mov ecx, edi; mov byte [ecx+0x24], al
    s1[0x2b] = 0;                           // 0x45677a: mov byte [ecx+0x2b], 0x0
    s1[0x2] = 0;                            // 0x45677e: mov byte [ecx+0x2], 0x0
    ax = lo16s(s2);                         // 0x456782: mov ax, word [ebp+0x10]
    ax = lo16s(ax + -1);                    // 0x456786: dec ax
    var_24 = ax;                            // 0x456788: mov word ptr [ebp - 0x24], ax
    var_22 = bx;                            // 0x45678c: mov word ptr [ebp - 0x22], bx
    var_c = ax;                             // 0x456795: mov dword ptr [ebp - 0xc], eax (only the low word is ever read back)
    // 0x456790..0x4567c5: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x9] = eax;                          // 0x4567ca..0x4567cc: mov ecx, edi; mov byte [ecx+0x9], al
    ax = var_c;                             // 0x4567cf: mov eax, dword ptr [ebp - 0xc] (low word used)
    var_24 = ax;                            // 0x4567d2: mov word ptr [ebp - 0x24], ax
    dx = var_18;                            // 0x4567d6: mov edx, dword ptr [ebp - 0x18] (low word used)
    var_22 = dx;                            // 0x4567d9: mov word ptr [ebp - 0x22], dx
    // 0x4567dd..0x45680f: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x10] = eax;                         // 0x456814..0x456816: mov ecx, edi; mov byte [ecx+0x10], al
    ax = var_c;                             // 0x456819: mov eax, dword ptr [ebp - 0xc] (low word used)
    var_24 = ax;                            // 0x45681c: mov word ptr [ebp - 0x24], ax
    dx = hi16s(s2);                         // 0x456820: mov dx, word [ebp+0x12]
    var_22 = dx;                            // 0x456824: mov word ptr [ebp - 0x22], dx
    // 0x456828..0x45685a: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x17] = eax;                         // 0x45685f..0x456861: mov ecx, edi; mov byte [ecx+0x17], al
    ax = var_c;                             // 0x456864: mov eax, dword ptr [ebp - 0xc] (low word used)
    var_24 = ax;                            // 0x456867: mov word ptr [ebp - 0x24], ax
    dx = var_14;                            // 0x45686b: mov edx, dword ptr [ebp - 0x14] (low word used)
    var_22 = dx;                            // 0x45686e: mov word ptr [ebp - 0x22], dx
    // 0x456872..0x4568a4: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x1e] = eax;                         // 0x4568a9..0x4568ab: mov ecx, edi; mov byte [ecx+0x1e], al
    ax = var_c;                             // 0x4568ae: mov eax, dword ptr [ebp - 0xc] (low word used)
    var_24 = ax;                            // 0x4568b1: mov word ptr [ebp - 0x24], ax
    ax = var_10;                            // 0x4568b5: mov eax, dword ptr [ebp - 0x10] (low word used)
    var_22 = ax;                            // 0x4568b8: mov word ptr [ebp - 0x22], ax
    // 0x4568bc..0x4568ee: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x25] = eax;                         // 0x4568f3..0x4568f5: mov ecx, edi; mov byte [ecx+0x25], al
    s1[0x2c] = 0;                           // 0x4568f8: mov byte [ecx+0x2c], 0x0
    s1[0x3] = 0;                            // 0x4568fc: mov byte [ecx+0x3], 0x0
    ax = lo16s(s2);                         // 0x456900: mov ax, word [ebp+0x10]
    var_24 = ax;                            // 0x456904: mov word ptr [ebp - 0x24], ax
    var_22 = bx;                            // 0x456908: mov word ptr [ebp - 0x22], bx
    // 0x45690c..0x45693e: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0xa] = eax;                          // 0x456943..0x456945: mov ecx, edi; mov byte [ecx+0xa], al
    ax = lo16s(s2);                         // 0x456948: mov ax, word [ebp+0x10]
    var_24 = ax;                            // 0x45694c: mov word ptr [ebp - 0x24], ax
    dx = var_18;                            // 0x456950: mov edx, dword ptr [ebp - 0x18] (low word used)
    var_22 = dx;                            // 0x456953: mov word ptr [ebp - 0x22], dx
    // 0x456957..0x456989: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x11] = eax;                         // 0x45698e..0x456990: mov ecx, edi; mov byte [ecx+0x11], al
    ax = lo16s(s2);                         // 0x456993: mov ax, word [ebp+0x10]
    var_24 = ax;                            // 0x456997: mov word ptr [ebp - 0x24], ax
    dx = hi16s(s2);                         // 0x45699b: mov dx, word [ebp+0x12]
    var_22 = dx;                            // 0x45699f: mov word ptr [ebp - 0x22], dx
    // 0x4569a3..0x4569d5: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x18] = eax;                         // 0x4569da..0x4569dc: mov ecx, edi; mov byte [ecx+0x18], al
    ax = lo16s(s2);                         // 0x4569df: mov ax, word [ebp+0x10]
    var_24 = ax;                            // 0x4569e3: mov word ptr [ebp - 0x24], ax
    dx = var_14;                            // 0x4569e7: mov edx, dword ptr [ebp - 0x14] (low word used)
    var_22 = dx;                            // 0x4569ea: mov word ptr [ebp - 0x22], dx
    // 0x4569ee..0x456a20: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x1f] = eax;                         // 0x456a25..0x456a27: mov ecx, edi; mov byte [ecx+0x1f], al
    ax = lo16s(s2);                         // 0x456a2a: mov ax, word [ebp+0x10]
    var_24 = ax;                            // 0x456a2e: mov word ptr [ebp - 0x24], ax
    dx = var_10;                            // 0x456a32: mov edx, dword ptr [ebp - 0x10] (low word used)
    var_22 = dx;                            // 0x456a35: mov word ptr [ebp - 0x22], dx
    // 0x456a39..0x456a6b: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x26] = eax;                         // 0x456a70..0x456a72: mov ecx, edi; mov byte [ecx+0x26], al
    s1[0x2d] = 0;                           // 0x456a75: mov byte [ecx+0x2d], 0x0
    s1[0x4] = 0;                            // 0x456a79: mov byte [ecx+0x4], 0x0
    ax = lo16s(s2);                         // 0x456a7d: mov ax, word [ebp+0x10]
    ax = lo16s(ax + 1);                     // 0x456a81: inc ax
    var_24 = ax;                            // 0x456a83: mov word ptr [ebp - 0x24], ax
    var_22 = bx;                            // 0x456a87: mov word ptr [ebp - 0x22], bx
    var_8 = ax;                             // 0x456a90: mov dword ptr [ebp - 0x8], eax (only the low word is ever read back)
    // 0x456a8b..0x456ac0: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0xb] = eax;                          // 0x456ac5..0x456ac7: mov ecx, edi; mov byte [ecx+0xb], al
    ax = var_8;                             // 0x456aca: mov eax, dword ptr [ebp - 0x8] (low word used)
    var_24 = ax;                            // 0x456acd: mov word ptr [ebp - 0x24], ax
    dx = var_18;                            // 0x456ad1: mov edx, dword ptr [ebp - 0x18] (low word used)
    var_22 = dx;                            // 0x456ad4: mov word ptr [ebp - 0x22], dx
    // 0x456ad8..0x456b0a: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x12] = eax;                         // 0x456b0f..0x456b11: mov ecx, edi; mov byte [ecx+0x12], al
    ax = var_8;                             // 0x456b14: mov eax, dword ptr [ebp - 0x8] (low word used)
    var_24 = ax;                            // 0x456b17: mov word ptr [ebp - 0x24], ax
    dx = hi16s(s2);                         // 0x456b1b: mov dx, word [ebp+0x12]
    var_22 = dx;                            // 0x456b1f: mov word ptr [ebp - 0x22], dx
    // 0x456b23..0x456b55: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x19] = eax;                         // 0x456b5a..0x456b5c: mov ecx, edi; mov byte [ecx+0x19], al
    ax = var_8;                             // 0x456b5f: mov eax, dword ptr [ebp - 0x8] (low word used)
    var_24 = ax;                            // 0x456b62: mov word ptr [ebp - 0x24], ax
    dx = var_14;                            // 0x456b66: mov edx, dword ptr [ebp - 0x14] (low word used)
    var_22 = dx;                            // 0x456b69: mov word ptr [ebp - 0x22], dx
    // 0x456b6d..0x456b9f: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x20] = eax;                         // 0x456ba4..0x456ba6: mov ecx, edi; mov byte [ecx+0x20], al
    ax = var_8;                             // 0x456ba9: mov eax, dword ptr [ebp - 0x8] (low word used)
    var_24 = ax;                            // 0x456bac: mov word ptr [ebp - 0x24], ax
    ax = var_10;                            // 0x456bb0: mov eax, dword ptr [ebp - 0x10] (low word used)
    var_22 = ax;                            // 0x456bb3: mov word ptr [ebp - 0x22], ax
    // 0x456bb7..0x456be9: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x27] = eax;                         // 0x456bee..0x456bf0: mov ecx, edi; mov byte [ecx+0x27], al
    s1[0x2e] = 0;                           // 0x456bf3: mov byte [ecx+0x2e], 0x0
    s1[0x5] = 0;                            // 0x456bf7: mov byte [ecx+0x5], 0x0
    ax = lo16s(s2);                         // 0x456bfb: mov ax, word [ebp+0x10]
    ax = lo16s(ax + 2);                     // 0x456bff: add ax, 0x2
    var_24 = ax;                            // 0x456c03: mov word ptr [ebp - 0x24], ax
    var_22 = bx;                            // 0x456c07: mov word ptr [ebp - 0x22], bx
    var_4 = ax;                             // 0x456c10: mov dword ptr [ebp - 0x4], eax (only the low word is ever read back)
    // 0x456c0b..0x456c40: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0xc] = eax;                          // 0x456c45..0x456c47: mov ecx, edi; mov byte [ecx+0xc], al
    ax = var_4;                             // 0x456c4a: mov eax, dword ptr [ebp - 0x4] (low word used)
    var_24 = ax;                            // 0x456c4d: mov word ptr [ebp - 0x24], ax
    dx = var_18;                            // 0x456c51: mov edx, dword ptr [ebp - 0x18] (low word used)
    var_22 = dx;                            // 0x456c54: mov word ptr [ebp - 0x22], dx
    // 0x456c58..0x456c8a: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x13] = eax;                         // 0x456c8f..0x456c91: mov ecx, edi; mov byte [ecx+0x13], al
    ax = var_4;                             // 0x456c94: mov eax, dword ptr [ebp - 0x4] (low word used)
    var_24 = ax;                            // 0x456c97: mov word ptr [ebp - 0x24], ax
    dx = hi16s(s2);                         // 0x456c9b: mov dx, word [ebp+0x12]
    var_22 = dx;                            // 0x456c9f: mov word ptr [ebp - 0x22], dx
    // 0x456ca3..0x456cd5: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x1a] = eax;                         // 0x456cda..0x456cdc: mov ecx, edi; mov byte [ecx+0x1a], al
    ax = var_4;                             // 0x456cdf: mov eax, dword ptr [ebp - 0x4] (low word used)
    var_24 = ax;                            // 0x456ce2: mov word ptr [ebp - 0x24], ax
    dx = var_14;                            // 0x456ce6: mov edx, dword ptr [ebp - 0x14] (low word used)
    var_22 = dx;                            // 0x456ce9: mov word ptr [ebp - 0x22], dx
    // 0x456ced..0x456d1f: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x21] = eax;                         // 0x456d24..0x456d26: mov ecx, edi; mov byte [ecx+0x21], al
    ax = var_4;                             // 0x456d29: mov eax, dword ptr [ebp - 0x4] (low word used)
    var_24 = ax;                            // 0x456d2c: mov word ptr [ebp - 0x24], ax
    ax = var_10;                            // 0x456d30: mov eax, dword ptr [ebp - 0x10] (low word used)
    var_22 = ax;                            // 0x456d33: mov word ptr [ebp - 0x22], ax
    // 0x456d37..0x456d69: push dword [ebp-0x24] (packed var_24/var_22); sub_43bfb0 / sub_43ab00 / [vt+0x4] / [vt+0x168] -> eax = 0/1
    eax = cellTest_4565be(s0, pack16(var_24, var_22));
    s1[0x28] = eax;                         // 0x456d6e..0x456d70: mov ecx, edi; mov byte [ecx+0x28], al
    s1[0x2f] = 0;                           // 0x456d73: mov byte [ecx+0x2f], 0x0
    s1[0x6] = 0;                            // 0x456d77: mov byte [ecx+0x6], 0x0
    s1[0xd] = 0;                            // 0x456d7b: mov byte [ecx+0xd], 0x0
    s1[0x14] = 0;                           // 0x456d7f: mov byte [ecx+0x14], 0x0
    s1[0x1b] = 0;                           // 0x456d83: mov byte [ecx+0x1b], 0x0
    s1[0x22] = 0;                           // 0x456d87: mov byte [ecx+0x22], 0x0
    s1[0x29] = 0;                           // 0x456d8b: mov byte [ecx+0x29], 0x0
    s1[0x30] = 0;                           // 0x456d8f: mov byte [ecx+0x30], 0x0
    // 0x456d93: pop edi/esi/ebx; leave; ret
    return eax;                                   // eax = last probe result (0/1)
}

// Port of sub_456d98 — PseudoC-result/sub_456d98.c; ghidra fcn.00456d98.c; disasm 0x456d98..0x456f8b
// cdecl (caller cleans: sub_447870 0x447902 add esp, 0x14). s0 = destination byte grid ([ebp+0x8]),
// s1 = 7x7 source grid ([ebp+0xc], G.data_4e3058 filled by sub_4565be). Both are byte buffers (row stride 7).
// The original keeps interior pointers in registers/locals (ecx/edx/ebx/esi/edi, [ebp-0x2c..-0x4]); each is
// a fixed offset into s0 or s1 and is written below as a direct index, with the pointer named in the comment:
//   [ebp-0x2c]=s0+0x10, edx/[ebp-0x14]=s0+0x17, ebx=s0+0x1e, esi=s0+0x11, edi=s0+0x1f, [ebp-0x28]=s0+0x12,
//   [ebp-0x24]=s0+0x19, [ebp-0x20]=s0+0x20, [ebp-0x1c]=s1+0x10, [ebp-0x18]=s1+0x12, [ebp-0x10]=s1+0x17,
//   [ebp-0xc]=s1+0x19, [ebp-0x8]=s1+0x1e, [ebp-0x4]=s1+0x20, (second) edx=s1+0x11, ecx=s1+0x1f.
// Returns eax = 0 (0x456f3e xor eax, eax).
export function sub_456d98(s0, s1) {
    // 0x456d98: enter 0x2c, 0; push ebx/esi/edi
    let al = 0, cl = 0, bl = 0;
    al = 1;                                       // 0x456d9f: mov al, 0x1
    s0[0x10] = al;                                // 0x456da1..0x456da7: ecx = s0+0x10; mov byte [ecx], al
    s0[0x17] = al;                                // 0x456da9..0x456daf: edx = s0+0x17; mov byte [edx], al
    s0[0x1e] = al;                                // 0x456db1..0x456db7: ebx = s0+0x1e; mov byte [ebx], al
    s0[0x11] = al;                                // 0x456db9..0x456dbf: esi = s0+0x11; mov byte [esi], al
    s0[0x18] = al;                                // 0x456dc1..0x456dc4: edi = s0; mov byte [edi+0x18], al
    s0[0x1f] = al;                                // 0x456dc7..0x456dca: edi = s0+0x1f; mov byte [edi], al
    // 0x456dcc: [ebp-0x2c] = s0+0x10
    s0[0x12] = al;                                // 0x456dcf..0x456dd5: ecx = s0+0x12; mov byte [ecx], al
    // 0x456dd7: [ebp-0x28] = s0+0x12
    s0[0x19] = al;                                // 0x456dda..0x456de0: ecx = s0+0x19; mov byte [ecx], al
    // 0x456de2: [ebp-0x24] = s0+0x19
    s0[0x20] = al;                                // 0x456de5..0x456deb: ecx = s0+0x20; mov byte [ecx], al
    al = s0[0x10];                                // 0x456ded..0x456df0: mov eax, [ebp-0x2c]; mov al, byte [eax]
    // 0x456df2: [ebp-0x20] = s0+0x20
    al = al & s1[0x10];                           // 0x456df5..0x456dfb: ecx = s1+0x10; and al, byte [ecx]
    // 0x456dfd: [ebp-0x1c] = s1+0x10
    s0[0x8] = al;                                 // 0x456e00..0x456e03: mov byte [s0+0x8], al
    al = s0[0x12];                                // 0x456e06..0x456e09: mov eax, [ebp-0x28]; mov al, byte [eax]
    al = al & s1[0x12];                           // 0x456e0b..0x456e11: ecx = s1+0x12; and al, byte [ecx]
    // 0x456e13: [ebp-0x18] = s1+0x12
    s0[0xc] = al;                                 // 0x456e16..0x456e19: mov byte [s0+0xc], al
    al = s0[0x10];                                // 0x456e1c..0x456e1f: mov eax, [ebp-0x2c]; mov al, byte [eax]
    al = al & s1[0x10];                           // 0x456e21..0x456e24: mov ecx, [ebp-0x1c]; and al, byte [ecx]
    cl = s0[0x17];                                // 0x456e26: mov cl, byte [edx] (edx = s0+0x17)
    // 0x456e28: [ebp-0x14] = s0+0x17
    cl = cl & s1[0x17];                           // 0x456e2b..0x456e31: edx = s1+0x17; and cl, byte [edx]
    al = al | cl;                                 // 0x456e33: or al, cl
    s0[0xf] = al;                                 // 0x456e35..0x456e38: mov byte [s0+0xf], al
    al = s0[0x12];                                // 0x456e3b..0x456e3e: mov eax, [ebp-0x28]; mov al, byte [eax]
    al = al & s1[0x12];                           // 0x456e40..0x456e43: mov ecx, [ebp-0x18]; and al, byte [ecx]
    cl = s0[0x19];                                // 0x456e45..0x456e48: mov ecx, [ebp-0x24]; mov cl, byte [ecx]
    // 0x456e4a: [ebp-0x10] = s1+0x17
    cl = cl & s1[0x19];                           // 0x456e4d..0x456e53: edx = s1+0x19; and cl, byte [edx]
    al = al | cl;                                 // 0x456e55: or al, cl
    s0[0x13] = al;                                // 0x456e57..0x456e5a: mov byte [s0+0x13], al
    al = s0[0x17];                                // 0x456e5d..0x456e60: mov eax, [ebp-0x14]; mov al, byte [eax]
    al = al & s1[0x17];                           // 0x456e62..0x456e65: mov ecx, [ebp-0x10]; and al, byte [ecx]
    s0[0x16] = al;                                // 0x456e67..0x456e6a: ecx = s0; mov byte [ecx+0x16], al
    al = s0[0x19];                                // 0x456e6d..0x456e70: mov eax, [ebp-0x24]; mov al, byte [eax]
    al = al & s1[0x19];                           // 0x456e72: and al, byte [edx] (edx = s1+0x19)
    s0[0x1a] = al;                                // 0x456e74: mov byte [ecx+0x1a], al
    al = s0[0x17];                                // 0x456e77..0x456e7a: mov eax, [ebp-0x14]; mov al, byte [eax]
    al = al & s1[0x17];                           // 0x456e7c..0x456e7f: mov ecx, [ebp-0x10]; and al, byte [ecx]
    cl = s0[0x1e];                                // 0x456e81: mov cl, byte [ebx] (ebx = s0+0x1e)
    // 0x456e83: [ebp-0xc] = s1+0x19
    cl = cl & s1[0x1e];                           // 0x456e86..0x456e8c: edx = s1+0x1e; and cl, byte [edx]
    al = al | cl;                                 // 0x456e8e: or al, cl
    s0[0x1d] = al;                                // 0x456e90..0x456e93: mov byte [s0+0x1d], al
    al = s0[0x19];                                // 0x456e96..0x456e99: mov eax, [ebp-0x24]; mov al, byte [eax]
    al = al & s1[0x19];                           // 0x456e9b..0x456e9e: mov ecx, [ebp-0xc]; and al, byte [ecx]
    cl = s0[0x20];                                // 0x456ea0..0x456ea3: mov ecx, [ebp-0x20]; mov cl, byte [ecx]
    // 0x456ea5: [ebp-0x8] = s1+0x1e
    cl = cl & s1[0x20];                           // 0x456ea8..0x456eae: edx = s1+0x20; and cl, byte [edx]
    al = al | cl;                                 // 0x456eb0: or al, cl
    s0[0x21] = al;                                // 0x456eb2..0x456eb5: mov byte [s0+0x21], al
    al = s0[0x1e];                                // 0x456eb8: mov al, byte [ebx] (ebx = s0+0x1e)
    al = al & s1[0x1e];                           // 0x456eba..0x456ebd: mov ecx, [ebp-0x8]; and al, byte [ecx]
    s0[0x24] = al;                                // 0x456ebf..0x456ec2: ecx = s0; mov byte [ecx+0x24], al
    al = s0[0x20];                                // 0x456ec5..0x456ec8: mov eax, [ebp-0x20]; mov al, byte [eax]
    al = al & s1[0x20];                           // 0x456eca: and al, byte [edx] (edx = s1+0x20)
    s0[0x28] = al;                                // 0x456ecc: mov byte [ecx+0x28], al
    al = s0[0x10];                                // 0x456ecf..0x456ed2: mov eax, [ebp-0x2c]; mov al, byte [eax]
    al = al & s1[0x10];                           // 0x456ed4..0x456ed7: mov ecx, [ebp-0x1c]; and al, byte [ecx]
    cl = s0[0x11];                                // 0x456ed9: mov cl, byte [esi] (esi = s0+0x11)
    // 0x456edb: [ebp-0x4] = s1+0x20
    cl = cl & s1[0x11];                           // 0x456ede..0x456ee4: edx = s1+0x11; and cl, byte [edx]
    al = al | cl;                                 // 0x456ee6: or al, cl
    s0[0x9] = al;                                 // 0x456ee8..0x456eeb: mov byte [s0+0x9], al
    al = s0[0x1e];                                // 0x456eee: mov al, byte [ebx] (ebx = s0+0x1e)
    al = al & s1[0x1e];                           // 0x456ef0..0x456ef3: mov ebx, [ebp-0x8]; and al, byte [ebx]
    bl = s0[0x1f];                                // 0x456ef5: mov bl, byte [edi] (edi = s0+0x1f)
    bl = bl & s1[0x1f];                           // 0x456ef7..0x456efd: ecx = s1+0x1f; and bl, byte [ecx]
    al = al | bl;                                 // 0x456eff: or al, bl
    s0[0x25] = al;                                // 0x456f01..0x456f04: ebx = s0; mov byte [ebx+0x25], al
    al = s0[0x11];                                // 0x456f07: mov al, byte [esi] (esi = s0+0x11)
    al = al & s1[0x11];                           // 0x456f09: and al, byte [edx] (edx = s1+0x11)
    s0[0xa] = al;                                 // 0x456f0b: mov byte [ebx+0xa], al
    al = s0[0x1f];                                // 0x456f0e: mov al, byte [edi] (edi = s0+0x1f)
    al = al & s1[0x1f];                           // 0x456f10: and al, byte [ecx] (ecx = s1+0x1f)
    s0[0x26] = al;                                // 0x456f12: mov byte [ebx+0x26], al
    al = s0[0x12];                                // 0x456f15..0x456f18: mov eax, [ebp-0x28]; mov al, byte [eax]
    al = al & s1[0x12];                           // 0x456f1a..0x456f1d: mov ebx, [ebp-0x18]; and al, byte [ebx]
    bl = s0[0x11];                                // 0x456f1f: mov bl, byte [esi] (esi = s0+0x11)
    bl = bl & s1[0x11];                           // 0x456f21: and bl, byte [edx] (edx = s1+0x11)
    al = al | bl;                                 // 0x456f23: or al, bl
    s0[0xb] = al;                                 // 0x456f25..0x456f28: edx = s0; mov byte [edx+0xb], al
    al = s0[0x20];                                // 0x456f2b..0x456f2e: mov eax, [ebp-0x20]; mov al, byte [eax]
    al = al & s1[0x20];                           // 0x456f30..0x456f33: mov ebx, [ebp-0x4]; and al, byte [ebx]
    bl = s0[0x1f];                                // 0x456f35: mov bl, byte [edi] (edi = s0+0x1f)
    bl = bl & s1[0x1f];                           // 0x456f37: and bl, byte [ecx] (ecx = s1+0x1f)
    al = al | bl;                                 // 0x456f39: or al, bl
    s0[0x27] = al;                                // 0x456f3b: mov byte [edx+0x27], al
    const eax = 0;                                // 0x456f3e: xor eax, eax
    s0[0x0] = eax;                                // 0x456f40: mov byte [edx], al
    s0[0x6] = eax;                                // 0x456f42: mov byte [edx+0x6], al
    s0[0x7] = eax;                                // 0x456f45: mov byte [edx+0x7], al
    s0[0xd] = eax;                                // 0x456f48: mov byte [edx+0xd], al
    s0[0xe] = eax;                                // 0x456f4b: mov byte [edx+0xe], al
    s0[0x14] = eax;                               // 0x456f4e: mov byte [edx+0x14], al
    s0[0x15] = eax;                               // 0x456f51: mov byte [edx+0x15], al
    s0[0x1b] = eax;                               // 0x456f54: mov byte [edx+0x1b], al
    s0[0x1c] = eax;                               // 0x456f57: mov byte [edx+0x1c], al
    s0[0x22] = eax;                               // 0x456f5a: mov byte [edx+0x22], al
    s0[0x23] = eax;                               // 0x456f5d: mov byte [edx+0x23], al
    s0[0x29] = eax;                               // 0x456f60: mov byte [edx+0x29], al
    s0[0x2a] = eax;                               // 0x456f63: mov byte [edx+0x2a], al
    s0[0x30] = eax;                               // 0x456f66: mov byte [edx+0x30], al
    s0[0x1] = eax;                                // 0x456f69: mov byte [edx+0x1], al
    s0[0x2b] = eax;                               // 0x456f6c: mov byte [edx+0x2b], al
    s0[0x2] = eax;                                // 0x456f6f: mov byte [edx+0x2], al
    s0[0x2c] = eax;                               // 0x456f72: mov byte [edx+0x2c], al
    s0[0x3] = eax;                                // 0x456f75: mov byte [edx+0x3], al
    s0[0x2d] = eax;                               // 0x456f78: mov byte [edx+0x2d], al
    s0[0x4] = eax;                                // 0x456f7b: mov byte [edx+0x4], al
    s0[0x2e] = eax;                               // 0x456f7e: mov byte [edx+0x2e], al
    s0[0x5] = eax;                                // 0x456f81: mov byte [edx+0x5], al
    s0[0x2f] = eax;                               // 0x456f84: mov byte [edx+0x2f], al
    // 0x456f87: pop edi/esi/ebx; leave; ret
    return eax;
}
