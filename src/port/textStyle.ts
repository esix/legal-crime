// The shadowed text functions showShadowedText / showShadowedTextAligned (the original's two text-drawing functions,
// which show the text as an HTML label, ui/labels.ts, instead of drawing it into the frame) and the named arguments
// of the text calls: the font index, the alignment offset and the colour indices of those two functions and of
// CTextWidget.configureTextBox. Each value is exactly the number the code passes; a constant only names it.
//
// The two functions differ in two ways a caller must keep apart:
// - the alignment offset is added to the colour index in showShadowedText, but to the font index in
//   showShadowedTextAligned (which also knows ALIGN_RIGHT);
// - they pick the colour from different tables: TEXT_COLOR for showShadowedText, ALIGNED_TEXT_COLOR for
//   showShadowedTextAligned. Only GREEN and BROWN are the same colour in both.
// The colours are written as RGB; the tables in the two functions hold the same values as COLORREFs (0xBBGGRR).
// <imports>
import { cssFromColorref } from "../host/colors.ts";
import { cString } from "./crt.ts";
import { showLabel } from "../ui/labels.ts";
// </imports>
import type { CText } from "../runtime/mem.ts";

/** Font indices of CApp.getFont (created in CApp.initWindowAndDisplay); an index above 4 gives ARIAL16. */
export const FONT = {
    /** Arial, 14 pixels, normal weight. */
    ARIAL14: 0,
    /** Arial, 16 pixels, weight 500. */
    ARIAL16: 1,
    /** Arial, 24 pixels, bold. */
    ARIAL24_BOLD: 2,
    /** Arial, 16 pixels, bold. */
    ARIAL16_BOLD: 3,
    /** Arial, 28 pixels, bold. */
    ARIAL28_BOLD: 4,
};

/**
 * Added to the colour index (showShadowedText) or to the font index (showShadowedTextAligned): centre the text on x.
 */
export const ALIGN_CENTER = 100;
/** Added to the font index of showShadowedTextAligned: right-align the text on x. */
export const ALIGN_RIGHT = 200;

/**
 * Added to the font index of CTextWidget.configureTextBox: draw the text in the alternate colour (red instead of
 * yellow).
 */
export const TEXT_BOX_ALT_COLOR = 100;

/** Colour indices of showShadowedText; an index past the table draws PALE_YELLOW. */
export const TEXT_COLOR = {
    /** RGB 00ff00. */
    GREEN: 0,
    /** RGB d64a4a. */
    RED: 1,
    /** RGB fff77b. */
    PALE_YELLOW: 2,
    /** RGB 8cefc6. */
    MINT: 3,
    /** RGB 524218. */
    BROWN: 4,
};

/** Colour indices of showShadowedTextAligned; an index past the table draws YELLOW. */
export const ALIGNED_TEXT_COLOR = {
    /** RGB 00ff00. */
    GREEN: 0,
    /** RGB ff0000. */
    RED: 1,
    /** RGB ffff00. */
    YELLOW: 2,
    /** RGB 0000ff. */
    BLUE: 3,
    /** RGB 524218. */
    BROWN: 4,
    /** RGB 524218, drawn without the shadow. */
    BROWN_NO_SHADOW: 5,
};

// The ui.css font class of a FONT index (CApp.getFont: an index above 4 gives ARIAL16).
const FONT_CLASSES = ["arial14", "arial16", "arial24-bold", "arial16-bold", "arial28-bold"];
export function fontClass(fontIndex: number): string {
    return FONT_CLASSES[fontIndex] ?? "arial16";
}

// Original: sub_40f126 at 0x40f126
/**
 * Shows width-clipped text with a dark shadow in a palette colour, optionally centred.
 *
 * text is a string-table entry (typed string | 0); a NULL text is never passed.
 * colorIndex + ALIGN_CENTER (100) centres the text. The original draws text with a 2-pixel shadow (colour 0x101010)
 * and then in the colour picked by colorIndex, shortened until it fits maxWidth; here it is an HTML label
 * (ui/labels.ts) cut to maxWidth. fontIndex is a FONT, colorIndex a TEXT_COLOR (above); this colour table is not the
 * one of showShadowedTextAligned.
 */
export function showShadowedText(text: CText | 0, x: number, y: number, maxWidth: number, fontIndex: number, colorIndex: number): void {
    let align: "left" | "center" = "left";
    if (colorIndex >= ALIGN_CENTER) {
        colorIndex -= ALIGN_CENTER;
        align = "center";
    }
    const COLORS = [0x00ff00, 0x4a4ad6, 0x7bf7ff, 0xc6ef8c, 0x184252];   // TEXT_COLOR, as COLORREFs
    showLabel({ text: cString(text as CText), x, y, width: maxWidth, font: fontClass(fontIndex),
        color: cssFromColorref(COLORS[colorIndex] ?? 0x7bf7ff), align, shadow: true });
}

// Original: sub_41a648 at 0x41a648
/**
 * Shows text clipped to a width with a drop shadow, alignment and colour by index.
 *
 * text is a string-table entry (typed string | 0); a NULL text is never passed.
 * fontIndex + ALIGN_CENTER (100) centres the text, + ALIGN_RIGHT (200) right-aligns it. The original draws text with a
 * 2-pixel shadow (colour 0x101010, skipped when colorIndex is 5) and then in the colour picked by colorIndex,
 * shortened until it fits maxWidth; here it is an HTML label (ui/labels.ts) cut to maxWidth. fontIndex is a FONT,
 * colorIndex an ALIGNED_TEXT_COLOR (above); this colour table is not the one of showShadowedText.
 */
export function showShadowedTextAligned(text: CText | 0, x: number, y: number, maxWidth: number, fontIndex: number, colorIndex: number): void {
    let align: "left" | "center" | "right" = "left";
    if (fontIndex >= ALIGN_RIGHT) {
        fontIndex -= ALIGN_RIGHT;
        align = "right";
    } else if (fontIndex >= ALIGN_CENTER) {
        fontIndex -= ALIGN_CENTER;
        align = "center";
    }
    const COLORS = [0x00ff00, 0x0000ff, 0x00ffff, 0xff0000, 0x184252, 0x184252];   // ALIGNED_TEXT_COLOR, as COLORREFs
    showLabel({ text: cString(text as CText), x, y, width: maxWidth, font: fontClass(fontIndex),
        color: cssFromColorref(COLORS[colorIndex] ?? 0x00ffff), align, shadow: colorIndex !== 5 });
}
