// CApp — top-level game/app object, size 0x10844, no vtable (docs/specs/structs/CApp.md §1).
// Part 3: the window-message handler sub_41adb0 (called from WndProc sub_4192b0 @0x4192d0 with ecx = app).
//
// The jump-table fragments sub_41b2f7, sub_41bd80, sub_41bf1c, sub_41c131, sub_41c1e7 (_abi.json "fragment_of":
// ["sub_41adb0"]; throwing stubs in free_4167a0.js / free_41bf1c.js) are switch-case bodies of this function and
// are ported inline here. Jump tables (read from the image, switched on by index with contents cited):
//   0x478da4 (WM_SETCURSOR, +0x20, 4)  = [0x41ae97, 0x41bbc2, 0x41bbd0, 0x41bbde]
//   0x478db4 (extended key - 0x21, 8)  = [0x41b2f7 x4, 0x41b29b, 0x41b2b2, 0x41b2c9, 0x41b2e0]
//   0x478dd4 (shift + key - 0x21, 4)   = [0x41b32e, 0x41bcf2, 0x41bd06, 0x41b33f]
//   0x478de4 (ctrl + key - 0x21, 4)    = [0x41bc94, 0x41c1c4, 0x41c1d8, 0x41bca5]
//   0x478df4 (+0xd888 - 1, 12)         = [0x41bd80, 0x41bdf0, 0x41c1e7, 0x41be41, 0x41be58, 0x41bf1c, 0x41bf7c,
//                                         0x41c046, 0x41bba9 x3, 0x41c131]
//
// Representations used in this file:
//  - Embedded sub-objects (+0xd450 CAppConfig, +0x10824 CObjList444920) and the embedded CSoundSlot[205] array at
//    +0xe8 (stride 0x108) are the nested objects/arrays created by zeroInit(…, 'CApp') (§4).
//  - +0x4 is the primary IDirectDrawSurface (host COM object, CApp.md:47); its slot 0x7c is SetPalette.
//  - [ebp+0x16] (pushed as a dword to the mouse handlers) is the high word of lParam (s3) in its low 16 bits; its
//    high 16 bits are the low word of the stack dword above the 4 argument slots (the caller's frame:
//    sub_4192b0's saved ebx). See the note at `s3hi` below.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { byteN, hi16u, i16, i8, setByteN, ugt, ule } from "../runtime/mem.js";
import { DefWindowProcA, GetKeyState, PostMessageA, PostQuitMessage, SetCursor, Sleep } from "../runtime/win32.js";
import { sub_407573, sub_407760 } from "./C407300.js";
import { sub_408ea0, sub_408f60, sub_4090d0, sub_409380 } from "./C408ea0.js";
import { sub_43c7f0, sub_43c930, sub_43ca14 } from "./C43c7f0_part1.js";
import { sub_43ccd0, sub_43dcc0 } from "./C43c7f0_part2.js";
import { sub_464ae0, sub_465018, sub_465040 } from "./C4644a1.js";
import { sub_4681e0, sub_4681f8, sub_468215 } from "./C4681e0.js";
import { sub_414e20, sub_41ef50 } from "./CAppConfig_part1.js";
import { sub_4198a0, sub_4199f0, sub_419c00 } from "./CApp_part1.js";
import { sub_419d00, sub_41a4d0, sub_41a4f0, sub_41a7d6, sub_41ab30, sub_41abb0 } from "./CApp_part2.js";
import { sub_41c951, sub_41c9c3 } from "./CApp_part4.js";
import { sub_41d170, sub_41d255, sub_41d5c0, sub_41d670, sub_41d700, sub_41d8f0 } from "./CApp_part5.js";
import { sub_41e590, sub_41e790, sub_41e893, sub_41ea50 } from "./CApp_part6.js";
import { sub_4400f6 } from "./CCListCommunication_part1.js";
import { sub_441e32 } from "./CCListCommunication_part3.js";
import { sub_4143e8, sub_414760, sub_414855 } from "./CGameScreen_part10.js";
import { sub_40f2b7 } from "./CGameScreen_part5.js";
import { sub_410110, sub_410ae5 } from "./CGameScreen_part6.js";
import { sub_410ec3 } from "./CGameScreen_part7.js";
import { sub_413350, sub_413725, sub_4138a6, sub_413a04, sub_413ea2 } from "./CGameScreen_part9.js";
import { sub_447bf4, sub_447cb0, sub_448010, sub_4480c1 } from "./CInfoWindow.js";
import { sub_417ae6, sub_417c90, sub_418741, sub_418765 } from "./CJoinGameScreen_part1.js";
import { sub_45cab2, sub_45cfb0 } from "./CLicenceScreen.js";
import { sub_4249a0 } from "./CNewGameScreen_part1.js";
import { sub_424c51 } from "./CNewGameScreen_part2.js";
import { sub_4260b8, sub_426150 } from "./CNewGameScreen_part3.js";
import { sub_4449b0 } from "./CObjList444920.js";
import { sub_4334b7, sub_433986, sub_4339e7 } from "./CPreferencesScreen.js";
import { sub_4089a0 } from "./CSoundSlot.js";
import { sub_433db0, sub_434260, sub_434340, sub_434366, sub_434420, sub_434700 } from "./CStartNetScreen_part1.js";
import { sub_435f75, sub_436502, sub_436560, sub_4368a0 } from "./CStartNetScreen_part3.js";
import { sub_467000 } from "./CStringTable.js";
import { CCDAudio, sub_404c20, sub_414ba0, sub_43a5a7, sub_43abd0, sub_43af34, sub_43b297, sub_43b340, sub_442b70, sub_442d60, sub_447930, sub_460a10, sub_460a44 } from "./classes.ts";
import { sub_469210, sub_46a378, sub_46af0c } from "./crt.js";
import { sub_408b87, sub_408be2 } from "./free_407e51.js";
import { sub_41ef90 } from "./free_41bf1c.js";
import { sub_437280 } from "./free_433b20.js";
import { sub_468210, sub_468370 } from "./free_4670a5.js";
// </imports>

// Port of sub_41adb0 — PseudoC-result/sub_41adb0.c; ghidra fcn.0041adb0.c; disasm 0x41adb0
// thiscall (this = app, s0 = hWnd, s1 = msg, s2 = wParam, s3 = lParam), ret 0x10 (0x41aeab / 0x41bbbf).
export function sub_41adb0(ecx, s0, s1, s2, s3) {
    const esi = ecx;                                    // 0x41adbc: mov esi, ecx
    let edi = s2;                                       // 0x41adbe: mov edi, [ebp+0x10]
    let ebx = 0;                                        // 0x41adc1: xor ebx, ebx
    let var_130 = 0;                                    // 0x41adc3: mov [ebp-0x130], ebx
    let var_128 = 0;                                    // [ebp-0x128]
    let var_12c = 0;                                    // [ebp-0x12c]
    let eax = 0;
    // [ebp+0x16] dword: low 16 bits = hi16(lParam) (bytes 2..3 of s3). UNVERIFIED: its high 16 bits come from the
    // caller's stack above the 4 argument slots (_abi.json notes "reads stack beyond ret 16 area"); that value
    // cannot be reproduced, 0 is used. The callees read only the low word of that slot (e.g. sub_41ab30,
    // sub_413350 @0x41335b `mov di, word [ebp+8]`, sub_4480c1 @0x4480cd, sub_435f75 @0x435f81).
    const s3hi = hi16u(s3);

    // Shared tail blocks (targets of several jumps in the original); each is followed by `break dflt`.
    // 0x41b063: push 0; push 0; push 0x10 (WM_CLOSE); push [ebp+8]; call [0x401fb8] PostMessageA; jmp 0x41bba9
    const loc_41b063 = () => {
        PostMessageA(s0, 0x10, 0, 0);
    };
    // 0x41be41: push 0; push 0; push 0x10; push [0x477998]; call [0x401fb8] PostMessageA; jmp 0x41bba9
    const loc_41be41 = () => {
        PostMessageA(G.data_477998, 0x10, 0, 0);
    };
    // 0x41bb74: CD track from the config, then sub_41d670(app, 0xa, 0); jmp 0x41bba9 (ebx = 0 on every path here)
    const loc_41bb74 = () => {
        const r = sub_41ef50(esi.field_0xd450);         // 0x41bb74..0x41bb7a: lea ecx, [esi+0xd450]; call 0x41ef50
        sub_460a44(G.data_4a0e54, r);                   // 0x41bb7f..0x41bb85: push eax; mov ecx, 0x4a0e54; call 0x460a44
        sub_41d670(esi, 0xa, ebx);                      // 0x41bb8a..0x41bb8f: push ebx; push 0xa; mov ecx, esi; call 0x41d670
    };
    // 0x41b174: tail of the WM_TIMER handler; falls into 0x41b18a
    const loc_41b174 = () => {
        const c = esi.field_0xd884;                     // 0x41b174: mov ecx, [esi+0xd884]
        if (c) {                                        // 0x41b17a..0x41b17c: test ecx, ecx; je 0x41b183
            sub_447cb0(c);                              // 0x41b17e: call 0x447cb0
        }
        sub_41ea50(esi);                                // 0x41b183..0x41b185: mov ecx, esi; call 0x41ea50
        sub_4198a0(esi);                                // 0x41b18a..0x41b18c: mov ecx, esi; call 0x4198a0
    };
    // 0x41b349: push [esi+0x107d4]; mov ecx, 0x4a0e54; call 0x460a44; jmp 0x41bba9
    const loc_41b349 = () => {
        sub_460a44(G.data_4a0e54, esi.field_0x107d4);
    };
    // 0x41bcaf: apply +0x107d0 to every CSoundSlot of the array at +0xe8 (stride 0x108), until &this+0xd450
    const loc_41bcaf = () => {
        // 0x41bcaf..0x41bcc7: [ebp-0x110] = &esi[0x107d0]; ebx = &esi[0xe8]; [ebp-0x10c] = &esi[0xd450]
        let i = 0;                                      // ebx = element 0 of esi.field_0xe8
        for (;;) {
            // 0x41bccd..0x41bcd7: mov ecx, [ebp-0x110]; push [ecx]; mov ecx, ebx; call 0x4089a0
            sub_4089a0(esi.field_0xe8[i], esi.field_0x107d0);
            i = i + 1;                                  // 0x41bcdc: add ebx, 0x108
            // 0x41bce2..0x41bcea: mov ecx, [ebp-0x10c]; cmp ecx, ebx; jbe 0x41bba9 (0xd450 <= 0xe8 + i*0x108, unsigned)
            if (ule(0xd450, 0xe8 + Math.imul(i, 0x108))) {
                break;
            }
        }                                               // 0x41bcf0: jmp 0x41bccd
    };
    // 0x41bbfd..0x41bc7e (WM_KEYDOWN while +0x44 is set) and 0x41bb54..0x41bb6e (msg 0x4c8): new C408ea0 at +0x24
    // then 0x41bb74; on failure 0x41bc71 (PostMessageA WM_CLOSE) first.
    const newMenu408ea0 = () => {
        let p = sub_46a378(0x40);                       // push 0x40; call 0x46a378 (operator new)
        // test eax, eax; mov [ebp-0x120 / -0x114], eax; je
        if (p) {
            zeroInit(p, 'C408ea0');                     // decision X2: new memory is zero-filled
            p = sub_408ea0(p);                          // mov ecx, eax; call 0x408ea0; mov [ebp-0x120 / -0x114], eax
        }
        esi.field_0x24 = p;                             // mov ecx, [ebp-0x120 / -0x114]; mov [esi+0x24], ecx
        // test ecx, ecx; je 0x41bc71; push [esi]; call 0x408f60; test eax, eax; je/jne
        if (p && sub_408f60(p, esi.field_0x0) !== 0) {
            loc_41bb74();
            return;
        }
        // 0x41bc71..0x41bc78: push ebx; push ebx; push 0x10; push [ebp+8]; call [0x401fb8] PostMessageA
        PostMessageA(s0, 0x10, ebx, ebx);
        loc_41bb74();                                   // 0x41bc7e: jmp 0x41bb74
    };
    // 0x41be0a..0x41be53 (and 0x41c20c..0x41c244): new CStartNetScreen at +0x38; failure → 0x41be41
    const newScreen433db0 = () => {
        let p = sub_46a378(0x2dc);                      // 0x41be0a..0x41be17: push 0x2dc; call 0x46a378; mov ebx, eax
        if (p) {                                        // 0x41be19..0x41be1b: test ebx, ebx; je 0x41be26
            zeroInit(p, 'CStartNetScreen');             // decision X2: new memory is zero-filled
            p = sub_433db0(p);                          // 0x41be1d..0x41be24: mov ecx, ebx; call 0x433db0; mov ebx, eax
        }
        ebx = p;
        esi.field_0x38 = p;                             // 0x41be26: mov [esi+0x38], ebx
        // 0x41be2c..0x41be3b: test ebx; je 0x41be41; push [esi]; mov ecx, ebx; call 0x434340; test eax; jne 0x41bba9
        if (p && sub_434340(p, esi.field_0x0) !== 0) {
            return;
        }
        loc_41be41();                                   // 0x41be41..0x41be53
    };

    dflt: {
        // 0x41adc9..0x41ae69: mov eax, [ebp+0xc]; cmp/je chain on msg
        if (s1 === 0x1c) {                              // WM_ACTIVATEAPP → 0x41ae6e
            esi.field_0xc = edi;                        // 0x41ae6e: mov [esi+0xc], edi
            if (edi !== 0) {                            // 0x41ae71..0x41ae73: test edi, edi; jne 0x41bba9
                break dflt;
            }
            // 0x41ae79..0x41ae80: push ebx; mov ecx, [esi+4]; push ecx; mov ecx, [ecx]; call [ecx+0x7c]
            esi.field_0x4.vt7c(ebx);  // IDirectDrawSurface::SetPalette(0)
            break dflt;                                 // 0x41ae83: jmp 0x41bba9
        }
        if (s1 === 0x1) {                               // WM_CREATE → 0x41bba9
            break dflt;
        }
        if (s1 === 0x20) {                              // WM_SETCURSOR → 0x41ae88
            ebx = esi.field_0x20;                       // 0x41ae88: mov ebx, [esi+0x20]
            // 0x41ae8b..0x41ae90: cmp ebx, 3; ja 0x41ae97; jmp [4*ebx + 0x478da4]
            if (ugt(ebx, 3)) {
                SetCursor(esi.field_0x10);              // 0x41ae97..0x41ae9a: push [esi+0x10]; call [0x401fbc] SetCursor
                return 1;                               // 0x41aea0..0x41aeab: mov eax, 1; ret 0x10
            }
            switch (ebx) {                              // table 0x478da4 = [0x41ae97, 0x41bbc2, 0x41bbd0, 0x41bbde]
                case 0:
                    SetCursor(esi.field_0x10);          // 0x41ae97..0x41ae9a: push [esi+0x10]; call [0x401fbc]
                    break;
                case 1:
                    SetCursor(esi.field_0x14);          // 0x41bbc2..0x41bbc5: push [esi+0x14]; call [0x401fbc]
                    break;                              // 0x41bbcb: jmp 0x41aea0
                case 2:
                    SetCursor(esi.field_0x18);          // 0x41bbd0..0x41bbd3: push [esi+0x18]; call [0x401fbc]
                    break;                              // 0x41bbd9: jmp 0x41aea0
                case 3:
                    SetCursor(esi.field_0x1c);          // 0x41bbde..0x41bbe1: push [esi+0x1c]; call [0x401fbc]
                    break;                              // 0x41bbe7: jmp 0x41aea0
            }
            return 1;                                   // 0x41aea0..0x41aeab: mov eax, 1; ret 0x10
        }
        if (s1 === 0x113) {                             // WM_TIMER → 0x41aeae
            // 0x41aeae..0x41aeb9: lea ecx, [esi+0xd878]; cmp [ecx], ebx; mov [ebp-4], ecx; je 0x41af28
            if (esi.field_0xd878 !== ebx) {
                ebx = sub_408b87();                     // 0x41aebb..0x41aec0: call 0x408b87; mov ebx, eax
                // 0x41aec2..0x41aecd: push [esi+0xe894]; mov ecx, [ebp-4]; mov ecx, [ecx]; call 0x43abd0
                sub_43abd0(esi.field_0xd878, esi.field_0xe894);
                var_128 = (sub_408b87() - ebx) | 0;     // 0x41aed2..0x41aed9: call 0x408b87; sub eax, ebx; mov [ebp-0x128], eax
                const ecx_e8a8 = esi.field_0xe8a8;      // 0x41aedf..0x41aee5: mov ecx, [esi+0xe8a8]; push ecx
                // 0x41aee6..0x41aef3: mov ecx, [[ebp-4]]; call 0x414ba0; movsx eax, al; pop ecx
                eax = i8(sub_414ba0(esi.field_0xd878));
                if (ecx_e8a8 !== eax) {                 // 0x41aef4..0x41aef6: cmp ecx, eax; je 0x41af1c
                    var_130 = 1;                        // 0x41aef8..0x41aefd: mov ecx, 1; mov [ebp-0x130], ecx
                    esi.field_0xe8ac = (esi.field_0xe8ac + 1) | 0;   // 0x41af03: inc dword [esi+0xe8ac]
                    // 0x41af09..0x41af16: mov ecx, [[ebp-4]]; call 0x414ba0; movsx eax, al; mov [esi+0xe8a8], eax
                    esi.field_0xe8a8 = i8(sub_414ba0(esi.field_0xd878));
                }
                // 0x41af1c..0x41af22: mov ecx, [ebp-0x128]; add [esi+0xe8a0], ecx
                esi.field_0xe8a0 = (esi.field_0xe8a0 + var_128) | 0;
            }
            if (esi.field_0x64 !== 0) {                 // 0x41af28..0x41af2c: cmp dword [esi+0x64], 0; je 0x41af35
                sub_41d8f0(esi);                        // 0x41af2e..0x41af30: mov ecx, esi; call 0x41d8f0
            }
            if (esi.field_0xe0 !== 0) {                 // 0x41af35..0x41af3c: cmp dword [esi+0xe0], 0; je 0x41af45
                sub_41d700(esi);                        // 0x41af3e..0x41af40: mov ecx, esi; call 0x41d700
            }
            if (esi.field_0xd4 !== 0) {                 // 0x41af45..0x41af4c: cmp dword [esi+0xd4], 0; je 0x41af55
                sub_41c9c3(esi);                        // 0x41af4e..0x41af50: mov ecx, esi; call 0x41c9c3
            }
            const ecx_38 = esi.field_0x38;              // 0x41af55: mov ecx, [esi+0x38]
            if (ecx_38) {                               // 0x41af58..0x41af5a: test ecx, ecx; je 0x41af69
                sub_434700(ecx_38);                     // 0x41af5c: call 0x434700
                sub_4368a0(esi.field_0x38);             // 0x41af61..0x41af64: mov ecx, [esi+0x38]; call 0x4368a0
            }
            if (esi.field_0xc === 0) {                  // 0x41af69..0x41af6d: cmp dword [esi+0xc], 0; je 0x41b18a
                sub_4198a0(esi);                        // 0x41b18a..0x41b18c: mov ecx, esi; call 0x4198a0
                break dflt;                             // 0x41b191: jmp 0x41bba9
            }
            if (esi.field_0x48 !== 0) {                 // 0x41af73..0x41af77: cmp dword [esi+0x48], 0; je 0x41b0f8
                // 0x41af7d..0x41af97: cmp [esi+0xd880], 0; jne; mov ecx, [esi+0xd878]; test; je; call 0x414ba0;
                // test al, al; jle 0x41afa3 (signed)
                if (esi.field_0xd880 === 0) {
                    const w = esi.field_0xd878;
                    if (w) {
                        if (i8(sub_414ba0(w)) > 0) {
                            esi.field_0xd880 = 1;       // 0x41af99: mov dword [esi+0xd880], 1
                        }
                    }
                }
                if (esi.field_0x4c === 0) {             // 0x41afa3..0x41afa7: cmp dword [esi+0x4c], 0; je 0x41b174
                    loc_41b174();
                    break dflt;
                }
                // 0x41afad..0x41afd4: cmp [esi+0xd880], 0; je 0x41b0c0; mov ecx, [esi+0xd878]; call 0x43b340;
                // test eax, eax; jne 0x41b0c0; cmp [esi+0xd884], 0; jne 0x41b0c0
                if (esi.field_0xd880 !== 0 && sub_43b340(esi.field_0xd878) === 0 && esi.field_0xd884 === 0) {
                    ebx = sub_404c20(esi.field_0xd878); // 0x41afda..0x41afe5: mov ecx, [esi+0xd878]; call 0x404c20; mov ebx, eax
                    // 0x41afe7..0x41aff0: push 1; push 9; mov ecx, 0x4a0cc0; call 0x467000
                    const str = sub_467000(G.data_4a0cc0, 9, 1);
                    // 0x41aff5..0x41b002: push eax; lea ecx, [esi+0xd88c]; push ecx; call 0x469210 (strcpy); add esp, 8
                    // UNVERIFIED: original can overflow field_0xd88c here (unbounded strcpy, decision X8)
                    sub_469210(esi.field_0xd88c, str);
                    if (esi.field_0xe0 !== 0) {         // 0x41b005..0x41b00c: cmp dword [esi+0xe0], 0; je 0x41b019
                        sub_419d00(esi, 1);             // 0x41b00e..0x41b012: push 1; mov ecx, esi; call 0x419d00
                    } else {
                        sub_419d00(esi, 0);             // 0x41b019..0x41b01d: push 0; mov ecx, esi; call 0x419d00
                    }
                    let var_124 = sub_46a378(0x80);     // 0x41b022..0x41b031: push 0x80; call 0x46a378; mov [ebp-0x124], eax
                    if (var_124) {                      // 0x41b02f..0x41b037: test eax, eax; je 0x41b047
                        zeroInit(var_124, 'C43c7f0');   // decision X2: new memory is zero-filled
                        var_124 = sub_43c7f0(var_124, ebx);  // 0x41b039..0x41b041: push ebx; mov ecx, eax; call 0x43c7f0
                    }
                    esi.field_0x3c = var_124;           // 0x41b047..0x41b04d: mov ecx, [ebp-0x124]; mov [esi+0x3c], ecx
                    // 0x41b050..0x41b05d: test ecx, ecx; je 0x41b063; push [esi]; call 0x43c930; test eax, eax; jne 0x41b174
                    if (var_124 && sub_43c930(var_124, esi.field_0x0) !== 0) {
                        loc_41b174();
                        break dflt;
                    }
                    loc_41b063();
                    break dflt;                         // 0x41b072: jmp 0x41bba9
                }
                // 0x41b0c0
                ebx = sub_408b87();                     // 0x41b0c0..0x41b0c5: call 0x408b87; mov ebx, eax
                // 0x41b0c7..0x41b0d0: push [ebp-0x130]; mov ecx, [esi+0x4c]; call 0x410110
                sub_410110(esi.field_0x4c, var_130);
                var_128 = (sub_408b87() - ebx) | 0;     // 0x41b0d5..0x41b0dc: call 0x408b87; sub eax, ebx; mov [ebp-0x128], eax
                if (var_128 > 0) {                      // 0x41b0e2..0x41b0e4: test eax, eax; jle 0x41b174 (signed)
                    esi.field_0xe8a4 = (esi.field_0xe8a4 + var_128) | 0;  // 0x41b0ea: add [esi+0xe8a4], eax
                    esi.field_0xe8b0 = (esi.field_0xe8b0 + 1) | 0;        // 0x41b0f0: inc dword [esi+0xe8b0]
                }
                loc_41b174();                           // 0x41b0f6: jmp 0x41b174
                break dflt;
            }
            // 0x41b0f8: no game running — tick the menu screens
            let c = esi.field_0x40;                     // 0x41b0f8: mov ecx, [esi+0x40]
            if (c) {                                    // 0x41b0fb..0x41b0fd: test ecx, ecx; je 0x41b104
                sub_464ae0(c);                          // 0x41b0ff: call 0x464ae0
            }
            c = esi.field_0xe8b4;                       // 0x41b104: mov ecx, [esi+0xe8b4]
            if (c) {                                    // 0x41b10a..0x41b10c
                sub_45cab2(c);                          // 0x41b10e: call 0x45cab2
            }
            c = esi.field_0x24;                         // 0x41b113: mov ecx, [esi+0x24]
            if (c) {                                    // 0x41b116..0x41b118
                sub_4090d0(c);                          // 0x41b11a: call 0x4090d0
            }
            c = esi.field_0x28;                         // 0x41b11f: mov ecx, [esi+0x28]
            if (c) {                                    // 0x41b122..0x41b124
                sub_407573(c);                          // 0x41b126: call 0x407573
            }
            c = esi.field_0x2c;                         // 0x41b12b: mov ecx, [esi+0x2c]
            if (c) {                                    // 0x41b12e..0x41b130
                sub_4334b7(c);                          // 0x41b132: call 0x4334b7
            }
            c = esi.field_0x30;                         // 0x41b137: mov ecx, [esi+0x30]
            if (c) {                                    // 0x41b13a..0x41b13c
                sub_424c51(c);                          // 0x41b13e: call 0x424c51
            }
            c = esi.field_0x34;                         // 0x41b143: mov ecx, [esi+0x34]
            if (c) {                                    // 0x41b146..0x41b148
                sub_417c90(c);                          // 0x41b14a: call 0x417c90
            }
            c = esi.field_0x44;                         // 0x41b14f: mov ecx, [esi+0x44]
            if (c) {                                    // 0x41b152..0x41b154
                // 0x41b156: call 0x468210 — ecx = +0x44 is loaded but sub_468210 takes no params (_abi.json [])
                sub_468210();
            }
            if (esi.field_0x38 !== 0) {                 // 0x41b15b..0x41b15f: cmp dword [esi+0x38], 0; je 0x41b168
                sub_41e893(esi);                        // 0x41b161..0x41b163: mov ecx, esi; call 0x41e893
            }
            c = esi.field_0x3c;                         // 0x41b168: mov ecx, [esi+0x3c]
            if (c) {                                    // 0x41b16b..0x41b16d
                sub_43ccd0(c);                          // 0x41b16f: call 0x43ccd0
            }
            loc_41b174();
            break dflt;
        }
        if (s1 === 0x102 || s1 === 0x103) {             // WM_CHAR / WM_DEADCHAR → 0x41b196
            if (esi.field_0x1080c !== ebx) {            // 0x41b196..0x41b19c: cmp [esi+0x1080c], ebx; je 0x41b1a9
                edi = sub_468370(edi);                  // 0x41b19e..0x41b1a6: push edi; call 0x468370; mov edi, eax; add esp, 4
            }
            const c = esi.field_0xd874;                 // 0x41b1a9: mov ecx, [esi+0xd874]
            // 0x41b1af..0x41b1c3: test ecx, ecx; je 0x41b1c9; call 0x41ef90; test eax, eax; jne 0x41b1c9;
            // test byte [edi+0x49f45d], 0x20; je 0x41bbec
            // UNVERIFIED: for char codes outside the CRT ctype table the original reads past 0x49f45d (ported literally).
            if (c && sub_41ef90(c) === 0 && (ro_u8(0x49f45d + edi) & 0x20) === 0) {
                // 0x41bbec..0x41bbf8: push [ebp+0x14]; push edi; mov ecx, [esi+0xd874]; mov edx, [ecx]; call [edx+4]
                esi.field_0xd874.handleKey(edi, s3);
                break dflt;                             // 0x41bbfb: jmp 0x41bba9
            }
            // 0x41b1c9
            if (edi !== 0x9) {                          // 0x41b1c9..0x41b1cc: cmp edi, 9; jne 0x41bba9
                break dflt;
            }
            if (esi.field_0xd880 === ebx) {             // 0x41b1d2..0x41b1d8: cmp [esi+0xd880], ebx; je 0x41bba9
                break dflt;
            }
            if (esi.field_0x4c === ebx) {               // 0x41b1de..0x41b1e1: cmp [esi+0x4c], ebx; je 0x41bba9
                break dflt;
            }
            // 0x41b1e7..0x41b1f6: push 0x11 (VK_CONTROL); call [0x401fd8] GetKeyState; cwde; shr eax, 0x10;
            // test ax, ax; jne 0x41bba9
            if (((i16(GetKeyState(0x11)) >>> 16) & 0xffff) !== 0) {
                break dflt;
            }
            sub_414855(esi.field_0x4c);                 // 0x41b1fc..0x41b1ff: mov ecx, [esi+0x4c]; call 0x414855
            break dflt;                                 // 0x41b204: jmp 0x41bba9
        }
        if (s1 === 0x100) {                             // WM_KEYDOWN → 0x41b209
            if (esi.field_0x44 !== ebx) {               // 0x41b209..0x41b20c: cmp [esi+0x44], ebx; jne 0x41bbfd
                // 0x41bbfd..0x41bc07: lea ecx, [esi+0x44]; mov edx, [ecx]; test edx, edx; mov [ebp-0x14], ecx; je 0x41bc1d
                const edx = esi.field_0x44;
                if (edx) {
                    sub_4681f8(edx);                    // 0x41bc09..0x41bc0b: mov ecx, edx; call 0x4681f8
                    sub_46af0c(esi.field_0x44);         // 0x41bc10..0x41bc15: push [ecx]; call 0x46af0c (operator delete)
                }
                esi.field_0x44 = ebx;                   // 0x41bc1d..0x41bc20: mov ecx, [ebp-0x14]; mov [ecx], ebx
                sub_419c00(esi, 1, ebx, ebx);           // 0x41bc22..0x41bc28: push ebx; push ebx; push 1; mov ecx, esi; call 0x419c00
                sub_41a4f0(esi);                        // 0x41bc2d..0x41bc2f: mov ecx, esi; call 0x41a4f0
                newMenu408ea0();                        // 0x41bc34..0x41bc7e ([ebp-0x120])
                break dflt;
            }
            if (edi === 0xd) {                          // 0x41b212..0x41b215: cmp edi, 0xd (VK_RETURN); jne 0x41b23d
                let c = esi.field_0x4c;                 // 0x41b217: mov ecx, [esi+0x4c]
                if (c) {                                // 0x41b21a..0x41b21c
                    sub_40f2b7(c, ebx);                 // 0x41b21e..0x41b21f: push ebx; call 0x40f2b7
                }
                c = esi.field_0x38;                     // 0x41b224: mov ecx, [esi+0x38]
                if (c) {                                // 0x41b227..0x41b229
                    sub_434366(c);                      // 0x41b22b: call 0x434366
                }
                c = esi.field_0x3c;                     // 0x41b230: mov ecx, [esi+0x3c]
                if (c) {                                // 0x41b233..0x41b235
                    sub_43ca14(c, ebx);                 // 0x41b237..0x41b238: push ebx; call 0x43ca14
                }
            }
            // 0x41b23d..0x41b260: mov ecx, [esi+0xd874]; test; je 0x41b279; call 0x41ef90; test eax; jne 0x41b279;
            // test byte [edi+0x49f45d], 0x20; jne 0x41b262; test [ebp+0x14], 0x1000000; je 0x41b279
            // UNVERIFIED: for key codes outside the CRT ctype table the original reads past 0x49f45d (ported literally).
            const c874 = esi.field_0xd874;
            if (c874 && sub_41ef90(c874) === 0 &&
                ((ro_u8(0x49f45d + edi) & 0x20) !== 0 || (s3 & 0x1000000) !== 0)) {
                // 0x41b262..0x41b26e: push [ebp+0x14]; push edi; mov ecx, [esi+0xd874]; mov edx, [ecx]; call [edx+4]
                eax = esi.field_0xd874.handleKey(edi, s3);
                if (eax !== 0) {                        // 0x41b271..0x41b273: test eax, eax; jne 0x41bba9
                    break dflt;
                }
            }
            if ((s3 & 0x1000000) !== 0) {               // 0x41b279..0x41b280: test [ebp+0x14], 0x1000000 (extended key); je 0x41b374
                ebx = (edi - 0x21) | 0;                 // 0x41b286..0x41b288: mov ebx, edi; sub ebx, 0x21
                if (ugt(ebx, 7)) {                      // 0x41b28b..0x41b28e: cmp ebx, 7; ja 0x41bba9
                    break dflt;
                }
                // 0x41b294: jmp [4*ebx + 0x478db4]; table = [0x41b2f7 x4, 0x41b29b, 0x41b2b2, 0x41b2c9, 0x41b2e0]
                switch (ebx) {
                    case 4: {                           // 0x41b29b (VK_LEFT)
                        const c = esi.field_0x4c;       // 0x41b29b: mov ecx, [esi+0x4c]
                        if (c) {                        // 0x41b29e..0x41b2a0: test; je 0x41bba9
                            sub_413725(c, 3);           // 0x41b2a6..0x41b2a8: push 3; call 0x413725
                        }
                        break dflt;                     // 0x41b2ad: jmp 0x41bba9
                    }
                    case 5: {                           // 0x41b2b2 (VK_UP)
                        const c = esi.field_0x4c;       // 0x41b2b2: mov ecx, [esi+0x4c]
                        if (c) {                        // 0x41b2b5..0x41b2b7
                            sub_413725(c, 0);           // 0x41b2bd..0x41b2bf: push 0; call 0x413725
                        }
                        break dflt;                     // 0x41b2c4
                    }
                    case 6: {                           // 0x41b2c9 (VK_RIGHT)
                        const c = esi.field_0x4c;       // 0x41b2c9: mov ecx, [esi+0x4c]
                        if (c) {                        // 0x41b2cc..0x41b2ce
                            sub_413725(c, 1);           // 0x41b2d4..0x41b2d6: push 1; call 0x413725
                        }
                        break dflt;                     // 0x41b2db
                    }
                    case 7: {                           // 0x41b2e0 (VK_DOWN)
                        const c = esi.field_0x4c;       // 0x41b2e0: mov ecx, [esi+0x4c]
                        if (c) {                        // 0x41b2e3..0x41b2e5
                            sub_413725(c, 2);           // 0x41b2eb..0x41b2ed: push 2; call 0x413725
                        }
                        break dflt;                     // 0x41b2f2
                    }
                }
                // 0x41b2f7 (entries 0..3: VK_PRIOR, VK_NEXT, VK_END, VK_HOME)
                // 0x41b2f7..0x41b306: push 0x11 (VK_CONTROL); call [0x401fd8] GetKeyState; cwde; shr eax, 0x10;
                // test ax, ax; jne 0x41bc83
                if (((i16(GetKeyState(0x11)) >>> 16) & 0xffff) !== 0) {
                    ebx = (edi - 0x21) | 0;             // 0x41bc83..0x41bc85: mov ebx, edi; sub ebx, 0x21
                    if (!ugt(ebx, 3)) {                 // 0x41bc88..0x41bc8b: cmp ebx, 3; ja 0x41bcaf
                        // 0x41bc8d: jmp [4*ebx + 0x478de4]; table = [0x41bc94, 0x41c1c4, 0x41c1d8, 0x41bca5]
                        switch (ebx) {
                            case 0:                     // 0x41bc94
                                esi.field_0x107d0 = (esi.field_0x107d0 + 1) | 0;  // 0x41bc94: inc dword [esi+0x107d0]
                                // 0x41bc9a..0x41bca3: mov ecx, [esi+0x107d0]; cmp ecx, 0xf; jle 0x41bcaf (signed)
                                if (esi.field_0x107d0 > 0xf) {
                                    esi.field_0x107d0 = 0xf;   // 0x41bca5: mov dword [esi+0x107d0], 0xf
                                }
                                break;
                            case 1:                     // 0x41c1c4
                                esi.field_0x107d0 = (esi.field_0x107d0 - 1) | 0;  // 0x41c1c4: dec dword [esi+0x107d0]
                                // 0x41c1ca..0x41c1d2: mov ecx, [esi+0x107d0]; test ecx, ecx; jns 0x41bcaf
                                if (esi.field_0x107d0 < 0) {
                                    esi.field_0x107d0 = 0;     // 0x41c1d8: mov dword [esi+0x107d0], 0
                                }
                                break;                  // 0x41c1e2: jmp 0x41bcaf
                            case 2:                     // 0x41c1d8
                                esi.field_0x107d0 = 0;  // 0x41c1d8: mov dword [esi+0x107d0], 0
                                break;                  // 0x41c1e2: jmp 0x41bcaf
                            case 3:                     // 0x41bca5
                                esi.field_0x107d0 = 0xf;   // 0x41bca5: mov dword [esi+0x107d0], 0xf
                                break;
                        }
                    }
                    loc_41bcaf();
                    break dflt;
                }
                // 0x41b30c..0x41b31b: push 0x10 (VK_SHIFT); call [0x401fd8] GetKeyState; cwde; shr eax, 0x10;
                // test ax, ax; je 0x41b35e
                if (((i16(GetKeyState(0x10)) >>> 16) & 0xffff) !== 0) {
                    ebx = (edi - 0x21) | 0;             // 0x41b31d..0x41b31f: mov ebx, edi; sub ebx, 0x21
                    if (!ugt(ebx, 3)) {                 // 0x41b322..0x41b325: cmp ebx, 3; ja 0x41b349
                        // 0x41b327: jmp [4*ebx + 0x478dd4]; table = [0x41b32e, 0x41bcf2, 0x41bd06, 0x41b33f]
                        switch (ebx) {
                            case 0:                     // 0x41b32e
                                esi.field_0x107d4 = (esi.field_0x107d4 + 1) | 0;  // 0x41b32e: inc dword [esi+0x107d4]
                                // 0x41b334..0x41b33d: mov ecx, [esi+0x107d4]; cmp ecx, 0xf; jle 0x41b349 (signed)
                                if (esi.field_0x107d4 > 0xf) {
                                    esi.field_0x107d4 = 0xf;   // 0x41b33f: mov dword [esi+0x107d4], 0xf
                                }
                                break;
                            case 1:                     // 0x41bcf2
                                esi.field_0x107d4 = (esi.field_0x107d4 - 1) | 0;  // 0x41bcf2: dec dword [esi+0x107d4]
                                // 0x41bcf8..0x41bd00: mov ecx, [esi+0x107d4]; test ecx, ecx; jns 0x41b349
                                if (esi.field_0x107d4 < 0) {
                                    esi.field_0x107d4 = 0;     // 0x41bd06: mov dword [esi+0x107d4], 0
                                }
                                break;                  // 0x41bd10: jmp 0x41b349
                            case 2:                     // 0x41bd06
                                esi.field_0x107d4 = 0;  // 0x41bd06: mov dword [esi+0x107d4], 0
                                break;                  // 0x41bd10: jmp 0x41b349
                            case 3:                     // 0x41b33f
                                esi.field_0x107d4 = 0xf;   // 0x41b33f: mov dword [esi+0x107d4], 0xf
                                break;
                        }
                    }
                    loc_41b349();
                    break dflt;
                }
                // 0x41b35e
                const c4c = esi.field_0x4c;             // 0x41b35e: mov ecx, [esi+0x4c]
                if (c4c) {                              // 0x41b361..0x41b363: test; je 0x41bba9
                    sub_4138a6(c4c, edi);               // 0x41b369..0x41b36a: push edi; call 0x4138a6
                }
                break dflt;                             // 0x41b36f: jmp 0x41bba9
            }
            // 0x41b374: mov eax, edi; cmp/je chain on the virtual-key code
            if (edi === 0x1b) {                         // VK_ESCAPE → 0x41b3ee
                if (esi.field_0x24 !== ebx) {           // 0x41b3ee..0x41b3f1: cmp [esi+0x24], ebx; je 0x41b400
                    PostMessageA(s0, 0x10, ebx, ebx);   // 0x41b3f3..0x41b3fa: push ebx; push ebx; push 0x10; push [ebp+8]; call [0x401fb8]
                }
                let c = esi.field_0x4c;                 // 0x41b400: mov ecx, [esi+0x4c]
                if (c) {                                // 0x41b403..0x41b405
                    sub_40f2b7(c, 1);                   // 0x41b407..0x41b409: push 1; call 0x40f2b7
                }
                c = esi.field_0x3c;                     // 0x41b40e: mov ecx, [esi+0x3c]
                if (c) {                                // 0x41b411..0x41b413
                    sub_43ca14(c, 1);                   // 0x41b415..0x41b417: push 1; call 0x43ca14
                }
                c = esi.field_0x30;                     // 0x41b41c: mov ecx, [esi+0x30]
                if (c) {                                // 0x41b41f..0x41b421
                    sub_4249a0(c);                      // 0x41b423: call 0x4249a0
                }
                c = esi.field_0x34;                     // 0x41b428: mov ecx, [esi+0x34]
                if (c) {                                // 0x41b42b..0x41b42d
                    sub_417ae6(c);                      // 0x41b42f: call 0x417ae6
                }
                c = esi.field_0x38;                     // 0x41b434: mov ecx, [esi+0x38]
                if (c) {                                // 0x41b437..0x41b439: test; je 0x41bba9
                    sub_434420(c);                      // 0x41b43f: call 0x434420
                }
                break dflt;                             // 0x41b444: jmp 0x41bba9
            }
            if (edi >= 0x70 && edi <= 0x77) {           // VK_F1..VK_F8 → 0x41b449 .. 0x41b658 (eight identical blocks)
                // k = 0..7 is the immediate each block pushes (0x41b476 push 0, 0x41b4d3 push 1, 0x41b51a push 2,
                // 0x41b561 push 3, 0x41b5a8 push 4, 0x41b5ef push 5, 0x41b636 push 6, 0x41b67d push 7)
                const k = (edi - 0x70) | 0;
                if (esi.field_0x48 === ebx) {           // e.g. 0x41b449..0x41b44c: cmp [esi+0x48], ebx; je 0x41bba9
                    break dflt;
                }
                if (esi.field_0xd878 === ebx) {         // e.g. 0x41b452..0x41b458: cmp [esi+0xd878], ebx; je 0x41bba9
                    break dflt;
                }
                if (k === 0 && esi.field_0xe0 === ebx) {   // VK_F1 only: 0x41b45e..0x41b464: cmp [esi+0xe0], ebx; je 0x41b498
                    const c = esi.field_0x4c;           // 0x41b498: mov ecx, [esi+0x4c]
                    if (c) {                            // 0x41b49b..0x41b49d: test; je 0x41bba9
                        sub_414760(c, ebx);             // 0x41b4a3..0x41b4a4: push ebx; call 0x414760
                    }
                    break dflt;                         // 0x41b4a9: jmp 0x41bba9
                }
                ebx = sub_46a378(0x28);                 // e.g. 0x41b466..0x41b470: push 0x28; call 0x46a378; add esp, 4; mov ebx, eax
                if (ebx) {                              // e.g. 0x41b472..0x41b474: test ebx, ebx; je 0x41b487
                    zeroInit(ebx, 'CCommand_Id36');     // decision X2: new memory is zero-filled
                    // e.g. 0x41b476..0x41b485: push k; push [esi+0xd878]; mov ecx, ebx; call 0x447930; mov ebx, eax
                    ebx = sub_447930(ebx, esi.field_0xd878, k);
                }
                // e.g. 0x41b487..0x41b48e: push ebx; mov ecx, [esi+0xd878]; call 0x43b297
                sub_43b297(esi.field_0xd878, ebx);
                break dflt;                             // e.g. 0x41b493: jmp 0x41bba9
            }
            if (edi === 0x78 || edi === 0x7a || edi === 0x7b) {   // VK_F9 → 0x41b69f, VK_F11 → 0x41b6b6, VK_F12 → 0x41b6cd
                const c = esi.field_0x4c;               // 0x41b69f / 0x41b6b6 / 0x41b6cd: mov ecx, [esi+0x4c]
                if (c) {                                // test ecx, ecx; je 0x41bba9
                    // 0x41b6aa push 9 / 0x41b6c1 push 0xb / 0x41b6d8 push 0xc; call 0x410ae5
                    sub_410ae5(c, edi === 0x78 ? 0x9 : (edi === 0x7a ? 0xb : 0xc));
                }
                break dflt;                             // jmp 0x41bba9
            }
            if (edi === 0x91) {                         // VK_SCROLL → 0x41b6e4
                // 0x41b6e4: xor byte [esi+0x1080c], 1 (u8 overlap of the dword field, _layouts.json)
                esi.field_0x1080c = setByteN(esi.field_0x1080c, 0, byteN(esi.field_0x1080c, 0) ^ 1);
                break dflt;                             // 0x41b6eb: jmp 0x41bba9
            }
            // 0x41b6f0 (other keys)
            const c = esi.field_0x4c;                   // 0x41b6f0: mov ecx, [esi+0x4c]
            if (c) {                                    // 0x41b6f3..0x41b6f5: test; je 0x41bba9
                sub_410ec3(c, edi, s3);                 // 0x41b6fb..0x41b6ff: push [ebp+0x14]; push edi; call 0x410ec3
            }
            break dflt;                                 // 0x41b704: jmp 0x41bba9
        }
        if (s1 === 0x201) {                             // WM_LBUTTONDOWN → 0x41b709
            if (esi.field_0xd884 !== ebx) {             // 0x41b709..0x41b70f: cmp [esi+0xd884], ebx; jne 0x41bd15
                // 0x41bd15..0x41bd29: push [ebp+0x16]; push [ebp+0x14]; lea ecx, [esi+0xd884]; mov [ebp-0xa4], ecx;
                // mov ecx, [ecx]; call 0x448010
                var_12c = sub_448010(esi.field_0xd884, s3, s3hi);
                if (var_12c === 0) {                    // 0x41bd2e..0x41bd36: test eax, eax; mov [ebp-0x12c], eax; je 0x41bba9
                    break dflt;
                }
                const edx = esi.field_0xd884;           // 0x41bd3c..0x41bd42: mov ecx, [ebp-0xa4]; mov edx, [ecx]
                if (edx) {                              // 0x41bd44..0x41bd46: test edx, edx; je 0x41bd5f
                    sub_447bf4(edx);                    // 0x41bd48..0x41bd4a: mov ecx, edx; call 0x447bf4
                    sub_46af0c(esi.field_0xd884);       // 0x41bd4f..0x41bd57: push [ecx]; call 0x46af0c (operator delete)
                }
                esi.field_0xd884 = ebx;                 // 0x41bd5f..0x41bd65: mov ecx, [ebp-0xa4]; mov [ecx], ebx
                ebx = (esi.field_0xd888 - 1) | 0;       // 0x41bd67..0x41bd6d: mov ebx, [esi+0xd888]; sub ebx, 1
                if (ugt(ebx, 0xb)) {                    // 0x41bd70..0x41bd73: cmp ebx, 0xb; ja 0x41bba9
                    break dflt;
                }
                // 0x41bd79: jmp [4*ebx + 0x478df4]; table = [0x41bd80, 0x41bdf0, 0x41c1e7, 0x41be41, 0x41be58,
                // 0x41bf1c, 0x41bf7c, 0x41c046, 0x41bba9, 0x41bba9, 0x41bba9, 0x41c131]
                switch (ebx) {
                    case 0: {                           // 0x41bd80
                        sub_419c00(esi, 1, 0, 0);       // 0x41bd80..0x41bd88: push 0; push 0; push 1; mov ecx, esi; call 0x419c00
                        // 0x41bd8d..0x41bd97: lea ecx, [esi+0x38]; mov edx, [ecx]; test edx, edx; mov [ebp-0x6c], ecx; je 0x41bdad
                        const e38 = esi.field_0x38;
                        if (e38) {
                            sub_434260(e38);            // 0x41bd99..0x41bd9b: mov ecx, edx; call 0x434260
                            sub_46af0c(esi.field_0x38); // 0x41bda0..0x41bda5: push [ecx]; call 0x46af0c (operator delete)
                        }
                        esi.field_0x38 = 0;             // 0x41bdad..0x41bdb0: mov ecx, [ebp-0x6c]; mov dword [ecx], 0
                        ebx = sub_46a378(0x40);         // 0x41bdb6..0x41bdc0: push 0x40; call 0x46a378; mov ebx, eax
                        if (ebx) {                      // 0x41bdc2..0x41bdc4: test ebx, ebx; je 0x41bdcf
                            zeroInit(ebx, 'C408ea0');   // decision X2: new memory is zero-filled
                            ebx = sub_408ea0(ebx);      // 0x41bdc6..0x41bdcd: mov ecx, ebx; call 0x408ea0; mov ebx, eax
                        }
                        esi.field_0x24 = ebx;           // 0x41bdcf: mov [esi+0x24], ebx
                        // 0x41bdd2..0x41bdeb: test ebx; je 0x41b063; push [esi]; mov ecx, ebx; call 0x408f60;
                        // test eax; jne 0x41bba9; jmp 0x41b063
                        if (ebx && sub_408f60(ebx, esi.field_0x0) !== 0) {
                            break dflt;
                        }
                        loc_41b063();
                        break dflt;
                    }
                    case 1:                             // 0x41bdf0
                        // 0x41bdf0..0x41bdfb: push 0; mov ecx, esi; call 0x419d00; test eax, eax; jne 0x41b063
                        if (sub_419d00(esi, 0) !== 0) {
                            loc_41b063();
                            break dflt;
                        }
                        // 0x41be01..0x41be05: push 1; push 1; call 0x408be2 (cdecl; add esp, 8 at 0x41be29)
                        sub_408be2(1, 1);
                        newScreen433db0();
                        break dflt;
                    case 2:                             // 0x41c1e7
                        // 0x41c1e7..0x41c1f2: push 0; mov ecx, esi; call 0x419d00; test eax, eax; jne 0x41be41
                        if (sub_419d00(esi, 0) !== 0) {
                            loc_41be41();
                            break dflt;
                        }
                        esi.field_0xd4 = 0;             // 0x41c1f8: mov dword [esi+0xd4], 0
                        esi.field_0xd8 = 0;             // 0x41c202: mov dword [esi+0xd8], 0
                        newScreen433db0();              // 0x41c20c..0x41c244 (same shape as 0x41be0a..0x41be3b)
                        break dflt;
                    case 3:                             // 0x41be41
                        loc_41be41();
                        break dflt;
                    case 4: {                           // 0x41be58
                        if (var_12c !== 1) {            // 0x41be58..0x41be5f: cmp dword [ebp-0x12c], 1; jne 0x41bba9
                            break dflt;
                        }
                        if (esi.field_0xe0 !== 0) {     // 0x41be65..0x41be6c: cmp dword [esi+0xe0], 0; je 0x41bed9
                            ebx = sub_46a378(0x10c);    // 0x41be6e..0x41be7b: push 0x10c; call 0x46a378; mov ebx, eax
                            if (ebx) {                  // 0x41be7d..0x41be7f: test ebx, ebx; je 0x41be8a
                                zeroInit(ebx, 'CPacket');   // decision X2: new memory is zero-filled
                                ebx = sub_442b70(ebx);  // 0x41be81..0x41be88: mov ecx, ebx; call 0x442b70; mov ebx, eax
                            }
                            if (ebx) {                  // 0x41be8a..0x41be8c: test ebx, ebx; je 0x41bed9
                                // 0x41be8e..0x41be99: push 0; push 2; push 9; mov ecx, 0x4a0cc0; call 0x467000 —
                                // sub_467000 pops 2 slots (9, 2); the push 0 @0x41be8e stays as s2 of sub_442d60
                                // (stack sharing, _abi.md §8 row sub_41adb0 0x41bead).
                                const str = sub_467000(G.data_4a0cc0, 9, 2);
                                // 0x41be9e..0x41bea5: push eax; lea ecx, [esi+0xd450]; call 0x414e20
                                const r = sub_414e20(esi.field_0xd450);
                                // 0x41beaa..0x41bead: push eax; mov ecx, ebx; call 0x442d60 (pushes 0x41be8e, 0x41be9e, 0x41beaa)
                                sub_442d60(ebx, r, str, 0);
                                // 0x41beb2..0x41bebb: push ebx; mov ecx, [esi+0xe0]; mov edx, [ecx]; call [edx+0x28]
                                eax = esi.field_0xe0.vt28(ebx);
                                // 0x41bebe..0x41bec4: test eax, eax; jne 0x41bece; test ebx, ebx; je 0x41bece
                                if (eax === 0 && ebx) {
                                    ebx.vt0(1);    // 0x41bec6..0x41becc: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx] (deleting dtor)
                                }
                                Sleep(0x3e8);           // 0x41bece..0x41bed3: push 0x3e8; call [0x401f14] Sleep
                            }
                        }
                        // 0x41bed9
                        sub_419d00(esi, 0);             // 0x41bed9..0x41bedd: push 0; mov ecx, esi; call 0x419d00
                        ebx = sub_46a378(0x40);         // 0x41bee2..0x41beec: push 0x40; call 0x46a378; mov ebx, eax
                        if (ebx) {                      // 0x41beee..0x41bef0: test ebx, ebx; je 0x41befb
                            zeroInit(ebx, 'C408ea0');   // decision X2: new memory is zero-filled
                            ebx = sub_408ea0(ebx);      // 0x41bef2..0x41bef9: mov ecx, ebx; call 0x408ea0; mov ebx, eax
                        }
                        esi.field_0x24 = ebx;           // 0x41befb: mov [esi+0x24], ebx
                        // 0x41befe..0x41bf17: test ebx; je 0x41b063; push [esi]; mov ecx, ebx; call 0x408f60;
                        // test eax; jne 0x41bba9; jmp 0x41b063
                        if (ebx && sub_408f60(ebx, esi.field_0x0) !== 0) {
                            break dflt;
                        }
                        loc_41b063();
                        break dflt;
                    }
                    case 5: {                           // 0x41bf1c
                        ebx = sub_404c20(esi.field_0xd878);  // 0x41bf1c..0x41bf27: mov ecx, [esi+0xd878]; call 0x404c20; mov ebx, eax
                        sub_419d00(esi, 1);             // 0x41bf29..0x41bf2d: push 1; mov ecx, esi; call 0x419d00
                        let var_11c = sub_46a378(0x80); // 0x41bf32..0x41bf41: push 0x80; call 0x46a378; mov [ebp-0x11c], eax
                        if (var_11c) {                  // 0x41bf3f..0x41bf47: test eax, eax; je 0x41bf57
                            zeroInit(var_11c, 'C43c7f0');   // decision X2: new memory is zero-filled
                            var_11c = sub_43c7f0(var_11c, ebx);  // 0x41bf49..0x41bf51: push ebx; mov ecx, eax; call 0x43c7f0
                        }
                        esi.field_0x3c = var_11c;       // 0x41bf57..0x41bf5d: mov ecx, [ebp-0x11c]; mov [esi+0x3c], ecx
                        // 0x41bf60..0x41bf77: test ecx; je 0x41b063; push [esi]; call 0x43c930; test eax;
                        // jne 0x41bba9; jmp 0x41b063
                        if (var_11c && sub_43c930(var_11c, esi.field_0x0) !== 0) {
                            break dflt;
                        }
                        loc_41b063();
                        break dflt;
                    }
                    case 6: {                           // 0x41bf7c
                        // 0x41bf7c..0x41bf87: push 0; mov ecx, esi; call 0x419d00; test eax, eax; jne 0x41b063
                        if (sub_419d00(esi, 0) !== 0) {
                            loc_41b063();
                            break dflt;
                        }
                        // 0x41bf8d..0x41bf9a: lea ecx, [esi+0x38]; mov edx, [ecx]; test edx, edx; mov [ebp-0x94], ecx; je 0x41c00c
                        let edx = esi.field_0x38;
                        if (edx) {
                            if (edx) {                  // 0x41bf9c..0x41bf9e: test edx, edx; je 0x41bfb7 (redundant re-test)
                                sub_434260(edx);        // 0x41bfa0..0x41bfa2: mov ecx, edx; call 0x434260
                                sub_46af0c(esi.field_0x38);  // 0x41bfa7..0x41bfaf: push [ecx]; call 0x46af0c (operator delete)
                            }
                            esi.field_0x38 = 0;         // 0x41bfb7..0x41bfbf: xor ecx, ecx; mov edx, [ebp-0x94]; mov [edx], ecx
                            // 0x41bfc1..0x41bfd4: lea edx, [esi+0x64]; mov eax, [edx]; test eax, eax; mov [ebp-0x8c], eax;
                            // mov [ebp-0x88], edx; je 0x41c00c
                            const var_8c = esi.field_0x64;
                            if (var_8c) {
                                sub_441e32(var_8c);     // 0x41bfd6..0x41bfd8: mov ecx, eax; call 0x441e32
                                edx = esi.field_0x64;   // 0x41bfdd..0x41bfe3: mov ecx, [ebp-0x88]; mov edx, [ecx]
                                if (edx) {              // 0x41bfe5..0x41bfe7: test edx, edx; je 0x41c000
                                    sub_4400f6(edx);    // 0x41bfe9..0x41bfeb: mov ecx, edx; call 0x4400f6
                                    sub_46af0c(esi.field_0x64);  // 0x41bff0..0x41bff8: push [ecx]; call 0x46af0c (operator delete)
                                }
                                esi.field_0x64 = 0;     // 0x41c000..0x41c006: mov ecx, [ebp-0x88]; mov dword [ecx], 0
                            }
                        }
                        // 0x41c00c
                        ebx = sub_46a378(0x40);         // 0x41c00c..0x41c016: push 0x40; call 0x46a378; mov ebx, eax
                        if (ebx) {                      // 0x41c018..0x41c01a: test ebx, ebx; je 0x41c025
                            zeroInit(ebx, 'C408ea0');   // decision X2: new memory is zero-filled
                            ebx = sub_408ea0(ebx);      // 0x41c01c..0x41c023: mov ecx, ebx; call 0x408ea0; mov ebx, eax
                        }
                        esi.field_0x24 = ebx;           // 0x41c025: mov [esi+0x24], ebx
                        // 0x41c028..0x41c041: test ebx; je 0x41b063; push [esi]; mov ecx, ebx; call 0x408f60;
                        // test eax; jne 0x41bba9; jmp 0x41b063
                        if (ebx && sub_408f60(ebx, esi.field_0x0) !== 0) {
                            break dflt;
                        }
                        loc_41b063();
                        break dflt;
                    }
                    case 7: {                           // 0x41c046
                        // 0x41c046..0x41c051: mov ecx, 1; cmp [ebp-0x12c], ecx; jne 0x41bba9
                        if (var_12c !== 1) {
                            break dflt;
                        }
                        // 0x41c057..0x41c062: push 0; mov ecx, esi; call 0x419d00; test eax, eax; jne 0x41b063
                        if (sub_419d00(esi, 0) !== 0) {
                            loc_41b063();
                            break dflt;
                        }
                        // 0x41c068..0x41c073: push 0; push 0x43; push 9; mov ecx, 0x4a0cc0; call 0x467000 —
                        // sub_467000 pops 2 slots (9, 0x43); the push 0 @0x41c068 stays as s2 of sub_419c00
                        // (stack sharing, _abi.md §8 row sub_41adb0 0x41c07d).
                        const str = sub_467000(G.data_4a0cc0, 9, 0x43);
                        // 0x41c078..0x41c07d: push eax; push 1; mov ecx, esi; call 0x419c00 (pushes 0x41c068, 0x41c078, 0x41c079)
                        sub_419c00(esi, 1, str, 0);
                        ebx = sub_46a378(0x50c);        // 0x41c082..0x41c08f: push 0x50c; call 0x46a378; mov ebx, eax
                        if (ebx) {                      // 0x41c091..0x41c093: test ebx, ebx; je 0x41c0a4
                            zeroInit(ebx, 'CWorld');    // decision X2: new memory is zero-filled
                            // 0x41c095..0x41c0a2: push 0; push 0; push 1; mov ecx, ebx; call 0x43a5a7; mov ebx, eax
                            ebx = sub_43a5a7(ebx, 1, 0, 0);
                        }
                        esi.field_0xd878 = ebx;         // 0x41c0a4: mov [esi+0xd878], ebx
                        if (!ebx) {                     // 0x41c0aa..0x41c0ac: test ebx, ebx; je 0x41b077
                            // 0x41b077..0x41b07e: push 1; push 0x478d24 ("Game world creation failed!"); call 0x437280
                            sub_437280(0x478d24, 1);
                            // 0x41b083..0x41b08c: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8] PostMessageA;
                            // 0x41b092: add esp, 8 (pops sub_437280's 2 args)
                            PostMessageA(s0, 0x10, 0, 0);
                            break dflt;                 // 0x41b095: jmp 0x41bba9
                        }
                        // 0x41c0b2..0x41c0ba: push esi; push 0x4192f5 (code pointer); mov ecx, ebx; call 0x43af34
                        sub_43af34(ebx, 0x4192f5, esi);
                        esi.field_0xd87c = 1;           // 0x41c0bf: mov dword [esi+0xd87c], 1
                        sub_4449b0(esi.field_0x10824);  // 0x41c0c9..0x41c0cf: lea ecx, [esi+0x10824]; call 0x4449b0
                        if (G.data_4a0e74 === 0xa) {    // 0x41c0d4..0x41c0db: cmp dword [0x4a0e74], 0xa; jne 0x41c0fa
                            // 0x41c0dd..0x41c0f2: push 0x4a0e78; push [0x4a0e74]; mov ecx, [esi+0xd878]; mov edx, [ecx];
                            // call [edx] (CWorld vtable 0x48d2f0 slot 0x0 = sub_43c2b1); mov [ebp-0x12c], eax
                            // `push 0x4a0e78` is the ADDRESS of the char[0x100] map-path buffer (_globals.md 0x4a0e78),
                            // so the buffer object G.data_4a0e78 itself is passed (not a value read from it).
                            var_12c = esi.field_0xd878.loadEpisode(G.data_4a0e74, G.data_4a0e78);
                        } else {
                            // 0x41c0fa..0x41c10c: push 0; push [0x4a0e74]; mov ecx, [esi+0xd878]; mov edx, [ecx];
                            // call [edx]; mov [ebp-0x12c], eax
                            var_12c = esi.field_0xd878.loadEpisode(G.data_4a0e74, 0);
                        }
                        if (var_12c === 0) {            // 0x41c112..0x41c119: cmp dword [ebp-0x12c], 0; je 0x41b09a
                            // 0x41b09a..0x41b0a4: push 0x8b0; push 0x478d40 ("Episode initialization failed!"); call 0x437280
                            sub_437280(0x478d40, 0x8b0);
                            // 0x41b0a9..0x41b0b2: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8] PostMessageA;
                            // 0x41b0b8: add esp, 8
                            PostMessageA(s0, 0x10, 0, 0);
                            break dflt;                 // 0x41b0bb: jmp 0x41bba9
                        }
                        sub_419c00(esi, 0, 0, 0);       // 0x41c11f..0x41c127: push 0; push 0; push 0; mov ecx, esi; call 0x419c00
                        break dflt;                     // 0x41c12c: jmp 0x41bba9
                    }
                    case 8:
                    case 9:
                    case 10:                            // 0x41bba9
                        break dflt;
                    case 11: {                          // 0x41c131
                        sub_404c20(esi.field_0xd878);   // 0x41c131..0x41c137: mov ecx, [esi+0xd878]; call 0x404c20 (result unused)
                        sub_419d00(esi, 1);             // 0x41c13c..0x41c140: push 1; mov ecx, esi; call 0x419d00
                        sub_41a4d0(esi);                // 0x41c145..0x41c147: mov ecx, esi; call 0x41a4d0
                        Sleep(0x3e8);                   // 0x41c14c..0x41c151: push 0x3e8; call [0x401f14] Sleep
                        ebx = sub_46a378(0x8);          // 0x41c157..0x41c161: push 8; call 0x46a378; mov ebx, eax
                        if (ebx) {                      // 0x41c163..0x41c165: test ebx, ebx; je 0x41c175
                            zeroInit(ebx, 'C4681e0');   // decision X2: new memory is zero-filled
                            // 0x41c167..0x41c173: push 0x478d5f ("Final.avi"); mov ecx, ebx; call 0x4681e0; mov ebx, eax
                            ebx = sub_4681e0(ebx, 0x478d5f);
                        }
                        esi.field_0x44 = ebx;           // 0x41c175: mov [esi+0x44], ebx
                        if (ebx) {                      // 0x41c178..0x41c17a: test ebx, ebx; je 0x41c197
                            // 0x41c17c..0x41c18a: push [0x4e49d0]; push [0x477998]; mov ecx, ebx; call 0x468215
                            if (sub_468215(ebx, G.data_477998, G.data_4e49d0) !== 0) {   // 0x41c18f..0x41c191: test eax; jne 0x41bba9
                                break dflt;
                            }
                        }
                        // 0x41c197..0x41c1a6: push 0x8c0; push 0x478d69 ("Out of memory while allocation memory to
                        // video display!"); call 0x437280; add esp, 8
                        sub_437280(0x478d69, 0x8c0);
                        break dflt;                     // 0x41c1a9: jmp 0x41bba9
                    }
                }
                break dflt;
            }
            if (esi.field_0x48 !== ebx) {               // 0x41b715..0x41b718: cmp [esi+0x48], ebx; je 0x41b738
                if (esi.field_0x4c === ebx) {           // 0x41b71a..0x41b71d: cmp [esi+0x4c], ebx; je 0x41bba9
                    break dflt;
                }
                // 0x41b723..0x41b72e: push [ebp+0x16]; push [ebp+0x14]; push [ebp+8]; mov ecx, esi; call 0x41ab30
                sub_41ab30(esi, s0, s3, s3hi);
                break dflt;                             // 0x41b733: jmp 0x41bba9
            }
            // 0x41b738..0x41b745: lea ecx, [esi+0x44]; mov edx, [ecx]; test edx, edx; mov [ebp-0xb4], ecx; je 0x41b7eb
            const edx44 = esi.field_0x44;
            if (edx44) {
                if (edx44) {                            // 0x41b74b..0x41b74d: test edx, edx; je 0x41b766 (redundant re-test)
                    sub_4681f8(edx44);                  // 0x41b74f..0x41b751: mov ecx, edx; call 0x4681f8
                    sub_46af0c(esi.field_0x44);         // 0x41b756..0x41b75e: push [ecx]; call 0x46af0c (operator delete)
                }
                esi.field_0x44 = ebx;                   // 0x41b766..0x41b76c: mov ecx, [ebp-0xb4]; mov [ecx], ebx
                sub_41a4f0(esi);                        // 0x41b76e..0x41b770: mov ecx, esi; call 0x41a4f0
                ebx = (ebx + 1) | 0;                    // 0x41b775: inc ebx (ebx = 1 from here on)
                sub_419c00(esi, ebx, 0, 0);             // 0x41b776..0x41b77d: push 0; push 0; push ebx; mov ecx, esi; call 0x419c00
                let var_118 = sub_46a378(0x40);         // 0x41b782..0x41b78e: push 0x40; call 0x46a378; mov [ebp-0x118], eax
                if (var_118) {                          // 0x41b78c..0x41b794: test eax, eax; je 0x41b7a3
                    zeroInit(var_118, 'C408ea0');       // decision X2: new memory is zero-filled
                    var_118 = sub_408ea0(var_118);      // 0x41b796..0x41b79d: mov ecx, eax; call 0x408ea0; mov [ebp-0x118], eax
                }
                esi.field_0x24 = var_118;               // 0x41b7a3..0x41b7a9: mov ecx, [ebp-0x118]; mov [esi+0x24], ecx
                // 0x41b7ac..0x41b7b9: test ecx; je 0x41b7bb; push [esi]; call 0x408f60; test eax; jne 0x41b7ca
                if (!(var_118 && sub_408f60(var_118, esi.field_0x0) !== 0)) {
                    PostMessageA(s0, 0x10, 0, 0);       // 0x41b7bb..0x41b7c4: push 0; push 0; push 0x10; push [ebp+8]; call [0x401fb8]
                }
                const r = sub_41ef50(esi.field_0xd450); // 0x41b7ca..0x41b7d0: lea ecx, [esi+0xd450]; call 0x41ef50
                sub_460a44(G.data_4a0e54, r);           // 0x41b7d5..0x41b7db: push eax; mov ecx, 0x4a0e54; call 0x460a44
                sub_41d670(esi, 0xa, 0);                // 0x41b7e0..0x41b7e6: push 0; push 0xa; mov ecx, esi; call 0x41d670
            }
            // 0x41b7eb: offer the click to the open screen; ebx = "handled" (1 already after the movie branch above)
            if (esi.field_0xe8b4 !== 0) {               // 0x41b7eb..0x41b7f2: cmp dword [esi+0xe8b4], 0; je 0x41b809 (no ebx test)
                ebx = 1;                                // 0x41b7f4: mov ebx, 1
                sub_41d170(esi, s0, s3, s3hi);          // 0x41b7f9..0x41b804: push [ebp+0x16]; push [ebp+0x14]; push [ebp+8]; call 0x41d170
            }
            if (esi.field_0x40 !== 0 && ebx === 0) {    // 0x41b809..0x41b811: cmp dword [esi+0x40], 0; je; test ebx, ebx; jne 0x41b828
                ebx = 1;                                // 0x41b813: mov ebx, 1
                sub_41e590(esi, s0, s3, s3hi);          // 0x41b818..0x41b823: call 0x41e590
            }
            if (esi.field_0x24 !== 0 && ebx === 0) {    // 0x41b828..0x41b830: cmp dword [esi+0x24], 0; je; test ebx, ebx; jne 0x41b847
                ebx = 1;                                // 0x41b832: mov ebx, 1
                sub_41a7d6(esi, s0, s3, s3hi);          // 0x41b837..0x41b842: call 0x41a7d6
            }
            if (esi.field_0x28 !== 0 && ebx === 0) {    // 0x41b847..0x41b84f: cmp dword [esi+0x28], 0; je; test ebx, ebx; jne 0x41b866
                ebx = 1;                                // 0x41b851: mov ebx, 1
                sub_4199f0(esi, s0, s3, s3hi);          // 0x41b856..0x41b861: call 0x4199f0
            }
            if (esi.field_0x2c !== 0 && ebx === 0) {    // 0x41b866..0x41b86e: cmp dword [esi+0x2c], 0; je; test ebx, ebx; jne 0x41b885
                ebx = 1;                                // 0x41b870: mov ebx, 1
                sub_41e790(esi, s0, s3, s3hi);          // 0x41b875..0x41b880: call 0x41e790
            }
            if (esi.field_0x30 !== 0 && ebx === 0) {    // 0x41b885..0x41b88d: cmp dword [esi+0x30], 0; je; test ebx, ebx; jne 0x41b8a4
                ebx = 1;                                // 0x41b88f: mov ebx, 1
                sub_41d5c0(esi, s0, s3, s3hi);          // 0x41b894..0x41b89f: call 0x41d5c0
            }
            if (esi.field_0x34 !== 0 && ebx === 0) {    // 0x41b8a4..0x41b8ac: cmp dword [esi+0x34], 0; je; test ebx, ebx; jne 0x41b8c3
                ebx = 1;                                // 0x41b8ae: mov ebx, 1
                sub_41c951(esi, s0, s3, s3hi);          // 0x41b8b3..0x41b8be: call 0x41c951
            }
            const c38 = esi.field_0x38;                 // 0x41b8c3: mov ecx, [esi+0x38]
            if (c38 && ebx === 0) {                     // 0x41b8c6..0x41b8cc: test ecx, ecx; je; test ebx, ebx; jne 0x41b8de
                ebx = 1;                                // 0x41b8ce: mov ebx, 1
                sub_435f75(c38, s3, s3hi);              // 0x41b8d3..0x41b8d9: push [ebp+0x16]; push [ebp+0x14]; call 0x435f75
            }
            // 0x41b8de..0x41b8ea: cmp dword [esi+0x3c], 0; je 0x41bba9; test ebx, ebx; jne 0x41bba9
            if (esi.field_0x3c !== 0 && ebx === 0) {
                sub_41abb0(esi, s0, s3, s3hi);          // 0x41b8f0..0x41b8fb: push [ebp+0x16]; push [ebp+0x14]; push [ebp+8]; call 0x41abb0
            }
            break dflt;                                 // 0x41b900: jmp 0x41bba9
        }
        if (s1 === 0x202) {                             // WM_LBUTTONUP → 0x41b905
            if (esi.field_0xd884 !== ebx) {             // 0x41b905..0x41b90b: cmp [esi+0xd884], ebx; jne 0x41bba9
                break dflt;
            }
            if (esi.field_0x48 !== ebx) {               // 0x41b911..0x41b914: cmp [esi+0x48], ebx; je 0x41b932
                const c = esi.field_0x4c;               // 0x41b916: mov ecx, [esi+0x4c]
                if (c) {                                // 0x41b919..0x41b91b: test; je 0x41bba9
                    // 0x41b921..0x41b928: push edi; push [ebp+0x16]; push [ebp+0x14]; call 0x413350
                    sub_413350(c, s3, s3hi, edi);
                }
                break dflt;                             // 0x41b92d: jmp 0x41bba9
            }
            let c = esi.field_0x40;                     // 0x41b932: mov ecx, [esi+0x40]
            if (c) {                                    // 0x41b935..0x41b937
                sub_465018(c, s3, s3hi);                // 0x41b939..0x41b93f: push [ebp+0x16]; push [ebp+0x14]; call 0x465018
            }
            c = esi.field_0x2c;                         // 0x41b944: mov ecx, [esi+0x2c]
            if (c) {                                    // 0x41b947..0x41b949
                sub_433986(c, s3, s3hi);                // 0x41b94b..0x41b951: call 0x433986
            }
            c = esi.field_0x30;                         // 0x41b956: mov ecx, [esi+0x30]
            if (c) {                                    // 0x41b959..0x41b95b
                sub_4260b8(c, s3, s3hi);                // 0x41b95d..0x41b963: call 0x4260b8
            }
            c = esi.field_0x34;                         // 0x41b968: mov ecx, [esi+0x34]
            if (c) {                                    // 0x41b96b..0x41b96d
                sub_418741(c, s3, s3hi);                // 0x41b96f..0x41b975: call 0x418741
            }
            c = esi.field_0x38;                         // 0x41b97a: mov ecx, [esi+0x38]
            if (c) {                                    // 0x41b97d..0x41b97f: test; je 0x41bba9
                sub_436502(c, s3, s3hi);                // 0x41b985..0x41b98b: call 0x436502
            }
            break dflt;                                 // 0x41b990: jmp 0x41bba9
        }
        if (s1 === 0x204) {                             // WM_RBUTTONDOWN → 0x41b995
            if (esi.field_0xd884 !== ebx) {             // 0x41b995..0x41b99b: cmp [esi+0xd884], ebx; jne 0x41bba9
                break dflt;
            }
            if (esi.field_0x48 === ebx) {               // 0x41b9a1..0x41b9a4: cmp [esi+0x48], ebx; je 0x41bba9
                break dflt;
            }
            const c = esi.field_0x4c;                   // 0x41b9aa: mov ecx, [esi+0x4c]
            if (c) {                                    // 0x41b9ad..0x41b9af: test; je 0x41bba9
                sub_413ea2(c, s3, s3hi);                // 0x41b9b5..0x41b9bb: push [ebp+0x16]; push [ebp+0x14]; call 0x413ea2
            }
            break dflt;                                 // 0x41b9c0: jmp 0x41bba9
        }
        if (s1 === 0x200) {                             // WM_MOUSEMOVE → 0x41b9c5
            if (esi.field_0xd884 !== ebx) {             // 0x41b9c5..0x41b9cb: cmp [esi+0xd884], ebx; jne 0x41c1ae
                // 0x41c1ae..0x41c1ba: push [ebp+0x16]; push [ebp+0x14]; mov ecx, [esi+0xd884]; call 0x4480c1
                sub_4480c1(esi.field_0xd884, s3, s3hi);
                break dflt;                             // 0x41c1bf: jmp 0x41bba9
            }
            if (esi.field_0x48 !== ebx) {               // 0x41b9d1..0x41b9d4: cmp [esi+0x48], ebx; je 0x41b9f1
                const c = esi.field_0x4c;               // 0x41b9d6: mov ecx, [esi+0x4c]
                if (c) {                                // 0x41b9d9..0x41b9db: test; je 0x41bba9
                    sub_413a04(c, s3, s3hi);            // 0x41b9e1..0x41b9e7: push [ebp+0x16]; push [ebp+0x14]; call 0x413a04
                }
                break dflt;                             // 0x41b9ec: jmp 0x41bba9
            }
            let c = esi.field_0x40;                     // 0x41b9f1: mov ecx, [esi+0x40]
            if (c) {                                    // 0x41b9f4..0x41b9f6
                sub_465040(c, s3, s3hi);                // 0x41b9f8..0x41b9fe: call 0x465040
            }
            c = esi.field_0xe8b4;                       // 0x41ba03: mov ecx, [esi+0xe8b4]
            if (c) {                                    // 0x41ba09..0x41ba0b
                sub_45cfb0(c, s3, s3hi);                // 0x41ba0d..0x41ba13: call 0x45cfb0
            }
            c = esi.field_0x24;                         // 0x41ba18: mov ecx, [esi+0x24]
            if (c) {                                    // 0x41ba1b..0x41ba1d
                sub_409380(c, s3, s3hi);                // 0x41ba1f..0x41ba25: call 0x409380
            }
            c = esi.field_0x2c;                         // 0x41ba2a: mov ecx, [esi+0x2c]
            if (c) {                                    // 0x41ba2d..0x41ba2f
                sub_4339e7(c, s3, s3hi);                // 0x41ba31..0x41ba37: call 0x4339e7
            }
            c = esi.field_0x38;                         // 0x41ba3c: mov ecx, [esi+0x38]
            if (c) {                                    // 0x41ba3f..0x41ba41
                sub_436560(c, s3, s3hi);                // 0x41ba43..0x41ba49: call 0x436560
            }
            c = esi.field_0x30;                         // 0x41ba4e: mov ecx, [esi+0x30]
            if (c) {                                    // 0x41ba51..0x41ba53
                sub_426150(c, s3, s3hi);                // 0x41ba55..0x41ba5b: call 0x426150
            }
            c = esi.field_0x34;                         // 0x41ba60: mov ecx, [esi+0x34]
            if (c) {                                    // 0x41ba63..0x41ba65
                sub_418765(c, s3, s3hi);                // 0x41ba67..0x41ba6d: call 0x418765
            }
            c = esi.field_0x3c;                         // 0x41ba72: mov ecx, [esi+0x3c]
            if (c) {                                    // 0x41ba75..0x41ba77
                sub_43dcc0(c, s3, s3hi);                // 0x41ba79..0x41ba7f: call 0x43dcc0
            }
            c = esi.field_0x28;                         // 0x41ba84: mov ecx, [esi+0x28]
            if (c) {                                    // 0x41ba87..0x41ba89: test; je 0x41bba9
                sub_407760(c, s3, s3hi);                // 0x41ba8f..0x41ba95: call 0x407760
            }
            break dflt;                                 // 0x41ba9a: jmp 0x41bba9
        }
        if (s1 === 0x3e9) {                             // app message 0x3e9 → 0x41ba9f
            if (esi.field_0x48 === ebx) {               // 0x41ba9f..0x41baa2: cmp [esi+0x48], ebx; je 0x41bba9
                break dflt;
            }
            const c = esi.field_0x4c;                   // 0x41baa8: mov ecx, [esi+0x4c]
            if (c) {                                    // 0x41baab..0x41baad: test; je 0x41bba9
                sub_4143e8(c, edi, s3);                 // 0x41bab3..0x41bab7: push [ebp+0x14]; push edi; call 0x4143e8
            }
            break dflt;                                 // 0x41babc: jmp 0x41bba9
        }
        if (s1 === 0x2) {                               // WM_DESTROY → 0x41bac1
            G.data_477998 = ebx;                        // 0x41bac1: mov [0x477998], ebx
            CCDAudio.prototype.stop.call(G.data_4a0e54);                  // 0x41bac7..0x41bacc: mov ecx, 0x4a0e54; call 0x460a91
            sub_41d255(esi, 2);                         // 0x41bad1..0x41bad5: push 2; mov ecx, esi; call 0x41d255
            PostQuitMessage(ebx);                       // 0x41bada..0x41badb: push ebx; call [0x401fb0] PostQuitMessage
            break dflt;                                 // 0x41bae1: jmp 0x41bba9
        }
        if (s1 === 0x4c8) {                             // app message 0x4c8 → 0x41bae6
            if (s3 !== 0x20d) {                         // 0x41bae6..0x41baed: cmp dword [ebp+0x14], 0x20d; jne 0x41bba9
                break dflt;
            }
            // 0x41baf3..0x41bb00: lea ecx, [esi+0x44]; mov edx, [ecx]; test edx, edx; mov [ebp-0x108], ecx; je 0x41bb19
            const edx = esi.field_0x44;
            if (edx) {
                sub_4681f8(edx);                        // 0x41bb02..0x41bb04: mov ecx, edx; call 0x4681f8
                sub_46af0c(esi.field_0x44);             // 0x41bb09..0x41bb11: push [ecx]; call 0x46af0c (operator delete)
            }
            esi.field_0x44 = ebx;                       // 0x41bb19..0x41bb1f: mov ecx, [ebp-0x108]; mov [ecx], ebx
            sub_41a4f0(esi);                            // 0x41bb21..0x41bb23: mov ecx, esi; call 0x41a4f0
            sub_419c00(esi, 1, ebx, ebx);               // 0x41bb28..0x41bb2e: push ebx; push ebx; push 1; mov ecx, esi; call 0x419c00
            newMenu408ea0();                            // 0x41bb33..0x41bb94 ([ebp-0x114]; failure → 0x41bc71)
            break dflt;
        }
        if (s1 === 0x3b9) {                             // MM_MCINOTIFY → 0x41bb96
            if (edi !== 0x1) {                          // 0x41bb96..0x41bb99: cmp edi, 1 (MCI_NOTIFY_SUCCESSFUL); jne 0x41bba9
                break dflt;
            }
            sub_460a10(G.data_4a0e54, 1, 1);            // 0x41bb9b..0x41bba4: push 1; push 1; mov ecx, 0x4a0e54; call 0x460a10
            break dflt;
        }
        // 0x41ae69: jmp 0x41bba9
    }
    // 0x41bba9..0x41bbb3: push [ebp+0x14]; push edi; push [ebp+0xc]; push [ebp+8]; call [0x401fb4] DefWindowProcA
    return DefWindowProcA(s0, s1, edi, s3);             // 0x41bbb9..0x41bbbf: ret 0x10
}
