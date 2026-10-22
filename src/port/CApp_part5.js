// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 5: licence-screen message sub_41d170, sound-effect table load/unload sub_41d255, info-window message
// sub_41d3e0, new-game-screen message sub_41d5c0, play sound effect sub_41d670, comm-object packet pump
// sub_41d700, CCListCommunication packet pump sub_41d8f0.
//
// Representations used in this file:
//  - The embedded CSoundSlot[0xcd] array at +0xe8 (stride 0x108) and the embedded sub-objects (+0x68 CAppSub68,
//    +0xd450 CAppConfig, +0x107d8 CAppSub107d8, +0x10810 CAppSub10810) are the nested objects/arrays created by
//    zeroInit(…, 'CApp') (§4). Element `this+0xe8+i*0x108` → `app.field_0xe8[i]`; `lea ecx,[this+off]` of an
//    embedded struct → `app.field_0xNN`.
//  - `lea reg,[this+off]` of a scalar/pointer field kept in a register or stack temp ("local alias", CApp.md §1.3)
//    is a plain field access in JS.
//  - Stack char buffers are Uint8Arrays sized from the frame layout (§12c); string literals, string-table results
//    (sub_467000) and the static name tables 0x478700 / 0x477a1c are image VAs (numbers, §4, §6).
//  - Packet out-params (`lea eax,[ebp-N]; push eax` to a "get next packet" call) are localRef()s (§4).
//  - Win32 imports are called by API name: [0x401fb8] = PostMessageA.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, i16, localRef, pack16, rd32, ref, uge, ugt, ule, ult, wr32 } from "../runtime/mem.js";
import { PostMessageA } from "../runtime/win32.js";
import { sub_43ccb0 } from "./C43c7f0_part1.js";
import { sub_41ef70 } from "./CAppConfig_part1.js";
import { sub_41ee70, sub_41ee90, sub_41f090, sub_461288 } from "./CAppSub107d8.js";
import { sub_45f0f8 } from "./CAppSub10810.js";
import { sub_43e332 } from "./CAppSub68.js";
import { sub_419a92, sub_419c00 } from "./CApp_part1.js";
import { sub_419d00 } from "./CApp_part2.js";
import { sub_41e140, sub_41ea00 } from "./CApp_part6.js";
import { sub_440001 } from "./CCListCommunication_part1.js";
import { sub_440c90, sub_440fe0 } from "./CCListCommunication_part2.js";
import { sub_40ffd0, sub_410080 } from "./CGameScreen_part6.js";
import { sub_447a41, sub_447bf4, sub_447c10, sub_4481a5 } from "./CInfoWindow.js";
import { sub_4187d7 } from "./CJoinGameScreen_part1.js";
import { sub_45c8b1, sub_45cd91 } from "./CLicenceScreen.js";
import { sub_425983 } from "./CNewGameScreen_part2.js";
import { sub_426280, sub_4262e0 } from "./CNewGameScreen_part3.js";
import { sub_4085b3, sub_4085f6, sub_408780, sub_408810, sub_4089a0 } from "./CSoundSlot.js";
import { sub_41f070, sub_433db0, sub_434340 } from "./CStartNetScreen_part1.js";
import { sub_4366a5 } from "./CStartNetScreen_part3.js";
import { sub_467000 } from "./CStringTable.js";
import { sub_41f040, sub_43c052, sub_43fab0, sub_43fbd4, sub_43fd95, sub_443fd0 } from "./classes.ts";
import { sub_469274, sub_46956c, sub_46a378, sub_46af0c } from "./crt.js";
import { sub_419210 } from "./free_4167a0.js";
import { sub_41f0b0 } from "./free_41bf1c.js";
import { sub_437280 } from "./free_433b20.js";
import { sub_443230, sub_443946 } from "./free_4431c0.js";
// </imports>

// Port of sub_41d170 — PseudoC-result/sub_41d170.c; ghidra fcn.0041d170.c; disasm 0x41d170
// thiscall (this = app, s0 = hWnd, s1/s2 = message words passed on to the licence screen), ret 0xc.
export function sub_41d170(ecx, s0, s1, s2) {
    const ebx = ecx;                                         // 0x41d178: mov ebx, ecx
    // 0x41d17a..0x41d186: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [ebx+0xe8b4]; call 0x45cd91
    let eax = sub_45cd91(ebx.field_0xe8b4, s1, s2);
    if (eax <= 0) {                                          // 0x41d18b..0x41d18d: test eax, eax; jle 0x41d24d (signed)
        return eax;                                          // 0x41d24d..0x41d252: ret 0xc
    }
    let toClose = false;                                     // target 0x41d236
    if (ebx.field_0x64 === 0) {                              // 0x41d193..0x41d197: cmp dword [ebx+0x64], 0; jne 0x41d1cc
        let esi = sub_46a378(0x194);                         // 0x41d199..0x41d1a6: push 0x194; call 0x46a378 (operator new)
        if (esi) {                                           // 0x41d1a8..0x41d1aa: test esi, esi; je 0x41d1ba
            zeroInit(esi, 'CCListCommunication');            // decision X2: new memory is zero-filled
            esi = sub_440001(esi, 0x31de);                   // 0x41d1ac..0x41d1b8: push 0x31de; mov ecx, esi; call 0x440001; mov esi, eax
        }
        ebx.field_0x64 = esi;                                // 0x41d1ba: mov [ebx+0x64], esi
        if (!esi) {                                          // 0x41d1bd..0x41d1bf: test esi, esi; je 0x41d236
            toClose = true;
        } else if (sub_440c90(esi) !== 0) {                  // 0x41d1c1..0x41d1ca: mov ecx, esi; call 0x440c90; test eax, eax; jne 0x41d236
            toClose = true;
        }
    }
    if (!toClose) {
        // 0x41d1cc
        let esi = sub_46a378(0x2dc);                         // 0x41d1cc..0x41d1d9: push 0x2dc; call 0x46a378 (operator new)
        if (esi) {                                           // 0x41d1db..0x41d1dd: test esi, esi; je 0x41d1e8
            zeroInit(esi, 'CStartNetScreen');                // decision X2: new memory is zero-filled
            esi = sub_433db0(esi);                           // 0x41d1df..0x41d1e6: mov ecx, esi; call 0x433db0; mov esi, eax
        }
        ebx.field_0x38 = esi;                                // 0x41d1e8: mov [ebx+0x38], esi
        sub_419c00(ebx, 1, 0, 0);                            // 0x41d1eb..0x41d1f3: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        // 0x41d1f8..0x41d202: lea ecx, [ebx+0xe8b4]; mov edx, [ecx]; test edx, edx; mov [ebp-4], ecx
        const edx = ebx.field_0xe8b4;
        if (edx) {                                           // 0x41d205: je 0x41d21b
            sub_45c8b1(edx);                                 // 0x41d207..0x41d209: mov ecx, edx; call 0x45c8b1
            sub_46af0c(ebx.field_0xe8b4);                    // 0x41d20e..0x41d218: mov ecx, [ebp-4]; push [ecx]; call 0x46af0c; add esp, 4
        }
        ebx.field_0xe8b4 = 0;                                // 0x41d21b..0x41d21e: mov ecx, [ebp-4]; mov dword [ecx], 0
        const c = ebx.field_0x38;                            // 0x41d224: mov ecx, [ebx+0x38]
        if (c) {                                             // 0x41d227..0x41d229: test ecx, ecx; je 0x41d236
            eax = sub_434340(c, ebx.field_0x0);              // 0x41d22b..0x41d22d: push [ebx]; call 0x434340
            if (eax !== 0) {                                 // 0x41d232..0x41d234: test eax, eax; jne 0x41d24d
                return eax;                                  // 0x41d24d..0x41d252: ret 0xc
            }
        }
    }
    // 0x41d236..0x41d23f: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
    return PostMessageA(s0, 0x10, 0, 0);                     // 0x41d245..0x41d24a: ret 0xc (eax = PostMessageA result)
}

// Port of sub_41d255 — PseudoC-result/sub_41d255.c; ghidra fcn.0041d255.c; disasm 0x41d255
// thiscall (this = app, s0 = mode, read as `movsx eax, word [ebp+8]`), ret 4.
// Mode 1: (re)load every slot from the name table 0x478700; mode 2: release every slot; any other mode: load
// from the name table 0x477a1c (slots whose name pointer is 0 are released instead).
export function sub_41d255(ecx, s0) {
    const edx = ecx;                                         // 0x41d261: mov edx, ecx
    const var_11c = new Uint8Array(0x100);                   // [ebp-0x11c..ebp-0x1d]: sprintf buffer (frame layout, §12c)
    if (edx.field_0xe4 === 0) {                              // 0x41d263..0x41d26a: cmp dword [edx+0xe4], 0; je 0x41d383
        return;                                              // eax not set: original returns caller's stale eax
    }
    const eax = i16(s0);                                     // 0x41d270: movsx eax, word [ebp+8]
    if (eax === 1) {                                         // 0x41d274..0x41d277: cmp eax, 1; je 0x41d287
        // 0x41d287..0x41d2a6: ebx = 0; [ebp-0x1c] = &edx[0xe8]; [ebp-0x18] = &edx[0xe4]; [ebp-0x14] = &edx[0xd450];
        // esi = 0 (byte offset into the slot array); edi = 0x478700 (name table)
        let ebx = 0;
        let edi = 0x478700;
        for (;;) {
            const slot = edx.field_0xe8[ebx];                // 0x41d2ab..0x41d2b0: mov ecx, esi; add ecx, [ebp-0x1c]; mov [ebp-4], ecx
            sub_4085b3(slot);                                // 0x41d2b3: call 0x4085b3
            const name = ro_u32(edi);                        // 0x41d2b8: mov ecx, [edi] (read-only pointer table, _globals.md 0x478700)
            if (name !== 0) {                                // 0x41d2ba..0x41d2bc: test ecx, ecx; je 0x41d30b
                // 0x41d2be..0x41d2c7: mov edx, [ebp-0x18]; push [edx]; push ecx; mov ecx, [ebp-4]; call 0x4085f6
                if (sub_4085f6(slot, name, edx.field_0xe4) !== 0) { // 0x41d2cc..0x41d2ce: test eax, eax; je 0x41d2f8
                    // 0x41d2d0..0x41d2df: push ebx; push [edi]; push 0x478e6a ("%s (%ld) sound effect loading failed!");
                    // lea ecx, [ebp-0x11c]; push ecx; call 0x46956c (sprintf)
                    sub_46956c(var_11c, 0x478e6a, ro_u32(edi), ebx);
                    sub_437280(var_11c, 0xba6);              // 0x41d2e4..0x41d2f5: push 0xba6; lea ecx, [ebp-0x11c]; push ecx; call 0x437280; add esp, 0x18
                }
                const vol = sub_41ef70(edx.field_0xd450);    // 0x41d2f8..0x41d2fb: mov ecx, [ebp-0x14]; call 0x41ef70
                sub_4089a0(edx.field_0xe8[ebx], vol);        // 0x41d300..0x41d306: push eax; mov ecx, esi; add ecx, [ebp-0x1c]; call 0x4089a0
            }
            // 0x41d30b..0x41d314: add esi, 0x108; add edi, 4; inc ebx
            edi = edi + 4;
            ebx = ebx + 1;
            if (uge(ebx, 0xcd)) {                            // 0x41d315..0x41d31b: cmp ebx, 0xcd; jae 0x41d383
                break;
            }
        }                                                    // 0x41d31d: jmp 0x41d2ab
        return;                                              // 0x41d383..0x41d389: ret 4 — eax not set by a final store: original returns stale eax
    }
    if (eax === 2) {                                         // 0x41d279..0x41d27c: cmp eax, 2; je 0x41d31f
        // 0x41d31f..0x41d325: ebx = &edx[0xe8]; esi = &edx[0xd450]
        let ebx = 0;                                         // element index of the pointer ebx
        for (;;) {
            sub_4085b3(edx.field_0xe8[ebx]);                 // 0x41d32b..0x41d32d: mov ecx, ebx; call 0x4085b3
            ebx = ebx + 1;                                   // 0x41d332: add ebx, 0x108
            // 0x41d338..0x41d33a: cmp esi, ebx; jbe 0x41d383 (&edx[0xd450] <= &edx[0xe8 + ebx*0x108], unsigned)
            if (ule(0xd450, 0xe8 + Math.imul(ebx, 0x108))) {
                break;
            }
        }                                                    // 0x41d33c: jmp 0x41d32b
        return;                                              // 0x41d383..0x41d389: ret 4 — eax not set by a final store: original returns stale eax
    }
    // 0x41d282: jmp 0x41d33e (every other mode)
    // 0x41d33e..0x41d35d: ebx = 0; [ebp-0x10] = &edx[0xe8]; [ebp-0xc] = &edx[0xe4]; [ebp-8] = &edx[0xd450];
    // esi = 0; edi = 0x477a1c (name table)
    let ebx = 0;
    let edi = 0x477a1c;
    for (;;) {
        if (ro_u32(edi) !== 0) {                             // 0x41d362..0x41d365: cmp dword [edi], 0; jne 0x41d38c (read-only table, _globals.md 0x477a1c)
            // 0x41d38c..0x41d398: mov ecx, [ebp-0xc]; push [ecx]; push [edi]; mov ecx, esi; add ecx, [ebp-0x10]; call 0x4085f6
            if (sub_4085f6(edx.field_0xe8[ebx], ro_u32(edi), edx.field_0xe4) !== 0) { // 0x41d39d..0x41d39f: test eax, eax; je 0x41d3c9
                // 0x41d3a1..0x41d3b0: push ebx; push [edi]; push 0x478e6a; lea ecx, [ebp-0x11c]; push ecx; call 0x46956c (sprintf)
                sub_46956c(var_11c, 0x478e6a, ro_u32(edi), ebx);
                sub_437280(var_11c, 0xbba);                  // 0x41d3b5..0x41d3c6: push 0xbba; lea ecx, [ebp-0x11c]; push ecx; call 0x437280; add esp, 0x18
            }
            const vol = sub_41ef70(edx.field_0xd450);        // 0x41d3c9..0x41d3cc: mov ecx, [ebp-8]; call 0x41ef70
            sub_4089a0(edx.field_0xe8[ebx], vol);            // 0x41d3d1..0x41d3d7: push eax; mov ecx, esi; add ecx, [ebp-0x10]; call 0x4089a0
        } else {                                             // 0x41d3dc: jmp 0x41d371 (the branch above rejoins after the release)
            sub_4085b3(edx.field_0xe8[ebx]);                 // 0x41d367..0x41d36c: mov ecx, esi; add ecx, [ebp-0x10]; call 0x4085b3
        }
        // 0x41d371..0x41d37a: add esi, 0x108; add edi, 4; inc ebx
        edi = edi + 4;
        ebx = ebx + 1;
        if (!ult(ebx, 0xcd)) {                               // 0x41d37b..0x41d381: cmp ebx, 0xcd; jb 0x41d362
            break;
        }
    }
    return;                                                  // 0x41d383..0x41d389: ret 4 — eax not set by a final store: original returns stale eax
}

// Port of sub_41d3e0 — PseudoC-result/sub_41d3e0.c; ghidra fcn.0041d3e0.c; disasm 0x41d3e0
// thiscall (this = app, s0 = mode, s1 = char* message text, s2 = passed on to CGameScreen sub_40ffd0), ret 0xc.
// Modes 2/3 open the info window at +0xd884 (if none is open) and fill up to 10 lines from s1.
export function sub_41d3e0(ecx, s0, s1, s2) {
    const var_110 = ecx;                                     // 0x41d3ec: mov [ebp-0x110], ecx
    const esi = s1;                                          // 0x41d3f2: mov esi, [ebp+0xc]
    let eax = s0;                                            // 0x41d3f5: mov eax, [ebp+8]
    const var_10c = new Uint8Array(0x100);                   // [ebp-0x10c..ebp-0xd]: line buffer (frame layout, §12c)
    // 0x41d3f8..0x41d400: cmp eax, 2; je 0x41d406; cmp eax, 3; jne 0x41d528
    // 0x41d406..0x41d413: mov ecx, [ebp-0x110]; cmp dword [ecx+0xd884], 0; jne 0x41d528
    if ((eax === 2 || eax === 3) && var_110.field_0xd884 === 0) {
        if (eax === 3) {                                     // 0x41d419..0x41d41c: cmp eax, 3; jne 0x41d430
            var_110.field_0xe890 = 1;                        // 0x41d41e..0x41d424: mov dword [eax+0xe890], 1
        } else {
            var_110.field_0xe890 = 0;                        // 0x41d430..0x41d436: mov dword [eax+0xe890], 0
        }
        var_110.field_0xd88c[0] = 0x20;                      // 0x41d446: mov byte [ecx+0xd88c], 0x20
        var_110.field_0xd88c[1] = 0;                         // 0x41d44d: mov byte [ecx+0xd88d], 0
        let ebx = sub_46a378(0x6c4);                         // 0x41d454..0x41d461: push 0x6c4; call 0x46a378 (operator new); mov ebx, eax
        if (ebx) {                                           // 0x41d463..0x41d465: test ebx, ebx; je 0x41d481
            zeroInit(ebx, 'CInfoWindow');                    // decision X2: new memory is zero-filled
            // 0x41d467..0x41d472: push 1; push 0x25; push 9; mov ecx, 0x4a0cc0; call 0x467000 (ret 8: pops 9, 0x25)
            const str = sub_467000(G.data_4a0cc0, 9, 0x25);
            // 0x41d477..0x41d47a: push eax; mov ecx, ebx; call 0x447a41 — stack sharing (§7a): the `push 1` @0x41d467
            // left by sub_467000 is the second argument of sub_447a41
            ebx = sub_447a41(ebx, str, 1);                   // 0x41d47f: mov ebx, eax
        }
        var_110.field_0xd884 = ebx;                          // 0x41d481..0x41d487: mov ecx, [ebp-0x110]; mov [ecx+0xd884], ebx
        if (ebx) {                                           // 0x41d48d..0x41d48f: test ebx, ebx; je 0x41d528
            // 0x41d495..0x41d499: push [ecx]; mov ecx, ebx; call 0x447c10
            if (sub_447c10(ebx, var_110.field_0x0) === 0) {  // 0x41d49e..0x41d4a0: test eax, eax; je 0x41d4f9
                // 0x41d4f9..0x41d508: eax = &[ebp-0x110][0xd884]; ecx = [eax]; test ecx, ecx; mov [ebp-4], eax
                const p = var_110.field_0xd884;
                if (p) {                                     // 0x41d50b: je 0x41d51f
                    sub_447bf4(p);                           // 0x41d50d: call 0x447bf4
                    sub_46af0c(var_110.field_0xd884);        // 0x41d512..0x41d51c: mov eax, [ebp-4]; push [eax]; call 0x46af0c; add esp, 4
                }
                var_110.field_0xd884 = 0;                    // 0x41d51f..0x41d522: mov eax, [ebp-4]; mov dword [eax], 0
            } else {
                ebx = 0;                                     // 0x41d4a2: xor ebx, ebx (byte offset into s1)
                let edi = 0;                                 // 0x41d4a4: xor edi, edi (di = line number, 16-bit)
                if (cbyte(esi, 0) !== 0) {                   // 0x41d4a6..0x41d4a8: cmp byte [esi], bl; jne 0x41d54c
                    // 0x41d54c..0x41d558: ecx = &[ebp-0x110][0xd884]; mov [ebp-0xc], ecx
                    for (;;) {
                        var_10c[0] = 0;                      // 0x41d55b: mov byte [ebp-0x10c], 0
                        // 0x41d562..0x41d564: mov ecx, ebx; add ecx, esi (char* s1 + ebx)
                        // s1 is an image VA (e.g. a sub_467000 string) or a byte view (a caller's buffer): cadd (§12b).
                        const src = cadd(esi, ebx);
                        // 0x41d566..0x41d56e: push ecx; lea ecx, [ebp-0x10c]; push ecx; call 0x419210
                        const n = sub_419210(var_10c, src);
                        ebx = (ebx + n) | 0;                 // 0x41d573: add ebx, eax (0x41d575: add esp, 8)
                        if (cbyte(esi, ebx) === 0xa) {       // 0x41d578..0x41d57c: cmp byte [ebx+esi], 0xa; jne 0x41d57f
                            ebx = (ebx + 1) | 0;             // 0x41d57e: inc ebx
                        }
                        // 0x41d57f..0x41d58b: lea ecx, [ebp-0x10c]; push ecx; call 0x469274 (strlen); add esp, 4
                        if (sub_469274(var_10c) !== 0) {     // 0x41d58e..0x41d590: test eax, eax; je 0x41d5a7
                            // 0x41d592..0x41d5a2: lea ecx, [ebp-0x10c]; push ecx; movsx ecx, di; push ecx;
                            // mov ecx, [ebp-0xc]; mov ecx, [ecx]; call 0x4481a5
                            sub_4481a5(var_110.field_0xd884, i16(edi), var_10c);
                        }
                        edi = (edi + 1) & 0xffff;            // 0x41d5a7: inc di
                        if (uge(edi, 0xa)) {                 // 0x41d5a9..0x41d5ad: cmp di, 0xa; jae 0x41d4ae
                            break;
                        }
                        if (cbyte(esi, ebx) === 0) {         // 0x41d5b3..0x41d5b7: cmp byte [ebx+esi], 0; jne 0x41d55b
                            break;                           // 0x41d5b9: jmp 0x41d4ae
                        }
                    }
                }
                // 0x41d4ae
                // 0x41d4ae..0x41d4bb: cmp dword [eax+0xe890], 0; je 0x41d4e7
                // 0x41d4bd..0x41d4c4: cmp dword [0x4a0e74], 0x14; jne 0x41d4e7
                // 0x41d4c6..0x41d4d3: mov ecx, [eax+0xd878]; call 0x414da0; test eax, eax; jne 0x41d4e7
                if (var_110.field_0xe890 !== 0 && G.data_4a0e74 === 0x14 && var_110.field_0xd878.isCommandRelayEnabled() === 0) {
                    var_110.field_0xd888 = 0xc;              // 0x41d4d5..0x41d4db: mov dword [eax+0xd888], 0xc
                } else {
                    var_110.field_0xd888 = 6;                // 0x41d4e7..0x41d4ed: mov dword [eax+0xd888], 6
                }
            }
        }
    }
    // 0x41d528
    eax = var_110.field_0x4c;                                // 0x41d528..0x41d52e: mov eax, [ebp-0x110]; mov eax, [eax+0x4c]
    if (eax) {                                               // 0x41d531..0x41d533: test eax, eax; je 0x41d543
        // 0x41d535..0x41d53e: push [ebp+0x10]; push esi; push [ebp+8]; mov ecx, eax; call 0x40ffd0
        eax = sub_40ffd0(eax, s0, esi, s2);
    }
    return eax;                                              // 0x41d543..0x41d549: ret 0xc
}

// Port of sub_41d5c0 — PseudoC-result/sub_41d5c0.c; ghidra fcn.0041d5c0.c; disasm 0x41d5c0
// thiscall (this = app, s0 = hWnd, s1/s2 = message words passed on to the new-game screen +0x30), ret 0xc.
export function sub_41d5c0(ecx, s0, s1, s2) {
    const ebx = ecx;                                         // 0x41d5c5: mov ebx, ecx
    // 0x41d5c7..0x41d5d0: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [ebx+0x30]; call 0x425983
    let eax = sub_425983(ebx.field_0x30, s1, s2);
    // 0x41d5d5..0x41d5e4: cmp eax, 1; je 0x41d600; cmp eax, 2; je 0x41d5e6; cmp eax, 3; je 0x41d606; jmp 0x41d600
    if (eax === 1) {
        return eax;                                          // 0x41d600..0x41d603: ret 0xc
    }
    if (eax === 2) {
        eax = sub_41e140(ebx);                               // 0x41d5e6..0x41d5e8: mov ecx, ebx; call 0x41e140
        if (eax !== 0) {                                     // 0x41d5ed..0x41d5ef: test eax, eax; je 0x41d600
            // 0x41d5f1..0x41d5fa: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
            eax = PostMessageA(s0, 0x10, 0, 0);
        }
        return eax;                                          // 0x41d600..0x41d603: ret 0xc
    }
    if (eax !== 3) {
        return eax;                                          // 0x41d600..0x41d603: ret 0xc
    }
    // 0x41d606
    if (sub_419d00(ebx, 0) !== 0) {                          // 0x41d606..0x41d611: push 0; mov ecx, ebx; call 0x419d00; test eax, eax; je 0x41d622
        PostMessageA(s0, 0x10, 0, 0);                        // 0x41d613..0x41d61c: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
    }
    let esi = sub_46a378(0x2dc);                             // 0x41d622..0x41d62f: push 0x2dc; call 0x46a378 (operator new); mov esi, eax
    if (esi) {                                               // 0x41d631..0x41d633: test esi, esi; je 0x41d63e
        zeroInit(esi, 'CStartNetScreen');                    // decision X2: new memory is zero-filled
        esi = sub_433db0(esi);                               // 0x41d635..0x41d63c: mov ecx, esi; call 0x433db0; mov esi, eax
    }
    ebx.field_0x38 = esi;                                    // 0x41d63e: mov [ebx+0x38], esi
    if (esi) {                                               // 0x41d641..0x41d643: test esi, esi; je 0x41d652
        eax = sub_434340(esi, ebx.field_0x0);                // 0x41d645..0x41d649: push [ebx]; mov ecx, esi; call 0x434340
        if (eax !== 0) {                                     // 0x41d64e..0x41d650: test eax, eax; jne 0x41d600
            return eax;                                      // 0x41d600..0x41d603: ret 0xc
        }
    }
    // 0x41d652..0x41d65e: push 0; push 0; push 0x10 (WM_CLOSE); push [0x477998]; call [0x401fb8] PostMessageA
    return PostMessageA(G.data_477998, 0x10, 0, 0);          // 0x41d664..0x41d667: ret 0xc
}

// Port of sub_41d670 — PseudoC-result/sub_41d670.c; ghidra fcn.0041d670.c; disasm 0x41d670
// thiscall (this = app, s0 = sound slot index, s1 = passed to CSoundSlot::sub_408780), ret 8.
// Plays slot s0 (index >= 0xcd → 0); if that fails, restores the slots one by one until one succeeds.
export function sub_41d670(ecx, s0, s1) {
    const var_4 = ecx;                                       // 0x41d677: mov [ebp-4], ecx
    let ebx = s0;                                            // 0x41d67a: mov ebx, [ebp+8]
    let eax = var_4;                                         // 0x41d67d: mov eax, [ebp-4]
    if (var_4.field_0xe4 === 0) {                            // 0x41d680..0x41d687: cmp dword [eax+0xe4], 0; je 0x41d6f1
        return eax;                                          // 0x41d6f1..0x41d6f7: ret 8 (eax = this)
    }
    eax = sub_41ef70(var_4.field_0xd450);                    // 0x41d689..0x41d691: mov ecx, eax; add ecx, 0xd450; call 0x41ef70
    if (eax === 0) {                                         // 0x41d696..0x41d698: test eax, eax; je 0x41d6f1
        return eax;
    }
    if (!(ebx < 0xcd)) {                                     // 0x41d69a..0x41d6a0: cmp ebx, 0xcd; jl 0x41d6a4 (signed)
        ebx = 0;                                             // 0x41d6a2: xor ebx, ebx
    }
    // 0x41d6a4..0x41d6b8: push [ebp+0xc]; imul ecx, ebx, 0x108; add ecx, [ebp-4]; add ecx, 0xe8; call 0x408780
    // ebx is never negative: every caller passes s0 >= 0. Of the 64 call sites, 63 push constants 0/9/0xa (0x46500e
    // pushes ecx = 0); the other is sub_408a92 (0x408aac), whose callers push constants 0..0xcc, edx = rem(x, 5) +
    // 0x60..0xc5 (0x42e7b7..0x42e89a), ecx = 0 (0x411a97), or [0x484554 + 4*type] (0x42befe; the 13 entries
    // 0x484554..0x484587 are 3..64).
    eax = sub_408780(var_4.field_0xe8[ebx], s1);
    if (eax !== 0) {                                         // 0x41d6bd..0x41d6bf: test eax, eax; jne 0x41d6f1
        return eax;
    }
    // 0x41d6c1..0x41d6d4: esi = &this[0xe4]; ebx = &this[0xe8]; edi = ebx + 0xd368 (= &this[0xd450])
    ebx = 0;                                                 // element index of the pointer ebx
    for (;;) {
        // 0x41d6da..0x41d6de: push [esi]; mov ecx, ebx; call 0x408810
        eax = sub_408810(var_4.field_0xe8[ebx], var_4.field_0xe4);
        if (eax !== 0) {                                     // 0x41d6e3..0x41d6e5: test eax, eax; jne 0x41d6f1
            break;
        }
        ebx = ebx + 1;                                       // 0x41d6e7: add ebx, 0x108
        // 0x41d6ed..0x41d6ef: cmp edi, ebx; ja 0x41d6da (&this[0xd450] > &this[0xe8 + ebx*0x108], unsigned)
        if (!ugt(0xe8 + 0xd368, 0xe8 + Math.imul(ebx, 0x108))) {
            break;
        }
    }
    return eax;                                              // 0x41d6f1..0x41d6f7: ret 8
}

// Port of sub_41d700 — PseudoC-result/sub_41d700.c; ghidra fcn.0041d700.c; disasm 0x41d700
// thiscall (this = app), plain ret. Drains the packets of the comm object at +0xe0 (its vt+0x20 "get next")
// and dispatches them on sub_443fd0(packet) through the jump table 0x478e98.
export function sub_41d700(ecx) {
    const edi = ecx;                                         // 0x41d70c: mov edi, ecx
    const var_15c = localRef(0);                             // [ebp-0x15c]: packet pointer (out-param of vt+0x20)
    const var_154 = new Uint8Array(0x34);                    // [ebp-0x154..ebp-0x121]: string out-param of sub_443946 (frame layout)
    const var_120 = new Uint8Array(0x68);                    // [ebp-0x120..ebp-0xb9]: string out-param of sub_443946 (frame layout)
    const var_b8 = new Uint8Array(0x96);                     // [ebp-0xb8..ebp-0x23]: sprintf buffer (frame layout)
    // [ebp-0x22..ebp-0x1d]: the sscanf "%d %d" targets of sub_443230 — `lea ecx,[ebp-0x20]` and `lea ecx,[ebp-0x22]`
    // overlap (each %d stores a dword, the first one into -0x22..-0x1f). Kept as one raw 6-byte stack area (§12b/§12c)
    // with dword refs at offsets 0 and 2, so the overlapping stores land exactly as in the original.
    // UNVERIFIED: the stack bytes are uninitialised in the original (stale if sscanf assigns fewer than 2); zero here.
    const var_22 = new Uint8Array(6);
    const ref_22 = { get: () => rd32(var_22, 0), set: (v) => { wr32(var_22, 0, v); } };
    const ref_20 = { get: () => rd32(var_22, 2), set: (v) => { wr32(var_22, 2, v); } };
    // 0x41d70e..0x41d71d: lea eax, [ebp-0x15c]; push eax; mov ecx, [edi+0xe0]; mov eax, [ecx]; call [eax+0x20]
    let eax = edi.field_0xe0.vt20(var_15c);
    if (eax === 0) {                                         // 0x41d720..0x41d722: test eax, eax; je 0x41d7b4
        return eax;                                          // 0x41d7b4..0x41d7ba: ret
    }
    // 0x41d728..0x41d75b: [ebp-0x1c] = &edi[0x48]; [ebp-0x18] = &edi[0xd878]; [ebp-0x14] = &edi[0x30];
    // esi = &edi[0x4c]; [ebp-0x10] = &edi[0x3c]; [ebp-0xc] = &edi[0xd87c]; [ebp-8] = &edi[0x34]; [ebp-4] = &edi[0xe0]
    for (;;) {
        // 0x41d75e
        const ebx = sub_443fd0(var_15c.get());               // 0x41d75e..0x41d769: mov ecx, [ebp-0x15c]; call 0x443fd0; mov ebx, eax
        let deletePacket = true;                             // true → 0x41d78a, false → 0x41d79f
        // 0x41d76b..0x41d774: cmp ebx, 9; ja 0x41d8d2; jmp [4*ebx + 0x478e98]
        // table 0x478e98 = [0x41d77b, 0x41d8d2, 0x41d8d2, 0x41d8d2, 0x41d8d2, 0x41d7bb, 0x41d8d2, 0x41d86c, 0x41d891,
        //                   0x41d852] (_globals.md 0x478e98); ebx > 9 (unsigned) → 0x41d8d2
        switch (ebx) {
            case 0:                                          // 0x41d77b
                if (edi.field_0xd87c === 0) {                // 0x41d77b..0x41d781: mov ecx, [ebp-0xc]; cmp dword [ecx], 0; jne 0x41d78a
                    sub_41e140(edi);                         // 0x41d783..0x41d785: mov ecx, edi; call 0x41e140
                }
                break;
            case 5:                                          // 0x41d7bb
                // 0x41d7bb..0x41d7c4: cmp dword [esi], 0; jne 0x41d7c6; cmp dword [edi+0x3c], 0; je 0x41d78a
                if (edi.field_0x4c !== 0 || edi.field_0x3c !== 0) {
                    // 0x41d7c6..0x41d7d2: mov ecx, 0xffffffff; mov word [ebp-0x158], cx; mov word [ebp-0x156], cx
                    const var_158 = pack16(0xffff, 0xffff);  // the dword [ebp-0x158] pushed below = both words
                    // 0x41d7d9..0x41d7ed: lea ecx, [ebp-0x120]; push ecx; lea edx, [ebp-0x154]; push edx;
                    // mov ecx, [ebp-0x15c]; call 0x443946
                    sub_443946(var_15c.get(), var_154, var_120);
                    // 0x41d7f2..0x41d811: push &[ebp-0x120]; push &[ebp-0x154]; push 0x478e90 ("%s: %s");
                    // push &[ebp-0xb8]; call 0x46956c (sprintf); add esp, 0x10
                    sub_46956c(var_b8, 0x478e90, var_154, var_120);
                    const c4c = edi.field_0x4c;              // 0x41d814: mov ecx, [esi]
                    if (c4c) {                               // 0x41d816..0x41d818: test ecx, ecx; je 0x41d82e
                        // 0x41d81a..0x41d829: push [ebp-0x158]; lea edx, [ebp-0xb8]; push edx; push 4; call 0x40ffd0
                        sub_40ffd0(c4c, 4, var_b8, var_158);
                    }
                    const c3c = edi.field_0x3c;              // 0x41d82e..0x41d831: mov ecx, [ebp-0x10]; mov ecx, [ecx]
                    if (c3c) {                               // 0x41d833..0x41d835: test ecx, ecx; je 0x41d78a
                        // 0x41d83b..0x41d848: push [ebp-0x158]; lea edx, [ebp-0xb8]; push edx; call 0x43ccb0
                        sub_43ccb0(c3c, var_b8, var_158);
                    }
                }
                break;                                       // 0x41d84d: jmp 0x41d78a
            case 9: {                                        // 0x41d852
                const c4c = edi.field_0x4c;                  // 0x41d852: mov ecx, [esi]
                if (c4c) {                                   // 0x41d854..0x41d856: test ecx, ecx; je 0x41d78a
                    sub_410080(c4c, var_15c.get());          // 0x41d85c..0x41d862: push [ebp-0x15c]; call 0x410080
                }
                break;                                       // 0x41d867: jmp 0x41d78a
            }
            case 8:                                          // 0x41d891
                // 0x41d891..0x41d897: mov ecx, [ebp-0x1c]; cmp dword [ecx], 0; je 0x41d78a
                // 0x41d89d..0x41d8a4: cmp dword [edi+0xd878], 0; je 0x41d78a
                if (edi.field_0x48 !== 0 && edi.field_0xd878 !== 0) {
                    // 0x41d8aa..0x41d8b8: lea ecx, [ebp-0x20]; push ecx; lea ecx, [ebp-0x22]; push ecx;
                    // mov ecx, [ebp-0x15c]; call 0x443230
                    sub_443230(var_15c.get(), ref_22, ref_20);
                    // 0x41d8bd..0x41d8c8: push [ebp-0x20]; push [ebp-0x22]; mov ecx, [ebp-0x18]; mov ecx, [ecx]; call 0x43c052
                    sub_43c052(edi.field_0xd878, rd32(var_22, 0), rd32(var_22, 2));
                }
                break;                                       // 0x41d8cd: jmp 0x41d78a
            case 7:                                          // 0x41d86c: mov ecx, [ebp-0x14]; cmp dword [ecx], 0; jne 0x41d8da
            default:                                         // 0x41d8d2: mov ecx, [ebp-0x14]; cmp dword [ecx], 0; je 0x41d874
                if (edi.field_0x30 !== 0) {
                    // 0x41d8da..0x41d8e5: push [ebp-0x15c]; mov ecx, [ebp-0x14]; mov ecx, [ecx]; call 0x426280
                    sub_426280(edi.field_0x30, var_15c.get());
                    deletePacket = false;                    // 0x41d8ea: jmp 0x41d79f
                } else {
                    // 0x41d874
                    const c34 = edi.field_0x34;              // 0x41d874..0x41d877: mov ecx, [ebp-8]; mov ecx, [ecx]
                    if (c34) {                               // 0x41d879..0x41d87b: test ecx, ecx; je 0x41d78a
                        sub_4187d7(c34, var_15c.get());      // 0x41d881..0x41d887: push [ebp-0x15c]; call 0x4187d7
                        deletePacket = false;                // 0x41d88c: jmp 0x41d79f
                    }
                }
                break;
        }
        if (deletePacket) {
            // 0x41d78a
            if (var_15c.get() !== 0) {                       // 0x41d78a..0x41d791: cmp dword [ebp-0x15c], 0; je 0x41d79f
                // 0x41d793..0x41d79d: push 1; mov ecx, [ebp-0x15c]; mov edx, [ecx]; call [edx]
                const pkt = var_15c.get();
                pkt.vt0(1);
            }
        }
        // 0x41d79f..0x41d7ad: lea ecx, [ebp-0x15c]; push ecx; mov ecx, [ebp-4]; mov ecx, [ecx]; mov edx, [ecx]; call [edx+0x20]
        eax = edi.field_0xe0.vt20(var_15c);
        if (eax === 0) {                                     // 0x41d7b0..0x41d7b2: test eax, eax; jne 0x41d75e
            break;
        }
    }
    return eax;                                              // 0x41d7b4..0x41d7ba: ret
}

// Port of sub_41d8f0 — PseudoC-result/sub_41d8f0.c; ghidra fcn.0041d8f0.c; disasm 0x41d8f0
// thiscall (this = app), plain ret. Drains the packets of the CCListCommunication at +0x64 (sub_440fe0
// "get next") and dispatches them on the packet type sub_41f040(packet); finally calls sub_419a92(this).
export function sub_41d8f0(ecx) {
    const ebx = ecx;                                         // 0x41d8fc: mov ebx, ecx
    const var_88 = localRef(0);                              // [ebp-0x88]: packet pointer (out-param of sub_440fe0)
    let var_84 = 0;                                          // [ebp-0x84]: info window under construction
    const var_80 = new Uint8Array(0x52);                     // [ebp-0x80..ebp-0x2f]: sprintf buffer (frame layout, §12c)
    const var_2e = localRef(0);                              // [ebp-0x2e]: int16 out-param of sub_43fd95
    const var_2c = localRef(0);                              // [ebp-0x2c]: int16 out-param of sub_43fbd4
    const var_28 = localRef(0);                              // [ebp-0x28]: int32 out-param of sub_43fbd4
    // 0x41d8fe..0x41d908: lea eax, [ebp-0x88]; push eax; mov ecx, [ebx+0x64]; call 0x440fe0
    let more = sub_440fe0(ebx.field_0x64, var_88) !== 0;     // 0x41d90d..0x41d90f: test eax, eax; jne 0x41d91f
    // 0x41d91f..0x41d967: [ebp-0x24] = &ebx[0x30]; [ebp-0x20] = &ebx[0x38]; [ebp-0x1c] = &ebx[0x107d8];
    // [ebp-0x18] = &ebx[0x10810]; [ebp-0x14] = &ebx[0x68]; edi = &ebx[0xd884]; [ebp-0x10] = &ebx[0xd4];
    // [ebp-0xc] = &ebx[0xd0]; [ebp-8] = &ebx[0x80]; [ebp-4] = &ebx[0x64]

    // 0x41dee7: delete the info window [ebp-0x84] if it exists; jmp 0x41dd67
    const loc_41dee7 = () => {
        if (var_84 !== 0) {                                  // 0x41dee7..0x41deee: cmp dword [ebp-0x84], 0; je 0x41dd67
            if (var_84 !== 0) {                              // 0x41def4..0x41defb: cmp dword [ebp-0x84], 0; je 0x41dd67
                sub_447bf4(var_84);                          // 0x41df01..0x41df07: mov ecx, [ebp-0x84]; call 0x447bf4
                sub_46af0c(var_84);                          // 0x41df0c..0x41df17: push [ebp-0x84]; call 0x46af0c; add esp, 4
            }
        }
    };
    // delete the open info window +0xd884 and clear the pointer (0x41db17..0x41db3a and its copies)
    const deleteInfoWindow = () => {
        const c = ebx.field_0xd884;                          // mov ecx, [edi]
        if (c) {                                             // test ecx, ecx; je
            if (c) {                                         // test ecx, ecx; je
                sub_447bf4(ebx.field_0xd884);                // mov ecx, [ebx+0xd884]; call 0x447bf4
                sub_46af0c(ebx.field_0xd884);                // push [ebx+0xd884]; call 0x46af0c; add esp, 4
            }
        }
        ebx.field_0xd884 = 0;                                // mov dword [edi], 0
    };
    // new CInfoWindow(sub_467000(9, strId), 1) — push 1; push strId; push 9; mov ecx, 0x4a0cc0; call 0x467000;
    // push eax; mov ecx, esi; call 0x447a41. Stack sharing (§7a): the `push 1` left by sub_467000 (ret 8) is the
    // second argument of sub_447a41.
    const newInfoWindow = (strId) => {
        let esi = sub_46a378(0x6c4);                         // push 0x6c4; call 0x46a378 (operator new); mov esi, eax
        if (esi) {                                           // test esi, esi; je
            zeroInit(esi, 'CInfoWindow');                    // decision X2: new memory is zero-filled
            const str = sub_467000(G.data_4a0cc0, 9, strId);
            esi = sub_447a41(esi, str, 1);                   // mov esi, eax
        }
        return esi;
    };

    while (more) {
        // 0x41d96a
        let deletePacket = false;                            // true → 0x41dd52, false → 0x41dd67
        const eax = sub_41f040(var_88.get());                // 0x41d96a..0x41d970: mov ecx, [ebp-0x88]; call 0x41f040
        // 0x41d975..0x41d9e5: compare chain on the packet type
        if (eax === 0x6) {                                   // 0x41d975..0x41d978: cmp eax, 6; je 0x41d9ea
            // 0x41d9ea..0x41d9f6: push [ebp-0xc] (&ebx[0xd0]); push [ebp-8] (&ebx[0x80]); mov ecx, [ebp-0x88]; call 0x43fab0
            sub_43fab0(var_88.get(), ebx.field_0x80, ref(ebx, 'field_0xd0'));
            if (var_88.get() !== 0) {                        // 0x41d9fb..0x41da02: cmp dword [ebp-0x88], 0; je 0x41dd67
                // 0x41da08..0x41da12: push 1; mov ecx, [ebp-0x88]; mov edx, [ecx]; call [edx]
                const pkt = var_88.get();
                pkt.vt0(1);
            }
        } else if (eax === 0xa) {                            // 0x41d97a..0x41d97d: cmp eax, 0xa; je 0x41da19
            // 0x41da19
            if (ebx.field_0xd4 !== 0) {                      // 0x41da19..0x41da1f: mov ecx, [ebp-0x10]; cmp dword [ecx], 0; je 0x41dd67
                const esi = newInfoWindow(0x27);             // 0x41da25..0x41da50 (string 9/0x27)
                var_84 = esi;                                // 0x41da52..0x41da54: test esi, esi; mov [ebp-0x84], esi
                // 0x41da5a: je 0x41dee7; 0x41da60..0x41da6b: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; je 0x41dee7
                if (esi && sub_447c10(esi, ebx.field_0x0) !== 0) {
                    // 0x41da71..0x41da84: push 0x28; push 9; mov ecx, 0x4a0cc0; call 0x467000; push eax; push 0; mov ecx, esi; call 0x4481a5
                    sub_4481a5(esi, 0, sub_467000(G.data_4a0cc0, 9, 0x28));
                    // 0x41da89..0x41da9c: push 0x29; push 9; …; push eax; push 2; mov ecx, esi; call 0x4481a5
                    sub_4481a5(esi, 2, sub_467000(G.data_4a0cc0, 9, 0x29));
                    sub_41ea00(ebx, esi, 3);                 // 0x41daa1..0x41daa6: push 3; push esi; mov ecx, ebx; call 0x41ea00
                } else {
                    loc_41dee7();
                }
            }
        } else if (eax === 0x9) {                            // 0x41d983..0x41d986: cmp eax, 9; je 0x41dd49
            // 0x41dd49..0x41dd4c: cmp dword [edi], 0; je 0x41dab0 (else 0x41dd52)
            if (ebx.field_0xd884 === 0) {
                // 0x41dab0
                const esi = newInfoWindow(0x2a);             // 0x41dab0..0x41dadb (string 9/0x2a)
                // 0x41dadd..0x41daec: test esi, esi; je 0x41daf2; push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41dfe1
                if (esi && sub_447c10(esi, ebx.field_0x0) !== 0) {
                    // 0x41dfe1..0x41dff4: push 0x2b; push 9; …; push eax; push 0; mov ecx, esi; call 0x4481a5
                    sub_4481a5(esi, 0, sub_467000(G.data_4a0cc0, 9, 0x2b));
                    // 0x41dff9..0x41e012: push [0x47696c]; push 0x2c; push 9; mov ecx, 0x4a0cc0; call 0x467000 (ret 8);
                    // push eax; lea ecx, [ebp-0x80]; push ecx; call 0x46956c (sprintf: buf, fmt, [0x47696c]) — the three
                    // slots are freed by `add esp, 0xc` @0x41e076. 0x47696c is a read-only pointer (→ 0x47695d,
                    // _globals.md 0x47696c).
                    const fmt = sub_467000(G.data_4a0cc0, 9, 0x2c);
                    sub_46956c(var_80, fmt, ro_u32(0x47696c));
                    sub_4481a5(esi, 1, var_80);              // 0x41e017..0x41e01f: lea ecx, [ebp-0x80]; push ecx; push 1; mov ecx, esi; call 0x4481a5
                    sub_4481a5(esi, 3, sub_467000(G.data_4a0cc0, 9, 0x2d)); // 0x41e024..0x41e037
                    sub_4481a5(esi, 4, sub_467000(G.data_4a0cc0, 9, 0x2e)); // 0x41e03c..0x41e04f
                    sub_4481a5(esi, 5, sub_467000(G.data_4a0cc0, 9, 0x2f)); // 0x41e054..0x41e067
                    sub_41ea00(ebx, esi, 4);                 // 0x41e06c..0x41e071: push 4; push esi; mov ecx, ebx; call 0x41ea00
                    // 0x41e076..0x41e079: add esp, 0xc; jmp 0x41dd52
                } else {
                    // 0x41daf2..0x41dafc: test esi, esi; je 0x41dd52; test esi, esi; je 0x41dd52
                    if (esi) {
                        if (esi) {
                            sub_447bf4(esi);                 // 0x41db02..0x41db04: mov ecx, esi; call 0x447bf4
                            sub_46af0c(esi);                 // 0x41db09..0x41db0f: push esi; call 0x46af0c; add esp, 4
                        }
                    }
                    // 0x41db12: jmp 0x41dd52
                }
            }
            deletePacket = true;                             // 0x41dd52
        } else if (eax === 0x104) {                          // 0x41d98c..0x41d991: cmp eax, 0x104; je 0x41db17
            deleteInfoWindow();                              // 0x41db17..0x41db3a
            const esi = newInfoWindow(0x30);                 // 0x41db40..0x41db6b (string 9/0x30)
            var_84 = esi;                                    // 0x41db6d..0x41db6f: test esi, esi; mov [ebp-0x84], esi
            // 0x41db75: je 0x41dee7; 0x41db7b..0x41db86: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; je 0x41dee7
            if (esi && sub_447c10(esi, ebx.field_0x0) !== 0) {
                sub_4481a5(esi, 0, sub_467000(G.data_4a0cc0, 9, 0x31)); // 0x41db8c..0x41db9f
                sub_4481a5(esi, 1, sub_467000(G.data_4a0cc0, 9, 0x32)); // 0x41dba4..0x41dbb7
                sub_4481a5(esi, 4, sub_467000(G.data_4a0cc0, 9, 0x33)); // 0x41dbbc..0x41dbcf
                sub_41ea00(ebx, esi, 4);                     // 0x41dbd4..0x41dbd9: push 4; push esi; mov ecx, ebx; call 0x41ea00
            } else {
                loc_41dee7();
            }
        } else if (eax === 0x102) {                          // 0x41d997..0x41d99c: cmp eax, 0x102; je 0x41dd85
            deleteInfoWindow();                              // 0x41dd85..0x41dda8
            const esi = newInfoWindow(0x34);                 // 0x41ddae..0x41ddd9 (string 9/0x34)
            var_84 = esi;                                    // 0x41dddb..0x41dddd: test esi, esi; mov [ebp-0x84], esi
            // 0x41dde3: je 0x41dee7; 0x41dde9..0x41ddf4: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41dbe3
            if (esi && sub_447c10(esi, ebx.field_0x0) !== 0) {
                // 0x41dbe3
                sub_4481a5(esi, 0, sub_467000(G.data_4a0cc0, 9, 0x35)); // 0x41dbe3..0x41dbf6
                sub_4481a5(esi, 3, sub_467000(G.data_4a0cc0, 9, 0x36)); // 0x41dbfb..0x41dc0e
                sub_4481a5(esi, 4, sub_467000(G.data_4a0cc0, 9, 0x37)); // 0x41dc13..0x41dc26
                sub_41ea00(ebx, esi, 4);                     // 0x41dc2b..0x41dc30: push 4; push esi; mov ecx, ebx; call 0x41ea00
            } else {
                loc_41dee7();                                // 0x41ddfa: jmp 0x41dee7
            }
        } else if (eax === 0x103) {                          // 0x41d9a2..0x41d9a7: cmp eax, 0x103; je 0x41ddff
            deleteInfoWindow();                              // 0x41ddff..0x41de22
            const esi = newInfoWindow(0x38);                 // 0x41de28..0x41de53 (string 9/0x38)
            var_84 = esi;                                    // 0x41de55..0x41de57: test esi, esi; mov [ebp-0x84], esi
            // 0x41de5d: je 0x41dee7; 0x41de63..0x41de6e: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41dc3a
            if (esi && sub_447c10(esi, ebx.field_0x0) !== 0) {
                // 0x41dc3a
                sub_4481a5(esi, 0, sub_467000(G.data_4a0cc0, 9, 0x39)); // 0x41dc3a..0x41dc4d
                sub_4481a5(esi, 1, sub_467000(G.data_4a0cc0, 9, 0x3a)); // 0x41dc52..0x41dc65
                sub_4481a5(esi, 4, sub_467000(G.data_4a0cc0, 9, 0x3b)); // 0x41dc6a..0x41dc7d
                sub_41ea00(ebx, esi, 7);                     // 0x41dc82..0x41dc87: push 7; push esi; mov ecx, ebx; call 0x41ea00
            } else {
                loc_41dee7();                                // 0x41de74: jmp 0x41dee7
            }
        } else if (eax === 0x101) {                          // 0x41d9ad..0x41d9b2: cmp eax, 0x101; je 0x41de76
            deleteInfoWindow();                              // 0x41de76..0x41de99
            const esi = newInfoWindow(0x3c);                 // 0x41de9f..0x41deca (string 9/0x3c)
            var_84 = esi;                                    // 0x41decc..0x41dece: test esi, esi; mov [ebp-0x84], esi
            // 0x41ded4: je 0x41dee7; 0x41ded6..0x41dee1: push [ebx]; mov ecx, esi; call 0x447c10; test eax, eax; jne 0x41dc91
            if (esi && sub_447c10(esi, ebx.field_0x0) !== 0) {
                // 0x41dc91
                sub_4481a5(esi, 0, sub_467000(G.data_4a0cc0, 9, 0x3d)); // 0x41dc91..0x41dca4
                sub_4481a5(esi, 1, sub_467000(G.data_4a0cc0, 9, 0x3e)); // 0x41dca9..0x41dcbc
                sub_4481a5(esi, 2, sub_467000(G.data_4a0cc0, 9, 0x3f)); // 0x41dcc1..0x41dcd4
                sub_4481a5(esi, 4, sub_467000(G.data_4a0cc0, 9, 0x40)); // 0x41dcd9..0x41dcec
                sub_41ea00(ebx, esi, 7);                     // 0x41dcf1..0x41dcf6: push 7; push esi; mov ecx, ebx; call 0x41ea00
            } else {
                loc_41dee7();                                // falls into 0x41dee7
            }
        } else if (eax === 0x7a || eax === 0x7b) {           // 0x41d9b8..0x41d9c4: cmp eax, 0x7a / 0x7b; je 0x41df1f
            // 0x41df1f..0x41df29: lea ecx, [ebp-0x2e]; push ecx; mov ecx, [ebp-0x88]; call 0x43fd95
            if (sub_43fd95(var_88.get(), var_2e) === 0) {    // 0x41df2e..0x41df30: test eax, eax; je 0x41dd52
                deletePacket = true;
            } else {
                const w = i16(var_2e.get());                 // 0x41df36: movsx ecx, word [ebp-0x2e]
                if (w === 0) {                               // 0x41df3a..0x41df3c: test ecx, ecx; je 0x41df48
                    // 0x41df48..0x41df51: push [ebp-0x88]; mov ecx, [ebp-0x14]; call 0x43e332
                    sub_43e332(ebx.field_0x68, var_88.get());
                } else if (w === 1) {                        // 0x41df3e..0x41df41: cmp ecx, 1; je 0x41df5b
                    // 0x41df5b..0x41df64: push [ebp-0x88]; mov ecx, [ebp-0x18]; call 0x45f0f8
                    sub_45f0f8(ebx.field_0x10810, var_88.get());
                } else {
                    deletePacket = true;                     // 0x41df43: jmp 0x41dd52
                }
            }
        } else if (eax === 0x79) {                           // 0x41d9ca..0x41d9cd: cmp eax, 0x79; je 0x41df6e
            // 0x41df6e..0x41df7c: lea ecx, [ebp-0x28]; push ecx; lea ecx, [ebp-0x2c]; push ecx; mov ecx, [ebp-0x88]; call 0x43fbd4
            if (sub_43fbd4(var_88.get(), var_2c, var_28) !== 0) { // 0x41df81..0x41df83: test eax, eax; je 0x41dd67
                if (i16(var_2c.get()) === 1) {               // 0x41df89..0x41df8e: cmp word [ebp-0x2c], 1; je 0x41dcfd
                    // 0x41dcfd
                    const c38 = ebx.field_0x38;              // 0x41dcfd..0x41dd00: mov ecx, [ebp-0x20]; mov ecx, [ecx]
                    if (c38) {                               // 0x41dd02..0x41dd04: test ecx, ecx; je 0x41dd0e
                        sub_41f070(c38, var_28.get());       // 0x41dd06..0x41dd09: push [ebp-0x28]; call 0x41f070
                    }
                    // 0x41dd0e..0x41dd18: mov ecx, [ebp-0x1c]; call 0x41ee70; test eax, eax; jne 0x41df94
                    if (sub_41ee70(ebx.field_0x107d8) === 0) {
                        // 0x41dd1e: call 0x41f090 — ecx is still [ebp-0x1c] (= &ebx[0x107d8]): sub_41ee70 does not
                        // write ecx (0x41ee70..0x41ee80), CApp.md §0 (d)
                        sub_41f090(ebx.field_0x107d8);
                        // 0x41dd23..0x41dd32: mov ecx, [ebp-0x1c]; call 0x41ee90; push eax; mov ecx, [ebp-0x88]; call 0x41f0b0
                        const blk = sub_41ee90(ebx.field_0x107d8);
                        sub_41f0b0(var_88.get(), blk);
                    }
                    // 0x41dd37: jmp 0x41df94
                }
                // 0x41df94..0x41df9d: push [ebp-0x88]; mov ecx, [ebp-0x1c]; call 0x461288
                sub_461288(ebx.field_0x107d8, var_88.get());
            }
        } else if (eax === 0x7c) {                           // 0x41d9d3..0x41d9d6: cmp eax, 0x7c; je 0x41dd3c
            // 0x41dd3c..0x41dd42: mov ecx, [ebp-0x24]; cmp dword [ecx], 0; je 0x41dd67; 0x41dd44: jmp 0x41dfaf
            if (ebx.field_0x30 !== 0) {
                // 0x41dfaf..0x41dfba: push [ebp-0x88]; mov ecx, [ebp-0x24]; mov ecx, [ecx]; call 0x4262e0
                sub_4262e0(ebx.field_0x30, var_88.get());
            }
        } else if (eax === 0x7e) {                           // 0x41d9dc..0x41d9df: cmp eax, 0x7e; je 0x41df94
            // 0x41df94..0x41df9d: push [ebp-0x88]; mov ecx, [ebp-0x1c]; call 0x461288
            sub_461288(ebx.field_0x107d8, var_88.get());
        } else {                                             // 0x41d9e5: jmp 0x41dfa7
            // 0x41dfa7..0x41dfad: mov ecx, [ebp-0x24]; cmp dword [ecx], 0; je 0x41dfc4
            if (ebx.field_0x30 !== 0) {
                // 0x41dfaf..0x41dfba: push [ebp-0x88]; mov ecx, [ebp-0x24]; mov ecx, [ecx]; call 0x4262e0
                sub_4262e0(ebx.field_0x30, var_88.get());
            } else {
                const c38 = ebx.field_0x38;                  // 0x41dfc4..0x41dfc7: mov ecx, [ebp-0x20]; mov ecx, [ecx]
                if (c38) {                                   // 0x41dfc9..0x41dfcb: test ecx, ecx; je 0x41dd52
                    sub_4366a5(c38, var_88.get());           // 0x41dfd1..0x41dfd7: push [ebp-0x88]; call 0x4366a5
                } else {
                    deletePacket = true;
                }
            }
        }
        if (deletePacket) {
            // 0x41dd52
            if (var_88.get() !== 0) {                        // 0x41dd52..0x41dd59: cmp dword [ebp-0x88], 0; je 0x41dd67
                // 0x41dd5b..0x41dd65: push 1; mov ecx, [ebp-0x88]; mov edx, [ecx]; call [edx]
                const pkt = var_88.get();
                pkt.vt0(1);
            }
        }
        // 0x41dd67..0x41dd73: lea ecx, [ebp-0x88]; push ecx; mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x440fe0
        more = sub_440fe0(ebx.field_0x64, var_88) !== 0;     // 0x41dd78..0x41dd80: test eax, eax; jne 0x41d96a; jmp 0x41d911
    }
    // 0x41d911..0x41d913: mov ecx, ebx; call 0x419a92
    return sub_419a92(ebx);                                  // 0x41d918..0x41d91e: ret (eax = sub_419a92 result)
}
