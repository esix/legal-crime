// Screen areas, button sprite rectangles and timings of the start-net screen (read-only data of the original
// executable), shared by CStartNetScreen.ts and the startNetScreen modules.

// Screen areas and button sprite rectangles { left, top, right, bottom } (table at 0x488a48, 16-byte rows).
// Rows 0..2 are the three bottom buttons (the hover/click code indexes them by button number); the other rows used by
// index are source rectangles in buttonsSurface (4/5: button 0 hovered/pressed, 6/7: button 1, 8/9: button 2,
// 10: button 0 enabled, 17: button 1 enabled). Rows 12 and 18 are not read. The column titles are part of the
// background picture (Pics\StartNet.bmp): "Кто начал" (who started) over row 11, "Карта" (map) above the text column
// its clicks sort (x from 189, drawSessionRows), only partly over row 13's rectangle, "Описание" (description) over
// row 15, none over row 14.
export const AREAS = [
    { left: 35, top: 539, right: 234, bottom: 581 },    // 0: button 0
    { left: 301, top: 539, right: 500, bottom: 581 },   // 1: button 1
    { left: 569, top: 539, right: 768, bottom: 581 },   // 2: button 2
    { left: 36, top: 378, right: 747, bottom: 498 },    // 3: game session list
    { left: 402, top: 288, right: 600, bottom: 330 },   // 4: sprite, button 0 hovered
    { left: 402, top: 330, right: 600, bottom: 372 },   // 5: sprite, button 0 pressed
    { left: 402, top: 414, right: 600, bottom: 456 },   // 6: sprite, button 1 hovered
    { left: 402, top: 456, right: 600, bottom: 498 },   // 7: sprite, button 1 pressed
    { left: 402, top: 498, right: 600, bottom: 540 },   // 8: sprite, button 2 hovered
    { left: 402, top: 540, right: 600, bottom: 582 },   // 9: sprite, button 2 pressed
    { left: 402, top: 246, right: 600, bottom: 288 },   // 10: sprite, button 0 enabled
    { left: 35, top: 340, right: 141, bottom: 364 },    // 11: sort header, host/location column
    { left: 705, top: 340, right: 753, bottom: 364 },   // 12: (not read)
    { left: 190, top: 340, right: 243, bottom: 364 },   // 13: sort header, map column
    { left: 322, top: 340, right: 381, bottom: 364 },   // 14: sort header, game option column
    { left: 409, top: 340, right: 753, bottom: 364 },   // 15: sort header, description column
    { left: 25, top: 585, right: 775, bottom: 600 },    // 16: ticker strip
    { left: 402, top: 372, right: 600, bottom: 414 },   // 17: sprite, button 1 enabled
    { left: 36, top: 155, right: 747, bottom: 275 },    // 18: (not read)
    { left: 350, top: 0, right: 600, bottom: 210 },     // 19: sprite, open server list panel
    { left: 114, top: 86, right: 364, bottom: 106 },    // 20: server selector line (click toggles the server list)
    { left: 120, top: 109, right: 337, bottom: 313 },   // 21: server list
    { left: 38, top: 121, right: 211, bottom: 301 },    // 22: lobby player list
    { left: 243, top: 121, right: 764, bottom: 271 },   // 23: chat text
];
/**
 * The three bottom buttons (rows of AREAS); chosenButton is button + 1, which menuScreens reads as START_NET_RESULT.
 */
export const START_NET_BUTTON = { JOIN: 0, HOST: 1, BACK: 2 } as const;
/**
 * The rows of AREAS that are source rectangles in buttonsSurface.
 */
export const BUTTON_SPRITE = {
    JOIN_HOVER: 4, JOIN_PRESSED: 5, JOIN_ENABLED: 10,
    HOST_HOVER: 6, HOST_PRESSED: 7, HOST_ENABLED: 17,
    BACK_HOVER: 8, BACK_PRESSED: 9,
} as const;
export const SESSION_LIST = AREAS[3];
export const SORT_HOST_HEADER = AREAS[11];
export const SORT_MAP_HEADER = AREAS[13];
export const SORT_OPTION_HEADER = AREAS[14];
export const SORT_DESCRIPTION_HEADER = AREAS[15];
export const TICKER_STRIP = AREAS[16];
export const SERVER_PANEL_SPRITE = AREAS[19];
export const SERVER_BUTTON = AREAS[20];
export const SERVER_LIST = AREAS[21];
export const LOBBY_LIST = AREAS[22];
export const CHAT_LIST = AREAS[23];

// Timings, in ms. After a server is selected, the server list stays closed and the status line blinks for
// SERVER_SELECT_LOCK_MS (the blink stops after SERVER_SELECT_BLINK_MS once lobby players arrive).
export const SERVER_SELECT_LOCK_MS = 10000;
export const SERVER_SELECT_BLINK_MS = 1000;
export const ANIM_FRAME_MS = 199;                // the animation advances when more than this has passed
export const LOBBY_KEEPALIVE_MS = 5000;          // the period of updateLobbyConnection's keep-alive / prune step
