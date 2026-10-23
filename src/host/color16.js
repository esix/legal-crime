// The 16-bit RGB565 format the game sees (surface descriptions, Lock copies, fill colours and colour keys) and the
// conversions to canvas colours. Host helpers, not original functions.
// Pixel format is RGB565: dwRGBBitCount 16, R 0xF800, G 0x07E0, B 0x001F.
// UNVERIFIED: the reference machine's 16-bit DirectDraw format is assumed to be 565 (dgVoodoo).

export const PIXEL_BITS = 16;              // dwRGBBitCount (the game reads it from DDSURFACEDESC)
export const R_MASK = 0xf800;              // dwRBitMask
export const G_MASK = 0x07e0;              // dwGBitMask
export const B_MASK = 0x001f;              // dwBBitMask

// 16-bit pixel → COLORREF (bit replication): r = (p>>11)<<3 | (p>>13), g = ((p>>5)&63)<<2 | ((p>>9)&3),
// b = (p&31)<<3 | ((p>>2)&7). Converting back with pixelFromBGR gives p again.
export function colorrefFromPixel(p) {
    p &= 0xffff;
    const r = ((p >> 11) << 3) | (p >> 13);
    const g = (((p >> 5) & 63) << 2) | ((p >> 9) & 3);
    const b = ((p & 31) << 3) | ((p >> 2) & 7);
    return r | (g << 8) | (b << 16);
}

// COLORREF (0x00BBGGRR) → RGB565 by truncation, as the 16-bit DirectDraw surface stored it.
export function rgb565(c) {
    return pixelFromBGR((c >>> 16) & 0xff, (c >>> 8) & 0xff, c & 0xff);
}

// CSS colours for canvas drawing.
const hex2 = (v) => v.toString(16).padStart(2, '0');
export function cssFromColorref(c) {
    return '#' + hex2(c & 0xff) + hex2((c >>> 8) & 0xff) + hex2((c >>> 16) & 0xff);
}
export function cssFromPixel(p) {
    return cssFromColorref(colorrefFromPixel(p));
}

// 8-bit B, G, R → 16-bit pixel (truncation): how Lock copies show canvas pixels to the game.
export function pixelFromBGR(b, g, r) {
    return ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
}

// Host byte order. Lock copies are little-endian 16-bit pixels, and the host also keeps a
// Uint16Array view of it; that view only matches the little-endian layout on a little-endian platform.
export const HOST_LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
if (!HOST_LITTLE_ENDIAN) {
    throw new Error('color16: big-endian host is not supported (surface memory is little-endian)');
}

// 565 → RGBA8888 lookup table (for writing Lock copies back to a canvas), bit replication as in colorrefFromPixel.
// One 32-bit ImageData word per 16-bit pixel (little-endian RGBA byte order → 0xAABBGGRR).
export const RGBA_FROM_PIXEL = (() => {
    const lut = new Uint32Array(0x10000);
    for (let p = 0; p < 0x10000; p++) {
        const c = colorrefFromPixel(p);          // 0x00BBGGRR
        lut[p] = (0xff000000 | c) >>> 0;         // alpha 0xff
    }
    return lut;
})();
