// Colours. The game keeps a few colours as 16-bit RGB565 values (the minimap colour table, fill colours), as the
// original's 16-bit DirectDraw surfaces stored them; it passes everything else as COLORREF numbers (0x00BBGGRR).
// These helpers convert both to canvas colours.

/** COLORREF → RGB565 by truncation, as a 16-bit DirectDraw surface stored it. */
export function rgb565(c: number): number {
    const r = c & 0xff, g = (c >>> 8) & 0xff, b = (c >>> 16) & 0xff;
    return ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
}

/** RGB565 → COLORREF, widening each channel by bit replication (white stays white, black stays black). */
function colorrefFromRgb565(p: number): number {
    p &= 0xffff;
    const r = ((p >> 11) << 3) | (p >> 13);
    const g = (((p >> 5) & 63) << 2) | ((p >> 9) & 3);
    const b = ((p & 31) << 3) | ((p >> 2) & 7);
    return r | (g << 8) | (b << 16);
}

const hex2 = (v: number): string => v.toString(16).padStart(2, "0");

/** CSS colour of a COLORREF (the PALETTERGB flag byte 0x02 the game sets is ignored). */
export function cssFromColorref(c: number): string {
    return "#" + hex2(c & 0xff) + hex2((c >>> 8) & 0xff) + hex2((c >>> 16) & 0xff);
}

/** CSS colour of an RGB565 value. */
export function cssFromPixel(p: number): string {
    return cssFromColorref(colorrefFromRgb565(p));
}

/** Opaque RGBA word of an RGB565 value, for ImageData pixels viewed as a little-endian Uint32Array (0xAABBGGRR). */
export function rgbaFromRgb565(p: number): number {
    return (0xff000000 | colorrefFromRgb565(p)) >>> 0;
}
