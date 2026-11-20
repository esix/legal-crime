// The GDI32 call the game still makes: GetStockObject (the window class brush). Text and shapes are drawn with
// ./draw.ts, pictures are loaded with loadPictureSurface (./display.ts).
import { BLACK_BRUSH } from "../runtime/winsdk.ts";
import { STOCK_BLACK_BRUSH } from "./dc.ts";
import type { GdiBrush } from "./dc.ts";

/** GetStockObject — the game only asks for BLACK_BRUSH (4), for the window class background. */
export function GetStockObject(i: number): GdiBrush {
    switch (i) {
        case BLACK_BRUSH: return STOCK_BLACK_BRUSH;   // the only index the game passes
        default:
            throw new Error("GetStockObject(" + i + "): index not used by the game (only 4)");
    }
}
