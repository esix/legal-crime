// The "start network game" screen: the game sessions and servers lists, the lobby chat server's player list and
// chat, a scrolling ticker text, and the reliable message queue to the lobby chat server (lobbyServerAddress).
// serverStatus and lobbySlot are int16 fields. The ticker text is the global G.netTickerText;
// G.gameTypeNames holds 6 strings of TEXT_GROUP.START_NET.
// AREAS (startNetScreen/layout.ts) holds the screen areas and button sprite rectangles { left, top, right, bottom }
// (inclusive); every compare on it is signed.
// Never opens in the port: initStartNetScreen throws (unportedHtons, winsock.ts), and the menus' path to it stops
// earlier: while runtime/win32.ts NETWORK_SUPPORTED is false, menuScreens.ts openStartNetWithListServer shows a
// message box whose OK opens the main menu; past that guard the first throw would be CreateMutexA ("What stops it
// running", CGameCommunication.ts).
// Original: size 0x2dc, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { NULL, cbyte, int16, uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import {
    CDatagram, CInfoWindow, CList, CScrollBar, CTextWidget, CTickerTextList, DATAGRAM_TYPE, GAME_SORT, INFO_WINDOW_MODE,
    Rect, SockAddrIn
} from "./classes.ts";
import { cString, crtOperatorDelete, format } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { INFO_BUTTONS } from "./ids.ts";
import {
    addChatLine, addOrUpdatePlayer, addPendingPacket, countPendingPackets, destroyChatLineList, destroyPlayerList,
    destroyReliableMessageList, hasChatMessageId, initChatLineList, initPlayerList, initReliableMessageList,
    pruneAbsentPlayers, removeAckedPacket, resendDuePackets
} from "./lobby.ts";
import { NET_PORT, clearSockAddr, copySockAddr } from "./sockets.ts";
import { MENU_SOUND } from "./soundIds.ts";
import {
    drawAnimation, drawButtonHighlights, drawChatLines, drawConnectStatusPanel, drawLeavePanelOrFocusChat,
    drawLinkedServerComment, drawLobbyPlayers, drawOnlinePlayerCount, drawSelectedServerStatus, drawServerListPanel,
    drawSessionRows, drawTicker, redrawTickerStripEdges, updateHasChosenSession, updateListScrollRanges,
    updateServerStatusBlink
} from "./startNetScreen/frame.ts";
import {
    AREAS, BUTTON_SPRITE, LOBBY_KEEPALIVE_MS, SERVER_BUTTON, SERVER_LIST, SERVER_SELECT_LOCK_MS, SESSION_LIST,
    SORT_DESCRIPTION_HEADER, SORT_HOST_HEADER, SORT_MAP_HEADER, SORT_OPTION_HEADER, START_NET_BUTTON, TICKER_STRIP
} from "./startNetScreen/layout.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { BUTTON_PRESS_MS } from "./uiStyle.ts";
import { unportedHtons } from "./winsock.ts";
import type { Surface } from "../host/display.ts";
import type {
    CCListCommunication, CGameList, CLobbyChatLine, CLobbyPlayer, CPendingLobbyMessage, CServerList
} from "./classes.ts";
// </imports>

/**
 * Sets up one of the three list scroll bars as the constructor does: empty range, the step, vertical, the bar rectangle
 * and the sprite rectangles of the thumb and the two buttons.
 *
 * Split from: CStartNetScreen.initStartNetScreen (sub_433db0), which writes it out three times.
 */
function setUpListScrollBar(bar: CScrollBar, step: number, left: number, top: number, right: number, bottom: number) {
    bar.setMaxValue(0);
    bar.setValue(0);
    bar.setStep(step);
    bar.setVertical(1);
    bar.setBarRect(left, top, right, bottom, 1);
    bar.setThumbSrcRect(290, 0, 310, 20);
    bar.setDecButtonSrcRects(250, 0, 270, 20, 20);
    bar.setIncButtonSrcRects(310, 0, 330, 20, 20);
}

// CStartNetScreen has no vtable; its member functions are methods of this class (create one with new
// CStartNetScreen()).
export class CStartNetScreen {
    backgroundSurface: Surface | 0 = 0;                           // +0x00
    buttonsSurface: Surface | 0 = 0;                              // +0x04
    palette = 0;                                                  // +0x08 only zeroed by the constructor
    hoveredButton = 0;                                            // +0x0c START_NET_BUTTON, -1 none
    hasChosenSession = 0;                                         // +0x10
    // The app's list-server link state (G.app.isListServerConnected()), refreshed by the constructor and
    // checkServerReachable
    isListServerConnected = 0;                                    // +0x14
    silentTickCount = 0;                                          // +0x18
    isUnreachableWindowShown = 0;                                 // +0x1c
    sessionScrollBar = new CScrollBar();                          // +0x20 CScrollBar
    tickerX = 0;                                                  // +0xc0
    tickerCharIndex = 0;                                          // +0xc4
    tickerMessages = new CTickerTextList();                       // +0xc8 CTickerTextList
    animFrame = 0;                                                // +0xdc
    lastAnimTick = 0;                                             // +0xe0
    // Set by the constructor (the app's embedded server list)
    serverList: CServerList = NULL;                               // +0xe4
    serverScrollBar = new CScrollBar();                           // +0xe8 CScrollBar
    isServerListOpen = 0;                                         // +0x188
    onlinePlayerCount = 0;                                        // +0x18c
    serverStatus = 0;                                             // +0x190 int16
    lobbyScrollBar = new CScrollBar();                            // +0x194 CScrollBar
    chatInput = new CTextWidget();                                // +0x234 CTextWidget
    // 0 once this client joined the lobby chat, else -1
    lobbySlot = 0;                                                // +0x27c int16
    keepaliveCounter = 0;                                         // +0x280
    pruneCounter = 0;                                             // +0x284
    chatLines: CList<CLobbyChatLine> = new CList();               // +0x288 CList
    lobbyServerAddress = new SockAddrIn();                        // +0x298 SOCKADDR_IN
    lobbyPlayers: CList<CLobbyPlayer> = new CList();              // +0x2a8 CList
    messageSequence = 0;                                          // +0x2b8
    pendingMessages: CList<CPendingLobbyMessage> = new CList();   // +0x2bc CList
    lastKeepaliveTick = 0;                                        // +0x2cc
    leaveState = 0;                                               // +0x2d0
    chosenButton = 0;                                             // +0x2d4
    serverSelectTick = 0;                                         // +0x2d8

    // Original: sub_433db0 at 0x433db0
    /**
     * Constructor (CStartNetScreen): builds widgets/lists, loads the TEXT_GROUP.START_NET game type names, sets scroll
     * bars and the chat port.
     *
     * Also fills G.gameTypeNames[0..5] with strings 0..5 of TEXT_GROUP.START_NET.
     */
    initStartNetScreen(): this {
        this.sessionScrollBar.initScrollBar();
        this.tickerMessages.initTickerTextList();
        this.serverScrollBar.initScrollBar();
        this.lobbyScrollBar.initScrollBar();
        this.chatInput.initTextWidget();
        initChatLineList(this.chatLines);
        initPlayerList(this.lobbyPlayers);
        initReliableMessageList(this.pendingMessages);
        const gameList = G.app.getGameList();
        G.gameTypeNames[0] = G.stringTable.getString(TEXT_GROUP.START_NET, 0);   // "Newbie"
        G.gameTypeNames[1] = G.stringTable.getString(TEXT_GROUP.START_NET, 1);   // "Intermediate"
        G.gameTypeNames[2] = G.stringTable.getString(TEXT_GROUP.START_NET, 2);   // "Any"
        G.gameTypeNames[3] = G.stringTable.getString(TEXT_GROUP.START_NET, 3);   // "Professional"
        G.gameTypeNames[4] = G.stringTable.getString(TEXT_GROUP.START_NET, 4);   // "Ranked"
        G.gameTypeNames[5] = G.stringTable.getString(TEXT_GROUP.START_NET, 5);   // "Demo game"
        this.backgroundSurface = 0;
        this.buttonsSurface = 0;
        this.palette = 0;
        this.hoveredButton = -1;
        this.hasChosenSession = 0;
        this.isServerListOpen = 0;
        this.serverStatus = 0;
        this.leaveState = -1;
        this.chosenButton = -1;
        let session = gameList.getFirstOrNextItem(1);
        if (session !== 0 && this.hasChosenSession === 0) {
            for (;;) {
                if (session.isSessionChosen() !== 0) {
                    this.hasChosenSession = 1;
                }
                session = gameList.getFirstOrNextItem(0);
                if (session === 0) break;
                if (this.hasChosenSession !== 0) break;
            }
        }
        this.serverList = G.app.getServerList();
        if (G.app.isListServerConnected()) {
            this.isListServerConnected = 1;
        } else {
            this.isListServerConnected = 0;
        }
        this.silentTickCount = 0;
        this.isUnreachableWindowShown = 0;
        setUpListScrollBar(this.sessionScrollBar, 7, (SESSION_LIST.right + 5) | 0, SESSION_LIST.top, (SESSION_LIST.right + 25) | 0,
            (SESSION_LIST.bottom + 8) | 0);
        this.tickerX = TICKER_STRIP.right;
        this.tickerCharIndex = 0;
        const localAddress = G.app.getConfig().getLocalAddress();
        if (cbyte(localAddress, 0) !== 0) {
            G.netTickerText = cString(G.stringTable.getString(TEXT_GROUP.START_NET, 6));   // "This game client is run local list server mode!..."
        } else {
            G.netTickerText = cString(this.tickerMessages.getCurrentMessage());
        }
        this.animFrame = 0;
        this.lastAnimTick = readTickCount() >>> 0;
        setUpListScrollBar(this.serverScrollBar, 7, (SERVER_LIST.right + 3) | 0, SERVER_LIST.top, (SERVER_LIST.right + 23) | 0,
            SERVER_LIST.bottom);
        this.onlinePlayerCount = 0;
        clearSockAddr(this.lobbyServerAddress);
        this.lobbyServerAddress.sinPort = unportedHtons(NET_PORT.LOBBY) & 0xffff;
        setUpListScrollBar(this.lobbyScrollBar, 6, 217, 109, 237, 312);
        const chatBox = this.chatInput;
        chatBox.configureTextBox(79, 243, 283, 521, 102, 24);
        chatBox.setScrollWhenFull(0);
        chatBox.setText("");
        chatBox.setFocused(0);
        chatBox.setNextWidget(chatBox);
        chatBox.setPrevWidget(chatBox);
        this.keepaliveCounter = 0;
        this.lobbySlot = -1;
        this.pruneCounter = 0;
        this.messageSequence = 0;
        this.lastKeepaliveTick = 0;
        this.serverSelectTick = readTickCount() >>> 0;
        return this;
    }

    // Original: sub_434260 at 0x434260
    /** Destructor (CStartNetScreen): clears the surface fields, destroys embedded lists, widgets and the name list. */
    destroyStartNetScreen() {
        G.app.setFocusedWidget(0);
        this.backgroundSurface = 0;
        this.buttonsSurface = 0;
        destroyReliableMessageList(this.pendingMessages);
        destroyPlayerList(this.lobbyPlayers);
        destroyChatLineList(this.chatLines);
        this.chatInput.destructTextBox();
        this.lobbyScrollBar.destructSlider();
        this.serverScrollBar.destructSlider();
        this.tickerMessages.destroyTickerTextList();
        this.sessionScrollBar.destructSlider();
    }

    // Original: sub_41f070 at 0x41f070
    /** Stores the server-reported player count shown on the screen. */
    setOnlinePlayerCount(playerCount: number) {
        this.onlinePlayerCount = playerCount | 0;
    }

    // Original: sub_434322 at 0x434322
    /** Resets the chosen menu button to -1. */
    clearChosenButton() {
        this.chosenButton = -1;
    }

    // Original: sub_434366 at 0x434366
    /**
     * Queues the typed chat text as a reliable LOBBY_CHAT to the lobby chat server, then clears the input.
     *
     * If the chat input holds a non-empty string, builds a CDatagram message from it and queues it in
     * pendingMessages; then clears the input.
     */
    sendChatInput() {
        const text = this.chatInput.getText();
        const config = G.app.getConfig();
        G.app.getListCommunication();                       // kept: the original calls it and ignores the result
        if (cbyte(text, 0) !== 0) {
            let msg = new CDatagram().initDatagram();
            const seq = this.nextMessageSequence();
            const location = config.getLocationName();
            const playerName = config.getPlayerName();
            msg.buildLobbyChat(seq, int16(this.lobbySlot), playerName, location, text as string);
            msg.setPeerAddress(this.lobbyServerAddress);
            addPendingPacket(this.pendingMessages, msg, seq);
        }
        this.chatInput.setText("");
    }

    // Original: sub_434420 at 0x434420
    /** Clears the chat text input widget. */
    clearChatInput() {
        this.chatInput.setText("");
    }

    // Original: sub_434440 at 0x434440
    /** Returns the outgoing message sequence counter and post-increments it. */
    nextMessageSequence() {
        const seq = this.messageSequence;
        this.messageSequence = (this.messageSequence + 1) | 0;
        return seq;
    }

    // Original: sub_434460 at 0x434460
    /**
     * Loads StartNet.bmp and StartNBu.bmp surfaces and hands buttons to scroll bars; 1 on success.
     *
     * Both are in Pics\: StartNet.bmp becomes backgroundSurface, StartNBu.bmp buttonsSurface, which the three scroll
     * bars get. 0 means a load failed.
     */
    loadScreenSurfaces(): 0 | 1 {
        // "Pics\StartNet.bmp"
        let surface = loadPictureSurface("Pics\\StartNet.bmp");
        this.backgroundSurface = surface;
        if (surface !== 0) {
            // "Pics\StartNBu.bmp"
            surface = loadPictureSurface("Pics\\StartNBu.bmp");
            this.buttonsSurface = surface;
            if (surface !== 0) {
                this.sessionScrollBar.setSourceSurface(this.buttonsSurface);
                this.serverScrollBar.setSourceSurface(this.buttonsSurface);
                this.lobbyScrollBar.setSourceSurface(this.buttonsSurface);
                return 1;
            }
        }
        // "Couldn't load surface"
        appendErrorLog("Couldn't load surface", 0);
        return 0;
    }

    // Original: sub_4345f1 at 0x4345f1
    /**
     * Leave state machine: queues a LOBBY_LEAVE, then resets chat, slot and the server's address.
     *
     * State machine on leaveState (-1/0/1) while lobbySlot >= 0: state 0 queues a LOBBY_LEAVE message in
     * pendingMessages and goes to state 1; state 1 resets chatLines, lobbySlot, lobbyServerAddress and the state.
     * Original quirk: state 1 does not wait for the leave to be acknowledged. It goes on while pendingMessages
     * is non-empty (the leave message is still queued, so on the next call) and waits only while the queue is empty.
     */
    stepLobbyLeave(): void {
        readTickCount();                                    // kept: the original calls it and ignores the result
        // sign of the 16-bit value
        if (int16(this.lobbySlot) < 0) {
            this.leaveState = -1;
            return;
        }
        const state = this.leaveState;
        if (state !== 0) {
            if (state !== 1) {
                return;
            }
            // (sic) waits while nothing is pending; see above
            if ((countPendingPackets(this.pendingMessages) | 0) <= 0) {
                return;
            }
            this.chatLines.deleteAllItems();
            this.lobbySlot = -1;
            clearSockAddr(this.lobbyServerAddress);
            this.lobbyServerAddress.sinPort = unportedHtons(NET_PORT.LOBBY) & 0xffff;
            this.leaveState = -1;
            return;
        }
        const msg = new CDatagram().initDatagram();
        const seq = this.nextMessageSequence();
        const slot = this.getLobbySlot();
        msg.buildLobbyLeave(seq, slot);
        msg.setPeerAddress(this.lobbyServerAddress);
        addPendingPacket(this.pendingMessages, msg, seq);
        this.leaveState = 1;
    }

    // Original: sub_434700 at 0x434700
    /** Runs the resend check on every queued reliable outgoing message. */
    resendPendingMessages() {
        resendDuePackets(this.pendingMessages);
    }

    // Original: sub_434720 at 0x434720
    /**
     * Per-frame draw of session list, players, chat and buttons; returns chosen button or 0/3.
     *
     * Returns 3 when the back buffer or a surface is missing, else chosenButton when leaveState < 0 after
     * stepLobbyLeave, else 0.
     *
     * The result is a START_NET_RESULT (application/menuScreens.ts, which acts on it).
     */
    updateAndDraw() {
        const backBuffer = G.app.getBackBuffer();
        const gameList = G.app.getGameList();
        const listServerLink = G.app.getListServerLink();

        updateListScrollRanges(this, gameList);
        updateServerStatusBlink(this);

        const rect = new Rect();                         // stack-local SDK struct
        rect.left = 0;
        rect.top = 0;
        rect.right = 800;
        rect.bottom = 600;
        if (backBuffer === 0 || this.backgroundSurface === 0 || this.buttonsSurface === 0) {
            return 3;
        }

        updateHasChosenSession(this, gameList);

        // background (the original retried the blit while the surface was still drawing and restored a lost surface;
        // the host surfaces are never busy or lost)
        backBuffer.drawSurface(this.backgroundSurface, rect, 0, 0);

        drawButtonHighlights(this, backBuffer, rect);
        drawAnimation(this, backBuffer, rect);
        this.sessionScrollBar.draw();
        this.chatInput.draw();
        this.lobbyScrollBar.draw();

        drawSelectedServerStatus(this);
        drawLobbyPlayers(this);
        drawChatLines(this);
        drawSessionRows(this, backBuffer, gameList);
        drawTicker(this);
        drawLinkedServerComment(this, listServerLink);
        drawOnlinePlayerCount(this);
        redrawTickerStripEdges(this, backBuffer, rect);
        drawServerListPanel(this, backBuffer, rect);
        drawConnectStatusPanel(this, backBuffer, rect);
        drawLeavePanelOrFocusChat(this, backBuffer, rect);

        this.stepLobbyLeave();
        if (this.leaveState < 0) {
            return this.chosenButton;
        }
        return 0;
    }

    // Original: sub_435f75 at 0x435f75
    /**
     * Mouse click: selects session/player rows, toggles lists, presses buttons, sets sort mode.
     *
     * x and y are read as zero-extended words. Every exit returns 0.
     */
    handleMouseDown(x: number, y: number) {
        const mouseY = uint16(y);
        const gameList = G.app.getGameList();
        const primary = G.app.getPrimarySurface();
        if ((this.chosenButton | 0) >= 0) {
            return 0;
        }
        if (this.isServerListOpen !== 0) {
            const clickX = uint16(x);
            if (clickX >= SERVER_LIST.left && clickX <= SERVER_LIST.right && mouseY >= SERVER_LIST.top && mouseY <= SERVER_LIST.bottom) {
                return selectServerRow(this, mouseY);
            }
            if (this.serverScrollBar.handleMouseDown(clickX, mouseY) !== 0) {
                return 0;
            }
        }
        const pointX = uint16(x);
        if (pointX >= SERVER_BUTTON.left && pointX <= SERVER_BUTTON.right && mouseY >= SERVER_BUTTON.top && mouseY <= SERVER_BUTTON.bottom &&
            (this.leaveState | 0) < 0) {
            if (this.isServerListOpen === 0) {
                const now = readTickCount();
                if ((now | 0) < ((this.serverSelectTick + SERVER_SELECT_LOCK_MS) | 0)) {
                    return 0;
                }
            }
            this.isServerListOpen = (1 - this.isServerListOpen) | 0;
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            return 0;
        }
        this.isServerListOpen = 0;
        if (pointX >= SESSION_LIST.left && pointX <= SESSION_LIST.right && mouseY >= SESSION_LIST.top && mouseY <= SESSION_LIST.bottom) {
            return chooseSessionRow(this, gameList, mouseY);
        }
        if (this.lobbyScrollBar.handleMouseDown(pointX, mouseY) !== 0) {
            return 0;
        }
        if (this.sessionScrollBar.handleMouseDown(pointX, mouseY) !== 0) {
            return 0;
        }
        let index = 1;
        if (this.hasChosenSession !== 0) {
            index = 0;
        }
        let i = index;
        if (index < 3) {
            const mouseX = uint16(x);
            do {
                const button = AREAS[i];
                if (button.left <= mouseX && uint16(x) <= button.right && mouseY >= button.top &&
                    mouseY <= button.bottom) {
                    return pressButtonAndLeaveLobby(this, i, primary);
                }
                i = (i + 1) | 0;
            } while (i < 3);
        }
        const headerX = uint16(x);
        return clickSortHeader(gameList, headerX, mouseY);
    }

    // Original: sub_436502 at 0x436502
    /**
     * Mouse release: forwards (x, y, released) to the three scroll bar widgets.
     *
     * x and y are read as words.
     */
    handleMouseUp(x: number, y: number) {
        const mouseX = uint16(x);
        const mouseY = uint16(y);
        this.sessionScrollBar.dragThumb(mouseX, mouseY, 1);
        this.serverScrollBar.dragThumb(mouseX, mouseY, 1);
        this.lobbyScrollBar.dragThumb(mouseX, mouseY, 1);
    }

    // Original: sub_436560 at 0x436560
    /**
     * Mouse move: tracks hovered button (hover sound) and drags the three scroll bars.
     *
     * x and y are read as words.
     */
    handleMouseMove(x: number, y: number) {
        const mouseX = uint16(x);
        const mouseY = uint16(y);
        let hovered = -1;
        let firstButton = 1;
        if ((this.chosenButton | 0) >= 0) {
            return;
        }
        if (this.hasChosenSession !== 0) {
            firstButton = 0;
        }
        let i = firstButton;
        if (firstButton < 3) {
            do {
                const button = AREAS[i];
                if (button.left <= mouseX && mouseX <= button.right && mouseY >= button.top &&
                    mouseY <= button.bottom && (i !== START_NET_BUTTON.HOST || this.isListServerConnected !== 0)) {
                    hovered = i;
                }
                i = (i + 1) | 0;
            } while (i < 3);
        }
        const newHover = hovered;
        if (newHover !== -1 && (this.hoveredButton | 0) !== newHover) {
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
        this.hoveredButton = hovered;
        this.sessionScrollBar.dragThumb(mouseX, mouseY, 0);
        this.serverScrollBar.dragThumb(mouseX, mouseY, 0);
        this.lobbyScrollBar.dragThumb(mouseX, mouseY, 0);
        return;
    }

    // Original: sub_4366a5 at 0x4366a5
    /**
     * Handles a lobby packet: acks lobby messages, chat lines, player list, ticker messages, acks; frees it.
     *
     * packet is a CDatagram.
     */
    handleNetworkPacket(packet: CDatagram): void {
        const listComm = G.app.getListCommunication();
        // Original bug: readLobbySequence returns nothing when the packet is shorter than 4 bytes, and the original
        // then sends its stack garbage; 0 is sent here.
        const peerAddr = new SockAddrIn();
        if ((packet.getMessageType() | 0) >= DATAGRAM_TYPE.LOBBY_JOIN && (packet.getMessageType() | 0) < DATAGRAM_TYPE.LOBBY_ACK) {
            let reply = new CDatagram().initDatagram();
            const sequence = packet.readLobbySequence();
            packet.copyPeerAddressTo(peerAddr);
            reply.buildLobbyAck(sequence ?? 0);
            reply.setPeerAddress(peerAddr);
            if (!(listComm as CCListCommunication).queueOutgoingMessage(reply)) {
                reply.destroy(1);
            }
        }
        const messageType = packet.getMessageType();
        if (messageType === DATAGRAM_TYPE.CONNECT_STATUS) {
            if (this.isListServerConnected === 0) {
                this.silentTickCount = 0;
            }
            const status = packet.readConnectStatus();
            if (status !== null) {
                this.serverStatus = status;
            }
        } else if (messageType === DATAGRAM_TYPE.TICKER_MESSAGE) {
            this.tickerMessages.addItemIfAbsent(packet);
            return;
        } else if (messageType === DATAGRAM_TYPE.LIST_RECORD || messageType === DATAGRAM_TYPE.LIST_REMOVE) {
            return;
        } else if (messageType === DATAGRAM_TYPE.LOBBY_PLAYER) {
            addOrUpdatePlayer(this.lobbyPlayers, packet);
            return;
        } else if (messageType === DATAGRAM_TYPE.LOBBY_CHAT) {
            const info = packet.readLobbyChat();
            if (info !== null) {
                const chatList = this.chatLines;
                // the chat line keeps the record's sequence number, so a resent record (its ack was lost) is shown once
                if (!hasChatMessageId(chatList, info.sequence)) {
                    addChatLine(chatList, format("%s: %s", info.name, info.text), info.sequence);
                }
            }
        } else if (messageType === DATAGRAM_TYPE.LOBBY_ACK) {
            removeAckedPacket(this.pendingMessages, packet);
            return;
        }
        packet.destroy(1);
    }

    // Original: sub_4368a0 at 0x4368a0
    /**
     * Joins the selected server's lobby (LOBBY_JOIN), or every 5 s sends a LOBBY_PLAYER keep-alive and prunes players.
     *
     * Periodic connect/retry step.
     */
    updateLobbyConnection(): void {
        const config = G.app.getConfig();
        G.app.getListCommunication();                       // kept: the original calls it and ignores the result
        if ((this.leaveState | 0) >= 0) {
            pruneAbsentPlayers(this.lobbyPlayers);
            return;
        }
        // sign of the 16-bit value
        if (int16(this.lobbySlot) >= 0) {
            if ((readTickCount() | 0) <= ((this.lastKeepaliveTick + LOBBY_KEEPALIVE_MS) | 0)) {
                return;
            }
            this.lastKeepaliveTick = readTickCount() | 0;
            if ((this.keepaliveCounter | 0) > 2) {
                this.keepaliveCounter = 0;
                const keepalive = new CDatagram().initDatagram();
                const seq = this.nextMessageSequence();
                const locationName = config.getLocationName();
                const playerName = config.getPlayerName();
                keepalive.buildLobbyPlayer(seq, int16(this.lobbySlot), playerName, locationName);
                keepalive.setPeerAddress(this.lobbyServerAddress);
                addPendingPacket(this.pendingMessages, keepalive, seq);
            } else {
                this.keepaliveCounter = (this.keepaliveCounter + 1) | 0;
            }
            if ((this.pruneCounter | 0) > 3) {
                this.pruneCounter = 0;
                pruneAbsentPlayers(this.lobbyPlayers);
                return;
            }
            this.pruneCounter = (this.pruneCounter + 1) | 0;
            return;
        }
        let entry = this.serverList.iterateEntries(1);
        if (entry !== 0 && entry.isSelected() === 0) {
            for (;;) {
                entry = this.serverList.iterateEntries(0);
                if (entry === 0) break;
                if (entry.isSelected() !== 0) break;
            }
        }
        if (entry === 0) {
            const lastEntry = this.serverList.getLastEntry();
            if (lastEntry !== 0) {
                lastEntry.setSelected(1);
            }
            return;
        }
        const entryAddr = entry.getSockAddr();
        const lobbyAddr = this.lobbyServerAddress;
        copySockAddr(lobbyAddr, entryAddr);
        this.lobbyServerAddress.sinPort = unportedHtons(NET_PORT.LOBBY) & 0xffff;
        this.lobbySlot = 0;
        const msg = new CDatagram().initDatagram();
        const seq = this.nextMessageSequence();
        const locationName = config.getLocationName();
        const playerName = config.getPlayerName();
        msg.buildLobbyJoin(seq, playerName, locationName);
        msg.setPeerAddress(lobbyAddr);
        addPendingPacket(this.pendingMessages, msg, seq);
        this.keepaliveCounter = 3;
        this.pruneCounter = 0;
    }

    // Original: sub_436ae2 at 0x436ae2
    /**
     * Tracks server replies; after 5 silent ticks shows a 'server unreachable' info window.
     *
     * Periodic state check.
     */
    checkServerReachable(): void {
        G.app.getListCommunication();                       // kept: the original calls these two getters and
        G.app.getGameList();                                // ignores the results
        if (G.app.isListServerConnected()) {
            this.silentTickCount = 0;
            this.isListServerConnected = 1;
        } else {
            this.isListServerConnected = 0;
        }
        this.silentTickCount = (this.silentTickCount + 1) | 0;
        if (!((this.silentTickCount | 0) > 5 && this.isListServerConnected === 0 && this.isUnreachableWindowShown === 0)) {
            if (G.app.hasInfoWindow() && this.isListServerConnected !== 0 && this.isUnreachableWindowShown === 1) {
                G.app.replaceInfoWindow(0, INFO_WINDOW_MODE.NONE);
                this.isUnreachableWindowShown = 0;
            }
            return;
        }
        this.isUnreachableWindowShown = 1;
        const newWindow = new CInfoWindow();
        const titleText = G.stringTable.getString(TEXT_GROUP.START_NET, 0xf);   // "Error!"
        const infoWindow = newWindow.initInfoWindow(titleText, INFO_BUTTONS.OK);
        if (!infoWindow.openWindow()) {
            infoWindow.destroyInfoWindow();
            crtOperatorDelete(infoWindow);
            return;
        }
        const firstLineFormat = G.stringTable.getString(TEXT_GROUP.START_NET, 0x10);   // "Game list server doesn't answer!"
        const message = format(firstLineFormat);
        // sprintf with no extra arguments
        infoWindow.setBodyLine(0, message);
        const thirdLine = G.stringTable.getString(TEXT_GROUP.START_NET, 0x11);   // "Press OK to return to main menu!"
        infoWindow.setBodyLine(2, thirdLine);
        G.app.replaceInfoWindow(infoWindow, INFO_WINDOW_MODE.START_NET_TO_MAIN_MENU);
    }

    // Original: sub_436c70 at 0x436c70
    /** Returns the int16 lobby slot, sign-extended: 0 in the lobby, -1 outside it. */
    getLobbySlot() {
        return int16(this.lobbySlot);
    }
}

// Original: sub_434340 at 0x434340
/**
 * Loads the start-net screen surfaces; returns 1 on success, else 0.
 *
 * A member function of the screen in the original (like CJoinGameScreen.prepareSurfaces); a free function here,
 * called by application/menuScreens.ts and windowMessages.ts.
 */
export function prepareStartNetScreen(screen: CStartNetScreen): 0 | 1 {
    const loaded = screen.loadScreenSurfaces();
    // 0 if loaded == 0, else 1
    return loaded === 0 ? 0 : 1;
}

/**
 * Handles a click in the open server list: selects that row's server and closes the list.
 *
 * A newly selected server, while in the lobby, starts the lobby leave (leaveState 0) and the SERVER_SELECT_LOCK_MS
 * before the list opens again.
 *
 * Split from: CStartNetScreen.handleMouseDown (sub_435f75).
 */
function selectServerRow(screen: CStartNetScreen, mouseY: number): number {
    let index = screen.serverScrollBar.getValue();
    const rowOffset = ((mouseY - SERVER_LIST.top) | 0) / 15 | 0;
    index = (index + rowOffset) | 0;
    // serverList points to a CServerList whose CList is its records
    if ((screen.serverList.records.getCountSigned() | 0) <= index) {
        return 0;
    }
    let i = 0;
    let entry = screen.serverList.iterateEntries(1);
    if (entry === 0) {
        return 0;
    }
    for (;;) {
        if (i === index) {
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            // sign of the 16-bit value
            if (entry.isSelected() === 0 && int16(screen.lobbySlot) >= 0) {
                screen.serverSelectTick = readTickCount() >>> 0;
                screen.leaveState = 0;
            }
            entry.setSelected(1);
            screen.isServerListOpen = 0;
        } else {
            entry.setSelected(0);
        }
        i = (i + 1) | 0;
        entry = screen.serverList.iterateEntries(0);
        if (entry === 0) {
            return 0;
        }
    }
}

/**
 * Handles a click in the game list: marks that row's game as the chosen session (hasChosenSession) and clears the
 * others.
 *
 * Split from: CStartNetScreen.handleMouseDown (sub_435f75).
 */
function chooseSessionRow(screen: CStartNetScreen, gameList: CGameList, mouseY: number): number {
    let index = screen.sessionScrollBar.getValue();
    const rowOffset = ((mouseY - SESSION_LIST.top) | 0) / 15 | 0;
    index = (index + rowOffset) | 0;
    if ((gameList.getItemCount() | 0) <= index) {
        return 0;
    }
    let entry = gameList.getFirstOrNextItem(1);
    let i = 0;
    screen.hasChosenSession = i;
    if (entry !== 0) {
        for (;;) {
            if (i === index) {
                screen.hasChosenSession = 1;
                entry.setSessionChosen(1);
            } else {
                entry.setSessionChosen(0);
            }
            i = (i + 1) | 0;
            entry = gameList.getFirstOrNextItem(0);
            if (entry === 0) break;
        }
    }
    G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
    return 0;
}

/**
 * Handles a click on one of the three buttons (START_NET_BUTTON): hosting needs the list server connection.
 *
 * Draws the pressed sprite straight to the screen and starts the lobby leave (leaveState = 0); the screen's caller acts
 * on chosenButton (button + 1) once the leave has ended.
 *
 * Split from: CStartNetScreen.handleMouseDown (sub_435f75).
 */
function pressButtonAndLeaveLobby(screen: CStartNetScreen, i: number, primary: Surface): number {
    let spriteRow: number = BUTTON_SPRITE.BACK_PRESSED;
    if (i === START_NET_BUTTON.JOIN) {
        spriteRow = BUTTON_SPRITE.JOIN_PRESSED;
    } else if (i === START_NET_BUTTON.HOST) {
        if (screen.isListServerConnected === 0) {
            return 0;
        }
        spriteRow = BUTTON_SPRITE.HOST_PRESSED;
    } else if (i === START_NET_BUTTON.BACK) {
        spriteRow = BUTTON_SPRITE.BACK_PRESSED;
    }
    G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
    const srcRect = new Rect();                    // stack-local SDK struct
    srcRect.left = AREAS[spriteRow].left;
    srcRect.top = AREAS[spriteRow].top;
    srcRect.right = AREAS[spriteRow].right;
    srcRect.bottom = AREAS[spriteRow].bottom;
    primary.drawSurface(screen.buttonsSurface, srcRect, AREAS[i].left, AREAS[i].top);
    screen.leaveState = 0;
    Sleep(BUTTON_PRESS_MS);
    screen.chosenButton = (i + 1) | 0;
    return 0;
}

/**
 * Handles a click on a column header of the game list: sets the sort mode; the host column toggles between host name
 * and location.
 *
 * Split from: CStartNetScreen.handleMouseDown (sub_435f75).
 */
function clickSortHeader(gameList: CGameList, headerX: number, mouseY: number): number {
    // sort mode buttons
    if (headerX >= SORT_HOST_HEADER.left && headerX <= SORT_HOST_HEADER.right && mouseY >= SORT_HOST_HEADER.top && mouseY <= SORT_HOST_HEADER.bottom) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        if (gameList.getSortMode() !== GAME_SORT.HOST_LOCATION) {
            gameList.setSortMode(GAME_SORT.HOST_LOCATION);
        } else {
            gameList.setSortMode(GAME_SORT.HOST_NAME);
        }
        return 0;
    }
    // The rows of this column show "(players/max) mapName": the sort key is CGameSessionInfo.mapName, never the player
    // count.
    if (headerX >= SORT_MAP_HEADER.left && headerX <= SORT_MAP_HEADER.right && mouseY >= SORT_MAP_HEADER.top && mouseY <= SORT_MAP_HEADER.bottom) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        gameList.setSortMode(GAME_SORT.MAP_NAME);
        return 0;
    }
    if (headerX >= SORT_OPTION_HEADER.left && headerX <= SORT_OPTION_HEADER.right && mouseY >= SORT_OPTION_HEADER.top && mouseY <= SORT_OPTION_HEADER.bottom) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        gameList.setSortMode(GAME_SORT.GAME_TYPE);
        return 0;
    }
    if (headerX < SORT_DESCRIPTION_HEADER.left || headerX > SORT_DESCRIPTION_HEADER.right || mouseY < SORT_DESCRIPTION_HEADER.top || mouseY > SORT_DESCRIPTION_HEADER.bottom) {
        return 0;
    }
    G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
    gameList.setSortMode(GAME_SORT.DESCRIPTION);
    return 0;
}
