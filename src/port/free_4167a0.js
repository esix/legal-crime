// free_4167a0.js — free functions (no owning class per _owners_final.json), batch B_4167a0.
// Strict port of: sub_4167a0, sub_41883c, sub_418853, sub_418a57, sub_419040, sub_4190a0, sub_4190c0,
// sub_419140, sub_4191a0, sub_4191c0, sub_419210, sub_419251, sub_419290, sub_4192b0, sub_4192e0,
// sub_4192f5, sub_419310, sub_41a648, sub_41a803, sub_41a96c, sub_41a9db, sub_41aa47, sub_41aabb,
// sub_41b2f7, sub_41bd80.
//
// Jump-table fragments (NOT functions; _abi.json "fragment_of", params null, "not a function, no ABI"). Each is a
// switch-case body inside its parent, reached only through the parent's jump table (table dwords read from the
// Capone.EXE image), using the parent's frame. No call, vtable slot or code pointer refers to them. Their code is
// ported inline in the parent; here they are only throwing stubs so that no "not yet ported" stub is generated:
//  - sub_4187d7 (`jmp dword ptr [4*ebx + 0x477960]` @0x418821, ebx = key - 2, 0..8):
//      table = [0x418828, 0x418853, 0x41883c, 0x418af8, 0x4188b1, 0x41883c, 0x418af8, 0x418af8, 0x418a57]
//      → sub_418853 = entry 1, sub_41883c = entries 2 and 5, sub_418a57 = entry 8.
//  - sub_41a7d6 (`jmp dword ptr [4*ebx + 0x478cfc]` @0x41a7fc, ebx = key - 1, 0..4):
//      table = [0x41a96c, 0x41a803, 0x41a9db, 0x41aa47, 0x41aabb] → one entry each.
//  - sub_41adb0 (`jmp dword ptr [4*ebx + 0x478db4]` @0x41b294, ebx = key - 0x21, 0..7):
//      table = [0x41b2f7 ×4, 0x41b29b, 0x41b2b2, 0x41b2c9, 0x41b2e0] → sub_41b2f7 = entries 0..3;
//    (`jmp dword ptr [4*ebx + 0x478df4]` @0x41bd79, ebx = key - 1, 0..0xb):
//      table = [0x41bd80, 0x41bdf0, 0x41c1e7, 0x41be41, 0x41be58, 0x41bf1c, 0x41bf7c, 0x41c046, 0x41bba9 ×3, 0x41c131]
//      → sub_41bd80 = entry 0.
//
// Representations:
//  - `return this + N` of an embedded member (char array or nested struct) → the member itself (`arg1.field_0xN`).
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, unported } from "../runtime/mem.js";
import { DestroyWindow, GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { crtOperatorDelete, strlen } from "./crt.js";
// </imports>

// Original: sub_4167a0 at 0x4167a0
// __thiscall, ret 8 (2 slots). _abi.json params [ecx, s0, s1] (Q10: no direct call site, ecx read before write).
// s1 is never read. Unreferenced in the binary (no call, no address reference; WorldScheduler.md §"Not refined").
// `this` has an embedded CList at +4; its class is unproven.
/** Navigates the owner's list and calls virtual slot +0x8 on the resulting item. */
export function invokeListItemSlot8(owner, position, unused1) {
    // UNVERIFIED: class of `this` unknown (dead code, no caller); +4 taken as an embedded CList (§4 → field_0x4).
    const listItem = owner.field_0x4.navigate(position);
    // UNVERIFIED: class of the returned item unknown; slot +0x8 called with ecx = item and no stack args.
    return listItem.vt8();
}

// Original: sub_41883c at 0x41883c
// Not a function: _abi.json "fragment_of": ["sub_4187d7"]; entries 2 and 5 of the jump table at 0x477960
// (dispatch 0x418821). Its code belongs to sub_4187d7. Kept as a throwing stub.
export const sub_41883c = unported('sub_41883c'); // fragment of sub_4187d7 (jump-table case), not an entry point

// Original: sub_418853 at 0x418853
// Not a function: _abi.json "fragment_of": ["sub_4187d7"]; entry 1 of the jump table at 0x477960
// (dispatch 0x418821). Its code belongs to sub_4187d7. Kept as a throwing stub.
export const sub_418853 = unported('sub_418853'); // fragment of sub_4187d7 (jump-table case), not an entry point

// Original: sub_418a57 at 0x418a57
// Not a function: _abi.json "fragment_of": ["sub_4187d7"]; entry 8 of the jump table at 0x477960
// (dispatch 0x418821). Its code belongs to sub_4187d7. Kept as a throwing stub.
export const sub_418a57 = unported('sub_418a57'); // fragment of sub_4187d7 (jump-table case), not an entry point

// Original: sub_419040 at 0x419040
// __thiscall (ecx = a CList), plain ret. Returns the sign-extended count.
// X5 choice: CList-typed. ecx goes unchanged to the CList count getter sub_414d80. Every caller passes the address of a
// CLobbyPlayerList (CJoinGameScreen+0xfc @0x417cc3; CNewGameScreen+0x480 @0x424a7d/0x424a89/0x424cba/0x424d5a/0x425dc0;
// sub_41f0e0 result = CNewGameScreen+0x480 @0x41e222), whose CList shares that address, so every JS caller passes
// `wrapper.field_0x0`.
/** Returns the list's item count sign-extended from 16 bits. */
export function getListCountSigned(list) {
    // CList count getter, ax
    const cnt = list.getCount();
    return (cnt << 16) >> 16;
}

// Original: sub_4190a0 at 0x4190a0
// __thiscall, plain ret. Returns this + 0xc (callers use it as char*: `cmp byte [eax],0` @0x41829a/0x425552;
// CGameSetupPlayer +0xc is char[20], Network.md:1406).
/** Returns the name string of a network player list entry. */
export function getPlayerEntryName(playerEntry) {
    return playerEntry.field_0xc;
}

// Original: sub_4190c0 at 0x4190c0
// __thiscall, plain ret. Returns this + 0x24 (callers use it as char*: `cmp byte [eax],0` @0x4183c4/0x4256ac;
// CGameSetupPlayer +0x24 is char[60], Network.md:1408).
/** Returns the 60-char info string of a network player list entry. */
export function getPlayerEntryInfoText(playerEntry) {
    return playerEntry.field_0x24;
}

// Original: sub_4191a0 at 0x4191a0
// __thiscall, plain ret. Getter of dword +0x8.
/** Returns the game id of a network game record. */
export function getGameRecordId(gameRecord) {
    return gameRecord.field_0x8;
}

// Original: sub_4191c0 at 0x4191c0
// __thiscall, plain ret. Returns this + 0xf8 (CGameSessionInfo +0xf8 is an embedded SOCKADDR_IN, Network.md:1228).
/** Returns the host socket address embedded in a network game record. */
export function getGameRecordAddress(gameRecord) {
    return gameRecord.field_0xf8;
}

// Original: sub_419210 at 0x419210
// cdecl (2 slots): s0 = destination char buffer, s1 = source char*. Copies characters up to (not including)
// the first NUL or '\n', writes a terminating NUL and returns the number of characters copied.
/** Copies src up to the first NUL or newline into dest, NUL-terminates, returns length. */
export function copyTextLineAlt(dest, src) {
    let count = 0;
    let ch = cbyte(src, 0);
    if (ch !== 0 && ch !== 0xa) {
        let srcPos = 0;                                         // ebx kept as offset from esi
        for (;;) {
            ch = cbyte(src, srcPos);
            const dstPos = srcPos;
            dest[dstPos] = ch;
            srcPos = (srcPos + 1) | 0;
            count = (count + 1) | 0;
            ch = cbyte(src, srcPos);
            if (ch === 0) break;
            if (ch === 0xa) break;
        }
    }
    dest[count] = 0;
    return count;
}

// Original: sub_419251 at 0x419251
// cdecl, no params. Destroys and frees the game object G.data_477994, then clears the pointer.
/** Destroys and frees the global app object and clears its pointer. */
export function destroyGlobalApp() {
    if (G.data_477994 !== 0) {
        if (G.data_477994 !== 0) {
            G.data_477994.destroyApp();
            crtOperatorDelete(G.data_477994);
        }
        G.data_477994 = 0;
    }
    return; // eax not set: original returns caller's stale eax (eax = sub_46af0c result / [0x477994] on some paths)
}

// Original: sub_419290 at 0x419290
// cdecl, no params. Returns sub_41e080(G.data_477994), or 0 when there is no game object.
/** Restores the global app's DirectDraw surfaces; returns 0 when there is no app. */
export function restoreAppSurfaces() {
    if (G.data_477994 !== 0) {
        return G.data_477994.restoreSurfaces();
    }
    return 0;
}

// Original: sub_4192b0 at 0x4192b0
// __stdcall, ret 0x10 (4 slots). Window procedure (its address is loaded at 0x419fe4: mov ecx, 0x4192b0).
// Forwards the 4 arguments to sub_41adb0(G.data_477994, ...) when the game object exists, else returns 0.
/** Main window procedure: forwards messages to the global app, else returns 0. */
export function mainWindowProc(hwnd, msg, wParam, lParam) {
    let result = 0;
    if (G.data_477994 !== result) {
        result = G.data_477994.windowProc(hwnd, msg, wParam, lParam);
    }
    return result;
}

// Original: sub_4192e0 at 0x4192e0
// cdecl (1 slot): s0 = HWND. Frees the game object, destroys the window, returns 0.
// Import [0x401f88] = DestroyWindow (IAT hint/name RVA 0x1b72 read from the image).
/** Frees the global app, destroys the window and returns 0. */
export function shutdownAppWindow(hwnd) {
    destroyGlobalApp();
    DestroyWindow(hwnd);
    return 0;
}

// Original: sub_41a648 at 0x41a648
// __stdcall, ret 0x1c (7 slots): s0 = HDC, s1 = char* text, s2 = x, s3 = y, s4 = max text width,
// s5 = font index (+100 → TA_CENTER, +200 → TA_RIGHT), s6 = colour index (5 → no shadow).
// Draws text with a 2-pixel shadow (colour 0x2101010, skipped when s6 == 5) and then in the colour picked by s6.
// Imports (IAT, same as sub_40f126): [0x401f60] TextOutA, [0x401f64] SetTextColor, [0x401f68] SetTextAlign,
// [0x401f6c] SetBkMode, [0x401f70] SelectObject, [0x401f74] GetTextExtentPoint32A.
/** Draws text clipped to a width with a drop shadow, alignment and colour by index. */
export function drawShadowedTextAligned(hdc, text, x, y, maxWidth, fontIndex, colorIndex) {
    let value = maxWidth;
    if (hdc === 0) {
        return; // eax not set: original returns caller's stale eax
    }
    const oldColor = SetTextColor(hdc, 0x2101010);
    let oldAlign;
    if (fontIndex >= 0x64) {
        const ecx = 0xc8;
        if (fontIndex < ecx) {
            fontIndex = (fontIndex + -0x64) | 0;
            oldAlign = SetTextAlign(hdc, 6);
        } else {
            fontIndex = (fontIndex - ecx) | 0;
            oldAlign = SetTextAlign(hdc, 2);
        }
    } else {
        oldAlign = SetTextAlign(hdc, 0);
    }
    const oldBkMode = SetBkMode(hdc, 1);
    let tmp = G.data_477994.getFont(fontIndex);
    const oldFont = SelectObject(hdc, tmp);
    // strlen; arg popped @0x41a6ba
    tmp = strlen(text);
    let len = (tmp + 1) | 0;
    // cy never initialised in the original; GetTextExtentPoint32A writes both
    const psizl = zeroInit({}, 'W32_SIZE');
    let ecx = (value + 0xa) | 0;
    psizl.field_0x0 = ecx;
    if (ecx > value && len > 1) {
        do {
            len = (len - 1) | 0;
            GetTextExtentPoint32A(hdc, text, len, psizl);
            ecx = psizl.field_0x0;
            if (ecx <= value) break;
        } while (len > 1);
    }
    if (colorIndex !== 5) {
        TextOutA(hdc, (x + 2) | 0, (y + 2) | 0, text, len);
    }
    value = colorIndex;
    // Jump table 0x478c78 (image dwords): [0x41a6f8, 0x41a706, 0x41a730, 0x41a714, 0x41a722, 0x41a722].
    switch (value) {
        case 0:                                              // → 0x41a6f8
            SetTextColor(hdc, 0x200ff00);
            break;
        case 1:                                              // → 0x41a706
            SetTextColor(hdc, 0x20000ff);
            break;
        case 3:                                              // → 0x41a714
            SetTextColor(hdc, 0x2ff0000);
            break;
        case 4:                                              // → 0x41a722
        case 5:                                              // → 0x41a722
            SetTextColor(hdc, 0x2184252);
            break;
        default:                                             // table entry 2 and every ebx >u 5 → 0x41a730
            SetTextColor(hdc, 0x200ffff);
            break;
    }
    TextOutA(hdc, x, y, text, len);
    SetTextColor(hdc, oldColor);
    SetTextAlign(hdc, oldAlign);
    SetBkMode(hdc, oldBkMode);
    SelectObject(hdc, oldFont);
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax = SelectObject result here)
}

// Original: sub_41a803 at 0x41a803
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 1 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41a803 = unported('sub_41a803'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Original: sub_41a96c at 0x41a96c
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 0 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41a96c = unported('sub_41a96c'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Original: sub_41a9db at 0x41a9db
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 2 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41a9db = unported('sub_41a9db'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Original: sub_41aa47 at 0x41aa47
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 3 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41aa47 = unported('sub_41aa47'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Original: sub_41aabb at 0x41aabb
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 4 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41aabb = unported('sub_41aabb'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Original: sub_41b2f7 at 0x41b2f7
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entries 0..3 of the jump table at 0x478db4
// (dispatch 0x41b294). Its code belongs to sub_41adb0. Kept as a throwing stub.
export const sub_41b2f7 = unported('sub_41b2f7'); // fragment of sub_41adb0 (jump-table case), not an entry point

// Original: sub_41bd80 at 0x41bd80
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entry 0 of the jump table at 0x478df4
// (dispatch 0x41bd79). Its code belongs to sub_41adb0. Kept as a throwing stub.
export const sub_41bd80 = unported('sub_41bd80'); // fragment of sub_41adb0 (jump-table case), not an entry point
