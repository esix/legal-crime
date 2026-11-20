// The join-game screen, the joining player's side of the game setup: game info sent by the host, the player list with
// pings, the player info text box (sent in PLAYER_INFO; the name comes from the config), and the join/leave handshake
// with the host.
// The screen geometry is JOIN_LAYOUT (joinGameScreen/layout.ts).
// Never opens in the port: only application/netSession.ts creates it, behind the start-net screen or the list comm
// ("What stops it running", CGameCommunication.ts).
// Original: size 0x29c, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { int16, uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import {
    CDatagram, CGameSetupPlayerList, CInfoWindow, CONTROL_MSG, CPacket, CScrollBar, CTextWidget, INFO_WINDOW_MODE, Rect
} from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { INFO_BUTTONS } from "./ids.ts";
import {
    drawGameInfo, drawLeaveButtonAndReadyMark, drawPlayerRows, drawReadyMarks, prunePlayersWithoutPing,
    updatePlayerScrollRange
} from "./joinGameScreen/frame.ts";
import { ADDRESS_POLL_MS, HANDSHAKE_POLL_MS, JOIN_LAYOUT } from "./joinGameScreen/layout.ts";
import { BUTTON_HEIGHT, BUTTON_PRESS_MS } from "./uiStyle.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import type { Surface } from "../host/display.ts";
import type { CAppConfig, CCListCommunication, CGameList, GameCommunication } from "./classes.ts";
// </imports>

// The starting cash shown until the host's game settings arrive (the new-game screen's default: 4 x 50000).
const DEFAULT_STARTING_CASH = 200000;

// CJoinGameScreen has no vtable; its member functions are methods of this class (create one with new
// CJoinGameScreen()).
export class CJoinGameScreen {
    backgroundSurface: Surface | 0 = 0;        // +0x00
    buttonSurface: Surface | 0 = 0;            // +0x04
    palette = 0;                               // +0x08 only zeroed by the constructor
    hoveredButton = 0;                         // +0x0c
    playerListScrollBar = new CScrollBar();    // +0x10 CScrollBar
    playerInfoTextInput = new CTextWidget();   // +0xb0 CTextWidget
    playerSlotId = 0;                          // +0xf8 int16
    playerList = new CGameSetupPlayerList();   // +0xfc CGameSetupPlayerList
    pruneCounter = 0;                          // +0x10c
    mapName = "";                              // +0x110 int8[50]
    gameDescription = "";                      // +0x174 int8[256]
    maxPlayers = 0;                            // +0x274
    gameType = 0;                              // +0x278
    isReady = 0;                               // +0x27c int16
    lastPollTick = 0;                          // +0x280
    pollAttempts = 0;                          // +0x284
    blinkState = 0;                            // +0x288
    blinkTick = 0;                             // +0x28c
    startingCash = 0;                          // +0x290
    hostAlliedVictory = 0;                     // +0x294
    joinRequestSent = 0;                       // +0x298

    // Original: sub_417860 at 0x417860
    /**
     * Constructor (CJoinGameScreen): builds scroll bar, player info input and player list; resets game info and timers.
     */
    initJoinGameScreen(): this {
        this.playerListScrollBar.initScrollBar();
        this.playerInfoTextInput.initTextWidget();
        this.playerList.initSetupPlayerList();
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.palette = 0;
        this.isReady = 0;
        this.hoveredButton = -1;
        const scrollBar = this.playerListScrollBar;
        scrollBar.setMaxValue(0);
        scrollBar.setValue(0);
        scrollBar.setStep(6);
        scrollBar.setVertical(1);
        scrollBar.setBarRect(752, 147, 772, 278, 1);
        scrollBar.setThumbSrcRect(40, 84, 60, 108);
        scrollBar.setDecButtonSrcRects(0, 84, 20, 108, 20);
        scrollBar.setIncButtonSrcRects(60, 84, 80, 104, 20);
        const input = this.playerInfoTextInput;
        input.configureTextBox(40, JOIN_LAYOUT.textBox.left, JOIN_LAYOUT.textBox.top, (JOIN_LAYOUT.textBox.right - JOIN_LAYOUT.textBox.left) | 0, 2,
            (JOIN_LAYOUT.textBox.bottom - JOIN_LAYOUT.textBox.top) | 0);
        input.setScrollWhenFull(1);
        input.setText("");
        input.setFocused(1);
        input.setNextWidget(input);
        input.setPrevWidget(input);
        G.app.setFocusedWidget(input);
        this.pruneCounter = 0;
        // "?" until the host's game settings arrive
        this.mapName = "?";
        this.gameDescription = "?";
        this.gameType = 0;
        this.maxPlayers = 2;
        this.playerSlotId = 0;
        this.lastPollTick = readTickCount() >>> 0;
        this.pollAttempts = 0;
        this.blinkState = 1;
        this.blinkTick = readTickCount() >>> 0;
        this.hostAlliedVictory = 1;
        this.startingCash = DEFAULT_STARTING_CASH;
        this.joinRequestSent = 0;
        return this;
    }

    // Original: sub_417a32 at 0x417a32
    /** Destructor (CJoinGameScreen): clears the surface fields, destroys the player list and both widgets. */
    destroyJoinGameScreen() {
        G.app.setFocusedWidget(0);
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.playerList.destroySetupPlayerList();
        this.playerInfoTextInput.destructTextBox();
        this.playerListScrollBar.destructSlider();
    }

    // Original: sub_417ae6 at 0x417ae6
    /** Clears the player info input if it currently has keyboard focus. */
    clearFocusedChatInput(): void {
        if (G.app.getFocusedWidget() === this.playerInfoTextInput) {
            this.playerInfoTextInput.setText("");
        }
    }

    // Original: sub_417b13 at 0x417b13
    /** Loads JoinGame.bmp and JoinGaBu.bmp surfaces and hands buttons to the scroll bar; 1 on success. */
    loadScreenSurfaces(): 0 | 1 {
        // "Pics\JoinGame.bmp"
        let surf = loadPictureSurface("Pics\\JoinGame.bmp");
        this.backgroundSurface = surf;
        if (surf === 0) {
            // "Couldn't load Pics\JoinGame.bmp"
            appendErrorLog("Couldn't load Pics\\JoinGame.bmp", 0);
            return 0;
        }
        // "Pics\JoinGaBu.bmp"
        surf = loadPictureSurface("Pics\\JoinGaBu.bmp");
        this.buttonSurface = surf;
        if (surf === 0) {
            // "Couldn't load Pics\JoinGaBu.bmp"
            appendErrorLog("Couldn't load Pics\\JoinGaBu.bmp", 0);
            return 0;
        }
        this.playerListScrollBar.setSourceSurface(this.buttonSurface);
        return 1;
    }

    // Original: sub_417c90 at 0x417c90
    /**
     * Draws background, buttons, game info and player rows; deletes player entries the comm has no slot for.
     *
     * It also updates the scroll range from the list count, blits the blinking button, draws both widgets and blits a
     * ready marker per visible row. The deletion comes last: it walks the player list, deleting an entry for each other
     * player whose ping is 0 (Original bug: it deletes the list's first entry, not the one without a slot; see
     * prunePlayersWithoutPing).
     */
    drawScreen() {
        const backBuffer = G.app.getBackBuffer();
        const comm = G.app.getCommObject();
        updatePlayerScrollRange(this);
        const srcRect = new Rect();                          // left, top, right, bottom
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 800;
        srcRect.bottom = 600;
        if (backBuffer === 0) {
            return;
        }
        if (this.backgroundSurface === 0) {
            return;
        }
        if (this.buttonSurface === 0) {
            return;
        }
        backBuffer.drawSurface(this.backgroundSurface, srcRect, 0, 0);
        drawLeaveButtonAndReadyMark(this, backBuffer, srcRect);
        this.playerInfoTextInput.draw();
        this.playerListScrollBar.draw();
        drawGameInfo(this);
        drawPlayerRows(this, comm);
        drawReadyMarks(this, backBuffer, srcRect);
        prunePlayersWithoutPing(this, comm);
    }

    // Original: sub_418500 at 0x418500
    /**
     * Click: focuses the player info input, scrolls, toggles the ready flag, or leaves (sends notice, returns 1).
     *
     * x and y are read as unsigned 16-bit values; the compares against the RECT table are signed.
     * Returns 0, or 1 after the leave button (JOIN_LAYOUT.leaveButton) was pressed.
     */
    handleMouseDown(x: number, y: number) {
        const mx = uint16(x);
        const my = uint16(y);
        const primary = G.app.getPrimarySurface();
        const comm = G.app.getCommObject();
        if (this.playerInfoTextInput.containsPoint(mx, my)) {
            const focused = G.app.getFocusedWidget();
            if (focused !== 0) {
                focused.setFocused(0);
            }
            const input = this.playerInfoTextInput;
            G.app.setFocusedWidget(input);
            input.setFocused(1);
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            return 0;
        }
        if (this.playerListScrollBar.handleMouseDown(mx, my) !== 0) {
            return 0;
        }
        if (mx >= JOIN_LAYOUT.leaveButton.left && mx <= JOIN_LAYOUT.leaveButton.right && my >= JOIN_LAYOUT.leaveButton.top && my <= JOIN_LAYOUT.leaveButton.bottom) {
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            const srcRect = new Rect();                        // left, top, right, bottom
            srcRect.left = 0;
            srcRect.top = BUTTON_HEIGHT;
            srcRect.right = 200;
            srcRect.bottom = 2 * BUTTON_HEIGHT;
            primary.drawSurface(this.buttonSurface, srcRect, JOIN_LAYOUT.leaveButton.left, JOIN_LAYOUT.leaveButton.top);
            sendLeavingNotice(this, comm, 6, 7);                // texts 6 / 7: "Neah, leaving!"
            Sleep(BUTTON_PRESS_MS);   // the pressed leave button stays on screen this long
            return 1;
        }
        if (mx >= JOIN_LAYOUT.readyBox.left && mx <= JOIN_LAYOUT.readyBox.right && my >= JOIN_LAYOUT.readyBox.top && my <= JOIN_LAYOUT.readyBox.bottom) {
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            // only the low word of the result is stored
            this.isReady = int16(1 - this.isReady);
            return 0;
        }
        return 0;
    }

    // Original: sub_418741 at 0x418741
    /** Mouse release: forwards (x, y, released) to the scroll bar widget. */
    handleMouseUp(x: number, y: number) {
        this.playerListScrollBar.dragThumb(uint16(x), uint16(y), 1);
    }

    // Original: sub_418765 at 0x418765
    /**
     * Mouse move: tracks the hovered leave button (hover sound) and drags the scroll bar.
     *
     * hoveredButton = 0 inside JOIN_LAYOUT.leaveButton, else -1 (OverButton.wav on entering).
     */
    handleMouseMove(x: number, y: number) {
        const mx = uint16(x);
        let hover = -1;
        if (mx >= JOIN_LAYOUT.leaveButton.left && mx <= JOIN_LAYOUT.leaveButton.right && uint16(y) >= JOIN_LAYOUT.leaveButton.top &&
            uint16(y) <= JOIN_LAYOUT.leaveButton.bottom) {
            hover = 0;
        }
        if (hover !== -1 && (this.hoveredButton | 0) !== hover) {
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
        this.hoveredButton = hover;
        this.playerListScrollBar.dragThumb(mx, uint16(y), 0);
    }

    // Original: sub_4187d7 at 0x4187d7
    /**
     * Dispatches a host control packet (slot id, game info, player list, kick, abort); frees it.
     *
     * Dispatches on the control message type. Except for PLAYER_INFO and NOTICE (handed to the player list), the
     * packet is deleted at the end. (The original switches through a jump table on type - PLAYER_ID;
     * getControlMessageType returns an int32, so a switch on the type takes the same case.)
     */
    handleNetworkPacket(packet: CPacket): void {
        const comm = G.app.getCommObject();
        const kickedGames = G.app.getKickedGames();
        const gameList = G.app.getGameList();
        let infoWin: CInfoWindow | 0 = 0;                    // written before every read
        switch (packet.getControlMessageType()) {
            case CONTROL_MSG.PLAYER_ID: {
                const slotId = packet.readPlayerIdMessage();
                if (slotId !== null) {
                    this.playerSlotId = slotId;
                }
                break;
            }
            case CONTROL_MSG.PLAYER_INFO:
            case CONTROL_MSG.NOTICE: {
                this.playerList.applyPlayerPacket(packet);          // the message is kept by the list
                return;
            }
            case CONTROL_MSG.GAME_SETTINGS: {
                // A field the message does not reach keeps its value.
                // Original bug: the allied-victory flag is an uninitialised local in the original when it is not
                // reached; 0 here.
                const settings = packet.readGameSettingsMessage();
                this.gameType = settings.gameType ?? this.gameType;
                this.maxPlayers = settings.maxPlayers ?? this.maxPlayers;
                this.mapName = settings.mapName ?? this.mapName;
                this.gameDescription = settings.description ?? this.gameDescription;
                this.startingCash = settings.startingCash ?? this.startingCash;
                if ((settings.alliedVictory ?? 0) !== 0) {
                    this.hostAlliedVictory = 1;
                } else {
                    this.hostAlliedVictory = 0;
                }
                this.mapName = this.mapName.slice(0, 49);
                this.gameDescription = this.gameDescription.slice(0, 0xff);
                break;
            }
            case CONTROL_MSG.KICK_PLAYER: {
                const kickedId = packet.readKickPlayerMessage();
                if (kickedId === null) break;
                if (this.playerSlotId !== kickedId) break;
                const kickWindow = new CInfoWindow();
                const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 8);   // "Info"
                infoWin = kickWindow.initInfoWindow(str, INFO_BUTTONS.OK);
                if (!infoWin.openWindow()) {
                    discardPacketInfoWindow(infoWin);
                    break;
                }
                infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 9));   // "You were kicked out from game!"
                infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xa));   // "Click OK to return to game list"
                G.app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
                sendLeavingNotice(this, comm, 0xb, 0xc);          // texts 0xb / 0xc: "Neah, leaving!"
                // the chosen game is the one we were kicked from
                const session = gameList.findChosenSession();
                if (session === 0) break;
                kickedGames.recordKick(session);
                break;
            }
            case CONTROL_MSG.GAME_FULL: {
                const fullWindow = new CInfoWindow();
                const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xd);   // "Info"
                infoWin = fullWindow.initInfoWindow(str, INFO_BUTTONS.OK);
                if (!infoWin.openWindow()) {
                    discardPacketInfoWindow(infoWin);
                    break;
                }
                // "You can't join game. Maximum"
                infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xe));
                // "player amount exceeded!"
                infoWin.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xf));
                // "Click OK to return to game list!"
                infoWin.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x10));
                G.app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
                break;
            }
            default:                                          // CHAT, DROP_PLAYER, TARGETED_CHAT and any other type
                break;
        }
        packet.destroy(1);
    }

    // Original: sub_418b30 at 0x418b30
    /** Polls joining: resends connect/join requests on timers, shows timeout info windows. */
    updateJoinHandshake(): void {
        const comm = G.app.getCommObject();
        const config = G.app.getConfig();
        const listComm = G.app.getListCommunication();
        const gameList: CGameList = G.app.getGameList();
        if (comm === 0) {
            pollForHostAddressOrGiveUp(this, listComm, gameList);
            return;
        }
        // a comm object: every HANDSHAKE_POLL_MS, the player info once the host gave a slot. Before that, one
        // CONTROL_MSG.JOIN_REQUEST, which nothing reads on peer-to-peer (comm.start already queued the real join),
        // until pollAttempts passes 25
        if (G.app.hasInfoWindow()) {
            return;
        }
        const now = readTickCount();
        const deadline = (this.lastPollTick + HANDSHAKE_POLL_MS) | 0;
        if ((now | 0) <= deadline) {
            return;
        }
        this.lastPollTick = readTickCount() >>> 0;
        const packet = new CPacket().initPacket();
        if (this.playerSlotId >= 1) {
            sendPlayerInfoAndPrune(this, comm, packet, config, listComm);
            return;
        }
        sendJoinRequestOrGiveUp(this, comm, packet);
    }

    // Original: sub_41f160 at 0x41f160
    /** Returns the embedded player list object. */
    getPlayerSlotList() {
        return this.playerList;
    }

    // Original: sub_417ac0 at 0x417ac0
    /** Touches the primary surface and loads screen surfaces; returns 1 on success, else 0. */
    prepareSurfaces(): 0 | 1 {
        const loaded = this.loadScreenSurfaces();
        return loaded === 0 ? 0 : 1;
    }
}

/**
 * Deletes the info window when opening it failed.
 *
 * Divergence: the original carries operator delete's leftover value (p - 4) onward as handleNetworkPacket's result;
 * the port returns nothing. No caller reads that result.
 *
 * Split from: CJoinGameScreen.handleNetworkPacket (sub_4187d7), its shared tail at 0x418b10.
 */
function discardPacketInfoWindow(infoWin: CInfoWindow) {
    infoWin.destroyInfoWindow();
    crtOperatorDelete(infoWin);
}

/**
 * Deletes the info window when opening it failed.
 *
 * Split from: CJoinGameScreen.updateJoinHandshake (sub_418b30), its shared tail at 0x418eec.
 */
function discardHandshakeInfoWindow(infoWin: CInfoWindow) {
    infoWin.destroyInfoWindow();
    crtOperatorDelete(infoWin);
}

/**
 * Sends the host a NOTICE with the player's name and the leaving text, when there is a comm object:
 * TEXT_GROUP.JOIN_GAME string textIdWithSlot and the slot id when the player has a slot, else string textIdNoSlot and
 * 0.
 *
 * A packet the comm does not take is deleted. (The leave button and the KICK_PLAYER message of handleMouseDown /
 * handleNetworkPacket.)
 *
 * Split from: CJoinGameScreen.handleMouseDown (sub_418500) and handleNetworkPacket (sub_4187d7), which each have a
 * copy.
 */
function sendLeavingNotice(screen: CJoinGameScreen, comm: GameCommunication | 0, textIdWithSlot: number,
    textIdNoSlot: number) {
    if (comm !== 0) {
        const packet = new CPacket().initPacket();
        const slotId = int16(screen.playerSlotId);             // signed 16-bit test below
        if (slotId > 0) {
            const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, textIdWithSlot);
            const playerName = G.app.getConfig().getPlayerName();
            packet.writeNoticeMessage(playerName, str as string, slotId);
        } else {
            const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, textIdNoSlot);
            const playerName = G.app.getConfig().getPlayerName();
            packet.writeNoticeMessage(playerName, str as string, 0);
        }
        if (!comm.sendPacket(packet)) {
            packet.destroy(1);
        }
    }
}

/**
 * Before there is a comm object, asks the list server for the chosen game's address (the JOIN_REQUEST datagram of step
 * 5 of the session order in CGameCommunication.ts), or opens the error window once pollAttempts has passed 5.
 *
 * Split from: CJoinGameScreen.updateJoinHandshake (sub_418b30).
 */
function pollForHostAddressOrGiveUp(screen: CJoinGameScreen, listComm: CCListCommunication | 0, gameList: CGameList) {
    // no comm object yet: ask the list server for the chosen game's address every ADDRESS_POLL_MS, and give up
    // once pollAttempts has passed 5
    if (screen.pollAttempts > 5) {
        if (G.app.hasInfoWindow()) {
            return;
        }
        const errorWindow = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x11),   // "Error"
            INFO_BUTTONS.OK);
        if (!errorWindow.openWindow()) {
            discardHandshakeInfoWindow(errorWindow);
            return;
        }
        // "Problem with list server!"
        errorWindow.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x12));
        // "Can't get game's ip address!"
        errorWindow.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x13));
        // "Click OK to return to game list"
        errorWindow.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x14));
        G.app.replaceInfoWindow(errorWindow, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
        return;
    }
    const now = readTickCount();
    const deadline = (screen.lastPollTick + ADDRESS_POLL_MS) | 0;
    if ((now | 0) <= deadline) {
        return;
    }
    screen.lastPollTick = readTickCount() >>> 0;
    if (listComm === 0) {
        return;
    }
    const session = gameList.findChosenSession();
    if (session === 0) {
        return;
    }
    const request = new CDatagram().initDatagram();
    const clientId = listComm.getClientId();
    request.buildListJoinRequest(session.getSessionId(), clientId);
    request.setPeerAddress(session.getHostAddress());
    listComm.queueOutgoingMessage(request);
    screen.pollAttempts = (screen.pollAttempts + 1) | 0;
}

/**
 * For a joiner with a slot, sends its PLAYER_INFO through the comm (on peer-to-peer, to every slot), and every 17th
 * time prunes the player list.
 *
 * Split from: CJoinGameScreen.updateJoinHandshake (sub_418b30).
 */
function sendPlayerInfoAndPrune(screen: CJoinGameScreen, comm: GameCommunication, packet: CPacket, config: CAppConfig, listComm: CCListCommunication | 0) {
    const myClientId = (listComm as CCListCommunication).getClientId();
    // the callee reads only the low word
    const readyFlag = screen.isReady;
    const inputText = screen.playerInfoTextInput.getText();
    const playerName = config.getPlayerName();
    // the callee reads only the low word of playerSlotId
    packet.writePlayerInfoMessage(screen.playerSlotId, playerName, 0, inputText as string, readyFlag, myClientId);
    if (!comm.sendPacket(packet)) {
        packet.destroy(1);
    }
    if (screen.pruneCounter > 15) {
        screen.playerList.pruneStaleItems();
        screen.pruneCounter = 0;
        return;
    }
    screen.pruneCounter = (screen.pruneCounter + 1) | 0;
}

/**
 * For a joiner without a slot yet, sends the CONTROL_MSG.JOIN_REQUEST until one was sent, and opens the error window
 * once pollAttempts has passed 25.
 *
 * Split from: CJoinGameScreen.updateJoinHandshake (sub_418b30).
 */
function sendJoinRequestOrGiveUp(screen: CJoinGameScreen, comm: GameCommunication, packet: CPacket) {
    if (screen.pollAttempts > 25) {
        if (G.app.hasInfoWindow()) {
            return;
        }
        // the packet is not deleted on this path
        const errorWindow = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x15),   // "Error"
            INFO_BUTTONS.OK);
        if (!errorWindow.openWindow()) {
            discardHandshakeInfoWindow(errorWindow);
            return;
        }
        errorWindow.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x16));   // "Can't get connection to game!"
        errorWindow.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x17));   // "Click OK to return to game list"
        G.app.replaceInfoWindow(errorWindow, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
        return;
    }
    screen.pollAttempts = (screen.pollAttempts + 1) | 0;
    if (screen.joinRequestSent === 0) {
        packet.writeJoinRequestMessage();
        if (comm.sendPacket(packet)) {
            screen.joinRequestSent = 1;
            return;
        }
    }
    packet.destroy(1);
}
