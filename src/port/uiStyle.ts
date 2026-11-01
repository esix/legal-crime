// The button geometry and timing that the menu screens share. Each value is exactly the number the code passes; a
// constant only names it.

/**
 * The height of one row of a screen's button picture (buttonSurface): the screens cut a button's normal, hovered and
 * pressed images from rows of this height.
 */
export const BUTTON_HEIGHT = 0x2a;
/** How long (ms) a screen shows a pressed button (Sleep after drawing it) before its click handler returns. */
export const BUTTON_PRESS_MS = 250;
