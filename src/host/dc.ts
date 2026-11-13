// Fonts and the GDI stock objects. Host helpers, not original functions. No GDI device context is emulated: the
// game's text is HTML (src/ui/), draw.ts measures text with these fonts and draws shapes straight onto a surface's
// canvas.
//
//   font    { gdi: 'font', cellH, weight, italic, face, css, adv }
//   brush   { gdi: 'brush', color }
//   pen     { gdi: 'pen', style, width, color }

export interface GdiFont {
    gdi: 'font';
    cellH: number;
    weight: number;
    italic: number;
    face: string;
    css: string;
    adv: Int32Array | null;
}
export interface GdiBrush {
    gdi: 'brush';
    color: number;
}
export interface GdiPen {
    gdi: 'pen';
    style: number;
    width: number;
    color: number;
}

// ---- fonts (canvas measureText; the widths are not GDI's) ----
// Assumption: the cell → em conversion uses Arial's OS/2 metrics (unitsPerEm 2048, usWinAscent 1854,
// usWinDescent 434; cell = 2288/2048 em), which are font-file facts, not values from Capone.EXE. GDI maps a positive
// font height to the character cell height, so the canvas em size is cellH * 2048 / 2288. The game only uses Arial.
const ARIAL_EM_UNITS = 2048;               // Assumption: Arial unitsPerEm (font file, not the binary)
const ARIAL_WIN_ASCENT = 1854;             // Assumption: Arial OS/2 usWinAscent (font file)
const ARIAL_WIN_DESCENT = 434;             // Assumption: Arial OS/2 usWinDescent (font file)
const ARIAL_CELL_UNITS = ARIAL_WIN_ASCENT + ARIAL_WIN_DESCENT;

/**
 * Returns a GdiFont whose canvas CSS font has the given weight, italic and face, at the em size that makes the
 * character cell cellH pixels high (cellH * 2048 / 2288, Arial's cell).
 *
 * cellH: character cell height in pixels.
 */
export function makeFont(cellH: number, weight: number, italic: number, face: string): GdiFont {
    const emPx = (cellH * ARIAL_EM_UNITS) / ARIAL_CELL_UNITS;
    const css = (italic ? 'italic ' : '') + weight + ' ' + emPx + 'px "' + face + '"';
    return { gdi: 'font', cellH, weight, italic: italic ? 1 : 0, face, css, adv: null };
}

// ---- stock objects (GetStockObject indices per the Win32 SDK wingdi.h) ----
export const STOCK_WHITE_BRUSH: GdiBrush = { gdi: 'brush', color: 0xffffff };       // WHITE_BRUSH 0
export const STOCK_BLACK_BRUSH: GdiBrush = { gdi: 'brush', color: 0x000000 };       // BLACK_BRUSH 4 (the game's window class)
export const STOCK_BLACK_PEN: GdiPen = { gdi: 'pen', style: 0, width: 0, color: 0x000000 };  // BLACK_PEN 7
// SYSTEM_FONT 13. Assumption: the "System" raster font's metrics (cell 16, bold) are not derivable from the binary.
export const STOCK_SYSTEM_FONT = makeFont(16, 700, 0, 'System');
