// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 4: network-session start sub_41c250, game-screen creation after world load sub_41c843, "server mode" test
// sub_41c916, join-screen result handler sub_41c951, join-by-address sub_41c9c3, host/join start sub_41cd36.
//
// Representations used in this file:
//  - Embedded sub-objects (+0x68 CAppSub68, +0xd450 CAppConfig, +0x10834 CAppSub10834) are the nested objects
//    created by zeroInit(…, 'CApp') (§4); `lea ecx,[this+off]` → `arg1.field_0xNN`.
//  - +0x80 is the char[0x50] host-address buffer (Int8Array, §11 Strings).
//  - The word globals 0x476970 / 0x476972 are the low / high halves of the int32 property G.data_476970
//    (_globals.md 0x476970: lo16 = word flag 0x476970, hi16 = word 0x476972).
//  - +0xe0 comm objects (CCUDPGameServerComm vt 0x491780 / CCUDPGameCommunication vt 0x48dee4) are called through
//    obj.vtable; their classes are deferred (network, decision 2026-10-12), so these calls reach throwing stubs.
//  - String literals and code pointers are image VAs (numbers, §4). Win32 imports are called by API name:
//    [0x401f14] = Sleep, [0x401fb8] = PostMessageA (crt-library.md import table).
//  - Stack-sharing (§7a): `push 1; push n; push 9; mov ecx,0x4a0cc0; call sub_467000` leaves the first `push 1`
//    on the stack (sub_467000 pops 2 slots), and it becomes the last argument of the following call.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, hi16s, hi16u, i16, lo16u, u16, ugt, ule } from "../runtime/mem.js";
import { PostMessageA, Sleep } from "../runtime/win32.js";
import { sub_414e20, sub_41efb0, sub_41efd0, sub_41f010 } from "./CAppConfig_part1.js";
import { sub_464280 } from "./CAppSub10834.js";
import { sub_43e305 } from "./CAppSub68.js";
import { sub_419c00 } from "./CApp_part1.js";
import { sub_419d00 } from "./CApp_part2.js";
import { sub_41ea00 } from "./CApp_part6.js";
import { sub_419180, sub_440001 } from "./CCListCommunication_part1.js";
import { sub_440c90 } from "./CCListCommunication_part2.js";
import { sub_4420a5 } from "./CCListCommunication_part3.js";
import { sub_4094b0, sub_40a160 } from "./CGameScreen_part1.js";
import { sub_447a41, sub_447bf4, sub_447c10, sub_4481a5 } from "./CInfoWindow.js";
import { sub_417860, sub_417ac0, sub_418500 } from "./CJoinGameScreen_part1.js";
import { sub_424360, sub_424950 } from "./CNewGameScreen_part1.js";
import { sub_433db0, sub_434260, sub_434322, sub_434340 } from "./CStartNetScreen_part1.js";
import { sub_467000 } from "./CStringTable.js";
import { sub_4191e0, sub_43edc7 } from "./classes.ts";
import { sub_469210, sub_469274, sub_46956c, sub_46a378, sub_46af0c } from "./crt.js";
import { sub_419140, sub_4191a0, sub_4191c0 } from "./free_4167a0.js";
import { sub_41eff0 } from "./free_41bf1c.js";
import { sub_437280 } from "./free_433b20.js";
// </imports>

// Port of sub_41c250 — PseudoC-result/sub_41c250.c; ghidra fcn.0041c250.c; disasm 0x41c250
// thiscall (ecx = app, s0 = host flag), ret 4. s0 != 0: create the comm object at +0xe0 (server or client, per
// sub_41c916), start it, then the new-game screen at +0x30. s0 == 0: pick a received packet from the +0x68 list,
// check its version against the words 0x476972 / 0x476970, then join (CBuffer256 packet + CJoinGameScreen at +0x34)
// or show a CInfoWindow error. Returns 0 (ok), 1, 3, 4, 5, 6 or 7.
export function sub_41c250(ecx, s0) {
    const ebx = ecx;                                    // 0x41c259: mov ebx, ecx
    let eax = 0;                                        // 0x41c25b: xor eax, eax
    ebx.field_0xd8 = eax;                               // 0x41c25d: mov [ebx+0xd8], eax
    ebx.field_0xd87c = s0;                              // 0x41c263..0x41c266: mov ecx, [ebp+8]; mov [ebx+0xd87c], ecx
    if (s0 !== 0) {                                     // 0x41c26c..0x41c26e: test ecx, ecx; je 0x41c45c
        ebx.field_0xd4 = eax;                           // 0x41c274: mov [ebx+0xd4], eax
        sub_419c00(ebx, 1, eax, eax);                   // 0x41c27a..0x41c280: push eax; push eax; push 1; mov ecx, ebx; call 0x419c00
        let esi;
        if (sub_41c916(ebx) !== 0) {                    // 0x41c285..0x41c28e: mov ecx, ebx; call 0x41c916; test eax, eax; je 0x41c2b4
            esi = sub_46a378(0x208);                    // 0x41c290..0x41c29d: push 0x208; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                  // 0x41c29f..0x41c2a1: test esi, esi; je 0x41c2ac
                zeroInit(esi, 'CCUDPGameServerComm');   // decision X2: new memory is zero-filled (ctor sub_4651e4)
                esi = esi.initCUDPGameServerComm();                  // 0x41c2a3..0x41c2aa: mov ecx, esi; call 0x4651e4; mov esi, eax
            }
            ebx.field_0xe0 = esi;                       // 0x41c2ac: mov [ebx+0xe0], esi
            // 0x41c2b2: jmp 0x41c2d6
        } else {
            esi = sub_46a378(0x2c8);                    // 0x41c2b4..0x41c2c1: push 0x2c8; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                  // 0x41c2c3..0x41c2c5: test esi, esi; je 0x41c2d0
                zeroInit(esi, 'CCUDPGameCommunication'); // decision X2: new memory is zero-filled (ctor sub_458200)
                esi = esi.initCUDPGameCommunication();                  // 0x41c2c7..0x41c2ce: mov ecx, esi; call 0x458200; mov esi, eax
            }
            ebx.field_0xe0 = esi;                       // 0x41c2d0: mov [ebx+0xe0], esi
        }
        const comm = ebx.field_0xe0;                    // 0x41c2d6: mov eax, [ebx+0xe0]
        if (!comm) {                                    // 0x41c2dc..0x41c2de: test eax, eax; je 0x41c604
            // 0x41c604..0x41c610: push 1; push 0x478e24 "Game communication creation failed!"; call 0x437280; add esp, 8
            sub_437280(0x478e24, 1);
            return 3;                                   // 0x41c613..0x41c61e: mov eax, 3; ret 4
        }
        if (comm.vtc() !== 0) {             // 0x41c2e4..0x41c2ed: mov ecx, eax; mov eax, [eax]; call [eax+0xc]; test eax, eax; jne 0x41c621
            return 4;                                   // 0x41c621..0x41c62c: mov eax, 4; ret 4
        }
        Sleep(0x64);                                    // 0x41c2f3..0x41c2f5: push 0x64; call [0x401f14] Sleep
        if (sub_41c916(ebx) !== 0) {                    // 0x41c2fb..0x41c304: mov ecx, ebx; call 0x41c916; test eax, eax; je 0x41c35a
            const var_1c = ebx.field_0xd450;            // 0x41c306..0x41c30c: lea ecx, [ebx+0xd450]; mov [ebp-0x1c], ecx
            const port = i16(sub_41efb0(var_1c));       // 0x41c30f..0x41c314: call 0x41efb0; cwde
            // push eax (0x41c315)
            const host = sub_41efd0(var_1c);            // 0x41c316..0x41c319: mov ecx, [ebp-0x1c]; call 0x41efd0
            // push eax (0x41c31e)
            const c = ebx.field_0xe0;                   // 0x41c31f..0x41c325: mov ecx, [ebx+0xe0]; mov eax, [ecx]
            if (c.vt14(host, port) !== 0) {  // 0x41c327..0x41c32c: call [eax+0x14]; test eax, eax; je 0x41c3eb
                // 0x41c332..0x41c33d: push 1; push 7; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                const str = sub_467000(G.data_4a0cc0, 9, 7);
                // 0x41c342..0x41c347: push eax; push 1; mov ecx, ebx; call 0x419c00 (3rd slot = the leftover push 1 @0x41c332)
                sub_419c00(ebx, 1, str, 1);
                return 5;                               // 0x41c34c..0x41c357: mov eax, 5; ret 4
            }
        } else {
            // 0x41c35a..0x41c36e: push 0x12c; push 0; lea eax, [ebx+0xe0]; mov ecx, [eax]; mov edx, [ecx];
            //                     mov [ebp-0x18], eax; call [edx+0x2c]
            let c = ebx.field_0xe0;
            c.vt2c(0, 0x12c);
            c = ebx.field_0xe0;                         // 0x41c371..0x41c37f: push 0x3e8; push 1; mov eax, [ebp-0x18]; mov ecx, [eax]; call [edx+0x2c]
            c.vt2c(1, 0x3e8);
            c = ebx.field_0xe0;                         // 0x41c382..0x41c390: push 0x7d0; push 2; ...; call [edx+0x2c]
            c.vt2c(2, 0x7d0);
            c = ebx.field_0xe0;                         // 0x41c393..0x41c39f: push 0x5dc; ...; call [edx+0x30]
            c.vt30(0x5dc);
            c = ebx.field_0xe0;                         // 0x41c3a2..0x41c3ab: push 2; ...; call [edx+0x38]
            c.vt38(2);
            c = ebx.field_0xe0;                         // 0x41c3ae..0x41c3bc: push 0x2a08; push 0; ...; call [eax+0x14]
            if (c.vt14(0, 0x2a08) !== 0) {   // 0x41c3bf..0x41c3c1: test eax, eax; je 0x41c3eb
                // 0x41c3c3..0x41c3ce: push 1; push 8; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                const str = sub_467000(G.data_4a0cc0, 9, 8);
                // 0x41c3d3..0x41c3d8: push eax; push 1; mov ecx, ebx; call 0x419c00 (3rd slot = the leftover push 1 @0x41c3c3)
                sub_419c00(ebx, 1, str, 1);
                return 5;                               // 0x41c3dd..0x41c3e8: mov eax, 5; ret 4
            }
        }
        // 0x41c3eb: delete +0x38 (CStartNetScreen)
        // 0x41c3eb..0x41c3f5: lea ecx, [ebx+0x38]; mov edx, [ecx]; test edx, edx; mov [ebp-0x14], ecx; je 0x41c40b
        if (ebx.field_0x38) {
            sub_434260(ebx.field_0x38);                 // 0x41c3f7..0x41c3f9: mov ecx, edx; call 0x434260
            sub_46af0c(ebx.field_0x38);                 // 0x41c3fe..0x41c408: mov ecx, [ebp-0x14]; push [ecx]; call 0x46af0c; add esp, 4
        }
        ebx.field_0x38 = 0;                             // 0x41c40b..0x41c410: xor ecx, ecx; mov edx, [ebp-0x14]; mov [edx], ecx
        esi = sub_46a378(0x510);                        // 0x41c412..0x41c41f: push 0x510; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41c421..0x41c423: test esi, esi; je 0x41c42e
            zeroInit(esi, 'CNewGameScreen');            // decision X2: new memory is zero-filled (ctor sub_424360)
            esi = sub_424360(esi);                      // 0x41c425..0x41c42c: mov ecx, esi; call 0x424360; mov esi, eax
        }
        ebx.field_0x30 = esi;                           // 0x41c42e: mov [ebx+0x30], esi
        // 0x41c431..0x41c444: test esi, esi; je 0x41c62f; push [ebx]; mov ecx, esi; call 0x424950; test eax, eax; je 0x41c62f
        if (!esi || sub_424950(esi, ebx.field_0x0) === 0) {
            // 0x41c62f..0x41c63b: push 1; push 0x478e48 "New game display creation failed!"; call 0x437280; add esp, 8
            sub_437280(0x478e48, 1);
            return 6;                                   // 0x41c63e..0x41c649: mov eax, 6; ret 4
        }
        sub_419c00(ebx, 0, 0, 0);                       // 0x41c44a..0x41c452: push 0; push 0; push 0; mov ecx, ebx; call 0x419c00
        return 0;                                       // 0x41c457: jmp 0x41c5f9; 0x41c5f9..0x41c601: xor eax, eax; ret 4
    }

    // 0x41c45c: s0 == 0 — join path
    const var_8 = ebx.field_0x68;                       // 0x41c45e..0x41c461: lea ecx, [ebx+0x68]; mov [ebp-8], ecx
    let esi = sub_43e305(var_8, 1);                     // 0x41c45c..0x41c469: push 1; call 0x43e305; mov esi, eax
    // 0x41c46b..0x41c478: test esi, esi; je 0x41c497; mov ecx, esi; call 0x419140; test eax, eax; jne 0x41c497
    if (esi && sub_419140(esi) === 0) {
        const edi = var_8;                              // 0x41c47a: mov edi, [ebp-8]
        for (;;) {
            esi = sub_43e305(edi, 0);                   // 0x41c47d..0x41c486: push 0; mov ecx, edi; call 0x43e305; mov esi, eax
            if (!esi) {                                 // 0x41c488..0x41c48a: test esi, esi; je 0x41c497
                break;
            }
            if (sub_419140(esi) !== 0) {                // 0x41c48c..0x41c495: mov ecx, esi; call 0x419140; test eax, eax; je 0x41c47d
                break;
            }
        }
    }
    if (!esi) {                                         // 0x41c497..0x41c499: test esi, esi; je 0x41c52f
        return 1;                                       // 0x41c52f..0x41c53a: mov eax, 1; ret 4
    }
    let edi = 0;                                        // InfoWindow / CBuffer256 pointer (edi)
    // Shared tail 0x41c751 (InfoWindow failure): delete it if present, then 0x41c52f (return 1).
    const loc_41c751 = () => {
        if (!edi) {                                     // 0x41c751..0x41c753: test edi, edi; je 0x41c52f
            return 1;
        }
        if (!edi) {                                     // 0x41c759..0x41c75b: test edi, edi; je 0x41c52f
            return 1;
        }
        sub_447bf4(edi);                                // 0x41c761..0x41c763: mov ecx, edi; call 0x447bf4
        sub_46af0c(edi);                                // 0x41c768..0x41c76e: push edi; call 0x46af0c; add esp, 4
        return 1;                                       // 0x41c771: jmp 0x41c52f; mov eax, 1; ret 4
    };
    // 0x41c49f..0x41c4ad: push esi; lea ecx, [ebx+0x10834]; call 0x464280; test eax, eax; jne 0x41c64c
    if (sub_464280(ebx.field_0x10834, esi) !== 0) {
        // 0x41c64c: CInfoWindow with strings (9, 9..0xd)
        let w = sub_46a378(0x6c4);                      // 0x41c64c..0x41c659: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
        if (w) {                                        // 0x41c65b..0x41c65d: test esi, esi; je 0x41c679
            zeroInit(w, 'CInfoWindow');                 // decision X2: new memory is zero-filled (ctor sub_447a41)
            // 0x41c65f..0x41c66a: push 1; push 9; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
            const str = sub_467000(G.data_4a0cc0, 9, 9);
            // 0x41c66f..0x41c677: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41c65f); mov esi, eax
            w = sub_447a41(w, str, 1);
        }
        esi = w;
        edi = esi;                                      // 0x41c679: mov edi, esi
        // 0x41c67b..0x41c68e: test edi, edi; je 0x41c751; push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; je 0x41c751
        if (!edi || sub_447c10(esi, ebx.field_0x0) === 0) {
            return loc_41c751();
        }
        sub_4481a5(esi, 0, sub_467000(G.data_4a0cc0, 9, 0xa));  // 0x41c694..0x41c6a7: push 0xa; push 9; call 0x467000; push eax; push 0; mov ecx, esi; call 0x4481a5
        sub_4481a5(esi, 1, sub_467000(G.data_4a0cc0, 9, 0xb));  // 0x41c6ac..0x41c6bf: push 0xb; push 9; ...; push 1; call 0x4481a5
        sub_4481a5(esi, 2, sub_467000(G.data_4a0cc0, 9, 0xc));  // 0x41c6c4..0x41c6d7: push 0xc; push 9; ...; push 2; call 0x4481a5
        sub_4481a5(esi, 4, sub_467000(G.data_4a0cc0, 9, 0xd));  // 0x41c6dc..0x41c6ef: push 0xd; push 9; ...; push 4; call 0x4481a5
        sub_41ea00(ebx, esi, 0);                        // 0x41c6f4..0x41c6f9: push 0; push esi; mov ecx, ebx; call 0x41ea00
        sub_434322(ebx.field_0x38);                     // 0x41c6fe..0x41c701: mov ecx, [ebx+0x38]; call 0x434322
        return 0;                                       // 0x41c706..0x41c70e: xor eax, eax; ret 4
    }
    // Shared block 0x41c711 (version mismatch): CInfoWindow with strings (9, 0xe..0x14)
    const loc_41c711 = () => {
        let w = sub_46a378(0x6c4);                      // 0x41c711..0x41c71e: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
        if (w) {                                        // 0x41c720..0x41c722: test esi, esi; je 0x41c73e
            zeroInit(w, 'CInfoWindow');                 // decision X2: new memory is zero-filled (ctor sub_447a41)
            // 0x41c724..0x41c72f: push 1; push 0xe; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
            const str = sub_467000(G.data_4a0cc0, 9, 0xe);
            // 0x41c734..0x41c73c: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41c724); mov esi, eax
            w = sub_447a41(w, str, 1);
        }
        esi = w;
        edi = esi;                                      // 0x41c73e: mov edi, esi
        // 0x41c740..0x41c74f: test edi, edi; je 0x41c751; push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41c776
        if (!edi || sub_447c10(esi, ebx.field_0x0) === 0) {
            return loc_41c751();
        }
        sub_4481a5(esi, 0, sub_467000(G.data_4a0cc0, 9, 0xf));   // 0x41c776..0x41c789: push 0xf; push 9; call 0x467000; push eax; push 0; mov ecx, esi; call 0x4481a5
        sub_4481a5(esi, 1, sub_467000(G.data_4a0cc0, 9, 0x10));  // 0x41c78e..0x41c7a1: push 0x10; push 9; ...; push 1
        sub_4481a5(esi, 2, sub_467000(G.data_4a0cc0, 9, 0x11));  // 0x41c7a6..0x41c7b9: push 0x11; push 9; ...; push 2
        sub_4481a5(esi, 3, sub_467000(G.data_4a0cc0, 9, 0x12));  // 0x41c7be..0x41c7d1: push 0x12; push 9; ...; push 3
        sub_4481a5(esi, 5, sub_467000(G.data_4a0cc0, 9, 0x13));  // 0x41c7d6..0x41c7e9: push 0x13; push 9; ...; push 5
        sub_4481a5(esi, 6, sub_467000(G.data_4a0cc0, 9, 0x14));  // 0x41c7ee..0x41c801: push 0x14; push 9; ...; push 6
        sub_41ea00(ebx, esi, 0);                        // 0x41c806..0x41c80b: push 0; push esi; mov ecx, ebx; call 0x41ea00
        sub_434322(ebx.field_0x38);                     // 0x41c810..0x41c813: mov ecx, [ebx+0x38]; call 0x434322
        return 0;                                       // 0x41c818..0x41c820: xor eax, eax; ret 4
    };
    // 0x41c4b3..0x41c4c1: mov ecx, esi; call 0x41eff0; cmp ax, word [0x476972]; je 0x41c50f (16-bit compare)
    if (u16(sub_41eff0(esi)) !== hi16u(G.data_476970)) {
        // 0x41c4c3..0x41c4d7: movsx ecx, word [0x476972]; inc ecx; push ecx; mov ecx, esi; call 0x41eff0; cwde; pop ecx;
        //                     cmp ecx, eax; jne 0x41c711
        const ecx_1 = (hi16s(G.data_476970) + 1) | 0;
        if (ecx_1 !== i16(sub_41eff0(esi))) {
            return loc_41c711();
        }
        // 0x41c4dd..0x41c4f1: mov ecx, esi; call 0x41eff0; cwde; cdq; xor eax, edx; and eax, 1; add edx, eax;
        //                     test edx, edx; jne 0x41c711 (signed remainder v % 2)
        const v = i16(sub_41eff0(esi));
        const edx = v >> 31;
        if (((edx + ((v ^ edx) & 1)) | 0) !== 0) {
            return loc_41c711();
        }
        if (lo16u(G.data_476970) !== 0) {               // 0x41c4f7..0x41c4ff: cmp word [0x476970], 0; jne 0x41c711
            return loc_41c711();
        }
        ebx.field_0xd8 = 1;                             // 0x41c505: mov dword [ebx+0xd8], 1
    }
    // 0x41c50f: join request packet
    edi = sub_46a378(0x11c);                            // 0x41c50f..0x41c51c: push 0x11c; call 0x46a378; add esp, 4; mov edi, eax
    if (edi) {                                          // 0x41c51e..0x41c520: test edi, edi; je 0x41c52b
        zeroInit(edi, 'CBuffer256');                    // decision X2: new memory is zero-filled (ctor sub_43e618)
        edi = edi.initBuffer256();                          // 0x41c522..0x41c529: mov ecx, edi; call 0x43e618; mov edi, eax
    }
    if (!edi) {                                         // 0x41c52b..0x41c52d: test edi, edi; jne 0x41c53d
        return 1;                                       // 0x41c52f..0x41c53a: mov eax, 1; ret 4
    }
    const t_164 = sub_419180(ebx.field_0x64);           // 0x41c53d..0x41c540: mov ecx, [ebx+0x64]; call 0x419180
    // push eax (0x41c545)
    const t_8 = sub_4191a0(esi);                        // 0x41c546..0x41c548: mov ecx, esi; call 0x4191a0
    // push eax (0x41c54d)
    sub_43edc7(edi, t_8, t_164);                        // 0x41c54e..0x41c550: mov ecx, edi; call 0x43edc7
    const t_f8 = sub_4191c0(esi);                       // 0x41c555..0x41c557: mov ecx, esi; call 0x4191c0
    sub_4191e0(edi, t_f8);                              // 0x41c55c..0x41c55f: push eax; mov ecx, edi; call 0x4191e0
    sub_4420a5(ebx.field_0x64, edi);                    // 0x41c564..0x41c568: push edi; mov ecx, [ebx+0x64]; call 0x4420a5
    ebx.field_0x80[0] = 0;                              // 0x41c56d: mov byte [ebx+0x80], 0
    sub_419c00(ebx, 1, 0, 0);                           // 0x41c574..0x41c57c: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
    // 0x41c581..0x41c58b: lea ecx, [ebx+0x38]; mov edx, [ecx]; test edx, edx; mov [ebp-4], ecx; je 0x41c5a1
    if (ebx.field_0x38) {
        sub_434260(ebx.field_0x38);                     // 0x41c58d..0x41c58f: mov ecx, edx; call 0x434260
        sub_46af0c(ebx.field_0x38);                     // 0x41c594..0x41c59e: mov ecx, [ebp-4]; push [ecx]; call 0x46af0c; add esp, 4
    }
    ebx.field_0x38 = 0;                                 // 0x41c5a1..0x41c5a4: mov ecx, [ebp-4]; mov dword [ecx], 0
    let var_24 = sub_46a378(0x29c);                     // 0x41c5aa..0x41c5b9: push 0x29c; call 0x46a378; add esp, 4; test eax, eax; mov [ebp-0x24], eax
    if (var_24) {                                       // 0x41c5bc: je 0x41c5c8
        zeroInit(var_24, 'CJoinGameScreen');            // decision X2: new memory is zero-filled (ctor sub_417860)
        var_24 = sub_417860(var_24);                    // 0x41c5be..0x41c5c5: mov ecx, eax; call 0x417860; mov [ebp-0x24], eax
    }
    ebx.field_0x34 = var_24;                            // 0x41c5c8..0x41c5cb: mov ecx, [ebp-0x24]; mov [ebx+0x34], ecx
    // 0x41c5ce..0x41c5df: test ecx, ecx; je 0x41c823; push [ebx]; call 0x417ac0; test eax, eax; je 0x41c823
    if (!var_24 || sub_417ac0(var_24, ebx.field_0x0) === 0) {
        // 0x41c823..0x41c82f: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
        PostMessageA(G.data_477998, 0x10, 0, 0);
        return 7;                                       // 0x41c835..0x41c840: mov eax, 7; ret 4
    }
    ebx.field_0xd4 = 1;                                 // 0x41c5e5: mov dword [ebx+0xd4], 1
    ebx.field_0xdc = 0;                                 // 0x41c5ef: mov dword [ebx+0xdc], 0
    return 0;                                           // 0x41c5f9..0x41c601: xor eax, eax; ret 4
}

// Port of sub_41c843 — PseudoC-result/sub_41c843.c; ghidra fcn.0041c843.c; disasm 0x41c843
// thiscall (ecx = app), plain ret. Called from the world callback sub_4192f5 (code 0x400) @0x419303: passes the
// player name to the world's +0x162 object, registers sub_419310 as world callback, creates the CGameScreen at
// +0x4c (plus a CControl_Id03 added to the world when +0xd87c is set) and sets +0x48; on failure posts WM_CLOSE.
// Returns eax as left by the last call (caller 0x419303 ignores it).
export function sub_41c843(ecx) {
    const ebx = ecx;                                    // 0x41c84a: mov ebx, ecx
    // 0x41c84c..0x41c852: lea ecx, [ebx+0xd878]; mov [ebp-4], ecx  (&this->field_0xd878)
    const edi = ebx.field_0xd878.getLocalPlayer();           // 0x41c855..0x41c85c: mov ecx, [ecx]; call 0x43c184; mov edi, eax
    const name = sub_414e20(ebx.field_0xd450);          // 0x41c85e..0x41c864: lea ecx, [ebx+0xd450]; call 0x414e20
    edi.setName(name);                        // 0x41c869..0x41c86e: push eax; mov ecx, edi; mov edx, [edi]; call [edx+0x78]
    sub_419c00(ebx, 1, 0, 0);                           // 0x41c871..0x41c879: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
    // 0x41c87e..0x41c889: push ebx; push 0x419310 (code pointer, cdecl callback); mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x43af34
    ebx.field_0xd878.setNotifyCallback(0x419310, ebx);
    let esi = sub_46a378(0xaf4);                        // 0x41c88e..0x41c89b: push 0xaf4; call 0x46a378; add esp, 4; mov esi, eax
    if (esi) {                                          // 0x41c89d..0x41c89f: test esi, esi; je 0x41c8aa
        zeroInit(esi, 'CGameScreen');                   // decision X2: new memory is zero-filled (ctor sub_4094b0)
        esi = sub_4094b0(esi);                          // 0x41c8a1..0x41c8a8: mov ecx, esi; call 0x4094b0; mov esi, eax
    }
    ebx.field_0x4c = esi;                               // 0x41c8aa: mov [ebx+0x4c], esi
    let eax = esi;
    if (esi) {                                          // 0x41c8ad..0x41c8af: test esi, esi; je 0x41c8fd
        eax = sub_40a160(esi, ebx.field_0x0);           // 0x41c8b1..0x41c8b5: push [ebx]; mov ecx, esi; call 0x40a160
        if (eax !== 0) {                                // 0x41c8ba..0x41c8bc: test eax, eax; je 0x41c8fd
            if (ebx.field_0xd87c !== 0) {               // 0x41c8be..0x41c8c5: cmp dword [ebx+0xd87c], 0; je 0x41c8ef
                esi = sub_46a378(0x10);                 // 0x41c8c7..0x41c8d1: push 0x10; call 0x46a378; add esp, 4; mov esi, eax
                eax = esi;
                if (esi) {                              // 0x41c8d3..0x41c8d5: test esi, esi; je 0x41c8e0
                    zeroInit(esi, 'CControl_Id03');     // decision X2: new memory is zero-filled (ctor sub_404660)
                    esi = esi.initControlId03();              // 0x41c8d7..0x41c8de: mov ecx, esi; call 0x404660; mov esi, eax
                    eax = esi;
                }
                if (!esi) {                             // 0x41c8e0..0x41c8e2: test esi, esi; je 0x41c8fd
                    // 0x41c8fd..0x41c909: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
                    return PostMessageA(G.data_477998, 0x10, 0, 0);  // 0x41c90f..0x41c915: ret (eax = PostMessageA result)
                }
                // 0x41c8e4..0x41c8ea: push esi; mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x43b297
                eax = ebx.field_0xd878.issueCommand(esi);
            }
            ebx.field_0x48 = 1;                         // 0x41c8ef: mov dword [ebx+0x48], 1
            return eax;                                 // 0x41c8f6..0x41c8fc: ret
        }
    }
    // 0x41c8fd..0x41c909: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
    return PostMessageA(G.data_477998, 0x10, 0, 0);     // 0x41c90f..0x41c915: ret (eax = PostMessageA result)
}

// Port of sub_41c916 — PseudoC-result/sub_41c916.c; ghidra fcn.0041c916.c; disasm 0x41c916
// thiscall (ecx = app), plain ret. Returns 0 when the word flag 0x476970 is set; otherwise +0xd8 if +0xd4 is set,
// else 1 when the configured host string (CAppConfig +0x3c0) is non-empty.
export function sub_41c916(ecx) {
    const edx = ecx;                                    // 0x41c919: mov edx, ecx
    if (lo16u(G.data_476970) !== 0) {                   // 0x41c91b..0x41c923: cmp word [0x476970], 0; jne 0x41c94d
        return 0;                                       // 0x41c94d..0x41c950: xor eax, eax; ret
    }
    if (edx.field_0xd4 !== 0) {                         // 0x41c925..0x41c92c: cmp dword [edx+0xd4], 0; je 0x41c936
        return edx.field_0xd8;                          // 0x41c92e..0x41c935: mov eax, [edx+0xd8]; ret
    }
    const p = sub_41efd0(edx.field_0xd450);             // 0x41c936..0x41c93c: lea ecx, [edx+0xd450]; call 0x41efd0
    if (cbyte(p, 0) !== 0) {                            // 0x41c941..0x41c944: cmp byte [eax], 0; je 0x41c94d
        return 1;                                       // 0x41c946..0x41c94c: mov eax, 1; ret
    }
    return 0;                                           // 0x41c94d..0x41c950: xor eax, eax; ret
}

// Port of sub_41c951 — PseudoC-result/sub_41c951.c; ghidra fcn.0041c951.c; disasm 0x41c951
// thiscall (ecx = app, s0 = hWnd, s1, s2), ret 0xc. Forwards (s1, s2) to the join screen (+0x34) sub_418500; on
// result 1 tears the screens down (sub_419d00(0)) and creates the CStartNetScreen at +0x38; on failure posts
// WM_CLOSE to s0. Returns eax as left by the last call.
export function sub_41c951(ecx, s0, s1, s2) {
    const ebx = ecx;                                    // 0x41c956: mov ebx, ecx
    // 0x41c958..0x41c961: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [ebx+0x34]; call 0x418500
    let eax = sub_418500(ebx.field_0x34, s1, s2);
    if (eax !== 1) {                                    // 0x41c966..0x41c969: cmp eax, 1; jne 0x41c9bd
        return eax;                                     // 0x41c9bd..0x41c9c0: ret 0xc
    }
    eax = sub_419d00(ebx, 0);                           // 0x41c96b..0x41c96f: push 0; mov ecx, ebx; call 0x419d00
    if (eax === 0) {                                    // 0x41c974..0x41c976: test eax, eax; jne 0x41c9a8
        let esi = sub_46a378(0x2dc);                    // 0x41c978..0x41c985: push 0x2dc; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41c987..0x41c989: test esi, esi; je 0x41c994
            zeroInit(esi, 'CStartNetScreen');           // decision X2: new memory is zero-filled (ctor sub_433db0)
            esi = sub_433db0(esi);                      // 0x41c98b..0x41c992: mov ecx, esi; call 0x433db0; mov esi, eax
        }
        ebx.field_0x38 = esi;                           // 0x41c994: mov [ebx+0x38], esi
        if (esi) {                                      // 0x41c997..0x41c999: test esi, esi; je 0x41c9a8
            eax = sub_434340(esi, ebx.field_0x0);       // 0x41c99b..0x41c99f: push [ebx]; mov ecx, esi; call 0x434340
            if (eax !== 0) {                            // 0x41c9a4..0x41c9a6: test eax, eax; jne 0x41c9bd
                return eax;                             // 0x41c9bd..0x41c9c0: ret 0xc
            }
        }
    }
    // 0x41c9a8..0x41c9b1: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
    return PostMessageA(s0, 0x10, 0, 0);                // 0x41c9b7..0x41c9ba: ret 0xc (eax = PostMessageA result)
}

// Port of sub_41c9c3 — PseudoC-result/sub_41c9c3.c; ghidra fcn.0041c9c3.c; disasm 0x41c9c3
// thiscall (ecx = app), plain ret. Join by address: if the +0x80 host string is set, drop everything up to and
// including its first '/', create the client comm object at +0xe0 and connect to (+0x80, +0xd0); on connect
// failure, or when the retry counter +0xdc exceeds 3, show a CInfoWindow. Returns eax as left on each path
// (caller 0x41af50 ignores it).
export function sub_41c9c3(ecx) {
    const ebx = ecx;                                    // 0x41c9cf: mov ebx, ecx
    const var_110 = new Int8Array(0x100);               // stack char [ebp-0x110..ebp-0x11] (uninitialised; written by strcpy/sprintf before any read)
    let eax = ebx.field_0x80;                           // 0x41c9d1: lea eax, [ebx+0x80]
    const var_10 = ebx.field_0x80;                      // 0x41c9da: mov [ebp-0x10], eax
    let esi = 0;
    let edi = 0;
    // Shared tail 0x41cbbd: pop; ret
    // Shared tail 0x41cc62: delete the InfoWindow (edi) if present, then 0x41cbbd.
    const loc_41cc62 = () => {
        if (!edi) {                                     // 0x41cc62..0x41cc64: test edi, edi; je 0x41cbbd
            return eax;
        }
        sub_447bf4(edi);                                // 0x41cc6a..0x41cc6c: mov ecx, edi; call 0x447bf4
        sub_46af0c(edi);                                // 0x41cc71..0x41cc77: push edi; call 0x46af0c; add esp, 4
        // 0x41cc7a: jmp 0x41cbbd. UNVERIFIED: eax is operator delete's leftover (p - 4), not representable;
        // the only caller (0x41af50) does not read it.
        return;
    };
    if (var_10[0] !== 0) {                              // 0x41c9d7..0x41c9dd: cmp byte [eax], 0; je 0x41cb5a
        edi = 0;                                        // 0x41c9e3: xor edi, edi
        // 0x41c9e5..0x41c9f0: push eax; call 0x469274 strlen; add esp, 4; test eax, eax; je 0x41c9fe
        if (sub_469274(ebx.field_0x80) !== 0) {
            if (var_10[0] !== 0x2f) {                   // 0x41c9f2..0x41c9f8: mov ecx, [ebp-0x10]; cmp byte [ecx], 0x2f; jne 0x41cbc4
                // 0x41cbc4..0x41cbc7: mov edi, [ebp-0x10]; mov esi, [ebp-0x10]  (esi as index into +0x80)
                let i = 0;
                for (;;) {
                    i = i + 1;                          // 0x41cbca: inc esi
                    // 0x41cbcb..0x41cbdd: push edi; call 0x469274; add esp, 4; add eax, ebx; add eax, 0x80;
                    //                     cmp eax, esi; jbe 0x41cbe4 (unsigned: &buf[len] <= &buf[i])
                    if (ule(sub_469274(var_10), i)) {
                        break;
                    }
                    if (var_10[i] === 0x2f) {           // 0x41cbdf..0x41cbe2: cmp byte [esi], 0x2f; jne 0x41cbca
                        break;
                    }
                }
                edi = i;                                // 0x41cbe4..0x41cbec: mov edi, esi; lea ecx, [ebx+0x80]; sub edi, ecx
                // 0x41cbee: jmp 0x41c9fe
            }
        }
        // 0x41c9fe..0x41ca12: lea ecx, [ebx+0x80]; push ecx; mov [ebp-0xc], ecx; call 0x469274; add esp, 4;
        //                     cmp eax, edi; jbe 0x41ca3e (unsigned)
        const var_c = ebx.field_0x80;
        if (ugt(sub_469274(var_c), edi)) {
            // 0x41ca14..0x41ca26: mov ecx, ebx; add ecx, edi; add ecx, 0x81; push ecx; lea ecx, [ebp-0x110]; push ecx; call 0x469210 strcpy
            sub_469210(var_110, ebx.field_0x80.subarray(edi + 1));
            // 0x41ca2b..0x41ca3b: lea ecx, [ebp-0x110]; push ecx; mov ecx, [ebp-0xc]; push ecx; call 0x469210 strcpy; add esp, 0x10
            sub_469210(var_c, var_110);
        }
        if (sub_41c916(ebx) !== 0) {                    // 0x41ca3e..0x41ca47: mov ecx, ebx; call 0x41c916; test eax, eax; je 0x41ca6d
            esi = sub_46a378(0x208);                    // 0x41ca49..0x41ca56: push 0x208; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                  // 0x41ca58..0x41ca5a: test esi, esi; je 0x41ca65
                zeroInit(esi, 'CCUDPGameServerComm');   // decision X2: new memory is zero-filled (ctor sub_4651e4)
                esi = esi.initCUDPGameServerComm();                  // 0x41ca5c..0x41ca63: mov ecx, esi; call 0x4651e4; mov esi, eax
            }
            ebx.field_0xe0 = esi;                       // 0x41ca65: mov [ebx+0xe0], esi
            // 0x41ca6b: jmp 0x41ca8f
        } else {
            esi = sub_46a378(0x2c8);                    // 0x41ca6d..0x41ca7a: push 0x2c8; call 0x46a378; add esp, 4; mov esi, eax
            if (esi) {                                  // 0x41ca7c..0x41ca7e: test esi, esi; je 0x41ca89
                zeroInit(esi, 'CCUDPGameCommunication'); // decision X2: new memory is zero-filled (ctor sub_458200)
                esi = esi.initCUDPGameCommunication();                  // 0x41ca80..0x41ca87: mov ecx, esi; call 0x458200; mov esi, eax
            }
            ebx.field_0xe0 = esi;                       // 0x41ca89: mov [ebx+0xe0], esi
        }
        const comm = ebx.field_0xe0;                    // 0x41ca8f: mov eax, [ebx+0xe0]
        // 0x41ca95..0x41caa6: test eax, eax; je 0x41cbf3; mov ecx, eax; mov eax, [eax]; call [eax+0xc]; test eax, eax; jne 0x41cbf3
        if (!comm || comm.vtc() !== 0) {
            // 0x41cbf3..0x41cbff: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
            return PostMessageA(G.data_477998, 0x10, 0, 0);  // 0x41cc05..0x41cc0b: ret
        }
        if (sub_41c916(ebx) !== 0) {                    // 0x41caac..0x41cab5: mov ecx, ebx; call 0x41c916; test eax, eax; je 0x41cad5
            // 0x41cab7..0x41cad1: movsx ecx, word [ebx+0xd0]; push ecx; lea ecx, [ebx+0x80]; push ecx;
            //                     mov ecx, [ebx+0xe0]; mov edx, [ecx]; call [edx+0x14]; mov esi, eax
            const c = ebx.field_0xe0;
            esi = c.vt14(ebx.field_0x80, i16(ebx.field_0xd0));
            // 0x41cad3: jmp 0x41cb44
        } else {
            // 0x41cad5..0x41cae9: push 0x12c; push 0; lea ecx, [ebx+0xe0]; mov [ebp-4], ecx; mov ecx, [ecx]; mov edx, [ecx]; call [edx+0x2c]
            let c = ebx.field_0xe0;
            c.vt2c(0, 0x12c);
            c = ebx.field_0xe0;                         // 0x41caec..0x41cafa: push 0x3e8; push 1; mov ecx, [ebp-4]; mov ecx, [ecx]; call [edx+0x2c]
            c.vt2c(1, 0x3e8);
            c = ebx.field_0xe0;                         // 0x41cafd..0x41cb0b: push 0x7d0; push 2; ...; call [edx+0x2c]
            c.vt2c(2, 0x7d0);
            c = ebx.field_0xe0;                         // 0x41cb0e..0x41cb1a: push 0x5dc; ...; call [edx+0x30]
            c.vt30(0x5dc);
            c = ebx.field_0xe0;                         // 0x41cb1d..0x41cb26: push 2; ...; call [edx+0x38]
            c.vt38(2);
            // 0x41cb29..0x41cb42: movsx ecx, word [ebx+0xd0]; push ecx; lea ecx, [ebx+0x80]; push ecx;
            //                     mov ecx, [ebp-4]; mov ecx, [ecx]; mov edx, [ecx]; call [edx+0x14]; mov esi, eax
            c = ebx.field_0xe0;
            esi = c.vt14(ebx.field_0x80, i16(ebx.field_0xd0));
        }
        if (esi !== 0) {                                // 0x41cb44..0x41cb46: test esi, esi; jne 0x41cc0c
            // 0x41cc0c: connect failed
            ebx.field_0xd4 = 0;                         // 0x41cc0c..0x41cc0e: xor ecx, ecx; mov [ebx+0xd4], ecx
            ebx.field_0xd8 = 0;                         // 0x41cc14: mov [ebx+0xd8], ecx
            esi = sub_46a378(0x6c4);                    // 0x41cc1a..0x41cc27: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
            eax = esi;
            if (esi) {                                  // 0x41cc29..0x41cc2b: test esi, esi; je 0x41cc47
                zeroInit(esi, 'CInfoWindow');           // decision X2: new memory is zero-filled (ctor sub_447a41)
                // 0x41cc2d..0x41cc38: push 1; push 0x15; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
                const str = sub_467000(G.data_4a0cc0, 9, 0x15);
                // 0x41cc3d..0x41cc45: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41cc2d); mov esi, eax
                esi = sub_447a41(esi, str, 1);
                eax = esi;
            }
            edi = esi;                                  // 0x41cc47: mov edi, esi
            if (edi) {                                  // 0x41cc49..0x41cc4b: test edi, edi; je 0x41cc5a
                eax = sub_447c10(esi, ebx.field_0x0);   // 0x41cc4d..0x41cc51: push [ebx]; mov ecx, esi; call 0x447c10
                if (eax !== 0) {                        // 0x41cc56..0x41cc58: test eax, eax; jne 0x41ccd8
                    // 0x41ccd8..0x41ccf5: lea ecx, [ebx+0x80]; push ecx; push 0x16; push 9; mov ecx, 0x4a0cc0; call 0x467000;
                    //                     push eax; lea ecx, [ebp-0x110]; push ecx; call 0x46956c sprintf
                    //                     (3 cdecl slots, popped by `add esp, 0xc` @0x41cd2c)
                    sub_46956c(var_110, sub_467000(G.data_4a0cc0, 9, 0x16), ebx.field_0x80);
                    sub_4481a5(esi, 0, var_110);        // 0x41ccfa..0x41cd05: lea ecx, [ebp-0x110]; push ecx; push 0; mov ecx, esi; call 0x4481a5
                    sub_4481a5(esi, 2, sub_467000(G.data_4a0cc0, 9, 0x17));  // 0x41cd0a..0x41cd1d: push 0x17; push 9; call 0x467000; push eax; push 2; call 0x4481a5
                    return sub_41ea00(ebx, esi, 3);     // 0x41cd22..0x41cd35: push 3; push esi; mov ecx, ebx; call 0x41ea00; add esp, 0xc; ret
                }
            }
            if (!esi) {                                 // 0x41cc5a..0x41cc5c: test esi, esi; je 0x41cbbd
                return eax;
            }
            return loc_41cc62();                        // 0x41cc62
        }
        eax = 0;                                        // 0x41cb4c: xor eax, eax
        ebx.field_0xd4 = eax;                           // 0x41cb4e: mov [ebx+0xd4], eax
        ebx.field_0xd8 = eax;                           // 0x41cb54: mov [ebx+0xd8], eax
    }
    // 0x41cb5a: retry counter
    if (ebx.field_0xdc <= 3) {                          // 0x41cb5a..0x41cb61: cmp dword [ebx+0xdc], 3; jle 0x41cbbd (signed)
        return eax;                                     // 0x41cbbd..0x41cbc3: ret
    }
    ebx.field_0xd4 = 0;                                 // 0x41cb63..0x41cb65: xor ecx, ecx; mov [ebx+0xd4], ecx
    ebx.field_0xd8 = 0;                                 // 0x41cb6b: mov [ebx+0xd8], ecx
    esi = sub_46a378(0x6c4);                            // 0x41cb71..0x41cb7e: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
    eax = esi;
    if (esi) {                                          // 0x41cb80..0x41cb82: test esi, esi; je 0x41cb9e
        zeroInit(esi, 'CInfoWindow');                   // decision X2: new memory is zero-filled (ctor sub_447a41)
        // 0x41cb84..0x41cb8f: push 1; push 0x18; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
        const str = sub_467000(G.data_4a0cc0, 9, 0x18);
        // 0x41cb94..0x41cb9c: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41cb84); mov esi, eax
        esi = sub_447a41(esi, str, 1);
        eax = esi;
    }
    edi = esi;                                          // 0x41cb9e: mov edi, esi
    if (edi) {                                          // 0x41cba0..0x41cba2: test edi, edi; je 0x41cbb5
        eax = sub_447c10(esi, ebx.field_0x0);           // 0x41cba4..0x41cba8: push [ebx]; mov ecx, esi; call 0x447c10
        if (eax !== 0) {                                // 0x41cbad..0x41cbaf: test eax, eax; jne 0x41cc7f
            sub_4481a5(esi, 0, sub_467000(G.data_4a0cc0, 9, 0x19));  // 0x41cc7f..0x41cc92: push 0x19; push 9; call 0x467000; push eax; push 0; mov ecx, esi; call 0x4481a5
            sub_4481a5(esi, 2, sub_467000(G.data_4a0cc0, 9, 0x1a));  // 0x41cc97..0x41ccaa: push 0x1a; push 9; ...; push 2
            sub_4481a5(esi, 3, sub_467000(G.data_4a0cc0, 9, 0x1b));  // 0x41ccaf..0x41ccc2: push 0x1b; push 9; ...; push 3
            return sub_41ea00(ebx, esi, 3);             // 0x41ccc7..0x41ccd7: push 3; push esi; mov ecx, ebx; call 0x41ea00; ret
        }
    }
    if (esi) {                                          // 0x41cbb5..0x41cbb7: test esi, esi; jne 0x41cc62
        return loc_41cc62();
    }
    return eax;                                         // 0x41cbbd..0x41cbc3: ret
}

// Port of sub_41cd36 — PseudoC-result/sub_41cd36.c; ghidra fcn.0041cd36.c; disasm 0x41cd36
// thiscall (ecx = app, s0 = host address (char*) or 0), ret 4. Called from sub_419f10 @0x41a285.
// Creates the CCListCommunication at +0x64 if missing. s0 == 0 (+0xd87c = 1, host): client comm object at +0xe0
// configured from CAppConfig, started, then the new-game screen at +0x30. s0 != 0 (+0xd87c = 0, join): join screen
// at +0x34, copy s0 to +0x80, comm object at +0xe0 connected to (+0x80, 0x2a08). Returns 1 on success, else 0.
export function sub_41cd36(ecx, s0) {
    const ebx = ecx;                                    // 0x41cd41: mov ebx, ecx
    const var_128 = new Int8Array(0x104);               // stack char [ebp-0x128..ebp-0x25] (uninitialised; written by sprintf before any read)
    let esi;
    if (ebx.field_0x64 === 0) {                         // 0x41cd43..0x41cd47: cmp dword [ebx+0x64], 0; jne 0x41cd84
        esi = sub_46a378(0x194);                        // 0x41cd49..0x41cd56: push 0x194; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41cd58..0x41cd5a: test esi, esi; je 0x41cd6a
            zeroInit(esi, 'CCListCommunication');       // decision X2: new memory is zero-filled (ctor sub_440001)
            esi = sub_440001(esi, 0x31de);              // 0x41cd5c..0x41cd68: push 0x31de; mov ecx, esi; call 0x440001; mov esi, eax
        }
        ebx.field_0x64 = esi;                           // 0x41cd6a: mov [ebx+0x64], esi
        if (!esi) {                                     // 0x41cd6d..0x41cd6f: test esi, esi; je 0x41d105
            return 0;                                   // 0x41d105..0x41d10c: xor eax, eax; ret 4
        }
        if (sub_440c90(esi) !== 0) {                    // 0x41cd75..0x41cd7e: mov ecx, esi; call 0x440c90; test eax, eax; jne 0x41d105
            return 0;                                   // 0x41d105..0x41d10c: xor eax, eax; ret 4
        }
    }
    if (s0 === 0) {                                     // 0x41cd84..0x41cd88: cmp dword [ebp+8], 0; jne 0x41cd96
        ebx.field_0xd87c = 1;                           // 0x41cd8a: mov dword [ebx+0xd87c], 1
    } else {
        ebx.field_0xd87c = 0;                           // 0x41cd96: mov dword [ebx+0xd87c], 0
    }
    if (ebx.field_0xd87c !== 0) {                       // 0x41cda0..0x41cda7: cmp dword [ebx+0xd87c], 0; je 0x41cedb
        sub_419c00(ebx, 1, 0, 0);                       // 0x41cdad..0x41cdb5: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        esi = sub_46a378(0x2c8);                        // 0x41cdba..0x41cdc7: push 0x2c8; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41cdc9..0x41cdcb: test esi, esi; je 0x41cdd6
            zeroInit(esi, 'CCUDPGameCommunication');    // decision X2: new memory is zero-filled (ctor sub_458200)
            esi = esi.initCUDPGameCommunication();                      // 0x41cdcd..0x41cdd4: mov ecx, esi; call 0x458200; mov esi, eax
        }
        // 0x41cdd6..0x41cde3: lea ecx, [ebx+0xe0]; mov [ecx], esi; test esi, esi; mov [ebp-0x24], ecx; mov [ebp-0x20], esi
        ebx.field_0xe0 = esi;
        if (!esi) {                                     // 0x41cde6: je 0x41d031
            // 0x41d031..0x41d03c: push 1; push 0x1f; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
            const str = sub_467000(G.data_4a0cc0, 9, 0x1f);
            // 0x41d041..0x41d047: push eax; call 0x437280 (2nd slot = the leftover push 1 @0x41d031); add esp, 8
            sub_437280(str, 1);
            return 0;                                   // 0x41d04a..0x41d051: xor eax, eax; ret 4
        }
        if (esi.vtc() !== 0) {               // 0x41cdec..0x41cdf5: mov ecx, esi; mov eax, [ecx]; call [eax+0xc]; test eax, eax; jne 0x41d105
            return 0;                                   // 0x41d105..0x41d10c: xor eax, eax; ret 4
        }
        Sleep(0x64);                                    // 0x41cdfb..0x41cdfd: push 0x64; call [0x401f14] Sleep
        const var_1c = ebx.field_0xd450;                // 0x41ce05..0x41ce0b: lea ecx, [ebx+0xd450]; mov [ebp-0x1c], ecx
        let r = sub_41f010(var_1c, 0);                  // 0x41ce03..0x41ce0e: push 0; call 0x41f010
        let c = ebx.field_0xe0;                         // 0x41ce13..0x41ce1d: push eax; push 0; mov eax, [ebp-0x24]; mov ecx, [eax]; mov edx, [ecx]; call [edx+0x2c]
        c.vt2c(0, r);
        r = sub_41f010(var_1c, 1);                      // 0x41ce20..0x41ce25: push 1; mov ecx, [ebp-0x1c]; call 0x41f010
        c = ebx.field_0xe0;                             // 0x41ce2a..0x41ce34: push eax; push 1; ...; call [edx+0x2c]
        c.vt2c(1, r);
        r = sub_41f010(var_1c, 2);                      // 0x41ce37..0x41ce3c: push 2; mov ecx, [ebp-0x1c]; call 0x41f010
        c = ebx.field_0xe0;                             // 0x41ce41..0x41ce4b: push eax; push 2; ...; call [edx+0x2c]
        c.vt2c(2, r);
        r = sub_41f010(var_1c, 3);                      // 0x41ce4e..0x41ce53: push 3; mov ecx, [ebp-0x1c]; call 0x41f010
        c = ebx.field_0xe0;                             // 0x41ce58..0x41ce60: push eax; ...; call [edx+0x30]
        c.vt30(r);
        r = sub_41f010(var_1c, 4);                      // 0x41ce63..0x41ce68: push 4; mov ecx, [ebp-0x1c]; call 0x41f010
        c = ebx.field_0xe0;                             // 0x41ce6d..0x41ce75: push eax; ...; call [edx+0x38]
        c.vt38(r);
        c = ebx.field_0xe0;                             // 0x41ce78..0x41ce86: push 0x2a08; push 0; mov eax, [ebp-0x24]; mov ecx, [eax]; mov eax, [ecx]; call [eax+0x14]
        if (c.vt14(0, 0x2a08) !== 0) {       // 0x41ce89..0x41ce8b: test eax, eax; jne 0x41d054
            // 0x41d054..0x41d05f: push 1; push 0x20; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
            const str = sub_467000(G.data_4a0cc0, 9, 0x20);
            // 0x41d064..0x41d069: push eax; push 1; mov ecx, ebx; call 0x419c00 (3rd slot = the leftover push 1 @0x41d054)
            sub_419c00(ebx, 1, str, 1);
            return 0;                                   // 0x41d06e..0x41d075: xor eax, eax; ret 4
        }
        esi = sub_46a378(0x510);                        // 0x41ce91..0x41ce9e: push 0x510; call 0x46a378; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41cea0..0x41cea2: test esi, esi; je 0x41cead
            zeroInit(esi, 'CNewGameScreen');            // decision X2: new memory is zero-filled (ctor sub_424360)
            esi = sub_424360(esi);                      // 0x41cea4..0x41ceab: mov ecx, esi; call 0x424360; mov esi, eax
        }
        ebx.field_0x30 = esi;                           // 0x41cead: mov [ebx+0x30], esi
        // 0x41ceb0..0x41cec3: test esi, esi; je 0x41d078; push [ebx]; mov ecx, esi; call 0x424950; test eax, eax; je 0x41d078
        if (!esi || sub_424950(esi, ebx.field_0x0) === 0) {
            // 0x41d078..0x41d083: push 1; push 0x21; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
            const str = sub_467000(G.data_4a0cc0, 9, 0x21);
            // 0x41d088..0x41d08e: push eax; call 0x437280 (2nd slot = the leftover push 1 @0x41d078); add esp, 8
            sub_437280(str, 1);
            return 0;                                   // 0x41d091..0x41d098: xor eax, eax; ret 4
        }
        sub_419c00(ebx, 0, 0, 0);                       // 0x41cec9..0x41ced1: push 0; push 0; push 0; mov ecx, ebx; call 0x419c00
        return 1;                                       // 0x41ced6: jmp 0x41d024; 0x41d024..0x41d02e: mov eax, 1; ret 4
    }

    // 0x41cedb: join path
    sub_419c00(ebx, 1, 0, 0);                           // 0x41cedb..0x41cee3: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
    esi = sub_46a378(0x29c);                            // 0x41cee8..0x41cef5: push 0x29c; call 0x46a378; add esp, 4; mov esi, eax
    if (esi) {                                          // 0x41cef7..0x41cef9: test esi, esi; je 0x41cf04
        zeroInit(esi, 'CJoinGameScreen');               // decision X2: new memory is zero-filled (ctor sub_417860)
        esi = sub_417860(esi);                          // 0x41cefb..0x41cf02: mov ecx, esi; call 0x417860; mov esi, eax
    }
    ebx.field_0x34 = esi;                               // 0x41cf04: mov [ebx+0x34], esi
    if (!esi) {                                         // 0x41cf07..0x41cf09: test esi, esi; je 0x41d105
        return 0;                                       // 0x41d105..0x41d10c: xor eax, eax; ret 4
    }
    if (sub_417ac0(esi, ebx.field_0x0) === 0) {         // 0x41cf0f..0x41cf1a: push [ebx]; mov ecx, esi; call 0x417ac0; test eax, eax; je 0x41d105
        return 0;                                       // 0x41d105..0x41d10c: xor eax, eax; ret 4
    }
    const var_10 = ebx.field_0x80;                      // 0x41cf23..0x41cf2a: lea ecx, [ebx+0x80]; push ecx; mov [ebp-0x10], ecx
    // 0x41cf20..0x41cf2d: push [ebp+8]; ...; call 0x469210 strcpy (2 cdecl slots, popped by `add esp, 8` @0x41cf4e)
    // UNVERIFIED: original can overflow +0x80 (char[0x50]) here — strcpy has no capacity check (X8).
    sub_469210(var_10, s0);
    esi = sub_46a378(0x2c8);                            // 0x41cf32..0x41cf3f: push 0x2c8; call 0x46a378; add esp, 4; mov esi, eax
    if (esi) {                                          // 0x41cf41..0x41cf43: test esi, esi; je 0x41cf4e
        zeroInit(esi, 'CCUDPGameCommunication');        // decision X2: new memory is zero-filled (ctor sub_458200)
        esi = esi.initCUDPGameCommunication();                          // 0x41cf45..0x41cf4c: mov ecx, esi; call 0x458200; mov esi, eax
    }
    // 0x41cf4e..0x41cf5e: add esp, 8; lea ecx, [ebx+0xe0]; mov [ecx], esi; test esi, esi; mov [ebp-0xc], ecx; mov [ebp-8], esi
    ebx.field_0xe0 = esi;
    if (!esi) {                                         // 0x41cf61: je 0x41d105
        return 0;                                       // 0x41d105..0x41d10c: xor eax, eax; ret 4
    }
    if (esi.vtc() !== 0) {                   // 0x41cf67..0x41cf70: mov ecx, esi; mov eax, [ecx]; call [eax+0xc]; test eax, eax; jne 0x41d105
        return 0;                                       // 0x41d105..0x41d10c: xor eax, eax; ret 4
    }
    const var_4 = ebx.field_0xd450;                     // 0x41cf78..0x41cf7e: lea ecx, [ebx+0xd450]; mov [ebp-4], ecx
    let r = sub_41f010(var_4, 0);                       // 0x41cf76..0x41cf81: push 0; call 0x41f010
    let c = ebx.field_0xe0;                             // 0x41cf86..0x41cf90: push eax; push 0; mov eax, [ebp-0xc]; mov ecx, [eax]; mov edx, [ecx]; call [edx+0x2c]
    c.vt2c(0, r);
    r = sub_41f010(var_4, 1);                           // 0x41cf93..0x41cf98: push 1; mov ecx, [ebp-4]; call 0x41f010
    c = ebx.field_0xe0;                                 // 0x41cf9d..0x41cfa7: push eax; push 1; ...; call [edx+0x2c]
    c.vt2c(1, r);
    r = sub_41f010(var_4, 2);                           // 0x41cfaa..0x41cfaf: push 2; mov ecx, [ebp-4]; call 0x41f010
    c = ebx.field_0xe0;                                 // 0x41cfb4..0x41cfbe: push eax; push 2; ...; call [edx+0x2c]
    c.vt2c(2, r);
    r = sub_41f010(var_4, 3);                           // 0x41cfc1..0x41cfc6: push 3; mov ecx, [ebp-4]; call 0x41f010
    c = ebx.field_0xe0;                                 // 0x41cfcb..0x41cfd3: push eax; ...; call [edx+0x30]
    c.vt30(r);
    // 0x41cfd6..0x41cfdb: push 2; mov ecx, [ebp-4]; call 0x41f010 — index 2 here (the host path above uses 4 @0x41ce63)
    r = sub_41f010(var_4, 2);
    c = ebx.field_0xe0;                                 // 0x41cfe0..0x41cfe8: push eax; ...; call [edx+0x38]
    c.vt38(r);
    c = ebx.field_0xe0;                                 // 0x41cfeb..0x41cffb: push 0x2a08; mov eax, [ebp-0x10]; push eax; mov eax, [ebp-0xc]; mov ecx, [eax]; mov eax, [ecx]; call [eax+0x14]
    if (c.vt14(var_10, 0x2a08) === 0) {      // 0x41cffe..0x41d000: test eax, eax; jne 0x41d09b
        ebx.field_0xdc = 0;                             // 0x41d006: mov dword [ebx+0xdc], 0
        ebx.field_0xd4 = 0;                             // 0x41d010: mov dword [ebx+0xd4], 0
        ebx.field_0xd8 = 0;                             // 0x41d01a: mov dword [ebx+0xd8], 0
        return 1;                                       // 0x41d024..0x41d02e: mov eax, 1; ret 4
    }
    // 0x41d09b: connect failed
    ebx.field_0xd4 = 0;                                 // 0x41d09b..0x41d09d: xor ecx, ecx; mov [ebx+0xd4], ecx
    ebx.field_0xd8 = 0;                                 // 0x41d0a3: mov [ebx+0xd8], ecx
    ebx.field_0xdc = 0;                                 // 0x41d0a9: mov [ebx+0xdc], ecx
    esi = sub_46a378(0x6c4);                            // 0x41d0af..0x41d0bc: push 0x6c4; call 0x46a378; add esp, 4; mov esi, eax
    if (esi) {                                          // 0x41d0be..0x41d0c0: test esi, esi; je 0x41d0dc
        zeroInit(esi, 'CInfoWindow');                   // decision X2: new memory is zero-filled (ctor sub_447a41)
        // 0x41d0c2..0x41d0cd: push 1; push 0x22; push 9; mov ecx, 0x4a0cc0; call 0x467000 (pops 2 slots)
        const str = sub_467000(G.data_4a0cc0, 9, 0x22);
        // 0x41d0d2..0x41d0da: push eax; mov ecx, esi; call 0x447a41 (2nd slot = the leftover push 1 @0x41d0c2); mov esi, eax
        esi = sub_447a41(esi, str, 1);
    }
    // 0x41d0dc..0x41d0eb: test esi, esi; je 0x41d0ed; push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41d10f
    if (esi && sub_447c10(esi, ebx.field_0x0) !== 0) {
        // 0x41d10f..0x41d12c: lea ecx, [ebx+0x80]; push ecx; push 0x23; push 9; mov ecx, 0x4a0cc0; call 0x467000;
        //                     push eax; lea ecx, [ebp-0x128]; push ecx; call 0x46956c sprintf
        //                     (3 cdecl slots, popped by `add esp, 0xc` @0x41d163)
        sub_46956c(var_128, sub_467000(G.data_4a0cc0, 9, 0x23), ebx.field_0x80);
        sub_4481a5(esi, 0, var_128);                    // 0x41d131..0x41d13c: lea ecx, [ebp-0x128]; push ecx; push 0; mov ecx, esi; call 0x4481a5
        sub_4481a5(esi, 2, sub_467000(G.data_4a0cc0, 9, 0x24));  // 0x41d141..0x41d154: push 0x24; push 9; call 0x467000; push eax; push 2; call 0x4481a5
        sub_41ea00(ebx, esi, 3);                        // 0x41d159..0x41d15e: push 3; push esi; mov ecx, ebx; call 0x41ea00
        return 0;                                       // 0x41d166..0x41d16d: xor eax, eax; ret 4
    }
    if (esi) {                                          // 0x41d0ed..0x41d0ef: test esi, esi; je 0x41d105
        if (esi) {                                      // 0x41d0f1..0x41d0f3: test esi, esi; je 0x41d105
            sub_447bf4(esi);                            // 0x41d0f5..0x41d0f7: mov ecx, esi; call 0x447bf4
            sub_46af0c(esi);                            // 0x41d0fc..0x41d102: push esi; call 0x46af0c; add esp, 4
        }
    }
    return 0;                                           // 0x41d105..0x41d10c: xor eax, eax; ret 4
}
