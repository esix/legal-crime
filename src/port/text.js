// Text helpers: copying lines, tokenizing, number formatting, character translation and shadowed text drawing.
// <imports>
import { drawText, textWidth } from "../host/draw.js";
import { G } from "../runtime/globals.js";
import { ro_u8 } from "../runtime/image.js";
import { cadd, cbyte, csbyte } from "../runtime/mem.js";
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
// colorIndex + 100 centres the text. Draws text with a 2-pixel shadow (colour 0x101010) and then in the colour
// picked by colorIndex, shortened until it fits maxWidth.
/** Draws width-clipped text with a dark shadow in a palette colour, optionally centred. */
export function drawShadowedText(surface, text, x, y, maxWidth, fontIndex, colorIndex) {
    if (surface === 0) {
        return; // the original returns a stale value here
    }
    let align = 'left';
    if (colorIndex >= 100) {
        colorIndex -= 100;
        align = 'center';
    }
    const font = G.data_477994.getFont(fontIndex);
    const len = fittingLength(font, text, maxWidth);
    drawText(surface, text, len, x + 2, y + 2, font, 0x101010, align);
    const COLORS = [0x00ff00, 0x4a4ad6, 0x7bf7ff, 0xc6ef8c, 0x184252];
    drawText(surface, text, len, x, y, font, COLORS[colorIndex] ?? 0x7bf7ff, align);
}

// Number of characters of `text` drawn in maxWidth: the longest prefix that fits, but at least one character.
// Like the original, a text that fits counts its terminating NUL too (an empty text draws just the NUL).
function fittingLength(font, text, maxWidth) {
    let len = strlen(text) + 1;
    if (len > 1) {
        do {
            len--;
        } while (textWidth(font, text, len) > maxWidth && len > 1);
    }
    return len;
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
// fontIndex + 100 centres the text, + 200 right-aligns it. Draws text with a 2-pixel shadow (colour 0x101010,
// skipped when colorIndex is 5) and then in the colour picked by colorIndex, shortened until it fits maxWidth.
/** Draws text clipped to a width with a drop shadow, alignment and colour by index. */
export function drawShadowedTextAligned(surface, text, x, y, maxWidth, fontIndex, colorIndex) {
    if (surface === 0) {
        return; // the original returns a stale value here
    }
    let align = 'left';
    if (fontIndex >= 200) {
        fontIndex -= 200;
        align = 'right';
    } else if (fontIndex >= 100) {
        fontIndex -= 100;
        align = 'center';
    }
    const font = G.data_477994.getFont(fontIndex);
    const len = fittingLength(font, text, maxWidth);
    if (colorIndex !== 5) {
        drawText(surface, text, len, x + 2, y + 2, font, 0x101010, align);
    }
    const COLORS = [0x00ff00, 0x0000ff, 0x00ffff, 0xff0000, 0x184252, 0x184252];
    drawText(surface, text, len, x, y, font, COLORS[colorIndex] ?? 0x00ffff, align);
}

// CRT ctype flags for characters 0..127 (byte table _ctype + 1 at 0x49f45d): 0x01 upper, 0x02 lower, 0x04 digit,
// 0x08 space, 0x10 punctuation, 0x20 control, 0x40 blank, 0x80 hex digit.
const CTYPE_FLAGS = [
    0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x28, 0x28, 0x28, 0x28, 0x28, 0x20, 0x20,
    0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20,
    0x48, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01,
    0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0x82, 0x82, 0x82, 0x82, 0x82, 0x82, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02,
    0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x10, 0x10, 0x10, 0x10, 0x20,
];

// CRT ctype flags byte for a sign-extended char c. Negative c reads before the table (unrelated image data);
// the bytes 0x49f424..0x49f427 there are the live rand seed G.data_49f424, the rest is read-only image data.
// Same read as the private ctype lookup in crt.js.
export function ctypeFlags(c) {
    if (c >= 0 && c < 128) return CTYPE_FLAGS[c];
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

// Latin -> cp1251 Cyrillic keyboard layout map for character codes 0x20..0x7e (int32 table at 0x49ef90, entry
// charCode - 0x20).
const CHAR_TRANSLATION = [
    32, 33, 221, 185, 59, 37, 63, 253, 40, 41, 42, 43, 225, 45, 254, 46,
    48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 198, 230, 193, 61, 222, 44,
    34, 212, 200, 209, 194, 211, 192, 207, 208, 216, 206, 203, 196, 220, 210, 217,
    199, 201, 202, 219, 197, 195, 204, 214, 215, 205, 223, 245, 92, 250, 58, 95,
    184, 244, 232, 241, 226, 243, 224, 239, 240, 248, 238, 235, 228, 252, 242, 249,
    231, 233, 234, 251, 229, 227, 236, 246, 247, 237, 255, 213, 47, 218, 168,
];

// Original: sub_468370 at 0x468370
// For 0x20..0x7e returns CHAR_TRANSLATION[charCode - 0x20], otherwise returns charCode unchanged.
/** Maps a printable character code through the keyboard layout table; others pass through. */
export function translateCharCode(charCode) {
    if (charCode > 0x7e || charCode < 0x20) {
        return charCode;
    }
    return CHAR_TRANSLATION[charCode - 0x20];
}
