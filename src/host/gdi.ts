// The GDI32 call the game still makes: GetStockObject (the window class brush). Text and shapes are drawn with
// ./draw.ts, pictures are loaded with loadPictureSurface (./display.ts).
import { BLACK_BRUSH, BLACK_PEN, SYSTEM_FONT, WHITE_BRUSH } from '../runtime/winsdk.ts';
import { STOCK_BLACK_BRUSH, STOCK_BLACK_PEN, STOCK_SYSTEM_FONT, STOCK_WHITE_BRUSH } from './dc.ts';
import type { GdiBrush, GdiFont, GdiPen } from './dc.ts';

/** GetStockObject — the game only asks for BLACK_BRUSH (4), for the window class background. */
export function GetStockObject(i: number): GdiBrush | GdiPen | GdiFont {
    switch (i) {
        case WHITE_BRUSH: return STOCK_WHITE_BRUSH;   // also the default brush
        case BLACK_BRUSH: return STOCK_BLACK_BRUSH;   // the only index the game passes
        case BLACK_PEN: return STOCK_BLACK_PEN;       // the default pen
        case SYSTEM_FONT: return STOCK_SYSTEM_FONT;   // the default font
        default:
            throw new Error('GetStockObject(' + i + '): index not used by the game (only 4)');
    }
}
