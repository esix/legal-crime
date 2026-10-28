// Text helpers: copying lines, tokenizing, number formatting, character translation and shadowed text drawing.
// <imports>
import { drawText, textWidth } from "../host/draw.ts";
import { cp1251Byte } from "../runtime/cp1251.ts";
import { G } from "../runtime/globals.ts";
import { cbyte, int8 } from "../runtime/mem.ts";
import { CTYPE, ctypeFlags, format, strlen } from "./crt.ts";
import { ALIGN_CENTER, ALIGN_RIGHT } from "./textStyle.ts";
// </imports>
import type { Surface } from "../host/display.ts";
import type { Font } from "../host/draw.ts";
import type { CText } from "../runtime/mem.ts";

// Original: sub_404fd8 at 0x404fd8
// Returns the count of leading spaces plus the length of the following non-space, non-NUL token.
// text is a byte view starting at the first byte to scan (callers pass a subarray of the input line).
/** Returns leading-space count plus the length of the next space-delimited token. */
export function measureNextToken(text: Uint8Array | Int8Array): number {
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
        let ch: number;
        do {
            wordPos = wordPos + 1;
            len = (len + 1) | 0;
            ch = text[wordPos];
        } while (ch !== 0 && ch !== 0x20);
    }
    return len;
}

// Original: sub_408ad0 at 0x408ad0
// Formats value with "%ld" and, for 4+ characters, puts a space before every group of three digits counted from
// the end (never before the first digit; a leading minus stays). The result is also kept in the global
// G.lastFormattedNumber (the original's static buffer).
/** Formats an integer with spaces between 3-digit groups. */
export function formatNumberWithSpaces(value: number): string {
    const digits = format("%ld", value);
    let text = digits;
    if (digits.length >= 4) {
        const negative = digits[0] === "-";
        text = negative ? "-" : "";
        for (let i = negative ? 1 : 0; i < digits.length; i++) {
            if (i > (negative ? 1 : 0) && (digits.length - i) % 3 === 0) text += " ";
            text += digits[i];
        }
    }
    G.lastFormattedNumber = text;
    return text;
}

// Original: sub_40f126 at 0x40f126
// text is a string-table entry (typed string | 0); a NULL text is never passed.
// colorIndex + ALIGN_CENTER (100) centres the text. Draws text with a 2-pixel shadow (colour 0x101010) and then in
// the colour picked by colorIndex, shortened until it fits maxWidth. fontIndex is a FONT, colorIndex a TEXT_COLOR
// (textStyle.ts); this colour table is not the one of drawShadowedTextAligned.
/** Draws width-clipped text with a dark shadow in a palette colour, optionally centred. */
export function drawShadowedText(surface: Surface | 0, text: CText | 0, x: number, y: number, maxWidth: number, fontIndex: number, colorIndex: number): void {
    if (surface === 0) {
        return; // the original returns a stale value here
    }
    let align: 'left' | 'center' | 'right' = 'left';
    if (colorIndex >= ALIGN_CENTER) {
        colorIndex -= ALIGN_CENTER;
        align = 'center';
    }
    const font = G.app.getFont(fontIndex);
    const len = fittingLength(font, text as CText, maxWidth);
    drawText(surface, text as CText, len, x + 2, y + 2, font, 0x101010, align);
    const COLORS = [0x00ff00, 0x4a4ad6, 0x7bf7ff, 0xc6ef8c, 0x184252];   // TEXT_COLOR, as COLORREFs
    drawText(surface, text as CText, len, x, y, font, COLORS[colorIndex] ?? 0x7bf7ff, align);
}

// Number of characters of `text` drawn in maxWidth: the longest prefix that fits, but at least one character.
// Like the original, a text that fits counts its terminating NUL too (an empty text draws just the NUL).
function fittingLength(font: Font, text: CText, maxWidth: number): number {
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
export function copyTextLine(dest: Uint8Array | Int8Array, src: CText): number {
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
// text is a string-table entry (typed string | 0); a NULL text is never passed.
// fontIndex + ALIGN_CENTER (100) centres the text, + ALIGN_RIGHT (200) right-aligns it. Draws text with a 2-pixel
// shadow (colour 0x101010, skipped when colorIndex is 5) and then in the colour picked by colorIndex, shortened until
// it fits maxWidth. fontIndex is a FONT, colorIndex an ALIGNED_TEXT_COLOR (textStyle.ts); this colour table is not
// the one of drawShadowedText.
/** Draws text clipped to a width with a drop shadow, alignment and colour by index. */
export function drawShadowedTextAligned(surface: Surface | 0, text: CText | 0, x: number, y: number, maxWidth: number, fontIndex: number, colorIndex: number): void {
    if (surface === 0) {
        return; // the original returns a stale value here
    }
    let align: 'left' | 'center' | 'right' = 'left';
    if (fontIndex >= ALIGN_RIGHT) {
        fontIndex -= ALIGN_RIGHT;
        align = 'right';
    } else if (fontIndex >= ALIGN_CENTER) {
        fontIndex -= ALIGN_CENTER;
        align = 'center';
    }
    const font = G.app.getFont(fontIndex);
    const len = fittingLength(font, text as CText, maxWidth);
    if (colorIndex !== 5) {
        drawText(surface, text as CText, len, x + 2, y + 2, font, 0x101010, align);
    }
    const COLORS = [0x00ff00, 0x0000ff, 0x00ffff, 0xff0000, 0x184252, 0x184252];   // ALIGNED_TEXT_COLOR, as COLORREFs
    drawText(surface, text as CText, len, x, y, font, COLORS[colorIndex] ?? 0x00ffff, align);
}

// Original: sub_437390 at 0x437390
// Skips leading ctype-space (CTYPE.SPACE) characters and returns the following run up to the next space or ';' with the
// position after it, or null when the text is exhausted or the token is empty (a ';').
/** Reads the next whitespace/';'-delimited token of text from pos. */
export function nextToken(text: string, pos: number): { token: string, end: number } | null {
    const isSpace = (ch: string) => (ctypeFlags(int8(cp1251Byte(ch))) & CTYPE.SPACE) !== 0;
    while (pos < text.length && isSpace(text[pos])) pos++;
    const start = pos;
    while (pos < text.length && !isSpace(text[pos]) && text[pos] !== ';') pos++;
    if (pos === start) return null;
    return { token: text.slice(start, pos), end: pos };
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
export function translateCharCode(charCode: number): number {
    if (charCode > 0x7e || charCode < 0x20) {
        return charCode;
    }
    return CHAR_TRANSLATION[charCode - 0x20];
}

// The first `count` lines of a text ("" past its end): the episode texts are read this way, a line at a time up to
// the next newline (the original's line-copy helpers sub_447a00, sub_464460, sub_466450).
export function textLines(text: string, count: number): string[] {
    const lines = text.split("\n");
    return Array.from({ length: count }, (_, i) => lines[i] ?? "");
}
