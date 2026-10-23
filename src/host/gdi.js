// The GDI32 calls the game still makes: GetStockObject (the window class brush), the pixel reads/writes of
// ddColorMatch and StretchDIBits. Text and shapes are drawn with ./draw.js, pictures are loaded with
// loadPictureSurface (./ddraw.js). Only the parameters the game actually uses are supported; anything else throws.
//
// Handles are host objects from ./dc.js, compared with ===. Invalid handle values the game can pass: 0, -1.
// All drawing goes to the canvas of the DC's surface (dc.surf.ctx, read at call time so Flip's swap is honoured).
import { cbyte, rd16u, rd32 } from '../runtime/mem.js';
import { cssFromColorref } from './color16.js';
import { STOCK_BLACK_BRUSH, STOCK_BLACK_PEN, STOCK_SYSTEM_FONT, STOCK_WHITE_BRUSH, isGdi } from './dc.js';

const SRCCOPY = 0xcc0020;                  // wingdi.h
const DIB_RGB_COLORS = 0;                  // wingdi.h
const CLR_INVALID = 0xffffffff | 0;        // wingdi.h

// ---- helpers ----------------------------------------------------------------------------------------

// Surface of a surface DC.
function dcSurface(hdc, api) {
    if (!isGdi(hdc, 'dc')) throw new Error(api + ': invalid HDC');
    return hdc.surf;
}

// One pixel in a COLORREF colour (PALETTERGB 0x02xxxxxx treated as RGB).
function plot(surf, x, y, color) {
    surf.ctx.fillStyle = cssFromColorref(color);
    surf.ctx.fillRect(x, y, 1, 1);
}

// ======================================================================================================
// Objects
// ======================================================================================================

// GetStockObject — the game only asks for BLACK_BRUSH (4), for the window class background.
export function GetStockObject(i) {
    switch (i) {
        case 0: return STOCK_WHITE_BRUSH;   // WHITE_BRUSH (also the default brush)
        case 4: return STOCK_BLACK_BRUSH;   // BLACK_BRUSH — the only index the game passes
        case 7: return STOCK_BLACK_PEN;     // BLACK_PEN (default pen)
        case 13: return STOCK_SYSTEM_FONT;  // SYSTEM_FONT (default font)
        default:
            throw new Error('GetStockObject(' + i + '): index not used by the game (only 4)');
    }
}

// ======================================================================================================
// Drawing
// ======================================================================================================

// SetPixel — used by ddColorMatch on pixel (0,0). Writes the colour at (x,y); returns the COLORREF set.
export function SetPixel(hdc, x, y, color) {
    const surf = dcSurface(hdc, 'SetPixel');
    if (x < 0 || y < 0 || x >= surf.w || y >= surf.h) return CLR_INVALID;   // outside the surface (clipped)
    plot(surf, x, y, color);
    return color & 0xffffff;
}

// GetPixel — used by ddColorMatch. Returns the COLORREF at (x,y); out of bounds → CLR_INVALID.
export function GetPixel(hdc, x, y) {
    const surf = dcSurface(hdc, 'GetPixel');
    if (x < 0 || y < 0 || x >= surf.w || y >= surf.h) return CLR_INVALID;
    const d = surf.ctx.getImageData(x, y, 1, 1).data;
    return d[0] | (d[1] << 8) | (d[2] << 16);
}

// StretchDIBits — used by CDib: StretchDIBits(surfaceDC, x, y, dw, dh, 0, 0, srcW, srcH, lpBits
// (blob.subarray(0x428)), lpbmi (Uint8Array blob: 8-bpp BITMAPINFOHEADER + RGBQUAD[256]), DIB_RGB_COLORS, SRCCOPY).
// Convert the 8-bpp DIB through its RGBQUAD table into the surface rect; bottom-up if biHeight>0.
// Return the number of scan lines (srcH).
export function StretchDIBits(hdc, xDest, yDest, wDest, hDest, xSrc, ySrc, wSrc, hSrc, lpBits, lpbmi, iUsage, rop) {
    const surf = dcSurface(hdc, 'StretchDIBits');
    if (rop !== SRCCOPY || iUsage !== DIB_RGB_COLORS) {
        throw new Error('StretchDIBits: only DIB_RGB_COLORS + SRCCOPY are used by the game (sub_408382)');
    }
    const biSize = rd32(lpbmi, 0x0);
    const biWidth = rd32(lpbmi, 0x4);
    const biHeight = rd32(lpbmi, 0x8);
    const biBitCount = rd16u(lpbmi, 0xe);
    const biCompression = rd32(lpbmi, 0x10);
    if (biBitCount !== 8 || biCompression !== 0) {
        throw new Error('StretchDIBits: only 8-bpp BI_RGB DIBs are used by the game');
    }
    if (wDest <= 0 || hDest <= 0 || wSrc <= 0 || hSrc <= 0) {
        throw new Error('StretchDIBits: non-positive extents are not used by the game (UNVERIFIED)');
    }
    // RGBQUAD table at lpbmi + biSize (B, G, R, reserved) → RGBA.
    const lut = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        const o = biSize + i * 4;
        lut[i] = (0xff000000 | (cbyte(lpbmi, o) << 16) | (cbyte(lpbmi, o + 1) << 8) | cbyte(lpbmi, o + 2)) >>> 0;
    }
    const absH = biHeight < 0 ? -biHeight : biHeight;
    const bottomUp = biHeight > 0;
    const stride = (biWidth + 3) & ~3;      // 8-bpp rows are DWORD aligned
    const img = surf.ctx.getImageData(xDest, yDest, wDest, hDest);
    const d32 = new Uint32Array(img.data.buffer, img.data.byteOffset, wDest * hDest);
    // Win32 SDK: for a bottom-up DIB the source origin (xSrc, ySrc) is the lower-left corner. Top-down source row of
    // dest row j = (bottomUp ? absH - (ySrc + hSrc) : ySrc) + scaled j.
    const top = bottomUp ? absH - (ySrc + hSrc) : ySrc;
    for (let j = 0; j < hDest; j++) {
        // UNVERIFIED: unequal source/destination sizes use nearest-pixel sampling (BLACKONWHITE not emulated).
        const ty = top + (hDest === hSrc ? j : Math.floor((j * hSrc) / hDest));
        if (ty < 0 || ty >= absH) continue;
        const row = (bottomUp ? absH - 1 - ty : ty) * stride;
        for (let i = 0; i < wDest; i++) {
            const xs = xSrc + (wDest === wSrc ? i : Math.floor((i * wSrc) / wDest));
            if (xs < 0 || xs >= biWidth) continue;
            d32[j * wDest + i] = lut[cbyte(lpBits, row + xs)];
        }
    }
    surf.ctx.putImageData(img, xDest, yDest);
    return hSrc;
}
