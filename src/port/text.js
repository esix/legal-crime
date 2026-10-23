// Text helpers: copying lines, tokenizing, number formatting, character translation and shadowed text drawing.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, csbyte } from "../runtime/mem.js";
import { GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { sprintf, strcpy, strlen } from "./crt.js";
// </imports>

// Original: sub_404fd8 at 0x404fd8
// cdecl, 1 slot: s0 = char* (callers 0x40504d/0x40509e/0x4050ed pass CGameInput_Packet+0xc+cursor).
// Returns the count of leading spaces plus the length of the following non-space, non-NUL token.
// s0 is a byte view starting at the pointed-to byte (e.g. field_0xc.subarray(cursor), §12b).
/** Returns leading-space count plus the length of the next space-delimited token. */
export function measureNextToken(text) {
    let len = 0;
    if (text[0] === 0x20) {
        let spacePos = 0;
        do {
            spacePos = spacePos + 1;
            len = (len + 1) | 0;
        } while (text[spacePos] === 0x20);
    }
    const firstCh = text[len];
    if (firstCh !== 0 && firstCh !== 0x20) {           // je → 0x40500c
        let wordPos = len;
        let ch;
        do {
            wordPos = wordPos + 1;
            len = (len + 1) | 0;
            ch = text[wordPos];
        } while (ch !== 0 && ch !== 0x20);
    }
    return len;
}

// Original: sub_408ad0 at 0x408ad0
// cdecl; formats s0 with "%ld" and, for 4+ characters, inserts a space (0x20) before every group of three
// digits counted from the end (never before the first digit). Result in the static buffer 0x4a0dec.
/** Formats an integer with spaces between 3-digit groups into a static buffer. */
export function formatNumberWithSpaces(value) {
    const digits = new Uint8Array(0x50);     // [ebp-0x54..ebp-0x5]: char[0x50] local (ghidra var_58h)
    let first = 1;
    // "%ld", _globals.md 0x476974
    sprintf(digits, 0x476974, value);
    const len = strlen(digits) | 0;
    if (len < 4) {
        strcpy(G.data_4a0dec, digits);
        return G.data_4a0dec;
    }
    let dst = 0;
    let src = 0;
    const minus = 0x2d;
    if (digits[0] === minus) {
        G.data_4a0dec[0] = minus;
        src = (src + 1) | 0;
        dst = src;
    }
    if (src < len) {
        do {
            if (first === 0) {
                if (((len - src) | 0) % 3 === 0) {
                    G.data_4a0dec[dst] = 0x20;
                    dst = (dst + 1) | 0;
                }
            }
            G.data_4a0dec[dst] = digits[src];
            first = 0;
            src = (src + 1) | 0;
            dst = (dst + 1) | 0;
        } while (src < len);
    }
    G.data_4a0dec[dst] = 0;
    return G.data_4a0dec;
}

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

// CRT ctype table byte `[c + 0x49f45d]` (_ctype+1, crt-library.md §3.7) for a sign-extended char c.
// Negative c reads 0x49f3dd..0x49f45c; the bytes 0x49f424..0x49f427 there are the live rand seed
// G.data_49f424 (the only mutable bytes in that range, _globals.md group 27), the rest is read-only image data.
// Same read as the CRT shims' private ctype lookup in crt.js.
export function ctypeFlags(c) {
    const va = (0x49f45d + c) | 0;
    if (va >= 0x49f424 && va < 0x49f428) return (G.data_49f424 >>> ((va - 0x49f424) * 8)) & 0xff;
    return ro_u8(va);
}

// Original: sub_437390 at 0x437390
// cdecl (plain ret): s0 = source char*, s1 = destination byte buffer (callers pass a stack buffer).
// Skips leading ctype-space (bit 0x8) characters, copies the following run up to the next space or ';' into s1
// (NUL-terminated) and returns a char* to the first character after the copied token, or 0 when the source is
// exhausted / the token is empty.
/** Copies the next whitespace/';'-delimited token into outToken and returns the rest of src. */
export function readNextToken(src, outToken) {
    let pos = 0;
    const len = strlen(src);
    if (len > pos) {
        if ((ctypeFlags(csbyte(src, 0)) & 8) !== 0) {
            let scan = 0;
            for (;;) {
                scan = (scan + 1) | 0;
                pos = (pos + 1) | 0;
                if (pos >= len) break;
                if ((ctypeFlags(csbyte(src, scan)) & 8) === 0) break;
            }
        }
    }
    if (pos === len) {
        return 0;
    }
    let tokenLen = 0;
    let doCopy = false;
    if (pos < len) {
        const ch = csbyte(src, pos);
        if ((ctypeFlags(ch) & 8) === 0) {
            if ((ch & 0xff) !== 0x3b) {
                doCopy = true;
            }
        }
    }
    if (doCopy) {
        let outPos = 0;
        let srcPos = pos;
        for (;;) {
            outToken[outPos] = cbyte(src, srcPos);
            srcPos = (srcPos + 1) | 0;
            pos = (pos + 1) | 0;
            outPos = (outPos + 1) | 0;
            tokenLen = (tokenLen + 1) | 0;
            if (pos >= len) break;
            const ch = csbyte(src, srcPos);
            if ((ctypeFlags(ch) & 8) !== 0) break;
            if ((ch & 0xff) === 0x3b) break;
        }
    }
    outToken[tokenLen] = 0;
    if (tokenLen === 0) {
        return 0;
    }
    return cadd(src, pos);
}

// Original: sub_447a00 at 0x447a00
// cdecl (caller cleanup, 2 slots): s0 = dst char* ([ebp+8]), s1 = src char* ([ebp+0xc]).
// Copies src into dst up to (not including) the first '\0' or '\n' (0xa), NUL-terminates dst,
// returns the number of bytes copied. Only caller: 0x447b6b (sub_447a97).
// The source pointer esi = s1 stays fixed; ebx walks it as s1 + off, so `ebx - esi` (0x447a2a) is `off`.
/** Copies src up to NUL or newline into dst, terminates it, returns the count. */
export function copyLine(dst, src) {
    let len = 0;
    let ch = cbyte(src, 0);
    if (ch !== 0) {
        if (ch !== 0xa) {
            let off = 0;
            for (;;) {
                ch = cbyte(src, off);
                const dstPos = off;
                dst[dstPos] = ch;
                off = off + 1;
                len = (len + 1) | 0;
                ch = cbyte(src, off);
                if (ch === 0) break;
                if (ch === 0xa) break;            // jne 0x447a26 / 0x447a3f: jmp 0x447a16
            }
        }
    }
    dst[len] = 0;
    // UNVERIFIED: original can overflow dst here (no capacity check; X8)
    return len;
}

// Original: sub_464460 at 0x464460
// cdecl (s0 = dest char*, s1 = src char*), plain `ret`. Copies src up to (not including) the first NUL or '\n'
// into dest, NUL-terminates dest and returns the number of characters copied.
// Called by sub_4644a1 with dest = a 0x100-byte raw buffer (Uint8Array) and src = a view into a 0x1000-byte buffer.
/** Copies src up to the first NUL or newline into dest, NUL-terminates, returns the count. */
export function copyTextLine(dest, src) {
  let len = 0;
  let ch = cbyte(src, 0);
  if (ch !== 0 && ch !== 0xa) {
    let srcPos = 0;                                      // kept as the offset ebx - esi
    for (;;) {
      ch = cbyte(src, srcPos);
      const dstPos = srcPos;
      // UNVERIFIED: original can overflow dest here (X8): no capacity check; a typed-array store past the end is dropped.
      dest[dstPos] = ch;
      srcPos = (srcPos + 1) | 0;
      len = (len + 1) | 0;
      ch = cbyte(src, srcPos);
      if (ch === 0) break;
      if (ch === 0xa) break;
    }
  }
  // UNVERIFIED: original can overflow dest here (X8).
  dest[len] = 0;
  return len;
}

// Original: sub_468370 at 0x468370
// cdecl (plain ret): s0 = character code. For 0x20..0x7e returns the dword at 0x49ef10 + 4*s0 (read-only table,
// _globals.json 0x49ef10 "mutable": false), otherwise returns s0 unchanged.
/** Maps a printable character code through the 0x49ef10 table; others pass through. */
export function translateCharCode(charCode) {
    if (charCode > 0x7e || charCode < 0x20) {
        return charCode;
    }
    return ro_i32(0x49ef10 + Math.imul(charCode, 4));
}
