// Named arguments of the text-drawing calls: the font index, the alignment offset and the colour indices of
// drawShadowedText / drawShadowedTextAligned (text.ts) and of CTextWidget.configureTextBox. Each value is exactly
// the number the code passes; a constant only names it.
//
// The two drawing functions differ in two ways a caller must keep apart:
// - the alignment offset is added to the colour index in drawShadowedText, but to the font index in
//   drawShadowedTextAligned (which also knows ALIGN_RIGHT);
// - they pick the colour from different tables: TEXT_COLOR for drawShadowedText, ALIGNED_TEXT_COLOR for
//   drawShadowedTextAligned. Only GREEN and BROWN are the same colour in both.
// The colours are written as RGB; the tables in text.ts hold the same values as COLORREFs (0xBBGGRR).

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

/** Added to the colour index (drawShadowedText) or to the font index (drawShadowedTextAligned): centre the text
 *  on x. */
export const ALIGN_CENTER = 100;
/** Added to the font index of drawShadowedTextAligned: right-align the text on x. */
export const ALIGN_RIGHT = 200;

/** Added to the font index of CTextWidget.configureTextBox: draw the text in the alternate colour (red instead of
 *  yellow). */
export const TEXT_BOX_ALT_COLOR = 100;

/** Colour indices of drawShadowedText; an index past the table draws PALE_YELLOW. */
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

/** Colour indices of drawShadowedTextAligned; an index past the table draws YELLOW. */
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
