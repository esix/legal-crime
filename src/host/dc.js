// GDI object model shared by ddraw.js (IDirectDrawSurface::GetDC) and gdi.js. Host helpers, not original functions.
// Handles are host objects compared with ===; the invalid values are 0 and -1.
//
// Object shapes (host-internal; the game only stores and passes them back):
//   font    { gdi: 'font', cellH, weight, italic, face, emPx, ascent, css, adv }
//   brush   { gdi: 'brush', color }                              (CreateSolidBrush: COLORREF & 0xffffff)
//   pen     { gdi: 'pen', style, width, color }                  (CreatePen: cosmetic pen)
//   bitmap  { gdi: 'bitmap', w, h, bottomUp, bpp, stride, bits, image } (a loaded picture; image is drawable)
//   palette { gdi: 'palette', entries: [{ r, g, b, f }] }        (CreatePalette)
//   dc      { gdi: 'dc', surf, bitmap, font, pen, brush, textColor, bkColor, bkMode, textAlign, curX, curY }
//           surf = the IDirectDrawSurface host object for a surface DC (GetDC), 0 for a memory DC
//           (CreateCompatibleDC). Drawing always reads surf.ctx at call time, so a DC keeps working
//           across Flip's memory swap.

export function isGdi(h, kind) {
    return typeof h === 'object' && h !== null && h.gdi === kind;
}
export function isGdiObject(h) {
    return typeof h === 'object' && h !== null && typeof h.gdi === 'string';
}

// ---- fonts (canvas fillText/measureText; UNVERIFIED widths) ----
// UNVERIFIED: the cell → em conversion uses Arial's OS/2 metrics (unitsPerEm 2048, usWinAscent 1854,
// usWinDescent 434; cell = 2288/2048 em), which are font-file facts, not values from Capone.EXE. GDI maps a positive
// lfHeight to the character cell height, so the canvas em size is
// cellH * 2048 / 2288 and the baseline is round(cellH * 1854 / 2288) below the cell top. The same ratios are used
// for every face (only "Arial" is created by the game, in sub_419f10).
const ARIAL_EM_UNITS = 2048;               // UNVERIFIED: Arial unitsPerEm (font file, not the binary)
const ARIAL_WIN_ASCENT = 1854;             // UNVERIFIED: Arial OS/2 usWinAscent (font file)
const ARIAL_WIN_DESCENT = 434;             // UNVERIFIED: Arial OS/2 usWinDescent (font file)
const ARIAL_CELL_UNITS = ARIAL_WIN_ASCENT + ARIAL_WIN_DESCENT;

export function makeFont(height, weight, italic, face) {
    let cellH;
    if (height > 0) {
        cellH = height;                    // positive height = character cell height
    } else {
        // UNVERIFIED: negative lfHeight (= em height) is not used by the game (all five CreateFontA calls pass a
        // positive height, sub_419f10); converted with the same Arial ratio.
        cellH = Math.round((-height * ARIAL_CELL_UNITS) / ARIAL_EM_UNITS);
    }
    const emPx = (cellH * ARIAL_EM_UNITS) / ARIAL_CELL_UNITS;
    const ascent = Math.round((cellH * ARIAL_WIN_ASCENT) / ARIAL_CELL_UNITS);
    const css = (italic ? 'italic ' : '') + weight + ' ' + emPx + 'px "' + face + '"';
    return { gdi: 'font', cellH, weight, italic: italic ? 1 : 0, face, emPx, ascent, css, adv: null };
}

export function makeBrush(colorref) {
    return { gdi: 'brush', color: colorref & 0xffffff };      // CreateSolidBrush: {color: COLORREF & 0xffffff}
}
export function makePen(style, width, colorref) {
    return { gdi: 'pen', style, width, color: colorref & 0xffffff }; // CreatePen: {style, color}
}

// ---- stock objects (GetStockObject indices per the Win32 SDK wingdi.h) ----
export const STOCK_WHITE_BRUSH = makeBrush(0xffffff);     // WHITE_BRUSH 0; default brush
export const STOCK_BLACK_BRUSH = makeBrush(0x000000);     // BLACK_BRUSH 4; the game calls GetStockObject(4)
export const STOCK_BLACK_PEN = makePen(0, 0, 0x000000);   // BLACK_PEN 7; default pen
// SYSTEM_FONT 13; default font. UNVERIFIED: the "System" raster font's metrics (cell 16, bold) are not
// derivable from the binary; the game always selects one of its Arial fonts before drawing text.
export const STOCK_SYSTEM_FONT = makeFont(16, 700, 0, 'System');
// Default bitmap of a memory DC: CreateCompatibleDC selects a 1x1 mono bitmap.
export const STOCK_MONO_BITMAP = { gdi: 'bitmap', w: 1, h: 1, bottomUp: false, bpp: 1, stride: 2, bits: new Uint8Array(2) };

// Default DC state: text colour black, background colour white, background mode OPAQUE (2), text align 0,
// current position (0,0), font = system font, pen = BLACK_PEN, brush = WHITE_BRUSH.
function makeDC(surf, bitmap) {
    return {
        gdi: 'dc',
        surf,
        bitmap,
        font: STOCK_SYSTEM_FONT,
        pen: STOCK_BLACK_PEN,
        brush: STOCK_WHITE_BRUSH,
        textColor: 0x000000,
        bkColor: 0xffffff,
        bkMode: 2,                         // OPAQUE
        textAlign: 0,                      // TA_LEFT | TA_TOP
        curX: 0,
        curY: 0,
    };
}

// GetDC: an HDC bound to the surface with default DC state. Each GetDC returns a fresh DC.
export function createSurfaceDC(surf) {
    return makeDC(surf, 0);
}
// CreateCompatibleDC: memory DC, default selected 1x1 mono bitmap, default DC state.
export function createMemoryDC() {
    return makeDC(0, STOCK_MONO_BITMAP);
}
