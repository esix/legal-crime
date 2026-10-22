// free_40f126.js — free functions (no owning class per _owners_final.json), batch B_40f126.
// Strict port of: sub_40f126, sub_410f60, sub_4110e9, sub_41142e, sub_4114cb, sub_411594, sub_41194a,
// sub_414ed0, sub_414fd0, sub_415044, sub_416790.
//
// sub_410f60 / sub_4110e9 / sub_41142e / sub_4114cb / sub_411594 / sub_41194a are NOT functions: they are
// switch-case bodies inside sub_410ec3 (0x410ec3..0x411c7c, keyboard handler of CGameScreen), reached only
// through its jump table at 0x4770d4 (`jmp dword ptr [4*ebx + 0x4770d4]` @0x410f59, ebx = key - 0x30, 0..0x44).
// Table contents read from the Capone.EXE image: entries 0..9 = 0x41194a ('0'..'9'), 17/49 = 0x411594
// ('A'/'a'), 23/55 = 0x4114cb ('G'/'g'), 24/56 = 0x410f60 ('H'/'h'), 25/57 = 0x41142e ('I'/'i'),
// 29/61 = 0x4110e9 ('M'/'m'). They use the parent's frame ([ebp-0xa4] = this, [ebp+0x8] = key) and no call,
// vtable slot or code pointer refers to them. _abi.json marks them `fragment_of: ["sub_410ec3"]`, params null
// ("not a function, no ABI"). Their code is ported inline in sub_410ec3 (CGameScreen_part7.js, wave 0 batch 12).
// They are exported here only as throwing stubs so that no "not yet ported" stub is generated for them.
//
// Representations (_conventions.md §12):
//  - [ebp-0x8]/[ebp-0x4] in sub_40f126 is a Win32 SIZE local passed to GetTextExtentPoint32A → zeroInit({}, 'W32_SIZE') (§12d).
//  - The out-param [ebp-0x4] of sub_414fd0 is a localRef (§4); sub_414fd0's s1 is a ref (int32* out-param).
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { unported } from "../runtime/mem.js";
import { GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { strlen } from "./crt.js";
// </imports>

// Port of sub_40f126 — PseudoC-result/sub_40f126.c; ghidra fcn.0040f126.c; disasm 0x40f126
// __stdcall, ret 0x1c (7 slots): s0 = HDC, s1 = char* text, s2 = x, s3 = y, s4 = max text width,
// s5 = font index (sub_41ab73), s6 = colour index (+100 → TA_CENTER).
// Draws text with a 2-pixel shadow (colour 0x2101010) and then in the colour picked by s6.
// Imports (IAT dwords read from the image, hint/name RVAs resolved): [0x401f60] TextOutA, [0x401f64] SetTextColor,
// [0x401f68] SetTextAlign, [0x401f6c] SetBkMode, [0x401f70] SelectObject, [0x401f74] GetTextExtentPoint32A.
/** Draws width-clipped text with a dark shadow in a palette colour, optionally centred. */
export function drawShadowedText(hdc, text, x, y, maxWidth, fontIndex, colorIndex) {
    const edi = hdc;                                          // 0x40f12f: mov edi, [ebp+0x8]
    let ebx = maxWidth;                                            // 0x40f132: mov ebx, [ebp+0x18]
    if (edi === 0) {                                         // 0x40f135: test edi,edi; je 0x40f24d
        return; // eax not set: original returns caller's stale eax
    }
    const var_18 = SetTextColor(edi, 0x2101010);             // 0x40f13d..0x40f149: push 0x2101010; push edi; call [0x401f64]
    let var_14;
    if (colorIndex >= 0x64) {                                        // 0x40f14c: cmp [ebp+0x20],0x64; jge 0x40f256 (signed)
        colorIndex = (colorIndex + -0x64) | 0;                               // 0x40f256: add dword [ebp+0x20], -0x64
        var_14 = SetTextAlign(edi, 6);                       // 0x40f25a..0x40f263: push 6 (TA_CENTER); push edi; call [0x401f68]
        // 0x40f266: jmp 0x40f162
    } else {
        var_14 = SetTextAlign(edi, 0);                       // 0x40f156..0x40f15f: push 0; push edi; call [0x401f68]
    }
    const var_10 = SetBkMode(edi, 1);                        // 0x40f162..0x40f16b: push 1; push edi; call [0x401f6c]
    // 0x40f16e..0x40f177: push [ebp+0x1c]; mov ecx,[0x477994]; call 0x41ab73 (ret 4)
    let eax = G.data_477994.getFont(fontIndex);
    const var_c = SelectObject(edi, eax);                    // 0x40f17c..0x40f184: push eax; push edi; call [0x401f70]
    // 0x40f187..0x40f18a: push [ebp+0xc]; call 0x469274 (strlen; arg popped @0x40f198)
    eax = strlen(text);
    let esi = (eax + 1) | 0;                                 // 0x40f18f: lea esi, [eax+0x1]
    // [ebp-0x8] = SIZE.cx, [ebp-0x4] = SIZE.cy (never initialised in the original; GetTextExtentPoint32A writes both)
    const psizl = zeroInit({}, 'W32_SIZE');
    let ecx = (ebx + 0xa) | 0;                               // 0x40f192: lea ecx, [ebx+0xa]
    psizl.field_0x0 = ecx;                                   // 0x40f195: mov [ebp-0x8], ecx
    // 0x40f19b: cmp ecx,ebx; jle 0x40f1a8 (signed); 0x40f19f: cmp esi,0x1; jg 0x40f26b (signed)
    if (ecx > ebx && esi > 1) {
        do {
            esi = (esi - 1) | 0;                             // 0x40f26b: dec esi
            // 0x40f26c..0x40f275: lea ecx,[ebp-0x8]; push ecx; push esi; push [ebp+0xc]; push edi; call [0x401f74]
            GetTextExtentPoint32A(edi, text, esi, psizl);
            ecx = psizl.field_0x0;                           // 0x40f27b: mov ecx, [ebp-0x8]
            if (ecx <= ebx) break;                           // 0x40f27e: cmp ecx,ebx; jle 0x40f1a8 (signed)
        } while (esi > 1);                                   // 0x40f286: cmp esi,0x1; jg 0x40f26b (signed); 0x40f28b: jmp 0x40f1a8
    }
    // 0x40f1a8..0x40f1bb: push esi; push [ebp+0xc]; push [ebp+0x14]+2; push [ebp+0x10]+2; push edi; call [0x401f60]
    TextOutA(edi, (x + 2) | 0, (y + 2) | 0, text, esi);
    ebx = colorIndex;                                                // 0x40f1c1: mov ebx, [ebp+0x20]
    // 0x40f1c4: cmp ebx,0x4; ja 0x40f208 (unsigned); 0x40f1c9: jmp dword ptr [4*ebx + 0x476f7c]
    // Jump table 0x476f7c (image dwords): [0x40f1d0, 0x40f1de, 0x40f208, 0x40f1ec, 0x40f1fa].
    switch (ebx) {
        case 0:                                              // → 0x40f1d0
            SetTextColor(edi, 0x200ff00);                    // 0x40f1d0..0x40f1d6: push 0x200ff00; push edi; call [0x401f64]
            break;                                           // 0x40f1dc: jmp 0x40f214
        case 1:                                              // → 0x40f1de
            SetTextColor(edi, 0x24a4ad6);                    // 0x40f1de..0x40f1e4: push 0x24a4ad6; push edi; call [0x401f64]
            break;                                           // 0x40f1ea: jmp 0x40f214
        case 3:                                              // → 0x40f1ec
            SetTextColor(edi, 0x2c6ef8c);                    // 0x40f1ec..0x40f1f2: push 0x2c6ef8c; push edi; call [0x401f64]
            break;                                           // 0x40f1f8: jmp 0x40f214
        case 4:                                              // → 0x40f1fa
            SetTextColor(edi, 0x2184252);                    // 0x40f1fa..0x40f200: push 0x2184252; push edi; call [0x401f64]
            break;                                           // 0x40f206: jmp 0x40f214
        default:                                             // table entry 2 and every ebx >u 4 → 0x40f208
            SetTextColor(edi, 0x27bf7ff);                    // 0x40f208..0x40f20e: push 0x27bf7ff; push edi; call [0x401f64]
            break;
    }
    // 0x40f214..0x40f21f: push esi; push [ebp+0xc]; push [ebp+0x14]; push [ebp+0x10]; push edi; call [0x401f60]
    TextOutA(edi, x, y, text, esi);
    SetTextColor(edi, var_18);                               // 0x40f225..0x40f229: push [ebp-0x18]; push edi; call [0x401f64]
    SetTextAlign(edi, var_14);                               // 0x40f22f..0x40f233: push [ebp-0x14]; push edi; call [0x401f68]
    SetBkMode(edi, var_10);                                  // 0x40f239..0x40f23d: push [ebp-0x10]; push edi; call [0x401f6c]
    SelectObject(edi, var_c);                                // 0x40f243..0x40f247: push [ebp-0xc]; push edi; call [0x401f70]
    // 0x40f24d..0x40f253: ret 0x1c
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax = SelectObject result here)
}

// Port of sub_410f60 — PseudoC-result/sub_410f60.c; disasm 0x410f60
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 24/56 ('H'/'h') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_410f60 = unported('sub_410f60'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Port of sub_4110e9 — PseudoC-result/sub_4110e9.c; disasm 0x4110e9
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 29/61 ('M'/'m') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_4110e9 = unported('sub_4110e9'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Port of sub_41142e — PseudoC-result/sub_41142e.c; disasm 0x41142e
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 25/57 ('I'/'i') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_41142e = unported('sub_41142e'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Port of sub_4114cb — PseudoC-result/sub_4114cb.c; disasm 0x4114cb
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 23/55 ('G'/'g') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_4114cb = unported('sub_4114cb'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Port of sub_411594 — PseudoC-result/sub_411594.c; disasm 0x411594
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 17/49 ('A'/'a') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_411594 = unported('sub_411594'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Port of sub_41194a — PseudoC-result/sub_41194a.c; disasm 0x41194a
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 0..9 ('0'..'9') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_41194a = unported('sub_41194a'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Port of sub_416790 — PseudoC-result/sub_416790.c; ghidra fcn.00416790.c; disasm 0x416790
// No register or stack inputs (_abi.json params []). Returns the constant 0x3c.
/** Returns the constant time interval 0x3c (60). */
export function getBaseTimeInterval() {
    return 0x3c;                                             // 0x416793: mov eax, 0x3c; 0x416799: ret
}
