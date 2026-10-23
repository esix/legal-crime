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
// Returns the count of leading spaces plus the length of the following non-space, non-NUL token.
// text is a byte view starting at the first byte to scan (callers pass a subarray of the input line).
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
    if (firstCh !== 0 && firstCh !== 0x20) {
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
// Formats value with "%ld" and, for 4+ characters, inserts a space before every group of three digits counted
// from the end (never before the first digit). The result is in the static buffer G.data_4a0dec.
/** Formats an integer with spaces between 3-digit groups into a static buffer. */
export function formatNumberWithSpaces(value) {
    const digits = new Uint8Array(0x50);
    let first = 1;
    // "%ld"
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
// colorIndex + 100 centres the text (TA_CENTER). Draws text with a 2-pixel shadow (colour 0x2101010) and then
// in the colour picked by colorIndex, shortened until it fits maxWidth.
/** Draws width-clipped text with a dark shadow in a palette colour, optionally centred. */
export function drawShadowedText(hdc, text, x, y, maxWidth, fontIndex, colorIndex) {
    let ebx = maxWidth;
    if (hdc === 0) {
        return; // the original returns a stale value here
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
    switch (ebx) {
        case 0:
            SetTextColor(hdc, 0x200ff00);
            break;
        case 1:
            SetTextColor(hdc, 0x24a4ad6);
            break;
        case 3:
            SetTextColor(hdc, 0x2c6ef8c);
            break;
        case 4:
            SetTextColor(hdc, 0x2184252);
            break;
        default:                                             // colour 2 and anything above 4
            SetTextColor(hdc, 0x27bf7ff);
            break;
    }
    TextOutA(hdc, x, y, text, len);
    SetTextColor(hdc, oldColor);
    SetTextAlign(hdc, oldAlign);
    SetBkMode(hdc, oldBkMode);
    SelectObject(hdc, oldFont);
    return; // the original returns a stale value here
}

// Original: sub_419210 at 0x419210
// Copies characters up to (not including) the first NUL or '\n', writes a terminating NUL and returns the
// number of characters copied.
/** Copies src up to the first NUL or newline into dest, NUL-terminates, returns length. */
export function copyTextLineAlt(dest, src) {
    let count = 0;
    let ch = cbyte(src, 0);
    if (ch !== 0 && ch !== 0xa) {
        let srcPos = 0;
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
// fontIndex + 100 centres the text (TA_CENTER), + 200 right-aligns it (TA_RIGHT). Draws text with a 2-pixel
// shadow (colour 0x2101010, skipped when colorIndex is 5) and then in the colour picked by colorIndex.
/** Draws text clipped to a width with a drop shadow, alignment and colour by index. */
export function drawShadowedTextAligned(hdc, text, x, y, maxWidth, fontIndex, colorIndex) {
    let value = maxWidth;
    if (hdc === 0) {
        return; // the original returns a stale value here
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
    switch (value) {
        case 0:
            SetTextColor(hdc, 0x200ff00);
            break;
        case 1:
            SetTextColor(hdc, 0x20000ff);
            break;
        case 3:
            SetTextColor(hdc, 0x2ff0000);
            break;
        case 4:
        case 5:
            SetTextColor(hdc, 0x2184252);
            break;
        default:                                             // colour 2 and anything above 5
            SetTextColor(hdc, 0x200ffff);
            break;
    }
    TextOutA(hdc, x, y, text, len);
    SetTextColor(hdc, oldColor);
    SetTextAlign(hdc, oldAlign);
    SetBkMode(hdc, oldBkMode);
    SelectObject(hdc, oldFont);
    return; // the original returns a stale value here
}

// CRT ctype flags byte (_ctype + 1 at 0x49f45d) for a sign-extended char c. Negative c reads before the table;
// the bytes 0x49f424..0x49f427 there are the live rand seed G.data_49f424, the rest is read-only image data.
// Same read as the private ctype lookup in crt.js.
export function ctypeFlags(c) {
    const va = (0x49f45d + c) | 0;
    if (va >= 0x49f424 && va < 0x49f428) return (G.data_49f424 >>> ((va - 0x49f424) * 8)) & 0xff;
    return ro_u8(va);
}

// Original: sub_437390 at 0x437390
// Skips leading ctype-space (bit 0x8) characters, copies the following run up to the next space or ';' into outToken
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
// Copies src into dst up to (not including) the first '\0' or '\n', NUL-terminates dst and returns the
// number of bytes copied.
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
                if (ch === 0xa) break;
            }
        }
    }
    dst[len] = 0;
    // UNVERIFIED: the original can overflow dst here (no capacity check)
    return len;
}

// Original: sub_464460 at 0x464460
// Copies src up to (not including) the first NUL or '\n' into dest, NUL-terminates dest and returns the number
// of characters copied. The only caller passes a 0x100-byte dest and a view into a 0x1000-byte buffer.
/** Copies src up to the first NUL or newline into dest, NUL-terminates, returns the count. */
export function copyTextLine(dest, src) {
  let len = 0;
  let ch = cbyte(src, 0);
  if (ch !== 0 && ch !== 0xa) {
    let srcPos = 0;
    for (;;) {
      ch = cbyte(src, srcPos);
      const dstPos = srcPos;
      // UNVERIFIED: the original can overflow dest here (no capacity check); a typed-array store past the end is dropped.
      dest[dstPos] = ch;
      srcPos = (srcPos + 1) | 0;
      len = (len + 1) | 0;
      ch = cbyte(src, srcPos);
      if (ch === 0) break;
      if (ch === 0xa) break;
    }
  }
  // UNVERIFIED: the original can overflow dest here.
  dest[len] = 0;
  return len;
}

// Original: sub_468370 at 0x468370
// For 0x20..0x7e returns the dword at 0x49ef10 + 4 * charCode (read-only table), otherwise returns charCode
// unchanged.
/** Maps a printable character code through the 0x49ef10 table; others pass through. */
export function translateCharCode(charCode) {
    if (charCode > 0x7e || charCode < 0x20) {
        return charCode;
    }
    return ro_i32(0x49ef10 + Math.imul(charCode, 4));
}
