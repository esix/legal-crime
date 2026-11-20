// Measuring text, and drawing shapes on surfaces (their canvas 2D context). The game's text itself is HTML
// (src/ui/), but the game still measures text where the measurement is part of its state or decides what is shown
// (text box scrolling, tooltip and chat wrapping, the start-net ticker).
// Colours are COLORREF numbers (0x00BBGGRR; the PALETTERGB flag byte 0x02 the game sets is ignored). Text is a C
// string (a JS string or a cp1251 byte view) plus a character count; fonts are the game's font objects
// (CApp.getFont). Widths are sums of whole-pixel advances, as GDI measures them.
import { CP1251_CHARS } from "../runtime/cp1251.ts";
import { cbyte } from "../runtime/mem.ts";
import { cssFromColorref } from "./colors.ts";
import { makeFont } from "./fonts.ts";
import type { CText } from "../runtime/mem.ts";
import type { GdiFont } from "./fonts.ts";
import type { Surface } from "./display.ts";

/** A font object (fonts.ts makeFont): CSS font and lazily measured advance widths. */
export type Font = GdiFont;

/** An Arial font whose character cell is `height` pixels tall, with a CSS font weight (400 regular, 700 bold). */
export function createFont(height: number, weight: number): Font {
    return makeFont(height, weight, 0, "Arial");
}

// Canvas used only for measuring glyphs.
let measureCtx: CanvasRenderingContext2D | null = null;

/**
 * Advance width of one cp1251 byte in `font`: the canvas width rounded to whole pixels (GDI sums whole-pixel
 * advances without kerning).
 *
 * Divergence: canvas widths differ from Windows GDI Arial widths.
 */
export function advance(font: Font, b: number): number {
    if (font.adv === null) font.adv = new Int32Array(256).fill(-1);
    let a = font.adv[b];
    if (a < 0) {
        if (measureCtx === null) measureCtx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        measureCtx.font = font.css;
        a = Math.round(measureCtx.measureText(CP1251_CHARS[b]).width);
        font.adv[b] = a;
    }
    return a;
}

/** Width in pixels of the first `count` characters of `text`. */
export function textWidth(font: Font, text: CText, count: number): number {
    let w = 0;
    for (let i = 0; i < count; i++) w += advance(font, cbyte(text, i));
    return w;
}

/** Fills [left, right) x [top, bottom). */
export function fillRect(surface: Surface, left: number, top: number, right: number, bottom: number, color: number): void {
    if (right <= left || bottom <= top) return;
    surface.ctx.fillStyle = cssFromColorref(color);
    surface.ctx.fillRect(left, top, right - left, bottom - top);
}

/** The 1-pixel border of [left, right) x [top, bottom). */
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
// Assumption: Windows cosmetic pens draw PS_DASH as 18 on / 6 off and PS_DOT as 3 on / 3 off.
const DASHES = { dash: [18, 6], dot: [3, 3] };
export type LineStyle = "solid" | keyof typeof DASHES;

/**
 * A 1-pixel line from (x0, y0) to (x1, y1), excluding the end pixel.
 *
 * style: 'solid', 'dash' or 'dot'; the gaps of a styled line are filled with gapColor unless it is null.
 */
export function drawLine(surface: Surface, x0: number, y0: number, x1: number, y1: number, color: number,
    style: LineStyle = "solid", gapColor: number | null = null): void {
    const ctx = surface.ctx;
    const fg = cssFromColorref(color), bg = gapColor === null ? null : cssFromColorref(gapColor);
    const pattern = style === "solid" ? null : DASHES[style];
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
