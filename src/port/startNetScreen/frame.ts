// The per-frame steps of CStartNetScreen.updateAndDraw (sub_434720), in call order: the list scroll ranges, the
// status blink and the chosen-session flag, then the screen drawn back to front. Each text helper formats into its
// own textBuf (a char[0x100] stack buffer in the original). None of this runs in the port (CStartNetScreen.ts header).
// <imports>
import { fillRect, textWidth } from "../../host/draw.ts";
import { coverBlit } from "../../host/overlay.ts";
import { G } from "../../runtime/globals.ts";
import { cadd, cbyte, highInt16, highUint16, int16, rd32, ugt } from "../../runtime/mem.ts";
import { CONNECT_STATUS } from "../classes.ts";
import { cString, format, strlen } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { countLobbyPlayers, iterateChatLines, iteratePlayerList, sumChatLineCounts } from "../lobby.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { ALIGN_CENTER, ALIGNED_TEXT_COLOR, FONT, showShadowedTextAligned } from "../textStyle.ts";
import {
    ANIM_FRAME_MS, AREAS, BUTTON_SPRITE, CHAT_LIST, LOBBY_LIST, SERVER_BUTTON, SERVER_LIST, SERVER_PANEL_SPRITE,
    SERVER_SELECT_BLINK_MS, SERVER_SELECT_LOCK_MS, SESSION_LIST, START_NET_BUTTON, TICKER_STRIP
} from "./layout.ts";
import type { Surface } from "../../host/display.ts";
import type { CGameList, CListServerLink, CLobbyChatLine, CStartNetScreen, Rect } from "../classes.ts";
// </imports>

// The text columns { x, width } of the game session list (their titles are part of the background picture).
const SESSION_COLUMNS = {
    host: { x: 38, width: 150 },        // host/location, or location/host in sort mode 0
    map: { x: 189, width: 130 },        // (players / max players) and map name
    option: { x: 324, width: 80 },      // game type; another version: "<type> (S)" (the next, even) or its version text
    description: { x: 409, width: 335 },
};

/**
 * Sets the ranges of the session, server and lobby list scroll bars from their list sizes (8, 13 and 12 visible
 * rows), clamps their values and repeats a held scroll button.
 */
export function updateListScrollRanges(screen: CStartNetScreen, gameList: CGameList) {
    // ---- session scroll bar range from the game list ----
    if ((gameList.getItemCount() | 0) > 8) {
        const sessionMax = (gameList.getItemCount() - 8) | 0;
        const sessionBar = screen.sessionScrollBar;
        sessionBar.setMaxValue(sessionMax);
        if ((sessionBar.getValue() | 0) > sessionMax) {
            sessionBar.setValue(sessionMax);
        }
    } else {
        const sessionBar = screen.sessionScrollBar;
        sessionBar.setValue(0);
        sessionBar.setMaxValue(0);
    }
    screen.sessionScrollBar.autoRepeatPressedButton();

    // ---- server scroll bar range from the server list ----
    // serverList points to a CServerList whose CList is its records
    if ((screen.serverList.records.getCountSigned() | 0) > 13) {
        const serverMax = (screen.serverList.records.getCountSigned() - 13) | 0;
        const serverBar = screen.serverScrollBar;
        serverBar.setMaxValue(serverMax);
        if ((serverBar.getValue() | 0) > serverMax) {
            serverBar.setValue(serverMax);
        }
    } else {
        const serverBar = screen.serverScrollBar;
        serverBar.setValue(0);
        serverBar.setMaxValue(0);
    }
    screen.serverScrollBar.autoRepeatPressedButton();

    // ---- lobby scroll bar range from the lobby player list ----
    const lobbyMax = (countLobbyPlayers(screen.lobbyPlayers) - 12) | 0;
    if (lobbyMax > 0) {
        const lobbyBar = screen.lobbyScrollBar;
        lobbyBar.setMaxValue(lobbyMax);
        if ((lobbyBar.getValue() | 0) > lobbyMax) {
            lobbyBar.setValue(lobbyMax);
        }
    } else {
        const lobbyBar = screen.lobbyScrollBar;
        lobbyBar.setMaxValue(0);
        lobbyBar.setValue(0);
    }
    screen.lobbyScrollBar.autoRepeatPressedButton();
}

/**
 * Cycles G.serverStatusBlinkCounter (0..5) during the server-select lock and keeps it 0 otherwise; ends the lock early
 * once lobby players are listed and SERVER_SELECT_BLINK_MS has passed.
 */
export function updateServerStatusBlink(screen: CStartNetScreen) {
    if ((readTickCount() | 0) < ((screen.serverSelectTick + SERVER_SELECT_LOCK_MS) | 0)) {
        if ((countLobbyPlayers(screen.lobbyPlayers) | 0) >= 1 && (readTickCount() | 0) >= ((screen.serverSelectTick + SERVER_SELECT_BLINK_MS) | 0)) {
            G.serverStatusBlinkCounter = 0;
            screen.serverSelectTick = (-SERVER_SELECT_LOCK_MS) >>> 0;   // ends the lock
        } else {
            G.serverStatusBlinkCounter = (G.serverStatusBlinkCounter + 1) | 0;
            G.serverStatusBlinkCounter = (G.serverStatusBlinkCounter % 6) | 0;
        }
    } else {
        G.serverStatusBlinkCounter = 0;
    }
}

/** Sets screen.hasChosenSession when any game list entry has its session chosen. */
export function updateHasChosenSession(screen: CStartNetScreen, gameList: CGameList) {
    screen.hasChosenSession = 0;
    let session = gameList.getFirstOrNextItem(1);
    if (session !== 0 && screen.hasChosenSession === 0) {
        for (;;) {
            if (session.isSessionChosen() !== 0) {
                screen.hasChosenSession = 1;
            }
            session = gameList.getFirstOrNextItem(0);
            if (session === 0) break;
            if (screen.hasChosenSession !== 0) break;
        }
    }
}

/** Blits the enabled sprites of buttons 0 and 1, then the hovered button. */
export function drawButtonHighlights(screen: CStartNetScreen, backBuffer: Surface, rect: Rect) {
    // srcRow / dstRow: rows of AREAS. Both are uninitialised stack slots in the original, but they are
    // always written before they are read: hoveredButton is only ever -1 or 0..2, so whenever the hover branch below
    // is taken one of its cases sets both. The initial 0 is never read.
    let srcRow = 0;
    let dstRow = 0;
    if (screen.hasChosenSession !== 0 && screen.hoveredButton !== START_NET_BUTTON.JOIN) {
        rect.left = AREAS[BUTTON_SPRITE.JOIN_ENABLED].left;
        rect.top = AREAS[BUTTON_SPRITE.JOIN_ENABLED].top;
        rect.right = AREAS[BUTTON_SPRITE.JOIN_ENABLED].right;
        rect.bottom = AREAS[BUTTON_SPRITE.JOIN_ENABLED].bottom;
        backBuffer.drawSurface(screen.buttonsSurface, rect, AREAS[START_NET_BUTTON.JOIN].left, AREAS[START_NET_BUTTON.JOIN].top);
    }
    if (screen.isListServerConnected !== 0) {
        rect.left = AREAS[BUTTON_SPRITE.HOST_ENABLED].left;
        rect.top = AREAS[BUTTON_SPRITE.HOST_ENABLED].top;
        rect.right = AREAS[BUTTON_SPRITE.HOST_ENABLED].right;
        rect.bottom = AREAS[BUTTON_SPRITE.HOST_ENABLED].bottom;
        backBuffer.drawSurface(screen.buttonsSurface, rect, AREAS[START_NET_BUTTON.HOST].left, AREAS[START_NET_BUTTON.HOST].top);
    }
    let minHoverButton = 1;
    if (screen.hasChosenSession !== 0) {
        minHoverButton = 0;
    }
    const hovered = screen.hoveredButton;
    if (hovered >= minHoverButton) {
        if (hovered === START_NET_BUTTON.JOIN) {
            srcRow = BUTTON_SPRITE.JOIN_HOVER;
            dstRow = START_NET_BUTTON.JOIN;
        } else if (hovered === START_NET_BUTTON.HOST) {
            srcRow = BUTTON_SPRITE.HOST_HOVER;
            dstRow = START_NET_BUTTON.HOST;
        } else if (hovered === START_NET_BUTTON.BACK) {
            srcRow = BUTTON_SPRITE.BACK_HOVER;
            dstRow = START_NET_BUTTON.BACK;
        }
        // rect = table row srcRow
        rect.left = AREAS[srcRow].left;
        rect.top = AREAS[srcRow].top;
        rect.right = AREAS[srcRow].right;
        rect.bottom = AREAS[srcRow].bottom;
        const dstX = AREAS[dstRow].left;
        const dstY = AREAS[dstRow].top;
        if (screen.hoveredButton !== START_NET_BUTTON.HOST || screen.isListServerConnected !== 0) {
            backBuffer.drawSurface(screen.buttonsSurface, rect, dstX, dstY);
        }
    }
}

/**
 * Draws the animation frame (an 18-frame cycle while the list server is not connected, a 6-frame cycle once it is)
 * and advances it every ANIM_FRAME_MS.
 */
export function drawAnimation(screen: CStartNetScreen, backBuffer: Surface, rect: Rect) {
    if (screen.isListServerConnected === 0) {
        if (screen.animFrame > 17) {
            screen.animFrame = 0;
        }
        const frame = screen.animFrame;
        if (frame < 6) {
            rect.left = (Math.imul(screen.animFrame, 36) + 384) | 0;
            rect.top = 210;
            rect.right = (rect.left + 36) | 0;
            rect.bottom = 36;
            backBuffer.drawSurface(screen.buttonsSurface, rect, 171, 19);
        } else if (frame >= 12) {
            rect.left = (Math.imul(screen.animFrame, 36) - 48) | 0;
            rect.top = 210;
            rect.right = (rect.left + 36) | 0;
            rect.bottom = 36;
            backBuffer.drawSurface(screen.buttonsSurface, rect, 596, 19);
        } else {
            rect.left = 0;
            const frameCase = (screen.animFrame - 7) | 0;
            switch (ugt(frameCase, 4) ? -1 : frameCase) {
                case 0:
                    rect.top = 66;
                    rect.right = 145;
                    break;
                case 1:
                    rect.top = 132;
                    rect.right = 209;
                    break;
                case 2:
                    rect.top = 198;
                    rect.right = 276;
                    break;
                case 3:
                    rect.top = 264;
                    rect.right = 335;
                    break;
                case 4:
                    rect.top = 330;
                    rect.right = 389;
                    break;
                default:                                        // animFrame == 6
                    rect.top = 0;
                    rect.right = 73;
                    break;
            }
            rect.bottom = (rect.top + 66) | 0;
            backBuffer.drawSurface(screen.buttonsSurface, rect, 207, 5);
        }
    } else {
        if (screen.animFrame > 5) {
            screen.animFrame = 0;
        }
        rect.left = 0;
        rect.top = (Math.imul((screen.animFrame % 3) | 0, 66) + 396) | 0;
        rect.right = 389;
        rect.bottom = (rect.top + 66) | 0;
        backBuffer.drawSurface(screen.buttonsSurface, rect, 207, 5);
        rect.left = (Math.imul(screen.animFrame, 36) + 384) | 0;
        rect.top = 210;
        rect.right = (rect.left + 36) | 0;
        rect.bottom = 36;
        backBuffer.drawSurface(screen.buttonsSurface, rect, 171, 19);
        backBuffer.drawSurface(screen.buttonsSurface, rect, 596, 19);
    }

    if ((readTickCount() | 0) > ((screen.lastAnimTick + ANIM_FRAME_MS) | 0)) {
        screen.lastAnimTick = readTickCount() >>> 0;
        screen.animFrame = (screen.animFrame + 1) | 0;
    }
}

/**
 * Draws the selected server's name and number on the server selector line (hidden while the blink counter is 3..5)
 * and its comment next to it.
 */
export function drawSelectedServerStatus(screen: CStartNetScreen) {
    let textBuf: string;
    let selectedEntry = screen.serverList.iterateEntries(1);
    while (selectedEntry !== 0) {
        if (selectedEntry.isSelected() !== 0) {
            if (G.serverStatusBlinkCounter < 3) {
                textBuf = format("%s", selectedEntry.getEntryName());
                showShadowedTextAligned(textBuf, SERVER_LIST.left, (SERVER_BUTTON.top + 1) | 0,
                    (SERVER_LIST.right - ((SERVER_LIST.left + 40) | 0)) | 0, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.BROWN_NO_SHADOW);
                textBuf = format("%ld", selectedEntry.getEntryNumber());
                showShadowedTextAligned(textBuf, (SERVER_LIST.right - 20) | 0, (SERVER_BUTTON.top + 1) | 0, 40, FONT.ARIAL16_BOLD + ALIGN_CENTER,
                    ALIGNED_TEXT_COLOR.BROWN_NO_SHADOW);
            }
            textBuf = format("%s", selectedEntry.getEntryComment());
            showShadowedTextAligned(textBuf, (SERVER_BUTTON.right + 8) | 0, (SERVER_BUTTON.top + 1) | 0, 400, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.GREEN);
            selectedEntry = 0;
        } else {
            selectedEntry = screen.serverList.iterateEntries(0);
        }
    }
}

/** Draws the visible lobby players as "name/info", from the lobby scroll position. */
export function drawLobbyPlayers(screen: CStartNetScreen) {
    let textBuf: string;
    let player = iteratePlayerList(screen.lobbyPlayers, 1);
    let skippedPlayers = 0;
    if ((screen.lobbyScrollBar.getValue() | 0) > 0 && player !== 0) {
        for (;;) {
            skippedPlayers = (skippedPlayers + 1) | 0;
            player = iteratePlayerList(screen.lobbyPlayers, 0);
            if ((screen.lobbyScrollBar.getValue() | 0) <= skippedPlayers) break;
            if (player === 0) break;
        }
    }
    let textY = LOBBY_LIST.top;
    if (player !== 0 && ((LOBBY_LIST.bottom - 14) | 0) > textY) {
        for (;;) {
            const playerInfo = player.getInfoText();
            const playerName = player.getName();
            textBuf = format("%s/%s", playerName, playerInfo);
            showShadowedTextAligned(textBuf, LOBBY_LIST.left, textY, (LOBBY_LIST.right - LOBBY_LIST.left) | 0, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.GREEN);
            textY = (textY + 15) | 0;
            player = iteratePlayerList(screen.lobbyPlayers, 0);
            if (player === 0) break;
            if (((LOBBY_LIST.bottom - 14) | 0) <= textY) break;
        }
    }
}

/**
 * Draws the last 10 chat lines (chatLines holds one line group per message). The first line of a message starts at the
 * left edge with its sender prefix (up to the first ':') redrawn in yellow; continuation lines are indented.
 */
export function drawChatLines(screen: CStartNetScreen) {
    const lineTotal = sumChatLineCounts(screen.chatLines, 0);
    let lineNo = 0;                                     // lines drawn or skipped so far
    let textY = CHAT_LIST.top;
    let lineGroup: CLobbyChatLine;                      // current line group
    if ((lineTotal | 0) > 10) {
        lineGroup = iterateChatLines(screen.chatLines, 1) as CLobbyChatLine;
        const firstGroupLines = lineGroup.getLineCount();
        lineNo = ((lineTotal | 0) - 10) | 0;
        if ((firstGroupLines | 0) > lineNo) {
            do {
                const lineText = lineGroup.getLineText(lineNo);
                const textX = (CHAT_LIST.left + 20) | 0;
                showShadowedTextAligned(lineText, textX, textY, (CHAT_LIST.right - textX) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
                lineNo = (lineNo + 1) | 0;
                textY = (textY + 15) | 0;
            } while ((lineGroup.getLineCount() | 0) > lineNo);
        }
        lineGroup = iterateChatLines(screen.chatLines, 0) as CLobbyChatLine;
    } else {
        lineGroup = iterateChatLines(screen.chatLines, 1) as CLobbyChatLine;
    }
    while (lineNo < (lineTotal | 0)) {
        let lineIdx = 0;
        if ((lineGroup.getLineCount() | 0) > 0) {
            do {
                const lineText = lineGroup.getLineText(lineIdx);
                if (lineIdx !== 0) {
                    const textX = (CHAT_LIST.left + 20) | 0;
                    showShadowedTextAligned(lineText, textX, textY, (CHAT_LIST.right - textX) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
                } else {
                    showShadowedTextAligned(lineText, CHAT_LIST.left, textY,
                        (CHAT_LIST.right - CHAT_LIST.left) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
                    // the sender prefix up to and including the first ':' (the whole line without
                    // one), redrawn highlighted
                    const colon = lineText.indexOf(":");
                    const prefix = colon >= 0 ? lineText.slice(0, colon + 1) : lineText;
                    showShadowedTextAligned(prefix, CHAT_LIST.left, textY,
                        (CHAT_LIST.right - CHAT_LIST.left) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
                }
                lineNo = (lineNo + 1) | 0;
                lineIdx = (lineIdx + 1) | 0;
                textY = (textY + 15) | 0;
            } while ((lineGroup.getLineCount() | 0) > lineIdx);
        }
        lineGroup = iterateChatLines(screen.chatLines, 0) as CLobbyChatLine;
    }
}

/**
 * Draws the visible game list rows from the session scroll position: a black bar behind the chosen session, the
 * colour by version (green: this version, yellow: a server game, red: other) and the host, players, game type and
 * description columns.
 */
export function drawSessionRows(screen: CStartNetScreen, backBuffer: Surface, gameList: CGameList) {
    let textBuf: string;
    let rowY = SESSION_LIST.top;
    let session = gameList.getFirstOrNextItem(1);
    let skippedRows = 0;
    if ((screen.sessionScrollBar.getValue() | 0) > 0 && session !== 0) {
        do {
            session = gameList.getFirstOrNextItem(0);
            skippedRows = (skippedRows + 1) | 0;
        } while ((screen.sessionScrollBar.getValue() | 0) > skippedRows && session !== 0);
    }
    if (session !== 0 && ((SESSION_LIST.bottom - 14) | 0) > rowY) {
        for (;;) {
            if (session.isSessionChosen() !== 0) {
                fillRect(backBuffer, SESSION_LIST.left, rowY, SESSION_LIST.right, (rowY + 15) | 0, 0x000000);
            }
            // the row's colour: green for this version, yellow for a server game (version + 1, even), red otherwise
            let textStyle;
            if (session.getVersionCode() === highUint16(G.versionAndUnlicensedFlag)) {
                textStyle = ALIGNED_TEXT_COLOR.GREEN;
            } else {
                const nextVersion = highInt16(G.versionAndUnlicensedFlag) + 1;
                if (nextVersion === int16(session.getVersionCode())) {
                    // an odd version (the original computes the signed remainder v % 2 branch-free)
                    const v = int16(session.getVersionCode());
                    if ((v % 2) !== 0) {
                        textStyle = ALIGNED_TEXT_COLOR.RED;
                    } else {
                        textStyle = ALIGNED_TEXT_COLOR.YELLOW;
                    }
                } else {
                    textStyle = ALIGNED_TEXT_COLOR.RED;
                }
            }
            if (gameList.getSortMode() === 0) {
                const hostName = session.getHostPlayerName();
                const hostLocation = session.getHostLocation();
                textBuf = format("%s/%s", hostLocation, hostName);
            } else {
                const hostLocation = session.getHostLocation();
                const hostName = session.getHostPlayerName();
                textBuf = format("%s/%s", hostName, hostLocation);
            }
            showShadowedTextAligned(textBuf, SESSION_COLUMNS.host.x, rowY, SESSION_COLUMNS.host.width, FONT.ARIAL16, textStyle);
            const mapName = session.getSessionMapName();
            const maxPlayers = int16(session.getSessionMaxPlayers());
            const playerCount = int16(session.getSessionPlayerCount());
            textBuf = format("(%ld/%ld) %s", playerCount, maxPlayers, mapName);
            showShadowedTextAligned(textBuf, SESSION_COLUMNS.map.x, rowY,
                SESSION_COLUMNS.map.width, FONT.ARIAL16, textStyle);
            if (session.getVersionCode() === highUint16(G.versionAndUnlicensedFlag)) {
                if (int16(session.getSessionGameOption()) >= 0 && int16(session.getSessionGameOption()) < 5) {
                    textBuf = format("%s", G.gameTypeNames[int16(session.getSessionGameOption())]);
                } else {
                    textBuf = format("%s", G.gameTypeNames[5]);
                }
            } else {
                let isEven = false;
                const nextVersion = highInt16(G.versionAndUnlicensedFlag) + 1;
                if (nextVersion === int16(session.getVersionCode())) {
                    const v = int16(session.getVersionCode());
                    isEven = (v % 2) === 0;
                }
                if (isEven) {
                    // Original bug: the index is not range-checked here; outside 0..5 the original reads past
                    // G.gameTypeNames[6].
                    textBuf = format("%s (S)", G.gameTypeNames[int16(session.getSessionGameOption())]);
                } else {
                    textBuf = format("%s", session.getSessionVersionText());
                }
            }
            showShadowedTextAligned(textBuf, SESSION_COLUMNS.option.x, rowY, SESSION_COLUMNS.option.width, FONT.ARIAL16, textStyle);
            textBuf = format("%s", session.getSessionDescription());
            showShadowedTextAligned(textBuf, SESSION_COLUMNS.description.x, rowY, SESSION_COLUMNS.description.width, FONT.ARIAL16, textStyle);
            rowY = (rowY + 15) | 0;
            session = gameList.getFirstOrNextItem(0);
            if (session === 0) break;
            if (((SESSION_LIST.bottom - 14) | 0) <= rowY) break;
        }
    }
}

/**
 * Draws the ticker text (G.netTickerText) from tickerCharIndex at tickerX and scrolls it 3 pixels left. Once a whole
 * character has scrolled out it moves to the next one; at the end of the text it restarts at the right edge (with the
 * next ticker message when no local address is configured).
 */
export function drawTicker(screen: CStartNetScreen) {
    const startX = screen.tickerX;
    showShadowedTextAligned(cadd(G.netTickerText, screen.tickerCharIndex), startX, TICKER_STRIP.top, (800 - startX) | 0, FONT.ARIAL14,
        ALIGNED_TEXT_COLOR.GREEN);
    screen.tickerX = (screen.tickerX - 3) | 0;
    if (screen.tickerX < 0) {
        // advance by the width (in font 0) of the character that scrolled out
        const charWidth = textWidth(G.app.getFont(0), cadd(G.netTickerText, screen.tickerCharIndex), 1);
        screen.tickerX = (screen.tickerX + charWidth) | 0;
        screen.tickerCharIndex = (screen.tickerCharIndex + 1) >>> 0;
        if (strlen(G.netTickerText) <= screen.tickerCharIndex) {
            screen.tickerX = TICKER_STRIP.right;
            screen.tickerCharIndex = 0;
            if (cbyte(G.app.getConfig().getLocalAddress(), 0) === 0) {
                screen.tickerMessages.advanceSelection();
                G.netTickerText = cString(screen.tickerMessages.getCurrentMessage());
            }
        }
    }
}

/** Draws the comment of the server list entry that the list-server link is connected to (matched by IP address). */
export function drawLinkedServerComment(screen: CStartNetScreen, listServerLink: CListServerLink) {
    // The list-server link keeps the server's SOCKADDR_IN as 16 raw bytes; the original compares the dword at offset 4
    // (sin_addr) with the entry's sin_addr.
    // (the original tests listServerLink for NULL: never, it is a CApp member)
    const serverAddr = listServerLink.getServerAddress();
    let linkEntry = screen.serverList.iterateEntries(1);
    while (linkEntry !== 0) {
        const entryAddr = linkEntry.getSockAddr();
        if ((rd32(serverAddr, 4) >>> 0) === (entryAddr.sinAddr >>> 0)) {
            showShadowedTextAligned(linkEntry.getEntryComment(), 30, 514, 700,
                FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.GREEN);
            linkEntry = 0;
        } else {
            linkEntry = screen.serverList.iterateEntries(0);
        }
    }
}

/** Draws "N players online!" (or "1 player online!") when the server reported players. */
export function drawOnlinePlayerCount(screen: CStartNetScreen) {
    let textBuf: string;
    const onlineCount = screen.onlinePlayerCount;
    if (onlineCount > 1) {
        textBuf = format(G.stringTable.getString(TEXT_GROUP.START_NET, 7), onlineCount);   // "%ld players online!"
    } else {
        textBuf = format(G.stringTable.getString(TEXT_GROUP.START_NET, 8), screen.onlinePlayerCount);   // "%ld player online!"
    }
    if (screen.onlinePlayerCount > 0) {
        showShadowedTextAligned(textBuf, 600, 322, 300, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
    }
}

// The pictures below are drawn after the screen's texts: each also hides the HTML text under it (coverBlit), as
// it hides the text it is drawn over.

/** Blits the background left and right of the ticker strip again, which hides the ticker text outside the strip. */
export function redrawTickerStripEdges(screen: CStartNetScreen, backBuffer: Surface, rect: Rect) {
    rect.left = 0;
    rect.top = TICKER_STRIP.top;
    rect.right = TICKER_STRIP.left;
    rect.bottom = TICKER_STRIP.bottom;
    backBuffer.drawSurface(screen.backgroundSurface, rect, 0, TICKER_STRIP.top);
    coverBlit(rect, 0, TICKER_STRIP.top);
    rect.left = TICKER_STRIP.right;
    rect.top = TICKER_STRIP.top;
    rect.right = 800;
    rect.bottom = TICKER_STRIP.bottom;
    backBuffer.drawSurface(screen.backgroundSurface, rect, TICKER_STRIP.right, TICKER_STRIP.top);
    coverBlit(rect, TICKER_STRIP.right, TICKER_STRIP.top);
}

/** Draws the open server list: the panel sprite, its scroll bar and the visible entries (name and number). */
export function drawServerListPanel(screen: CStartNetScreen, backBuffer: Surface, rect: Rect) {
    let textBuf: string;
    if (screen.isServerListOpen !== 0) {
        rect.left = SERVER_PANEL_SPRITE.left;
        rect.top = SERVER_PANEL_SPRITE.top;
        rect.right = SERVER_PANEL_SPRITE.right;
        rect.bottom = SERVER_PANEL_SPRITE.bottom;
        backBuffer.drawSurface(screen.buttonsSurface, rect, SERVER_BUTTON.left, SERVER_BUTTON.bottom);
        coverBlit(rect, SERVER_BUTTON.left, SERVER_BUTTON.bottom);
        const listBar = screen.serverScrollBar;
        listBar.draw();
        let serverRowY = SERVER_LIST.top;
        let listEntry = screen.serverList.iterateEntries(1);
        let skippedServers = 0;
        if ((listBar.getValue() | 0) > 0 && listEntry !== 0) {
            do {
                listEntry = screen.serverList.iterateEntries(0);
                skippedServers = (skippedServers + 1) | 0;
            } while ((listBar.getValue() | 0) > skippedServers && listEntry !== 0);
        }
        if (listEntry !== 0 && ((SERVER_LIST.bottom - 14) | 0) > serverRowY) {
            for (;;) {
                textBuf = format("%s", listEntry.getEntryName());
                showShadowedTextAligned(textBuf, SERVER_LIST.left, serverRowY,
                    (SERVER_LIST.right - ((SERVER_LIST.left + 40) | 0)) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
                textBuf = format("%ld", listEntry.getEntryNumber());
                showShadowedTextAligned(textBuf, (SERVER_LIST.right - 20) | 0, serverRowY, 40, FONT.ARIAL16 + ALIGN_CENTER, ALIGNED_TEXT_COLOR.GREEN);
                serverRowY = (serverRowY + 15) | 0;
                listEntry = screen.serverList.iterateEntries(0);
                if (listEntry === 0) break;
                if (((SERVER_LIST.bottom - 14) | 0) <= serverRowY) break;
            }
        }
    }
}

/** While the list server is not connected: opens the message panel and shows the connection status. */
export function drawConnectStatusPanel(screen: CStartNetScreen, backBuffer: Surface, rect: Rect) {
    if (!G.app.isListServerConnected()) {
        openMessagePanel(screen, backBuffer, rect);
        const status = int16(screen.serverStatus);
        let idx;
        if (status === CONNECT_STATUS.AUTHENTICATING) {
            idx = 9;                                        // "Doing authentication!! Please wait!"
        } else if (status === CONNECT_STATUS.TRYING_ANOTHER_SERVER) {
            idx = 0xa;                                      // "Trying another server!! Please wait!"
        } else if (status === CONNECT_STATUS.REGISTERING) {
            idx = 0xb;                                      // "Registering to server!! Please wait!"
        } else {
            idx = 0xc;                                      // "Searching servers!! Please wait!"
        }
        showShadowedTextAligned(G.stringTable.getString(TEXT_GROUP.START_NET, idx), 400, 280, 580, FONT.ARIAL28_BOLD + ALIGN_CENTER, ALIGNED_TEXT_COLOR.GREEN);
    }
}

/**
 * While the chat channel is being left (leaveState >= 0): opens the message panel with "changing / deregistering
 * chat channel". Otherwise gives the chat input the focus once lobby players are listed.
 */
export function drawLeavePanelOrFocusChat(screen: CStartNetScreen, backBuffer: Surface, rect: Rect) {
    if (screen.leaveState >= 0) {
        openMessagePanel(screen, backBuffer, rect);
        if (screen.chosenButton < 0) {
            showShadowedTextAligned(G.stringTable.getString(TEXT_GROUP.START_NET, 0xd), 400, 280, 580, FONT.ARIAL28_BOLD + ALIGN_CENTER, ALIGNED_TEXT_COLOR.GREEN);   // "Changing chat channel! Please wait!"
        } else {
            showShadowedTextAligned(G.stringTable.getString(TEXT_GROUP.START_NET, 0xe), 400, 280, 580, FONT.ARIAL28_BOLD + ALIGN_CENTER, ALIGNED_TEXT_COLOR.GREEN);   // "Deregistering chat channel! Please wait!"
        }
    } else {
        if ((countLobbyPlayers(screen.lobbyPlayers) | 0) > 0 && G.app.getFocusedWidget() === 0) {
            G.app.setFocusedWidget(screen.chatInput);
            screen.chatInput.setFocused(1);
        }
    }
}

/** Takes the focus from the chat input and blits the empty message panel. */
function openMessagePanel(screen: CStartNetScreen, backBuffer: Surface, rect: Rect) {
    if (G.app.getFocusedWidget() !== 0) {
        G.app.setFocusedWidget(0);
        screen.chatInput.setFocused(0);
    }
    rect.left = 0;
    rect.top = 594;
    rect.right = 600;
    rect.bottom = 694;
    backBuffer.drawSurface(screen.buttonsSurface, rect, 100, 250);
    coverBlit(rect, 100, 250);
}
