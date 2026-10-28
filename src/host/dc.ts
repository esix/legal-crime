// Fonts and the GDI stock objects. Host helpers, not original functions. No GDI device context is emulated: text
// and shapes are drawn straight onto a surface's canvas (draw.ts).
//
//   font    { gdi: 'font', cellH, weight, italic, face, emPx, ascent, css, adv }
//   brush   { gdi: 'brush', color }
//   pen     { gdi: 'pen', style, width, color }

export interface GdiFont {
    gdi: 'font';
    cellH: number;
    weight: number;
    italic: number;
    face: string;
    emPx: number;
    ascent: number;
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

// ---- fonts (canvas fillText/measureText; the widths are not GDI's) ----
// Assumption: the cell → em conversion uses Arial's OS/2 metrics (unitsPerEm 2048, usWinAscent 1854,
// usWinDescent 434; cell = 2288/2048 em), which are font-file facts, not values from Capone.EXE. GDI maps a positive
// font height to the character cell height, so the canvas em size is cellH * 2048 / 2288 and the baseline is
// round(cellH * 1854 / 2288) below the cell top. The game only uses Arial.
const ARIAL_EM_UNITS = 2048;               // Assumption: Arial unitsPerEm (font file, not the binary)
const ARIAL_WIN_ASCENT = 1854;             // Assumption: Arial OS/2 usWinAscent (font file)
const ARIAL_WIN_DESCENT = 434;             // Assumption: Arial OS/2 usWinDescent (font file)
const ARIAL_CELL_UNITS = ARIAL_WIN_ASCENT + ARIAL_WIN_DESCENT;

// cellH: character cell height in pixels.
export function makeFont(cellH: number, weight: number, italic: number, face: string): GdiFont {
    const emPx = (cellH * ARIAL_EM_UNITS) / ARIAL_CELL_UNITS;
    const ascent = Math.round((cellH * ARIAL_WIN_ASCENT) / ARIAL_CELL_UNITS);
    const css = (italic ? 'italic ' : '') + weight + ' ' + emPx + 'px "' + face + '"';
    return { gdi: 'font', cellH, weight, italic: italic ? 1 : 0, face, emPx, ascent, css, adv: null };
}

// ---- stock objects (GetStockObject indices per the Win32 SDK wingdi.h) ----
export const STOCK_WHITE_BRUSH: GdiBrush = { gdi: 'brush', color: 0xffffff };       // WHITE_BRUSH 0
export const STOCK_BLACK_BRUSH: GdiBrush = { gdi: 'brush', color: 0x000000 };       // BLACK_BRUSH 4 (the game's window class)
export const STOCK_BLACK_PEN: GdiPen = { gdi: 'pen', style: 0, width: 0, color: 0x000000 };  // BLACK_PEN 7
// SYSTEM_FONT 13. Assumption: the "System" raster font's metrics (cell 16, bold) are not derivable from the binary.
export const STOCK_SYSTEM_FONT = makeFont(16, 700, 0, 'System');
