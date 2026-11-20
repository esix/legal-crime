// The GDI32 call the game still makes: GetStockObject (the window class brush). Text and shapes are drawn with
// ./draw.ts, pictures are loaded with loadPictureSurface (./display.ts).
import { BLACK_BRUSH } from "../runtime/winsdk.ts";

/** A GDI brush: { gdi: 'brush', color }. */
export interface GdiBrush {
    gdi: "brush";
    color: number;
}

// ---- stock objects (GetStockObject indices per the Win32 SDK wingdi.h) ----
const STOCK_BLACK_BRUSH: GdiBrush = { gdi: "brush", color: 0x000000 };       // BLACK_BRUSH 4 (the game's window class)

/** GetStockObject — the game only asks for BLACK_BRUSH (4), for the window class background. */
export function GetStockObject(i: number): GdiBrush {
    switch (i) {
        case BLACK_BRUSH: return STOCK_BLACK_BRUSH;   // the only index the game passes
        default:
            throw new Error("GetStockObject(" + i + "): index not used by the game (only 4)");
    }
}
