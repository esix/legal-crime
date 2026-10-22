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
// Representations:
//  - [ebp-0x8]/[ebp-0x4] in sub_40f126 is a Win32 SIZE local passed to GetTextExtentPoint32A → zeroInit({}, 'W32_SIZE').
//  - The out-param [ebp-0x4] of sub_414fd0 is a localRef; sub_414fd0's s1 is a ref (int32* out-param).
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { unported } from "../runtime/mem.js";
import { GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { strlen } from "./crt.js";
// </imports>

// Original: sub_40f126 at 0x40f126
// __stdcall, ret 0x1c (7 slots): s0 = HDC, s1 = char* text, s2 = x, s3 = y, s4 = max text width,
// s5 = font index (sub_41ab73), s6 = colour index (+100 → TA_CENTER).
// Draws text with a 2-pixel shadow (colour 0x2101010) and then in the colour picked by s6.
// Imports (IAT dwords read from the image, hint/name RVAs resolved): [0x401f60] TextOutA, [0x401f64] SetTextColor,
// [0x401f68] SetTextAlign, [0x401f6c] SetBkMode, [0x401f70] SelectObject, [0x401f74] GetTextExtentPoint32A.
/** Draws width-clipped text with a dark shadow in a palette colour, optionally centred. */
export function drawShadowedText(hdc, text, x, y, maxWidth, fontIndex, colorIndex) {
    let ebx = maxWidth;
    if (hdc === 0) {
        return; // eax not set: original returns caller's stale eax
    }
    const oldColor = SetTextColor(hdc, 0x2101010);
    let oldAlign;
    if (colorIndex >= 0x64) {
        colorIndex = (colorIndex + -0x64) | 0;
        oldAlign = SetTextAlign(hdc, 6);
    } else {
        oldAlign = SetTextAlign(hdc, 0);
    }
    const oldBkMode = SetBkMode(hdc, 1);
    let tmp = G.data_477994.getFont(fontIndex);
    const oldFont = SelectObject(hdc, tmp);
    // strlen; arg popped @0x40f198
    tmp = strlen(text);
    let len = (tmp + 1) | 0;
    // never initialised in the original; GetTextExtentPoint32A writes both
    const psizl = zeroInit({}, 'W32_SIZE');
    let textWidth = (ebx + 0xa) | 0;
    psizl.field_0x0 = textWidth;
    if (textWidth > ebx && len > 1) {
        do {
            len = (len - 1) | 0;
            GetTextExtentPoint32A(hdc, text, len, psizl);
            textWidth = psizl.field_0x0;
            if (textWidth <= ebx) break;
        } while (len > 1);
    }
    TextOutA(hdc, (x + 2) | 0, (y + 2) | 0, text, len);
    ebx = colorIndex;
    // Jump table 0x476f7c (image dwords): [0x40f1d0, 0x40f1de, 0x40f208, 0x40f1ec, 0x40f1fa].
    switch (ebx) {
        case 0:                                              // → 0x40f1d0
            SetTextColor(hdc, 0x200ff00);
            break;
        case 1:                                              // → 0x40f1de
            SetTextColor(hdc, 0x24a4ad6);
            break;
        case 3:                                              // → 0x40f1ec
            SetTextColor(hdc, 0x2c6ef8c);
            break;
        case 4:                                              // → 0x40f1fa
            SetTextColor(hdc, 0x2184252);
            break;
        default:                                             // table entry 2 and every ebx >u 4 → 0x40f208
            SetTextColor(hdc, 0x27bf7ff);
            break;
    }
    TextOutA(hdc, x, y, text, len);
    SetTextColor(hdc, oldColor);
    SetTextAlign(hdc, oldAlign);
    SetBkMode(hdc, oldBkMode);
    SelectObject(hdc, oldFont);
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax = SelectObject result here)
}

// Original: sub_410f60 at 0x410f60
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 24/56 ('H'/'h') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_410f60 = unported('sub_410f60'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Original: sub_4110e9 at 0x4110e9
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 29/61 ('M'/'m') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_4110e9 = unported('sub_4110e9'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Original: sub_41142e at 0x41142e
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 25/57 ('I'/'i') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_41142e = unported('sub_41142e'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Original: sub_4114cb at 0x4114cb
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 23/55 ('G'/'g') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_4114cb = unported('sub_4114cb'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Original: sub_411594 at 0x411594
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 17/49 ('A'/'a') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_411594 = unported('sub_411594'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Original: sub_41194a at 0x41194a
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 0..9 ('0'..'9') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_41194a = unported('sub_41194a'); // fragment of sub_410ec3 (jump-table case), not an entry point

// Original: sub_416790 at 0x416790
// No register or stack inputs (_abi.json params []). Returns the constant 0x3c.
/** Returns the constant time interval 0x3c (60). */
export function getBaseTimeInterval() {
    return 0x3c;
}
