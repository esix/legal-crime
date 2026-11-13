// HUD layout and isometric tile geometry of the game screen (read-only data of the original executable),
// shared by CGameScreen.ts and the other gameScreen modules.

// Isometric tile geometry of the map view, in pixels.
export const TILE = {
    width: 40,        // full tile width (half of it is the column phase of the draw walk)
    overhang: 101,    // how far tall objects reach above their cell: scroll Y may go this far above 0 and rows this
                      // far below the view are still drawn
    stepX: 40,        // x step between two cells drawn along one row of the draw walk
    height: 20,       // full tile height
    halfWidth: 20,    // screen x per map cell step
    halfHeight: 10,   // screen y per map cell step
};

// The map view rectangle (CGameScreen.mapViewLeft / Top / Width / Height): the full view above the HUD, the smallest
// view, the width and height the margins are subtracted from (twice each), and the margin step of the zoom keys
// (zoomViewByKey).
export const MAP_VIEW = {
    FULL_WIDTH: 800,
    FULL_HEIGHT: 380,
    MIN_WIDTH: 400,
    MIN_HEIGHT: 200,
    MAX_LEFT: 200,
    MAX_TOP: 100,
    MARGIN_BASE_WIDTH: 800,
    MARGIN_BASE_HEIGHT: 400,
    ZOOM_STEP_X: 40,
    ZOOM_STEP_Y: 20,
};

// HUD rectangles {left, top, right, bottom} (inclusive bounds in the hit tests).
export const HUD = {
    minimap: { left: 10, top: 390, right: 210, bottom: 590 },
    selectionPanel: { left: 230, top: 390, right: 486, bottom: 553 },   // info panel and the large command buttons
    budgetPanel: { left: 507, top: 390, right: 707, bottom: 589 },      // the five budget sliders
    recruitPanel: { left: 728, top: 390, right: 789, bottom: 589 },     // blood meter and the small recruit buttons
    menuButton: { left: 5, top: 0, right: 55, bottom: 13 },             // the menu opens (and the message log starts) below it
};

// Top-left corners of the 6 large command buttons (hudButtons 0..5). Table at 0x476b18.
export const LARGE_BUTTONS = [
    { x: 230, y: 504 }, { x: 273, y: 504 }, { x: 316, y: 504 }, { x: 359, y: 504 }, { x: 402, y: 504 }, { x: 445, y: 504 },
];

// The hudButtons index of small recruit button 0: recruit slot k is hudButtons[FIRST_SMALL_BUTTON + k].
export const FIRST_SMALL_BUTTON = 6;

// Top-left corners of the 12 small recruit buttons (hudButtons 6..17), indexed by recruit slot. Table at 0x476b48.
export const SMALL_BUTTONS = [
    { x: 730, y: 392 }, { x: 730, y: 425 }, { x: 730, y: 458 }, { x: 730, y: 491 }, { x: 730, y: 524 }, { x: 730, y: 557 },
    { x: 760, y: 392 }, { x: 760, y: 425 }, { x: 760, y: 458 }, { x: 760, y: 491 }, { x: 760, y: 524 }, { x: 760, y: 557 },
];

// The five budget sliders {left, top, right, bottom}; a slider value is a pixel offset from left. Table at 0x476bf8.
export const SLIDERS = [
    { left: 546, top: 447, right: 680, bottom: 471 },
    { left: 546, top: 472, right: 680, bottom: 498 },
    { left: 546, top: 499, right: 680, bottom: 525 },
    { left: 546, top: 526, right: 680, bottom: 553 },
    { left: 546, top: 554, right: 680, bottom: 580 },
];

/**
 * CGameScreen.hoveredMenuButton: the game menu is closed (CLOSED), open with no item hovered (NONE, also while the menu
 * button is pressed), or open with that item hovered.
 *
 * The item labels are artwork: Menu.bmp has a picture of the whole menu for each value from NONE to QUIT
 * (MENU_PICTURE), so a new item means redrawing them all and adding one, and raising drawMenuStrip's limit of 7.
 */
export const MENU_HOVER = { CLOSED: -1, NONE: 0, ALLIES: 1, MESSAGE: 2, RANK: 3, MONEY: 4, HELP: 5, RESTART: 6, QUIT: 7 };

// Pics\Menu.bmp holds the open menu as a grid of pictures, 4 to a row: the picture of hoveredMenuButton h is in
// column h % 4 and row h / 4 (drawMenuStrip).
export const MENU_PICTURE = { width: 92, height: 108, columns: 4 };

// Items of the drop-down game menu {left, top, right, bottom}, with the hoveredMenuButton value of each.
// Table at 0x476c48 (in this order: restart, allies, message, rank, money, help, quit).
export const MENU_ITEMS = {
    restart: { left: 5, top: 93, right: 96, bottom: 107 },    // hover 6: restart the episode (single player only)
    allies: { left: 5, top: 18, right: 96, bottom: 32 },      // hover 1: ally window
    message: { left: 5, top: 33, right: 96, bottom: 47 },     // hover 2: message window
    rank: { left: 5, top: 48, right: 96, bottom: 62 },        // hover 3: rank window
    money: { left: 5, top: 63, right: 96, bottom: 77 },       // hover 4: money window
    help: { left: 5, top: 78, right: 96, bottom: 92 },        // hover 5: episode tip window
    quit: { left: 5, top: 108, right: 96, bottom: 122 },      // hover 7: quit to the main menu (after a confirmation)
};

// The slider hit test runs over six table entries: the original's loop goes one entry past the slider table into
// the first menu item (unreachable from inside the budget panel).
export const SLIDER_HIT_RECTS = [...SLIDERS, MENU_ITEMS.restart];
