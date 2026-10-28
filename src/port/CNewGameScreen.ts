// The new-game (host lobby) screen: option spinners, the joined-player and map lists, the player info and
// game description inputs; announces the hosted game on the network and keeps the player list current.
// Original: size 0x510, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { fillRect } from "../host/draw.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cbyte, uint16, ult } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { CDatagram, CInfoWindow, CONFIG_FILE_PATH, CONTROL_MSG, CPacket, DATAGRAM_TYPE, INFO_WINDOW_MODE, Rect } from "./classes.ts";
import { cString, crtOperatorDelete, format, strlen } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { drawShadowedTextAligned, formatNumberWithSpaces } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import type { Surface } from "../host/display.ts";
import type { CCListCommunication, CGameSetupPlayerList, CMapList, CScrollBar, CTextWidget, GameCommunication } from "./classes.ts";
// </imports>

// Text style arguments of drawShadowedTextAligned: the font index (CApp.getFont), plus ALIGN_CENTER to centre the
// text on x, and the colour index of its table.
// TODO(r13): move to P5's text style module (FONT, ALIGN_CENTER, ALIGNED_TEXT_COLOR).
const FONT = { ARIAL14: 0, ARIAL16: 1, ARIAL24_BOLD: 2, ARIAL16_BOLD: 3, ARIAL28_BOLD: 4 } as const;
const ALIGN_CENTER = 100;
const ALIGNED_TEXT_COLOR = { GREEN: 0, RED: 1, YELLOW: 2, BLUE: 3, BROWN: 4, BROWN_NO_SHADOW: 5 } as const;

// The three buttons (RECT table at 0x480c4c; inclusive hit-test bounds, picture blitted at left, top) with their
// source rectangles in the buttons picture: hoverSrc / pressedSrc (table at 0x480cec, 2 RECTs per button).
const NG_BUTTONS = [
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

// Source rectangles of buttons 0 and 1 drawn while the button is usable and not hovered (RECT[2] at 0x480d4c).
const NG_BUTTON_ENABLED_SRC = [
    { left: 0, top: 252, right: 200, bottom: 294 },
    { left: 0, top: 294, right: 200, bottom: 336 },
];

// Other new-game screen rectangles (same table, inclusive hit-test bounds).
const NG_LAYOUT = {
    nameColumn: { left: 74, top: 115, right: 298, bottom: 143 },     // player names; pings at right + 3
    mapList: { left: 409, top: 341, right: 749, bottom: 461 },       // 15-pixel rows
    maxPlayersBar: { left: 25, top: 382, right: 315, bottom: 402 },
    infoInput: { left: 406, top: 115, right: 764, bottom: 143 },     // also the info-text column of the player list
    playerList: { left: 37, top: 150, right: 749, bottom: 270 },     // 15-pixel rows; ready marks at left + 0xc
    optionBar: { left: 25, top: 325, right: 155, bottom: 345 },
    readyMarkSrc: { left: 179, top: 358, right: 187, bottom: 373 },  // source rect in the buttons picture
    moneyBar: { left: 174, top: 415, right: 281, bottom: 435 },
    alliedVictoryBox: { left: 28, top: 447, right: 50, bottom: 470 }, // the allied-victory tick box; tick drawn at left + 4
};

// The starting money is the money spinner's value times this.
const STARTING_MONEY_STEP = 50000;

// Timings, in ms. The game is re-announced to the list server ANNOUNCE_RETRY_MS after a change (of the options or
// the description), else every ANNOUNCE_PERIOD_MS; the status / join packet goes to the players every STATUS_PERIOD_MS.
const ANNOUNCE_RETRY_MS = 5000;
const ANNOUNCE_PERIOD_MS = 30000;
const STATUS_PERIOD_MS = 1000;
// A player whose ping is at most PING_GOOD_MS is drawn in colour 0, at most PING_FAIR_MS in colour 2, else 1.
const PING_GOOD_MS = 1000;
const PING_FAIR_MS = 1500;
const KICK_PRESS_SLEEP_MS = 250;          // the pressed kick button stays on screen this long
const BUTTON_PRESS_SLEEP_MS = 500;        // the same for the start and back buttons

// CNewGameScreen has no vtable; its member functions are methods of this class (create one with new CNewGameScreen()).
export class CNewGameScreen {
    // Fields in layout order (runtime/layouts.ts "CNewGameScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;
    declare maxPlayersSpinner: CScrollBar;
    declare newGameOptionSpinner: CScrollBar;
    declare playerListScrollBar: CScrollBar;
    declare mapListScrollBar: CScrollBar;
    declare playerInfoTextInput: CTextWidget;
    declare startingMoneySpinner: CScrollBar;
    declare alliedVictory: number;
    declare titleText: string;
    declare localPlayerId: number;
    declare playerEntries: CGameSetupPlayerList;
    declare pruneCounter: number;
    declare registeredPeerId: number;
    declare registeredGameKey: number;
    declare mapList: CMapList;
    declare isAnnounceDirty: number;
    declare canStartGame: number;
    declare hasSelectedPlayer: number;
    declare lastAnnounceTick: number;
    declare lastStatusTick: number;
    declare gameDescriptionInput: CTextWidget;
    declare lastDescriptionLength: number;
    declare isJoinRequestSent: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_41eef0 at 0x41eef0
    /** Returns the game key, the second value of the server's GAME_REGISTERED reply (-1 until received). */
    getRegisteredGameKey() {
      return this.registeredGameKey;
    }

    // Original: sub_41ef10 at 0x41ef10
    /** Returns the peer id of the server's GAME_REGISTERED reply (-1 until received). */
    getRegisteredPeerId() {
      return this.registeredPeerId;
    }

    // Original: sub_41f0e0 at 0x41f0e0
    // Returns the embedded CGameSetupPlayerList (the wrapper object; its CList is its items).
    /** Returns the embedded joined-player list object. */
    getPlayerEntryList() {
      return this.playerEntries;
    }

    // Original: sub_41f100 at 0x41f100
    // The host's allied-victory switch: createNetworkGameWorld passes it to initMapSetupControl as the allied
    // victory mode, and the game settings message sends it to the joining players.
    /** Returns the allied-victory tick box state. */
    isAlliedVictoryChecked() {
      return this.alliedVictory;
    }

    // Original: sub_41f120 at 0x41f120
    /** Returns the starting money: the money spinner's value times STARTING_MONEY_STEP. */
    getStartingMoney() {
      const value = this.startingMoneySpinner.getValue();
      return Math.imul(value, STARTING_MONEY_STEP);
    }

    // Original: sub_424360 at 0x424360
    // Returns this.
    /** Constructor: builds the widgets and lists and initializes all screen fields. */
    initNewGameScreen(): this {
      this.maxPlayersSpinner.initScrollBar();
      this.newGameOptionSpinner.initScrollBar();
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
      if (uint16(G.versionAndUnlicensedFlag) !== 0) {
        const optSpinOff = this.newGameOptionSpinner;
        optSpinOff.setMaxValue(0);
        optSpinOff.setValue(0);
      } else {
        const optSpinOn = this.newGameOptionSpinner;
        optSpinOn.setMaxValue(4);
        const config = G.app.getConfig();
        const option = config.getNewGameOption();
        optSpinOn.setValue(option);
      }
      const optSpin = this.newGameOptionSpinner;
      optSpin.setBarRect(NG_LAYOUT.optionBar.left, NG_LAYOUT.optionBar.top, NG_LAYOUT.optionBar.right, NG_LAYOUT.optionBar.bottom, 0);
      optSpin.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      optSpin.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      optSpin.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

      const playersSpin = this.maxPlayersSpinner;
      playersSpin.setMaxValue(0x14);
      playersSpin.setValue(0x14);
      playersSpin.setMinValue(2);
      playersSpin.setBarRect(NG_LAYOUT.maxPlayersBar.left, NG_LAYOUT.maxPlayersBar.top, NG_LAYOUT.maxPlayersBar.right, NG_LAYOUT.maxPlayersBar.bottom, 0);
      playersSpin.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      playersSpin.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      playersSpin.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

      const playerBar = this.playerListScrollBar;
      playerBar.setMaxValue(0);
      playerBar.setValue(0);
      playerBar.setStep(6);
      playerBar.setVertical(1);
      playerBar.setBarRect(0x2f0, 0x93, 0x304, 0x116, 1);
      playerBar.setThumbSrcRect(0x28, 0x150, 0x3c, 0x167);
      playerBar.setDecButtonSrcRects(0, 0x150, 0x14, 0x168, 0x14);
      playerBar.setIncButtonSrcRects(0x3c, 0x150, 0x50, 0x164, 0x14);

      const mapBar = this.mapListScrollBar;
      mapBar.setMaxValue(0);
      mapBar.setValue(0);
      mapBar.setStep(6);
      mapBar.setVertical(1);
      mapBar.setBarRect(0x2f0, 0x152, 0x304, 0x1d6, 1);
      mapBar.setThumbSrcRect(0x28, 0x150, 0x3c, 0x167);
      mapBar.setDecButtonSrcRects(0, 0x150, 0x14, 0x168, 0x14);
      mapBar.setIncButtonSrcRects(0x3c, 0x150, 0x50, 0x164, 0x14);

      const moneySpin = this.startingMoneySpinner;
      moneySpin.setMaxValue(0x14);
      moneySpin.setValue(4);
      moneySpin.setBarRect(NG_LAYOUT.moneyBar.left, NG_LAYOUT.moneyBar.top, NG_LAYOUT.moneyBar.right, NG_LAYOUT.moneyBar.bottom, 0);
      moneySpin.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      moneySpin.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      moneySpin.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

      const infoInput = this.playerInfoTextInput;
      infoInput.configureTextBox(0x28, NG_LAYOUT.infoInput.left, NG_LAYOUT.infoInput.top, (NG_LAYOUT.infoInput.right - NG_LAYOUT.infoInput.left) | 0, 0x66,
        (NG_LAYOUT.infoInput.bottom - NG_LAYOUT.infoInput.top) | 0);
      infoInput.setScrollWhenFull(1);
      infoInput.setText("");
      infoInput.setFocused(1);
      const descInput = this.gameDescriptionInput;
      infoInput.setNextWidget(descInput);
      infoInput.setPrevWidget(descInput);
      G.app.setFocusedWidget(infoInput);
      if (G.networkFromCommandLine !== 0) {
        const title0 = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 0);   // "Welcome to KALI game heaven!"
        this.titleText = format(title0);
      } else {
        const title1 = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 1);   // "Welcome to Byte Enchanters game heaven!"
        this.titleText = format(title1);
      }
      this.hoveredButton = -1;
      this.pruneCounter = 0;
      this.localPlayerId = 0;
      this.registeredPeerId = -1;
      this.registeredGameKey = -1;
      this.isAnnounceDirty = 1;
      this.canStartGame = 0;
      this.hasSelectedPlayer = 0;
      this.lastAnnounceTick = -5000;                      // long ago: the first announcement and status packet
      this.lastStatusTick = -5000;                        // are due at once
      this.alliedVictory = 1;
      const descEdit = this.gameDescriptionInput;
      descEdit.configureTextBox(0x26, 0xb7, 0x1eb, 0x24e, 0x66, 0x18);
      descEdit.setScrollWhenFull(0);
      descEdit.setText("");
      descEdit.setFocused(0);
      const infoEdit = this.playerInfoTextInput;
      descEdit.setNextWidget(infoEdit);
      descEdit.setPrevWidget(infoEdit);
      this.lastDescriptionLength = 0;
      this.isJoinRequestSent = 0;
      return this;
    }

    // Original: sub_424880 at 0x424880
    // Returns the result of the last scroll bar's destructor.
    /** Destructor: clears focus and the surface fields, destroys widgets and lists. */
    destroyNewGameScreen() {
      G.app.setFocusedWidget(0);
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.gameDescriptionInput.destructTextBox();
      this.mapList.clearMaps();
      this.playerEntries.destroySetupPlayerList();
      this.startingMoneySpinner.destructSlider();
      this.playerInfoTextInput.destructTextBox();
      this.mapListScrollBar.destructSlider();
      this.playerListScrollBar.destructSlider();
      this.newGameOptionSpinner.destructSlider();
      return this.maxPlayersSpinner.destructSlider();
    }

    // Original: sub_424950 at 0x424950
    // If the map list fails to load, logs "Game map list loading failed!".
    /** Loads the game map list then the screen bitmaps; returns 1 on success, 0 on failure. */
    loadMapListAndBitmaps() {
      const scanned = this.mapList.scanMapFiles();
      if (scanned === 0) {
        // "Game map list loading failed!"
        appendErrorLog("Game map list loading failed!", 1);
        return 0;
      }
      const loaded = this.loadScreenBitmaps();
      // 0 if the loader returned 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_4249a0 at 0x4249a0
    // Returns the last getFocusedWidget() result, or setText()'s result when the description input is cleared.
    /** Clears the text of whichever of the two text inputs currently has focus. */
    clearFocusedTextInput() {
      let focused: any = G.app.getFocusedWidget();
      let input = this.playerInfoTextInput;
      if (focused === input) {
        input.setText("");
      }
      focused = G.app.getFocusedWidget();
      input = this.gameDescriptionInput;
      if (focused === input) {
        focused = input.setText("");
      }
      return focused;
    }

    // Original: sub_4249e7 at 0x4249e7
    // Walks the map list to the first selected entry. None → "Panic" (string address). Otherwise returns the entry's
    // display text when wantDisplayText != 0, else its map name.
    /** Returns the selected map's display text or file name, or "Panic" if none is selected. */
    getSelectedMapName(wantDisplayText: number) {
      const maps = this.mapList;
      let entry = maps.iterateMaps(1);
      if (entry !== 0) {
        if (entry.isSelected() === 0) {
          do {
            entry = maps.iterateMaps(0);
            if (entry === 0) break;
          } while (entry.isSelected() === 0);
        }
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
    // Loads Pics\NewGame.bmp into backgroundSurface and Pics\NewGameB.bmp into buttonSurface and hands buttonSurface
    // to the five CScrollBar widgets. Returns 1, or 0 on failure (both load failures report "Couldn't load
    // Pics\NewGame.bmp").
    /** Loads NewGame.bmp/NewGameB.bmp surfaces and hands the button surface to the widgets. */
    loadScreenBitmaps() {
      // "Pics\NewGame.bmp"
      let surface = loadPictureSurface("Pics\\NewGame.bmp");
      this.backgroundSurface = surface;
      if (surface !== 0) {
        // "Pics\NewGameB.bmp"
        surface = loadPictureSurface("Pics\\NewGameB.bmp");
        this.buttonSurface = surface;
        if (surface !== 0) {
          this.newGameOptionSpinner.setSourceSurface(this.buttonSurface);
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
    // Updates the "start"/"ready" button flags (canStartGame/hasSelectedPlayer), clamps the two scroll bars and
    // spinner #0, blits the background, the enabled/hovered buttons, draws the widgets, then the texts and the visible
    // rows of both lists (selected rows on a black bar), blits a marker per visible player row and the tick box, and finally removes every player entry (other than the local player) whose ping is 0. Every exit returns 0.
    /** Draws background, buttons, widgets, texts and lists; prunes stale player entries. */
    drawScreen() {
      const backBuf = G.app.getBackBuffer();
      const config = G.app.getConfig();
      const comm = G.app.getCommObject();
      const entries = this.playerEntries;
      let flag_4b0 = false;
      if (uint16(entries.areAllItemsReady()) !== 0) {
        if ((this.registeredPeerId | 0) !== -1 || G.networkFromCommandLine !== 0) {
          const count = entries.items.getSignedCount();
          const playersSpin = this.maxPlayersSpinner;
          if (!((playersSpin.getMinValue() | 0) > count)) {
            if (!((playersSpin.getValue() | 0) < count)) {
              flag_4b0 = true;
            }
          }
        }
      }
      if (flag_4b0) {
        this.canStartGame = 1;
      } else {
        this.canStartGame = 0;
      }
      const entries2 = this.playerEntries;
      let item = entries2.getFirstOrNextItem(1);
      this.hasSelectedPlayer = 0;
      if (item !== 0) {
        if (item.isSelected() === 0) {
          do {
            item = entries2.getFirstOrNextItem(0);
            if (item === 0) break;
          } while (item.isSelected() === 0);
        }
      }
      if (item !== 0) {
        this.hasSelectedPlayer = 1;
      }

      let count = (this.playerEntries.items.getSignedCount() + -8) | 0;
      if (count > 0) {
        const playerBar = this.playerListScrollBar;
        playerBar.setMaxValue(count);
        if ((playerBar.getValue() | 0) > count) {
          playerBar.setValue(count);
        }
      } else {
        const playerBar0 = this.playerListScrollBar;
        playerBar0.setMaxValue(0);
        playerBar0.setValue(0);
      }
      count = (this.mapList.getMapCount() + -8) | 0;
      if (count > 0) {
        const mapBar = this.mapListScrollBar;
        mapBar.setMaxValue(count);
        if ((mapBar.getValue() | 0) > count) {
          mapBar.setValue(count);
        }
      } else {
        const mapBar0 = this.mapListScrollBar;
        mapBar0.setMaxValue(0);
        mapBar0.setValue(0);
      }

      const maps = this.mapList;
      item = maps.iterateMaps(1);
      if (item !== 0) {
        if (item.isSelected() === 0) {
          do {
            item = maps.iterateMaps(0);
            if (item === 0) break;
          } while (item.isSelected() === 0);
        }
      }
      if (item !== 0) {
        const mapPlayers = item.getMapPlayerCount();
        const playersSpin2 = this.maxPlayersSpinner;
        playersSpin2.setMaxValue(mapPlayers);
        const value = playersSpin2.getValue();
        const maxVal = playersSpin2.getMaxValue();
        if ((value | 0) > (maxVal | 0)) {
          const clampTo = playersSpin2.getMaxValue();
          playersSpin2.setValue(clampTo);
        }
      }
      if (comm !== 0) {
        const playerCount = this.maxPlayersSpinner.getValue();
        comm.setMaxPlayers(playerCount);
      }
      this.newGameOptionSpinner.autoRepeatPressedButton();
      this.maxPlayersSpinner.autoRepeatPressedButton();
      this.mapListScrollBar.autoRepeatPressedButton();
      this.playerListScrollBar.autoRepeatPressedButton();
      this.startingMoneySpinner.autoRepeatPressedButton();
      const srcRect = new Rect();
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x320;
      srcRect.bottom = 0x258;
      if (backBuf === 0) {
        return 0;
      }
      if (this.backgroundSurface === 0) {
        return 0;
      }
      if (this.buttonSurface === 0) {
        return 0;
      }
      item = backBuf.drawSurface(this.backgroundSurface, srcRect, 0, 0);
      if (this.hasSelectedPlayer !== 0 && this.hoveredButton !== 0) {
        srcRect.left = NG_BUTTON_ENABLED_SRC[0].left;
        srcRect.top = NG_BUTTON_ENABLED_SRC[0].top;
        srcRect.right = NG_BUTTON_ENABLED_SRC[0].right;
        srcRect.bottom = NG_BUTTON_ENABLED_SRC[0].bottom;
        backBuf.drawSurface(this.buttonSurface, srcRect, NG_BUTTONS[0].left, NG_BUTTONS[0].top);
      }
      if (this.canStartGame !== 0 && this.hoveredButton !== 1) {
        srcRect.left = NG_BUTTON_ENABLED_SRC[1].left;
        srcRect.top = NG_BUTTON_ENABLED_SRC[1].top;
        srcRect.right = NG_BUTTON_ENABLED_SRC[1].right;
        srcRect.bottom = NG_BUTTON_ENABLED_SRC[1].bottom;
        backBuf.drawSurface(this.buttonSurface, srcRect, NG_BUTTONS[1].left, NG_BUTTONS[1].top);
      }
      if (this.hoveredButton >= 0) {
        const btn = NG_BUTTONS[this.hoveredButton];
        srcRect.left = btn.hoverSrc.left;
        srcRect.top = btn.hoverSrc.top;
        srcRect.right = btn.hoverSrc.right;
        srcRect.bottom = btn.hoverSrc.bottom;
        backBuf.drawSurface(this.buttonSurface, srcRect, btn.left, btn.top);
      }
      const optSpin = this.newGameOptionSpinner;
      optSpin.draw();
      this.maxPlayersSpinner.draw();
      this.playerInfoTextInput.draw();
      this.gameDescriptionInput.draw();
      this.mapListScrollBar.draw();
      this.playerListScrollBar.draw();
      this.startingMoneySpinner.draw();
      // The original's stack text buffer is 0x54 bytes.
      let text = "";
      const nameColumnWidth = (NG_LAYOUT.nameColumn.right - NG_LAYOUT.nameColumn.left) | 0;
      const playerName = config.getPlayerName();
      drawShadowedTextAligned(backBuf, playerName, NG_LAYOUT.nameColumn.left, NG_LAYOUT.nameColumn.top, nameColumnWidth, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      const savedOpt = config.getNewGameOption();
      const curOpt = optSpin.getValue();
      if (savedOpt !== curOpt) {
        const value = optSpin.getValue();
        config.setNewGameOption(value);
        // config file name pointer
        config.saveConfigFile(CONFIG_FILE_PATH);
      }
      if (uint16(G.versionAndUnlicensedFlag) !== 0) {
        drawShadowedTextAligned(backBuf, G.gameTypeNames[5], 0xa9, 0x142, 0xd2, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      } else {
        const optIdx = this.newGameOptionSpinner.getValue();
        drawShadowedTextAligned(backBuf, G.gameTypeNames[optIdx], 0xa9, 0x142, 0xd2, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      }
      text = format("%ld", this.maxPlayersSpinner.getValue());
      drawShadowedTextAligned(backBuf, text, 0x148, 0x17c, 0x3b, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      const moneyText = formatNumberWithSpaces(Math.imul(this.startingMoneySpinner.getValue(), STARTING_MONEY_STEP));
      text = moneyText;
      drawShadowedTextAligned(backBuf, text, 0x125, 0x19c, 0x64, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      let rowY = NG_LAYOUT.playerList.top;
      const rowEntries = this.playerEntries;
      item = rowEntries.getFirstOrNextItem(1);
      count = 0;
      if ((this.playerListScrollBar.getValue() | 0) > 0 && item !== 0) {
        const playerBar2 = this.playerListScrollBar;
        do {
          item = rowEntries.getFirstOrNextItem(0);
          count = (count + 1) | 0;
          if ((playerBar2.getValue() | 0) <= count) break;
        } while (item !== 0);
      }
      if (item !== 0 && ((NG_LAYOUT.playerList.bottom + -0xe) | 0) > rowY) {
        const rowEntries2 = this.playerEntries;
        for (;;) {
          if (uint16(item.getPlayerId()) === uint16(this.localPlayerId)) {
            text = format(G.stringTable.getString(TEXT_GROUP.NEW_GAME, 5));   // "None"
            drawShadowedTextAligned(backBuf, text, (NG_LAYOUT.nameColumn.right + 3) | 0, NG_LAYOUT.nameColumn.top, 0x5e, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
          } else {
            let textColor;
            if (item.isDemoPlayer() !== 0) {
              textColor = ALIGNED_TEXT_COLOR.RED;
            } else {
              textColor = ALIGNED_TEXT_COLOR.YELLOW;
            }
            if (item.isSelected() !== 0) {
              fillRect(backBuf, NG_LAYOUT.playerList.left, rowY, NG_LAYOUT.playerList.right, (rowY + 0xf) | 0, 0x000000);
            }
            if (cbyte(item.getPlayerName(), 0) !== 0) {
              if (item.isDemoPlayer() !== 0) {
                // UNVERIFIED: original can overflow the 0x54-byte stack buffer here (unbounded sprintf of an
                // entry string)
                const entryName = item.getPlayerName();
                text = format(G.stringTable.getString(TEXT_GROUP.NEW_GAME, 2), entryName);   // "%s (demo)"
              } else {
                // UNVERIFIED: original can overflow the 0x54-byte stack buffer here
                text = format("%s", item.getPlayerName());
              }
            } else {
              text = format(G.stringTable.getString(TEXT_GROUP.NEW_GAME, 3));   // "Unknown"
            }
            drawShadowedTextAligned(backBuf, text, NG_LAYOUT.nameColumn.left, rowY, (NG_LAYOUT.nameColumn.right - NG_LAYOUT.nameColumn.left) | 0, FONT.ARIAL16, textColor);
            let ping = 0;
            if (comm === 0) {
              text = format(G.stringTable.getString(TEXT_GROUP.NEW_GAME, 4));   // "None"
            } else {
              const peerId = item.getPlayerId();
              ping = comm.getPlayerPing(peerId);
              text = format("%ld", ping);
            }
            if ((ping | 0) <= PING_GOOD_MS) {
              drawShadowedTextAligned(backBuf, text, (NG_LAYOUT.nameColumn.right + 3) | 0, rowY, 0x5e, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
            } else if ((ping | 0) <= PING_FAIR_MS) {
              drawShadowedTextAligned(backBuf, text, (NG_LAYOUT.nameColumn.right + 3) | 0, rowY, 0x5e, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
            } else {
              drawShadowedTextAligned(backBuf, text, (NG_LAYOUT.nameColumn.right + 3) | 0, rowY, 0x5e, FONT.ARIAL16, ALIGNED_TEXT_COLOR.RED);
            }
            if (cbyte(item.getInfoText(), 0) !== 0) {
              // UNVERIFIED: original can overflow the 0x54-byte stack buffer here
              text = format("%s", item.getInfoText());
              drawShadowedTextAligned(backBuf, text, NG_LAYOUT.infoInput.left, rowY, 0x154, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
            }
            rowY = (rowY + 0xf) | 0;
          }
          item = rowEntries2.getFirstOrNextItem(0);
          if (item === 0) break;
          if (!(((NG_LAYOUT.playerList.bottom + -0xe) | 0) > rowY)) break;
        }
      }
      const rowMaps = this.mapList;
      item = rowMaps.iterateMaps(1);
      count = 0;
      if ((this.mapListScrollBar.getValue() | 0) > 0 && item !== 0) {
        const mapBar2 = this.mapListScrollBar;
        do {
          item = rowMaps.iterateMaps(0);
          count = (count + 1) | 0;
          if ((mapBar2.getValue() | 0) <= count) break;
        } while (item !== 0);
      }
      rowY = NG_LAYOUT.mapList.top;
      if (item !== 0 && ((NG_LAYOUT.mapList.bottom + -0xe) | 0) > NG_LAYOUT.mapList.top) {
        const rowMaps2 = this.mapList;
        do {
          if (item.isSelected() !== 0) {
            fillRect(backBuf, NG_LAYOUT.mapList.left, rowY, NG_LAYOUT.mapList.right, (rowY + 0xf) | 0, 0x000000);
          }
          const w_r = (NG_LAYOUT.mapList.right - NG_LAYOUT.mapList.left) | 0;
          const mapText = item.getDisplayText();
          drawShadowedTextAligned(backBuf, mapText, NG_LAYOUT.mapList.left, rowY, w_r, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
          rowY = (rowY + 0xf) | 0;
          item = rowMaps2.iterateMaps(0);
          if (item === 0) break;
        } while (((NG_LAYOUT.mapList.bottom + -0xe) | 0) > rowY);
      }
      const markEntries = this.playerEntries;
      item = markEntries.getFirstOrNextItem(1);
      count = 0;
      rowY = NG_LAYOUT.playerList.top;
      if ((this.playerListScrollBar.getValue() | 0) > 0 && item !== 0) {
        const playerBar3 = this.playerListScrollBar;
        do {
          item = markEntries.getFirstOrNextItem(0);
          count = (count + 1) | 0;
          if ((playerBar3.getValue() | 0) <= count) break;
        } while (item !== 0);
      }
      if (item !== 0 && ((NG_LAYOUT.playerList.bottom + -0xe) | 0) > rowY) {
        const markEntries2 = this.playerEntries;
        do {
          if (uint16(item.getPlayerId()) !== uint16(this.localPlayerId)) {
            if (uint16(item.getReadyFlag()) !== 0) {
              srcRect.left = NG_LAYOUT.readyMarkSrc.left;
              srcRect.top = NG_LAYOUT.readyMarkSrc.top;
              srcRect.right = NG_LAYOUT.readyMarkSrc.right;
              srcRect.bottom = NG_LAYOUT.readyMarkSrc.bottom;
              backBuf.drawSurface(this.buttonSurface, srcRect, (NG_LAYOUT.playerList.left + 0xc) | 0, rowY);
            }
            rowY = (rowY + 0xf) | 0;
          }
          item = markEntries2.getFirstOrNextItem(0);
          if (item === 0) break;
        } while (((NG_LAYOUT.playerList.bottom + -0xe) | 0) > rowY);
      }
      if (this.alliedVictory !== 0) {
        srcRect.left = 0xbb;
        srcRect.top = 0x166;
        srcRect.right = 0xc8;
        srcRect.bottom = 0x17c;
        backBuf.drawSurface(this.buttonSurface, srcRect, (NG_LAYOUT.alliedVictoryBox.left + 4) | 0, NG_LAYOUT.alliedVictoryBox.top);
      }
      const pruneEntries = this.playerEntries;
      item = pruneEntries.getFirstOrNextItem(1);
      if (item === 0) {
        return item;
      }
      for (;;) {
        if (uint16(item.getPlayerId()) !== uint16(this.localPlayerId)) {
          // (comm is not NULL-checked here in the original)
          const peerId = item.getPlayerId();
          if ((comm as GameCommunication).getPlayerPing(peerId) === 0) {
            pruneEntries.deleteFirstItem();
            item = pruneEntries.getFirstOrNextItem(1);
            if (item === 0) {
              return item;
            }
            continue;
          }
        }
        item = pruneEntries.getFirstOrNextItem(0);
        if (item === 0) {
          return item;
        }
      }
    }

    // Original: sub_425983 at 0x425983
    // x and y are used as unsigned 16-bit values; compares against the int32 tables are signed.
    // Returns 0, or (button index + 1) for the buttons 1 and 2 of the 3-entry button RECT table.
    /** Handles a click at (x, y); returns the pressed button index + 1 or 0. */
    handleClick(x: number, y: number) {
      const clickY = uint16(y);
      const comm = G.app.getCommObject();
      const primary = G.app.getPrimarySurface();
      const xPos = uint16(x);
      if (this.newGameOptionSpinner.handleMouseDown(xPos, clickY) !== 0) {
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
      if (this.playerInfoTextInput.containsPoint(xPos, clickY) !== 0) {
        const focused = G.app.getFocusedWidget();
        if (focused !== 0) {
          focused.setFocused(0);
        }
        const infoInput = this.playerInfoTextInput;
        G.app.setFocusedWidget(infoInput);
        infoInput.setFocused(1);
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        return 0;
      }
      if (this.gameDescriptionInput.containsPoint(xPos, clickY) !== 0) {
        const focused = G.app.getFocusedWidget();
        if (focused !== 0) {
          focused.setFocused(0);
        }
        const descInput = this.gameDescriptionInput;
        G.app.setFocusedWidget(descInput);
        descInput.setFocused(1);
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        return 0;
      }
      let index = 0;
      for (;;) {
        hit: {
          const btn = NG_BUTTONS[index];
          if (btn.left > xPos) break hit;
          if (uint16(x) > btn.right) break hit;
          if (clickY < btn.top) break hit;
          if (clickY > btn.bottom) break hit;
          if (index === 1) {
            if (this.canStartGame === 0) {
              return 0;
            }
          }
          if (index === 0) {
            if (this.hasSelectedPlayer === 0) {
              return 0;
            }
          }
          G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
          const srcRect = new Rect();
          if ((index) <= 0) {
            const entryList = this.playerEntries;
            let item = entryList.getFirstOrNextItem(1);
            if (item !== 0) {
              do {
                if (item.isSelected() !== 0) {
                  item.setSelected(0);
                  const packet = new CPacket().initPacket();
                  if (packet !== 0) {
                    const peerId = item.getPlayerId();
                    packet.writeKickPlayerMessage(peerId);
                    if ((comm as GameCommunication).sendPacket(packet) === 0) {
                      if (packet !== 0) {
                        packet.destroy(1);
                      }
                    }
                  }
                }
                item = entryList.getFirstOrNextItem(0);
              } while (item !== 0);
            }
            const pressedSrc = NG_BUTTONS[index].pressedSrc;
            srcRect.left = pressedSrc.left;
            srcRect.top = pressedSrc.top;
            srcRect.right = pressedSrc.right;
            srcRect.bottom = pressedSrc.bottom;
            primary.drawSurface(this.buttonSurface, srcRect, NG_BUTTONS[index].left, NG_BUTTONS[index].top);
            this.hoveredButton = -1;
            Sleep(KICK_PRESS_SLEEP_MS);
            return 0;
          }
          G.app.setFocusedWidget(0);
          if (index === 2) {
            const entries2 = this.playerEntries;
            let item = entries2.getFirstOrNextItem(1);
            if (item !== 0) {
              do {
                if (uint16(item.getPlayerId()) !== uint16(this.localPlayerId)) {
                  const packet = new CPacket().initPacket();
                  if (packet !== 0) {
                    const peerId = item.getPlayerId();
                    packet.writeKickPlayerMessage(peerId);
                    if ((comm as GameCommunication).sendPacket(packet) === 0) {
                      if (packet !== 0) {
                        packet.destroy(1);
                      }
                    }
                  }
                }
                item = entries2.getFirstOrNextItem(0);
              } while (item !== 0);
            }
            const notice = new CPacket().initPacket();
            if (notice !== 0) {
              const noticeText = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 6);   // "I don't create game!"
              const playerName = G.app.getConfig().getPlayerName();
              notice.writeNoticeMessage(playerName, noticeText, 0);
              if ((comm as GameCommunication).sendPacket(notice) === 0) {
                if (notice !== 0) {
                  notice.destroy(1);
                }
              }
            }
          }
          const pressedSrc = NG_BUTTONS[index].pressedSrc;
          srcRect.left = pressedSrc.left;
          srcRect.top = pressedSrc.top;
          srcRect.right = pressedSrc.right;
          srcRect.bottom = pressedSrc.bottom;
          primary.drawSurface(this.buttonSurface, srcRect, NG_BUTTONS[index].left, NG_BUTTONS[index].top);
          Sleep(BUTTON_PRESS_SLEEP_MS);
          return index + 1;
        }
        index = index + 1;
        if (index >= 3) break;
      }
      const clickX = uint16(x);
      if (clickX >= NG_LAYOUT.mapList.left && clickX <= NG_LAYOUT.mapList.right && clickY >= NG_LAYOUT.mapList.top && clickY <= NG_LAYOUT.mapList.bottom) {
        const scrollPos = this.mapListScrollBar.getValue();
        const index = (scrollPos + ((((clickY - NG_LAYOUT.mapList.top) | 0) / 0xf) | 0)) | 0;
        const maps = this.mapList;
        if ((maps.getMapCount() | 0) <= index) {
          return 0;
        }
        let mapIndex = 0;
        let item = maps.iterateMaps(1);
        if (item === 0) {
          return 0;
        }
        const spinner = this.maxPlayersSpinner;
        for (;;) {
          if (index === mapIndex) {
            if (item.isSelected() === 0) {
              G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
              this.isAnnounceDirty = 1;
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
      if (clickX >= NG_LAYOUT.playerList.left && clickX <= NG_LAYOUT.playerList.right && clickY >= NG_LAYOUT.playerList.top && clickY <= NG_LAYOUT.playerList.bottom) {
        const scrollPos = this.playerListScrollBar.getValue();
        const index = (scrollPos + ((((clickY - NG_LAYOUT.playerList.top) | 0) / 0xf) | 0)) | 0;
        const entries3 = this.playerEntries;
        if (((entries3.items.getSignedCount() - 1) | 0) <= index) {
          return 0;
        }
        let rowIndex = 0;
        let item = entries3.getFirstOrNextItem(1);
        if (item === 0) {
          return 0;
        }
        for (;;) {
          if (uint16(item.getPlayerId()) !== uint16(this.localPlayerId)) {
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
          item = entries3.getFirstOrNextItem(0);
          if (item === 0) {
            return 0;
          }
        }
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
    // Only the low 16 bits of x and y are used. Returns the last dragThumb() result.
    /** Marks the announcement dirty and forwards a mouse-up at (x, y) to the five widgets. */
    handleMouseUp(x: number, y: number) {
      const px = uint16(x);
      const py = uint16(y);
      const flag = 1;
      this.isAnnounceDirty = flag;
      this.newGameOptionSpinner.dragThumb(px, py, flag);
      this.maxPlayersSpinner.dragThumb(px, py, 1);
      this.mapListScrollBar.dragThumb(px, py, 1);
      this.playerListScrollBar.dragThumb(px, py, 1);
      return this.startingMoneySpinner.dragThumb(px, py, 1);
    }

    // Original: sub_426150 at 0x426150
    // Only the low 16 bits of x and y are used. Hit-tests the point against the three button rectangles
    // (x0,y0,x1,y1 per 16-byte entry): entry 0 counts only when hasSelectedPlayer != 0, entry 1 only when
    // canStartGame != 0, entry 2 always; the last hit index (or -1) becomes hoveredButton, with OverButton.wav when it
    // is a hit that differs from the old one. Then forwards the point with flag 0 to the five widgets. Returns the last
    // dragThumb() result.
    /** Updates the hovered button (with sound) and forwards the mouse move to the widgets. */
    handleMouseMove(x: number, y: number) {
      const px = uint16(x);
      const py = uint16(y);
      let hit = -1;
      let i = 0;
      do {
        const btn = NG_BUTTONS[i];
        if (!(btn.left > px) && !(px > btn.right) &&
            !(py < btn.top) && !(py > btn.bottom)) {
          if (i === 0) {
            if (this.hasSelectedPlayer !== 0) {
              hit = i;
            }
          } else if (i === 1) {
            if (this.canStartGame !== 0) {
              hit = i;
            }
          } else {
            hit = i;
          }
        }
        i = i + 1;
      } while (ult(i, 3));
      if (hit !== -1) {
        if (this.hoveredButton !== hit) {
          G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
      }
      this.hoveredButton = hit;
      this.newGameOptionSpinner.dragThumb(px, py, 0);
      this.maxPlayersSpinner.dragThumb(px, py, 0);
      this.mapListScrollBar.dragThumb(px, py, 0);
      this.playerListScrollBar.dragThumb(px, py, 0);
      return this.startingMoneySpinner.dragThumb(px, py, 0);
    }

    // Original: sub_426280 at 0x426280
    // Network message handler. Type 2 → reads localPlayerId from the message, then the message is deleted.
    // Types 7/4 → the message is added to the player list (not deleted). Other types → the message is deleted.
    /** Handles a control packet: type 2 sets localPlayerId, types 7/4 join the player list. */
    handleControlMessage(message: CPacket) {
      let result: any = message.getControlMessageType();
      if (result === CONTROL_MSG.PLAYER_ID) {
        const playerId = message.readPlayerIdMessage();
        if (playerId !== null) {
          this.localPlayerId = playerId;
        }
      } else if (result === CONTROL_MSG.NOTICE || result === CONTROL_MSG.PLAYER_INFO) {
        return this.playerEntries.applyPlayerPacket(message);
      }
      if ((message as CPacket | 0) !== 0) {
        result = message.destroy(1);
      }
      return result;
    }

    // Original: sub_426325 at 0x426325
    // Periodic update. Without a server reply and G.networkFromCommandLine == 0: unless an info window is already open, opens a
    // CInfoWindow (TEXT_GROUP.NEW_GAME strings 7, 8 and 9) and returns. Otherwise: re-sends the game announcement packet
    // (CDatagram) when the description text changed and 5 s passed, or every 30 s; once per second sends a CPacket
    // (status / join request, pruning the player list after 16 sends); then copies the session comment of the game
    // list entry whose session id equals registeredPeerId into titleText.
    /** Periodically re-announces the game, sends status/join packets and refreshes the title. */
    updateNetworkAnnouncements() {
      let result;
      const comm = G.app.getCommObject();
      const config = G.app.getConfig();
      const packetQueue = G.app.getListServerLink();
      const listComm = G.app.getListCommunication();
      const announceConfig = G.app.getConfig();  // a second getConfig() call (kept: the original makes it)
      result = G.app.isListServerConnected();
      if (result === 0 && G.networkFromCommandLine === 0) {
        result = G.app.hasInfoWindow();
        if (result !== 0) {
          return result;
        }
        const newWindow = new CInfoWindow();             // new memory is zero-filled
        const msgText = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 7);   // "Error!"
        const infoWin = newWindow.initInfoWindow(msgText, 1);
        if ((infoWin as CInfoWindow | 0) === 0) {
          return 0;                                       // allocation or initInfoWindow failed
        }
        result = infoWin.openWindow();
        if (result === 0) {
          if ((infoWin as CInfoWindow | 0) === 0) {
            return result;
          }
          infoWin.releaseSurface();
          result = crtOperatorDelete(infoWin);
          return result;
        }
        result = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 8);   // "Game list server doesn't answer!"
        infoWin.setBodyLine(0, result);
        result = G.stringTable.getString(TEXT_GROUP.NEW_GAME, 9);   // "Click OK to return to game list"
        infoWin.setBodyLine(2, result);
        G.app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
        result = G.app.setFocusedWidget(0);
        return result;
      }

      const descInput = this.gameDescriptionInput;
      result = descInput.getText();
      result = strlen(result);
      if (result !== this.lastDescriptionLength) {
        this.isAnnounceDirty = 1;
        result = descInput.getText();
        result = strlen(result);
        this.lastDescriptionLength = result | 0;
      }
      if ((this.isAnnounceDirty !== 0 && ((result = readTickCount()) | 0) > ((this.lastAnnounceTick + ANNOUNCE_RETRY_MS) | 0)) ||
          ((result = readTickCount()) | 0) > ((this.lastAnnounceTick + ANNOUNCE_PERIOD_MS) | 0)) {
        let announce = new CDatagram().initDatagram(); // new memory is zero-filled
        if (announce === 0) {
          return 0;
        }
        // each argument list is evaluated last argument first, as the original pushes it
        if (uint16(G.versionAndUnlicensedFlag) !== 0) {
          const description = this.gameDescriptionInput.getText();
          const mapName = this.getSelectedMapName(0);
          const locationName = announceConfig.getLocationName();
          const maxPlayers = this.getMaxPlayersValue();
          const playerCount = this.getPlayerEntryCount();
          const playerName = announceConfig.getPlayerName();
          const gameKey = this.registeredGameKey;
          const peerId = this.registeredPeerId;
          const clientId = (listComm as CCListCommunication).getClientId();
          announce.buildGameAnnounce(clientId, peerId, gameKey, playerName, playerCount, maxPlayers, locationName, 5, mapName, description);
        } else if (G.app.shouldUseServerComm() !== 0) {
          const serverPort = announceConfig.getServerPort();
          const hostAddress = announceConfig.getHostAddress();
          const description = this.gameDescriptionInput.getText();
          const mapName = this.getSelectedMapName(0);
          const newGameOption = announceConfig.getNewGameOption();
          const locationName = announceConfig.getLocationName();
          const maxPlayers = this.getMaxPlayersValue();
          const playerCount = this.getPlayerEntryCount();
          const playerName = announceConfig.getPlayerName();
          const gameKey = this.registeredGameKey;
          const peerId = this.registeredPeerId;
          const clientId = (listComm as CCListCommunication).getClientId();
          announce.buildGameAnnounceWithHost(clientId, peerId, gameKey, playerName, playerCount, maxPlayers, locationName, newGameOption, mapName, description, hostAddress, serverPort);
        } else {
          const description = this.gameDescriptionInput.getText();
          const mapName = this.getSelectedMapName(0);
          const newGameOption = announceConfig.getNewGameOption();
          const locationName = announceConfig.getLocationName();
          const maxPlayers = this.getMaxPlayersValue();
          const playerCount = this.getPlayerEntryCount();
          const playerName = announceConfig.getPlayerName();
          const gameKey = this.registeredGameKey;
          const peerId = this.registeredPeerId;
          const clientId = (listComm as CCListCommunication).getClientId();
          announce.buildGameAnnounce(clientId, peerId, gameKey, playerName, playerCount, maxPlayers, locationName, newGameOption, mapName, description);
        }
        packetQueue.enqueuePacket(announce);
        this.lastAnnounceTick = readTickCount() | 0;
        this.isAnnounceDirty = 0;
      }
      result = readTickCount();
      if ((result | 0) <= ((this.lastStatusTick + STATUS_PERIOD_MS) | 0)) {
        return result;
      }
      this.lastStatusTick = readTickCount() | 0;
      const statusPacket = new CPacket().initPacket();  // new memory is zero-filled
      if (statusPacket === 0) {
        return 0;
      }
      if (this.localPlayerId < 1) {
        L4266e1: {
          if (this.isJoinRequestSent === 0) {
            statusPacket.writeJoinRequestMessage();
            result = (comm as GameCommunication).sendPacket(statusPacket);
            if (result !== 0) {
              this.isJoinRequestSent = 1;
              break L4266e1;
            }
          }
          if (statusPacket !== 0) {
            result = statusPacket.destroy(1);
          }
        }
      } else {
        const clientId = (listComm as CCListCommunication).getClientId();
        const infoText = this.playerInfoTextInput.getText();
        const playerName = config.getPlayerName();
        // the callee reads only the low word, so the int16 field is passed.
        statusPacket.writePlayerInfoMessage(this.localPlayerId, playerName, 0, infoText, 1, clientId);
        result = (comm as GameCommunication).sendPacket(statusPacket);
        if (result === 0) {
          if (statusPacket !== 0) {
            result = statusPacket.destroy(1);
          }
        }
        const settingsPacket = new CPacket().initPacket();  // new memory is zero-filled
        if (settingsPacket === 0) {
          return 0;
        }
        if (uint16(G.versionAndUnlicensedFlag) !== 0) {
          const alliedVictory = this.alliedVictory;
          result = this.startingMoneySpinner.getValue();
          const startingMoney = Math.imul(result, STARTING_MONEY_STEP);
          const description = this.gameDescriptionInput.getText();
          const mapName = this.getSelectedMapName(1);
          const maxPlayers = this.maxPlayersSpinner.getValue();
          settingsPacket.writeGameSettingsMessage(5, maxPlayers, mapName, description, startingMoney, alliedVictory);
        } else {
          const alliedVictory = this.alliedVictory;
          result = this.startingMoneySpinner.getValue();
          const startingMoney = Math.imul(result, STARTING_MONEY_STEP);
          const description = this.gameDescriptionInput.getText();
          const mapName = this.getSelectedMapName(1);
          const maxPlayers = this.maxPlayersSpinner.getValue();
          const gameMode = this.newGameOptionSpinner.getValue();
          settingsPacket.writeGameSettingsMessage(gameMode, maxPlayers, mapName, description, startingMoney, alliedVictory);
        }
        result = (comm as GameCommunication).sendPacket(settingsPacket);
        if (result === 0) {
          if (settingsPacket !== 0) {
            result = settingsPacket.destroy(1);
          }
        }
        if (this.pruneCounter > 0xf) {
          result = this.playerEntries.pruneStaleItems();
          this.pruneCounter = 0;
        } else {
          this.pruneCounter = (this.pruneCounter + 1) | 0;
        }
      }
      const peers = G.app.getGameList();   // (the original tests it for NULL: never, it is a CApp member)
      let peer = peers.getFirstOrNextItem(1);
      if (peer === 0) {
        return 0;
      }
      do {
        result = peer.getSessionId();
        if (result === this.registeredPeerId) {
          result = peer.getSessionComment();
          this.titleText = cString(result);
        }
        peer = peers.getFirstOrNextItem(0);
      } while (peer !== 0);
      return 0;
    }

}

// Original: sub_4262e0 at 0x4262e0
// Network message handler. A GAME_REGISTERED message → reads registeredPeerId and registeredGameKey from it.
// The message is always deleted.
/** Reads a GAME_REGISTERED message into the new-game screen's fields, then deletes the message. */
export function handleNewGameScreenMessage(screen: CNewGameScreen, message: CDatagram) {
  let result: any = message.getMessageType();       // the message type, then the destructor's result
  if (result === DATAGRAM_TYPE.GAME_REGISTERED) {
    const registration = message.readGameRegistered();
    if (registration !== null) {
      screen.registeredPeerId = registration.peerId;
      screen.registeredGameKey = registration.gameKey;
    }
  }
  if ((message as CDatagram | 0) !== 0) {
    result = message.destroy(1);
  }
  return result;
}

