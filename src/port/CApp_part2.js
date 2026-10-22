// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 2: screen teardown sub_419d00, second-phase init sub_419f10 (window, fonts, DirectDraw),
// DirectSound release/init sub_41a4d0/sub_41a4f0, menu-screen dispatch sub_41a7d6, game-screen message
// sub_41ab30, back-buffer getter sub_41ab62, font getter sub_41ab73, net-screen dispatch sub_41abb0,
// object-list lookup sub_41ad91.
//
// Representations used in this file:
//  - Embedded sub-objects (+0xd450 CAppConfig, +0x107d8, +0x10824) are the nested objects created by
//    zeroInit(…, 'CApp') (§4); `lea ecx,[this+off]` → `arg1.field_0xNN`.
//  - DirectDraw / DirectSound COM objects (+0x0 IDirectDraw, +0x4/+0x8 surfaces, +0xe4 IDirectSound,
//    global 0x4a0f8c IDirectSoundBuffer) are host objects called through `obj.vtable[off](obj, ...)` (§12d).
//  - Out-params `&this->field_0xN` / `&data_4a0f8c` handed to COM / Win32 creators are `ref(obj, key)` (§4).
//  - String literals and the window-proc code pointer are image VAs (numbers, §4).
//  - Win32 imports are called by API name (crt-library.json kind "win32-thunk").
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { ref, ugt } from "../runtime/mem.js";
import { CreateFontA, CreateWindowExA, DirectDrawCreate, DirectSoundCreate, GetStockObject, GetSystemMetrics, LoadCursorA, LoadIconA, PostMessageA, RegisterClassA, SetTimer, ShowWindow, Sleep, UpdateWindow } from "../runtime/win32.js";
import { sub_407300, sub_4073f7 } from "./C407300.js";
import { sub_408ef5, sub_4092a4 } from "./C408ea0.js";
import { sub_43c891 } from "./C43c7f0_part1.js";
import { sub_43db50 } from "./C43c7f0_part2.js";
import { sub_4644a1, sub_4648c5 } from "./C4644a1.js";
import { sub_4681e0, sub_468215 } from "./C4681e0.js";
import { sub_405850, sub_405fc7, sub_414e20, sub_41ef50, sub_41ef70 } from "./CAppConfig_part1.js";
import { sub_4611f3 } from "./CAppSub107d8.js";
import { sub_419c00 } from "./CApp_part1.js";
import { sub_41cd36 } from "./CApp_part4.js";
import { sub_41d255 } from "./CApp_part5.js";
import { sub_41ef30 } from "./CApp_part6.js";
import { sub_440001, sub_4400f6 } from "./CCListCommunication_part1.js";
import { sub_440c90 } from "./CCListCommunication_part2.js";
import { sub_441e32 } from "./CCListCommunication_part3.js";
import { sub_409855 } from "./CGameScreen_part1.js";
import { sub_411f84 } from "./CGameScreen_part8.js";
import { sub_417a32 } from "./CJoinGameScreen_part1.js";
import { sub_45c600, sub_45c920 } from "./CLicenceScreen.js";
import { sub_41eef0, sub_41ef10, sub_424880 } from "./CNewGameScreen_part1.js";
import { sub_444a21 } from "./CObjList444920.js";
import { sub_432ee0, sub_4332f0 } from "./CPreferencesScreen.js";
import { sub_433db0, sub_434340 } from "./CStartNetScreen_part1.js";
import { sub_467000 } from "./CStringTable.js";
import { CCDAudio, sub_43a7c0, sub_43e618, sub_43f328, sub_442b70, sub_442d60, sub_460890 } from "./classes.ts";
import { sub_46a378, sub_46ae64, sub_46af0c, sub_46af58, sub_46b37c } from "./crt.js";
import { sub_4192e0 } from "./free_4167a0.js";
import { sub_437280 } from "./free_433b20.js";
// </imports>

// Port of sub_419d00 — PseudoC-result/sub_419d00.c; ghidra fcn.00419d00.c; disasm 0x419d00
// thiscall (this, s0), ret 4. Tears down the current game/net screens and the world; returns 0, or 1 when the
// CBuffer256 allocation fails.
export function sub_419d00(arg1, arg2) {
    const ebx = arg1;                                   // 0x419d09: mov ebx, ecx
    let edi = -1;                                       // 0x419d0b: mov edi, 0xffffffff
    let var_44 = edi;                                   // 0x419d10: mov [ebp-0x44], edi
    if (ebx.field_0xd87c !== 0) {                       // 0x419d13: cmp dword [ebx+0xd87c], 0; je 0x419e39
        sub_419c00(ebx, 1, 0, 0);                       // 0x419d20..0x419d28: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        // 0x419d2d..0x419d3a: lea ecx, [ebx+0xe0]; mov edx, [ecx]; test edx, edx; je 0x419d63
        if (ebx.field_0xe0 && arg2 === 0) {             // 0x419d3c: cmp dword [ebp+8], 0; jne 0x419d63
            const edx = ebx.field_0xe0;
            edx.vt24();                      // 0x419d42..0x419d46: mov ecx, edx; mov edx, [ecx]; call [edx+0x24]
            const edx_2 = ebx.field_0xe0;               // 0x419d49..0x419d4c: mov ecx, [ebp-0x40]; mov edx, [ecx]
            if (edx_2) {                                // 0x419d4e: test edx, edx; je 0x419d5a
                edx_2.vt0(1);            // 0x419d52..0x419d58: push 1; mov ecx, edx; mov edx, [ecx]; call [edx]
            }
            ebx.field_0xe0 = 0;                         // 0x419d5a..0x419d5d: mov dword [ecx], 0
        }
        if (ebx.field_0x30) {                           // 0x419d63..0x419d68: mov ecx, [ebx+0x30]; test ecx, ecx; je 0x419d7c
            edi = sub_41eef0(ebx.field_0x30);           // 0x419d6a..0x419d6f: call 0x41eef0; mov edi, eax
            var_44 = sub_41ef10(ebx.field_0x30);        // 0x419d71..0x419d79: mov ecx, [ebx+0x30]; call 0x41ef10; mov [ebp-0x44], eax
        }
        // 0x419d7c..0x419d93: mov ecx, -1; cmp edi, ecx; je; cmp [ebp-0x44], ecx; je; mov ecx, ebx; call 0x41ef30; test eax, eax; je 0x419dda
        if (edi !== -1 && var_44 !== -1 && sub_41ef30(ebx) !== 0) {
            let esi = sub_46a378(0x11c);                // 0x419d95..0x419da2: push 0x11c; call operator new; add esp, 4; mov esi, eax
            if (esi) {                                  // 0x419da4..0x419da6: test esi, esi; je 0x419db1
                zeroInit(esi, 'CBuffer256');            // decision X2: new memory is zero-filled (ctor sub_43e618 = CBuffer256)
                esi = sub_43e618(esi);                  // 0x419da8..0x419daf: mov ecx, esi; call 0x43e618; mov esi, eax
            }
            if (!esi) {                                 // 0x419db1..0x419db3: test esi, esi; jne 0x419dc3
                return 1;                               // 0x419db5: mov eax, 1; ret 4
            }
            sub_43f328(esi, var_44, edi);               // 0x419dc3..0x419dc9: push edi; push [ebp-0x44]; mov ecx, esi; call 0x43f328
            sub_4611f3(ebx.field_0x107d8, esi);         // 0x419dce..0x419dd5: push esi; lea ecx, [ebx+0x107d8]; call 0x4611f3
        }
        // +0x4c (CGameScreen): 0x419dda..0x419dff
        if (ebx.field_0x4c) {                           // 0x419dda..0x419de4: lea eax, [ebx+0x4c]; mov ecx, [eax]; test; je 0x419e05
            if (ebx.field_0x4c) {                       // 0x419de6..0x419de8: test ecx, ecx; je 0x419dfc
                sub_409855(ebx.field_0x4c);             // 0x419dea: call 0x409855
                sub_46af0c(ebx.field_0x4c);             // 0x419def..0x419df9: push dword [eax]; call operator delete; add esp, 4
            }
            ebx.field_0x4c = 0;                         // 0x419dfc..0x419dff: mov dword [eax], 0
        }
        // +0x30 (CNewGameScreen): 0x419e05..0x419e2e
        if (ebx.field_0x30) {                           // 0x419e05..0x419e0f: lea eax, [ebx+0x30]; mov ecx, [eax]; test; je 0x419ece
            if (ebx.field_0x30) {                       // 0x419e15..0x419e17: test ecx, ecx; je 0x419e2b
                sub_424880(ebx.field_0x30);             // 0x419e19: call 0x424880
                sub_46af0c(ebx.field_0x30);             // 0x419e1e..0x419e28: push dword [eax]; call operator delete; add esp, 4
            }
            ebx.field_0x30 = 0;                         // 0x419e2b..0x419e2e: mov dword [eax], 0
        }
        // 0x419e34: jmp 0x419ece
    } else {
        sub_419c00(ebx, 1, 0, 0);                       // 0x419e39..0x419e41: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        // 0x419e46..0x419e53: lea eax, [ebx+0xe0]; mov ecx, [eax]; test ecx, ecx; je 0x419e78
        if (ebx.field_0xe0 && arg2 === 0) {             // 0x419e55: cmp dword [ebp+8], 0; jne 0x419e78
            const ecx = ebx.field_0xe0;
            ecx.vt24();                      // 0x419e5b..0x419e5d: mov edx, [ecx]; call [edx+0x24]
            const ecx_2 = ebx.field_0xe0;               // 0x419e60..0x419e63: mov eax, [ebp-0x20]; mov ecx, [eax]
            if (ecx_2) {                                // 0x419e65: test ecx, ecx; je 0x419e6f
                ecx_2.vt0(1);            // 0x419e69..0x419e6d: push 1; mov edx, [ecx]; call [edx]
            }
            ebx.field_0xe0 = 0;                         // 0x419e6f..0x419e72: mov dword [eax], 0
        }
        // +0x34 (CJoinGameScreen): 0x419e78..0x419e9d
        if (ebx.field_0x34) {                           // 0x419e78..0x419e82: lea eax, [ebx+0x34]; mov ecx, [eax]; test; je 0x419ea3
            if (ebx.field_0x34) {                       // 0x419e84..0x419e86: test ecx, ecx; je 0x419e9a
                sub_417a32(ebx.field_0x34);             // 0x419e88: call 0x417a32
                sub_46af0c(ebx.field_0x34);             // 0x419e8d..0x419e97: push dword [eax]; call operator delete; add esp, 4
            }
            ebx.field_0x34 = 0;                         // 0x419e9a..0x419e9d: mov dword [eax], 0
        }
        // +0x4c (CGameScreen): 0x419ea3..0x419ec8
        if (ebx.field_0x4c) {                           // 0x419ea3..0x419ead: lea eax, [ebx+0x4c]; mov ecx, [eax]; test; je 0x419ece
            if (ebx.field_0x4c) {                       // 0x419eaf..0x419eb1: test ecx, ecx; je 0x419ec5
                sub_409855(ebx.field_0x4c);             // 0x419eb3: call 0x409855
                sub_46af0c(ebx.field_0x4c);             // 0x419eb8..0x419ec2: push dword [eax]; call operator delete; add esp, 4
            }
            ebx.field_0x4c = 0;                         // 0x419ec5..0x419ec8: mov dword [eax], 0
        }
    }
    // +0xd878 (CWorld): 0x419ece..0x419ef6
    if (ebx.field_0xd878) {                             // 0x419ece..0x419edb: lea eax, [ebx+0xd878]; mov ecx, [eax]; test; je 0x419efc
        if (ebx.field_0xd878) {                         // 0x419edd..0x419edf: test ecx, ecx; je 0x419ef3
            sub_43a7c0(ebx.field_0xd878);               // 0x419ee1: call 0x43a7c0
            sub_46af0c(ebx.field_0xd878);               // 0x419ee6..0x419ef0: push dword [eax]; call operator delete; add esp, 4
        }
        ebx.field_0xd878 = 0;                           // 0x419ef3..0x419ef6: mov dword [eax], 0
    }
    const eax = 0;                                      // 0x419efc: xor eax, eax
    ebx.field_0xd880 = eax;                             // 0x419efe: mov [ebx+0xd880], eax
    ebx.field_0x48 = eax;                               // 0x419f04: mov [ebx+0x48], eax
    return eax;                                         // 0x419f0d: ret 4 (eax = 0)
}

// Port of sub_419f10 — PseudoC-result/sub_419f10.c; ghidra fcn.00419f10.c; disasm 0x419f10
// thiscall (this, s0 = hInstance, s1 = nCmdShow, s2 = host flag, s3 = arg of sub_41cd36), ret 0x10.
// Second-phase CApp init (caller sub_41ebd5 @0x41ec86): cursors, config load, CD audio, window class + window,
// five fonts, DirectDraw (cooperative level, display mode, flipping primary + back buffer), then either the
// network start (sub_41cd36) or the "Welcome.avi" player (C4681e0), and the frame timer.
export function sub_419f10(arg1, arg2, arg3, arg4, arg5) {
    const ebx = arg1;                                   // 0x419f1b: mov ebx, ecx
    ebx.field_0x10 = LoadCursorA(arg2, 0x478a53);       // 0x419f1d..0x419f2b: push 0x478a53 "ArrowCur"; push [ebp+8]; call [0x401f94]
    ebx.field_0x14 = LoadCursorA(arg2, 0x478a4b);       // 0x419f2e..0x419f3c: "GotoCur"
    ebx.field_0x18 = LoadCursorA(arg2, 0x478a42);       // 0x419f3f..0x419f4d: "AttackCu"
    ebx.field_0x1c = LoadCursorA(arg2, 0x478a38);       // 0x419f50..0x419f5e: "ProtectCu"
    // 0x419f61..0x419f75: push dword [0x4779ac] (read-only ptr → 0x47799c "Capone.config"); lea ecx, [ebx+0xd450];
    // call 0x405850; mov esi, eax
    let esi = sub_405850(ebx.field_0xd450, ro_u32(0x4779ac));
    if (G.data_4779b4 !== 0) {                          // 0x419f77: cmp dword [0x4779b4], 0; je 0x419f8d
        sub_405fc7(ebx.field_0xd450, G.data_4e4dcc);    // 0x419f80..0x419f88: push 0x4e4dcc; mov ecx, [ebp-8]; call 0x405fc7
    }
    ebx.field_0x107d4 = sub_41ef50(ebx.field_0xd450);   // 0x419f8d..0x419f9b: lea ecx, [ebx+0xd450]; call 0x41ef50; mov [ebx+0x107d4], eax
    ebx.field_0x107d0 = sub_41ef70(ebx.field_0xd450);   // 0x419fa1..0x419fa9: mov ecx, [ebp-4]; call 0x41ef70; mov [ebx+0x107d0], eax
    if (sub_460890(G.data_4a0e54) === 0) {              // 0x419faf..0x419fbb: mov ecx, 0x4a0e54; call 0x460890; test eax, eax; jne 0x419fcc
        sub_437280(0x478a5c, 0);                        // 0x419fbd..0x419fc9: push 0; push 0x478a5c "Couldn't initialize CD Audio."; call; add esp, 8
    }
    if (esi !== 0) {                                    // 0x419fcc..0x419fce: test esi, esi; je 0x419fda
        return 0;                                       // 0x419fd0: xor eax, eax; ret 0x10
    }
    // WNDCLASSA at [ebp-0xa4]..[ebp-0x7d] (0x28 bytes; _layouts_extra.json W32_WNDCLASSA, winuser.h offsets, §12d).
    // Every field is written (0x419fda..0x41a043) before RegisterClassA.
    const var_a4 = zeroInit({}, 'W32_WNDCLASSA');
    var_a4.field_0x0 = 3;                               // 0x419fda: mov dword [ebp-0xa4], 3 (style)
    var_a4.field_0x4 = 0x4192b0;                        // 0x419fe4..0x419fe9: mov ecx, 0x4192b0; mov [ebp-0xa0], ecx (lpfnWndProc, code VA)
    const ecx = 0;                                      // 0x419fef: xor ecx, ecx
    var_a4.field_0x8 = ecx;                             // 0x419ff1: mov [ebp-0x9c], ecx (cbClsExtra)
    var_a4.field_0xc = ecx;                             // 0x419ff7: mov [ebp-0x98], ecx (cbWndExtra)
    const edx = arg2;                                   // 0x419ffd: mov edx, [ebp+8]
    var_a4.field_0x10 = edx;                            // 0x41a000: mov [ebp-0x94], edx (hInstance)
    var_a4.field_0x14 = LoadIconA(edx, 0x478a8f);       // 0x41a006..0x41a012: push 0x478a8f "LCICON"; push edx; call [0x401f90] (hIcon)
    var_a4.field_0x18 = LoadCursorA(0, 0x478a86);       // 0x41a018..0x41a025: push 0x478a86 "ARRORCUR"; push 0; call [0x401f94] (hCursor)
    var_a4.field_0x1c = GetStockObject(4);              // 0x41a02b..0x41a033: push 4; call [0x401f2c] (hbrBackground)
    var_a4.field_0x20 = 0;                              // 0x41a039: mov dword [ebp-0x84], 0 (lpszMenuName)
    var_a4.field_0x24 = 0x478a7a;                       // 0x41a043: mov dword [ebp-0x80], 0x478a7a "Legal Crime" (lpszClassName)
    RegisterClassA(var_a4);                             // 0x41a04a..0x41a051: lea ecx, [ebp-0xa4]; push ecx; call [0x401f98]
    // 0x41a057..0x41a087: push 0; push [ebp+8]; push 0; push 0; push 1; call GetSystemMetrics; push eax;
    // push 0; call GetSystemMetrics; push eax; push 0; push 0; push 0x80000000; push 0x476950; push 0x478a7a;
    // push 0; call [0x401fa0] CreateWindowExA. SM_CYSCREEN (1) is queried before SM_CXSCREEN (0).
    const eax_cy = GetSystemMetrics(1);                 // 0x41a060..0x41a062
    const eax_cx = GetSystemMetrics(0);                 // 0x41a069..0x41a06b
    esi = CreateWindowExA(0, 0x478a7a, 0x476950, 0x80000000, 0, 0, eax_cx, eax_cy, 0, 0, arg2, 0);
    if (!esi) {                                         // 0x41a08d..0x41a091: mov esi, eax; test esi, esi; je 0x41a331
        sub_437280(0x478af6, 0x397);                    // 0x41a331..0x41a340: push 0x397; push 0x478af6 "Window creation failed!"; call; add esp, 8
        return 0;                                       // 0x41a343: xor eax, eax; ret 0x10
    }
    G.data_477998 = esi;                                // 0x41a097: mov [0x477998], esi
    ShowWindow(esi, arg3);                              // 0x41a09d..0x41a0a1: push [ebp+0xc]; push esi; call [0x401fa4]
    UpdateWindow(esi);                                  // 0x41a0a7..0x41a0a8: push esi; call [0x401fa8]
    // Fonts: CreateFontA (import 0x401f30) (h, 0, 0, 0, weight, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96 "Arial")
    ebx.field_0x50 = CreateFontA(0xe, 0, 0, 0, 0x190, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a0ae..0x41a0d9
    if (ebx.field_0x50 === 0) {                         // 0x41a0dc..0x41a0de: test eax, eax; je 0x41a34d
        sub_437280(0x478b0e, 0x3ac);                    // 0x41a34d..0x41a35c: "Font loading failed!"
        return sub_4192e0(esi);                         // 0x41a35f..0x41a36d: push esi; call 0x4192e0; add esp, 4; ret 0x10 (eax kept)
    }
    ebx.field_0x54 = CreateFontA(0x10, 0, 0, 0, 0x1f4, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a0e4..0x41a10f
    if (ebx.field_0x54 === 0) {                         // 0x41a112..0x41a114: test eax, eax; je 0x41a370
        sub_437280(0x478b0e, 0x3b8);                    // 0x41a370..0x41a37f
        return sub_4192e0(esi);                         // 0x41a382..0x41a390 (eax kept)
    }
    ebx.field_0x58 = CreateFontA(0x18, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a11a..0x41a145
    if (ebx.field_0x58 === 0) {                         // 0x41a148..0x41a14a: test eax, eax; je 0x41a393
        sub_437280(0x478b0e, 0x3c4);                    // 0x41a393..0x41a3a2
        return sub_4192e0(esi);                         // 0x41a3a5..0x41a3b3 (eax kept)
    }
    ebx.field_0x5c = CreateFontA(0x10, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a150..0x41a17b
    if (ebx.field_0x5c === 0) {                         // 0x41a17e..0x41a180: test eax, eax; je 0x41a3b6
        sub_437280(0x478b0e, 0x3d0);                    // 0x41a3b6..0x41a3c5
        return sub_4192e0(esi);                         // 0x41a3c8..0x41a3d6 (eax kept)
    }
    ebx.field_0x60 = CreateFontA(0x1c, 0, 0, 0, 0x2bc, 0, 0, 0, 0xcc, 0, 0, 2, 2, 0x478a96); // 0x41a186..0x41a1b1
    if (ebx.field_0x60 === 0) {                         // 0x41a1b4..0x41a1b6: test eax, eax; je 0x41a3d9
        sub_437280(0x478b0e, 0x3dd);                    // 0x41a3d9..0x41a3e8
        return sub_4192e0(esi);                         // 0x41a3eb..0x41a3f9 (eax kept)
    }
    // 0x41a1bc..0x41a1c1: push 0; push ebx (&this->field_0x0 = lplpDD); push 0; call 0x472b60 (thunk → DirectDrawCreate)
    if (DirectDrawCreate(0, ref(ebx, 'field_0x0'), 0) !== 0) { // 0x41a1c6..0x41a1c8: test eax, eax; jne 0x41a3fc
        sub_437280(0x478b23, 0x3e7);                    // 0x41a3fc..0x41a40b: "Direct draw initialization failed!"
        return sub_4192e0(esi);                         // 0x41a40e..0x41a41c (eax kept)
    }
    // 0x41a1ce..0x41a1d6: push 0x11; push esi; mov ecx, [ebx]; push ecx; mov ecx, [ecx]; call [ecx+0x50]
    // IDirectDraw::SetCooperativeLevel(hwnd, DDSCL_EXCLUSIVE|DDSCL_FULLSCREEN = 0x11)
    const dd = ebx.field_0x0;
    if (dd.setCooperativeLevel(esi, 0x11) !== 0) {         // 0x41a1d9..0x41a1db: test eax, eax; jne 0x41a41f
        sub_437280(0x478b46, 0x440);                    // 0x41a41f..0x41a42e: "Direct draw cooperation level setting failed!"
        return sub_4192e0(esi);                         // 0x41a431..0x41a43f (eax kept)
    }
    // 0x41a1e1..0x41a1f2: push 0x10; push 0x258; push 0x320; mov ecx, [ebx]; push ecx; mov ecx, [ecx]; call [ecx+0x54]
    // IDirectDraw::SetDisplayMode(800, 600, 16)
    const dd_2 = ebx.field_0x0;
    if (dd_2.setDisplayMode(0x320, 0x258, 0x10) !== 0) { // 0x41a1f5..0x41a1f7: test eax, eax; jne 0x41a442
        sub_437280(0x478b74, 0x44d);                    // 0x41a442..0x41a451: "Can't set display mode to 800*600*8!"
        return sub_4192e0(esi);                         // 0x41a454..0x41a462 (eax kept)
    }
    // DDSURFACEDESC at [ebp-0x7c] (0x6c bytes, §12d).
    // UNVERIFIED: the original writes only dwSize, dwFlags, dwBackBufferCount and ddsCaps; every other field is
    // stack garbage passed to CreateSurface (zero here).
    const var_7c = zeroInit({}, 'W32_DDSURFACEDESC');
    var_7c.field_0x0 = 0x6c;                            // 0x41a1fd: mov dword [ebp-0x7c], 0x6c (dwSize)
    var_7c.field_0x4 = 0x21;                            // 0x41a204: mov dword [ebp-0x78], 0x21 (DDSD_CAPS|DDSD_BACKBUFFERCOUNT)
    var_7c.field_0x68 = 0x218;                          // 0x41a20b: mov dword [ebp-0x14], 0x218 (ddsCaps: PRIMARYSURFACE|FLIP|COMPLEX)
    var_7c.field_0x14 = 1;                              // 0x41a212: mov dword [ebp-0x68], 1 (dwBackBufferCount)
    // 0x41a219..0x41a228: push 0; lea ecx, [ebx+4]; push ecx; lea ecx, [ebp-0x7c]; push ecx; mov ecx, [ebx]; push ecx;
    // mov ecx, [ecx]; call [ecx+0x18] — IDirectDraw::CreateSurface(&ddsd, &this->field_0x4, NULL)
    const dd_3 = ebx.field_0x0;
    if (dd_3.createSurface(var_7c, ref(ebx, 'field_0x4'), 0) !== 0) { // 0x41a22b..0x41a22d: jne 0x41a465
        sub_437280(0x478b99, 0x45b);                    // 0x41a465..0x41a474: "Primary surface creation failed!"
        return sub_4192e0(esi);                         // 0x41a477..0x41a485 (eax kept)
    }
    // DDSCAPS at [ebp-0x10] (one DWORD dwCaps; _layouts_extra.json W32_DDSCAPS, ddraw.h, §12d).
    const var_10 = zeroInit({}, 'W32_DDSCAPS');
    var_10.field_0x0 = 4;                               // 0x41a233: mov dword [ebp-0x10], 4 (DDSCAPS_BACKBUFFER)
    // 0x41a23a..0x41a248: lea ecx, [ebx+8]; push ecx; lea ecx, [ebp-0x10]; push ecx; mov ecx, [ebx+4]; push ecx;
    // mov ecx, [ecx]; call [ecx+0x30] — IDirectDrawSurface::GetAttachedSurface(&caps, &this->field_0x8)
    const surf = ebx.field_0x4;
    if (surf.getAttachedSurface(var_10, ref(ebx, 'field_0x8')) !== 0) { // 0x41a24b..0x41a24d: jne 0x41a488
        sub_437280(0x478bba, 0x463);                    // 0x41a488..0x41a497: "Back surface creation failed!"
        return sub_4192e0(esi);                         // 0x41a49a..0x41a4a8 (eax kept)
    }
    sub_419c00(ebx, 1, 0, 0);                           // 0x41a253..0x41a25b: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
    // 0x41a260..0x41a275: push 0 (→ s2 of sub_419c00); push 0; push 9; mov ecx, 0x4a0cc0; call 0x467000 (ret 8);
    // push eax; push 1; mov ecx, ebx; call 0x419c00
    const eax_str = sub_467000(G.data_4a0cc0, 9, 0);
    sub_419c00(ebx, 1, eax_str, 0);
    if (arg4 !== 0) {                                   // 0x41a27a: cmp dword [ebp+0x10], 0; je 0x41a2b1
        // 0x41a280..0x41a285: push [ebp+0x14]; mov ecx, ebx; call 0x41cd36
        if (sub_41cd36(ebx, arg5) === 0) {              // 0x41a28a..0x41a28c: test eax, eax; jne 0x41a30b
            sub_437280(0x478a9c, 0x46d);                // 0x41a28e..0x41a29d: "KALI starting failed!"
            return sub_4192e0(esi);                     // 0x41a2a0..0x41a2ae (eax kept)
        }
    } else {
        let var_c = sub_46a378(0x8);                    // 0x41a2b1..0x41a2bd: push 8; call operator new; add esp, 4; mov [ebp-0xc], eax
        if (var_c) {                                    // 0x41a2bb..0x41a2c0: test eax, eax; je 0x41a2d1
            zeroInit(var_c, 'C4681e0');                 // decision X2: new memory is zero-filled (ctor sub_4681e0 = C4681e0)
            var_c = sub_4681e0(var_c, 0x478ab2);        // 0x41a2c2..0x41a2ce: push 0x478ab2 "Welcome.avi"; mov ecx, eax; call 0x4681e0
        }
        ebx.field_0x44 = var_c;                         // 0x41a2d1..0x41a2d4: mov ecx, [ebp-0xc]; mov [ebx+0x44], ecx
        // 0x41a2d7..0x41a2e6: test ecx, ecx; je 0x41a2e8; push [ebp+8]; push esi; call 0x468215; test eax, eax; jne 0x41a30b
        if (!(var_c && sub_468215(var_c, esi, arg2) !== 0)) {
            sub_437280(0x478abe, 0x4a3);                // 0x41a2e8..0x41a2f7: "Out of memory while allocation memory to video display!"
            return sub_4192e0(esi);                     // 0x41a2fa..0x41a308 (eax kept)
        }
    }
    // 0x41a30b..0x41a316: push 0; push [ebx+0xe89c]; push 1; push esi; call [0x401fac] SetTimer
    if (SetTimer(esi, 1, ebx.field_0xe89c, 0) === 0) {  // 0x41a31c..0x41a31e: test eax, eax; je 0x41a4ab
        sub_437280(0x478bd8, 0x4b9);                    // 0x41a4ab..0x41a4ba: "Flipping timer setting failed!"
        return sub_4192e0(esi);                         // 0x41a4bd..0x41a4cb (eax kept)
    }
    return 1;                                           // 0x41a324: mov eax, 1; ret 0x10
}

// Port of sub_41a4d0 — PseudoC-result/sub_41a4d0.c; ghidra fcn.0041a4d0.c; disasm 0x41a4d0
// thiscall (this), plain ret. Releases the IDirectSound object (+0xe4) without a NULL test.
export function sub_41a4d0(arg1) {
    const ebx = arg1;                                   // 0x41a4d4: mov ebx, ecx
    const eax = ebx.field_0xe4;                         // 0x41a4d6: mov eax, [ebx+0xe4]
    const eax_2 = eax.vt8();                 // 0x41a4dc..0x41a4df: push eax; mov eax, [eax]; call [eax+0x8] (IUnknown::Release)
    ebx.field_0xe4 = 0;                                 // 0x41a4e2: mov dword [ebx+0xe4], 0
    return eax_2;                                       // 0x41a4ee: ret (eax = Release result)
}

// Port of sub_41a4f0 — PseudoC-result/sub_41a4f0.c; ghidra fcn.0041a4f0.c; disasm 0x41a4f0
// thiscall (this), plain ret. DirectSound init: WAVEFORMATEX 0x4a0f78 (PCM, 2 ch, 22050 Hz, 16 bit), primary
// buffer DSBUFFERDESC 0x4a0f90 → IDirectSoundBuffer* 0x4a0f8c, then sub_41d255(0) loads the sound slots.
// Every return leaves eax from the last call (callers 0x41b770/0x41bb23/0x41bc2f ignore it).
export function sub_41a4f0(arg1) {
    const ebx = arg1;                                   // 0x41a4f5: mov ebx, ecx
    sub_46b37c(G.data_4a0f78, 0, 0x12);                 // 0x41a4f7..0x41a501: push 0x12; push 0; push 0x4a0f78; call memset
    G.data_4a0f78.field_0x0 = 1;                        // 0x41a506: mov word [0x4a0f78], 1 (wFormatTag = PCM)
    G.data_4a0f78.field_0x2 = 2;                        // 0x41a50f: mov word [0x4a0f7a], 2 (nChannels)
    G.data_4a0f78.field_0x4 = 0x5622;                   // 0x41a518: mov dword [0x4a0f7c], 0x5622 (nSamplesPerSec)
    const eax = 4;                                      // 0x41a522: mov eax, 4
    G.data_4a0f78.field_0xc = eax & 0xffff;             // 0x41a527: mov word [0x4a0f84], ax (nBlockAlign)
    // 0x41a52d..0x41a537: movzx ecx, ax; imul ecx, dword [0x4a0f7c]; mov [0x4a0f80], ecx (nAvgBytesPerSec)
    G.data_4a0f78.field_0x8 = Math.imul(eax & 0xffff, G.data_4a0f78.field_0x4) >>> 0;
    G.data_4a0f78.field_0xe = 0x10;                     // 0x41a53d: mov word [0x4a0f86], 0x10 (wBitsPerSample)
    // 0x41a546..0x41a550: push 0x14; push 0; push 0x4a0f8c; call memset. The 0x14 bytes span the IDirectSoundBuffer*
    // global 0x4a0f8c (4 bytes) and DSBUFFERDESC 0x4a0f90 +0x0..+0xf (_globals.md 0x4a0f8c note). G holds them as two
    // globals (data_4a0f8c scalar, data_4a0f90 struct), so the one memset is applied to both parts.
    // Equivalent split: 0x14 = 4 (0x4a0f8c, NULL pointer) + 0x10 (0x4a0f90 +0x0..+0xf); both parts end up zero, and
    // +0x10 (lpwfxFormat, 0x4a0fa0) lies outside the range in both forms.
    G.data_4a0f8c = 0;
    sub_46b37c(G.data_4a0f90, 0, 0x10);
    G.data_4a0f90.field_0x0 = 0x14;                     // 0x41a555: mov dword [0x4a0f90], 0x14 (dwSize)
    G.data_4a0f90.field_0x4 = 1;                        // 0x41a55f: mov dword [0x4a0f94], 1 (DSBCAPS_PRIMARYBUFFER)
    G.data_4a0f90.field_0x8 = 0;                        // 0x41a569: mov dword [0x4a0f98], 0 (dwBufferBytes)
    const eax_2 = 0;                                    // 0x41a573: xor eax, eax
    G.data_4a0f90.field_0x10 = eax_2;                   // 0x41a575: mov [0x4a0fa0], eax (lpwfxFormat = NULL)
    // 0x41a57a: add esp, 0x18 (both memsets)
    // 0x41a57d..0x41a589: push eax; lea ecx, [ebx+0xe4]; push ecx; push eax; call 0x472b66 (thunk → DirectSoundCreate)
    let eax_3 = DirectSoundCreate(eax_2, ref(ebx, 'field_0xe4'), eax_2);
    if (eax_3 !== 0) {                                  // 0x41a58e..0x41a590: test eax, eax; jne 0x41a5fe
        return eax_3;                                   // 0x41a5fe..0x41a602: ret (eax = DirectSoundCreate result)
    }
    // 0x41a592..0x41a5a2: push 2; push [0x477998]; mov eax, [ebp-4]; mov ecx, [eax]; push ecx; mov ecx, [ecx];
    // call [ecx+0x18] — IDirectSound::SetCooperativeLevel(hwnd, DSSCL_PRIORITY = 2)
    const ds = ebx.field_0xe4;
    if (ds.setCooperativeLevel(G.data_477998, 2) !== 0) {  // 0x41a5a5..0x41a5a7: test eax, eax; jne 0x41a631
        return sub_437280(0x478c47, 0x501);             // 0x41a631..0x41a647: "Direct sound cooperation level setting failed!" (eax kept)
    }
    // 0x41a5ad..0x41a5c2: push 0; push 0x4a0f8c; push 0x4a0f90; mov eax, [ebp-4]; mov eax, [eax]; push eax;
    // mov eax, [eax]; call [eax+0xc] — IDirectSound::CreateSoundBuffer(&dsbd, &data_4a0f8c, NULL)
    const ds_2 = ebx.field_0xe4;
    if (ds_2.createSoundBuffer(G.data_4a0f90, ref(G, 'data_4a0f8c'), 0) !== 0) { // 0x41a5c5..0x41a5c7: jne 0x41a61a
        return sub_437280(0x478c1b, 0x4fa);             // 0x41a61a..0x41a630: "Couldn't create DirectSound primary buffer." (eax kept)
    }
    // 0x41a5c9..0x41a5dc: push 0x4a0f78; push [0x4a0f8c]; mov eax, [0x4a0f8c]; mov eax, [eax]; call [eax+0x38]
    // IDirectSoundBuffer::SetFormat(&wfx)
    const buf = G.data_4a0f8c;
    if (buf.setFormat(G.data_4a0f78) !== 0) {   // 0x41a5df..0x41a5e1: test eax, eax; jne 0x41a603
        return sub_437280(0x478bf7, 0x4f5);             // 0x41a603..0x41a619: "Couldn't set correct output format." (eax kept)
    }
    sub_41d255(ebx, 0);                                 // 0x41a5e3..0x41a5e7: push 0; mov ecx, ebx; call 0x41d255 (returns none)
    // 0x41a5ec..0x41a5fb: push 0; push [0x4a0f8c]; mov eax, [0x4a0f8c]; mov eax, [eax]; call [eax+0x3c]
    // IDirectSoundBuffer::SetVolume(0)
    const buf_2 = G.data_4a0f8c;
    eax_3 = buf_2.setVolume(0);
    return eax_3;                                       // 0x41a5fe..0x41a602: ret (eax = SetVolume result)
}

// Port of sub_41a7d6 — no PseudoC-result/sub_41a7d6.c (jump-reached fragments merged); ghidra fcn.0041a7d6.c;
// disasm 0x41a7d6
// thiscall (this, s0 = hwnd, s1, s2), ret 0xc. Passes (s1, s2) to the menu object +0x24 (sub_4092a4) and acts on
// its choice 1..5 through jump table 0x478cfc. The only caller (sub_41adb0 @0x41b842) ignores eax; every return
// below keeps the eax of the original path.
export function sub_41a7d6(arg1, arg2, arg3, arg4) {
    const esi = arg1;                                   // 0x41a7de: mov esi, ecx
    // 0x41a7e0..0x41a7e9: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [esi+0x24]; call 0x4092a4
    let eax = sub_4092a4(esi.field_0x24, arg3, arg4);
    let ebx = (eax - 1) | 0;                            // 0x41a7ee..0x41a7f0: mov ebx, eax; sub ebx, 1
    if (ugt(ebx, 4)) {                                  // 0x41a7f3..0x41a7f6: cmp ebx, 4; ja 0x41ab09 (unsigned)
        return eax;                                     // 0x41ab09..0x41ab0e: ret 0xc
    }
    // 0x41a7fc: jmp [4*ebx + 0x478cfc]; table 0x478cfc = {0x41a96c, 0x41a803, 0x41a9db, 0x41aa47, 0x41aabb}
    switch (ebx) {
    case 1: {                                           // → 0x41a803
        // 0x41a803..0x41a815: push 0x478c9b "r"; push 0x478c90 "LCData.bin"; call 0x46af58 (fopen); add esp, 8; mov ebx, eax
        ebx = sub_46af58(0x478c90, 0x478c9b);
        if (ebx === 0) {                                // 0x41a817..0x41a819: test ebx, ebx; jne 0x41a8ae
            ebx = sub_46a378(0x228);                    // 0x41a81f..0x41a82c: push 0x228; call operator new; add esp, 4; mov ebx, eax
            if (ebx) {                                  // 0x41a82e..0x41a830: test ebx, ebx; je 0x41a83b
                zeroInit(ebx, 'CLicenceScreen');        // decision X2: new memory is zero-filled (ctor sub_45c600 = CLicenceScreen)
                ebx = sub_45c600(ebx);                  // 0x41a832..0x41a839: mov ecx, ebx; call 0x45c600; mov ebx, eax
            }
            esi.field_0xe8b4 = ebx;                     // 0x41a83b: mov [esi+0xe8b4], ebx
            sub_419c00(esi, 1, 0, 0);                   // 0x41a841..0x41a849: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
            // +0x24 (C408ea0): 0x41a84e..0x41a871
            if (esi.field_0x24) {                       // 0x41a84e..0x41a858: lea ecx, [esi+0x24]; mov edx, [ecx]; test edx, edx; je 0x41a86e
                sub_408ef5(esi.field_0x24);             // 0x41a85a..0x41a85c: mov ecx, edx; call 0x408ef5
                sub_46af0c(esi.field_0x24);             // 0x41a861..0x41a86b: push dword [ecx]; call operator delete; add esp, 4
            }
            esi.field_0x24 = 0;                         // 0x41a86e..0x41a871: mov dword [ecx], 0
            const ecx = esi.field_0xe8b4;               // 0x41a877: mov ecx, [esi+0xe8b4]
            if (!ecx) {                                 // 0x41a87d..0x41a87f: test ecx, ecx; je 0x41ab11
                // 0x41ab11..0x41ab28: push 0x576; push 0x478cc2; call 0x437280; add esp, 8; ret 0xc
                return sub_437280(0x478cc2, 0x576);     // "Out of memory while allocation memory to licence input!" (eax kept)
            }
            eax = sub_45c920(ecx, esi.field_0x0);       // 0x41a885..0x41a887: push dword [esi]; call 0x45c920
            if (eax !== 0) {                            // 0x41a88c..0x41a88e: test eax, eax; jne 0x41ab09
                return eax;                             // 0x41ab09: ret 0xc
            }
            // 0x41a894..0x41a8ab: push 0x57b; push 0x478c9d; call 0x437280; add esp, 8; ret 0xc
            return sub_437280(0x478c9d, 0x57b);         // "Licence input initialization failed!" (eax kept)
        }
        sub_46ae64(ebx);                                // 0x41a8ae..0x41a8b4: push ebx; call 0x46ae64 (fclose); add esp, 4
        let skipToPost = false;                         // paths that jump to 0x41aaaa
        if (esi.field_0x64 === 0) {                     // 0x41a8b7..0x41a8bb: cmp dword [esi+0x64], 0; jne 0x41a8f8
            ebx = sub_46a378(0x194);                    // 0x41a8bd..0x41a8ca: push 0x194; call operator new; add esp, 4; mov ebx, eax
            if (ebx) {                                  // 0x41a8cc..0x41a8ce: test ebx, ebx; je 0x41a8de
                zeroInit(ebx, 'CCListCommunication');   // decision X2: new memory is zero-filled (ctor sub_440001 = CCListCommunication)
                ebx = sub_440001(ebx, 0x31de);          // 0x41a8d0..0x41a8dc: push 0x31de; mov ecx, ebx; call 0x440001; mov ebx, eax
            }
            esi.field_0x64 = ebx;                       // 0x41a8de: mov [esi+0x64], ebx
            if (!ebx) {                                 // 0x41a8e1..0x41a8e3: test ebx, ebx; je 0x41aaaa
                skipToPost = true;
            } else {
                eax = sub_440c90(ebx);                  // 0x41a8e9..0x41a8eb: mov ecx, ebx; call 0x440c90
                if (eax !== 0) {                        // 0x41a8f0..0x41a8f2: test eax, eax; jne 0x41aaaa
                    skipToPost = true;
                }
            }
        }
        if (!skipToPost) {
            ebx = sub_46a378(0x2dc);                    // 0x41a8f8..0x41a905: push 0x2dc; call operator new; add esp, 4; mov ebx, eax
            if (ebx) {                                  // 0x41a907..0x41a909: test ebx, ebx; je 0x41a914
                zeroInit(ebx, 'CStartNetScreen');       // decision X2: new memory is zero-filled (ctor sub_433db0 = CStartNetScreen)
                ebx = sub_433db0(ebx);                  // 0x41a90b..0x41a912: mov ecx, ebx; call 0x433db0; mov ebx, eax
            }
            esi.field_0x38 = ebx;                       // 0x41a914: mov [esi+0x38], ebx
            sub_419c00(esi, 1, 0, 0);                   // 0x41a917..0x41a91f: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
            // +0x24 (C408ea0): 0x41a924..0x41a947
            if (esi.field_0x24) {                       // 0x41a924..0x41a92e: lea ecx, [esi+0x24]; mov edx, [ecx]; test; je 0x41a944
                sub_408ef5(esi.field_0x24);             // 0x41a930..0x41a932: mov ecx, edx; call 0x408ef5
                sub_46af0c(esi.field_0x24);             // 0x41a937..0x41a941: push dword [ecx]; call operator delete; add esp, 4
            }
            esi.field_0x24 = 0;                         // 0x41a944..0x41a947: mov dword [ecx], 0
            const ecx = esi.field_0x38;                 // 0x41a94d: mov ecx, [esi+0x38]
            if (ecx) {                                  // 0x41a950..0x41a952: test ecx, ecx; je 0x41aaaa
                eax = sub_434340(ecx, esi.field_0x0);   // 0x41a958..0x41a95a: push dword [esi]; call 0x434340
                if (eax !== 0) {                        // 0x41a95f..0x41a961: test eax, eax; jne 0x41ab09
                    return eax;                         // 0x41ab09: ret 0xc
                }
            }
            // 0x41a967: jmp 0x41aaaa
        }
        break;                                          // → 0x41aaaa
    }
    case 0: {                                           // → 0x41a96c
        // +0x24 (C408ea0): 0x41a96c..0x41a991
        if (esi.field_0x24) {                           // 0x41a96c..0x41a976: lea ecx, [esi+0x24]; mov edx, [ecx]; test; je 0x41a98c
            sub_408ef5(esi.field_0x24);                 // 0x41a978..0x41a97a: mov ecx, edx; call 0x408ef5
            sub_46af0c(esi.field_0x24);                 // 0x41a97f..0x41a989: push dword [ecx]; call operator delete; add esp, 4
        }
        const ecx = 0;                                  // 0x41a98c: xor ecx, ecx
        esi.field_0x24 = ecx;                           // 0x41a98e..0x41a991: mov edx, [ebp-0x20]; mov [edx], ecx
        sub_419c00(esi, 1, ecx, ecx);                   // 0x41a993..0x41a999: push ecx; push ecx; push 1; mov ecx, esi; call 0x419c00
        ebx = sub_46a378(0xc8);                         // 0x41a99e..0x41a9ab: push 0xc8; call operator new; add esp, 4; mov ebx, eax
        if (ebx) {                                      // 0x41a9ad..0x41a9af: test ebx, ebx; je 0x41a9ba
            zeroInit(ebx, 'C4644a1');                   // decision X2: new memory is zero-filled (ctor sub_4644a1 = C4644a1)
            ebx = sub_4644a1(ebx);                      // 0x41a9b1..0x41a9b8: mov ecx, ebx; call 0x4644a1; mov ebx, eax
        }
        esi.field_0x40 = ebx;                           // 0x41a9ba: mov [esi+0x40], ebx
        if (ebx) {                                      // 0x41a9bd..0x41a9bf: test ebx, ebx; je 0x41aaaa
            eax = sub_4648c5(ebx, esi.field_0x0);       // 0x41a9c5..0x41a9c9: push dword [esi]; mov ecx, ebx; call 0x4648c5
            if (eax !== 0) {                            // 0x41a9ce..0x41a9d0: test eax, eax; jne 0x41ab09
                return eax;                             // 0x41ab09: ret 0xc
            }
        }
        // 0x41a9d6: jmp 0x41aaaa
        break;
    }
    case 2: {                                           // → 0x41a9db
        sub_419c00(esi, 1, 0, 0);                       // 0x41a9db..0x41a9e3: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
        // +0x24 (C408ea0): 0x41a9e8..0x41aa0b
        if (esi.field_0x24) {                           // 0x41a9e8..0x41a9f2: lea ecx, [esi+0x24]; mov edx, [ecx]; test; je 0x41aa08
            sub_408ef5(esi.field_0x24);                 // 0x41a9f4..0x41a9f6: mov ecx, edx; call 0x408ef5
            sub_46af0c(esi.field_0x24);                 // 0x41a9fb..0x41aa05: push dword [ecx]; call operator delete; add esp, 4
        }
        esi.field_0x24 = 0;                             // 0x41aa08..0x41aa0b: mov dword [ecx], 0
        ebx = sub_46a378(0x288);                        // 0x41aa11..0x41aa1e: push 0x288; call operator new; add esp, 4; mov ebx, eax
        if (ebx) {                                      // 0x41aa20..0x41aa22: test ebx, ebx; je 0x41aa2d
            zeroInit(ebx, 'CPreferencesScreen');        // decision X2: new memory is zero-filled (ctor sub_432ee0 = CPreferencesScreen)
            ebx = sub_432ee0(ebx);                      // 0x41aa24..0x41aa2b: mov ecx, ebx; call 0x432ee0; mov ebx, eax
        }
        esi.field_0x2c = ebx;                           // 0x41aa2d: mov [esi+0x2c], ebx
        if (ebx) {                                      // 0x41aa30..0x41aa32: test ebx, ebx; je 0x41aaaa
            eax = sub_4332f0(ebx, esi.field_0x0);       // 0x41aa34..0x41aa38: push dword [esi]; mov ecx, ebx; call 0x4332f0
            if (eax !== 0) {                            // 0x41aa3d..0x41aa3f: test eax, eax; jne 0x41ab09
                return eax;                             // 0x41ab09: ret 0xc
            }
        }
        // 0x41aa45: jmp 0x41aaaa
        break;
    }
    case 3: {                                           // → 0x41aa47
        sub_419c00(esi, 1, 0, 0);                       // 0x41aa47..0x41aa4f: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
        // +0x24 (C408ea0): 0x41aa54..0x41aa77
        if (esi.field_0x24) {                           // 0x41aa54..0x41aa5e: lea ecx, [esi+0x24]; mov edx, [ecx]; test; je 0x41aa74
            sub_408ef5(esi.field_0x24);                 // 0x41aa60..0x41aa62: mov ecx, edx; call 0x408ef5
            sub_46af0c(esi.field_0x24);                 // 0x41aa67..0x41aa71: push dword [ecx]; call operator delete; add esp, 4
        }
        esi.field_0x24 = 0;                             // 0x41aa74..0x41aa77: mov dword [ecx], 0
        ebx = sub_46a378(0x18);                         // 0x41aa7d..0x41aa87: push 0x18; call operator new; add esp, 4; mov ebx, eax
        if (ebx) {                                      // 0x41aa89..0x41aa8b: test ebx, ebx; je 0x41aa96
            zeroInit(ebx, 'C407300');                   // decision X2: new memory is zero-filled (ctor sub_407300 = C407300)
            ebx = sub_407300(ebx);                      // 0x41aa8d..0x41aa94: mov ecx, ebx; call 0x407300; mov ebx, eax
        }
        esi.field_0x28 = ebx;                           // 0x41aa96: mov [esi+0x28], ebx
        if (ebx) {                                      // 0x41aa99..0x41aa9b: test ebx, ebx; je 0x41aaaa
            eax = sub_4073f7(ebx, esi.field_0x0);       // 0x41aa9d..0x41aaa1: push dword [esi]; mov ecx, ebx; call 0x4073f7
            if (eax !== 0) {                            // 0x41aaa6..0x41aaa8: test eax, eax; jne 0x41ab09
                return eax;                             // 0x41ab09: ret 0xc
            }
        }
        // falls through to 0x41aaaa
        break;
    }
    case 4: {                                           // → 0x41aabb
        // +0x64 (CCListCommunication): 0x41aabb..0x41aaea
        if (esi.field_0x64) {                           // 0x41aabb..0x41aac5: lea eax, [esi+0x64]; mov ecx, [eax]; test; je 0x41aaf0
            sub_441e32(esi.field_0x64);                 // 0x41aac7: call 0x441e32
            if (esi.field_0x64) {                       // 0x41aacc..0x41aad3: mov eax, [ebp-0x44]; mov ecx, [eax]; test; je 0x41aae7
                sub_4400f6(esi.field_0x64);             // 0x41aad5: call 0x4400f6
                sub_46af0c(esi.field_0x64);             // 0x41aada..0x41aae4: push dword [eax]; call operator delete; add esp, 4
            }
            esi.field_0x64 = 0;                         // 0x41aae7..0x41aaea: mov dword [eax], 0
        }
        CCDAudio.prototype.stop.call(G.data_4a0e54);                      // 0x41aaf0..0x41aaf5: mov ecx, 0x4a0e54; call 0x460a91
        // 0x41aafa..0x41ab03: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
        eax = PostMessageA(arg2, 0x10, 0, 0);
        return eax;                                     // 0x41ab09: ret 0xc
    }
    }
    // 0x41aaaa..0x41aab3: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA
    eax = PostMessageA(arg2, 0x10, 0, 0);
    return eax;                                         // 0x41aab9: jmp 0x41ab09; ret 0xc
}

// Port of sub_41ab30 — PseudoC-result/sub_41ab30.c; ghidra fcn.0041ab30.c; disasm 0x41ab30
// thiscall (this, s0 = hwnd, s1, s2), ret 0xc. Passes (s1, s2) to the game screen +0x4c (sub_411f84); on result 1
// posts WM_CLOSE to s0.
export function sub_41ab30(arg1, arg2, arg3, arg4) {
    const var_4 = arg1;                                 // 0x41ab34: mov [ebp-4], ecx
    // 0x41ab37..0x41ab43: push [ebp+0x10]; push [ebp+0xc]; mov eax, [ebp-4]; mov ecx, [eax+0x4c]; call 0x411f84
    let eax = sub_411f84(var_4.field_0x4c, arg3, arg4);
    if (eax === 1) {                                    // 0x41ab48..0x41ab4b: cmp eax, 1; jne 0x41ab5c
        eax = PostMessageA(arg2, 0x10, 0, 0);           // 0x41ab4d..0x41ab56: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
    }
    return eax;                                         // 0x41ab5c..0x41ab5f: ret 0xc
}

// Port of sub_41ab62 — PseudoC-result/sub_41ab62.c; ghidra fcn.0041ab62.c; disasm 0x41ab62
// thiscall (this), plain ret (0x41ab72). Returns the back-buffer surface pointer +0x8.
export function sub_41ab62(arg1) {
    const var_4 = arg1;                                 // 0x41ab66: mov [ebp-4], ecx
    return var_4.field_0x8;                             // 0x41ab69..0x41ab6c: mov eax, [ebp-4]; mov eax, [eax+0x8]
}

// Port of sub_41ab73 — PseudoC-result/sub_41ab73.c; ghidra fcn.0041ab73.c; disasm 0x41ab73
// thiscall (this, s0), ret 4. Font getter: jump table 0x478d10 on s0 (0..4), default (s0 >u 4) → +0x54.
export function sub_41ab73(arg1, arg2) {
    const ebx = arg2;                                   // 0x41ab77: mov ebx, [ebp+8]
    if (ugt(ebx, 4)) {                                  // 0x41ab7a..0x41ab7d: cmp ebx, 4; ja 0x41aba6 (unsigned)
        return arg1.field_0x54;                         // 0x41aba6: mov eax, [ecx+0x54]
    }
    // 0x41ab7f: jmp [4*ebx + 0x478d10]; table 0x478d10 = {0x41ab86, 0x41aba6, 0x41ab8e, 0x41ab96, 0x41ab9e}
    switch (ebx) {
    case 0: return arg1.field_0x50;                     // 0x41ab86: mov eax, [ecx+0x50]
    case 1: return arg1.field_0x54;                     // 0x41aba6: mov eax, [ecx+0x54]
    case 2: return arg1.field_0x58;                     // 0x41ab8e: mov eax, [ecx+0x58]
    case 3: return arg1.field_0x5c;                     // 0x41ab96: mov eax, [ecx+0x5c]
    case 4: return arg1.field_0x60;                     // 0x41ab9e: mov eax, [ecx+0x60]
    }
}

// Port of sub_41abb0 — PseudoC-result/sub_41abb0.c; ghidra fcn.0041abb0.c; disasm 0x41abb0
// thiscall (this, s0 = hwnd, s1, s2), ret 0xc. Passes (s1, s2) to the net-lobby object +0x3c (sub_43db50); on
// result 1: if a comm object exists it sends a CPacket, stops and deletes the comm object; deletes +0x3c; then
// opens either the start-net screen (+0x38, after the comm path) or the C4644a1 screen (+0x40). Posts WM_CLOSE
// to s0 when the new screen fails.
export function sub_41abb0(arg1, arg2, arg3, arg4) {
    const ebx = arg1;                                   // 0x41abb8: mov ebx, ecx
    let esi = 0;                                        // 0x41abba: xor esi, esi
    // 0x41abbc..0x41abc5: push [ebp+0x10]; push [ebp+0xc]; mov ecx, [ebx+0x3c]; call 0x43db50
    let eax = sub_43db50(ebx.field_0x3c, arg3, arg4);
    if (eax !== 1) {                                    // 0x41abca..0x41abcf: cmp eax, 1; je 0x41abd4; jmp 0x41ad34
        return eax;                                     // 0x41ad34..0x41ad39: ret 0xc
    }
    sub_419c00(ebx, 1, esi, esi);                       // 0x41abd4..0x41abda: push esi; push esi; push 1; mov ecx, ebx; call 0x419c00
    if (ebx.field_0xe0 !== esi) {                       // 0x41abdf..0x41abe5: cmp [ebx+0xe0], esi; je 0x41ac7d
        esi = sub_46a378(0x10c);                        // 0x41abeb..0x41abf8: push 0x10c; call operator new; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41abfa..0x41abfc: test esi, esi; je 0x41ac07
            zeroInit(esi, 'CPacket');                   // decision X2: new memory is zero-filled (ctor sub_442b70 = CPacket)
            esi = sub_442b70(esi);                      // 0x41abfe..0x41ac05: mov ecx, esi; call 0x442b70; mov esi, eax
        }
        if (esi) {                                      // 0x41ac07..0x41ac09: test esi, esi; je 0x41ac4e
            // 0x41ac0b..0x41ac22: push 0; lea ecx, [ebx+0xd88c]; push ecx; lea ecx, [ebx+0xd450]; call 0x414e20;
            // push eax; mov ecx, esi; call 0x442d60
            const eax_name = sub_414e20(ebx.field_0xd450);
            sub_442d60(esi, eax_name, ebx.field_0xd88c, 0);
            const ecx = ebx.field_0xe0;                 // 0x41ac28: mov ecx, [ebx+0xe0]
            eax = ecx.vt28(esi);           // 0x41ac27..0x41ac30: push esi; mov edx, [ecx]; call [edx+0x28]
            if (eax === 0 && esi) {                     // 0x41ac33..0x41ac39: test eax, eax; jne 0x41ac43; test esi, esi; je 0x41ac43
                esi.vt0(1);                // 0x41ac3b..0x41ac41: push 1; mov ecx, esi; mov edx, [esi]; call [edx]
            }
            Sleep(0x1f4);                               // 0x41ac43..0x41ac48: push 0x1f4; call [0x401f14]
        }
        // 0x41ac4e..0x41ac5b: lea ecx, [ebx+0xe0]; mov [ebp-0xc], ecx; mov ecx, [ecx]; mov edx, [ecx]; call [edx+0x24]
        const ecx_2 = ebx.field_0xe0;
        ecx_2.vt24();
        const edx = ebx.field_0xe0;                     // 0x41ac5e..0x41ac61: mov ecx, [ebp-0xc]; mov edx, [ecx]
        if (edx) {                                      // 0x41ac63..0x41ac65: test edx, edx; je 0x41ac6f
            edx.vt0(1);                    // 0x41ac67..0x41ac6d: push 1; mov ecx, edx; mov edx, [ecx]; call [edx]
        }
        ebx.field_0xe0 = 0;                             // 0x41ac6f..0x41ac72: mov dword [ecx], 0
        esi = 1;                                        // 0x41ac78: mov esi, 1
    }
    // +0x3c (C43c7f0): 0x41ac7d..0x41aca0
    if (ebx.field_0x3c) {                               // 0x41ac7d..0x41ac87: lea ecx, [ebx+0x3c]; mov edx, [ecx]; test; je 0x41ac9d
        sub_43c891(ebx.field_0x3c);                     // 0x41ac89..0x41ac8b: mov ecx, edx; call 0x43c891
        sub_46af0c(ebx.field_0x3c);                     // 0x41ac90..0x41ac9a: push dword [ecx]; call operator delete; add esp, 4
    }
    ebx.field_0x3c = 0;                                 // 0x41ac9d..0x41aca0: mov dword [ecx], 0
    if (esi === 0) {                                    // 0x41aca6..0x41aca8: test esi, esi; je 0x41ad3c
        esi = sub_46a378(0xc8);                         // 0x41ad3c..0x41ad49: push 0xc8; call operator new; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41ad4b..0x41ad4d: test esi, esi; je 0x41ad58
            zeroInit(esi, 'C4644a1');                   // decision X2: new memory is zero-filled (ctor sub_4644a1 = C4644a1)
            esi = sub_4644a1(esi);                      // 0x41ad4f..0x41ad56: mov ecx, esi; call 0x4644a1; mov esi, eax
        }
        ebx.field_0x40 = esi;                           // 0x41ad58: mov [ebx+0x40], esi
        sub_419c00(ebx, 1, 0, 0);                       // 0x41ad5b..0x41ad63: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        const ecx = ebx.field_0x40;                     // 0x41ad68: mov ecx, [ebx+0x40]
        if (ecx) {                                      // 0x41ad6b..0x41ad6d: test ecx, ecx; je 0x41ad7a
            eax = sub_4648c5(ecx, ebx.field_0x0);       // 0x41ad6f..0x41ad71: push dword [ebx]; call 0x4648c5
            if (eax !== 0) {                            // 0x41ad76..0x41ad78: test eax, eax; jne 0x41ad34
                return eax;                             // 0x41ad34: ret 0xc
            }
        }
        eax = PostMessageA(arg2, 0x10, 0, 0);           // 0x41ad7a..0x41ad83: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
        return eax;                                     // 0x41ad89..0x41ad8e: ret 0xc
    }
    let skipToPost = false;                             // paths that jump to 0x41ad25
    if (ebx.field_0x64 === 0) {                         // 0x41acae..0x41acb2: cmp dword [ebx+0x64], 0; jne 0x41ace7
        esi = sub_46a378(0x194);                        // 0x41acb4..0x41acc1: push 0x194; call operator new; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41acc3..0x41acc5: test esi, esi; je 0x41acd5
            zeroInit(esi, 'CCListCommunication');       // decision X2: new memory is zero-filled (ctor sub_440001 = CCListCommunication)
            esi = sub_440001(esi, 0x31de);              // 0x41acc7..0x41acd3: push 0x31de; mov ecx, esi; call 0x440001; mov esi, eax
        }
        ebx.field_0x64 = esi;                           // 0x41acd5: mov [ebx+0x64], esi
        if (!esi) {                                     // 0x41acd8..0x41acda: test esi, esi; je 0x41ad25
            skipToPost = true;
        } else {
            eax = sub_440c90(esi);                      // 0x41acdc..0x41acde: mov ecx, esi; call 0x440c90
            if (eax !== 0) {                            // 0x41ace3..0x41ace5: test eax, eax; jne 0x41ad25
                skipToPost = true;
            }
        }
    }
    if (!skipToPost) {
        esi = sub_46a378(0x2dc);                        // 0x41ace7..0x41acf4: push 0x2dc; call operator new; add esp, 4; mov esi, eax
        if (esi) {                                      // 0x41acf6..0x41acf8: test esi, esi; je 0x41ad03
            zeroInit(esi, 'CStartNetScreen');           // decision X2: new memory is zero-filled (ctor sub_433db0 = CStartNetScreen)
            esi = sub_433db0(esi);                      // 0x41acfa..0x41ad01: mov ecx, esi; call 0x433db0; mov esi, eax
        }
        ebx.field_0x38 = esi;                           // 0x41ad03: mov [ebx+0x38], esi
        sub_419c00(ebx, 1, 0, 0);                       // 0x41ad06..0x41ad0e: push 0; push 0; push 1; mov ecx, ebx; call 0x419c00
        const ecx = ebx.field_0x38;                     // 0x41ad13: mov ecx, [ebx+0x38]
        if (ecx) {                                      // 0x41ad16..0x41ad18: test ecx, ecx; je 0x41ad25
            eax = sub_434340(ecx, ebx.field_0x0);       // 0x41ad1a..0x41ad1c: push dword [ebx]; call 0x434340
            if (eax !== 0) {                            // 0x41ad21..0x41ad23: test eax, eax; jne 0x41ad34
                return eax;                             // 0x41ad34: ret 0xc
            }
        }
    }
    eax = PostMessageA(arg2, 0x10, 0, 0);               // 0x41ad25..0x41ad2e: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
    return eax;                                         // 0x41ad34..0x41ad39: ret 0xc
}

// Port of sub_41ad91 — PseudoC-result/sub_41ad91.c; ghidra fcn.0041ad91.c; disasm 0x41ad91
// thiscall (this, s0), ret 4. Lookup in the embedded object list +0x10824 (sub_444a21).
export function sub_41ad91(arg1, arg2) {
    const var_4 = arg1;                                 // 0x41ad95: mov [ebp-4], ecx
    // 0x41ad98..0x41ada4: push [ebp+8]; mov ecx, [ebp-4]; add ecx, 0x10824; call 0x444a21
    return sub_444a21(var_4.field_0x10824, arg2);       // eax = result of sub_444a21, not changed afterwards
}
