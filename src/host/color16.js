// 16-bit pixel format and colour conversion shared by DirectDraw and GDI. Host helpers, not original functions.
// Pixel format is RGB565: dwRGBBitCount 16, R 0xF800, G 0x07E0, B 0x001F.
// UNVERIFIED: the reference machine's 16-bit DirectDraw format is assumed to be 565 (dgVoodoo).

export const PIXEL_BITS = 16;              // dwRGBBitCount (the game reads it from DDSURFACEDESC)
export const R_MASK = 0xf800;              // dwRBitMask
export const G_MASK = 0x07e0;              // dwGBitMask
export const B_MASK = 0x001f;              // dwBBitMask

// COLORREF → 16-bit pixel: byte 3 ignored (0x02 PALETTERGB treated as RGB on a non-palette device);
// r = c & 0xff, g = (c >> 8) & 0xff, b = (c >> 16) & 0xff; ((r>>3)<<11) | ((g>>2)<<5) | (b>>3).
// UNVERIFIED: truncation vs the reference display driver's rounding.
export function pixelFromColorref(c) {
    const r = c & 0xff;
    const g = (c >>> 8) & 0xff;
    const b = (c >>> 16) & 0xff;
    return ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
}

// 16-bit pixel → COLORREF (bit replication): r = (p>>11)<<3 | (p>>13), g = ((p>>5)&63)<<2 | ((p>>9)&3),
// b = (p&31)<<3 | ((p>>2)&7). Hard requirement: pixelFromColorref(colorrefFromPixel(p)) === p for every p.
export function colorrefFromPixel(p) {
    p &= 0xffff;
    const r = ((p >> 11) << 3) | (p >> 13);
    const g = (((p >> 5) & 63) << 2) | ((p >> 9) & 3);
    const b = ((p & 31) << 3) | ((p >> 2) & 7);
    return r | (g << 8) | (b << 16);
}

// 24-bpp DIB pixel (bytes B, G, R) → 16-bit pixel, the same rule as pixelFromColorref (StretchBlt /
// StretchDIBits must use the same conversion as SetPixel so colour keys such as 0x4a374f match).
export function pixelFromBGR(b, g, r) {
    return ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
}

// Host byte order. Surface memory is little-endian 16-bit pixels, and the host also keeps a
// Uint16Array view of it; that view only matches the little-endian layout on a little-endian platform.
export const HOST_LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
if (!HOST_LITTLE_ENDIAN) {
    throw new Error('color16: big-endian host is not supported (surface memory is little-endian, host-layer.md §4.2)');
}

// Presentation lookup table (565 → RGBA8888 for canvas), bit replication as in colorrefFromPixel.
// One 32-bit ImageData word per 16-bit pixel (little-endian RGBA byte order → 0xAABBGGRR).
export const RGBA_FROM_PIXEL = (() => {
    const lut = new Uint32Array(0x10000);
    for (let p = 0; p < 0x10000; p++) {
        const c = colorrefFromPixel(p);          // 0x00BBGGRR
        lut[p] = (0xff000000 | c) >>> 0;         // alpha 0xff
    }
    return lut;
})();
