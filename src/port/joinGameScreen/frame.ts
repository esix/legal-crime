// The per-frame steps of CJoinGameScreen.drawScreen (sub_417c90), in call order: the player list scroll range, then the
// screen drawn back to front, and last the removal of players whose ping is 0. The text
// helpers format into a local text (a 0x54-byte stack buffer in the original). None of this runs in the port
// (CJoinGameScreen.ts header).
// <imports>
import { G } from "../../runtime/globals.ts";
import { cbyte } from "../../runtime/mem.ts";
import { PING_FAIR_MS, PING_GOOD_MS } from "../classes.ts";
import { format } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { formatNumberWithSpaces } from "../text.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { ALIGNED_TEXT_COLOR, showShadowedTextAligned, FONT } from "../textStyle.ts";
import { BUTTON_HEIGHT } from "../uiStyle.ts";
import { LIST_ROW_HEIGHT, LIST_ROW_LAST_LINE, LIST_VISIBLE_ROWS } from "../newGameScreen/layout.ts";
import { JOIN_LAYOUT, READY_BLINK_MS } from "./layout.ts";
import type { Surface } from "../../host/display.ts";
import type { CGameSetupPlayer, CJoinGameScreen, GameCommunication, Rect } from "../classes.ts";
// </imports>

// The name and ping columns { x, width } of the player list. The own name and its ping ("None") are drawn on the line
// above the list, at y 115.
const NAME_COLUMN = { x: 79, width: 220 };
const PING_COLUMN = { x: 299, width: 95 };

/** Sets the player list scroll bar's range (8 visible rows), clamps its value and repeats a held scroll button. */
export function updatePlayerScrollRange(screen: CJoinGameScreen) {
    // count of the player list's embedded CList
    const res = (screen.playerList.items.getSignedCount() - LIST_VISIBLE_ROWS) | 0;
    let count = res;
    if (res > 0) {
        const scrollBar = screen.playerListScrollBar;
        scrollBar.setMaxValue(res);
        if ((scrollBar.getValue() | 0) > count) {
            scrollBar.setValue(count);
        }
    } else {
        const emptyScrollBar = screen.playerListScrollBar;
        emptyScrollBar.setMaxValue(0);
        emptyScrollBar.setValue(0);
    }
    screen.playerListScrollBar.autoRepeatPressedButton();
}

/**
 * Blits the hovered leave button and the own ready mark (steady while ready, blinking otherwise), and toggles the
 * blink every READY_BLINK_MS.
 */
export function drawLeaveButtonAndReadyMark(screen: CJoinGameScreen, backBuffer: Surface, srcRect: Rect) {
    if (screen.hoveredButton === 0) {
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 200;
        srcRect.bottom = BUTTON_HEIGHT;
        backBuffer.drawSurface(screen.buttonSurface, srcRect,
            JOIN_LAYOUT.leaveButton.left, JOIN_LAYOUT.leaveButton.top);
    }
    if (screen.isReady === 1 || screen.blinkState !== 0) {
        srcRect.left = JOIN_LAYOUT.ownReadyMarkSrc.left;
        srcRect.top = JOIN_LAYOUT.ownReadyMarkSrc.top;
        srcRect.right = JOIN_LAYOUT.ownReadyMarkSrc.right;
        srcRect.bottom = JOIN_LAYOUT.ownReadyMarkSrc.bottom;
        backBuffer.drawSurface(screen.buttonSurface, srcRect, (JOIN_LAYOUT.readyBox.left + 12) | 0, (JOIN_LAYOUT.readyBox.top + 4) | 0);
    }
    if ((readTickCount() | 0) > ((screen.blinkTick + READY_BLINK_MS) | 0)) {
        screen.blinkTick = readTickCount() >>> 0;
        screen.blinkState = (1 - screen.blinkState) | 0;
    }
}

/**
 * Draws the host's game settings (game type, map, max players, starting cash, allied victory, description) and the
 * local player's name.
 */
export function drawGameInfo(screen: CJoinGameScreen) {
    // 0x54-byte stack buffer in the original
    let text = "";
    showShadowedTextAligned(G.gameTypeNames[screen.gameType], 327, 341, 200, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    showShadowedTextAligned(screen.mapName, 327, 307, 586, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    // "%ld"
    text = format("%ld", screen.maxPlayers);
    showShadowedTextAligned(text, 327, 375, 100, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    const cashText = formatNumberWithSpaces(screen.startingCash);
    showShadowedTextAligned(cashText, 327, 409, 200, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    // the host's allied-victory switch, as "Yes" / "No"
    if (screen.hostAlliedVictory !== 0) {
        // sprintf with the table string as format, no further arguments
        text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0));   // "Yes"
    } else {
        text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 1));   // "No"
    }
    showShadowedTextAligned(text, 327, 443, 100, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    showShadowedTextAligned(screen.gameDescription, 328, 478, 445, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    const playerName = G.app.getConfig().getPlayerName();
    showShadowedTextAligned(playerName, NAME_COLUMN.x, 115, NAME_COLUMN.width, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
}

/**
 * Draws the visible player rows from the scroll position: the name (red for a demo player), the ping (coloured by
 * PING_GOOD_MS / PING_FAIR_MS) and the info text. The own entry takes no row; it draws "None" in the ping column of the
 * name line instead.
 */
export function drawPlayerRows(screen: CJoinGameScreen, comm: GameCommunication | 0) {
    let text: string;
    let rowY = JOIN_LAYOUT.playerList.top;
    let entry = firstVisibleEntry(screen);
    const playerList = screen.playerList;
    if (entry !== 0 && ((JOIN_LAYOUT.playerList.bottom - LIST_ROW_LAST_LINE) | 0) > rowY) {
        for (;;) {
            if (entry.getPlayerId() === screen.playerSlotId) {
                text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 5));   // "None"
                showShadowedTextAligned(text, PING_COLUMN.x, 115, PING_COLUMN.width, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
            } else {
                let nameColor;
                if (entry.isDemoPlayer() !== 0) {
                    nameColor = ALIGNED_TEXT_COLOR.RED;
                } else {
                    nameColor = ALIGNED_TEXT_COLOR.YELLOW;
                }
                if (cbyte(entry.getPlayerName(), 0) !== 0) {
                    if (entry.isDemoPlayer() !== 0) {
                        // Original bug: the original can overflow the 0x54-byte stack buffer here (unbounded sprintf of
                        // a packet string)
                        const entryName = entry.getPlayerName();
                        text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 2), entryName);   // "%s (demo)"
                    } else {
                        // "%s"
                        // Original bug: the original can overflow the 0x54-byte stack buffer here
                        text = format("%s", entry.getPlayerName());
                    }
                } else {
                    text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 3));   // "Unknown"
                }
                showShadowedTextAligned(text, NAME_COLUMN.x, rowY, NAME_COLUMN.width, FONT.ARIAL16, nameColor);
                let ping = 0;
                if (comm === 0) {
                    text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 4));   // "None"
                } else {
                    const playerId = entry.getPlayerId();
                    ping = comm.getPlayerPing(playerId);
                    text = format("%ld", ping);
                }
                if ((ping | 0) <= PING_GOOD_MS) {
                    showShadowedTextAligned(text, PING_COLUMN.x, rowY, PING_COLUMN.width,
                        FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
                } else if ((ping | 0) <= PING_FAIR_MS) {
                    showShadowedTextAligned(text, PING_COLUMN.x, rowY, PING_COLUMN.width, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
                } else {
                    showShadowedTextAligned(text, PING_COLUMN.x, rowY, PING_COLUMN.width,
                        FONT.ARIAL16, ALIGNED_TEXT_COLOR.RED);
                }
                if (cbyte(entry.getInfoText(), 0) !== 0) {
                    // Original bug: the original can overflow the 0x54-byte stack buffer here
                    text = format("%s", entry.getInfoText());
                    showShadowedTextAligned(text, JOIN_LAYOUT.textBox.left, rowY, (JOIN_LAYOUT.textBox.right - JOIN_LAYOUT.textBox.left) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
                }
                rowY = (rowY + LIST_ROW_HEIGHT) | 0;
            }
            entry = playerList.getFirstOrNextItem(0);
            if (entry === 0) break;
            if (((JOIN_LAYOUT.playerList.bottom - LIST_ROW_LAST_LINE) | 0) <= rowY) break;
        }
    }
}

/** Blits a ready mark on the visible row of each other player that is ready. */
export function drawReadyMarks(screen: CJoinGameScreen, backBuffer: Surface, srcRect: Rect) {
    let rowY = JOIN_LAYOUT.playerList.top;
    let entry = firstVisibleEntry(screen);
    const playerList = screen.playerList;
    if (entry !== 0 && ((JOIN_LAYOUT.playerList.bottom - LIST_ROW_LAST_LINE) | 0) > rowY) {
        do {
            if (entry.getPlayerId() !== screen.playerSlotId) {
                if (entry.getReadyFlag() !== 0) {
                    srcRect.left = JOIN_LAYOUT.peerReadyMarkSrc.left;
                    srcRect.top = JOIN_LAYOUT.peerReadyMarkSrc.top;
                    srcRect.right = JOIN_LAYOUT.peerReadyMarkSrc.right;
                    srcRect.bottom = JOIN_LAYOUT.peerReadyMarkSrc.bottom;
                    backBuffer.drawSurface(screen.buttonSurface, srcRect, (JOIN_LAYOUT.readyBox.left + 12) | 0, rowY);
                }
                rowY = (rowY + LIST_ROW_HEIGHT) | 0;
            }
            entry = playerList.getFirstOrNextItem(0);
            if (entry === 0) break;
        } while (((JOIN_LAYOUT.playerList.bottom - LIST_ROW_LAST_LINE) | 0) > rowY);
    }
}

/**
 * Walks the player entries and, at each other player whose ping is 0, deletes an entry and restarts the walk. A ping of
 * 0 doubles as "the comm has no slot for this id" (getPlayerPing): a silent peer keeps its slot and last average until
 * the comm's drop rule. The silence check of this list is CGameSetupPlayerList.pruneStaleItems.
 */
export function prunePlayersWithoutPing(screen: CJoinGameScreen, comm: GameCommunication | 0) {
    const playerList = screen.playerList;
    let entry: CGameSetupPlayer | 0 = playerList.getFirstOrNextItem(1);
    if (entry === 0) {
        return;
    }
    for (;;) {
        if (entry.getPlayerId() !== screen.playerSlotId) {
            const playerId = entry.getPlayerId();
            if ((comm as GameCommunication).getPlayerPing(playerId) === 0) {
                // Original bug: this deletes the list's first entry, not the one without a slot (sub_4449f0 goes to
                // the first item).
                playerList.deleteFirstItem();
                entry = playerList.getFirstOrNextItem(1);
                if (entry === 0) {
                    return;
                }
                continue;
            }
        }
        entry = playerList.getFirstOrNextItem(0);
        if (entry === 0) {
            return;
        }
    }
}

/** The first player entry in view: the list's first entry after skipping the rows scrolled off the top (or 0). */
function firstVisibleEntry(screen: CJoinGameScreen): CGameSetupPlayer | 0 {
    let count = 0;
    const playerList = screen.playerList;
    let entry: CGameSetupPlayer | 0 = playerList.getFirstOrNextItem(1);
    if (entry !== 0 && (screen.playerListScrollBar.getValue() | 0) > 0) {
        do {
            count = (count + 1) | 0;
            entry = playerList.getFirstOrNextItem(0);
            if (entry === 0) break;
        } while ((screen.playerListScrollBar.getValue() | 0) > count);
    }
    return entry;
}
