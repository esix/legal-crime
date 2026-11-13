// The per-frame steps of CNewGameScreen.drawScreen (sub_424c51), in call order: the button flags, the list scroll
// ranges and the max-players clamp, then the screen drawn back to front, and last the removal of players whose ping is
// 0. The text helpers format into a local text (a 0x54-byte stack buffer in the original). None of this runs in the
// port (CNewGameScreen.ts header).
// <imports>
import { fillRect } from "../../host/draw.ts";
import { G } from "../../runtime/globals.ts";
import { cbyte, uint16 } from "../../runtime/mem.ts";
import { CONFIG_FILE_PATH, PING_FAIR_MS, PING_GOOD_MS } from "../classes.ts";
import { format } from "../crt.ts";
import { formatNumberWithSpaces } from "../text.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { ALIGNED_TEXT_COLOR, showShadowedTextAligned, FONT } from "../textStyle.ts";
import {
    DEMO_GAME_TYPE, LIST_ROW_HEIGHT, LIST_ROW_LAST_LINE, LIST_VISIBLE_ROWS, NG_BUTTON, NG_BUTTON_ENABLED_SRC,
    NG_BUTTONS, NG_LAYOUT, STARTING_MONEY_STEP
} from "./layout.ts";
import type { Surface } from "../../host/display.ts";
import type { CAppConfig, CNewGameScreen, CScrollBar, GameCommunication, Rect } from "../classes.ts";
// </imports>

// The width of the ping column, which starts 3 pixels right of NG_LAYOUT.nameColumn.
const PING_COLUMN_WIDTH = 94;

/**
 * Sets canStartGame (every player ready, the game registered or started from the command line, and the player
 * count between the max-players spinner's minimum and its value) and hasSelectedPlayer (a player entry is selected).
 */
export function updateButtonFlags(screen: CNewGameScreen) {
    const entries = screen.playerEntries;
    let canStart = false;
    if (entries.areAllItemsReady() !== 0 &&
        ((screen.registeredSessionId | 0) !== -1 || G.networkFromCommandLine !== 0)) {
        const count = entries.items.getSignedCount();
        const playersSpin = screen.maxPlayersSpinner;
        if ((playersSpin.getMinValue() | 0) <= count && (playersSpin.getValue() | 0) >= count) {
            canStart = true;
        }
    }
    if (canStart) {
        screen.canStartGame = 1;
    } else {
        screen.canStartGame = 0;
    }
    let item = entries.getFirstOrNextItem(1);
    screen.hasSelectedPlayer = 0;
    if (item !== 0 && item.isSelected() === 0) {
        do {
            item = entries.getFirstOrNextItem(0);
            if (item === 0) break;
        } while (item.isSelected() === 0);
    }
    if (item !== 0) {
        screen.hasSelectedPlayer = 1;
    }
}

/** Sets the ranges of the player and map list scroll bars (8 visible rows each) and clamps their values. */
export function updateListScrollRanges(screen: CNewGameScreen) {
    let count = (screen.playerEntries.items.getSignedCount() - LIST_VISIBLE_ROWS) | 0;
    const playerBar = screen.playerListScrollBar;
    if (count > 0) {
        playerBar.setMaxValue(count);
        if ((playerBar.getValue() | 0) > count) {
            playerBar.setValue(count);
        }
    } else {
        playerBar.setMaxValue(0);
        playerBar.setValue(0);
    }
    count = (screen.mapList.getMapCount() - LIST_VISIBLE_ROWS) | 0;
    const mapBar = screen.mapListScrollBar;
    if (count > 0) {
        mapBar.setMaxValue(count);
        if ((mapBar.getValue() | 0) > count) {
            mapBar.setValue(count);
        }
    } else {
        mapBar.setMaxValue(0);
        mapBar.setValue(0);
    }
}

/** Limits the max-players spinner to the selected map's player count and passes its value to the comm object. */
export function clampMaxPlayersToMap(screen: CNewGameScreen, comm: GameCommunication | 0) {
    const maps = screen.mapList;
    let mapEntry = maps.iterateMaps(1);
    if (mapEntry !== 0 && mapEntry.isSelected() === 0) {
        do {
            mapEntry = maps.iterateMaps(0);
            if (mapEntry === 0) break;
        } while (mapEntry.isSelected() === 0);
    }
    if (mapEntry !== 0) {
        const mapPlayers = mapEntry.getMapPlayerCount();
        const playersSpin = screen.maxPlayersSpinner;
        playersSpin.setMaxValue(mapPlayers);
        const value = playersSpin.getValue();
        const maxVal = playersSpin.getMaxValue();
        if ((value | 0) > (maxVal | 0)) {
            const clampTo = playersSpin.getMaxValue();
            playersSpin.setValue(clampTo);
        }
    }
    if (comm !== 0) {
        const playerCount = screen.maxPlayersSpinner.getValue();
        comm.setMaxPlayers(playerCount);
    }
}

/**
 * Blits button 0's enabled sprite while a player is selected and button 1's while the game can start (each unless
 * hovered), then the hovered button.
 */
export function drawButtons(screen: CNewGameScreen, backBuf: Surface, srcRect: Rect) {
    if (screen.hasSelectedPlayer !== 0 && screen.hoveredButton !== NG_BUTTON.KICK) {
        srcRect.left = NG_BUTTON_ENABLED_SRC[0].left;
        srcRect.top = NG_BUTTON_ENABLED_SRC[0].top;
        srcRect.right = NG_BUTTON_ENABLED_SRC[0].right;
        srcRect.bottom = NG_BUTTON_ENABLED_SRC[0].bottom;
        backBuf.drawSurface(screen.buttonSurface, srcRect,
            NG_BUTTONS[NG_BUTTON.KICK].left, NG_BUTTONS[NG_BUTTON.KICK].top);
    }
    if (screen.canStartGame !== 0 && screen.hoveredButton !== NG_BUTTON.START) {
        srcRect.left = NG_BUTTON_ENABLED_SRC[1].left;
        srcRect.top = NG_BUTTON_ENABLED_SRC[1].top;
        srcRect.right = NG_BUTTON_ENABLED_SRC[1].right;
        srcRect.bottom = NG_BUTTON_ENABLED_SRC[1].bottom;
        backBuf.drawSurface(screen.buttonSurface, srcRect, NG_BUTTONS[NG_BUTTON.START].left, NG_BUTTONS[NG_BUTTON.START].top);
    }
    if (screen.hoveredButton >= 0) {
        const btn = NG_BUTTONS[screen.hoveredButton];
        srcRect.left = btn.hoverSrc.left;
        srcRect.top = btn.hoverSrc.top;
        srcRect.right = btn.hoverSrc.right;
        srcRect.bottom = btn.hoverSrc.bottom;
        backBuf.drawSurface(screen.buttonSurface, srcRect, btn.left, btn.top);
    }
}

/**
 * Draws the host's name, the game type (saving a changed option to the config file), the max players and the
 * starting money.
 */
export function drawGameSettings(screen: CNewGameScreen, config: CAppConfig, typeSpinner: CScrollBar) {
    // The original's stack text buffer is 0x54 bytes.
    let text = "";
    const nameColumnWidth = (NG_LAYOUT.nameColumn.right - NG_LAYOUT.nameColumn.left) | 0;
    const playerName = config.getPlayerName();
    showShadowedTextAligned(playerName, NG_LAYOUT.nameColumn.left, NG_LAYOUT.nameColumn.top, nameColumnWidth, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    const savedType = config.getGameType();
    const spinnerType = typeSpinner.getValue();
    if (savedType !== spinnerType) {
        const value = typeSpinner.getValue();
        config.setGameType(value);
        // config file name pointer
        config.saveConfigFile(CONFIG_FILE_PATH);
    }
    if (uint16(G.versionAndUnlicensedFlag) !== 0) {
        showShadowedTextAligned(G.gameTypeNames[DEMO_GAME_TYPE], 169, 322, 210, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    } else {
        const gameType = screen.gameTypeSpinner.getValue();
        showShadowedTextAligned(G.gameTypeNames[gameType], 169, 322, 210, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    }
    text = format("%ld", screen.maxPlayersSpinner.getValue());
    showShadowedTextAligned(text, 328, 380, 59, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    const moneyText = formatNumberWithSpaces(Math.imul(screen.startingMoneySpinner.getValue(), STARTING_MONEY_STEP));
    text = moneyText;
    showShadowedTextAligned(text, 293, 412, 100, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
}

/**
 * Draws the visible player rows from the scroll position: the name (red for a demo player, on a black bar when
 * selected), the ping (coloured by PING_GOOD_MS / PING_FAIR_MS) and the info text. The local player's entry takes no
 * row; it draws "None" in the ping column of the name line instead.
 */
export function drawPlayerRows(screen: CNewGameScreen, backBuf: Surface, comm: GameCommunication | 0) {
    let text: string;
    let rowY = NG_LAYOUT.playerList.top;
    let item = firstVisiblePlayer(screen);
    const entries = screen.playerEntries;
    if (item !== 0 && ((NG_LAYOUT.playerList.bottom - LIST_ROW_LAST_LINE) | 0) > rowY) {
        for (;;) {
            if (item.getPlayerId() === screen.localPlayerId) {
                text = format(G.stringTable.getString(TEXT_GROUP.NEW_GAME, 5));   // "None"
                showShadowedTextAligned(text, (NG_LAYOUT.nameColumn.right + 3) | 0, NG_LAYOUT.nameColumn.top, PING_COLUMN_WIDTH, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
            } else {
                let textColor;
                if (item.isDemoPlayer() !== 0) {
                    textColor = ALIGNED_TEXT_COLOR.RED;
                } else {
                    textColor = ALIGNED_TEXT_COLOR.YELLOW;
                }
                if (item.isSelected() !== 0) {
                    fillRect(backBuf, NG_LAYOUT.playerList.left, rowY, NG_LAYOUT.playerList.right, (rowY + LIST_ROW_HEIGHT) | 0, 0x000000);
                }
                if (cbyte(item.getPlayerName(), 0) !== 0) {
                    if (item.isDemoPlayer() !== 0) {
                        // Original bug: the original can overflow the 0x54-byte stack buffer here (unbounded sprintf of
                        // an entry string)
                        const entryName = item.getPlayerName();
                        text = format(G.stringTable.getString(TEXT_GROUP.NEW_GAME, 2), entryName);   // "%s (demo)"
                    } else {
                        // Original bug: the original can overflow the 0x54-byte stack buffer here
                        text = format("%s", item.getPlayerName());
                    }
                } else {
                    text = format(G.stringTable.getString(TEXT_GROUP.NEW_GAME, 3));   // "Unknown"
                }
                showShadowedTextAligned(text, NG_LAYOUT.nameColumn.left, rowY, (NG_LAYOUT.nameColumn.right - NG_LAYOUT.nameColumn.left) | 0, FONT.ARIAL16, textColor);
                let ping = 0;
                if (comm === 0) {
                    text = format(G.stringTable.getString(TEXT_GROUP.NEW_GAME, 4));   // "None"
                } else {
                    const playerId = item.getPlayerId();
                    ping = comm.getPlayerPing(playerId);
                    text = format("%ld", ping);
                }
                if ((ping | 0) <= PING_GOOD_MS) {
                    showShadowedTextAligned(text, (NG_LAYOUT.nameColumn.right + 3) | 0, rowY, PING_COLUMN_WIDTH, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
                } else if ((ping | 0) <= PING_FAIR_MS) {
                    showShadowedTextAligned(text, (NG_LAYOUT.nameColumn.right + 3) | 0, rowY, PING_COLUMN_WIDTH, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
                } else {
                    showShadowedTextAligned(text, (NG_LAYOUT.nameColumn.right + 3) | 0, rowY, PING_COLUMN_WIDTH, FONT.ARIAL16, ALIGNED_TEXT_COLOR.RED);
                }
                if (cbyte(item.getInfoText(), 0) !== 0) {
                    // Original bug: the original can overflow the 0x54-byte stack buffer here
                    text = format("%s", item.getInfoText());
                    showShadowedTextAligned(text, NG_LAYOUT.infoInput.left, rowY, 340,
                        FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
                }
                rowY = (rowY + LIST_ROW_HEIGHT) | 0;
            }
            item = entries.getFirstOrNextItem(0);
            if (item === 0) break;
            if (((NG_LAYOUT.playerList.bottom - LIST_ROW_LAST_LINE) | 0) <= rowY) break;
        }
    }
}

/** Draws the visible map rows from the scroll position, the selected map on a black bar. */
export function drawMapRows(screen: CNewGameScreen, backBuf: Surface) {
    const rowMaps = screen.mapList;
    let mapRow = rowMaps.iterateMaps(1);
    let count = 0;
    if ((screen.mapListScrollBar.getValue() | 0) > 0 && mapRow !== 0) {
        const mapBar = screen.mapListScrollBar;
        do {
            mapRow = rowMaps.iterateMaps(0);
            count = (count + 1) | 0;
            if ((mapBar.getValue() | 0) <= count) break;
        } while (mapRow !== 0);
    }
    let rowY = NG_LAYOUT.mapList.top;
    if (mapRow !== 0 && ((NG_LAYOUT.mapList.bottom - LIST_ROW_LAST_LINE) | 0) > NG_LAYOUT.mapList.top) {
        do {
            if (mapRow.isSelected() !== 0) {
                fillRect(backBuf, NG_LAYOUT.mapList.left, rowY, NG_LAYOUT.mapList.right, (rowY + LIST_ROW_HEIGHT) | 0, 0x000000);
            }
            const w_r = (NG_LAYOUT.mapList.right - NG_LAYOUT.mapList.left) | 0;
            const mapText = mapRow.getDisplayText();
            showShadowedTextAligned(mapText, NG_LAYOUT.mapList.left, rowY, w_r,
                FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
            rowY = (rowY + LIST_ROW_HEIGHT) | 0;
            mapRow = rowMaps.iterateMaps(0);
            if (mapRow === 0) break;
        } while (((NG_LAYOUT.mapList.bottom - LIST_ROW_LAST_LINE) | 0) > rowY);
    }
}

/** Blits a ready mark on the visible row of each ready player (the local player's entry has no row). */
export function drawReadyMarks(screen: CNewGameScreen, backBuf: Surface, srcRect: Rect) {
    let item = firstVisiblePlayer(screen);
    const entries = screen.playerEntries;
    let rowY = NG_LAYOUT.playerList.top;
    if (item !== 0 && ((NG_LAYOUT.playerList.bottom - LIST_ROW_LAST_LINE) | 0) > rowY) {
        do {
            if (item.getPlayerId() !== screen.localPlayerId) {
                if (item.getReadyFlag() !== 0) {
                    srcRect.left = NG_LAYOUT.readyMarkSrc.left;
                    srcRect.top = NG_LAYOUT.readyMarkSrc.top;
                    srcRect.right = NG_LAYOUT.readyMarkSrc.right;
                    srcRect.bottom = NG_LAYOUT.readyMarkSrc.bottom;
                    backBuf.drawSurface(screen.buttonSurface, srcRect, (NG_LAYOUT.playerList.left + 12) | 0, rowY);
                }
                rowY = (rowY + LIST_ROW_HEIGHT) | 0;
            }
            item = entries.getFirstOrNextItem(0);
            if (item === 0) break;
        } while (((NG_LAYOUT.playerList.bottom - LIST_ROW_LAST_LINE) | 0) > rowY);
    }
}

/** Blits the tick into the allied-victory box when it is checked. */
export function drawAlliedVictoryTick(screen: CNewGameScreen, backBuf: Surface, srcRect: Rect) {
    if (screen.alliedVictory !== 0) {
        srcRect.left = 187;
        srcRect.top = 358;
        srcRect.right = 200;
        srcRect.bottom = 380;
        backBuf.drawSurface(screen.buttonSurface, srcRect, (NG_LAYOUT.alliedVictoryBox.left + 4) | 0, NG_LAYOUT.alliedVictoryBox.top);
    }
}

/**
 * Walks the player entries and, at each other player whose ping is 0, deletes an entry and restarts the walk. A ping of
 * 0 doubles as "the comm has no slot for this id" (getPlayerPing): a silent peer keeps its slot and last average until
 * the comm's drop rule. The silence check of this list is CGameSetupPlayerList.pruneStaleItems.
 */
export function prunePlayersWithoutPing(screen: CNewGameScreen, comm: GameCommunication | 0) {
    const entries = screen.playerEntries;
    let item = entries.getFirstOrNextItem(1);
    if (item === 0) {
        return;
    }
    for (;;) {
        if (item.getPlayerId() !== screen.localPlayerId) {
            // (comm is not NULL-checked here in the original)
            const playerId = item.getPlayerId();
            if ((comm as GameCommunication).getPlayerPing(playerId) === 0) {
                // Original bug: this deletes the list's first entry, not the one without a slot (sub_4449f0 goes to
                // the first item).
                entries.deleteFirstItem();
                item = entries.getFirstOrNextItem(1);
                if (item === 0) {
                    return;
                }
                continue;
            }
        }
        item = entries.getFirstOrNextItem(0);
        if (item === 0) {
            return;
        }
    }
}

/** The first player entry in view: the list's first entry after skipping the rows scrolled off the top (or 0). */
function firstVisiblePlayer(screen: CNewGameScreen) {
    const entries = screen.playerEntries;
    let item = entries.getFirstOrNextItem(1);
    let count = 0;
    if ((screen.playerListScrollBar.getValue() | 0) > 0 && item !== 0) {
        const playerBar = screen.playerListScrollBar;
        do {
            item = entries.getFirstOrNextItem(0);
            count = (count + 1) | 0;
            if ((playerBar.getValue() | 0) <= count) break;
        } while (item !== 0);
    }
    return item;
}
