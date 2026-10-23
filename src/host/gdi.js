// The GDI32 calls the game still makes: font creation, the memory DC used to load pictures into surfaces, the
// pixel reads/writes of ddColorMatch and StretchDIBits. Text and shapes are drawn with ./draw.js. Only the
// parameters the game actually uses are supported; anything else throws.
//
// Handles are host objects from ./dc.js, compared with ===. Invalid handle values the game can pass: 0, -1.
// All drawing goes to the canvas of the DC's surface (dc.surf.ctx, read at call time so Flip's swap is honoured).
import { cbyte, rd16u, rd32 } from '../runtime/mem.js';
import { cssFromColorref } from './color16.js';
import { findPicture } from './pictures.ts';
import { cstrToJs } from './text.js';
import { STOCK_BLACK_BRUSH, STOCK_BLACK_PEN, STOCK_SYSTEM_FONT, STOCK_WHITE_BRUSH, createMemoryDC, isGdi, isGdiObject, makeBrush, makeFont, makePen } from './dc.js';

const SRCCOPY = 0xcc0020;                  // wingdi.h
const DIB_RGB_COLORS = 0;                  // wingdi.h
const CLR_INVALID = 0xffffffff | 0;        // wingdi.h

// ---- helpers ----------------------------------------------------------------------------------------

// Surface of a surface DC. The game never draws into a memory DC (it uses one only as a StretchBlt source).
function dcSurface(hdc, api) {
    if (!isGdi(hdc, 'dc')) throw new Error(api + ': invalid HDC');
    if (hdc.surf === 0) throw new Error(api + ': drawing into a memory DC is not used by the game');
    return hdc.surf;
}

// One pixel in a COLORREF colour (PALETTERGB 0x02xxxxxx treated as RGB).
function plot(surf, x, y, color) {
    surf.ctx.fillStyle = cssFromColorref(color);
    surf.ctx.fillRect(x, y, 1, 1);
}

// NUL-terminated face name: image address (the game passes 0x478a96 "Arial") or byte view.
function cstrBytes(p) {
    const out = [];
    for (let i = 0; ; i++) {
        const b = cbyte(p, i);
        if (b === 0) break;
        out.push(b);
    }
    return out;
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

// CreateFontA — the game creates five fonts at startup:
// (h=0xe, w400), (0x10, 500), (0x18, 700), (0x10, 700), (0x1c, 700); width/escapement/orientation 0,
// italic/underline/strikeout 0, RUSSIAN_CHARSET 0xcc, PROOF_QUALITY 2, VARIABLE_PITCH 2, face "Arial" (0x478a96).
// Return a font object {height (cell height), weight, faceName}.
export function CreateFontA(cHeight, cWidth, cEscapement, cOrientation, cWeight, bItalic, bUnderline, bStrikeOut,
    iCharSet, iOutPrecision, iClipPrecision, iQuality, iPitchAndFamily, pszFaceName) {
    if (cHeight === 0 || cWidth !== 0 || cEscapement !== 0 || cOrientation !== 0 || bUnderline !== 0 || bStrikeOut !== 0) {
        throw new Error('CreateFontA: parameters not used by the game');
    }
    const face = new TextDecoder('windows-1251').decode(new Uint8Array(cstrBytes(pszFaceName)));
    // UNVERIFIED: charset (cp1251 bytes are decoded in TextOutA), precision, quality (PROOF_QUALITY:
    // glyphs are thresholded to the exact text colour in TextOutA) and pitch/family have no canvas equivalent.
    // A CSS weight of 500 renders with whatever face the browser matches (GDI would pick regular Arial).
    return makeFont(cHeight, cWeight, bItalic, face);
}

// CreateCompatibleDC — the game creates a memory DC as a StretchBlt source.
// Return a memory-DC host object (default selected 1x1 mono bitmap; default DC state).
export function CreateCompatibleDC(hdc) {
    return createMemoryDC();
}

// DeleteDC — result ignored by the game. Drop the memory DC; return 1.
export function DeleteDC(hdc) {
    return isGdi(hdc, 'dc') ? 1 : 0;
}

// DeleteObject — called on brushes, pens, picture bitmaps (may be -1), the five fonts and palettes (on an
// unreachable path); results ignored. No-op; return 1, or 0 for an invalid handle (-1).
export function DeleteObject(h) {
    if (!isGdiObject(h) || h.gdi === 'dc') return 0;
    return 1;
}

// SelectObject — the game selects fonts and pens into surface DCs and a bitmap into the memory DC. Swap the DC's
// current object of the handle's kind and return the previous one; invalid handle → 0 (NULL).
export function SelectObject(hdc, h) {
    if (!isGdi(hdc, 'dc') || !isGdiObject(h)) return 0;
    let prev;
    switch (h.gdi) {
        case 'font': prev = hdc.font; hdc.font = h; return prev;
        case 'pen': prev = hdc.pen; hdc.pen = h; return prev;
        case 'brush': prev = hdc.brush; hdc.brush = h; return prev;
        case 'bitmap':
            if (hdc.surf !== 0) {
                throw new Error('SelectObject: a bitmap into a surface DC is not used by the game');
            }
            prev = hdc.bitmap; hdc.bitmap = h; return prev;
        default:
            return 0;                       // palettes / DCs cannot be selected with SelectObject
    }
}

// GetObjectA — the game calls GetObjectA(hbm, 0x18, W32_BITMAP) and reads bmWidth and bmHeight; hbm may be -1.
// For a DIB-section HBITMAP fill bmType 0, bmWidth, bmHeight,
// bmWidthBytes (stride), bmPlanes 1, bmBitsPixel 24, bmBits (the bits view); return 0x18. Invalid handle (-1 or
// non-bitmap): write nothing, return 0.
export function GetObjectA(h, c, pv) {
    if (!isGdi(h, 'bitmap')) return 0;
    if (c < 0x18) throw new Error('GetObjectA: buffer smaller than BITMAP is not used by the game (0x18)');
    pv.field_0x0 = 0;                       // bmType
    pv.field_0x4 = h.w;                     // bmWidth
    pv.field_0x8 = h.h;                     // bmHeight
    pv.field_0xc = h.stride;                // bmWidthBytes
    pv.field_0x10 = 1;                      // bmPlanes (u16)
    pv.field_0x12 = h.bpp;                  // bmBitsPixel (u16)
    pv.field_0x14 = h.bits;                 // bmBits (byte view)
    return 0x18;
}

// The game's bitmap loader: HBITMAP holding the picture `name` ("Pics\\X.bmp", shipped as assets/PICS/X.png), or
// -1 when there is no such picture. It is drawn with StretchBlt through a memory DC.
export function loadPictureBitmap(name) {
    const pic = findPicture(cstrToJs(name));
    if (!pic) return -1;
    const w = pic.width, h = pic.height;
    return { gdi: 'bitmap', w, h, bottomUp: false, bpp: 24, stride: (w * 3 + 3) & ~3, bits: 0, image: pic.image };
}

// CreatePalette — only called on an unreachable palette branch of the screen loaders, with a W32_LOGPALETTE
// (palVersion field_0x0, palNumEntries field_0x2, palPalEntry[] field_0x4). Return a palette host object holding
// the LOGPALETTE entries.
export function CreatePalette(plpal) {
    const n = plpal.field_0x2 & 0xffff;     // palNumEntries
    if (n === 0) return 0;                  // UNVERIFIED: GDI fails for an empty palette; not reached
    const entries = [];
    for (let i = 0; i < n; i++) {
        const e = plpal.field_0x4[i];
        entries.push({ r: e.field_0x0 & 0xff, g: e.field_0x1 & 0xff, b: e.field_0x2 & 0xff, f: e.field_0x3 & 0xff });
    }
    return { gdi: 'palette', entries };
}

// GetNearestPaletteIndex — only on the same unreachable branch, result unused. Return the nearest index by squared
// RGB distance.
export function GetNearestPaletteIndex(h, color) {
    if (!isGdi(h, 'palette')) return CLR_INVALID;
    const r = color & 0xff, g = (color >>> 8) & 0xff, b = (color >>> 16) & 0xff;
    let best = 0, bestD = Infinity;
    for (let i = 0; i < h.entries.length; i++) {
        const e = h.entries[i];
        const d = (e.r - r) * (e.r - r) + (e.g - g) * (e.g - g) + (e.b - b) * (e.b - b);
        if (d < bestD) { bestD = d; best = i; }   // UNVERIFIED: tie → lowest index
    }
    return best;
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

// StretchBlt — the game blits a loaded picture: StretchBlt(surfaceDC, 0, 0, surface width, surface height,
// memDC, 0, 0, bmWidth, bmHeight, SRCCOPY). Replaces the surface rect with the picture selected into the memory DC.
// Return 1.
export function StretchBlt(hdcDest, xDest, yDest, wDest, hDest, hdcSrc, xSrc, ySrc, wSrc, hSrc, rop) {
    const surf = dcSurface(hdcDest, 'StretchBlt');
    if (rop !== SRCCOPY) throw new Error('StretchBlt: only SRCCOPY is used by the game (sub_407932 0x4079ea)');
    if (!isGdi(hdcSrc, 'dc') || hdcSrc.surf !== 0 || hdcSrc.bitmap.bpp !== 24) {
        throw new Error('StretchBlt: only a memory DC holding a 24-bpp DIB section is used as the source');
    }
    if (wDest <= 0 || hDest <= 0 || wSrc <= 0 || hSrc <= 0) {
        // UNVERIFIED: mirrored / empty stretches are not used by the game (all live calls are 1:1).
        throw new Error('StretchBlt: non-positive extents are not used by the game');
    }
    const ctx = surf.ctx;
    ctx.clearRect(xDest, yDest, wDest, hDest);       // the picture's transparent pixels stay transparent
    ctx.drawImage(hdcSrc.bitmap.image, xSrc, ySrc, wSrc, hSrc, xDest, yDest, wDest, hDest);
    return 1;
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
