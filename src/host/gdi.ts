// The GDI32 call the game still makes: GetStockObject (the window class brush). Text and shapes are drawn with
// ./draw.ts, pictures are loaded with loadPictureSurface (./display.ts).
import { STOCK_BLACK_BRUSH, STOCK_BLACK_PEN, STOCK_SYSTEM_FONT, STOCK_WHITE_BRUSH } from './dc.ts';
import type { GdiBrush, GdiFont, GdiPen } from './dc.ts';

// GetStockObject — the game only asks for BLACK_BRUSH (4), for the window class background.
export function GetStockObject(i: number): GdiBrush | GdiPen | GdiFont {
    switch (i) {
        case 0: return STOCK_WHITE_BRUSH;   // WHITE_BRUSH (also the default brush)
        case 4: return STOCK_BLACK_BRUSH;   // BLACK_BRUSH — the only index the game passes
        case 7: return STOCK_BLACK_PEN;     // BLACK_PEN (default pen)
        case 13: return STOCK_SYSTEM_FONT;  // SYSTEM_FONT (default font)
        default:
            throw new Error('GetStockObject(' + i + '): index not used by the game (only 4)');
    }
}
