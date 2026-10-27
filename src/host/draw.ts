// Drawing text and shapes on surfaces (their canvas 2D context).
// Colours are COLORREF numbers (0x00BBGGRR; the PALETTERGB flag byte 0x02 the game sets is ignored). Text is a C
// string (a JS string or a cp1251 byte view) plus a character count; fonts are the game's font objects
// (CApp.getFont). Widths are sums of whole-pixel advances, as GDI measures them, so word wrapping and centring
// match what is drawn.
import { cbyte } from '../runtime/mem.ts';
import { cssFromColorref } from './colors.ts';
import { makeFont } from './dc.ts';
import type { GdiFont } from './dc.ts';
import type { Surface } from './display.ts';

/** A font object (dc.ts makeFont): CSS font, ascent and lazily measured advance widths. */
export type Font = GdiFont;

/** A C string: a JS string or a cp1251 byte view (read with runtime/mem.ts cbyte). */
export type CText = string | Uint8Array | Int8Array;

// An Arial font whose character cell is `height` pixels tall, with a CSS font weight (400 regular, 700 bold).
export function createFont(height: number, weight: number): Font {
    return makeFont(height, weight, 0, 'Arial');
}

// cp1251 byte -> character, for measuring and drawing text one byte at a time (runtime/cp1251.ts converts whole
// strings). One character per byte (single-byte charset).
export const CP1251 = (() => {
    const all = new Uint8Array(256);
    for (let i = 0; i < 256; i++) all[i] = i;
    const s = new TextDecoder('windows-1251').decode(all);
    const t: string[] = [];
    for (let i = 0; i < 256; i++) t.push(s[i]);
    return t;
})();

// The first `count` bytes of a C string.
export function textBytes(p: CText, count: number): number[] {
    const out: number[] = new Array(count);
    for (let i = 0; i < count; i++) out[i] = cbyte(p, i);
    return out;
}

// Canvas used only for measuring glyphs.
let measureCtx: CanvasRenderingContext2D | null = null;

// Advance width of one cp1251 byte in `font`: the canvas width rounded to whole pixels (GDI sums whole-pixel
// advances without kerning).
// UNVERIFIED: canvas widths differ from Windows GDI Arial widths.
export function advance(font: Font, b: number): number {
    if (font.adv === null) font.adv = new Int32Array(256).fill(-1);
    let a = font.adv[b];
    if (a < 0) {
        if (measureCtx === null) measureCtx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
        measureCtx.font = font.css;
        a = Math.round(measureCtx.measureText(CP1251[b]).width);
        font.adv[b] = a;
    }
    return a;
}

// Width in pixels of the first `count` characters of `text`.
export function textWidth(font: Font, text: CText, count: number): number {
    let w = 0;
    for (let i = 0; i < count; i++) w += advance(font, cbyte(text, i));
    return w;
}

// Draws `count` characters of `text` with the top of the character cell at y. align: 'left' (x is the left edge),
// 'center' or 'right'.
export function drawText(surface: Surface, text: CText, count: number, x: number, y: number, font: Font, color: number,
    align: 'left' | 'center' | 'right' = 'left'): void {
    if (count <= 0) return;
    const bytes = textBytes(text, count);
    let x0 = x | 0;
    if (align !== 'left') {
        let cx = 0;
        for (const b of bytes) cx += advance(font, b);
        x0 -= align === 'center' ? cx >> 1 : cx;
    }
    const ctx = surface.ctx;
    ctx.font = font.css;
    ctx.fillStyle = cssFromColorref(color);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const baseline = (y | 0) + font.ascent;
    let pen = 0;
    for (const b of bytes) {
        ctx.fillText(CP1251[b], x0 + pen, baseline);
        pen += advance(font, b);
    }
}

// Fills [left, right) x [top, bottom).
export function fillRect(surface: Surface, left: number, top: number, right: number, bottom: number, color: number): void {
    if (right <= left || bottom <= top) return;
    surface.ctx.fillStyle = cssFromColorref(color);
    surface.ctx.fillRect(left, top, right - left, bottom - top);
}

// The 1-pixel border of [left, right) x [top, bottom).
export function frameRect(surface: Surface, left: number, top: number, right: number, bottom: number, color: number): void {
    if (right <= left || bottom <= top) return;
    const ctx = surface.ctx;
    ctx.fillStyle = cssFromColorref(color);
    ctx.fillRect(left, top, right - left, 1);
    ctx.fillRect(left, bottom - 1, right - left, 1);
    ctx.fillRect(left, top, 1, bottom - top);
    ctx.fillRect(right - 1, top, 1, bottom - top);
}

// Line dash patterns (on, off, ... in pixels), as Windows draws cosmetic dashed and dotted pens.
// UNVERIFIED: Windows cosmetic PS_DASH 18 on / 6 off and PS_DOT 3 on / 3 off are assumed.
const DASHES = { dash: [18, 6], dot: [3, 3] };
export type LineStyle = 'solid' | keyof typeof DASHES;

// A 1-pixel line from (x0, y0) to (x1, y1), excluding the end pixel. style: 'solid', 'dash' or 'dot'; the gaps of
// a styled line are filled with gapColor unless it is null.
export function drawLine(surface: Surface, x0: number, y0: number, x1: number, y1: number, color: number,
    style: LineStyle = 'solid', gapColor: number | null = null): void {
    const ctx = surface.ctx;
    const fg = cssFromColorref(color), bg = gapColor === null ? null : cssFromColorref(gapColor);
    const pattern = style === 'solid' ? null : DASHES[style];
    const period = pattern === null ? 0 : pattern[0] + pattern[1];
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    for (let n = 0; x0 !== x1 || y0 !== y1; n++) {
        const on = pattern === null || n % period < pattern[0];
        if (on || bg !== null) {
            ctx.fillStyle = on ? fg : bg!;
            ctx.fillRect(x0, y0, 1, 1);
        }
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
    }
}
