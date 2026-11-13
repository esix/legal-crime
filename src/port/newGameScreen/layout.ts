// The buttons, rectangles and the starting money step of the new-game screen (read-only data of the original
// executable), shared by CNewGameScreen.ts and newGameScreen/frame.ts.

// The three buttons (RECT table at 0x480c4c; inclusive hit-test bounds, picture blitted at left, top) with their
// source rectangles in the buttons picture: hoverSrc / pressedSrc (table at 0x480cec, 2 RECTs per button).
export const NG_BUTTONS = [
    {
        left: 35, top: 535, right: 235, bottom: 577,
        hoverSrc: { left: 0, top: 0, right: 200, bottom: 42 },
        pressedSrc: { left: 0, top: 42, right: 200, bottom: 84 },
    },
    {
        left: 301, top: 535, right: 501, bottom: 577,
        hoverSrc: { left: 0, top: 84, right: 200, bottom: 126 },
        pressedSrc: { left: 0, top: 126, right: 200, bottom: 168 },
    },
    {
        left: 569, top: 535, right: 769, bottom: 577,
        hoverSrc: { left: 0, top: 168, right: 200, bottom: 210 },
        pressedSrc: { left: 0, top: 210, right: 200, bottom: 252 },
    },
];

/**
 * The rows of NG_BUTTONS.
 *
 * handleMouseDown returns button + 1 for START and BACK, 0 for KICK (NEW_GAME_RESULT in application/menuScreens.ts).
 */
export const NG_BUTTON = { KICK: 0, START: 1, BACK: 2 } as const;

// Source rectangles of buttons 0 and 1 drawn while the button is usable and not hovered (RECT[2] at 0x480d4c).
export const NG_BUTTON_ENABLED_SRC = [
    { left: 0, top: 252, right: 200, bottom: 294 },
    { left: 0, top: 294, right: 200, bottom: 336 },
];

// Other new-game screen rectangles (same table, inclusive hit-test bounds).
export const NG_LAYOUT = {
    nameColumn: { left: 74, top: 115, right: 298, bottom: 143 },     // player names; pings at right + 3
    mapList: { left: 409, top: 341, right: 749, bottom: 461 },       // 15-pixel rows
    maxPlayersBar: { left: 25, top: 382, right: 315, bottom: 402 },
    infoInput: { left: 406, top: 115, right: 764, bottom: 143 },     // also the info-text column of the player list
    playerList: { left: 37, top: 150, right: 749, bottom: 270 },     // 15-pixel rows; ready marks at left + 12
    gameTypeBar: { left: 25, top: 325, right: 155, bottom: 345 },
    readyMarkSrc: { left: 179, top: 358, right: 187, bottom: 373 },  // source rect in the buttons picture
    moneyBar: { left: 174, top: 415, right: 281, bottom: 435 },
    alliedVictoryBox: { left: 28, top: 447, right: 50, bottom: 470 }, // the allied-victory tick box; tick drawn at left + 4
};

// The starting money is the money spinner's value times this.
export const STARTING_MONEY_STEP = 50000;

// The rows of the two setup screens' lists (joinGameScreen uses them too): LIST_ROW_HEIGHT pixels per row and
// LIST_VISIBLE_ROWS rows in view (a list's scroll range is its item count minus that). A row is drawn while its last
// pixel line, row top + LIST_ROW_LAST_LINE, lies above the list's bottom edge.
export const LIST_ROW_HEIGHT = 15;
export const LIST_ROW_LAST_LINE = 14;
export const LIST_VISIBLE_ROWS = 8;

// The game type of an unlicensed game ("Demo game", G.gameTypeNames[5]): it is announced, sent to the players and shown
// instead of the game type spinner's value, which stays pinned at 0.
export const DEMO_GAME_TYPE = 5;
