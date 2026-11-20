// The new-game screen, the host's side of the game setup: option spinners, the joined-player and map lists, the player
// info and game description inputs; announces the hosted game on the network and keeps the player list current.
// Never opens in the port: only application/netSession.ts creates it, behind the start-net screen or the list comm
// ("What stops it running", CGameCommunication.ts).
// Original: size 0x510, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import {
    CDatagram, CGameSetupPlayerList, CInfoWindow, CMapList, CONTROL_MSG, CPacket, CScrollBar, CTextWidget,
    DATAGRAM_TYPE, INFO_WINDOW_MODE, Rect
} from "./classes.ts";
import { cString, crtOperatorDelete, format, strlen } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { INFO_BUTTONS } from "./ids.ts";
import {
    clampMaxPlayersToMap, drawAlliedVictoryTick, drawButtons, drawGameSettings, drawMapRows, drawPlayerRows,
    drawReadyMarks, prunePlayersWithoutPing, updateButtonFlags, updateListScrollRanges
} from "./newGameScreen/frame.ts";
import {
    DEMO_GAME_TYPE, LIST_ROW_HEIGHT, NG_BUTTON, NG_BUTTONS, NG_LAYOUT, STARTING_MONEY_STEP
} from "./newGameScreen/layout.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import type { Surface } from "../host/display.ts";
import type {
    CAppConfig, CCListCommunication, CGameSetupPlayer, CListServerLink, GameCommunication
} from "./classes.ts";
// </imports>

// Timings, in ms. The game is re-announced to the list server ANNOUNCE_RETRY_MS after a change (of the options or
// the description), else every ANNOUNCE_PERIOD_MS; the status / join packet goes to the players every STATUS_PERIOD_MS.
const ANNOUNCE_RETRY_MS = 5000;
const ANNOUNCE_PERIOD_MS = 30000;
const STATUS_PERIOD_MS = 1000;
const KICK_PRESS_SLEEP_MS = 250;          // the pressed kick button stays on screen this long
const BUTTON_PRESS_SLEEP_MS = 500;        // the same for the start and back buttons

// CNewGameScreen has no vtable; its member functions are methods of this class (create one with new CNewGameScreen()).
export class CNewGameScreen {
    backgroundSurface: Surface | 0 = 0;           // +0x00
    buttonSurface: Surface | 0 = 0;               // +0x04
    palette = 0;                                  // +0x08 only zeroed by the constructor
    hoveredButton = 0;                            // +0x0c NG_BUTTON, -1 none
    maxPlayersSpinner = new CScrollBar();         // +0x10 CScrollBar
    gameTypeSpinner = new CScrollBar();           // +0xb0 CScrollBar
    playerListScrollBar = new CScrollBar();       // +0x150 CScrollBar
    mapListScrollBar = new CScrollBar();          // +0x1f0 CScrollBar
    playerInfoTextInput = new CTextWidget();      // +0x290 CTextWidget
    startingMoneySpinner = new CScrollBar();      // +0x2d8 CScrollBar
    alliedVictory = 0;                            // +0x378
    titleText = "";                               // +0x37c int8[256]
    localPlayerId = 0;                            // +0x47c int16
    playerEntries = new CGameSetupPlayerList();   // +0x480 CGameSetupPlayerList
    pruneCounter = 0;                             // +0x490
    registeredSessionId = 0;                      // +0x494
    registeredGameKey = 0;                        // +0x498
    mapList = new CMapList();                     // +0x49c CMapList
    isAnnounceDirty = 0;                          // +0x4ac
    canStartGame = 0;                             // +0x4b0
    hasSelectedPlayer = 0;                        // +0x4b4
    lastAnnounceTick = 0;                         // +0x4b8
    lastStatusTick = 0;                           // +0x4bc
    gameDescriptionInput = new CTextWidget();     // +0x4c0 CTextWidget
    lastDescriptionLength = 0;                    // +0x508
    isJoinRequestSent = 0;                        // +0x50c

    // Original: sub_424360 at 0x424360
    /**
     * Constructor (CNewGameScreen): builds the widgets and lists and initializes all screen fields.
     *
     * Constructs the members, then sets up the spinners and scroll bars, the player info input, the title and the
     * state fields, the game description input, and two last state fields.
     */
    initNewGameScreen(): this {
        this.maxPlayersSpinner.initScrollBar();
        this.gameTypeSpinner.initScrollBar();
        this.playerListScrollBar.initScrollBar();
        this.mapListScrollBar.initScrollBar();
        this.playerInfoTextInput.initTextWidget();
        this.startingMoneySpinner.initScrollBar();
        this.playerEntries.initSetupPlayerList();
        this.mapList.initMapList();
        this.gameDescriptionInput.initTextWidget();
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.palette = 0;
        this.initSpinnersAndScrollBars();
        this.initPlayerInfoInput();
        if (G.networkFromCommandLine !== 0) {
            const title0 = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 0);   // "Welcome to KALI game heaven!"
            this.titleText = format(title0);
        } else {
            // "Welcome to Byte Enchanters game heaven!"
            const title1 = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 1);
            this.titleText = format(title1);
        }
        this.hoveredButton = -1;
        this.pruneCounter = 0;
        this.localPlayerId = 0;
        this.registeredSessionId = -1;
        this.registeredGameKey = -1;
        this.isAnnounceDirty = 1;
        this.canStartGame = 0;
        this.hasSelectedPlayer = 0;
        this.lastAnnounceTick = -5000;                      // long ago: the first announcement and status packet
        this.lastStatusTick = -5000;                        // are due at once
        this.alliedVictory = 1;
        this.initDescriptionInput();
        this.lastDescriptionLength = 0;
        this.isJoinRequestSent = 0;
        return this;
    }

    // Original: sub_424880 at 0x424880
    /** Destructor (CNewGameScreen): clears focus and the surface fields, destroys widgets and lists. */
    destroyNewGameScreen() {
        G.app.setFocusedWidget(0);
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.gameDescriptionInput.destructTextBox();
        this.mapList.destroyMapList();
        this.playerEntries.destroySetupPlayerList();
        this.startingMoneySpinner.destructSlider();
        this.playerInfoTextInput.destructTextBox();
        this.mapListScrollBar.destructSlider();
        this.playerListScrollBar.destructSlider();
        this.gameTypeSpinner.destructSlider();
        this.maxPlayersSpinner.destructSlider();
    }

    // Original: sub_41eef0 at 0x41eef0
    /** Returns the game key, the second value of the server's GAME_REGISTERED reply (-1 until received). */
    getRegisteredGameKey() {
        return this.registeredGameKey;
    }

    // Original: sub_41ef10 at 0x41ef10
    /** Returns the session id the list server gave the hosted game (its GAME_REGISTERED reply; -1 until received). */
    getRegisteredSessionId() {
        return this.registeredSessionId;
    }

    // Original: sub_41f0e0 at 0x41f0e0
    /**
     * Returns the embedded joined-player list object.
     *
     * It is the CGameSetupPlayerList wrapper; its CList is its items.
     */
    getPlayerEntryList() {
        return this.playerEntries;
    }

    // Original: sub_41f100 at 0x41f100
    /**
     * Returns the allied-victory tick box state.
     *
     * The host's allied-victory switch: createNetworkGameWorld passes it to initMapSetupControl as the allied
     * victory mode, and the game settings message sends it to the joining players.
     */
    isAlliedVictoryChecked() {
        return this.alliedVictory;
    }

    // Original: sub_41f120 at 0x41f120
    /** Returns the starting money: the money spinner's value times STARTING_MONEY_STEP. */
    getStartingMoney() {
        const value = this.startingMoneySpinner.getValue();
        return Math.imul(value, STARTING_MONEY_STEP);
    }

    /**
     * Sets up the game type, max players and starting money spinners and the player and map list scroll bars (ranges,
     * values, rectangles and sprite source rectangles).
     *
     * Split from: CNewGameScreen.initNewGameScreen (sub_424360).
     */
    private initSpinnersAndScrollBars() {
        // an unlicensed game always uses DEMO_GAME_TYPE: its spinner is pinned at 0
        if (uint16(G.versionAndUnlicensedFlag) !== 0) {
            const spinner = this.gameTypeSpinner;
            spinner.setMaxValue(0);
            spinner.setValue(0);
        } else {
            const spinner = this.gameTypeSpinner;
            spinner.setMaxValue(4);
            const config = G.app.getConfig();
            const savedType = config.getGameType();
            spinner.setValue(savedType);
        }
        const typeSpinner = this.gameTypeSpinner;
        typeSpinner.setBarRect(NG_LAYOUT.gameTypeBar.left, NG_LAYOUT.gameTypeBar.top, NG_LAYOUT.gameTypeBar.right, NG_LAYOUT.gameTypeBar.bottom, 0);
        typeSpinner.setThumbSrcRect(140, 336, 160, 356);
        typeSpinner.setDecButtonSrcRects(100, 336, 120, 356, 20);
        typeSpinner.setIncButtonSrcRects(160, 336, 180, 356, 20);

        const playersSpin = this.maxPlayersSpinner;
        playersSpin.setMaxValue(20);
        playersSpin.setValue(20);
        playersSpin.setMinValue(2);
        playersSpin.setBarRect(NG_LAYOUT.maxPlayersBar.left, NG_LAYOUT.maxPlayersBar.top, NG_LAYOUT.maxPlayersBar.right, NG_LAYOUT.maxPlayersBar.bottom, 0);
        playersSpin.setThumbSrcRect(140, 336, 160, 356);
        playersSpin.setDecButtonSrcRects(100, 336, 120, 356, 20);
        playersSpin.setIncButtonSrcRects(160, 336, 180, 356, 20);

        const playerBar = this.playerListScrollBar;
        playerBar.setMaxValue(0);
        playerBar.setValue(0);
        playerBar.setStep(6);
        playerBar.setVertical(1);
        playerBar.setBarRect(752, 147, 772, 278, 1);
        playerBar.setThumbSrcRect(40, 336, 60, 359);
        playerBar.setDecButtonSrcRects(0, 336, 20, 360, 20);
        playerBar.setIncButtonSrcRects(60, 336, 80, 356, 20);

        const mapBar = this.mapListScrollBar;
        mapBar.setMaxValue(0);
        mapBar.setValue(0);
        mapBar.setStep(6);
        mapBar.setVertical(1);
        mapBar.setBarRect(752, 338, 772, 470, 1);
        mapBar.setThumbSrcRect(40, 336, 60, 359);
        mapBar.setDecButtonSrcRects(0, 336, 20, 360, 20);
        mapBar.setIncButtonSrcRects(60, 336, 80, 356, 20);

        const moneySpin = this.startingMoneySpinner;
        moneySpin.setMaxValue(20);
        moneySpin.setValue(4);
        moneySpin.setBarRect(NG_LAYOUT.moneyBar.left, NG_LAYOUT.moneyBar.top, NG_LAYOUT.moneyBar.right, NG_LAYOUT.moneyBar.bottom, 0);
        moneySpin.setThumbSrcRect(140, 336, 160, 356);
        moneySpin.setDecButtonSrcRects(100, 336, 120, 356, 20);
        moneySpin.setIncButtonSrcRects(160, 336, 180, 356, 20);
    }

    /**
     * Sets up the player info input (empty, focused, linked both ways to the game description input; it becomes the
     * app's focused widget).
     *
     * Split from: CNewGameScreen.initNewGameScreen (sub_424360).
     */
    private initPlayerInfoInput() {
        const infoInput = this.playerInfoTextInput;
        infoInput.configureTextBox(40, NG_LAYOUT.infoInput.left, NG_LAYOUT.infoInput.top, (NG_LAYOUT.infoInput.right - NG_LAYOUT.infoInput.left) | 0, 102,
            (NG_LAYOUT.infoInput.bottom - NG_LAYOUT.infoInput.top) | 0);
        infoInput.setScrollWhenFull(1);
        infoInput.setText("");
        infoInput.setFocused(1);
        const descInput = this.gameDescriptionInput;
        infoInput.setNextWidget(descInput);
        infoInput.setPrevWidget(descInput);
        G.app.setFocusedWidget(infoInput);
    }

    /**
     * Sets up the game description input (empty, unfocused, linked both ways to the player info input).
     *
     * Split from: CNewGameScreen.initNewGameScreen (sub_424360).
     */
    private initDescriptionInput() {
        const descEdit = this.gameDescriptionInput;
        descEdit.configureTextBox(38, 183, 491, 590, 102, 24);
        descEdit.setScrollWhenFull(0);
        descEdit.setText("");
        descEdit.setFocused(0);
        const infoEdit = this.playerInfoTextInput;
        descEdit.setNextWidget(infoEdit);
        descEdit.setPrevWidget(infoEdit);
    }

    // Original: sub_424950 at 0x424950
    /**
     * Loads the game map list then the screen bitmaps; returns 1 on success, 0 on failure.
     *
     * If the map list fails to load, logs "Game map list loading failed!".
     */
    loadMapListAndBitmaps(): 0 | 1 {
        const scanned = this.mapList.scanMapFiles();
        if (!scanned) {
            // "Game map list loading failed!"
            appendErrorLog("Game map list loading failed!", 1);
            return 0;
        }
        const loaded = this.loadScreenBitmaps();
        // 0 if the loader returned 0, else 1
        return loaded === 0 ? 0 : 1;
    }

    // Original: sub_4249a0 at 0x4249a0
    /** Clears the text of whichever of the two text inputs currently has focus. */
    clearFocusedTextInput(): void {
        if (G.app.getFocusedWidget() === this.playerInfoTextInput) {
            this.playerInfoTextInput.setText("");
        }
        if (G.app.getFocusedWidget() === this.gameDescriptionInput) {
            this.gameDescriptionInput.setText("");
        }
    }

    // Original: sub_4249e7 at 0x4249e7
    /**
     * Returns the selected map's display text or file name, or "Panic" if none is selected.
     *
     * The selected entry is the first one found walking the map list; "Panic" is a string address. wantDisplayText != 0
     * picks the display text, else the map name.
     */
    getSelectedMapName(wantDisplayText: number) {
        const maps = this.mapList;
        let entry = maps.iterateMaps(1);
        if (entry !== 0 && entry.isSelected() === 0) {
            do {
                entry = maps.iterateMaps(0);
                if (entry === 0) break;
            } while (entry.isSelected() === 0);
        }
        if (entry === 0) {
            return "Panic";
        }
        if (wantDisplayText !== 0) {
            return entry.getDisplayText();
        }
        return entry.getMapName();
    }

    // Original: sub_424a68 at 0x424a68
    /** Returns the number of entries in the player list, or 1 when it is empty. */
    getPlayerEntryCount() {
        const entries = this.playerEntries;
        // The count comes from the CList inside the CGameSetupPlayerList (its items).
        const count = entries.items.getSignedCount();
        if (count !== 0) {
            return entries.items.getSignedCount();
        }
        return 1;
    }

    // Original: sub_424aa0 at 0x424aa0
    /** Returns the max-players spinner's value. */
    getMaxPlayersValue() {
        return this.maxPlayersSpinner.getValue();
    }

    // Original: sub_424ab6 at 0x424ab6
    /**
     * Loads NewGame.bmp/NewGameB.bmp surfaces and hands the button surface to the widgets.
     *
     * Both are in Pics\: NewGame.bmp becomes backgroundSurface, NewGameB.bmp buttonSurface, which the five CScrollBar
     * widgets get. Returns 1, or 0 on failure (both load failures report "Couldn't load Pics\NewGame.bmp").
     */
    loadScreenBitmaps(): 0 | 1 {
        // "Pics\NewGame.bmp"
        let surface = loadPictureSurface("Pics\\NewGame.bmp");
        this.backgroundSurface = surface;
        if (surface !== 0) {
            // "Pics\NewGameB.bmp"
            surface = loadPictureSurface("Pics\\NewGameB.bmp");
            this.buttonSurface = surface;
            if (surface !== 0) {
                this.gameTypeSpinner.setSourceSurface(this.buttonSurface);
                this.maxPlayersSpinner.setSourceSurface(this.buttonSurface);
                this.mapListScrollBar.setSourceSurface(this.buttonSurface);
                this.playerListScrollBar.setSourceSurface(this.buttonSurface);
                this.startingMoneySpinner.setSourceSurface(this.buttonSurface);
                return 1;
            }
        }
        // "Couldn't load Pics\NewGame.bmp"
        appendErrorLog("Couldn't load Pics\\NewGame.bmp", 0);
        return 0;
    }

    // Original: sub_424c51 at 0x424c51
    /**
     * Draws background, buttons, widgets, texts and lists; deletes player entries the comm has no slot for.
     *
     * It also updates the "start"/"ready" button flags (canStartGame/hasSelectedPlayer), clamps the two scroll bars and
     * the max-players spinner, draws selected rows on a black bar and blits a marker per visible player row and the
     * tick box. The deletion comes last: it walks the player list, deleting an entry for each other player whose ping
     * is 0 (Original bug: it deletes the list's first entry, not the one without a slot; see prunePlayersWithoutPing).
     */
    drawScreen() {
        const backBuf = G.app.getBackBuffer();
        const config = G.app.getConfig();
        const comm = G.app.getCommObject();
        updateButtonFlags(this);
        updateListScrollRanges(this);
        clampMaxPlayersToMap(this, comm);
        this.gameTypeSpinner.autoRepeatPressedButton();
        this.maxPlayersSpinner.autoRepeatPressedButton();
        this.mapListScrollBar.autoRepeatPressedButton();
        this.playerListScrollBar.autoRepeatPressedButton();
        this.startingMoneySpinner.autoRepeatPressedButton();
        const srcRect = new Rect();
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 800;
        srcRect.bottom = 600;
        if (backBuf === 0) {
            return;
        }
        if (this.backgroundSurface === 0) {
            return;
        }
        if (this.buttonSurface === 0) {
            return;
        }
        backBuf.drawSurface(this.backgroundSurface, srcRect, 0, 0);
        drawButtons(this, backBuf, srcRect);
        const typeSpinner = this.gameTypeSpinner;
        typeSpinner.draw();
        this.maxPlayersSpinner.draw();
        this.playerInfoTextInput.draw();
        this.gameDescriptionInput.draw();
        this.mapListScrollBar.draw();
        this.playerListScrollBar.draw();
        this.startingMoneySpinner.draw();
        drawGameSettings(this, config, typeSpinner);
        drawPlayerRows(this, backBuf, comm);
        drawMapRows(this, backBuf);
        drawReadyMarks(this, backBuf, srcRect);
        drawAlliedVictoryTick(this, backBuf, srcRect);
        prunePlayersWithoutPing(this, comm);
    }

    // Original: sub_425983 at 0x425983
    /**
     * Handles a click at (x, y); returns the pressed button index + 1 or 0.
     *
     * x and y are used as unsigned 16-bit values; compares against the int32 tables are signed.
     * Returns 0, or (button index + 1) for the buttons 1 and 2 of the 3-entry button RECT table.
     *
     * The result is a NEW_GAME_RESULT (application/menuScreens.ts, which acts on it).
     */
    handleMouseDown(x: number, y: number) {
        const clickY = uint16(y);
        const comm = G.app.getCommObject();
        const primary = G.app.getPrimarySurface();
        const xPos = uint16(x);
        if (this.gameTypeSpinner.handleMouseDown(xPos, clickY) !== 0) {
            return 0;
        }
        if (this.maxPlayersSpinner.handleMouseDown(xPos, clickY) !== 0) {
            return 0;
        }
        if (this.mapListScrollBar.handleMouseDown(xPos, clickY) !== 0) {
            return 0;
        }
        if (this.playerListScrollBar.handleMouseDown(xPos, clickY) !== 0) {
            return 0;
        }
        if (this.startingMoneySpinner.handleMouseDown(xPos, clickY) !== 0) {
            return 0;
        }
        if (this.playerInfoTextInput.containsPoint(xPos, clickY)) {
            focusTextInput(this.playerInfoTextInput);
            return 0;
        }
        if (this.gameDescriptionInput.containsPoint(xPos, clickY)) {
            focusTextInput(this.gameDescriptionInput);
            return 0;
        }
        let index = 0;
        for (;;) {
            const btn = NG_BUTTONS[index];
            if (btn.left <= xPos && uint16(x) <= btn.right && clickY >= btn.top && clickY <= btn.bottom) {
                return pressSetupButton(this, index, comm, primary);
            }
            index = index + 1;
            if (index >= 3) break;
        }
        const clickX = uint16(x);
        if (clickX >= NG_LAYOUT.mapList.left && clickX <= NG_LAYOUT.mapList.right && clickY >= NG_LAYOUT.mapList.top && clickY <= NG_LAYOUT.mapList.bottom) {
            return selectMapRow(this, clickY);
        }
        if (clickX >= NG_LAYOUT.playerList.left && clickX <= NG_LAYOUT.playerList.right && clickY >= NG_LAYOUT.playerList.top && clickY <= NG_LAYOUT.playerList.bottom) {
            return selectPlayerRow(this, clickY);
        }
        if (clickX < NG_LAYOUT.alliedVictoryBox.left || clickX > NG_LAYOUT.alliedVictoryBox.right) {
            return 0;
        }
        if (clickY < NG_LAYOUT.alliedVictoryBox.top || clickY > NG_LAYOUT.alliedVictoryBox.bottom) {
            return 0;
        }
        this.alliedVictory = (1 - this.alliedVictory) | 0;
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        return 0;
    }

    // Original: sub_4260b8 at 0x4260b8
    /**
     * Marks the announcement dirty and forwards a mouse-up at (x, y) to the five widgets.
     *
     * Only the low 16 bits of x and y are used.
     */
    handleMouseUp(x: number, y: number) {
        const px = uint16(x);
        const py = uint16(y);
        this.isAnnounceDirty = 1;
        this.gameTypeSpinner.dragThumb(px, py, 1);
        this.maxPlayersSpinner.dragThumb(px, py, 1);
        this.mapListScrollBar.dragThumb(px, py, 1);
        this.playerListScrollBar.dragThumb(px, py, 1);
        this.startingMoneySpinner.dragThumb(px, py, 1);
    }

    // Original: sub_426150 at 0x426150
    /**
     * Updates the hovered button (with sound) and forwards the mouse move to the widgets.
     *
     * Only the low 16 bits of x and y are used. Hit-tests the point against the three button rectangles
     * (left, top, right, bottom per 16-byte entry): entry 0 counts only when hasSelectedPlayer != 0, entry 1 only when
     * canStartGame != 0, entry 2 always; the last hit index (or -1) becomes hoveredButton, with OverButton.wav when it
     * is a hit that differs from the old one. Then forwards the point with flag 0 to the five widgets.
     */
    handleMouseMove(x: number, y: number) {
        const px = uint16(x);
        const py = uint16(y);
        let hit = -1;
        let i = 0;
        do {
            const btn = NG_BUTTONS[i];
            if (btn.left <= px && px <= btn.right && py >= btn.top && py <= btn.bottom) {
                if (i === NG_BUTTON.KICK) {
                    if (this.hasSelectedPlayer !== 0) {
                        hit = i;
                    }
                } else if (i === NG_BUTTON.START) {
                    if (this.canStartGame !== 0) {
                        hit = i;
                    }
                } else {
                    hit = i;
                }
            }
            i = i + 1;
        } while (i < 3);
        if (hit !== -1 && this.hoveredButton !== hit) {
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
        this.hoveredButton = hit;
        this.gameTypeSpinner.dragThumb(px, py, 0);
        this.maxPlayersSpinner.dragThumb(px, py, 0);
        this.mapListScrollBar.dragThumb(px, py, 0);
        this.playerListScrollBar.dragThumb(px, py, 0);
        this.startingMoneySpinner.dragThumb(px, py, 0);
    }

    // Original: sub_426280 at 0x426280
    /**
     * Handles a control packet: PLAYER_ID sets localPlayerId, NOTICE / PLAYER_INFO go to the player list.
     *
     * Network message handler. PLAYER_ID → reads localPlayerId from the message, then the message is deleted.
     * NOTICE / PLAYER_INFO → the message is handed to the player list (not deleted). Other types → the message is
     * deleted.
     */
    handleControlMessage(message: CPacket): void {
        const messageType = message.getControlMessageType();
        if (messageType === CONTROL_MSG.PLAYER_ID) {
            const playerId = message.readPlayerIdMessage();
            if (playerId !== null) {
                this.localPlayerId = playerId;
            }
        } else if (messageType === CONTROL_MSG.NOTICE || messageType === CONTROL_MSG.PLAYER_INFO) {
            this.playerEntries.applyPlayerPacket(message);
            return;
        }
        message.destroy(1);
    }

    // Original: sub_426325 at 0x426325
    /**
     * Periodically re-announces the game, sends status/join packets and refreshes the title.
     *
     * Without a server reply and G.networkFromCommandLine == 0: unless an info window is already open, opens a
     * CInfoWindow (TEXT_GROUP.NEW_GAME strings 7, 8 and 9) and returns. Otherwise: re-sends the game announcement
     * packet (CDatagram) when the description text changed and 5 s passed, or every 30 s; once per second sends a
     * CPacket (status / join request, pruning the player list after 16 sends); then copies the session description of
     * the game list entry whose session id equals registeredSessionId into titleText.
     */
    updateNetworkAnnouncements(): void {
        const comm = G.app.getCommObject();
        const config = G.app.getConfig();
        const listServerLink = G.app.getListServerLink();
        const listComm = G.app.getListCommunication();
        const announceConfig = G.app.getConfig();  // a second getConfig() call (kept: the original makes it)
        if (!G.app.isListServerConnected() && G.networkFromCommandLine === 0) {
            showListServerLostWindow();
            return;
        }

        announceGameIfDue(this, listServerLink, listComm, announceConfig);
        if ((readTickCount() | 0) <= ((this.lastStatusTick + STATUS_PERIOD_MS) | 0)) {
            return;
        }
        this.lastStatusTick = readTickCount() | 0;
        sendSetupStatusPackets(this, comm, config, listComm);
        refreshTitleFromGameList(this);
    }

    // Original: sub_4262e0 at 0x4262e0
    /**
     * Reads a GAME_REGISTERED message into the screen's fields, then deletes the message.
     *
     * Network message handler (list server). A GAME_REGISTERED message → reads registeredSessionId and
     * registeredGameKey from it (the game list knows the hosted game by this session id, see refreshTitleFromGameList).
     * The message is always deleted.
     */
    handleRegistrationMessage(message: CDatagram): void {
        if (message.getMessageType() === DATAGRAM_TYPE.GAME_REGISTERED) {
            const registration = message.readGameRegistered();
            if (registration !== null) {
                this.registeredSessionId = registration.sessionId;
                this.registeredGameKey = registration.gameKey;
            }
        }
        message.destroy(1);
    }
}

/**
 * Gives a text input the keyboard focus, taking it from the focused widget, with the click sound.
 *
 * Split from: CNewGameScreen.handleMouseDown (sub_425983), for both text inputs.
 */
function focusTextInput(input: CTextWidget) {
    const focused = G.app.getFocusedWidget();
    if (focused !== 0) {
        focused.setFocused(0);
    }
    G.app.setFocusedWidget(input);
    input.setFocused(1);
    G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
}

/**
 * Sends a KICK_PLAYER packet for the player entry; a packet the comm does not take is deleted.
 *
 * Split from: CNewGameScreen.handleMouseDown (sub_425983), by way of kickSelectedPlayers and kickOthersAndCancelGame.
 */
function sendKick(comm: GameCommunication | 0, item: CGameSetupPlayer) {
    const packet = new CPacket().initPacket();
    const playerId = item.getPlayerId();
    packet.writeKickPlayerMessage(playerId);
    if (!(comm as GameCommunication).sendPacket(packet)) {
        packet.destroy(1);
    }
}

/**
 * Opens the error window when the list server connection is lost (no connection, and not started from the command
 * line), unless a window is open already.
 *
 * Split from: CNewGameScreen.updateNetworkAnnouncements (sub_426325).
 */
function showListServerLostWindow() {
    if (G.app.hasInfoWindow()) {
        return;
    }
    const newWindow = new CInfoWindow();             // new memory is zero-filled
    const msgText = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 7);   // "Error!"
    const infoWin = newWindow.initInfoWindow(msgText, INFO_BUTTONS.OK);
    if (!infoWin.openWindow()) {
        infoWin.destroyInfoWindow();
        crtOperatorDelete(infoWin);
        return;
    }
    infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.NEW_GAME, 8));   // "Game list server doesn't answer!"
    infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.NEW_GAME, 9));   // "Click OK to return to game list"
    G.app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
    G.app.setFocusedWidget(0);
}

/**
 * Re-announces the hosted game through the list server link (GAME_ANNOUNCE, answered by GAME_REGISTERED):
 * ANNOUNCE_RETRY_MS after the last announce when marked dirty (the description, the map or any mouse-up), else every
 * ANNOUNCE_PERIOD_MS.
 *
 * Split from: CNewGameScreen.updateNetworkAnnouncements (sub_426325).
 */
function announceGameIfDue(screen: CNewGameScreen, listServerLink: CListServerLink, listComm: CCListCommunication | 0, announceConfig: CAppConfig) {
    const descInput = screen.gameDescriptionInput;
    if (strlen(descInput.getText()) !== screen.lastDescriptionLength) {
        screen.isAnnounceDirty = 1;
        screen.lastDescriptionLength = strlen(descInput.getText()) | 0;
    }
    if ((screen.isAnnounceDirty !== 0 && (readTickCount() | 0) > ((screen.lastAnnounceTick + ANNOUNCE_RETRY_MS) | 0)) ||
        (readTickCount() | 0) > ((screen.lastAnnounceTick + ANNOUNCE_PERIOD_MS) | 0)) {
        const announce = new CDatagram().initDatagram(); // new memory is zero-filled
        writeGameAnnounce(screen, announce, announceConfig, listComm);
        listServerLink.enqueuePacket(announce);
        screen.lastAnnounceTick = readTickCount() | 0;
        screen.isAnnounceDirty = 0;
    }
}

/**
 * Fills the GAME_ANNOUNCE message.
 *
 * The original writes this three times, by case: an unlicensed game announces DEMO_GAME_TYPE; the others take the
 * config's game type, and a server comm's message also carries the game server's address. Each case makes its calls in
 * this order: each argument list is evaluated last argument first, as the original pushes it.
 *
 * Split from: CNewGameScreen.updateNetworkAnnouncements (sub_426325), by way of announceGameIfDue.
 */
function writeGameAnnounce(screen: CNewGameScreen, announce: CDatagram, announceConfig: CAppConfig, listComm: CCListCommunication | 0) {
    const isUnlicensed = uint16(G.versionAndUnlicensedFlag) !== 0;
    const withHost = !isUnlicensed && G.app.shouldUseServerComm() !== 0;
    const serverPort = withHost ? announceConfig.getServerPort() : 0;
    const hostAddress = withHost ? announceConfig.getHostAddress() : "";
    const description = screen.gameDescriptionInput.getText();
    const mapName = screen.getSelectedMapName(0);
    const gameType = isUnlicensed ? DEMO_GAME_TYPE : announceConfig.getGameType();
    const locationName = announceConfig.getLocationName();
    const maxPlayers = screen.getMaxPlayersValue();
    const playerCount = screen.getPlayerEntryCount();
    const playerName = announceConfig.getPlayerName();
    const gameKey = screen.registeredGameKey;
    const sessionId = screen.registeredSessionId;
    const clientId = (listComm as CCListCommunication).getClientId();
    if (withHost) {
        announce.buildGameAnnounceWithHost(clientId, sessionId, gameKey, playerName, playerCount, maxPlayers, locationName, gameType, mapName, description as string, hostAddress, serverPort);
    } else {
        announce.buildGameAnnounce(clientId, sessionId, gameKey, playerName, playerCount, maxPlayers, locationName, gameType, mapName, description as string);
    }
}

/**
 * Sends the once-a-second packets to the players: before the host has its slot, the CONTROL_MSG.JOIN_REQUEST; then its
 * PLAYER_INFO and the GAME_SETTINGS, and every 17th time a prune of the player entries.
 *
 * Split from: CNewGameScreen.updateNetworkAnnouncements (sub_426325).
 */
function sendSetupStatusPackets(screen: CNewGameScreen, comm: GameCommunication | 0, config: CAppConfig, listComm: CCListCommunication | 0) {
    const statusPacket = new CPacket().initPacket();  // new memory is zero-filled
    if (screen.localPlayerId < 1) {
        // no slot yet: the CONTROL_MSG.JOIN_REQUEST (nobody reads it), until one was sent; a packet not sent is deleted
        let sent = false;
        if (screen.isJoinRequestSent === 0) {
            statusPacket.writeJoinRequestMessage();
            if ((comm as GameCommunication).sendPacket(statusPacket)) {
                screen.isJoinRequestSent = 1;
                sent = true;
            }
        }
        if (!sent) {
            statusPacket.destroy(1);
        }
    } else {
        const clientId = (listComm as CCListCommunication).getClientId();
        const infoText = screen.playerInfoTextInput.getText();
        const playerName = config.getPlayerName();
        // the callee reads only the low word, so the int16 field is passed.
        statusPacket.writePlayerInfoMessage(screen.localPlayerId, playerName, 0, infoText as string, 1, clientId);
        if (!(comm as GameCommunication).sendPacket(statusPacket)) {
            statusPacket.destroy(1);
        }
        const settingsPacket = new CPacket().initPacket();  // new memory is zero-filled
        // An unlicensed game sends DEMO_GAME_TYPE. (The original tests the flag first; the calls before it here do not
        // change it.)
        const alliedVictory = screen.alliedVictory;
        const startingMoney = Math.imul(screen.startingMoneySpinner.getValue(), STARTING_MONEY_STEP);
        const description = screen.gameDescriptionInput.getText();
        const mapName = screen.getSelectedMapName(1);
        const maxPlayers = screen.maxPlayersSpinner.getValue();
        const gameType = uint16(G.versionAndUnlicensedFlag) !== 0 ? DEMO_GAME_TYPE : screen.gameTypeSpinner.getValue();
        settingsPacket.writeGameSettingsMessage(gameType, maxPlayers, mapName, description as string, startingMoney, alliedVictory);
        if (!(comm as GameCommunication).sendPacket(settingsPacket)) {
            settingsPacket.destroy(1);
        }
        if (screen.pruneCounter > 15) {
            screen.playerEntries.pruneStaleItems();
            screen.pruneCounter = 0;
        } else {
            screen.pruneCounter = (screen.pruneCounter + 1) | 0;
        }
    }
}

/**
 * Makes the screen's title follow the description the game list holds for the registered session.
 *
 * Split from: CNewGameScreen.updateNetworkAnnouncements (sub_426325).
 */
function refreshTitleFromGameList(screen: CNewGameScreen) {
    const gameList = G.app.getGameList();   // (the original tests it for NULL: never, it is a CApp member)
    let session = gameList.getFirstOrNextItem(1);
    if (session === 0) {
        return;
    }
    while (session !== 0) {
        if (session.getSessionId() === screen.registeredSessionId) {
            screen.titleText = cString(session.getSessionDescription());
        }
        session = gameList.getFirstOrNextItem(0);
    }
}

/**
 * Handles a click on one of the three buttons (NG_BUTTON): the start and kick buttons only when enabled.
 *
 * Kick stays on this screen; start and back return their button's number, which the caller acts on.
 *
 * Split from: CNewGameScreen.handleMouseDown (sub_425983).
 */
function pressSetupButton(screen: CNewGameScreen, index: number, comm: GameCommunication | 0, primary: Surface): number {
    if (index === NG_BUTTON.START && screen.canStartGame === 0) {
        return 0;
    }
    if (index === NG_BUTTON.KICK && screen.hasSelectedPlayer === 0) {
        return 0;
    }
    G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
    const srcRect = new Rect();
    if (index <= NG_BUTTON.KICK) {
        kickSelectedPlayers(screen, comm);
        drawPressedButton(screen, primary, srcRect, index);
        screen.hoveredButton = -1;
        Sleep(KICK_PRESS_SLEEP_MS);
        return 0;
    }
    G.app.setFocusedWidget(0);
    if (index === NG_BUTTON.BACK) {
        kickOthersAndCancelGame(screen, comm);
    }
    drawPressedButton(screen, primary, srcRect, index);
    Sleep(BUTTON_PRESS_SLEEP_MS);
    return index + 1;
}

/**
 * The kick button: deselects every selected player entry and sends it a KICK_PLAYER.
 *
 * Split from: CNewGameScreen.handleMouseDown (sub_425983), by way of pressSetupButton.
 */
function kickSelectedPlayers(screen: CNewGameScreen, comm: GameCommunication | 0) {
    const entryList = screen.playerEntries;
    let item = entryList.getFirstOrNextItem(1);
    while (item !== 0) {
        if (item.isSelected() !== 0) {
            item.setSelected(0);
            sendKick(comm, item);
        }
        item = entryList.getFirstOrNextItem(0);
    }
}

/**
 * The back button: sends every other player a KICK_PLAYER, and everyone the NOTICE that this game will not start.
 *
 * Split from: CNewGameScreen.handleMouseDown (sub_425983), by way of pressSetupButton.
 */
function kickOthersAndCancelGame(screen: CNewGameScreen, comm: GameCommunication | 0) {
    const entryList = screen.playerEntries;
    let item = entryList.getFirstOrNextItem(1);
    while (item !== 0) {
        if (item.getPlayerId() !== screen.localPlayerId) {
            sendKick(comm, item);
        }
        item = entryList.getFirstOrNextItem(0);
    }
    const notice = new CPacket().initPacket();
    const noticeText = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 6);   // "I don't create game!"
    const playerName = G.app.getConfig().getPlayerName();
    notice.writeNoticeMessage(playerName, noticeText as string, 0);
    if (!(comm as GameCommunication).sendPacket(notice)) {
        notice.destroy(1);
    }
}

/**
 * Draws the button's pressed sprite straight to the screen.
 *
 * Split from: CNewGameScreen.handleMouseDown (sub_425983), by way of pressSetupButton.
 */
function drawPressedButton(screen: CNewGameScreen, primary: Surface, srcRect: Rect, index: number) {
    const pressedSrc = NG_BUTTONS[index].pressedSrc;
    srcRect.left = pressedSrc.left;
    srcRect.top = pressedSrc.top;
    srcRect.right = pressedSrc.right;
    srcRect.bottom = pressedSrc.bottom;
    primary.drawSurface(screen.buttonSurface, srcRect, NG_BUTTONS[index].left, NG_BUTTONS[index].top);
}

/**
 * Handles a click in the map list: selects that row's map and deselects the others.
 *
 * A newly selected map marks the announce dirty and sets the max-players spinner's maximum and value to its player
 * count.
 *
 * Split from: CNewGameScreen.handleMouseDown (sub_425983).
 */
function selectMapRow(screen: CNewGameScreen, clickY: number): number {
    const scrollPos = screen.mapListScrollBar.getValue();
    const index = (scrollPos + ((((clickY - NG_LAYOUT.mapList.top) | 0) / LIST_ROW_HEIGHT) | 0)) | 0;
    const maps = screen.mapList;
    if ((maps.getMapCount() | 0) <= index) {
        return 0;
    }
    let mapIndex = 0;
    let item = maps.iterateMaps(1);
    if (item === 0) {
        return 0;
    }
    const spinner = screen.maxPlayersSpinner;
    for (;;) {
        if (index === mapIndex) {
            if (item.isSelected() === 0) {
                G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
                screen.isAnnounceDirty = 1;
                item.setSelected(1);
                const mapPlayers = item.getMapPlayerCount();
                spinner.setMaxValue(mapPlayers);
                const maxVal = spinner.getMaxValue();
                spinner.setValue(maxVal);
            }
        } else {
            item.setSelected(0);
        }
        mapIndex = (mapIndex + 1) | 0;
        item = maps.iterateMaps(0);
        if (item === 0) {
            return 0;
        }
    }
}

/**
 * Handles a click in the player list: toggles that row's selection (for the kick button) and deselects the others.
 *
 * Rows skip this player's own entry.
 *
 * Split from: CNewGameScreen.handleMouseDown (sub_425983).
 */
function selectPlayerRow(screen: CNewGameScreen, clickY: number): number {
    const scrollPos = screen.playerListScrollBar.getValue();
    const index = (scrollPos + ((((clickY - NG_LAYOUT.playerList.top) | 0) / LIST_ROW_HEIGHT) | 0)) | 0;
    const entryList = screen.playerEntries;
    if (((entryList.items.getSignedCount() - 1) | 0) <= index) {
        return 0;
    }
    let rowIndex = 0;
    let item = entryList.getFirstOrNextItem(1);
    if (item === 0) {
        return 0;
    }
    for (;;) {
        if (item.getPlayerId() !== screen.localPlayerId) {
            if (index === rowIndex) {
                G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
                if (item.isSelected() !== 0) {
                    item.setSelected(0);
                } else {
                    item.setSelected(1);
                }
            } else {
                item.setSelected(0);
            }
            rowIndex = (rowIndex + 1) | 0;
        }
        item = entryList.getFirstOrNextItem(0);
        if (item === 0) {
            return 0;
        }
    }
}
