// The new-game screen, the host's side of the game setup: option spinners, the joined-player and map lists, the player
// info and game description inputs; announces the hosted game on the network and keeps the player list current.
// Original: size 0x510, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { uint16, ult } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { CDatagram, CInfoWindow, CONTROL_MSG, CPacket, DATAGRAM_TYPE, INFO_WINDOW_MODE, Rect } from "./classes.ts";
import { cString, crtOperatorDelete, format, strlen } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { clampMaxPlayersToMap, drawAlliedVictoryTick, drawButtons, drawGameSettings, drawMapRows, drawPlayerRows, drawReadyMarks, prunePlayersWithoutPing, updateButtonFlags, updateListScrollRanges } from "./newGameScreen/frame.ts";
import { DEMO_GAME_TYPE, LIST_ROW_HEIGHT, NG_BUTTONS, NG_LAYOUT, STARTING_MONEY_STEP } from "./newGameScreen/layout.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import type { Surface } from "../host/display.ts";
import type { CCListCommunication, CGameSetupPlayerList, CMapList, CScrollBar, CTextWidget, GameCommunication } from "./classes.ts";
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
    // Fields in layout order (runtime/layouts.ts "CNewGameScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;
    declare maxPlayersSpinner: CScrollBar;
    declare gameTypeSpinner: CScrollBar;
    declare playerListScrollBar: CScrollBar;
    declare mapListScrollBar: CScrollBar;
    declare playerInfoTextInput: CTextWidget;
    declare startingMoneySpinner: CScrollBar;
    declare alliedVictory: number;
    declare titleText: string;
    declare localPlayerId: number;
    declare playerEntries: CGameSetupPlayerList;
    declare pruneCounter: number;
    declare registeredSessionId: number;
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
    /** Returns the session id the list server gave the hosted game (its GAME_REGISTERED reply; -1 until received). */
    getRegisteredSessionId() {
      return this.registeredSessionId;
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
      typeSpinner.setThumbSrcRect(0x8c, 0x150, 0xa0, 0x164);
      typeSpinner.setDecButtonSrcRects(0x64, 0x150, 0x78, 0x164, 0x14);
      typeSpinner.setIncButtonSrcRects(0xa0, 0x150, 0xb4, 0x164, 0x14);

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
      this.registeredSessionId = -1;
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
      this.mapList.destroyMapList();
      this.playerEntries.destroySetupPlayerList();
      this.startingMoneySpinner.destructSlider();
      this.playerInfoTextInput.destructTextBox();
      this.mapListScrollBar.destructSlider();
      this.playerListScrollBar.destructSlider();
      this.gameTypeSpinner.destructSlider();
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
      return loaded === 0 ? 0 : 1;
    }

    // Original: sub_4249a0 at 0x4249a0
    // Returns the last getFocusedWidget() result, or setText()'s result when the description input is cleared.
    /** Clears the text of whichever of the two text inputs currently has focus. */
    clearFocusedTextInput() {
      let focused: any = G.app.getFocusedWidget();   // any: the focused widget, then setText's result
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
    // Updates the "start"/"ready" button flags (canStartGame/hasSelectedPlayer), clamps the two scroll bars and the
    // max-players spinner, blits the background, the enabled/hovered buttons, draws the widgets, then the texts and the
    // visible rows of both lists (selected rows on a black bar), blits a marker per visible player row and the tick
    // box, and finally walks the player list, deleting an entry for each other player whose ping is 0 (Original bug:
    // it deletes the list's first entry, not the silent one; see prunePlayersWithoutPing). Every exit returns 0.
    /** Draws background, buttons, widgets, texts and lists; prunes stale player entries. */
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
      drawGameSettings(this, backBuf, config, typeSpinner);
      drawPlayerRows(this, backBuf, comm);
      drawMapRows(this, backBuf);
      drawReadyMarks(this, backBuf, srcRect);
      drawAlliedVictoryTick(this, backBuf, srcRect);
      return prunePlayersWithoutPing(this, comm);
    }

    // Original: sub_425983 at 0x425983
    // x and y are used as unsigned 16-bit values; compares against the int32 tables are signed.
    // Returns 0, or (button index + 1) for the buttons 1 and 2 of the 3-entry button RECT table.
    /** Handles a click at (x, y); returns the pressed button index + 1 or 0. */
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
                    const playerId = item.getPlayerId();
                    packet.writeKickPlayerMessage(playerId);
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
            const entryList = this.playerEntries;
            let item = entryList.getFirstOrNextItem(1);
            if (item !== 0) {
              do {
                if (uint16(item.getPlayerId()) !== uint16(this.localPlayerId)) {
                  const packet = new CPacket().initPacket();
                  if (packet !== 0) {
                    const playerId = item.getPlayerId();
                    packet.writeKickPlayerMessage(playerId);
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
        const index = (scrollPos + ((((clickY - NG_LAYOUT.mapList.top) | 0) / LIST_ROW_HEIGHT) | 0)) | 0;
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
        const index = (scrollPos + ((((clickY - NG_LAYOUT.playerList.top) | 0) / LIST_ROW_HEIGHT) | 0)) | 0;
        const entryList = this.playerEntries;
        if (((entryList.items.getSignedCount() - 1) | 0) <= index) {
          return 0;
        }
        let rowIndex = 0;
        let item = entryList.getFirstOrNextItem(1);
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
          item = entryList.getFirstOrNextItem(0);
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
      this.gameTypeSpinner.dragThumb(px, py, flag);
      this.maxPlayersSpinner.dragThumb(px, py, 1);
      this.mapListScrollBar.dragThumb(px, py, 1);
      this.playerListScrollBar.dragThumb(px, py, 1);
      return this.startingMoneySpinner.dragThumb(px, py, 1);
    }

    // Original: sub_426150 at 0x426150
    // Only the low 16 bits of x and y are used. Hit-tests the point against the three button rectangles
    // (left, top, right, bottom per 16-byte entry): entry 0 counts only when hasSelectedPlayer != 0, entry 1 only when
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
      this.gameTypeSpinner.dragThumb(px, py, 0);
      this.maxPlayersSpinner.dragThumb(px, py, 0);
      this.mapListScrollBar.dragThumb(px, py, 0);
      this.playerListScrollBar.dragThumb(px, py, 0);
      return this.startingMoneySpinner.dragThumb(px, py, 0);
    }

    // Original: sub_426280 at 0x426280
    // Network message handler. PLAYER_ID → reads localPlayerId from the message, then the message is deleted.
    // NOTICE / PLAYER_INFO → the message is handed to the player list (not deleted). Other types → the message is
    // deleted.
    /** Handles a control packet: PLAYER_ID sets localPlayerId, NOTICE / PLAYER_INFO go to the player list. */
    handleControlMessage(message: CPacket) {
      let result: any = message.getControlMessageType();   // any: the message type, then the destructor's result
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
    // list entry whose session id equals registeredSessionId into titleText.
    /** Periodically re-announces the game, sends status/join packets and refreshes the title. */
    updateNetworkAnnouncements() {
      let result;
      const comm = G.app.getCommObject();
      const config = G.app.getConfig();
      const listServerLink = G.app.getListServerLink();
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
          infoWin.destroyInfoWindow();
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
          const sessionId = this.registeredSessionId;
          const clientId = (listComm as CCListCommunication).getClientId();
          announce.buildGameAnnounce(clientId, sessionId, gameKey, playerName, playerCount, maxPlayers, locationName, DEMO_GAME_TYPE, mapName, description);
        } else if (G.app.shouldUseServerComm() !== 0) {
          const serverPort = announceConfig.getServerPort();
          const hostAddress = announceConfig.getHostAddress();
          const description = this.gameDescriptionInput.getText();
          const mapName = this.getSelectedMapName(0);
          const gameType = announceConfig.getGameType();
          const locationName = announceConfig.getLocationName();
          const maxPlayers = this.getMaxPlayersValue();
          const playerCount = this.getPlayerEntryCount();
          const playerName = announceConfig.getPlayerName();
          const gameKey = this.registeredGameKey;
          const sessionId = this.registeredSessionId;
          const clientId = (listComm as CCListCommunication).getClientId();
          announce.buildGameAnnounceWithHost(clientId, sessionId, gameKey, playerName, playerCount, maxPlayers, locationName, gameType, mapName, description, hostAddress, serverPort);
        } else {
          const description = this.gameDescriptionInput.getText();
          const mapName = this.getSelectedMapName(0);
          const gameType = announceConfig.getGameType();
          const locationName = announceConfig.getLocationName();
          const maxPlayers = this.getMaxPlayersValue();
          const playerCount = this.getPlayerEntryCount();
          const playerName = announceConfig.getPlayerName();
          const gameKey = this.registeredGameKey;
          const sessionId = this.registeredSessionId;
          const clientId = (listComm as CCListCommunication).getClientId();
          announce.buildGameAnnounce(clientId, sessionId, gameKey, playerName, playerCount, maxPlayers, locationName, gameType, mapName, description);
        }
        listServerLink.enqueuePacket(announce);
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
        // no slot yet: the join request, until one was sent; a packet not sent is deleted
        let sent = false;
        if (this.isJoinRequestSent === 0) {
          statusPacket.writeJoinRequestMessage();
          result = (comm as GameCommunication).sendPacket(statusPacket);
          if (result !== 0) {
            this.isJoinRequestSent = 1;
            sent = true;
          }
        }
        if (!sent) {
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
          settingsPacket.writeGameSettingsMessage(DEMO_GAME_TYPE, maxPlayers, mapName, description, startingMoney, alliedVictory);
        } else {
          const alliedVictory = this.alliedVictory;
          result = this.startingMoneySpinner.getValue();
          const startingMoney = Math.imul(result, STARTING_MONEY_STEP);
          const description = this.gameDescriptionInput.getText();
          const mapName = this.getSelectedMapName(1);
          const maxPlayers = this.maxPlayersSpinner.getValue();
          const gameType = this.gameTypeSpinner.getValue();
          settingsPacket.writeGameSettingsMessage(gameType, maxPlayers, mapName, description, startingMoney, alliedVictory);
        }
        result = (comm as GameCommunication).sendPacket(settingsPacket);
        if (result === 0) {
          if (settingsPacket !== 0) {
            result = settingsPacket.destroy(1);
          }
        }
        if (this.pruneCounter > 0xf) {
          this.playerEntries.pruneStaleItems();
          this.pruneCounter = 0;
        } else {
          this.pruneCounter = (this.pruneCounter + 1) | 0;
        }
      }
      const gameList = G.app.getGameList();   // (the original tests it for NULL: never, it is a CApp member)
      let session = gameList.getFirstOrNextItem(1);
      if (session === 0) {
        return 0;
      }
      do {
        result = session.getSessionId();
        if (result === this.registeredSessionId) {
          result = session.getSessionComment();
          this.titleText = cString(result);
        }
        session = gameList.getFirstOrNextItem(0);
      } while (session !== 0);
      return 0;
    }

    // Original: sub_4262e0 at 0x4262e0
    // Network message handler (list server). A GAME_REGISTERED message → reads registeredSessionId and registeredGameKey
    // from it (readGameRegistered calls the id peerId; the game list knows the hosted game by it as its session id,
    // see updateNetworkAnnouncements). The message is always deleted.
    /** Reads a GAME_REGISTERED message into the screen's fields, then deletes the message. */
    handleRegistrationMessage(message: CDatagram) {
      let result: any = message.getMessageType();       // the message type, then the destructor's result
      if (result === DATAGRAM_TYPE.GAME_REGISTERED) {
        const registration = message.readGameRegistered();
        if (registration !== null) {
          this.registeredSessionId = registration.peerId;
          this.registeredGameKey = registration.gameKey;
        }
      }
      if ((message as CDatagram | 0) !== 0) {
        result = message.destroy(1);
      }
      return result;
    }
}
