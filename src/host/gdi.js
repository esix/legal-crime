// gdi.js — GDI32 imports (and the two USER32 rectangle fills that draw through a DC) for the surface DCs returned
// by IDirectDrawSurface::GetDC and the memory DC of sub_407932.
// Spec: docs/specs/host-layer.md §5 (binding), §4.3 (colour conversion), §10 (per-import host behaviour),
// §3.6 (Q-GDI-1 canvas text, UNVERIFIED widths; Q-GDI-2 styled pens UNVERIFIED); Appendix A (call sites);
// _conventions.md §4 (NULL = 0, refs), §11 "Strings" (char* = image VA or cp1251 byte view, decoded only in the
// host text shim), §12b (cbyte, rd32/rd16u on byte buffers), §12d (W32_* structs).
//
// Handles are host objects from ./dc.js, compared with === (§5.1). Invalid handle values the game can pass: 0, -1.
// All drawing goes into the 16-bit pixels of the DC's surface (dc.surf.px, read at call time so Flip's swap is
// honoured), clipped to the surface (§5.3 "output clipped to the surface").
import { cbyte, rd32, rd16u } from '../runtime/mem.js';
import { pixelFromColorref, colorrefFromPixel, pixelFromBGR } from './color16.js';
import {
    isGdi, isGdiObject, makeFont, makeBrush, makePen, createMemoryDC,
    STOCK_WHITE_BRUSH, STOCK_BLACK_BRUSH, STOCK_BLACK_PEN, STOCK_SYSTEM_FONT,
} from './dc.js';

const SRCCOPY = 0xcc0020;                  // wingdi.h; StretchBlt @0x4079ea, StretchDIBits @0x408388
const DIB_RGB_COLORS = 0;                  // wingdi.h; sub_468ed0 0x46901e, sub_408382 0x40838d
const CLR_INVALID = 0xffffffff | 0;        // wingdi.h; §10 GetPixel out of bounds
const OPAQUE = 2;                          // wingdi.h; §5.5 default background mode
const TRANSPARENT = 1;                     // wingdi.h; SetBkMode(1) before all text (§5.2)
const TA_RIGHT = 2;                        // wingdi.h; sub_41a648 0x41a78b
const TA_CENTER = 6;                       // wingdi.h; sub_41a648 0x41a7a0, sub_40f126 0x40f25a
const PS_SOLID = 0, PS_DASH = 1, PS_DOT = 2; // wingdi.h; sub_43d879 pen styles (§10 CreatePen)

// ---- helpers ----------------------------------------------------------------------------------------

// Surface of a surface DC. Memory-DC drawing is never done by the game (sub_407932 uses its memory DC only as the
// StretchBlt source).
function dcSurface(hdc, api) {
    if (!isGdi(hdc, 'dc')) throw new Error(api + ': invalid HDC');
    if (hdc.surf === 0) throw new Error(api + ': drawing into a memory DC is not used by the game (host-layer.md §5)');
    return hdc.surf;
}

function plot(surf, x, y, p) {
    if (x >= 0 && y >= 0 && x < surf.w && y < surf.h) surf.px[y * (surf.pitch >> 1) + x] = p;
}

// Fill [l, r) x [t, b) clipped to the surface (§5.3: rectangles exclude right/bottom edges).
function fillPixels(surf, l, t, r, b, p) {
    if (l < 0) l = 0;
    if (t < 0) t = 0;
    if (r > surf.w) r = surf.w;
    if (b > surf.h) b = surf.h;
    if (l >= r || t >= b) return;
    const px = surf.px, stride = surf.pitch >> 1;
    for (let y = t; y < b; y++) px.fill(p, y * stride + l, y * stride + r);
}

// NUL-terminated face name: image VA (CreateFontA passes 0x478a96 "Arial") or byte view (§12b cbyte).
function cstrBytes(p) {
    const out = [];
    for (let i = 0; ; i++) {
        const b = cbyte(p, i);
        if (b === 0) break;
        out.push(b);
    }
    return out;
}

// cp1251 decoding, done only here (_conventions.md §11 "Strings"). One character per byte (single-byte charset).
const CP1251 = (() => {
    const all = new Uint8Array(256);
    for (let i = 0; i < 256; i++) all[i] = i;
    const s = new TextDecoder('windows-1251').decode(all);
    const t = [];
    for (let i = 0; i < 256; i++) t.push(s[i]);
    return t;
})();

function textBytes(p, count) {
    const out = new Array(count);
    for (let i = 0; i < count; i++) out[i] = cbyte(p, i);
    return out;
}

// ---- canvas used for text measuring / rasterising (Q-GDI-1) ----
let textCanvas = null;
let textCtx = null;
function getTextCtx(w, h) {
    if (textCtx === null) {
        textCanvas = document.createElement('canvas');
        textCanvas.width = 1;
        textCanvas.height = 1;
        textCtx = textCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (textCanvas.width < w) textCanvas.width = w;      // resizing resets the context state; callers set it after
    if (textCanvas.height < h) textCanvas.height = h;
    return textCtx;
}

// Advance width of one cp1251 byte in `font`. §5.2/§10 GetTextExtentPoint32A: "cx = sum of the selected font's
// advance widths for the count bytes (no kerning, GDI)". GDI advances are whole pixels, so each canvas advance is
// rounded to an integer; TextOutA places glyphs at the same integer pen positions so measuring and drawing agree.
// UNVERIFIED (Q-GDI-1, decision 2026-10-13): canvas widths differ from Windows GDI Arial widths.
function advance(font, b) {
    if (font.adv === null) font.adv = new Int32Array(256).fill(-1);
    let a = font.adv[b];
    if (a < 0) {
        const ctx = getTextCtx(1, 1);
        ctx.font = font.css;
        a = Math.round(ctx.measureText(CP1251[b]).width);
        font.adv[b] = a;
    }
    return a;
}

// ======================================================================================================
// Objects
// ======================================================================================================

// GetStockObject — IAT 0x401f2c; §10: GetStockObject(4 = BLACK_BRUSH) for WNDCLASS.hbrBackground
// (sub_419f10 0x41a02b, CApp_part2.js). Return the stock black brush object.
export function GetStockObject(i) {
    switch (i) {
        case 0: return STOCK_WHITE_BRUSH;   // WHITE_BRUSH (also the §5.5 default brush)
        case 4: return STOCK_BLACK_BRUSH;   // BLACK_BRUSH — the only index the game passes
        case 7: return STOCK_BLACK_PEN;     // BLACK_PEN (§5.5 default pen)
        case 13: return STOCK_SYSTEM_FONT;  // SYSTEM_FONT (§5.5 default font)
        default:
            throw new Error('GetStockObject(' + i + '): index not used by the game (host-layer.md §10: only 4)');
    }
}

// CreateFontA — IAT 0x401f30; §5.2/§10: sub_419f10 creates five fonts at CApp+0x50..+0x60:
// (h=0xe, w400), (0x10, 500), (0x18, 700), (0x10, 700), (0x1c, 700); width/escapement/orientation 0,
// italic/underline/strikeout 0, RUSSIAN_CHARSET 0xcc, PROOF_QUALITY 2, VARIABLE_PITCH 2, face "Arial" (0x478a96).
// Return a font object {height (cell height), weight, faceName}.
export function CreateFontA(cHeight, cWidth, cEscapement, cOrientation, cWeight, bItalic, bUnderline, bStrikeOut,
    iCharSet, iOutPrecision, iClipPrecision, iQuality, iPitchAndFamily, pszFaceName) {
    if (cHeight === 0 || cWidth !== 0 || cEscapement !== 0 || cOrientation !== 0 || bUnderline !== 0 || bStrikeOut !== 0) {
        throw new Error('CreateFontA: parameters not used by the game (host-layer.md §5.2)');
    }
    const face = new TextDecoder('windows-1251').decode(new Uint8Array(cstrBytes(pszFaceName)));
    // UNVERIFIED (Q-GDI-1): charset (cp1251 bytes are decoded in TextOutA), precision, quality (PROOF_QUALITY:
    // glyphs are thresholded to the exact text colour in TextOutA) and pitch/family have no canvas equivalent.
    // A CSS weight of 500 renders with whatever face the browser matches (GDI would pick regular Arial).
    return makeFont(cHeight, cWeight, bItalic, face);
}

// CreateSolidBrush — IAT 0x401f58; §10: PALETTERGB colours 0x200ff00, 0x2000000, 0x200ffff, 0x20000ff, 0x2ffffff,
// 0x2808080. Return a brush host object {color: COLORREF & 0xffffff}.
export function CreateSolidBrush(color) {
    return makeBrush(color);
}

// CreatePen — IAT 0x401f20; §10: sub_43ccd0 CreatePen(PS_SOLID 0, 0, 0x2848c7b); sub_43d879 CreatePen(style in
// {0 PS_SOLID, 1 PS_DASH, 2 PS_DOT}, width 0, one of 10 PALETTERGB colours). Cosmetic pen {style, color};
// width 0 = 1 pixel.
export function CreatePen(iStyle, cWidth, color) {
    if ((iStyle !== PS_SOLID && iStyle !== PS_DASH && iStyle !== PS_DOT) || cWidth > 1 || cWidth < 0) {
        throw new Error('CreatePen: style ' + iStyle + ' / width ' + cWidth + ' not used by the game (host-layer.md §10)');
    }
    return makePen(iStyle, cWidth, color);
}

// CreateCompatibleDC — IAT 0x401f38; §10: sub_407932 CreateCompatibleDC(0) @0x407963 → memory DC for StretchBlt.
// Return a memory-DC host object (default selected 1x1 mono bitmap; default DC state, §5.5).
export function CreateCompatibleDC(hdc) {
    return createMemoryDC();
}

// DeleteDC — IAT 0x401f44; §10: sub_407932 @0x407a1f, result ignored. Drop the memory DC; return 1.
export function DeleteDC(hdc) {
    return isGdi(hdc, 'dc') ? 1 : 0;
}

// DeleteObject — IAT 0x401f5c; §10: brushes, pens, the HBITMAP from sub_468ed0 (may be -1), the five fonts
// (sub_4194f5), X9-dead palettes; results ignored. No-op (X7); return 1, or 0 for an invalid handle (-1).
export function DeleteObject(h) {
    if (!isGdiObject(h) || h.gdi === 'dc') return 0;
    return 1;
}

// SelectObject — IAT 0x401f70; §10: fonts into surface DCs, pens (sub_43ccd0 / sub_43d879), the HBITMAP into the
// memory DC (sub_407932 @0x407980). Swap the DC's current object of the handle's kind and return the previous one;
// invalid handle → 0 (NULL).
export function SelectObject(hdc, h) {
    if (!isGdi(hdc, 'dc') || !isGdiObject(h)) return 0;
    let prev;
    switch (h.gdi) {
        case 'font': prev = hdc.font; hdc.font = h; return prev;
        case 'pen': prev = hdc.pen; hdc.pen = h; return prev;
        case 'brush': prev = hdc.brush; hdc.brush = h; return prev;
        case 'bitmap':
            if (hdc.surf !== 0) {
                throw new Error('SelectObject: a bitmap into a surface DC is not used by the game (host-layer.md §10)');
            }
            prev = hdc.bitmap; hdc.bitmap = h; return prev;
        default:
            return 0;                       // palettes / DCs cannot be selected with SelectObject
    }
}

// GetObjectA — IAT 0x401f3c; §10: sub_407830 0x40784b / sub_407932 0x40798f: GetObjectA(hbm, 0x18, W32_BITMAP);
// reads bmWidth (+4), bmHeight (+8). hbm may be -1. For a DIB-section HBITMAP fill bmType 0, bmWidth, bmHeight,
// bmWidthBytes (stride), bmPlanes 1, bmBitsPixel 24, bmBits (the bits view); return 0x18. Invalid handle (-1 or
// non-bitmap): write nothing, return 0.
export function GetObjectA(h, c, pv) {
    if (!isGdi(h, 'bitmap')) return 0;
    if (c < 0x18) throw new Error('GetObjectA: buffer smaller than BITMAP is not used by the game (§10: 0x18)');
    pv.field_0x0 = 0;                       // bmType
    pv.field_0x4 = h.w;                     // bmWidth
    pv.field_0x8 = h.h;                     // bmHeight
    pv.field_0xc = h.stride;                // bmWidthBytes
    pv.field_0x10 = 1;                      // bmPlanes (u16)
    pv.field_0x12 = h.bpp;                  // bmBitsPixel (u16)
    pv.field_0x14 = h.bits;                 // bmBits (byte view)
    return 0x18;
}

// CreateDIBSection — IAT 0x401f1c; §10: sub_468ed0 0x46901e: CreateDIBSection(hdc=0, BITMAPINFO (Uint8Array(0x28)
// copy of the file's 24-bpp BITMAPINFOHEADER, biCompression 0), DIB_RGB_COLORS 0, localRef ppvBits, 0, 0); the game
// memcpy's rowBytes*height bytes into *ppvBits. Return an HBITMAP host object {w: biWidth, h: |biHeight|,
// bottomUp: biHeight>0, bpp: 24, stride: (w*3+3)&~3, bits: Uint8Array(stride*h)}; ppvBits.set(bits).
export function CreateDIBSection(hdc, pbmi, usage, ppvBits, hSection, offset) {
    const biWidth = rd32(pbmi, 0x4);
    const biHeight = rd32(pbmi, 0x8);
    const biBitCount = rd16u(pbmi, 0xe);
    const biCompression = rd32(pbmi, 0x10);
    if (biBitCount !== 24 || biCompression !== 0 || usage !== DIB_RGB_COLORS || hSection !== 0) {
        throw new Error('CreateDIBSection: only 24-bpp BI_RGB DIBs are used by the game (host-layer.md §5.4)');
    }
    const w = biWidth;
    const h = biHeight < 0 ? -biHeight : biHeight;
    if (w <= 0 || h <= 0) {
        // UNVERIFIED: Windows fails CreateDIBSection for a zero/negative width or zero height (the game then calls
        // GetLastError, whose value is owned by the core module and is not set here). Not reached with the assets.
        return 0;
    }
    const stride = (w * 3 + 3) & ~3;
    const bits = new Uint8Array(stride * h);
    ppvBits.set(bits);
    return { gdi: 'bitmap', w, h, bottomUp: biHeight > 0, bpp: 24, stride, bits };
}

// CreatePalette — IAT 0x401f50; §10: only inside the X9-dead `if (palette field)` branch of the 10 screen loaders
// (e.g. C407300 0x4074b9: CreatePalette(W32_LOGPALETTE{palVersion +0x0, palNumEntries +0x2, palPalEntry[] +0x4})).
// Return a palette host object holding the LOGPALETTE entries.
export function CreatePalette(plpal) {
    const n = plpal.field_0x2 & 0xffff;     // palNumEntries
    if (n === 0) return 0;                  // UNVERIFIED: GDI fails for an empty palette; not reached (X9)
    const entries = [];
    for (let i = 0; i < n; i++) {
        const e = plpal.field_0x4[i];
        entries.push({ r: e.field_0x0 & 0xff, g: e.field_0x1 & 0xff, b: e.field_0x2 & 0xff, f: e.field_0x3 & 0xff });
    }
    return { gdi: 'palette', entries };
}

// GetNearestPaletteIndex — IAT 0x401f54; §10: same X9-dead branch, GetNearestPaletteIndex(hpal, 0x24a374f), result
// unused. Return the nearest index by squared RGB distance.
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
// DC attributes
// ======================================================================================================

// SetTextColor — IAT 0x401f64; §10: store the COLORREF; return the previous one (default black 0x000000).
export function SetTextColor(hdc, color) {
    if (!isGdi(hdc, 'dc')) return CLR_INVALID;
    const prev = hdc.textColor;
    hdc.textColor = color;
    return prev;
}

// SetTextAlign — IAT 0x401f68; §10: values 0, 2, 6; store, return previous (default 0).
export function SetTextAlign(hdc, align) {
    if (!isGdi(hdc, 'dc')) return CLR_INVALID;   // GDI_ERROR (0xffffffff)
    const prev = hdc.textAlign;
    hdc.textAlign = align;
    return prev;
}

// SetBkMode — IAT 0x401f6c; §10: always 1 (TRANSPARENT) before text; store, return previous (default 2 OPAQUE).
export function SetBkMode(hdc, mode) {
    if (!isGdi(hdc, 'dc')) return 0;
    const prev = hdc.bkMode;
    hdc.bkMode = mode;
    return prev;
}

// MoveToEx — IAT 0x401f24; §10: sub_43ccd0 / sub_43d879 MoveToEx(hdc, x, y, NULL). Set the current position;
// return 1. (A non-NULL lppt receives the previous position, Win32 SDK; not used by the game.)
export function MoveToEx(hdc, x, y, lppt) {
    if (!isGdi(hdc, 'dc')) return 0;
    if (lppt !== 0) {
        lppt.field_0x0 = hdc.curX;
        lppt.field_0x4 = hdc.curY;
    }
    hdc.curX = x | 0;
    hdc.curY = y | 0;
    return 1;
}

// ======================================================================================================
// Drawing
// ======================================================================================================

// Cosmetic pen dash patterns (on, off, ... in pixels).
// UNVERIFIED (Q-GDI-2): Windows cosmetic PS_DASH 18 on / 6 off and PS_DOT 3 on / 3 off are assumed; the exact GDI
// pixel selection and whether the pattern restarts at each LineTo were not verified (here it restarts per call).
const PEN_PATTERN = { [PS_DASH]: [18, 6], [PS_DOT]: [3, 3] };

// LineTo — IAT 0x401f28; §10: graph lines on a surface DC (sub_43ccd0 / sub_43d879). Draw from the current position
// to (x,y) excluding the end pixel (GDI rule) with the selected pen; styled pens fill gaps with the background
// colour when the background mode is OPAQUE (default white, §5.5). Set the current position to (x,y); return 1.
// UNVERIFIED (Q-GDI-2): Bresenham pixel selection instead of GDI's exact line rasterisation.
export function LineTo(hdc, x, y) {
    const surf = dcSurface(hdc, 'LineTo');
    const pen = hdc.pen;
    const fg = pixelFromColorref(pen.color);        // §4.3
    const bg = pixelFromColorref(hdc.bkColor);      // §5.5 default white
    const pattern = pen.style === PS_SOLID ? null : PEN_PATTERN[pen.style];
    const period = pattern === null ? 0 : pattern[0] + pattern[1];
    let x0 = hdc.curX, y0 = hdc.curY;
    const x1 = x | 0, y1 = y | 0;
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let n = 0;
    while (x0 !== x1 || y0 !== y1) {               // end pixel excluded (GDI rule, §5.3)
        if (pattern === null || (n % period) < pattern[0]) {
            plot(surf, x0, y0, fg);
        } else if (hdc.bkMode === OPAQUE) {
            plot(surf, x0, y0, bg);
        }
        n++;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
    }
    hdc.curX = x1;
    hdc.curY = y1;
    return 1;
}

// FillRect — USER32 IAT 0x401fdc; §10: FillRect(hdc, W32_RECT, hbrush) at CTextWidget (0x4062b7, 0x4063ba),
// CGameScreen sub_40a245 / sub_40a997, CNewGameScreen sub_424c51 (2), CStartNetScreen sub_434720.
// Fill [left,right) x [top,bottom) clipped to the surface with the brush colour (§4.3). Return 1.
export function FillRect(hdc, lprc, hbr) {
    const surf = dcSurface(hdc, 'FillRect');
    if (!isGdi(hbr, 'brush')) {
        throw new Error('FillRect: system-colour brush indices are not used by the game (host-layer.md §10)');
    }
    fillPixels(surf, lprc.field_0x0 | 0, lprc.field_0x4 | 0, lprc.field_0x8 | 0, lprc.field_0xc | 0,
        pixelFromColorref(hbr.color));
    return 1;
}

// FrameRect — USER32 IAT 0x401fd0; §10: CGameScreen sub_40b914 (white then black brush, 0x40bdc4 / 0x40bde7).
// Draw the 1-pixel border of [left,right) x [top,bottom) with the brush colour (columns left and right-1, rows top
// and bottom-1). Return 1.
export function FrameRect(hdc, lprc, hbr) {
    const surf = dcSurface(hdc, 'FrameRect');
    if (!isGdi(hbr, 'brush')) {
        throw new Error('FrameRect: system-colour brush indices are not used by the game (host-layer.md §10)');
    }
    const l = lprc.field_0x0 | 0, t = lprc.field_0x4 | 0, r = lprc.field_0x8 | 0, b = lprc.field_0xc | 0;
    if (r <= l || b <= t) return 1;         // UNVERIFIED: an empty rect draws nothing
    const p = pixelFromColorref(hbr.color);
    fillPixels(surf, l, t, r, t + 1, p);         // top row
    fillPixels(surf, l, b - 1, r, b, p);         // bottom row
    fillPixels(surf, l, t, l + 1, b, p);         // left column
    fillPixels(surf, r - 1, t, r, b, p);         // right column
    return 1;
}

// SetPixel — IAT 0x401f48; §10: sub_407c20 SetPixel(hdc, 0, 0, colorref) @0x407c56 / @0x407cc5. Write
// pixelFromColorref(c) at (x,y) (PALETTERGB treated as RGB, §4.3). Return the COLORREF actually set.
export function SetPixel(hdc, x, y, color) {
    const surf = dcSurface(hdc, 'SetPixel');
    if (x < 0 || y < 0 || x >= surf.w || y >= surf.h) return CLR_INVALID;   // outside the surface (clipped)
    const p = pixelFromColorref(color);
    surf.px[y * (surf.pitch >> 1) + x] = p;
    return colorrefFromPixel(p);
}

// GetPixel — IAT 0x401f4c; §10: sub_407c20 @0x407c46, sub_407d14 @0x407d2b. Read the 16-bit pixel and expand to a
// COLORREF with the §4.3 inverse rule (pixelFromColorref(GetPixel(p)) == p). Out of bounds → CLR_INVALID.
export function GetPixel(hdc, x, y) {
    const surf = dcSurface(hdc, 'GetPixel');
    if (x < 0 || y < 0 || x >= surf.w || y >= surf.h) return CLR_INVALID;
    return colorrefFromPixel(surf.px[y * (surf.pitch >> 1) + x]);
}

// StretchBlt — IAT 0x401f40; §10: sub_407932 @0x4079ea: StretchBlt(surfaceDC, 0, 0, ddsd.dwWidth, ddsd.dwHeight,
// memDC, x=0, y=0, w=bmWidth, h=bmHeight, SRCCOPY). Copy the selected 24-bpp DIB into the surface rect converting
// each pixel (B,G,R) with the §4.3 rule (bottom-up rows handled). Return 1.
export function StretchBlt(hdcDest, xDest, yDest, wDest, hDest, hdcSrc, xSrc, ySrc, wSrc, hSrc, rop) {
    const surf = dcSurface(hdcDest, 'StretchBlt');
    if (rop !== SRCCOPY) throw new Error('StretchBlt: only SRCCOPY is used by the game (sub_407932 0x4079ea)');
    if (!isGdi(hdcSrc, 'dc') || hdcSrc.surf !== 0 || hdcSrc.bitmap.bpp !== 24) {
        throw new Error('StretchBlt: only a memory DC holding a 24-bpp DIB section is used as the source (§5.4)');
    }
    if (wDest <= 0 || hDest <= 0 || wSrc <= 0 || hSrc <= 0) {
        // UNVERIFIED: mirrored / empty stretches are not used by the game (all live calls are 1:1, §10).
        throw new Error('StretchBlt: non-positive extents are not used by the game (host-layer.md §10)');
    }
    const bm = hdcSrc.bitmap, bits = bm.bits, stride = bm.stride;
    const px = surf.px, dStride = surf.pitch >> 1;
    for (let j = 0; j < hDest; j++) {
        const yd = yDest + j;
        if (yd < 0 || yd >= surf.h) continue;
        // §10: equal sizes in every live call. UNVERIFIED: unequal sizes use nearest-pixel sampling (GDI default
        // stretch mode BLACKONWHITE would AND-combine eliminated pixels); not reached by live code.
        const ys = ySrc + (hDest === hSrc ? j : Math.floor((j * hSrc) / hDest));
        if (ys < 0 || ys >= bm.h) continue;          // UNVERIFIED: source outside the bitmap is skipped
        const row = (bm.bottomUp ? bm.h - 1 - ys : ys) * stride;
        for (let i = 0; i < wDest; i++) {
            const xd = xDest + i;
            if (xd < 0 || xd >= surf.w) continue;
            const xs = xSrc + (wDest === wSrc ? i : Math.floor((i * wSrc) / wDest));
            if (xs < 0 || xs >= bm.w) continue;
            const o = row + xs * 3;
            px[yd * dStride + xd] = pixelFromBGR(bits[o], bits[o + 1], bits[o + 2]);   // DIB bytes B, G, R
        }
    }
    return 1;
}

// StretchDIBits — IAT 0x401f34; §10/§5.4: CDib sub_408382 (from sub_438085 @0x43826b): StretchDIBits(surfaceDC,
// x, y, dw, dh, 0, 0, srcW, srcH, lpBits (blob.subarray(0x428)), lpbmi (Uint8Array blob: 8-bpp BITMAPINFOHEADER +
// RGBQUAD[256]), DIB_RGB_COLORS 0, SRCCOPY). Convert the 8-bpp DIB through its RGBQUAD table with the §4.3 rule
// into the surface rect; bottom-up if biHeight>0. Return the number of scan lines (srcH).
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
        throw new Error('StretchDIBits: only 8-bpp BI_RGB DIBs are used by the game (host-layer.md §5.4)');
    }
    if (wDest <= 0 || hDest <= 0 || wSrc <= 0 || hSrc <= 0) {
        throw new Error('StretchDIBits: non-positive extents are not used by the game (UNVERIFIED)');
    }
    // RGBQUAD table at lpbmi + biSize (B, G, R, reserved) → 16-bit pixels (§4.3).
    const lut = new Uint16Array(256);
    for (let i = 0; i < 256; i++) {
        const o = biSize + i * 4;
        lut[i] = pixelFromBGR(cbyte(lpbmi, o), cbyte(lpbmi, o + 1), cbyte(lpbmi, o + 2));
    }
    const absH = biHeight < 0 ? -biHeight : biHeight;
    const bottomUp = biHeight > 0;
    const stride = (biWidth + 3) & ~3;      // 8-bpp rows are DWORD aligned
    const px = surf.px, dStride = surf.pitch >> 1;
    // Win32 SDK: for a bottom-up DIB the source origin (xSrc, ySrc) is the lower-left corner. Top-down source row of
    // dest row j = (bottomUp ? absH - (ySrc + hSrc) : ySrc) + scaled j.
    const top = bottomUp ? absH - (ySrc + hSrc) : ySrc;
    for (let j = 0; j < hDest; j++) {
        const yd = yDest + j;
        if (yd < 0 || yd >= surf.h) continue;
        // UNVERIFIED: unequal source/destination sizes use nearest-pixel sampling (BLACKONWHITE not emulated).
        const ty = top + (hDest === hSrc ? j : Math.floor((j * hSrc) / hDest));
        if (ty < 0 || ty >= absH) continue;
        const row = (bottomUp ? absH - 1 - ty : ty) * stride;
        for (let i = 0; i < wDest; i++) {
            const xd = xDest + i;
            if (xd < 0 || xd >= surf.w) continue;
            const xs = xSrc + (wDest === wSrc ? i : Math.floor((i * wSrc) / wDest));
            if (xs < 0 || xs >= biWidth) continue;
            px[yd * dStride + xd] = lut[cbyte(lpBits, row + xs)];
        }
    }
    return hSrc;
}

// ======================================================================================================
// Text (Q-GDI-1, decision 2026-10-13: canvas fillText/measureText with the original face/size/weight, UNVERIFIED
// widths; text drawn into the surface pixels via an offscreen canvas and the 888 → 16-bit conversion)
// ======================================================================================================

// GetTextExtentPoint32A — IAT 0x401f74; §10: 23 sites (sub_41a648, sub_40f126 truncation loops; sub_419c00
// centring; CTextWidget caret/scroll with "A" @0x476644). lpString = image VA or byte view; writes W32_SIZE
// cx (+0) / cy (+4). cx = sum of the selected font's advance widths, cy = font cell height. Return 1.
export function GetTextExtentPoint32A(hdc, lpString, c, psizl) {
    if (!isGdi(hdc, 'dc')) return 0;
    if (c < 0) return 0;                    // UNVERIFIED: GDI fails for a negative count; not reached
    const font = hdc.font;
    let cx = 0;
    for (let i = 0; i < c; i++) cx += advance(font, cbyte(lpString, i));
    psizl.field_0x0 = cx;
    psizl.field_0x4 = font.cellH;
    return 1;
}

// TextOutA — IAT 0x401f60; §10/§5.2: CHudButton sub_4020b2 (4), CTextWidget sub_406133 (2), sub_40f126 (2),
// sub_41a648 (2): TextOutA(hdc, x, y, char* (image VA or Int8Array view), count), always after SetBkMode(TRANSPARENT)
// and SetTextAlign(0 / 2 TA_RIGHT / 6 TA_CENTER). Decode count cp1251 bytes, render with the selected font in the DC
// text colour (§4.3), alignment TA_LEFT/TA_RIGHT/TA_CENTER horizontally and TA_TOP vertically (y = top of the
// character cell). Return 1.
export function TextOutA(hdc, x, y, lpString, c) {
    const surf = dcSurface(hdc, 'TextOutA');
    const align = hdc.textAlign;
    if ((align & ~TA_CENTER) !== 0) {
        throw new Error('TextOutA: text align 0x' + (align >>> 0).toString(16) +
            ' not used by the game (host-layer.md §5.2: 0, 2, 6)');
    }
    if (c <= 0) return 1;                   // UNVERIFIED: nothing drawn for an empty string
    const font = hdc.font;
    const bytes = textBytes(lpString, c);
    let cx = 0;
    for (let i = 0; i < c; i++) cx += advance(font, bytes[i]);
    let x0 = x | 0;
    if ((align & TA_CENTER) === TA_CENTER) {
        x0 = x0 - (cx >> 1);                // UNVERIFIED: GDI's rounding of the centre offset
    } else if ((align & TA_CENTER) === TA_RIGHT) {
        x0 = x0 - cx;
    }
    const y0 = y | 0;

    // OPAQUE background (§5.5 default): GDI fills the text cell with the background colour. The game always sets
    // TRANSPARENT first (§5.2), so this branch is not reached by live code.
    if (hdc.bkMode !== TRANSPARENT) {
        fillPixels(surf, x0, y0, x0 + cx, y0 + font.cellH, pixelFromColorref(hdc.bkColor));
    }

    // Rasterise into the offscreen canvas in white with a margin for glyph overhang, then threshold the coverage so
    // glyphs land in the exact text colour, non-antialiased (§5.2 PROOF_QUALITY requirement).
    // UNVERIFIED (Q-GDI-1): coverage threshold 50% (alpha >= 128) and the margin are host choices.
    const m = font.cellH;
    const W = cx + 2 * m, Hh = font.cellH + 2 * m;
    const ctx = getTextCtx(W, Hh);
    ctx.clearRect(0, 0, W, Hh);
    ctx.font = font.css;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let pen = 0;
    for (let i = 0; i < c; i++) {
        ctx.fillText(CP1251[bytes[i]], m + pen, m + font.ascent);
        pen += advance(font, bytes[i]);
    }
    const data = ctx.getImageData(0, 0, W, Hh).data;
    const p = pixelFromColorref(hdc.textColor);     // §4.3 (PALETTERGB 0x02xxxxxx treated as RGB)
    const ox = x0 - m, oy = y0 - m;
    for (let j = 0; j < Hh; j++) {
        const sy = oy + j;
        if (sy < 0 || sy >= surf.h) continue;
        for (let i = 0; i < W; i++) {
            if (data[(j * W + i) * 4 + 3] >= 128) plot(surf, ox + i, sy, p);
        }
    }
    return 1;
}
