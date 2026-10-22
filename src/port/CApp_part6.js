// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 6: surface restore (sub_41e080), world/episode creation (sub_41e140, sub_41e590), dialog-result handlers
// (sub_41e790, sub_41e893), cursor/sound/info-window setters, Flip loop (sub_41ea50) and small getters.
//
// Representations used in this file:
//  - +0x4 is the primary IDirectDrawSurface (host COM object, CApp.md:47): slot 0x2c = Flip, 0x6c = Restore,
//    0x7c = SetPalette (DirectX 5 SDK IDirectDrawSurface slot order).
//  - Embedded members (+0xe8 CSoundSlot[205] stride 0x108, +0xd450 CAppConfig, +0xd88c char[], +0x107d8
//    CAppSub107d8, +0x10810 CAppSub10810, +0x10824 CObjList444920) are the nested objects/arrays created by
//    zeroInit(…, 'CApp') (§4). `lea ecx, [this+off]` passed as `this` → this.field_0xNN.
//  - 0x4a0cc0 (string table), 0x4a0e54 (CCDAudio static instance), 0x4a0e78 (char[0x100] map path buffer):
//    the G.data_XXXXXX objects are passed where the original pushes / loads the address (as in CApp_part3.js).
//  - 0x4192f5 is a code pointer (callback registered with CWorld::sub_43af34) → passed as its VA (§4).
//  - Imports 0x401fb8 = PostMessageA, 0x401fbc = SetCursor (CApp_part3.js).
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { ugt } from "../runtime/mem.js";
import { PostMessageA, SetCursor } from "../runtime/win32.js";
import { sub_4077c0 } from "./C407300.js";
import { sub_408ea0, sub_408f60, sub_4093f7 } from "./C408ea0.js";
import { sub_43dd22 } from "./C43c7f0_part2.js";
import { sub_41f180, sub_464848, sub_464918, sub_464e46, sub_4650e0 } from "./C4644a1.js";
import { sub_41ef50, sub_41ef70 } from "./CAppConfig_part1.js";
import { sub_41ee70, sub_4611f3 } from "./CAppSub107d8.js";
import { sub_419c00 } from "./CApp_part1.js";
import { sub_41c250 } from "./CApp_part4.js";
import { sub_41d670 } from "./CApp_part5.js";
import { sub_4420a5 } from "./CCListCommunication_part3.js";
import { sub_414580 } from "./CGameScreen_part10.js";
import { sub_447bf4, sub_448183 } from "./CInfoWindow.js";
import { sub_417a32 } from "./CJoinGameScreen_part1.js";
import { sub_418f07, sub_41f160 } from "./CJoinGameScreen_part2.js";
import { sub_45d020 } from "./CLicenceScreen.js";
import { sub_41eef0, sub_41ef10, sub_41f0e0, sub_41f100, sub_41f120, sub_424880, sub_4249e7 } from "./CNewGameScreen_part1.js";
import { sub_426894 } from "./CNewGameScreen_part3.js";
import { sub_444980, sub_4449b0 } from "./CObjList444920.js";
import { sub_433250, sub_433705, sub_433ab3 } from "./CPreferencesScreen.js";
import { sub_408980, sub_4089a0, sub_408a40 } from "./CSoundSlot.js";
import { sub_434260 } from "./CStartNetScreen_part1.js";
import { sub_434720 } from "./CStartNetScreen_part2.js";
import { sub_436674 } from "./CStartNetScreen_part3.js";
import { sub_467000 } from "./CStringTable.js";
import { sub_403d46, sub_404352, sub_419080, sub_41f140, sub_43a100, sub_43a365, sub_43a5a7, sub_43af34, sub_43b297, sub_43e618, sub_43ec60, sub_43f328, sub_442b70, sub_4430b0, sub_460a44 } from "./classes.ts";
import { sub_46956c, sub_46a378, sub_46af0c, sub_46c310 } from "./crt.js";
import { sub_419040, sub_4190a0, sub_419290 } from "./free_4167a0.js";
import { sub_437280 } from "./free_433b20.js";
import { sub_444cf0 } from "./free_443ae4.js";
// </imports>

// Port of sub_41e080 — PseudoC-result/sub_41e080.c; ghidra fcn.0041e080.c; disasm 0x41e080
// fastcall (ecx = app); called only from sub_419290 @0x4192a2. Plain ret.
export function sub_41e080(ecx) {
    const ebx = ecx;                                    // 0x41e085: mov ebx, ecx
    // 0x41e087..0x41e08d: mov ecx, [ebx+4]; push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore)
    const esi = ebx.field_0x4.vt6c();   // 0x41e090: mov esi, eax
    // 0x41e092..0x41e09a: push 0; mov ecx, [ebx+4]; push ecx; mov ecx, [ecx]; call [ecx+0x7c] (SetPalette(NULL))
    ebx.field_0x4.vt7c(0);
    if (esi !== 0) {                                    // 0x41e09d..0x41e09f: test esi, esi; jne 0x41e137
        return esi;                                     // 0x41e137: mov eax, esi
    }
    if (ebx.field_0x48 !== 0) {                         // 0x41e0a5..0x41e0a9: cmp dword [ebx+0x48], 0; je 0x41e0b9
        const c4c = ebx.field_0x4c;                     // 0x41e0ab: mov ecx, [ebx+0x4c]
        if (c4c) {                                      // 0x41e0ae..0x41e0b0: test ecx, ecx; je 0x41e128
            sub_414580(c4c);                            // 0x41e0b2: call 0x414580
        }                                               // 0x41e0b7: jmp 0x41e128
    } else {
        const c40 = ebx.field_0x40;                     // 0x41e0b9: mov ecx, [ebx+0x40]
        if (c40) {                                      // 0x41e0bc..0x41e0be: test ecx, ecx; je 0x41e0c5
            sub_4650e0(c40);                            // 0x41e0c0: call 0x4650e0
        }
        const ce8b4 = ebx.field_0xe8b4;                 // 0x41e0c5: mov ecx, [ebx+0xe8b4]
        if (ce8b4) {                                    // 0x41e0cb..0x41e0cd: test ecx, ecx; je 0x41e0d4
            sub_45d020(ce8b4);                          // 0x41e0cf: call 0x45d020
        }
        const c24 = ebx.field_0x24;                     // 0x41e0d4: mov ecx, [ebx+0x24]
        if (c24) {                                      // 0x41e0d7..0x41e0d9: test ecx, ecx; je 0x41e0e0
            sub_4093f7(c24);                            // 0x41e0db: call 0x4093f7
        }
        const c28 = ebx.field_0x28;                     // 0x41e0e0: mov ecx, [ebx+0x28]
        if (c28) {                                      // 0x41e0e3..0x41e0e5: test ecx, ecx; je 0x41e0ec
            sub_4077c0(c28);                            // 0x41e0e7: call 0x4077c0
        }
        const c2c = ebx.field_0x2c;                     // 0x41e0ec: mov ecx, [ebx+0x2c]
        if (c2c) {                                      // 0x41e0ef..0x41e0f1: test ecx, ecx; je 0x41e0f8
            sub_433ab3(c2c);                            // 0x41e0f3: call 0x433ab3
        }
        const c30 = ebx.field_0x30;                     // 0x41e0f8: mov ecx, [ebx+0x30]
        if (c30) {                                      // 0x41e0fb..0x41e0fd: test ecx, ecx; je 0x41e104
            sub_426894(c30);                            // 0x41e0ff: call 0x426894
        }
        const c34 = ebx.field_0x34;                     // 0x41e104: mov ecx, [ebx+0x34]
        if (c34) {                                      // 0x41e107..0x41e109: test ecx, ecx; je 0x41e110
            sub_418f07(c34);                            // 0x41e10b: call 0x418f07
        }
        const c38 = ebx.field_0x38;                     // 0x41e110: mov ecx, [ebx+0x38]
        if (c38) {                                      // 0x41e113..0x41e115: test ecx, ecx; je 0x41e11c
            sub_436674(c38);                            // 0x41e117: call 0x436674
        }
        const c3c = ebx.field_0x3c;                     // 0x41e11c: mov ecx, [ebx+0x3c]
        if (c3c) {                                      // 0x41e11f..0x41e121: test ecx, ecx; je 0x41e128
            sub_43dd22(c3c);                            // 0x41e123: call 0x43dd22
        }
    }
    const cd884 = ebx.field_0xd884;                     // 0x41e128: mov ecx, [ebx+0xd884]
    if (cd884) {                                        // 0x41e12e..0x41e130: test ecx, ecx; je 0x41e137
        sub_448183(cd884);                              // 0x41e132: call 0x448183
    }
    return esi;                                         // 0x41e137: mov eax, esi; ret
}

// Port of sub_41e140 — PseudoC-result/sub_41e140.c; ghidra fcn.0041e140.c; disasm 0x41e140
// fastcall (ecx = app); returns 0 ok, 1/2/3/5/6 error codes. Plain ret.
export function sub_41e140(ecx) {
    const esi = ecx;                                    // 0x41e14c: mov esi, ecx
    const var_134 = new Int8Array(0x100);               // stack char [ebp-0x134..ebp-0x35]; written by sprintf below
    let ebx = 0;
    let edi = 0;
    let var_30 = 0;                                     // [ebp-0x30]
    if (esi.field_0xd87c === 0) {                       // 0x41e14e..0x41e155: cmp dword [esi+0xd87c], 0; je 0x41e3d1
        // 0x41e3d1..0x41e3dc: push 0; push 0x42; push 9; mov ecx, 0x4a0cc0; call 0x467000 — sub_467000 pops 2 slots
        // (9, 0x42); the push 0 @0x41e3d1 stays as s2 of sub_419c00 (pushes 0x41e3d1, 0x41e3e1, 0x41e3e2).
        const str = sub_467000(G.data_4a0cc0, 9, 0x42);
        sub_419c00(esi, 1, str, 0);                     // 0x41e3e1..0x41e3e6: push eax; push 1; mov ecx, esi; call 0x419c00
        ebx = sub_46a378(0x50c);                        // 0x41e3eb..0x41e3f8: push 0x50c; call 0x46a378; mov ebx, eax
        if (ebx) {                                      // 0x41e3fa..0x41e3fc: test ebx, ebx; je 0x41e40f
            zeroInit(ebx, 'CWorld');                    // decision X2: new memory is zero-filled
            // 0x41e3fe..0x41e40d: push 0; push [esi+0xe0]; mov ecx, ebx; call 0x43a365; mov ebx, eax
            ebx = sub_43a365(ebx, esi.field_0xe0, 0);
        }
        esi.field_0xd878 = ebx;                         // 0x41e40f: mov [esi+0xd878], ebx
        if (!ebx) {                                     // 0x41e415..0x41e417: test ebx, ebx; je 0x41e556
            return 5;                                   // 0x41e556: mov eax, 5
        }
        if (sub_41f140(ebx) !== 0) {                    // 0x41e41d..0x41e426: mov ecx, ebx; call 0x41f140; test eax; jne 0x41e562
            return 6;                                   // 0x41e562: mov eax, 6
        }
        // 0x41e42c..0x41e438: push esi; push 0x4192f5 (code pointer); mov ecx, [esi+0xd878]; call 0x43af34
        sub_43af34(esi.field_0xd878, 0x4192f5, esi);
        var_30 = sub_41f160(esi.field_0x34);            // 0x41e43d..0x41e445: mov ecx, [esi+0x34]; call 0x41f160; mov [ebp-0x30], eax
        // 0x41e448..0x41e451: lea ecx, [esi+0x10824]; mov [ebp-8], ecx; call 0x4449b0
        sub_4449b0(esi.field_0x10824);
        ebx = sub_444cf0(var_30);                       // 0x41e456..0x41e45e: mov ecx, [ebp-0x30]; call 0x444cf0; mov ebx, eax
        if (ebx) {                                      // 0x41e460..0x41e462: test ebx, ebx; jne 0x41e56e
            // 0x41e56e: mov edi, [ebp-8]
            do {
                sub_444980(esi.field_0x10824, ebx);     // 0x41e571..0x41e574: push ebx; mov ecx, edi; call 0x444980
                ebx = sub_444cf0(var_30);               // 0x41e579..0x41e581: mov ecx, [ebp-0x30]; call 0x444cf0; mov ebx, eax
            } while (ebx);                              // 0x41e583..0x41e585: test ebx, ebx; jne 0x41e571
        }                                               // 0x41e587: jmp 0x41e468
        // 0x41e468..0x41e472: lea eax, [esi+0x34]; mov ecx, [eax]; test ecx, ecx; mov [ebp-4], eax; je 0x41e486
        if (esi.field_0x34) {
            sub_417a32(esi.field_0x34);                 // 0x41e474: call 0x417a32
            sub_46af0c(esi.field_0x34);                 // 0x41e479..0x41e483: mov eax, [ebp-4]; push [eax]; call 0x46af0c; add esp, 4
        }
        esi.field_0x34 = 0;                             // 0x41e486..0x41e48b: xor eax, eax; mov ecx, [ebp-4]; mov [ecx], eax
        sub_419c00(esi, 0, 0, 0);                       // 0x41e48d..0x41e492: push eax x3; mov ecx, esi; call 0x419c00
        esi.field_0x48 = 1;                             // 0x41e497: mov dword [esi+0x48], 1
        return 0;                                       // 0x41e49e: xor eax, eax
    }
    // 0x41e15b..0x41e165: push 0; lea ecx, [esi+0x30]; mov [ebp-0x24], ecx; mov ecx, [ecx]; call 0x4249e7
    const map = sub_4249e7(esi.field_0x30, 0);
    // 0x41e16a..0x41e177: push eax; push 0x478ec0 ("Maps\%s.map"); lea ecx, [ebp-0x134]; push ecx; call 0x46956c
    // (sprintf, caller cleanup: 3 slots popped by `add esp, 0xc` @0x41e188)
    sub_46956c(var_134, 0x478ec0, map);
    edi = sub_41ef10(esi.field_0x30);                   // 0x41e17c..0x41e186: mov ecx, [[ebp-0x24]]; call 0x41ef10; mov edi, eax
    const var_34 = sub_41eef0(esi.field_0x30);          // 0x41e18b..0x41e195: mov ecx, [[ebp-0x24]]; call 0x41eef0; mov [ebp-0x34], eax
    // 0x41e198..0x41e1ae: mov ecx, -1; cmp eax, ecx; je 0x41e1e7; cmp edi, ecx; je 0x41e1e7;
    // mov ecx, esi; call 0x41ef30; test eax, eax; je 0x41e1e7
    if ((var_34 | 0) !== -1 && (edi | 0) !== -1 && sub_41ef30(esi) !== 0) {
        ebx = sub_46a378(0x11c);                        // 0x41e1b0..0x41e1bd: push 0x11c; call 0x46a378; add esp, 4; mov ebx, eax
        if (ebx) {                                      // 0x41e1bf..0x41e1c1: test ebx, ebx; je 0x41e1cc
            zeroInit(ebx, 'CBuffer256');                // decision X2: new memory is zero-filled
            ebx = sub_43e618(ebx);                      // 0x41e1c3..0x41e1ca: mov ecx, ebx; call 0x43e618; mov ebx, eax
        }
        if (!ebx) {                                     // 0x41e1cc..0x41e1ce: test ebx, ebx; je 0x41e207
            return 1;                                   // 0x41e207: mov eax, 1
        }
        sub_43f328(ebx, edi, var_34);                   // 0x41e1d0..0x41e1d6: push [ebp-0x34]; push edi; mov ecx, ebx; call 0x43f328
        sub_4611f3(esi.field_0x107d8, ebx);             // 0x41e1db..0x41e1e2: push ebx; lea ecx, [esi+0x107d8]; call 0x4611f3
    }
    edi = sub_46a378(0x11c);                            // 0x41e1e7..0x41e1f4: push 0x11c; call 0x46a378; add esp, 4; mov edi, eax
    if (edi) {                                          // 0x41e1f6..0x41e1f8: test edi, edi; je 0x41e203
        zeroInit(edi, 'CBuffer256');                    // decision X2: new memory is zero-filled
        edi = sub_43e618(edi);                          // 0x41e1fa..0x41e201: mov ecx, edi; call 0x43e618; mov edi, eax
    }
    if (!edi) {                                         // 0x41e203..0x41e205: test edi, edi; jne 0x41e213
        return 1;                                       // 0x41e207: mov eax, 1
    }
    // 0x41e213..0x41e21b: lea ecx, [esi+0x30]; mov [ebp-0x20], ecx; mov ecx, [ecx]; call 0x41f0e0
    const r0e0 = sub_41f0e0(esi.field_0x30);
    // 0x41e220..0x41e222: mov ecx, eax; call 0x419040. r0e0 = &CNewGameScreen+0x480 (CObjList444920); X5: sub_419040
    // is CList-typed (ecx straight to sub_414d80) → pass the wrapper's CList field_0x0
    const r040 = sub_419040(r0e0.field_0x0);
    sub_43ec60(edi, r040);                              // 0x41e227..0x41e22a: push eax; mov ecx, edi; call 0x43ec60
    sub_4420a5(esi.field_0x64, edi);                    // 0x41e22f..0x41e233: push edi; mov ecx, [esi+0x64]; call 0x4420a5
    // 0x41e238..0x41e243: push 1; push 0x41; push 9; mov ecx, 0x4a0cc0; call 0x467000 — sub_467000 pops 2 slots
    // (9, 0x41); the push 1 @0x41e238 stays as s2 of sub_419c00 (pushes 0x41e238, 0x41e248, 0x41e249).
    const str = sub_467000(G.data_4a0cc0, 9, 0x41);
    sub_419c00(esi, 1, str, 1);                         // 0x41e248..0x41e24d: push eax; push 1; mov ecx, esi; call 0x419c00
    ebx = sub_46a378(0x10c);                            // 0x41e252..0x41e25f: push 0x10c; call 0x46a378; add esp, 4; mov ebx, eax
    if (ebx) {                                          // 0x41e261..0x41e263: test ebx, ebx; je 0x41e26e
        zeroInit(ebx, 'CPacket');                       // decision X2: new memory is zero-filled
        ebx = sub_442b70(ebx);                          // 0x41e265..0x41e26c: mov ecx, ebx; call 0x442b70; mov ebx, eax
    }
    if (!ebx) {                                         // 0x41e26e..0x41e270: test ebx, ebx; je 0x41e556
        return 5;                                       // 0x41e556: mov eax, 5
    }
    sub_4430b0(ebx);                                    // 0x41e276..0x41e278: mov ecx, ebx; call 0x4430b0
    // 0x41e27d..0x41e28b: push ebx; mov ecx, [esi+0xe0]; mov edx, [ecx]; call [edx+0x28]; test eax, eax; je 0x41e4a7
    if (esi.field_0xe0.vt28(ebx) === 0) {
        if (ebx) {                                      // 0x41e4a7..0x41e4a9: test ebx, ebx; je 0x41e4b3
            ebx.vt0(1);                    // 0x41e4ab..0x41e4b1: push 1; mov ecx, ebx; mov eax, [ebx]; call [eax]
        }
        return 6;                                       // 0x41e4b3: mov eax, 6
    }
    ebx = sub_46a378(0x50c);                            // 0x41e291..0x41e29e: push 0x50c; call 0x46a378; add esp, 4; mov ebx, eax
    if (ebx) {                                          // 0x41e2a0..0x41e2a2: test ebx, ebx; je 0x41e2b3
        zeroInit(ebx, 'CWorld');                        // decision X2: new memory is zero-filled
        ebx = sub_43a100(ebx, esi.field_0xe0);          // 0x41e2a4..0x41e2b1: push [esi+0xe0]; mov ecx, ebx; call 0x43a100; mov ebx, eax
    }
    esi.field_0xd878 = ebx;                             // 0x41e2b3: mov [esi+0xd878], ebx
    if (!ebx) {                                         // 0x41e2b9..0x41e2bb: test ebx, ebx; je 0x41e4bf
        sub_437280(0x478d24, 1);                        // 0x41e4bf..0x41e4cb: push 1; push 0x478d24 ("Game world creation failed!"); call 0x437280; add esp, 8
        return 2;                                       // 0x41e4ce: mov eax, 2
    }
    sub_43af34(ebx, 0x4192f5, esi);                     // 0x41e2c1..0x41e2c9: push esi; push 0x4192f5 (code pointer); mov ecx, ebx; call 0x43af34
    // 0x41e2ce..0x41e2da: mov eax, [ebp-0x20]; mov ecx, [eax]; call 0x41f100; test eax, eax; je 0x41e30f
    if (sub_41f100(esi.field_0x30) !== 0) {
        ebx = sub_46a378(0x7878);                       // 0x41e2dc..0x41e2e9: push 0x7878; call 0x46a378; add esp, 4; mov ebx, eax
        if (ebx) {                                      // 0x41e2eb..0x41e2ed: test ebx, ebx; je 0x41e30b
            zeroInit(ebx, 'CControl_Id01');             // decision X2: new memory is zero-filled
            // 0x41e2ef..0x41e2f6: push 1; mov ecx, [ebp-0x20]; mov ecx, [ecx]; call 0x41f120
            const r120 = sub_41f120(esi.field_0x30);
            // 0x41e2fb..0x41e309: push eax; push [esi+0xd878]; mov ecx, ebx; call 0x403d46; mov ebx, eax
            ebx = sub_403d46(ebx, esi.field_0xd878, r120, 1);
        }
        edi = ebx;                                      // 0x41e30b: mov edi, ebx; jmp 0x41e33e
    } else {
        ebx = sub_46a378(0x7878);                       // 0x41e30f..0x41e31c: push 0x7878; call 0x46a378; add esp, 4; mov ebx, eax
        if (ebx) {                                      // 0x41e31e..0x41e320: test ebx, ebx; je 0x41e33c
            zeroInit(ebx, 'CControl_Id01');             // decision X2: new memory is zero-filled
            const r120 = sub_41f120(esi.field_0x30);    // 0x41e322..0x41e327: push 0; mov ecx, [esi+0x30]; call 0x41f120
            // 0x41e32c..0x41e33a: push eax; push [esi+0xd878]; mov ecx, ebx; call 0x403d46; mov ebx, eax
            ebx = sub_403d46(ebx, esi.field_0xd878, r120, 0);
        }
        edi = ebx;                                      // 0x41e33c: mov edi, ebx
    }
    // 0x41e33e..0x41e356: test edi, edi; je 0x41e4da; lea ecx, [ebp-0x134]; push ecx; mov ecx, edi; mov edx, [edi];
    // call [edx+0x70]; test eax, eax; je 0x41e4da
    if (!edi || edi.vt70(var_134) === 0) {
        sub_437280(0x478ecc, 1);                        // 0x41e4da..0x41e4e6: push 1; push 0x478ecc ("World creation failed!"); call 0x437280; add esp, 8
        return 3;                                       // 0x41e4e9: mov eax, 3
    }
    sub_43b297(esi.field_0xd878, edi);                  // 0x41e35c..0x41e363: push edi; mov ecx, [esi+0xd878]; call 0x43b297
    // 0x41e368..0x41e36a: push 1; call 0x46c310 (caller cleanup: `add esp, 4` @0x41e388, after the two register-only
    // calls below, which take no stack slots)
    sub_46c310(1);
    var_30 = sub_41f0e0(esi.field_0x30);                // 0x41e36f..0x41e377: mov ecx, [esi+0x30]; call 0x41f0e0; mov [ebp-0x30], eax
    // 0x41e37a..0x41e383: lea ecx, [esi+0x10824]; mov [ebp-0x18], ecx; call 0x4449b0
    sub_4449b0(esi.field_0x10824);
    ebx = sub_444cf0(var_30);                           // 0x41e38b..0x41e393: mov ecx, [ebp-0x30]; call 0x444cf0; mov ebx, eax
    if (ebx) {                                          // 0x41e395..0x41e397: test ebx, ebx; jne 0x41e4f5
        // 0x41e4f5..0x41e501: [ebp-0x2c] = &esi[0xd878]; [ebp-0x28] = [ebp-0x18] (= &esi[0x10824])
        do {
            edi = sub_46a378(0x78);                     // 0x41e504..0x41e50e: push 0x78; call 0x46a378; add esp, 4; mov edi, eax
            if (edi) {                                  // 0x41e510..0x41e512: test edi, edi; je 0x41e52f
                zeroInit(edi, 'CControl_Id02');         // decision X2: new memory is zero-filled
                const r0a0 = sub_4190a0(ebx);           // 0x41e514..0x41e516: mov ecx, ebx; call 0x4190a0
                // 0x41e51b..0x41e520: push eax; push 0; mov ecx, ebx; call 0x419080
                const r080 = sub_419080(ebx);
                // 0x41e525..0x41e52d: push eax; mov ecx, edi; call 0x404352; mov edi, eax
                edi = sub_404352(edi, r080, 0, r0a0);
            }
            sub_43b297(esi.field_0xd878, edi);          // 0x41e52f..0x41e535: push edi; mov ecx, [[ebp-0x2c]]; call 0x43b297
            sub_444980(esi.field_0x10824, ebx);         // 0x41e53a..0x41e53e: push ebx; mov ecx, [ebp-0x28]; call 0x444980
            ebx = sub_444cf0(var_30);                   // 0x41e543..0x41e54b: mov ecx, [ebp-0x30]; call 0x444cf0; mov ebx, eax
        } while (ebx);                                  // 0x41e54d..0x41e54f: test ebx, ebx; jne 0x41e504
    }                                                   // 0x41e551: jmp 0x41e39d
    // 0x41e39d..0x41e3a7: lea eax, [esi+0x30]; mov ecx, [eax]; test ecx, ecx; mov [ebp-0x14], eax; je 0x41e3bb
    if (esi.field_0x30) {
        sub_424880(esi.field_0x30);                     // 0x41e3a9: call 0x424880
        sub_46af0c(esi.field_0x30);                     // 0x41e3ae..0x41e3b8: mov eax, [ebp-0x14]; push [eax]; call 0x46af0c; add esp, 4
    }
    esi.field_0x30 = 0;                                 // 0x41e3bb..0x41e3c0: xor eax, eax; mov ecx, [ebp-0x14]; mov [ecx], eax
    sub_419c00(esi, 0, 0, 0);                           // 0x41e3c2..0x41e3c7: push eax x3; mov ecx, esi; call 0x419c00
    return 0;                                           // 0x41e3cc: jmp 0x41e49e; 0x41e49e: xor eax, eax
}

// Port of sub_41e590 — PseudoC-result/sub_41e590.c; ghidra fcn.0041e590.c; disasm 0x41e590
// thiscall (ecx = app, s0 = hWnd, s1/s2 = forwarded to sub_464e46), ret 0xc. Called from sub_41adb0 @0x41b823.
export function sub_41e590(ecx, s0, s1, s2) {
    const ebx = ecx;                                    // 0x41e599: mov ebx, ecx
    const edi = s0;                                     // 0x41e59b: mov edi, [ebp+8]
    let esi = 0;
    // 0x41e59e..0x41e5ac: push [ebp+0x10]; push [ebp+0xc]; lea ecx, [ebx+0x40]; mov [ebp-0x10], ecx; mov ecx, [ecx];
    // call 0x464e46
    let eax = sub_464e46(ebx.field_0x40, s1, s2);
    if (eax === 1) {                                    // 0x41e5b1..0x41e5b4: cmp eax, 1; je 0x41e5c4
        // 0x41e5c4..0x41e5cc: lea ecx, [ebx+0x40]; mov [ebp-4], ecx; mov ecx, [ecx]; call 0x41f180
        G.data_4a0e74 = sub_41f180(ebx.field_0x40);     // 0x41e5d1: mov [0x4a0e74], eax
        // 0x41e5d6..0x41e5dd: push 0; mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x464918
        const name = sub_464918(ebx.field_0x40, 0);
        // 0x41e5e2..0x41e5ee: push eax; push 0x478ec0 ("Maps\%s.map"); mov ecx, 0x4a0e78; push ecx; call 0x46956c
        // (sprintf, caller cleanup: its 3 slots are popped by `add esp, 0xc` @0x41e655)
        sub_46956c(G.data_4a0e78, 0x478ec0, name);
        const edx = ebx.field_0x40;                     // 0x41e5f3..0x41e5f6: mov ecx, [ebp-4]; mov edx, [ecx]
        if (edx) {                                      // 0x41e5f8..0x41e5fa: test edx, edx; je 0x41e610
            sub_464848(edx);                            // 0x41e5fc..0x41e5fe: mov ecx, edx; call 0x464848
            sub_46af0c(ebx.field_0x40);                 // 0x41e603..0x41e60d: mov ecx, [ebp-4]; push [ecx]; call 0x46af0c; add esp, 4
        }
        ebx.field_0x40 = 0;                             // 0x41e610..0x41e613: mov ecx, [ebp-4]; mov dword [ecx], 0
        // 0x41e619..0x41e624: push 0; push 0x43; push 9; mov ecx, 0x4a0cc0; call 0x467000 — sub_467000 pops 2 slots
        // (9, 0x43); the push 0 @0x41e619 stays as s2 of sub_419c00 (pushes 0x41e619, 0x41e629, 0x41e62a).
        const str = sub_467000(G.data_4a0cc0, 9, 0x43);
        sub_419c00(ebx, 1, str, 0);                     // 0x41e629..0x41e62e: push eax; push 1; mov ecx, ebx; call 0x419c00
        esi = sub_46a378(0x50c);                        // 0x41e633..0x41e640: push 0x50c; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41e642..0x41e644: test esi, esi; je 0x41e655
            zeroInit(esi, 'CWorld');                    // decision X2: new memory is zero-filled
            // 0x41e646..0x41e653: push 0; push 0; push 1; mov ecx, esi; call 0x43a5a7; mov esi, eax
            esi = sub_43a5a7(esi, 1, 0, 0);
        }
        // 0x41e655: add esp, 0xc (pops the sprintf slots pushed @0x41e5e2..0x41e5ed)
        ebx.field_0xd878 = esi;                         // 0x41e658: mov [ebx+0xd878], esi
        if (!esi) {                                     // 0x41e65e..0x41e660: test esi, esi; je 0x41e6d5
            // 0x41e6d5..0x41e6dc: push 1; push 0x478d24 ("Game world creation failed!"); call 0x437280
            sub_437280(0x478d24, 1);
            // 0x41e6e1..0x41e6e8: push 0; push 0; push 0x10 (WM_CLOSE); push edi; call [0x401fb8] PostMessageA;
            // 0x41e6ee: add esp, 8 (pops sub_437280's 2 args)
            eax = PostMessageA(edi, 0x10, 0, 0);
            return eax;                                 // 0x41e6f1: jmp 0x41e6cc; ret 0xc
        }
        sub_43af34(esi, 0x4192f5, ebx);                 // 0x41e662..0x41e66a: push ebx; push 0x4192f5 (code pointer); mov ecx, esi; call 0x43af34
        ebx.field_0xd87c = 1;                           // 0x41e66f: mov dword [ebx+0xd87c], 1
        sub_4449b0(ebx.field_0x10824);                  // 0x41e679..0x41e67f: lea ecx, [ebx+0x10824]; call 0x4449b0
        if (G.data_4a0e74 === 0xa) {                    // 0x41e684..0x41e68b: cmp dword [0x4a0e74], 0xa; jne 0x41e6a7
            // 0x41e68d..0x41e6a3: mov ecx, 0x4a0e78; push ecx; push [0x4a0e74]; mov ecx, [ebx+0xd878]; mov edx, [ecx];
            // call [edx] (CWorld vtable 0x48d2f0 slot 0x0 = sub_43c2b1); mov esi, eax
            // `push 0x4a0e78` is the ADDRESS of the char[0x100] map-path buffer, so the buffer object is passed.
            esi = ebx.field_0xd878.loadEpisode(G.data_4a0e74, G.data_4a0e78);
        } else {
            // 0x41e6a7..0x41e6b9: push 0; push [0x4a0e74]; mov ecx, [ebx+0xd878]; mov edx, [ecx]; call [edx]; mov esi, eax
            esi = ebx.field_0xd878.loadEpisode(G.data_4a0e74, 0);
        }
        if (esi === 0) {                                // 0x41e6bb..0x41e6bd: test esi, esi; je 0x41e6f3
            // 0x41e6f3..0x41e6fd: push 0xe0f; push 0x478d40 ("Episode initialization failed!"); call 0x437280
            sub_437280(0x478d40, 0xe0f);
            // 0x41e702..0x41e709: push 0; push 0; push 0x10; push edi; call [0x401fb8] PostMessageA; 0x41e70f: add esp, 8
            eax = PostMessageA(edi, 0x10, 0, 0);
            return eax;                                 // 0x41e712: jmp 0x41e6cc; ret 0xc
        }
        eax = sub_419c00(ebx, 0, 0, 0);                 // 0x41e6bf..0x41e6c7: push 0; push 0; push 0; mov ecx, ebx; call 0x419c00
        return eax;                                     // 0x41e6cc..0x41e6d2: ret 0xc
    }
    if (eax === 2) {                                    // 0x41e5b6..0x41e5b9: cmp eax, 2; je 0x41e714
        sub_419c00(ebx, 1, 0, 0);                     // 0x41e714..0x41e71c: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        const edx = ebx.field_0x40;                     // 0x41e721..0x41e724: mov ecx, [ebp-0x10]; mov edx, [ecx]
        if (edx) {                                      // 0x41e726..0x41e728: test edx, edx; je 0x41e73e
            sub_464848(edx);                            // 0x41e72a..0x41e72c: mov ecx, edx; call 0x464848
            sub_46af0c(ebx.field_0x40);                 // 0x41e731..0x41e73b: mov ecx, [ebp-0x10]; push [ecx]; call 0x46af0c; add esp, 4
        }
        ebx.field_0x40 = 0;                             // 0x41e73e..0x41e741: mov ecx, [ebp-0x10]; mov dword [ecx], 0
        esi = sub_46a378(0x40);                         // 0x41e747..0x41e751: push 0x40; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41e753..0x41e755: test esi, esi; je 0x41e760
            zeroInit(esi, 'C408ea0');                   // decision X2: new memory is zero-filled
            esi = sub_408ea0(esi);                      // 0x41e757..0x41e75e: mov ecx, esi; call 0x408ea0; mov esi, eax
        }
        ebx.field_0x24 = esi;                           // 0x41e760: mov [ebx+0x24], esi
        if (esi) {                                      // 0x41e763..0x41e765: test esi, esi; je 0x41e778
            eax = sub_408f60(esi, ebx.field_0x0);       // 0x41e767..0x41e76b: push [ebx]; mov ecx, esi; call 0x408f60
            if (eax !== 0) {                            // 0x41e770..0x41e772: test eax, eax; jne 0x41e6cc
                return eax;                             // 0x41e6cc..0x41e6d2: ret 0xc
            }
        }
        // 0x41e778..0x41e77f: push 0; push 0; push 0x10 (WM_CLOSE); push edi; call [0x401fb8] PostMessageA
        eax = PostMessageA(edi, 0x10, 0, 0);
        return eax;                                     // 0x41e785..0x41e78b: ret 0xc
    }
    return eax;                                         // 0x41e5bf: jmp 0x41e6cc; ret 0xc (eax = sub_464e46 result)
}

// Port of sub_41e790 — PseudoC-result/sub_41e790.c; ghidra fcn.0041e790.c; disasm 0x41e790
// thiscall (ecx = app, s0 = hWnd, s1/s2 = forwarded to sub_433705), ret 0xc. Called from sub_41adb0 @0x41b880.
export function sub_41e790(ecx, s0, s1, s2) {
    const ebx = ecx;                                    // 0x41e798: mov ebx, ecx
    // 0x41e79a..0x41e7a8: push [ebp+0x10]; push [ebp+0xc]; lea eax, [ebx+0x2c]; mov ecx, [eax]; mov [ebp-8], eax;
    // call 0x433705
    let eax = sub_433705(ebx.field_0x2c, s1, s2);
    if (eax !== 1) {                                    // 0x41e7ad..0x41e7b4: mov ecx, 1; cmp eax, ecx; jne 0x41e874
        return eax;                                     // 0x41e874..0x41e879: ret 0xc
    }
    // 0x41e7ba..0x41e7c0: lea ecx, [ebx+0xd450]; call 0x41ef50 (sub_41ef50 never writes ecx, so ecx is still
    // &this->+0xd450 afterwards; CApp.md §0 (d))
    const cfg = ebx.field_0xd450;                       // 0x41e7c6: mov [ebp-4], ecx
    const r350 = sub_41ef50(cfg);
    sub_460a44(G.data_4a0e54, r350);                    // 0x41e7c5..0x41e7ce: push eax; mov ecx, 0x4a0e54; call 0x460a44
    const r34c = sub_41ef70(cfg);                       // 0x41e7d3..0x41e7d6: mov ecx, [ebp-4]; call 0x41ef70
    sub_41e9c0(ebx, r34c);                              // 0x41e7db..0x41e7de: push eax; mov ecx, ebx; call 0x41e9c0
    ebx.field_0x107d4 = sub_41ef50(cfg);                // 0x41e7e3..0x41e7eb: mov ecx, [ebp-4]; call 0x41ef50; mov [ebx+0x107d4], eax
    // 0x41e7f1: call 0x41ef70 (ecx still = [ebp-4]: sub_41ef50 does not write ecx); mov [ebx+0x107d0], eax
    ebx.field_0x107d0 = sub_41ef70(cfg);
    sub_41d670(ebx, 0, 0);                              // 0x41e7fc..0x41e802: push 0; push 0; mov ecx, ebx; call 0x41d670
    sub_419c00(ebx, 1, 0, 0);                           // 0x41e807..0x41e80f: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
    const edx = ebx.field_0x2c;                         // 0x41e814..0x41e817: mov ecx, [ebp-8]; mov edx, [ecx]
    if (edx) {                                          // 0x41e819..0x41e81b: test edx, edx; je 0x41e831
        sub_433250(edx);                                // 0x41e81d..0x41e81f: mov ecx, edx; call 0x433250
        sub_46af0c(ebx.field_0x2c);                     // 0x41e824..0x41e82e: mov ecx, [ebp-8]; push [ecx]; call 0x46af0c; add esp, 4
    }
    ebx.field_0x2c = 0;                                 // 0x41e831..0x41e834: mov ecx, [ebp-8]; mov dword [ecx], 0
    let esi = sub_46a378(0x40);                         // 0x41e83a..0x41e844: push 0x40; call 0x46a378; add esp, 4; mov esi, eax
    if (esi) {                                          // 0x41e846..0x41e848: test esi, esi; je 0x41e853
        zeroInit(esi, 'C408ea0');                       // decision X2: new memory is zero-filled
        esi = sub_408ea0(esi);                          // 0x41e84a..0x41e851: mov ecx, esi; call 0x408ea0; mov esi, eax
    }
    ebx.field_0x24 = esi;                               // 0x41e853: mov [ebx+0x24], esi
    // 0x41e856..0x41e865: test esi, esi; je 0x41e87c; push [ebx]; mov ecx, esi; call 0x408f60; test eax, eax; je 0x41e87c
    if (esi && sub_408f60(esi, ebx.field_0x0) !== 0) {
        eax = sub_419c00(ebx, 0, 0, 0);                 // 0x41e867..0x41e86f: push 0; push 0; push 0; mov ecx, ebx; call 0x419c00
        return eax;                                     // 0x41e874..0x41e879: ret 0xc
    }
    // 0x41e87c..0x41e885: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
    eax = PostMessageA(s0, 0x10, 0, 0);
    return eax;                                         // 0x41e88b..0x41e890: ret 0xc
}

// Port of sub_41e893 — PseudoC-result/sub_41e893.c; ghidra fcn.0041e893.c; disasm 0x41e893
// fastcall (ecx = app); called from sub_41adb0 @0x41b163. Plain ret.
export function sub_41e893(ecx) {
    const ebx = ecx;                                    // 0x41e899: mov ebx, ecx
    // 0x41e89b..0x41e8a3: lea eax, [ebx+0x38]; mov ecx, [eax]; mov [ebp-4], eax; call 0x434720
    let eax = sub_434720(ebx.field_0x38);
    if (eax === 1) {                                    // 0x41e8a8..0x41e8ab: cmp eax, 1; je 0x41e8b9
        eax = sub_41c250(ebx, 0);                       // 0x41e8b9..0x41e8bd: push 0; mov ecx, ebx; call 0x41c250
        if (eax === 0) {                                // 0x41e8c2..0x41e8c4: test eax, eax; jne 0x41e8d9
            return eax;                                 // 0x41e8c6..0x41e8cb: ret
        }
        // 0x41e8d9..0x41e8e5: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
        eax = PostMessageA(G.data_477998, 0x10, 0, 0);
        return eax;                                     // 0x41e8eb: jmp 0x41e8c6; ret
    }
    if (eax === 2) {                                    // 0x41e8ad..0x41e8b0: cmp eax, 2; je 0x41e8cc
        eax = sub_41c250(ebx, 1);                       // 0x41e8cc..0x41e8d0: push 1; mov ecx, ebx; call 0x41c250
        if (eax === 0) {                                // 0x41e8d5..0x41e8d7: test eax, eax; je 0x41e8c6
            return eax;                                 // 0x41e8c6..0x41e8cb: ret
        }
        eax = PostMessageA(G.data_477998, 0x10, 0, 0);  // 0x41e8d9..0x41e8e5 (as above)
        return eax;                                     // 0x41e8eb: jmp 0x41e8c6; ret
    }
    if (eax === 3) {                                    // 0x41e8b2..0x41e8b5: cmp eax, 3; je 0x41e8ed
        sub_419c00(ebx, 1, 0, 0);                     // 0x41e8ed..0x41e8f5: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        const edx = ebx.field_0x38;                     // 0x41e8fa..0x41e8fd: mov ecx, [ebp-4]; mov edx, [ecx]
        if (edx) {                                      // 0x41e8ff..0x41e901: test edx, edx; je 0x41e917
            sub_434260(edx);                            // 0x41e903..0x41e905: mov ecx, edx; call 0x434260
            sub_46af0c(ebx.field_0x38);                 // 0x41e90a..0x41e914: mov ecx, [ebp-4]; push [ecx]; call 0x46af0c; add esp, 4
        }
        ebx.field_0x38 = 0;                             // 0x41e917..0x41e91a: mov ecx, [ebp-4]; mov dword [ecx], 0
        let esi = sub_46a378(0x40);                     // 0x41e920..0x41e92a: push 0x40; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41e92c..0x41e92e: test esi, esi; je 0x41e939
            zeroInit(esi, 'C408ea0');                   // decision X2: new memory is zero-filled
            esi = sub_408ea0(esi);                      // 0x41e930..0x41e937: mov ecx, esi; call 0x408ea0; mov esi, eax
        }
        ebx.field_0x24 = esi;                           // 0x41e939: mov [ebx+0x24], esi
        if (esi) {                                      // 0x41e93c..0x41e93e: test esi, esi; je 0x41e951
            eax = sub_408f60(esi, ebx.field_0x0);       // 0x41e940..0x41e944: push [ebx]; mov ecx, esi; call 0x408f60
            if (eax !== 0) {                            // 0x41e949..0x41e94b: test eax, eax; jne 0x41e8c6
                return eax;                             // 0x41e8c6..0x41e8cb: ret
            }
        }
        // 0x41e951..0x41e95d: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
        eax = PostMessageA(G.data_477998, 0x10, 0, 0);
        return eax;                                     // 0x41e963..0x41e968: ret
    }
    return eax;                                         // 0x41e8b7: jmp 0x41e8c6; ret (eax = sub_434720 result)
}

// Port of sub_41e970 — PseudoC-result/sub_41e970.c; ghidra fcn.0041e970.c; disasm 0x41e970
// thiscall (ecx = app, s0 = cursor index 0..3), ret 4. Returns SetCursor's result.
export function sub_41e970(ecx, s0) {
    const esi = ecx;                                    // 0x41e975: mov esi, ecx
    const eax = s0;                                     // 0x41e977: mov eax, [ebp+8]
    esi.field_0x20 = eax | 0;                           // 0x41e97a: mov [esi+0x20], eax
    const ebx = eax;                                    // 0x41e97d: mov ebx, eax
    // 0x41e97f..0x41e984: cmp ebx, 3; ja 0x41e9ac; jmp [4*ebx + 0x478ee4]
    if (ugt(ebx, 3)) {
        return SetCursor(esi.field_0x10);               // 0x41e9ac..0x41e9af: push [esi+0x10]; call [0x401fbc] SetCursor
    }
    switch (ebx) {                                      // table 0x478ee4 = [0x41e9ac, 0x41e98b, 0x41e996, 0x41e9a1]
        case 0:
            return SetCursor(esi.field_0x10);           // 0x41e9ac..0x41e9af: push [esi+0x10]; call [0x401fbc]
        case 1:
            return SetCursor(esi.field_0x14);           // 0x41e98b..0x41e98e: push [esi+0x14]; call [0x401fbc]; jmp 0x41e9b5
        case 2:
            return SetCursor(esi.field_0x18);           // 0x41e996..0x41e999: push [esi+0x18]; call [0x401fbc]; jmp 0x41e9b5
        case 3:
            return SetCursor(esi.field_0x1c);           // 0x41e9a1..0x41e9a4: push [esi+0x1c]; call [0x401fbc]; jmp 0x41e9b5
    }
}

// Port of sub_41e9c0 — PseudoC-result/sub_41e9c0.c; ghidra fcn.0041e9c0.c; disasm 0x41e9c0
// thiscall (ecx = app, s0 = volume level), ret 4: apply s0 to every CSoundSlot of the array at +0xe8
// (stride 0x108) by a pointer loop ending at this+0xd450 (CApp.md §5 +0xe8).
export function sub_41e9c0(ecx, s0) {
    const var_4 = ecx;                                  // 0x41e9c7: mov [ebp-4], ecx
    const edi = s0;                                     // 0x41e9ca: mov edi, [ebp+8]
    let i = 0;                                          // 0x41e9cd..0x41e9d0: ebx = [ebp-4] + 0xe8 (element 0)
    // 0x41e9d6..0x41e9d9: esi = [ebp-4] + 0xd450
    do {
        sub_4089a0(var_4.field_0xe8[i], edi);           // 0x41e9df..0x41e9e2: push edi; mov ecx, ebx; call 0x4089a0
        i = i + 1;                                      // 0x41e9e7: add ebx, 0x108
        // 0x41e9ed..0x41e9ef: cmp esi, ebx; ja 0x41e9df (0xd450 > 0xe8 + i*0x108, unsigned)
    } while (ugt(0xd450, 0xe8 + Math.imul(i, 0x108)));
    return;                                             // eax not set: original returns caller's stale eax
}

// Port of sub_41ea00 — PseudoC-result/sub_41ea00.c; ghidra fcn.0041ea00.c; disasm 0x41ea00
// thiscall (ecx = app, s0 = new info window, s1 = mode), ret 8. Returns s1.
export function sub_41ea00(ecx, s0, s1) {
    const ebx = ecx;                                    // 0x41ea05: mov ebx, ecx
    // 0x41ea07..0x41ea14: lea eax, [ebx+0xd884]; mov ecx, [eax]; test ecx, ecx; mov [ebp-4], eax; je 0x41ea35
    const c = ebx.field_0xd884;
    if (c) {
        if (c) {                                        // 0x41ea16..0x41ea18: test ecx, ecx; je 0x41ea2c
            sub_447bf4(c);                              // 0x41ea1a: call 0x447bf4
            sub_46af0c(ebx.field_0xd884);               // 0x41ea1f..0x41ea29: mov eax, [ebp-4]; push [eax]; call 0x46af0c; add esp, 4
        }
        ebx.field_0xd884 = 0;                           // 0x41ea2c..0x41ea2f: mov eax, [ebp-4]; mov dword [eax], 0
    }
    ebx.field_0xd884 = s0;                              // 0x41ea35..0x41ea38: mov eax, [ebp+8]; mov [ebx+0xd884], eax
    ebx.field_0xd888 = s1 | 0;                          // 0x41ea3e..0x41ea41: mov eax, [ebp+0xc]; mov [ebx+0xd888], eax
    return s1;                                          // eax = [ebp+0xc]; ret 8
}

// Port of sub_41ea50 — PseudoC-result/sub_41ea50.c; ghidra fcn.0041ea50.c; disasm 0x41ea50
// fastcall (ecx = app): Flip the primary surface, restoring it on DDERR_SURFACELOST and retrying while
// DDERR_WASSTILLDRAWING. Plain ret.
export function sub_41ea50(ecx) {
    const eax = ecx;                                    // 0x41ea56..0x41ea59: mov [ebp-4], ecx; mov eax, [ebp-4]
    if (eax.field_0x44 !== 0) {                         // 0x41ea5c..0x41ea60: cmp dword [eax+0x44], 0; jne 0x41ea94
        return eax;                                     // 0x41ea94..0x41ea99: ret (eax = this)
    }
    const esi = eax;                                    // 0x41ea62..0x41ea64: mov esi, eax; add esi, 4 (&this->+0x4)
    let ebx;
    for (;;) {
        // 0x41ea67..0x41ea70: push 0; push 0; mov ecx, [esi]; push ecx; mov ecx, [ecx]; call [ecx+0x2c]
        // (IDirectDrawSurface::Flip(NULL, 0))
        ebx = esi.field_0x4.flip(0, 0);   // 0x41ea73: mov ebx, eax
        if (ebx === 0) {                                // 0x41ea75..0x41ea77: test ebx, ebx; je 0x41ea94
            return ebx;
        }
        if ((ebx >>> 0) === 0x887601c2) {               // 0x41ea79..0x41ea7f: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x41ea8c
            ebx = sub_419290();                         // 0x41ea81..0x41ea86: call 0x419290; mov ebx, eax
            if (ebx !== 0) {                            // 0x41ea88..0x41ea8a: test ebx, ebx; jne 0x41ea94
                return ebx;
            }
        }
        // 0x41ea8c..0x41ea92: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x41ea67
        if ((ebx >>> 0) !== 0x8876021c) {
            return ebx;                                 // 0x41ea94..0x41ea99: ret (eax = ebx)
        }
    }
}

// Port of sub_41eaa0 — PseudoC-result/sub_41eaa0.c; ghidra fcn.0041eaa0.c; disasm 0x41eaa0
// thiscall (ecx = app, s0 = sound slot index), ret 4.
export function sub_41eaa0(ecx, s0) {
    const esi = ecx;                                    // 0x41eaa6: mov esi, ecx
    let ebx = s0;                                       // 0x41eaa8: mov ebx, [ebp+8]
    if (esi.field_0xe4 !== 0) {                         // 0x41eaab..0x41eab2: cmp dword [esi+0xe4], 0; je 0x41eae0
        if (!((ebx | 0) < 0xcd)) {                      // 0x41eab4..0x41eaba: cmp ebx, 0xcd; jl 0x41eabe (signed)
            ebx = 0;                                    // 0x41eabc: xor ebx, ebx
        }
        // 0x41eabe..0x41eace: mov ecx, ebx; imul ecx, ecx, 0x108; add ecx, esi; add ecx, 0xe8; mov [ebp-4], ecx
        // UNVERIFIED: a negative s0 passes the signed bound check and indexes before the start of the +0xe8 array
        // (original reads/writes this+0xe8+s0*0x108); ported literally.
        const slot = esi.field_0xe8[ebx];
        sub_408a40(slot);                               // 0x41ead1: call 0x408a40
        sub_408980(slot, 0);                            // 0x41ead6..0x41eadb: push 0; mov ecx, [ebp-4]; call 0x408980
    }
    return;                                             // eax not set: original returns caller's stale eax
}

// Port of sub_41ef30 — PseudoC-result/sub_41ef30.c; ghidra fcn.0041ef30.c; disasm 0x41ef30
// fastcall (ecx = app). Plain ret; returns sub_41ee70's eax.
export function sub_41ef30(ecx) {
    const var_4 = ecx;                                  // 0x41ef34: mov [ebp-4], ecx
    // 0x41ef37..0x41ef40: mov ecx, [ebp-4]; add ecx, 0x107d8; call 0x41ee70
    return sub_41ee70(var_4.field_0x107d8);
}

// Port of sub_426a50 — PseudoC-result/sub_426a50.c; ghidra fcn.00426a50.c; disasm 0x426a50
// fastcall (ecx = app): getter of &this->+0x107d8 (embedded CAppSub107d8). Plain ret.
export function sub_426a50(ecx) {
    const var_4 = ecx;                                  // 0x426a54: mov [ebp-4], ecx
    return var_4.field_0x107d8;                         // 0x426a57..0x426a5a: mov eax, [ebp-4]; add eax, 0x107d8
}

// Port of sub_436c30 — PseudoC-result/sub_436c30.c; ghidra fcn.00436c30.c; disasm 0x436c30
// fastcall (ecx = app): getter of &this->+0x10810 (embedded CAppSub10810). Plain ret.
export function sub_436c30(ecx) {
    const var_4 = ecx;                                  // 0x436c34: mov [ebp-4], ecx
    return var_4.field_0x10810;                         // 0x436c37..0x436c3a: mov eax, [ebp-4]; add eax, 0x10810
}

// Port of sub_43dd70 — PseudoC-result/sub_43dd70.c; ghidra fcn.0043dd70.c; disasm 0x43dd70
// fastcall (ecx = app): getter of +0xe890. Plain ret.
export function sub_43dd70(ecx) {
    const var_4 = ecx;                                  // 0x43dd74: mov [ebp-4], ecx
    return var_4.field_0xe890;                          // 0x43dd77..0x43dd7a: mov eax, [ebp-4]; mov eax, [eax+0xe890]
}

// Port of sub_43ddd0 — PseudoC-result/sub_43ddd0.c; ghidra fcn.0043ddd0.c; disasm 0x43ddd0
// fastcall (ecx = app): getter of &this->+0xd88c (char buffer; the array object itself is the pointer to its
// first byte). Plain ret.
export function sub_43ddd0(ecx) {
    const var_4 = ecx;                                  // 0x43ddd4: mov [ebp-4], ecx
    return var_4.field_0xd88c;                          // 0x43ddd7..0x43ddda: mov eax, [ebp-4]; add eax, 0xd88c
}

// Port of sub_43e540 — PseudoC-result/sub_43e540.c; ghidra fcn.0043e540.c; disasm 0x43e540
// fastcall (ecx = app): getter of +0x48. Plain ret.
export function sub_43e540(ecx) {
    const var_4 = ecx;                                  // 0x43e544: mov [ebp-4], ecx
    return var_4.field_0x48;                            // 0x43e547..0x43e54a: mov eax, [ebp-4]; mov eax, [eax+0x48]
}

// Port of sub_43e560 — PseudoC-result/sub_43e560.c; ghidra fcn.0043e560.c; disasm 0x43e560
// fastcall (ecx = app): getter of +0xc (WM_ACTIVATEAPP wParam). Plain ret.
export function sub_43e560(ecx) {
    const var_4 = ecx;                                  // 0x43e564: mov [ebp-4], ecx
    return var_4.field_0xc;                             // 0x43e567..0x43e56a: mov eax, [ebp-4]; mov eax, [eax+0xc]
}

// Port of sub_468dc0 — PseudoC-result/sub_468dc0.c; ghidra fcn.00468dc0.c; disasm 0x468dc0
// fastcall (ecx = app): getter of +0xe4 (IDirectSound). Plain ret.
export function sub_468dc0(ecx) {
    const var_4 = ecx;                                  // 0x468dc4: mov [ebp-4], ecx
    return var_4.field_0xe4;                            // 0x468dc7..0x468dca: mov eax, [ebp-4]; mov eax, [eax+0xe4]
}
