// The layout and timings of the join-game screen (read-only data of the original executable), shared by
// CJoinGameScreen.ts and joinGameScreen/frame.ts.

// Join screen layout (RECT table at 0x477890; inclusive bounds for hit tests).
export const JOIN_LAYOUT = {
    leaveButton: { left: 301, top: 535, right: 501, bottom: 577 },   // also the button picture's position
    ownReadyMarkSrc: { left: 100, top: 84, right: 113, bottom: 106 },  // source rect in the buttons picture
    peerReadyMarkSrc: { left: 113, top: 84, right: 121, bottom: 99 },  // source rect in the buttons picture
    readyBox: { left: 35, top: 114, right: 71, bottom: 144 },          // toggles isReady; marks drawn at left + 0xc
    textBox: { left: 406, top: 115, right: 764, bottom: 143 },         // chat/name input; also the info-text column
    playerList: { left: 36, top: 150, right: 749, bottom: 270 },       // only top and bottom are used
};

// Timings, in ms.
export const READY_BLINK_MS = 250;               // the own ready mark blinks with this half-period while not ready
export const BUTTON_PRESS_SLEEP_MS = 250;        // the pressed leave button stays on screen this long
export const ADDRESS_POLL_MS = 5000;             // without a comm: the period of the join request to the list server
export const HANDSHAKE_POLL_MS = 1000;           // with a comm: the period of the join request / status packet to the host
