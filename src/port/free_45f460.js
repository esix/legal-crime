// free_45f460.js — free functions (no owning class per _owners_final.json), batch B_45f460.
// Strict port of: sub_45f460, sub_45f4d0, sub_45f540, sub_45f730, sub_45f746, sub_45f790, sub_45f860,
// sub_45f8b8, sub_45f8f4, sub_45f935, sub_45f9b0, sub_45fa40, sub_45fab8, sub_45fad0, sub_45fb13,
// sub_45fbb5, sub_45fbe2, sub_45fc61, sub_4603a2, sub_4610c8, sub_4614f0, sub_461660, sub_4643a0,
// sub_4643c0, sub_464440.
//
// Representations used in this file (_conventions.md §4, §11, §12):
//  - Most functions here are __thiscall helpers whose ecx is an embedded CList (the lobby lists at
//    +0x288 / +0x2a8 / +0x2bc of the UIObjectsBig owner, UIObjectsBig.md:578..583). The list items are
//    CRefItem_48e4a4 (0x14), CRefItem_48e4bc (0x138) and CRefItem_48e4c4 (0x88) (Network.md:1776..1877).
//  - `call [[obj]]` with push 1 is the deleting destructor: obj.vtable[0x0](obj, 1) (§5).
//  - Class allocations are zeroInit(sub_46a378(size), 'Class') followed by the ctor (decision X2); the
//    original NULL check after operator new is ported literally (X9).
//  - Stack char buffers are Int8Array of the stack-frame size; scalar out-params are localRef() (§4).
//  - Where the original's eax at `ret` is the result of the last call, the port tracks it in a local
//    `eax` and returns it, because _abi.json lists returns: eax for these functions.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, hi16u, localRef } from "../runtime/mem.js";
import { sub_419160 } from "./CApp_part1.js";
import { sub_41d670 } from "./CApp_part5.js";
import { sub_4420a5 } from "./CCListCommunication_part3.js";
import { sub_414d80, sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670 } from "./CList.js";
import { sub_4191e0, sub_436db0, sub_43e618, sub_43f5a5, sub_43f643, sub_4421d0, sub_4421f0, sub_45f2c0, sub_45f315, sub_45f350, sub_45f5a0, sub_45f9d0, sub_45fd10, sub_45fd30 } from "./classes.ts";
import { sub_4691c0, sub_469210, sub_46a378 } from "./crt.js";
import { sub_408b87 } from "./free_407e51.js";
import { sub_41f0b0 } from "./free_41bf1c.js";
import { sub_436dd0 } from "./free_433b20.js";
// </imports>

// Port of sub_45f460 — PseudoC-result/sub_45f460.c; ghidra fcn.0045f460.c; disasm 0x45f460
// __thiscall, ret 8: ecx = CList (+0x2bc list), s0/s1 = CRefItem_48e4a4 ctor args.
// Returns 1 if the item could not be built, 0 if inserted, 2 if the insert failed (item deleted).
export function sub_45f460(ecx, s0, s1) {
    const var_4 = ecx;                                  // 0x45f465: mov [ebp-0x4], ecx
    let ebx = sub_46a378(0x14);                         // 0x45f468..0x45f472: push 0x14; call operator new; mov ebx, eax
    zeroInit(ebx, 'CRefItem_48e4a4');                   // decision X2: new memory is zero-filled
    if (ebx !== 0) {                                    // 0x45f474..0x45f476: test ebx, ebx; je 0x45f487
        ebx = sub_45f2c0(ebx, s0, s1);                  // 0x45f478..0x45f485: push [ebp+0xc]; push [ebp+0x8]; mov ecx, ebx; call 0x45f2c0; mov ebx, eax
    }
    if (ebx === 0) {                                    // 0x45f487..0x45f489: test ebx, ebx; jne 0x45f497
        return 1;                                       // 0x45f48b: mov eax, 0x1
    }
    const r = sub_41f3e0(var_4, 8, ebx);                // 0x45f497..0x45f49d: push ebx; push 0x8; mov ecx, [ebp-0x4]; call 0x41f3e0
    if ((r & 0xffff) === 1) {                           // 0x45f4a2..0x45f4a6: cmp ax, 0x1; jne 0x45f4b1
        return 0;                                       // 0x45f4a8: xor eax, eax
    }
    if (ebx !== 0) {                                    // 0x45f4b1..0x45f4b3: test ebx, ebx; je 0x45f4bd
        ebx.vt0(1);                        // 0x45f4b5..0x45f4bb: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
    }
    return 2;                                           // 0x45f4bd: mov eax, 0x2
}


// Port of sub_45f4d0 — PseudoC-result/sub_45f4d0.c; ghidra fcn.0045f4d0.c; disasm 0x45f4d0
// __thiscall, ret 4: ecx = CList (+0x2bc list), s0 = CRefItem (key item, consumed: always deleted).
// Walks the list; on the first node for which sub_45f315(node, s0) != 0 the node is unlinked and deleted.
export function sub_45f4d0(ecx, s0) {
    const edi = ecx;                                    // 0x45f4d6: mov edi, ecx
    const esi = s0;                                     // 0x45f4d8: mov esi, [ebp+0x8]
    let eax = sub_41f3c2(edi, 4);                       // 0x45f4db..0x45f4df: push 0x4; mov ecx, edi; call 0x41f3c2
    let ebx = eax;                                      // 0x45f4e4: mov ebx, eax
    if (ebx !== 0) {                                    // 0x45f4e6..0x45f4e8: test ebx, ebx; jne 0x45f4fd
        for (;;) {
            eax = sub_45f315(ebx, esi);                 // 0x45f4fd..0x45f500: push esi; mov ecx, ebx; call 0x45f315
            if (eax !== 0) {                            // 0x45f505..0x45f507: test eax, eax; jne 0x45f51a
                if (esi !== 0) {                        // 0x45f51a..0x45f51c: test esi, esi; je 0x45f526
                    eax = esi.vt0(1);      // 0x45f51e..0x45f524: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
                }
                eax = sub_41f670(edi);                  // 0x45f526..0x45f528: mov ecx, edi; call 0x41f670
                if (ebx !== 0) {                        // 0x45f52d..0x45f52f: test ebx, ebx; je 0x45f539
                    eax = ebx.vt0(1);      // 0x45f531..0x45f537: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
                }
                return eax;                             // 0x45f539..0x45f53d: ret 0x4 (eax = last call result)
            }
            eax = sub_41f3c2(edi, 5);                   // 0x45f509..0x45f50d: push 0x5; mov ecx, edi; call 0x41f3c2
            ebx = eax;                                  // 0x45f512: mov ebx, eax
            if (ebx === 0) break;                       // 0x45f514..0x45f518: test ebx, ebx; jne 0x45f4fd; jmp 0x45f4ea
        }
    }
    // 0x45f4ea: (eax == ebx == 0 here)
    if (esi !== 0) {                                    // 0x45f4ea..0x45f4ec: test esi, esi; je 0x45f4f6
        eax = esi.vt0(1);                  // 0x45f4ee..0x45f4f4: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
    }
    return eax;                                         // 0x45f4f6..0x45f4fa: ret 0x4
}


// Port of sub_45f540 — PseudoC-result/sub_45f540.c; ghidra fcn.0045f540.c; disasm 0x45f540
// __fastcall (ecx = CList, +0x2bc list): calls sub_45f350 on every node. Plain ret.
export function sub_45f540(ecx) {
    const esi = ecx;                                    // 0x45f545: mov esi, ecx
    let eax = sub_41f3c2(esi, 4);                       // 0x45f547..0x45f54b: push 0x4; mov ecx, esi; call 0x41f3c2
    let ebx = eax;                                      // 0x45f550: mov ebx, eax
    if (ebx !== 0) {                                    // 0x45f552..0x45f554: test ebx, ebx; je 0x45f56c
        do {
            sub_45f350(ebx);                            // 0x45f556..0x45f558: mov ecx, ebx; call 0x45f350
            eax = sub_41f3c2(esi, 5);                   // 0x45f55d..0x45f561: push 0x5; mov ecx, esi; call 0x41f3c2
            ebx = eax;                                  // 0x45f566: mov ebx, eax
        } while (ebx !== 0);                            // 0x45f568..0x45f56a: test ebx, ebx; jne 0x45f556
    }
    return eax;                                         // 0x45f56c..0x45f56f: ret (eax == 0)
}


// Port of sub_45f730 — PseudoC-result/sub_45f730.c; ghidra fcn.0045f730.c; disasm 0x45f730
// __fastcall: init of the embedded CList at +0x288 (UIObjectsBig.md:578). Returns this.
export function sub_45f730(ecx) {
    const var_4 = ecx;                                  // 0x45f734: mov [ebp-0x4], ecx
    sub_41f2b0(var_4);                                  // 0x45f737..0x45f73a: mov ecx, [ebp-0x4]; call 0x41f2b0
    return var_4;                                       // 0x45f73f: mov eax, [ebp-0x4]
}


// Port of sub_45f746 — PseudoC-result/sub_45f746.c; ghidra fcn.0045f746.c; disasm 0x45f746
// __fastcall: destroy of the CList at +0x288 — unlink and delete every head node, then sub_41f2c7.
export function sub_45f746(ecx) {
    const esi = ecx;                                    // 0x45f74b: mov esi, ecx
    let ebx = sub_41f3c2(esi, 4);                       // 0x45f74d..0x45f756: push 0x4; mov ecx, esi; call 0x41f3c2; mov ebx, eax
    if (ebx !== 0) {                                    // 0x45f758..0x45f75a: test ebx, ebx; je 0x45f77e
        do {
            sub_41f670(esi);                            // 0x45f75c..0x45f75e: mov ecx, esi; call 0x41f670
            if (ebx !== 0) {                            // 0x45f763..0x45f765: test ebx, ebx; je 0x45f76f
                ebx.vt0(1);                // 0x45f767..0x45f76d: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
            }
            ebx = sub_41f3c2(esi, 4);                   // 0x45f76f..0x45f778: push 0x4; mov ecx, esi; call 0x41f3c2; mov ebx, eax
        } while (ebx !== 0);                            // 0x45f77a..0x45f77c: test ebx, ebx; jne 0x45f75c
    }
    sub_41f2c7(esi);                                    // 0x45f77e..0x45f780: mov ecx, esi; call 0x41f2c7
    return; // eax not set: original returns caller's stale eax (0x45f788: ret after sub_41f2c7, which returns none)
}


// Port of sub_45f790 — PseudoC-result/sub_45f790.c; ghidra fcn.0045f790.c; disasm 0x45f790
// __thiscall, ret 0xc: ecx = CList (+0x288 list), s0 = char* text, s1/s2 = CRefItem_48e4bc ctor args.
// Appends a new CRefItem_48e4bc; then trims head nodes while both line totals exceed 10.
// Returns 1 if the item could not be built, 2 if the insert failed, else 0.
export function sub_45f790(ecx, s0, s1, s2) {
    const ebx = ecx;                                    // 0x45f795: mov ebx, ecx
    if (!s0) {                                          // 0x45f797..0x45f79b: cmp dword [ebp+0x8], 0x0; je 0x45f854
        return 0;                                       // 0x45f854: xor eax, eax
    }
    if (cbyte(s0, 0) === 0) {                           // 0x45f7a1..0x45f7a7: mov eax, [ebp+0x8]; cmp byte [eax], 0x0; je 0x45f854
        return 0;                                       // 0x45f854: xor eax, eax
    }
    let esi = sub_46a378(0x138);                        // 0x45f7ad..0x45f7ba: push 0x138; call operator new; mov esi, eax
    zeroInit(esi, 'CRefItem_48e4bc');                   // decision X2: new memory is zero-filled
    if (esi !== 0) {                                    // 0x45f7bc..0x45f7be: test esi, esi; je 0x45f7d2
        esi = sub_45f5a0(esi, s0, s1, s2);              // 0x45f7c0..0x45f7d0: push [ebp+0x10]; push [ebp+0xc]; push [ebp+0x8]; mov ecx, esi; call 0x45f5a0; mov esi, eax
    }
    if (esi === 0) {                                    // 0x45f7d2..0x45f7d4: test esi, esi; jne 0x45f7e1
        return 1;                                       // 0x45f7d6: mov eax, 0x1
    }
    const r = sub_41f3e0(ebx, 8, esi);                  // 0x45f7e1..0x45f7e6: push esi; push 0x8; mov ecx, ebx; call 0x41f3e0
    if ((r & 0xffff) !== 1) {                           // 0x45f7eb..0x45f7ef: cmp ax, 0x1; je 0x45f808
        if (esi !== 0) {                                // 0x45f7f1..0x45f7f3: test esi, esi; je 0x45f7fd
            esi.vt0(1);                    // 0x45f7f5..0x45f7fb: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
        }
        return 2;                                       // 0x45f7fd: mov eax, 0x2
    }
    if (sub_45f860(ebx, 0) > 0xa) {                     // 0x45f808..0x45f814: push 0x0; mov ecx, ebx; call 0x45f860; cmp eax, 0xa; jle 0x45f854 (signed)
        for (;;) {
            // 0x45f816..0x45f826: push 0x1; mov ecx, ebx; call 0x45f860; mov ecx, 0xa; cmp eax, ecx; jle 0x45f854 (signed)
            if (!(sub_45f860(ebx, 1) > 0xa)) break;
            esi = sub_41f3c2(ebx, 4);                   // 0x45f828..0x45f831: push 0x4; mov ecx, ebx; call 0x41f3c2; mov esi, eax
            sub_41f670(ebx);                            // 0x45f833..0x45f835: mov ecx, ebx; call 0x41f670
            if (esi !== 0) {                            // 0x45f83a..0x45f83c: test esi, esi; je 0x45f846
                esi.vt0(1);                // 0x45f83e..0x45f844: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
            }
            // 0x45f846..0x45f852: push 0x0; mov ecx, ebx; call 0x45f860; cmp eax, 0xa; jg 0x45f816 (signed)
            if (!(sub_45f860(ebx, 0) > 0xa)) break;
        }
    }
    return 0;                                           // 0x45f854: xor eax, eax
}


// Port of sub_45f860 — PseudoC-result/sub_45f860.c; ghidra fcn.0045f860.c; disasm 0x45f860
// __thiscall, ret 4: ecx = CList (+0x288 list), s0 = skip-first flag. Returns the sum of sub_436dd0
// (CRefItem_48e4bc line count, +0x130) over the nodes, skipping the head node when s0 != 0.
export function sub_45f860(ecx, s0) {
    const esi = ecx;                                    // 0x45f866: mov esi, ecx
    let edi = 0;                                        // 0x45f868: xor edi, edi
    let ebx = sub_45f8f4(esi, 1);                       // 0x45f86a..0x45f873: push 0x1; mov ecx, esi; call 0x45f8f4; mov ebx, eax
    if (s0 !== edi) {                                   // 0x45f875..0x45f878: cmp [ebp+0x8], edi; je 0x45f891
        if (ebx === 0) {                                // 0x45f87a..0x45f87c: test ebx, ebx; jne 0x45f887
            return 0;                                   // 0x45f87e: xor eax, eax
        }
        ebx = sub_45f8f4(esi, edi);                     // 0x45f887..0x45f88f: push edi (0); mov ecx, esi; call 0x45f8f4; mov ebx, eax
    }
    while (ebx !== 0) {                                 // 0x45f891..0x45f893 / 0x45f8b2..0x45f8b4: test ebx, ebx
        edi = (edi + sub_436dd0(ebx)) | 0;              // 0x45f89e..0x45f8a5: mov ecx, ebx; call 0x436dd0; add edi, eax
        ebx = sub_45f8f4(esi, 0);                       // 0x45f8a7..0x45f8b0: push 0x0; mov ecx, esi; call 0x45f8f4; mov ebx, eax
    }
    return edi;                                         // 0x45f895: mov eax, edi
}


// Port of sub_45f8b8 — PseudoC-result/sub_45f8b8.c; ghidra fcn.0045f8b8.c; disasm 0x45f8b8
// __fastcall (ecx = CList, +0x288 list): unlink and delete every head node. Plain ret.
export function sub_45f8b8(ecx) {
    const esi = ecx;                                    // 0x45f8bd: mov esi, ecx
    let eax = sub_41f3c2(esi, 4);                       // 0x45f8bf..0x45f8c3: push 0x4; mov ecx, esi; call 0x41f3c2
    let ebx = eax;                                      // 0x45f8c8: mov ebx, eax
    if (ebx !== 0) {                                    // 0x45f8ca..0x45f8cc: test ebx, ebx; je 0x45f8f0
        do {
            sub_41f670(esi);                            // 0x45f8ce..0x45f8d0: mov ecx, esi; call 0x41f670
            if (ebx !== 0) {                            // 0x45f8d5..0x45f8d7: test ebx, ebx; je 0x45f8e1
                ebx.vt0(1);                // 0x45f8d9..0x45f8df: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
            }
            eax = sub_41f3c2(esi, 4);                   // 0x45f8e1..0x45f8e5: push 0x4; mov ecx, esi; call 0x41f3c2
            ebx = eax;                                  // 0x45f8ea: mov ebx, eax
        } while (ebx !== 0);                            // 0x45f8ec..0x45f8ee: test ebx, ebx; jne 0x45f8ce
    }
    return eax;                                         // 0x45f8f0..0x45f8f3: ret (eax == 0)
}


// Port of sub_45f8f4 — PseudoC-result/sub_45f8f4.c; ghidra fcn.0045f8f4.c; disasm 0x45f8f4
// __thiscall, ret 4: ecx = CList, s0 = first flag. Returns 0 if the list is empty, else the head
// node item (op 4) when s0 != 0, or the next node item (op 5) when s0 == 0.
export function sub_45f8f4(ecx, s0) {
    const ebx = ecx;                                    // 0x45f8f9: mov ebx, ecx
    // 0x45f8fb..0x45f905: mov ecx, ebx; call 0x414d80; test ax, ax; jne 0x45f90f
    if ((sub_414d80(ebx) & 0xffff) === 0) {
        return 0;                                       // 0x45f907: xor eax, eax
    }
    let esi;
    if (s0 !== 0) {                                     // 0x45f90f..0x45f913: cmp dword [ebp+0x8], 0x0; je 0x45f922
        esi = sub_41f3c2(ebx, 4);                       // 0x45f915..0x45f91e: push 0x4; mov ecx, ebx; call 0x41f3c2; mov esi, eax
    } else {
        esi = sub_41f3c2(ebx, 5);                       // 0x45f922..0x45f92b: push 0x5; mov ecx, ebx; call 0x41f3c2; mov esi, eax
    }
    return esi;                                         // 0x45f92d: mov eax, esi
}


// Port of sub_45f935 — PseudoC-result/sub_45f935.c; ghidra fcn.0045f935.c; disasm 0x45f935
// __thiscall, ret 4: ecx = CList (+0x288 list), s0 = id. Returns 1 if a CRefItem_48e4bc node has
// sub_45f9b0(node) (+0x134) == s0, else 0.
export function sub_45f935(ecx, s0) {
    const esi = ecx;                                    // 0x45f93b: mov esi, ecx
    const edi = s0;                                     // 0x45f93d: mov edi, [ebp+0x8]
    let ebx = sub_45f8f4(esi, 1);                       // 0x45f940..0x45f949: push 0x1; mov ecx, esi; call 0x45f8f4; mov ebx, eax
    while (ebx !== 0) {                                 // 0x45f94b..0x45f94d / 0x45f97a..0x45f97c: test ebx, ebx
        if (sub_45f9b0(ebx) === edi) {                  // 0x45f958..0x45f961: mov ecx, ebx; call 0x45f9b0; cmp eax, edi; jne 0x45f96f
            return 1;                                   // 0x45f963: mov eax, 0x1
        }
        ebx = sub_45f8f4(esi, 0);                       // 0x45f96f..0x45f978: push 0x0; mov ecx, esi; call 0x45f8f4; mov ebx, eax
    }
    return 0;                                           // 0x45f94f: xor eax, eax
}


// Port of sub_45f9b0 — PseudoC-result/sub_45f9b0.c; ghidra fcn.0045f9b0.c; disasm 0x45f9b0
// __fastcall getter: CRefItem_48e4bc +0x134 (stored from the ctor's s2, sub_45f5a0 0x45f5d6).
export function sub_45f9b0(ecx) {
    // 0x45f9b4..0x45f9ba: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov eax, [eax+0x134]
    return ecx.field_0x134;
}


// Port of sub_45fa40 — PseudoC-result/sub_45fa40.c; ghidra fcn.0045fa40.c; disasm 0x45fa40
// __thiscall, ret 4: ecx = CRefItem_48e4c4, s0 = message object (ecx of sub_43f643; deleted on match).
// Decodes s0 with sub_43f643; when it succeeds and its id matches +0x68, refreshes the item
// (+0x70 = 1, name +0x8, text +0x59), deletes s0 and returns 1. Otherwise returns 0 (s0 not deleted).
export function sub_45fa40(ecx, s0) {
    const ebx = ecx;                                    // 0x45fa48: mov ebx, ecx
    const esi = s0;                                     // 0x45fa4a: mov esi, [ebp+0x8]
    const var_8 = localRef(0);                          // [ebp-0x8] dword (written by sub_43f643, never read here)
    const var_4 = localRef(0);                          // [ebp-0x4] dword
    const var_64 = new Int8Array(0x50);                 // [ebp-0x64..ebp-0x15]: 0x50-byte stack char buffer (sub esp, 0x64 frame)
    const var_14 = new Int8Array(0xc);                  // [ebp-0x14..ebp-0x9]: 0xc-byte stack char buffer
    // 0x45fa4d..0x45fa5f: push &var_14; push &var_64; push &var_4; push &var_8; mov ecx, esi; call 0x43f643
    const eax = sub_43f643(esi, var_8, var_4, var_64, var_14);
    if (eax === 0) {                                    // 0x45fa64..0x45fa66: test eax, eax; je 0x45faae
        return 0;                                       // 0x45faae: xor eax, eax
    }
    if (ebx.field_0x68 !== var_4.get()) {               // 0x45fa68..0x45fa6e: mov ecx, [ebx+0x68]; cmp ecx, [ebp-0x4]; jne 0x45faae
        return 0;                                       // 0x45faae: xor eax, eax
    }
    ebx.field_0x70 = 1;                                 // 0x45fa70..0x45fa75: mov ecx, 0x1; mov [ebx+0x70], ecx
    // UNVERIFIED: original can overflow field_0x8 (20 bytes, Network.md:1873) here — the source is a 0x50-byte buffer (X8).
    sub_469210(ebx.field_0x8, var_64);                  // 0x45fa78..0x45fa80: push &var_64; push &[ebx+0x8]; call 0x469210 (strcpy)
    sub_469210(ebx.field_0x59, var_14);                 // 0x45fa85..0x45fa8d: push &var_14; push &[ebx+0x59]; call 0x469210 (strcpy)
    if (esi !== 0) {                                    // 0x45fa92..0x45fa94: test esi, esi; je 0x45fa9e
        esi.vt0(1);                        // 0x45fa96..0x45fa9c: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
    }
    // 0x45fa9e: add esp, 0x10 (two strcpy calls)
    return 1;                                           // 0x45faa1: mov eax, 0x1
}


// Port of sub_45fab8 — PseudoC-result/sub_45fab8.c; ghidra fcn.0045fab8.c; disasm 0x45fab8
// __fastcall: init of the embedded CList at +0x2a8 (UIObjectsBig.md:581). Returns this.
export function sub_45fab8(ecx) {
    const var_4 = ecx;                                  // 0x45fabc: mov [ebp-0x4], ecx
    sub_41f2b0(var_4);                                  // 0x45fabf..0x45fac2: mov ecx, [ebp-0x4]; call 0x41f2b0
    return var_4;                                       // 0x45fac7: mov eax, [ebp-0x4]
}


// Port of sub_45fad0 — PseudoC-result/sub_45fad0.c; ghidra fcn.0045fad0.c; disasm 0x45fad0
// __fastcall: destroy of the CList at +0x2a8 — unlink and delete every head node, then sub_41f2c7.
export function sub_45fad0(ecx) {
    const esi = ecx;                                    // 0x45fad5: mov esi, ecx
    let ebx = sub_41f3c2(esi, 4);                       // 0x45fad7..0x45fae0: push 0x4; mov ecx, esi; call 0x41f3c2; mov ebx, eax
    if (ebx !== 0) {                                    // 0x45fae2..0x45fae4: test ebx, ebx; je 0x45fb08
        do {
            sub_41f670(esi);                            // 0x45fae6..0x45fae8: mov ecx, esi; call 0x41f670
            if (ebx !== 0) {                            // 0x45faed..0x45faef: test ebx, ebx; je 0x45faf9
                ebx.vt0(1);                // 0x45faf1..0x45faf7: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
            }
            ebx = sub_41f3c2(esi, 4);                   // 0x45faf9..0x45fb02: push 0x4; mov ecx, esi; call 0x41f3c2; mov ebx, eax
        } while (ebx !== 0);                            // 0x45fb04..0x45fb06: test ebx, ebx; jne 0x45fae6
    }
    sub_41f2c7(esi);                                    // 0x45fb08..0x45fb0a: mov ecx, esi; call 0x41f2c7
    return; // eax not set: original returns caller's stale eax (0x45fb12: ret after sub_41f2c7, which returns none)
}


// Port of sub_45fb13 — PseudoC-result/sub_45fb13.c; ghidra fcn.0045fb13.c; disasm 0x45fb13
// __thiscall, ret 4: ecx = CList (+0x2a8 list), s0 = CRefItem_48e4c4 to insert in name order.
// Finds the first node whose name (sub_436db0) compares > the new item's name (strcmp) and inserts
// before it (mode 4 if it is the head, mode 6 otherwise); appends (mode 8) if none. The item is
// deleted if the insert fails.
export function sub_45fb13(ecx, s0) {
    const edi = ecx;                                    // 0x45fb1a: mov edi, ecx
    const esi = s0;                                     // 0x45fb1c: mov esi, [ebp+0x8]
    let var_4 = 1;                                      // 0x45fb1f: mov dword [ebp-0x4], 0x1
    let eax = sub_41f3c2(edi, 4);                       // 0x45fb26..0x45fb2a: push 0x4; mov ecx, edi; call 0x41f3c2
    let ebx = eax;                                      // 0x45fb2f: mov ebx, eax
    let found = false;                                  // (control flow: reached 0x45fb80)
    while (ebx !== 0) {                                 // 0x45fb31..0x45fb33 / 0x45fb7a..0x45fb7c: test ebx, ebx
        // 0x45fb4e..0x45fb5e: mov ecx, esi; call 0x436db0; push eax; mov ecx, ebx; call 0x436db0; push eax; call 0x4691c0 (strcmp)
        const a = sub_436db0(esi);
        const b = sub_436db0(ebx);
        eax = sub_4691c0(b, a);
        // 0x45fb63..0x45fb6a: add esp, 0x8; xor ecx, ecx; cmp eax, ecx; jg 0x45fb80 (signed)
        if (eax > 0) {
            found = true;
            break;
        }
        var_4 = 0;                                      // 0x45fb6c: mov [ebp-0x4], ecx (0)
        eax = sub_41f3c2(edi, 5);                       // 0x45fb6f..0x45fb73: push 0x5; mov ecx, edi; call 0x41f3c2
        ebx = eax;                                      // 0x45fb78: mov ebx, eax
    }
    if (!found) {
        eax = sub_41f3e0(edi, 8, esi);                  // 0x45fb35..0x45fb3a: push esi; push 0x8; mov ecx, edi; call 0x41f3e0
        if ((eax & 0xffff) === 1) {                     // 0x45fb3f..0x45fb43: cmp ax, 0x1; jne 0x45fba7
            return eax;                                 // 0x45fb45..0x45fb4b: ret 0x4
        }
    } else if (var_4 !== 0) {                           // 0x45fb80..0x45fb83: cmp [ebp-0x4], ecx (0); je 0x45fb97
        eax = sub_41f3e0(edi, 4, esi);                  // 0x45fb85..0x45fb8a: push esi; push 0x4; mov ecx, edi; call 0x41f3e0
        if ((eax & 0xffff) === 1) {                     // 0x45fb8f..0x45fb95: cmp ax, 0x1; je 0x45fb45; jmp 0x45fba7
            return eax;                                 // 0x45fb45..0x45fb4b: ret 0x4
        }
    } else {
        eax = sub_41f3e0(edi, 6, esi);                  // 0x45fb97..0x45fb9c: push esi; push 0x6; mov ecx, edi; call 0x41f3e0
        if ((eax & 0xffff) === 1) {                     // 0x45fba1..0x45fba5: cmp ax, 0x1; je 0x45fb45
            return eax;                                 // 0x45fb45..0x45fb4b: ret 0x4
        }
    }
    // 0x45fba7:
    if (esi !== 0) {                                    // 0x45fba7..0x45fba9: test esi, esi; je 0x45fb45
        eax = esi.vt0(1);                  // 0x45fbab..0x45fbb1: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
    }
    return eax;                                         // 0x45fbb3 -> 0x45fb45..0x45fb4b: ret 0x4
}


// Port of sub_45fbb5 — PseudoC-result/sub_45fbb5.c; ghidra fcn.0045fbb5.c; disasm 0x45fbb5
// __thiscall, ret 4: ecx = CList (+0x2a8 list), s0 = first flag. Returns head item (op 4) when
// s0 != 0, else the next item (op 5).
export function sub_45fbb5(ecx, s0) {
    const var_4 = ecx;                                  // 0x45fbb9: mov [ebp-0x4], ecx
    if (s0 !== 0) {                                     // 0x45fbbc..0x45fbc0: cmp dword [ebp+0x8], 0x0; je 0x45fbd2
        return sub_41f3c2(var_4, 4);                    // 0x45fbc2..0x45fbc7: push 0x4; mov ecx, [ebp-0x4]; call 0x41f3c2
    }
    return sub_41f3c2(var_4, 5);                        // 0x45fbd2..0x45fbd7: push 0x5; mov ecx, [ebp-0x4]; call 0x41f3c2
}


// Port of sub_45fbe2 — PseudoC-result/sub_45fbe2.c; ghidra fcn.0045fbe2.c; disasm 0x45fbe2
// __thiscall, ret 4: ecx = CList (+0x2a8 list), s0 = message object. Offers s0 to every
// CRefItem_48e4c4 node (sub_45fa40); if none accepts it, builds a new CRefItem_48e4c4 from it and
// inserts it in name order (sub_45fb13).
export function sub_45fbe2(ecx, s0) {
    const edi = ecx;                                    // 0x45fbe8: mov edi, ecx
    let esi = s0;                                       // 0x45fbea: mov esi, [ebp+0x8]
    let eax = sub_41f3c2(edi, 4);                       // 0x45fbed..0x45fbf1: push 0x4; mov ecx, edi; call 0x41f3c2
    let ebx = eax;                                      // 0x45fbf6: mov ebx, eax
    while (ebx !== 0) {                                 // 0x45fbf8..0x45fbfa / 0x45fc5b..0x45fc5d: test ebx, ebx
        eax = sub_45fa40(ebx, esi);                     // 0x45fc34..0x45fc37: push esi; mov ecx, ebx; call 0x45fa40
        if (eax !== 0) {                                // 0x45fc3c..0x45fc3e: test eax, eax; jne 0x45fc57
            esi = 0;                                    // 0x45fc57: xor esi, esi
            ebx = 0;                                    // 0x45fc59: xor ebx, ebx
        } else {
            eax = sub_41f3c2(edi, 5);                   // 0x45fc40..0x45fc44: push 0x5; mov ecx, edi; call 0x41f3c2
            ebx = eax;                                  // 0x45fc49: mov ebx, eax
        }
    }
    // 0x45fbfc:
    if (esi === 0) {                                    // 0x45fbfc..0x45fbfe: test esi, esi; je 0x45fc2d
        return eax;                                     // 0x45fc2d..0x45fc31: ret 0x4
    }
    ebx = sub_46a378(0x88);                             // 0x45fc00..0x45fc0d: push 0x88; call operator new; mov ebx, eax
    zeroInit(ebx, 'CRefItem_48e4c4');                   // decision X2: new memory is zero-filled
    eax = ebx;
    if (ebx !== 0) {                                    // 0x45fc0f..0x45fc11: test ebx, ebx; je 0x45fc1d
        eax = sub_45f9d0(ebx, esi);                     // 0x45fc13..0x45fc16: push esi; mov ecx, ebx; call 0x45f9d0
        ebx = eax;                                      // 0x45fc1b: mov ebx, eax
    }
    if (ebx !== 0) {                                    // 0x45fc1d..0x45fc1f: test ebx, ebx; jne 0x45fc4d
        eax = sub_45fb13(edi, ebx);                     // 0x45fc4d..0x45fc50: push ebx; mov ecx, edi; call 0x45fb13
        return eax;                                     // 0x45fc55 -> 0x45fc2d: ret 0x4
    }
    if (esi !== 0) {                                    // 0x45fc21..0x45fc23: test esi, esi; je 0x45fc2d
        eax = esi.vt0(1);                  // 0x45fc25..0x45fc2b: push 0x1; mov ecx, esi; call [[esi]] (deleting dtor)
    }
    return eax;                                         // 0x45fc2d..0x45fc31: ret 0x4
}


// Port of sub_45fc61 — PseudoC-result/sub_45fc61.c; ghidra fcn.0045fc61.c; disasm 0x45fc61
// __fastcall (ecx = CList, +0x2a8 list): deletes every node whose sub_45fd10 (+0x70 flag) is 0, then
// clears the flag on all remaining nodes (sub_45fd30). Plain ret.
export function sub_45fc61(ecx) {
    const esi = ecx;                                    // 0x45fc66: mov esi, ecx
    let eax = sub_41f3c2(esi, 4);                       // 0x45fc68..0x45fc6c: push 0x4; mov ecx, esi; call 0x41f3c2
    let ebx = eax;                                      // 0x45fc71: mov ebx, eax
    while (ebx !== 0) {                                 // 0x45fc73..0x45fc75 / 0x45fcd6..0x45fcd8: test ebx, ebx
        eax = sub_45fd10(ebx);                          // 0x45fca0..0x45fca2: mov ecx, ebx; call 0x45fd10
        if (eax === 0) {                                // 0x45fca7..0x45fca9: test eax, eax; jne 0x45fccb
            sub_41f670(esi);                            // 0x45fcab..0x45fcad: mov ecx, esi; call 0x41f670
            if (ebx !== 0) {                            // 0x45fcb2..0x45fcb4: test ebx, ebx; je 0x45fcbe
                ebx.vt0(1);                // 0x45fcb6..0x45fcbc: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
            }
            eax = sub_41f3c2(esi, 4);                   // 0x45fcbe..0x45fcc2: push 0x4; mov ecx, esi; call 0x41f3c2
            ebx = eax;                                  // 0x45fcc7: mov ebx, eax
        } else {
            eax = sub_41f3c2(esi, 5);                   // 0x45fccb..0x45fccf: push 0x5; mov ecx, esi; call 0x41f3c2
            ebx = eax;                                  // 0x45fcd4: mov ebx, eax
        }
    }
    // 0x45fc77:
    eax = sub_41f3c2(esi, 4);                           // 0x45fc77..0x45fc7b: push 0x4; mov ecx, esi; call 0x41f3c2
    ebx = eax;                                          // 0x45fc80: mov ebx, eax
    if (ebx !== 0) {                                    // 0x45fc82..0x45fc84: test ebx, ebx; je 0x45fc9c
        do {
            sub_45fd30(ebx);                            // 0x45fc86..0x45fc88: mov ecx, ebx; call 0x45fd30
            eax = sub_41f3c2(esi, 5);                   // 0x45fc8d..0x45fc91: push 0x5; mov ecx, esi; call 0x41f3c2
            ebx = eax;                                  // 0x45fc96: mov ebx, eax
        } while (ebx !== 0);                            // 0x45fc98..0x45fc9a: test ebx, ebx; jne 0x45fc86
    }
    return eax;                                         // 0x45fc9c..0x45fc9f: ret (eax == 0)
}


// Port of sub_4603a2 — PseudoC-result/sub_4603a2.c; ghidra fcn.004603a2.c; disasm 0x4603a2
// __stdcall, ret 8: s0 = x (low word read, movzx), s1 = y (low word read, movzx). If the point lies
// strictly inside the rectangle (0x48e4dc, 0x48e4e0)-(0x48e4e4, 0x48e4e8) (read-only int32 globals,
// file values 350, 468, 450, 493), calls sub_41d670(app, 0, 0) and returns 1; else returns 0.
export function sub_4603a2(s0, s1) {
    let eax = s1 & 0xffff;                              // 0x4603a5: movzx eax, word [ebp+0xc]
    if (eax <= ro_i32(0x48e4e0)) return 0;              // 0x4603a9..0x4603af: cmp eax, [0x48e4e0]; jle 0x4603e5 (signed)
    if (eax >= ro_i32(0x48e4e8)) return 0;              // 0x4603b1..0x4603b7: cmp eax, [0x48e4e8]; jge 0x4603e5 (signed)
    eax = s0 & 0xffff;                                  // 0x4603b9: movzx eax, word [ebp+0x8]
    if (eax <= ro_i32(0x48e4dc)) return 0;              // 0x4603bd..0x4603c3: cmp eax, [0x48e4dc]; jle 0x4603e5 (signed)
    if (eax >= ro_i32(0x48e4e4)) return 0;              // 0x4603c5..0x4603cb: cmp eax, [0x48e4e4]; jge 0x4603e5 (signed)
    sub_41d670(G.data_477994, 0, 0);                    // 0x4603cd..0x4603d7: push 0x0; push 0x0; mov ecx, [0x477994]; call 0x41d670
    return 1;                                           // 0x4603dc: mov eax, 0x1
}


// Port of sub_4610c8 — PseudoC-result/sub_4610c8.c; ghidra fcn.004610c8.c; disasm 0x4610c8
// __fastcall (ecx = CRefItem_48e7f4 pending-packet record: +0x8 last send tick, +0xc packet,
// +0x10 send count). Resends the packet when >2000 ms have passed: builds a CBuffer256 copy and
// submits it to the app's communication object (sub_419160). Plain ret.
export function sub_4610c8(ecx) {
    const esi = ecx;                                    // 0x4610d1: mov esi, ecx
    let eax = sub_419160(G.data_477994);                // 0x4610d3..0x4610d9: mov ecx, [0x477994]; call 0x419160
    const edi = eax;                                    // 0x4610de: mov edi, eax
    if (edi === 0) {                                    // 0x4610e0..0x4610e2: test edi, edi; je 0x461178
        return eax;                                     // 0x461178..0x46117e: ret
    }
    eax = sub_408b87();                                 // 0x4610e8: call 0x408b87 (GetTickCount)
    const lim = (esi.field_0x8 + 0x7d0) | 0;            // 0x4610ed..0x4610f0: mov ecx, [esi+0x8]; add ecx, 0x7d0
    if ((eax | 0) <= lim) {                             // 0x4610f6..0x4610f8: cmp eax, ecx; jle 0x461178 (signed)
        return eax;                                     // 0x461178..0x46117e: ret
    }
    let ebx = sub_46a378(0x11c);                        // 0x4610fa..0x461107: push 0x11c; call operator new; mov ebx, eax
    zeroInit(ebx, 'CBuffer256');                        // decision X2: new memory is zero-filled (ctor sub_43e618, _owners_final.json)
    eax = ebx;
    if (ebx !== 0) {                                    // 0x461109..0x46110b: test ebx, ebx; je 0x461116
        eax = sub_43e618(ebx);                          // 0x46110d..0x46110f: mov ecx, ebx; call 0x43e618
        ebx = eax;                                      // 0x461114: mov ebx, eax
    }
    if (ebx === 0) {                                    // 0x461116..0x461118: test ebx, ebx; je 0x461178
        return eax;                                     // 0x461178..0x46117e: ret
    }
    // 0x46111a..0x46111d: lea ecx, [esi+0xc]; mov [ebp-0x4], ecx (var_4 = &esi->field_0xc, only dereferenced)
    const a = sub_4421d0(esi.field_0xc);                // 0x461120..0x461122: mov ecx, [ecx]; call 0x4421d0; 0x461127: push eax
    const b = sub_4421f0(esi.field_0xc);                // 0x461128..0x46112d: mov ecx, [ebp-0x4]; mov ecx, [ecx]; call 0x4421f0; 0x461132: push eax
    sub_43f5a5(ebx, b, a);                              // 0x461133..0x461135: mov ecx, ebx; call 0x43f5a5
    const var_14 = new Int8Array(0x10);                 // [ebp-0x14..ebp-0x5]: 16-byte stack buffer (memcpy'd by sub_41f0b0 from the packet's +0x10c)
    sub_41f0b0(esi.field_0xc, var_14);                  // 0x46113a..0x461143: lea ecx, [ebp-0x14]; push ecx; mov edx, [ebp-0x4]; mov ecx, [edx]; call 0x41f0b0
    sub_4191e0(ebx, var_14);                            // 0x461148..0x46114e: lea ecx, [ebp-0x14]; push ecx; mov ecx, ebx; call 0x4191e0
    eax = sub_4420a5(edi, ebx);                         // 0x461153..0x461156: push ebx; mov ecx, edi; call 0x4420a5
    if (eax === 0) {                                    // 0x46115b..0x46115d: test eax, eax; jne 0x46116d
        if (ebx !== 0) {                                // 0x46115f..0x461161: test ebx, ebx; je 0x461178
            eax = ebx.vt0(1);              // 0x461163..0x461169: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
        }
        return eax;                                     // 0x46116b -> 0x461178..0x46117e: ret
    }
    eax = sub_408b87();                                 // 0x46116d: call 0x408b87 (GetTickCount)
    esi.field_0x8 = eax | 0;                            // 0x461172: mov [esi+0x8], eax
    esi.field_0x10 = (esi.field_0x10 + 1) | 0;          // 0x461175: inc dword [esi+0x10]
    return eax;                                         // 0x461178..0x46117e: ret
}


// Port of sub_4614f0 — PseudoC-result/sub_4614f0.c; ghidra fcn.004614f0.c; disasm 0x4614f0
// __fastcall getter: CRefItem_48e7f4 +0x10 (send count; caller sub_461350 0x46149c compares with 5).
export function sub_4614f0(ecx) {
    // 0x4614f4..0x4614fa: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov eax, [eax+0x10]
    return ecx.field_0x10;
}


// Port of sub_461660 — PseudoC-result/sub_461660.c; ghidra fcn.00461660.c; disasm 0x461660
// cdecl, no params, plain ret. AI LCG (state 0x491178, Players.md:275): s = s*0x41c64e6d + 0x3039;
// return hi16(s) & 0x7fff.
export function sub_461660() {
    // 0x461663..0x46166d: imul eax, [0x491178], 0x41c64e6d; mov [0x491178], eax
    const eax = Math.imul(G.data_491178, 0x41c64e6d);
    G.data_491178 = eax;
    G.data_491178 = (G.data_491178 + 0x3039) | 0;       // 0x461672: add dword [0x491178], 0x3039
    // 0x46167c: mov ax, word [0x49117a] (high word of the state); 0x461682: and eax, 0x7fff
    // (the and clears eax's upper half, which held the imul result)
    return hi16u(G.data_491178) & 0x7fff;
}


// Port of sub_4643a0 — PseudoC-result/sub_4643a0.c; ghidra fcn.004643a0.c; disasm 0x4643a0
// __fastcall getter: CRefItem_48d620 +0x118 (16-bit).
export function sub_4643a0(ecx) {
    // 0x4643a4..0x4643aa: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov ax, word [eax+0x118]
    // UNVERIFIED: only ax is written; the upper 16 bits of eax are the high half of the `this` pointer
    // (not representable). _abi.json lists returns: eax; the caller sub_464213 (0x464236) pushes the full
    // eax to sub_464160. The stored 16-bit value is returned.
    return ecx.field_0x118;
}


// Port of sub_4643c0 — PseudoC-result/sub_4643c0.c; ghidra fcn.004643c0.c; disasm 0x4643c0
// __fastcall: returns &this->field_0x108 (CRefItem_48d620 16-byte char array, Network.md:1229).
export function sub_4643c0(ecx) {
    // 0x4643c4..0x4643ca: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; add eax, 0x108
    return ecx.field_0x108;                             // pointer to the start of the embedded array (§12b)
}


// Port of sub_464440 — PseudoC-result/sub_464440.c; ghidra fcn.00464440.c; disasm 0x464440
// __fastcall getter: CRefItem_491440 +0x20 (timestamp; caller sub_464307 0x464350 adds 0x927c0).
export function sub_464440(ecx) {
    // 0x464444..0x46444a: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov eax, [eax+0x20]
    return ecx.field_0x20;
}
