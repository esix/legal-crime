// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 1: accessors, ctor sub_419337, destroy sub_4194f5, timer tuning sub_4198a0, licence click sub_4199f0,
// periodic tick sub_419a92, back-buffer clear / message sub_419c00.
//
// Representations used in this file:
//  - Embedded sub-objects (+0x68, +0xd450, +0xe8b8, +0x107d8, +0x10810, +0x10824, +0x10834) are the nested
//    objects created by zeroInit(…, 'CApp') (§4); `lea ecx,[this+off]` / `add eax, off` → `arg1.field_0xNN`.
//  - DirectDraw COM objects (+0x0 IDirectDraw, +0x4/+0x8 surfaces, +0xe4 IDirectSound) are host objects called
//    through `obj.vtable[off](obj, ...)` (§5), as in free_402000.js / C45fd50.js.
//  - Win32 locals (SIZE, DDBLTFX) are zeroInit({}, 'W32_SIZE' / 'W32_DDBLTFX') objects with SDK-offset
//    `field_0xNN` keys (_conventions.md §12d, _layouts_extra.json).
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { idiv32, localRef } from "../runtime/mem.js";
import { DeleteObject, GetTextExtentPoint32A, KillTimer, PostMessageA, SelectObject, SetTimer, Sleep } from "../runtime/win32.js";
import { sub_407397, sub_4076c0 } from "./C407300.js";
import { sub_408ea0, sub_408ef5, sub_408f60 } from "./C408ea0.js";
import { sub_43c891 } from "./C43c7f0_part1.js";
import { sub_464848 } from "./C4644a1.js";
import { sub_4681f8 } from "./C4681e0.js";
import { sub_405610, sub_414e20, sub_41eeb0 } from "./CAppConfig_part1.js";
import { sub_460b20, sub_460b36 } from "./CAppStats.js";
import { sub_41ee70, sub_41ee90, sub_461180, sub_4611b0, sub_4611f3, sub_461350 } from "./CAppSub107d8.js";
import { sub_45ef50, sub_45ef70 } from "./CAppSub10810.js";
import { sub_4641b4, sub_4641d0, sub_464307 } from "./CAppSub10834.js";
import { sub_43e0b0, sub_43e0d0 } from "./CAppSub68.js";
import { sub_41ab73 } from "./CApp_part2.js";
import { sub_41ea50 } from "./CApp_part6.js";
import { sub_419180, sub_41eed0, sub_4400f6, sub_440c40 } from "./CCListCommunication_part1.js";
import { sub_441e32 } from "./CCListCommunication_part3.js";
import { sub_409855 } from "./CGameScreen_part1.js";
import { sub_447bf4 } from "./CInfoWindow.js";
import { sub_417a32 } from "./CJoinGameScreen_part1.js";
import { sub_418b30 } from "./CJoinGameScreen_part2.js";
import { sub_45c8b1 } from "./CLicenceScreen.js";
import { sub_424880 } from "./CNewGameScreen_part1.js";
import { sub_426325 } from "./CNewGameScreen_part3.js";
import { sub_444920, sub_444936 } from "./CObjList444920.js";
import { sub_433250 } from "./CPreferencesScreen.js";
import { sub_41ee10 } from "./CSoundSlot.js";
import { sub_434260, sub_434700 } from "./CStartNetScreen_part1.js";
import { sub_436ae2 } from "./CStartNetScreen_part3.js";
import { sub_43a7c0, sub_43e618, sub_43f386 } from "./classes.ts";
import { sub_469274, sub_469380, sub_46a378, sub_46af0c, sub_46b8e8 } from "./crt.js";
import { sub_405766 } from "./free_402000.js";
import { sub_408b87 } from "./free_407e51.js";
import { sub_41a648 } from "./free_4167a0.js";
// </imports>

// Port of sub_4072c0 — PseudoC-result/sub_4072c0.c; ghidra fcn.004072c0.c; disasm 0x4072c0
// thiscall (this, s0), ret 4 (0x4072d6). Setter for +0xd874.
export function sub_4072c0(arg1, arg2) {
    arg1.field_0xd874 = arg2;           // 0x4072c7..0x4072cd: mov eax, [ebp+8]; mov [ecx+0xd874], eax
    return arg2;                        // eax = s0 (0x4072c7), not changed afterwards
}

// Port of sub_407800 — PseudoC-result/sub_407800.c; ghidra fcn.00407800.c; disasm 0x407800
// thiscall (this), ret (0x407810). Returns the primary surface pointer +0x4.
export function sub_407800(arg1) {
    return arg1.field_0x4;              // 0x40780a: mov eax, [eax+0x4]
}

// Port of sub_407820 — PseudoC-result/sub_407820.c; ghidra fcn.00407820.c; disasm 0x407820
// thiscall (this), ret (0x40782f). Returns the IDirectDraw pointer +0x0.
export function sub_407820(arg1) {
    return arg1.field_0x0;              // 0x40782a: mov eax, [eax]
}

// Port of sub_408d80 — PseudoC-result/sub_408d80.c; ghidra fcn.00408d80.c; disasm 0x408d80
// thiscall (this), ret (0x408dae). Returns 0x3f3 / +0xe89c when +0xe89c > 0, else 0xa.
export function sub_408d80(arg1) {
    const var_4 = arg1.field_0xe89c;    // 0x408d8c..0x408d94: mov eax, [eax+0xe89c]; mov [ebp-4], eax
    if (var_4 > 0) {                    // 0x408d92: test eax, eax; 0x408d97: jle 0x408da6 (signed)
        return idiv32(0x3f3, var_4, 0x408da2); // 0x408d99..0x408da2: mov eax, 0x3f3; mov ecx, [ebp-4]; cdq; idiv ecx
    }
    return 0xa;                         // 0x408da6: mov eax, 0xa
}

// Port of sub_408dd0 — PseudoC-result/sub_408dd0.c; ghidra fcn.00408dd0.c; disasm 0x408dd0
// thiscall (this), ret (0x408de0). Returns +0x4c (CGameScreen*).
export function sub_408dd0(arg1) {
    return arg1.field_0x4c;             // 0x408dda: mov eax, [eax+0x4c]
}

// Port of sub_408e80 — PseudoC-result/sub_408e80.c; ghidra fcn.00408e80.c; disasm 0x408e80
// thiscall (this), ret (0x408e93). Returns +0xe0 (comm object pointer).
export function sub_408e80(arg1) {
    return arg1.field_0xe0;             // 0x408e8a: mov eax, [eax+0xe0]
}

// Port of sub_414b20 — PseudoC-result/sub_414b20.c; ghidra fcn.00414b20.c; disasm 0x414b20
// thiscall (this), ret (0x414b33). Returns +0xd878 (CWorld*).
export function sub_414b20(arg1) {
    return arg1.field_0xd878;           // 0x414b2a: mov eax, [eax+0xd878]
}

// Port of sub_414b40 — PseudoC-result/sub_414b40.c; ghidra fcn.00414b40.c; disasm 0x414b40
// thiscall (this), ret (0x414b52). Returns &this+0xd450 (embedded CAppConfig).
export function sub_414b40(arg1) {
    return arg1.field_0xd450;           // 0x414b4a: add eax, 0xd450
}

// Port of sub_414b80 — PseudoC-result/sub_414b80.c; ghidra fcn.00414b80.c; disasm 0x414b80
// thiscall (this), ret (0x414b98). Resets the embedded CAppStats (+0xe8b8) via sub_460b36.
export function sub_414b80(arg1) {
    // 0x414b87..0x414b90: mov ecx, [ebp-4]; add ecx, 0xe8b8; call 0x460b36 (thiscall, plain ret)
    return sub_460b36(arg1.field_0xe8b8); // eax = result of sub_460b36, not changed afterwards
}

// Port of sub_414e50 — PseudoC-result/sub_414e50.c; ghidra fcn.00414e50.c; disasm 0x414e50
// thiscall (this), ret (0x414e62). Returns &this+0xe8b8 (embedded CAppStats).
export function sub_414e50(arg1) {
    return arg1.field_0xe8b8;           // 0x414e5a: add eax, 0xe8b8
}

// Port of sub_414e70 — PseudoC-result/sub_414e70.c; ghidra fcn.00414e70.c; disasm 0x414e70
// thiscall (this), ret (0x414e87). Returns 1 if +0xd884 (CInfoWindow*) is non-NULL, else 0.
export function sub_414e70(arg1) {
    // 0x414e7a: cmp dword [eax+0xd884], 1 — CF = (ptr <u 1) = (ptr == NULL)
    const cf = (arg1.field_0xd884 === 0) ? 1 : 0;
    // 0x414e81: sbb eax, eax (eax = -CF); 0x414e83: inc eax
    return ((-cf) + 1) | 0;
}

// Port of sub_419020 — PseudoC-result/sub_419020.c; ghidra fcn.00419020.c; disasm 0x419020
// thiscall (this), ret (0x419033). Getter for +0xd874.
export function sub_419020(arg1) {
    return arg1.field_0xd874;           // 0x41902a: mov eax, [eax+0xd874]
}

// Port of sub_419100 — PseudoC-result/sub_419100.c; ghidra fcn.00419100.c; disasm 0x419100
// thiscall (this), ret (0x419112). Returns &this+0x10834 (embedded CAppSub10834).
export function sub_419100(arg1) {
    return arg1.field_0x10834;          // 0x41910a: add eax, 0x10834
}

// Port of sub_419120 — PseudoC-result/sub_419120.c; ghidra fcn.00419120.c; disasm 0x419120
// thiscall (this), ret (0x419130). Returns &this+0x68 (embedded CAppSub68).
export function sub_419120(arg1) {
    return arg1.field_0x68;             // 0x41912a: add eax, 0x68
}

// Port of sub_419160 — PseudoC-result/sub_419160.c; ghidra fcn.00419160.c; disasm 0x419160
// thiscall (this), ret (0x419170). Returns +0x64 (CCListCommunication*).
export function sub_419160(arg1) {
    return arg1.field_0x64;             // 0x41916a: mov eax, [eax+0x64]
}

// Port of sub_419337 — PseudoC-result/sub_419337.c; ghidra fcn.00419337.c; disasm 0x419337
// CApp ctor: thiscall (this), plain ret (0x4194f4), returns this. Alloc site 0x41ec48 in sub_41ebd5
// (sub_46a378(0x10844) + zeroInit there, decision X2).
export function sub_419337(arg1) {
    const ebx = arg1;                                   // 0x41933b: mov ebx, ecx
    sub_43e0b0(ebx.field_0x68);                         // 0x41933d..0x419340: lea ecx, [ebx+0x68]; call 0x43e0b0
    // 0x419345..0x41935d: push 0; push 0x408550; push 0xcd; push 0x108; push &this[0xe8]; call sub_46b8e8
    // (cdecl __vec_ctor; its 0x14 bytes are popped at 0x4194ed). 0xcd CSoundSlot, stride 0x108, ctor sub_408550, no dtor.
    sub_46b8e8(ebx.field_0xe8, 0x108, 0xcd, 0x408550, 0);
    sub_405610(ebx.field_0xd450);                       // 0x419362..0x419368: lea ecx, [ebx+0xd450]; call 0x405610
    sub_460b20(ebx.field_0xe8b8);                       // 0x41936d..0x419373: lea ecx, [ebx+0xe8b8]; call 0x460b20
    sub_461180(ebx.field_0x107d8);                      // 0x419378..0x41937e: lea ecx, [ebx+0x107d8]; call 0x461180
    sub_45ef50(ebx.field_0x10810);                      // 0x419383..0x419389: lea ecx, [ebx+0x10810]; call 0x45ef50
    sub_444920(ebx.field_0x10824);                      // 0x41938e..0x419394: lea ecx, [ebx+0x10824]; call 0x444920
    sub_4641b4(ebx.field_0x10834);                      // 0x419399..0x41939f: lea ecx, [ebx+0x10834]; call 0x4641b4
    ebx.field_0x0 = 0;                                  // 0x4193a4: mov dword [ebx], 0
    ebx.field_0x4 = 0;                                  // 0x4193aa: mov dword [ebx+0x4], 0
    ebx.field_0x8 = 0;                                  // 0x4193b1: mov dword [ebx+0x8], 0
    const eax = 0;                                      // 0x4193b8: xor eax, eax
    ebx.field_0xc = eax;                                // 0x4193ba
    ebx.field_0x10 = eax;                               // 0x4193bd
    ebx.field_0x14 = eax;                               // 0x4193c0
    ebx.field_0x18 = eax;                               // 0x4193c3
    ebx.field_0x1c = eax;                               // 0x4193c6
    ebx.field_0x24 = eax;                               // 0x4193c9
    ebx.field_0x28 = eax;                               // 0x4193cc
    ebx.field_0x2c = eax;                               // 0x4193cf
    ebx.field_0x30 = eax;                               // 0x4193d2
    ebx.field_0x34 = eax;                               // 0x4193d5
    ebx.field_0x38 = eax;                               // 0x4193d8
    ebx.field_0x3c = eax;                               // 0x4193db
    ebx.field_0x40 = eax;                               // 0x4193de
    ebx.field_0x48 = eax;                               // 0x4193e1
    ebx.field_0x4c = eax;                               // 0x4193e4
    ebx.field_0x44 = eax;                               // 0x4193e7
    ebx.field_0x50 = eax;                               // 0x4193ea
    ebx.field_0x54 = eax;                               // 0x4193ed
    ebx.field_0x58 = eax;                               // 0x4193f0
    ebx.field_0x5c = eax;                               // 0x4193f3
    ebx.field_0x60 = eax;                               // 0x4193f6
    ebx.field_0x64 = eax;                               // 0x4193f9
    ebx.field_0xd878 = eax;                             // 0x4193fc
    ebx.field_0x20 = eax;                               // 0x419402
    ebx.field_0xe4 = eax;                               // 0x419405
    ebx.field_0xd874 = eax;                             // 0x41940b
    ebx.field_0xd880 = eax;                             // 0x419411
    ebx.field_0x7c = sub_408b87() | 0;                  // 0x419417..0x41941c: call 0x408b87 (GetTickCount); mov [ebx+0x7c], eax
    ebx.field_0xd4 = 0;                                 // 0x41941f
    ebx.field_0xd8 = 0;                                 // 0x419429
    ebx.field_0xe0 = 0;                                 // 0x419433
    ebx.field_0xd87c = 0;                               // 0x41943d
    ebx.field_0xd884 = 0;                               // 0x419447
    ebx.field_0xd888 = 0;                               // 0x419451
    ebx.field_0xe894 = 0x64;                            // 0x41945b: mov dword [ebx+0xe894], 0x64
    ebx.field_0xe89c = 0x7e;                            // 0x419465: mov dword [ebx+0xe89c], 0x7e
    ebx.field_0xe8ac = 0;                               // 0x41946f
    ebx.field_0xe8b0 = 0;                               // 0x419479
    ebx.field_0xe8a0 = 0;                               // 0x419483
    ebx.field_0xe8a4 = 0;                               // 0x41948d
    ebx.field_0xe8a8 = -1;                              // 0x419497: mov dword [ebx+0xe8a8], 0xffffffff
    ebx.field_0xe898 = 0x32;                            // 0x4194a1: mov dword [ebx+0xe898], 0x32
    ebx.field_0xe8b4 = 0;                               // 0x4194ab
    ebx.field_0xe890 = 0;                               // 0x4194b5
    const eax_2 = 0xa;                                  // 0x4194bf: mov eax, 0xa
    ebx.field_0x107d0 = eax_2;                          // 0x4194c4
    ebx.field_0x107d4 = eax_2;                          // 0x4194ca
    ebx.field_0x10808 = -10000;                         // 0x4194d0: mov dword [ebx+0x10808], 0xffffd8f0
    ebx.field_0xd0 = 0x2a08;                            // 0x4194da: mov word [ebx+0xd0], 0x2a08
    ebx.field_0x1080c = 0;                              // 0x4194e3: mov dword [ebx+0x1080c], 0
    return ebx;                                         // 0x4194f0: mov eax, ebx
}

// Port of sub_4194f5 — PseudoC-result/sub_4194f5.c; ghidra fcn.004194f5.c; disasm 0x4194f5
// CApp destroy (called by sub_419251 before operator delete): thiscall (this), plain ret (0x41989f).
export function sub_4194f5(arg1) {
    const ebx = arg1;                                   // 0x4194ff: mov ebx, ecx
    // +0xd884 (CInfoWindow): 0x419501..0x419532
    if (ebx.field_0xd884) {                             // 0x419507..0x419511: mov ecx, [eax]; test; je 0x419538
        if (ebx.field_0xd884) {                         // 0x419513..0x419515: test ecx, ecx; je 0x41952c
            sub_447bf4(ebx.field_0xd884);               // 0x419517: call 0x447bf4 (ecx = ptr)
            sub_46af0c(ebx.field_0xd884);               // 0x41951c..0x419524: push dword [eax]; call operator delete
        }
        ebx.field_0xd884 = 0;                           // 0x41952c..0x419532: mov dword [eax], 0
    }
    // +0x64 (CCListCommunication): 0x419538..0x419573
    if (ebx.field_0x64) {                               // 0x41953b..0x419545: mov ecx, [eax]; test; je 0x419579
        sub_441e32(ebx.field_0x64);                     // 0x419547: call 0x441e32 (ecx = ptr)
        if (ebx.field_0x64) {                           // 0x41954c..0x419556: mov ecx, [eax]; test; je 0x41956d
            sub_4400f6(ebx.field_0x64);                 // 0x419558: call 0x4400f6
            sub_46af0c(ebx.field_0x64);                 // 0x41955d..0x419565: push dword [eax]; call operator delete
        }
        ebx.field_0x64 = 0;                             // 0x41956d..0x419573
    }
    // +0xe0 (comm object, polymorphic): 0x419579..0x41958f
    if (ebx.field_0xe0) {                               // 0x419579..0x419581: test eax, eax; je 0x419599
        if (ebx.field_0xe0) {                           // 0x419583..0x419585: test eax, eax; je 0x41958f
            const eax = ebx.field_0xe0;
            eax.vt0(1);                    // 0x419587..0x41958d: push 1; mov ecx, eax; call [vt+0] (deleting dtor)
        }
        ebx.field_0xe0 = 0;                             // 0x41958f
    }
    // +0xd878 (CWorld): 0x419599..0x4195c1
    if (ebx.field_0xd878) {                             // 0x41959f..0x4195a6
        if (ebx.field_0xd878) {                         // 0x4195a8..0x4195aa
            sub_43a7c0(ebx.field_0xd878);               // 0x4195ac: call 0x43a7c0 (non-virtual dtor)
            sub_46af0c(ebx.field_0xd878);               // 0x4195b1..0x4195b6
        }
        ebx.field_0xd878 = 0;                           // 0x4195be..0x4195c1
    }
    // Fonts +0x50..+0x60: DeleteObject (import 0x401f5c)
    if (ebx.field_0x50) {                               // 0x4195c7..0x4195cc
        DeleteObject(ebx.field_0x50);                   // 0x4195ce..0x4195cf
        ebx.field_0x50 = 0;                             // 0x4195d5
    }
    if (ebx.field_0x54) {                               // 0x4195dc..0x4195e1
        DeleteObject(ebx.field_0x54);                   // 0x4195e3..0x4195e4
        ebx.field_0x54 = 0;                             // 0x4195ea
    }
    if (ebx.field_0x58) {                               // 0x4195f1..0x4195f6
        DeleteObject(ebx.field_0x58);                   // 0x4195f8..0x4195f9
        ebx.field_0x58 = 0;                             // 0x4195ff
    }
    if (ebx.field_0x5c) {                               // 0x419606..0x41960b
        DeleteObject(ebx.field_0x5c);                   // 0x41960d..0x41960e
        ebx.field_0x5c = 0;                             // 0x419614
    }
    if (ebx.field_0x60) {                               // 0x41961b..0x419620
        DeleteObject(ebx.field_0x60);                   // 0x419622..0x419623
        ebx.field_0x60 = 0;                             // 0x419629
    }
    // +0xe4 IDirectSound: Release (vt+8)
    if (ebx.field_0xe4) {                               // 0x419630..0x419638
        const eax = ebx.field_0xe4;
        eax.release();                           // 0x41963a..0x41963d: push eax; mov eax, [eax]; call [eax+0x8]
        ebx.field_0xe4 = 0;                             // 0x419640
    }
    if (ebx.field_0x0 !== 0) {                          // 0x41964a: cmp dword [ebx], 0; je 0x419851
        // +0x40 (C4644a1): 0x419653..0x419678
        if (ebx.field_0x40) {
            if (ebx.field_0x40) {
                sub_464848(ebx.field_0x40);             // 0x419663
                sub_46af0c(ebx.field_0x40);             // 0x419668..0x41966d
            }
            ebx.field_0x40 = 0;                         // 0x419675..0x419678
        }
        // +0xe8b4 (CLicenceScreen): 0x41967e..0x4196a6
        if (ebx.field_0xe8b4) {
            if (ebx.field_0xe8b4) {
                sub_45c8b1(ebx.field_0xe8b4);           // 0x419691
                sub_46af0c(ebx.field_0xe8b4);           // 0x419696..0x41969b
            }
            ebx.field_0xe8b4 = 0;                       // 0x4196a3..0x4196a6
        }
        // +0x24 (C408ea0): 0x4196ac..0x4196d1
        if (ebx.field_0x24) {
            if (ebx.field_0x24) {
                sub_408ef5(ebx.field_0x24);             // 0x4196bc
                sub_46af0c(ebx.field_0x24);             // 0x4196c1..0x4196c6
            }
            ebx.field_0x24 = 0;                         // 0x4196ce..0x4196d1
        }
        // +0x28 (C407300): 0x4196d7..0x4196fc
        if (ebx.field_0x28) {
            if (ebx.field_0x28) {
                sub_407397(ebx.field_0x28);             // 0x4196e7
                sub_46af0c(ebx.field_0x28);             // 0x4196ec..0x4196f1
            }
            ebx.field_0x28 = 0;                         // 0x4196f9..0x4196fc
        }
        // +0x2c (CPreferencesScreen): 0x419702..0x419727
        if (ebx.field_0x2c) {
            if (ebx.field_0x2c) {
                sub_433250(ebx.field_0x2c);             // 0x419712
                sub_46af0c(ebx.field_0x2c);             // 0x419717..0x41971c
            }
            ebx.field_0x2c = 0;                         // 0x419724..0x419727
        }
        // +0x30 (CNewGameScreen): 0x41972d..0x419752
        if (ebx.field_0x30) {
            if (ebx.field_0x30) {
                sub_424880(ebx.field_0x30);             // 0x41973d
                sub_46af0c(ebx.field_0x30);             // 0x419742..0x419747
            }
            ebx.field_0x30 = 0;                         // 0x41974f..0x419752
        }
        // +0x34 (CJoinGameScreen): 0x419758..0x41977d
        if (ebx.field_0x34) {
            if (ebx.field_0x34) {
                sub_417a32(ebx.field_0x34);             // 0x419768
                sub_46af0c(ebx.field_0x34);             // 0x41976d..0x419772
            }
            ebx.field_0x34 = 0;                         // 0x41977a..0x41977d
        }
        // +0x38 (CStartNetScreen): 0x419783..0x4197a8
        if (ebx.field_0x38) {
            if (ebx.field_0x38) {
                sub_434260(ebx.field_0x38);             // 0x419793
                sub_46af0c(ebx.field_0x38);             // 0x419798..0x41979d
            }
            ebx.field_0x38 = 0;                         // 0x4197a5..0x4197a8
        }
        // +0x3c (C43c7f0): 0x4197ae..0x4197d3
        if (ebx.field_0x3c) {
            if (ebx.field_0x3c) {
                sub_43c891(ebx.field_0x3c);             // 0x4197be
                sub_46af0c(ebx.field_0x3c);             // 0x4197c3..0x4197c8
            }
            ebx.field_0x3c = 0;                         // 0x4197d0..0x4197d3
        }
        // +0x4c (CGameScreen): 0x4197d9..0x4197fe
        if (ebx.field_0x4c) {
            if (ebx.field_0x4c) {
                sub_409855(ebx.field_0x4c);             // 0x4197e9
                sub_46af0c(ebx.field_0x4c);             // 0x4197ee..0x4197f3
            }
            ebx.field_0x4c = 0;                         // 0x4197fb..0x4197fe
        }
        // +0x44 (C4681e0): 0x419804..0x419829
        if (ebx.field_0x44) {
            if (ebx.field_0x44) {
                sub_4681f8(ebx.field_0x44);             // 0x419814
                sub_46af0c(ebx.field_0x44);             // 0x419819..0x41981e
            }
            ebx.field_0x44 = 0;                         // 0x419826..0x419829
        }
        // +0x4 primary surface: Release (vt+8)
        if (ebx.field_0x4) {                            // 0x41982f..0x419834
            const eax = ebx.field_0x4;
            eax.release();                       // 0x419836..0x419839: push eax; mov eax, [eax]; call [eax+0x8]
            ebx.field_0x4 = 0;                          // 0x41983c
        }
        // +0x0 IDirectDraw: Release (vt+8), no NULL test (guarded by 0x41964a)
        const eax = ebx.field_0x0;                      // 0x419843: mov eax, [ebx]
        eax.release();                           // 0x419845..0x419848: push eax; mov eax, [eax]; call [eax+0x8]
        ebx.field_0x0 = 0;                              // 0x41984b: mov dword [ebx], 0
    }
    // Embedded member dtors, reverse construction order: 0x419851..0x419896
    sub_4641d0(ebx.field_0x10834);                      // 0x419851..0x419857: lea ecx, [ebx+0x10834]; call 0x4641d0
    sub_444936(ebx.field_0x10824);                      // 0x41985c..0x419862: lea ecx, [ebx+0x10824]; call 0x444936
    sub_45ef70(ebx.field_0x10810);                      // 0x419867..0x41986d: lea ecx, [ebx+0x10810]; call 0x45ef70
    sub_4611b0(ebx.field_0x107d8);                      // 0x419872..0x419878: lea ecx, [ebx+0x107d8]; call 0x4611b0
    // 0x41987d..0x419883: lea ecx, [ebx+0xd450]; call 0x405766. sub_405766 (0x405766..0x40576a: push ebp;
    // mov ebp, esp; pop ebp; ret) never reads ecx, so it takes no params (_abi.json params []).
    sub_405766();
    sub_41ee10(ebx.field_0xe8);                         // 0x419888..0x41988e: lea ecx, [ebx+0xe8]; call 0x41ee10
    return sub_43e0d0(ebx.field_0x68);                  // 0x419893..0x419896: lea ecx, [ebx+0x68]; call 0x43e0d0 (eax kept)
}

// Port of sub_4198a0 — PseudoC-result/sub_4198a0.c; ghidra fcn.004198a0.c; disasm 0x4198a0
// thiscall (this), plain ret (0x4199ee). Recomputes the frame timing (+0xe894/+0xe898/+0xe89c) from the sample
// accumulators and re-arms timer 1 on the main window. Only caller sub_41adb0 @0x41b18c ignores eax.
export function sub_4198a0(arg1) {
    const ebx = arg1;                                   // 0x4198a9: mov ebx, ecx
    if (ebx.field_0xe8ac < 0xf) {                       // 0x4198ab: cmp dword [ebx+0xe8ac], 0xf; jl 0x4199e8 (signed)
        return;                                         // eax not set: original returns caller's stale eax
    }
    const var_4 = ebx.field_0xe8b0;                     // 0x4198b8..0x4198c1: mov eax, [ebx+0xe8b0]; mov [ebp-4], eax
    if (var_4 > 0xa) {                                  // 0x4198be..0x4198c4: cmp eax, 0xa; jle 0x4198df (signed)
        const esi = idiv32(ebx.field_0xe8a4, var_4, 0x4198d0); // 0x4198c6..0x4198d2: mov eax, [ebx+0xe8a4]; mov ecx, [ebp-4]; cdq; idiv ecx
        if (esi > 0x32) {                               // 0x4198d4: cmp esi, 0x32; jle 0x4198df (signed)
            ebx.field_0xe898 = esi;                     // 0x4198d9: mov [ebx+0xe898], esi
        }
    }
    const var_8 = ebx.field_0xe89c;                     // 0x4198df..0x4198e5: mov eax, [ebx+0xe89c]; mov [ebp-8], eax
    let eax = ebx.field_0xe8a0;                         // 0x4198e8: mov eax, [ebx+0xe8a0]
    if (eax > 0xa) {                                    // 0x4198ee..0x4198f1: cmp eax, 0xa; jle 0x419984 (signed)
        let esi = idiv32(eax, ebx.field_0xe8ac, 0x4198f8); // 0x4198f7..0x4198fe: cdq; idiv dword [ebx+0xe8ac]; mov esi, eax
        if (esi > 0xf) {                                // 0x419900..0x419903: cmp esi, 0xf; jle 0x41992c (signed)
            // 0x419905..0x419910: mov eax, 0x3e8; lea ecx, [esi+0x32]; sub eax, ecx; cdq; idiv dword [ebx+0xe898]
            let edi = idiv32((0x3e8 - ((esi + 0x32) | 0)) | 0, ebx.field_0xe898, 0x419910);
            if (edi < 1) {                              // 0x419918..0x41991f: mov ecx, 1; cmp edi, ecx; jge 0x419923
                edi = 1;                                // 0x419921: mov edi, ecx
            }
            esi = idiv32(esi, edi, 0x419928);           // 0x419923..0x41992a: mov ecx, edi; mov eax, esi; cdq; idiv ecx; mov esi, eax
        }
        if (esi < 0xa) {                                // 0x41992c..0x419933: mov ecx, 0xa; cmp esi, ecx; jge 0x419937
            esi = 0xa;                                  // 0x419935: mov esi, ecx
        }
        ebx.field_0xe894 = esi;                         // 0x419937: mov [ebx+0xe894], esi
        const ecx = (((ebx.field_0xe898 + esi) | 0) + 0xa) | 0; // 0x41993d..0x419945: mov ecx, [ebx+0xe898]; add ecx, esi; add ecx, 0xa
        ebx.field_0xe89c = ecx;                         // 0x419948: mov [ebx+0xe89c], ecx
        if (ecx < 0x65) {                               // 0x41994e..0x419955: mov edx, 0x65; cmp ecx, edx; jge 0x41995d
            ebx.field_0xe89c = 0x65;                    // 0x419957: mov [ebx+0xe89c], edx
        }
        let esi_2 = idiv32(0x3f3, ebx.field_0xe89c, 0x419963); // 0x41995d..0x419969: mov eax, 0x3f3; cdq; idiv dword [ebx+0xe89c]; mov esi, eax
        if (esi_2 < 3) {                                // 0x41996b..0x419972: mov ecx, 3; cmp esi, ecx; jge 0x419976
            esi_2 = 3;                                  // 0x419974: mov esi, ecx
        }
        ebx.field_0xe89c = idiv32(0x3f3, esi_2, 0x41997c); // 0x419976..0x41997e: mov eax, 0x3f3; cdq; idiv esi; mov [ebx+0xe89c], eax
    }
    if (ebx.field_0xe8a0 === 0) {                       // 0x419984..0x41998b: cmp dword [ebx+0xe8a0], 0; jne 0x419997
        ebx.field_0xe89c = 0x64;                        // 0x41998d: mov dword [ebx+0xe89c], 0x64
    }
    eax = 0;                                            // 0x419997: xor eax, eax
    ebx.field_0xe8a0 = eax;                             // 0x419999
    ebx.field_0xe8a4 = eax;                             // 0x41999f
    ebx.field_0xe8ac = eax;                             // 0x4199a5
    ebx.field_0xe8b0 = eax;                             // 0x4199ab
    if (G.data_477998 === eax) {                        // 0x4199b1: cmp dword [0x477998], eax (HWND); je 0x4199e8
        return eax;
    }
    eax = ebx.field_0xe89c;                             // 0x4199b9: mov eax, [ebx+0xe89c]
    if (eax === var_8) {                                // 0x4199bf: cmp eax, [ebp-8]; je 0x4199e8
        return eax;
    }
    KillTimer(G.data_477998, 1);                        // 0x4199c4..0x4199cc: push 1; push [0x477998]; call [0x401f8c] KillTimer
    // 0x4199d2..0x4199e2: push 0; push [ebx+0xe89c]; push 1; push [0x477998]; call [0x401fac] SetTimer
    return SetTimer(G.data_477998, 1, ebx.field_0xe89c, 0);
}

// Port of sub_4199f0 — PseudoC-result/sub_4199f0.c; ghidra fcn.004199f0.c; disasm 0x4199f0
// thiscall (this, s0 = HWND, s1, s2), ret 0xc (0x419a87 / 0x419a8f). s1/s2 are passed on unchanged to
// sub_4076c0, which reads them as words (decision X1). Only caller sub_41adb0 @0x41b861.
export function sub_4199f0(arg1, arg2, arg3, arg4) {
    const ebx = arg1;                                   // 0x4199f6: mov ebx, ecx
    // 0x4199f8..0x419a06: push [ebp+0x10]; push [ebp+0xc]; lea eax, [ebx+0x28]; mov ecx, [eax]; call 0x4076c0 (ret 8)
    // No NULL test of +0x28 before the call.
    let eax = sub_4076c0(ebx.field_0x28, arg3, arg4);
    if (eax !== 1) {                                    // 0x419a0b..0x419a12: mov ecx, 1; cmp eax, ecx; jne 0x419a8a
        return eax;                                     // 0x419a8a..0x419a8f: ret 0xc
    }
    // 0x419a14..0x419a1b: push 0; push 0; push ecx (=1); mov ecx, ebx; call 0x419c00 (ret 0xc)
    sub_419c00(ebx, 1, 0, 0);
    // 0x419a20..0x419a40: delete +0x28 (C407300)
    const edx = ebx.field_0x28;                         // 0x419a20..0x419a23: mov ecx, [ebp-4]; mov edx, [ecx]
    if (edx) {                                          // 0x419a25..0x419a27: test edx, edx; je 0x419a3d
        sub_407397(edx);                                // 0x419a29..0x419a2b: mov ecx, edx; call 0x407397
        sub_46af0c(ebx.field_0x28);                     // 0x419a30..0x419a35: push dword [ecx]; call operator delete
    }
    ebx.field_0x28 = 0;                                 // 0x419a3d..0x419a40: mov dword [ecx], 0
    let esi = sub_46a378(0x40);                         // 0x419a46..0x419a50: push 0x40; call operator new; mov esi, eax
    if (esi) {                                          // 0x419a52..0x419a54: test esi, esi; je 0x419a5f
        zeroInit(esi, 'C408ea0');                       // decision X2: new memory is zero-filled
        esi = sub_408ea0(esi);                          // 0x419a56..0x419a5d: mov ecx, esi; call 0x408ea0; mov esi, eax
    }
    ebx.field_0x24 = esi;                               // 0x419a5f: mov [ebx+0x24], esi
    if (esi) {                                          // 0x419a62..0x419a64: test esi, esi; je 0x419a73
        eax = sub_408f60(esi, ebx.field_0x0);           // 0x419a66..0x419a6a: push dword [ebx]; mov ecx, esi; call 0x408f60 (ret 4)
        if (eax !== 0) {                                // 0x419a6f..0x419a71: test eax, eax; jne 0x419a8a
            return eax;                                 // 0x419a8a..0x419a8f: ret 0xc
        }
    }
    // 0x419a73..0x419a7c: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
    return PostMessageA(arg2, 0x10, 0, 0);              // 0x419a82..0x419a87: ret 0xc
}

// Port of sub_419a92 — PseudoC-result/sub_419a92.c; ghidra fcn.00419a92.c; disasm 0x419a92
// thiscall (this), plain ret (0x419bf9). Per-tick update of the menu screens and the comm keep-alive / 5-second work.
export function sub_419a92(arg1) {
    const ebx = arg1;                                   // 0x419a9b: mov ebx, ecx
    const edi = sub_408b87() | 0;                       // 0x419a9d..0x419aa2: call 0x408b87 (GetTickCount); mov edi, eax
    if (ebx.field_0x30) {                               // 0x419aa4..0x419aa9: mov ecx, [ebx+0x30]; test; je 0x419ab0
        sub_426325(ebx.field_0x30);                     // 0x419aab: call 0x426325
    }
    if (ebx.field_0x34) {                               // 0x419ab0..0x419ab5: mov ecx, [ebx+0x34]; test; je 0x419abc
        sub_418b30(ebx.field_0x34);                     // 0x419ab7: call 0x418b30
    }
    // 0x419abc..0x419ac5: lea ecx, [ebx+0x64]; cmp dword [ecx], 0; mov [ebp-0xc], ecx; je 0x419b90
    if (ebx.field_0x64 !== 0) {
        // 0x419acb..0x419ad4: lea ecx, [ebx+0x107d8]; mov [ebp-8], ecx; call 0x41ee70
        // 0x419ad9..0x419adb: test eax, eax; jne 0x419b85
        if (sub_41ee70(ebx.field_0x107d8) === 0) {
            const eax_2 = sub_408b87() | 0;             // 0x419ae1: call 0x408b87 (GetTickCount)
            const ecx_2 = (ebx.field_0x10808 + 0x7d0) | 0; // 0x419ae6..0x419aec: mov ecx, [ebx+0x10808]; add ecx, 0x7d0
            if (eax_2 > ecx_2) {                        // 0x419af2..0x419af4: cmp eax, ecx; jle 0x419b85 (signed)
                const eax_3 = sub_440c40(ebx.field_0x64); // 0x419afa..0x419aff: mov ecx, [ebp-0xc]; mov ecx, [ecx]; call 0x440c40
                if (eax_3) {                            // 0x419b04..0x419b06: test eax, eax; je 0x419b85
                    // 0x419b08..0x419b14: push 0x10; push eax; mov ecx, [ebp-8]; call 0x41ee90; push eax; call memmove
                    // (cdecl; the 3 slots are popped at 0x419b35)
                    sub_469380(sub_41ee90(ebx.field_0x107d8), eax_3, 0x10);
                    let esi = sub_46a378(0x11c);        // 0x419b19..0x419b26: push 0x11c; call operator new; add esp, 4; mov esi, eax
                    if (esi) {                          // 0x419b28..0x419b2a: test esi, esi; je 0x419b35
                        zeroInit(esi, 'CBuffer256');    // decision X2: new memory is zero-filled
                        esi = sub_43e618(esi);          // 0x419b2c..0x419b33: mov ecx, esi; call 0x43e618; mov esi, eax
                    }
                    if (esi) {                          // 0x419b38..0x419b3a: test esi, esi; je 0x419b85
                        // 0x419b3c..0x419b45: lea ecx, [ebx+0xd450]; mov [ebp-4], ecx; call 0x41eeb0 → push eax (s3)
                        const eax_7 = sub_41eeb0(ebx.field_0xd450);
                        // 0x419b4b..0x419b4e: mov ecx, [ebp-4]; call 0x414e20 → push eax (s2)
                        const eax_8 = sub_414e20(ebx.field_0xd450);
                        // 0x419b54..0x419b59: mov ecx, [ebp-0xc]; mov ecx, [ecx]; call 0x419180 → push eax (s1)
                        const eax_9 = sub_419180(ebx.field_0x64);
                        // 0x419b5f..0x419b64: mov ecx, [ebp-0xc]; mov ecx, [ecx]; call 0x41eed0 → push eax (s0)
                        const eax_10 = sub_41eed0(ebx.field_0x64);
                        sub_43f386(esi, eax_10, eax_9, eax_8, eax_7); // 0x419b6a..0x419b6c: mov ecx, esi; call 0x43f386 (ret 0x10)
                        sub_4611f3(ebx.field_0x107d8, esi); // 0x419b71..0x419b75: push esi; mov ecx, [ebp-8]; call 0x4611f3 (ret 4)
                        ebx.field_0x10808 = sub_408b87() | 0; // 0x419b7a..0x419b7f: call 0x408b87; mov [ebx+0x10808], eax
                    }
                }
            }
        }
        sub_461350(ebx.field_0x107d8);                  // 0x419b85..0x419b8b: lea ecx, [ebx+0x107d8]; call 0x461350
    }
    // 0x419b90..0x419b9b: mov ecx, [ebx+0x7c]; add ecx, 0x1388; cmp ecx, edi; jge 0x419be5 (signed)
    if (((ebx.field_0x7c + 0x1388) | 0) < edi) {
        sub_464307(ebx.field_0x10834);                  // 0x419b9d..0x419ba3: lea ecx, [ebx+0x10834]; call 0x464307
        if (ebx.field_0x38) {                           // 0x419ba8..0x419bad: mov ecx, [ebx+0x38]; test; je 0x419bb4
            sub_436ae2(ebx.field_0x38);                 // 0x419baf: call 0x436ae2
        }
        // 0x419bb4..0x419bc1: cmp dword [ebx+0x34], 0; je 0x419bc9; cmp dword [ebx+0xd4], 0; je 0x419bc9
        if (ebx.field_0x34 !== 0 && ebx.field_0xd4 !== 0) {
            ebx.field_0xdc = (ebx.field_0xdc + 1) | 0;  // 0x419bc3: inc dword [ebx+0xdc]
        }
        ebx.field_0x7c = edi;                           // 0x419bc9: mov [ebx+0x7c], edi
        if (G.data_478a34 > 4) {                        // 0x419bcc..0x419bd3: cmp dword [0x478a34], 4; jle 0x419bdf (signed)
            G.data_478a34 = 0;                          // 0x419bd5: mov dword [0x478a34], 0
        }
        G.data_478a34 = (G.data_478a34 + 1) | 0;        // 0x419bdf: inc dword [0x478a34]
    }
    const eax = ebx.field_0x38;                         // 0x419be5: mov eax, [ebx+0x38]
    if (eax) {                                          // 0x419be8..0x419bea: test eax, eax; je 0x419bf3
        return sub_434700(eax);                         // 0x419bec..0x419bee: mov ecx, eax; call 0x434700 (eax kept)
    }
    return eax;                                         // eax = 0 (+0x38 NULL)
}

// Port of sub_419c00 — PseudoC-result/sub_419c00.c; ghidra fcn.00419c00.c; disasm 0x419c00
// thiscall (this, s0 = present flag, s1 = text (char*) or 0, s2 = sleep flag), ret 0xc (0x419cfb).
// Clears the back buffer (+0x8) with a colour-fill Blt; if s0, optionally draws s1 centred, flips (sub_41ea50),
// clears again and optionally sleeps 1 s.
export function sub_419c00(arg1, arg2, arg3, arg4) {
    const ebx = arg1;                                   // 0x419c09: mov ebx, ecx
    const esi = arg3;                                   // 0x419c0b: mov esi, [ebp+0xc]
    // [ebp-0x70] DDBLTFX local (0x64 bytes): dwSize at +0x0, dwFillColor at +0x50 ([ebp-0x20]) (§12d).
    // UNVERIFIED: the other DDBLTFX members are uninitialised stack in the original (never written here);
    // they are 0 in the port (§12d: keep the zero).
    const var_70 = zeroInit({}, 'W32_DDBLTFX');
    var_70.field_0x0 = 0x64;                            // 0x419c0e: mov dword [ebp-0x70], 0x64
    var_70.field_0x50 = 0;                              // 0x419c15: mov dword [ebp-0x20], 0
    // 0x419c1c..0x419c31: push &fx; push 0x1000400 (DDBLT_COLORFILL|DDBLT_WAIT); push 0; push 0; push 0;
    // mov ecx, [ebx+0x8]; push ecx; call [vt+0x14] (IDirectDrawSurface::Blt)
    let ecx = ebx.field_0x8;
    let eax = ecx.blt(0, 0, 0, 0x1000400, var_70);
    if (arg2 === 0) {                                   // 0x419c34..0x419c38: cmp dword [ebp+8], 0; je 0x419cf5
        return eax;
    }
    const var_c = localRef(0);                          // [ebp-0xc] HDC out-param
    ecx = ebx.field_0x8;                                // 0x419c3e..0x419c45: lea ecx, [ebp-0xc]; push ecx; mov ecx, [ebx+0x8]; push ecx
    eax = ecx.getDC(var_c);                 // 0x419c46..0x419c48: call [vt+0x44] (GetDC)
    if (eax === 0) {                                    // 0x419c4b..0x419c4d: test eax, eax; jne 0x419cc5
        if (esi) {                                      // 0x419c4f..0x419c51: test esi, esi; je 0x419cb9
            // 0x419c53..0x419c5b: push 2; mov ecx, [0x477994]; call 0x41ab73 (ret 4)
            eax = sub_41ab73(G.data_477994, 2);
            const edi = SelectObject(var_c.get(), eax); // 0x419c60..0x419c6a: push eax; push [ebp-0xc]; call [0x401f70] SelectObject; mov edi, eax
            // [ebp-0x8],[ebp-0x4]: SIZE local for GetTextExtentPoint32A (cx at +0x0, cy at +0x4) (§12d).
            // Uninitialised stack in the original; GetTextExtentPoint32A writes it before the read at 0x419c92.
            const var_8 = zeroInit({}, 'W32_SIZE');
            // 0x419c6c..0x419c76: lea ecx, [ebp-8]; push ecx; push esi; call strlen; add esp, 4
            eax = sub_469274(esi);
            // 0x419c79..0x419c7e: push eax; push esi; push [ebp-0xc]; call [0x401f74] GetTextExtentPoint32A
            // (the &size pushed at 0x419c6f is its 4th argument)
            GetTextExtentPoint32A(var_c.get(), esi, eax, var_8);
            SelectObject(var_c.get(), edi);             // 0x419c84..0x419c88: push edi; push [ebp-0xc]; call [0x401f70] SelectObject
            // 0x419c8e..0x419caf: push 2; push 2; push cx+0xa; push 0x122; push 0x190 - cx/2; push esi; push [ebp-0xc]
            const s4 = (var_8.field_0x0 + 0xa) | 0;     // 0x419c92..0x419c95: mov ecx, [ebp-8]; add ecx, 0xa
            // 0x419c9e..0x419cab: mov ecx, 0x190; mov eax, [ebp-8]; cdq; sub eax, edx; sar eax; sub ecx, eax
            const half = (var_8.field_0x0 - (var_8.field_0x0 >> 31)) >> 1;
            const s2 = (0x190 - half) | 0;
            // 0x419cb2..0x419cb4: mov ecx, ebx; call 0x41a648 (ret 0x1c; ecx not read by the callee)
            sub_41a648(var_c.get(), esi, s2, 0x122, s4, 2, 2);
        }
        // 0x419cb9..0x419cc2: push [ebp-0xc]; mov eax, [ebx+0x8]; push eax; call [vt+0x68] (ReleaseDC)
        const eax_r = ebx.field_0x8;
        eax_r.releaseDC(var_c.get());
    }
    sub_41ea50(ebx);                                    // 0x419cc5..0x419cc7: mov ecx, ebx; call 0x41ea50
    // 0x419ccc..0x419ce1: push &fx; push 0x1000400; push 0; push 0; push 0; push [ebx+0x8]; call [vt+0x14] (Blt)
    const eax_b = ebx.field_0x8;
    eax = eax_b.blt(0, 0, 0, 0x1000400, var_70);
    if (arg4 === 0) {                                   // 0x419ce4..0x419ce8: cmp dword [ebp+0x10], 0; je 0x419cf5
        return eax;
    }
    return Sleep(0x3e8);                                // 0x419cea..0x419cef: push 0x3e8; call [0x401f14] Sleep
}
