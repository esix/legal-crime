// The multiplayer "join game" lobby screen on the client side: game info sent by the host, the player list with
// pings, a chat/name input box, and the join/leave handshake with the host.
// The screen geometry is JOIN_LAYOUT below.
// Original: size 0x29c, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cbyte, int16, uint16, ult } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { CDatagram, CInfoWindow, CONTROL_MSG, CPacket, INFO_WINDOW_MODE, Rect } from "./classes.ts";
import { crtOperatorDelete, format } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { drawShadowedTextAligned, formatNumberWithSpaces } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import type { Surface } from "../host/display.ts";
import type { CCListCommunication, CGameList, CGameSessionInfo, CGameSetupPlayerList, CScrollBar, CTextWidget, GameCommunication } from "./classes.ts";
// </imports>

// Text style arguments of drawShadowedTextAligned: the font index (CApp.getFont), plus ALIGN_CENTER to centre the
// text on x, and the colour index of its table.
// TODO(r13): move to P5's text style module (FONT, ALIGN_CENTER, ALIGNED_TEXT_COLOR).
const FONT = { ARIAL14: 0, ARIAL16: 1, ARIAL24_BOLD: 2, ARIAL16_BOLD: 3, ARIAL28_BOLD: 4 } as const;
const ALIGN_CENTER = 100;
const ALIGNED_TEXT_COLOR = { GREEN: 0, RED: 1, YELLOW: 2, BLUE: 3, BROWN: 4, BROWN_NO_SHADOW: 5 } as const;

// Join screen layout (RECT table at 0x477890; inclusive bounds for hit tests).
const JOIN_LAYOUT = {
    leaveButton: { left: 301, top: 535, right: 501, bottom: 577 },   // also the button picture's position
    ownReadyMarkSrc: { left: 100, top: 84, right: 113, bottom: 106 },  // source rect in the buttons picture
    peerReadyMarkSrc: { left: 113, top: 84, right: 121, bottom: 99 },  // source rect in the buttons picture
    readyBox: { left: 35, top: 114, right: 71, bottom: 144 },          // toggles isReady; marks drawn at left + 0xc
    textBox: { left: 406, top: 115, right: 764, bottom: 143 },         // chat/name input; also the info-text column
    playerList: { left: 36, top: 150, right: 749, bottom: 270 },       // only top and bottom are used
};

// The starting cash shown until the host's game settings arrive (the new-game screen's default: 4 x 50000).
const DEFAULT_STARTING_CASH = 200000;

// Timings, in ms.
const READY_BLINK_MS = 250;               // the own ready mark blinks with this half-period while not ready
const BUTTON_PRESS_SLEEP_MS = 250;        // the pressed leave button stays on screen this long
const ADDRESS_POLL_MS = 5000;             // without a comm: the period of the join request to the list server
const HANDSHAKE_POLL_MS = 1000;           // with a comm: the period of the join request / status packet to the host
// A player whose ping is at most PING_GOOD_MS is drawn in colour 0, at most PING_FAIR_MS in colour 2, else 1.
const PING_GOOD_MS = 1000;
const PING_FAIR_MS = 1500;

// CJoinGameScreen has no vtable; its member functions are methods of this class (create one with new CJoinGameScreen()).
export class CJoinGameScreen {
    // Fields in layout order (runtime/layouts.ts "CJoinGameScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;
    declare playerListScrollBar: CScrollBar;
    declare nameInput: CTextWidget;
    declare playerSlotId: number;
    declare playerList: CGameSetupPlayerList;
    declare pruneCounter: number;
    declare mapName: string;
    declare gameDescription: string;
    declare maxPlayers: number;
    declare gameMode: number;
    declare isReady: number;
    declare lastPollTick: number;
    declare pollAttempts: number;
    declare blinkState: number;
    declare blinkTick: number;
    declare startingCash: number;
    declare hostAlliedVictory: number;
    declare joinRequestSent: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_417860 at 0x417860
    /** Ctor: builds scroll bar, chat input and player list; resets game info and timers. */
    initJoinGameScreen(): this {
      this.playerListScrollBar.initScrollBar();
      this.nameInput.initTextWidget();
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
      scrollBar.setBarRect(0x2f0, 0x93, 0x304, 0x116, 1);
      scrollBar.setThumbSrcRect(0x28, 0x54, 0x3c, 0x6c);
      scrollBar.setDecButtonSrcRects(0, 0x54, 0x14, 0x6c, 0x14);
      scrollBar.setIncButtonSrcRects(0x3c, 0x54, 0x50, 0x68, 0x14);
      const input = this.nameInput;
      input.configureTextBox(0x28, JOIN_LAYOUT.textBox.left, JOIN_LAYOUT.textBox.top, (JOIN_LAYOUT.textBox.right - JOIN_LAYOUT.textBox.left) | 0, 2,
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
      this.gameMode = 0;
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
    // Returns the scroll bar destructor's result.
    /** Dtor: clears the surface fields, destroys the player list and both widgets. */
    destroyJoinGameScreen() {
      G.app.setFocusedWidget(0);
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.playerList.destroySetupPlayerList();
      this.nameInput.destructTextBox();
      return this.playerListScrollBar.destructSlider();
    }

    // Original: sub_417ae6 at 0x417ae6
    // Returns the focused widget, or setText's result when the text is cleared.
    /** Clears the chat input if it currently has keyboard focus. */
    clearFocusedChatInput() {
      const focused = G.app.getFocusedWidget();
      const input = this.nameInput;
      if (focused === input) {
        return input.setText("");
      }
      return focused;
    }

    // Original: sub_417b13 at 0x417b13
    /** Loads JoinGame.bmp and JoinGaBu.bmp surfaces and hands buttons to the scroll bar; 1 on success. */
    loadScreenSurfaces() {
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
    // Updates the scroll range from the list count, blits the background, the hovered button and the blinking
    // button, draws both widgets, then the game info texts and the visible list rows, then blits a ready marker per
    // visible row, and finally removes every other player whose ping is 0.
    // Always returns 0.
    /** Draws background, buttons, game info and player rows; drops players that stopped responding. */
    drawFrame() {
      const backBuffer = G.app.getBackBuffer();
      const comm = G.app.getCommObject();
      // count of the player list's embedded CList
      const res = (this.playerList.items.getSignedCount() + -8) | 0;
      let count = res;
      if (res > 0) {
        const scrollBar = this.playerListScrollBar;
        scrollBar.setMaxValue(res);
        if ((scrollBar.getValue() | 0) > count) {
          scrollBar.setValue(count);
        }
      } else {
        const emptyScrollBar = this.playerListScrollBar;
        emptyScrollBar.setMaxValue(0);
        emptyScrollBar.setValue(0);
      }
      this.playerListScrollBar.autoRepeatPressedButton();
      const srcRect = new Rect();                          // left, top, right, bottom
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x320;
      srcRect.bottom = 0x258;
      if (backBuffer === 0) {
        return 0;
      }
      if (this.backgroundSurface === 0) {
        return 0;
      }
      if (this.buttonSurface === 0) {
        return 0;
      }
      let entry;
      entry = backBuffer.drawSurface(this.backgroundSurface, srcRect, 0, 0);
      if (this.hoveredButton === 0) {
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 0xc8;
        srcRect.bottom = 0x2a;
        backBuffer.drawSurface(this.buttonSurface, srcRect, JOIN_LAYOUT.leaveButton.left, JOIN_LAYOUT.leaveButton.top);
      }
      if (uint16(this.isReady) === 1 || this.blinkState !== 0) {
        srcRect.left = JOIN_LAYOUT.ownReadyMarkSrc.left;
        srcRect.top = JOIN_LAYOUT.ownReadyMarkSrc.top;
        srcRect.right = JOIN_LAYOUT.ownReadyMarkSrc.right;
        srcRect.bottom = JOIN_LAYOUT.ownReadyMarkSrc.bottom;
        backBuffer.drawSurface(this.buttonSurface, srcRect, (JOIN_LAYOUT.readyBox.left + 0xc) | 0, (JOIN_LAYOUT.readyBox.top + 4) | 0);
      }
      if ((readTickCount() | 0) > ((this.blinkTick + READY_BLINK_MS) | 0)) {
        this.blinkTick = readTickCount() >>> 0;
        this.blinkState = (1 - this.blinkState) | 0;
      }
      this.nameInput.draw();
      this.playerListScrollBar.draw();
      // 0x54-byte stack buffer in the original
      let text = "";
      drawShadowedTextAligned(backBuffer, G.gameTypeNames[this.gameMode], 0x147, 0x155, 0xc8, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      drawShadowedTextAligned(backBuffer, this.mapName, 0x147, 0x133, 0x24a, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      // "%ld"
      text = format("%ld", this.maxPlayers);
      drawShadowedTextAligned(backBuffer, text, 0x147, 0x177, 0x64, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      const cashText = formatNumberWithSpaces(this.startingCash);
      drawShadowedTextAligned(backBuffer, cashText, 0x147, 0x199, 0xc8, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      // the host's allied-victory switch, as "Yes" / "No"
      if (this.hostAlliedVictory !== 0) {
        // sprintf with the table string as format, no further arguments
        text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0));   // "Yes"
      } else {
        text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 1));   // "No"
      }
      drawShadowedTextAligned(backBuffer, text, 0x147, 0x1bb, 0x64, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      drawShadowedTextAligned(backBuffer, this.gameDescription, 0x148, 0x1de, 0x1bd, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      const playerName = G.app.getConfig().getPlayerName();
      drawShadowedTextAligned(backBuffer, playerName, 0x4f, 0x73, 0xdc, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      let rowY = JOIN_LAYOUT.playerList.top;
      count = 0;
      const skipList = this.playerList;
      entry = skipList.getFirstOrNextItem(1);
      if (entry !== 0 && (this.playerListScrollBar.getValue() | 0) > 0) {
        do {
          count = (count + 1) | 0;
          entry = skipList.getFirstOrNextItem(0);
          if (entry === 0) break;
        } while ((this.playerListScrollBar.getValue() | 0) > count);
      }
      if (entry !== 0 && ((JOIN_LAYOUT.playerList.bottom + -0xe) | 0) > rowY) {
        const rowList = this.playerList;
        for (;;) {
          if (uint16(entry.getPlayerId()) === uint16(this.playerSlotId)) {
            text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 5));   // "None"
            drawShadowedTextAligned(backBuffer, text, 0x12b, 0x73, 0x5f, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
          } else {
            let nameColor;
            if (entry.isDemoPlayer() !== 0) {
              nameColor = ALIGNED_TEXT_COLOR.RED;
            } else {
              nameColor = ALIGNED_TEXT_COLOR.YELLOW;
            }
            if (cbyte(entry.getPlayerName(), 0) !== 0) {
              if (entry.isDemoPlayer() !== 0) {
                // UNVERIFIED: the original can overflow the 0x54-byte stack buffer here (unbounded sprintf of a
                // packet string)
                const entryName = entry.getPlayerName();
                text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 2), entryName);   // "%s (demo)"
              } else {
                // "%s"
                // UNVERIFIED: the original can overflow the 0x54-byte stack buffer here
                text = format("%s", entry.getPlayerName());
              }
            } else {
              text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 3));   // "Unknown"
            }
            drawShadowedTextAligned(backBuffer, text, 0x4f, rowY, 0xdc, FONT.ARIAL16, nameColor);
            let ping = 0;
            if (comm === 0) {
              text = format(G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 4));   // "None"
            } else {
              const playerId = entry.getPlayerId();
              ping = comm.getPlayerPing(playerId);
              text = format("%ld", ping);
            }
            if ((ping | 0) <= PING_GOOD_MS) {
              drawShadowedTextAligned(backBuffer, text, 0x12b, rowY, 0x5f, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
            } else if ((ping | 0) <= PING_FAIR_MS) {
              drawShadowedTextAligned(backBuffer, text, 0x12b, rowY, 0x5f, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
            } else {
              drawShadowedTextAligned(backBuffer, text, 0x12b, rowY, 0x5f, FONT.ARIAL16, ALIGNED_TEXT_COLOR.RED);
            }
            if (cbyte(entry.getInfoText(), 0) !== 0) {
              // UNVERIFIED: the original can overflow the 0x54-byte stack buffer here
              text = format("%s", entry.getInfoText());
              drawShadowedTextAligned(backBuffer, text, JOIN_LAYOUT.textBox.left, rowY, (JOIN_LAYOUT.textBox.right - JOIN_LAYOUT.textBox.left) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
            }
            rowY = (rowY + 0xf) | 0;
          }
          entry = rowList.getFirstOrNextItem(0);
          if (entry === 0) break;
          if (!(((JOIN_LAYOUT.playerList.bottom + -0xe) | 0) > rowY)) break;
        }
      }
      rowY = JOIN_LAYOUT.playerList.top;
      count = 0;
      const markSkipList = this.playerList;
      entry = markSkipList.getFirstOrNextItem(1);
      if (entry !== 0 && (this.playerListScrollBar.getValue() | 0) > 0) {
        do {
          count = (count + 1) | 0;
          entry = markSkipList.getFirstOrNextItem(0);
          if (entry === 0) break;
        } while ((this.playerListScrollBar.getValue() | 0) > count);
      }
      if (entry !== 0 && ((JOIN_LAYOUT.playerList.bottom + -0xe) | 0) > rowY) {
        const markList = this.playerList;
        do {
          if (uint16(entry.getPlayerId()) !== uint16(this.playerSlotId)) {
            if (uint16(entry.getReadyFlag()) !== 0) {
              srcRect.left = JOIN_LAYOUT.peerReadyMarkSrc.left;
              srcRect.top = JOIN_LAYOUT.peerReadyMarkSrc.top;
              srcRect.right = JOIN_LAYOUT.peerReadyMarkSrc.right;
              srcRect.bottom = JOIN_LAYOUT.peerReadyMarkSrc.bottom;
              backBuffer.drawSurface(this.buttonSurface, srcRect, (JOIN_LAYOUT.readyBox.left + 0xc) | 0, rowY);
            }
            rowY = (rowY + 0xf) | 0;
          }
          entry = markList.getFirstOrNextItem(0);
          if (entry === 0) break;
        } while (((JOIN_LAYOUT.playerList.bottom + -0xe) | 0) > rowY);
      }
      const pruneList = this.playerList;
      entry = pruneList.getFirstOrNextItem(1);
      if (entry === 0) {
        return 0;
      }
      for (;;) {
        if (uint16(entry.getPlayerId()) !== uint16(this.playerSlotId)) {
          const playerId = entry.getPlayerId();
          if ((comm as GameCommunication).getPlayerPing(playerId) === 0) {
            pruneList.deleteFirstItem();
            entry = pruneList.getFirstOrNextItem(1);
            if (entry === 0) {
              return 0;
            }
            continue;
          }
        }
        entry = pruneList.getFirstOrNextItem(0);
        if (entry === 0) {
          return 0;
        }
      }
    }

    // Original: sub_418500 at 0x418500
    // x and y are read as unsigned 16-bit values; the compares against the RECT table are signed.
    // Returns 0, or 1 after the leave button (JOIN_LAYOUT.leaveButton) was pressed.
    /** Click: focuses chat, scrolls, toggles the ready flag, or leaves (sends notice, returns 1). */
    handleMouseDown(x: number, y: number) {
      const mx = uint16(x);
      const my = uint16(y);
      const primary = G.app.getPrimarySurface();
      const comm = G.app.getCommObject();
      if (this.nameInput.containsPoint(mx, my) !== 0) {
        const focused = G.app.getFocusedWidget();
        if (focused !== 0) {
          focused.setFocused(0);
        }
        const input = this.nameInput;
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
        srcRect.top = 0x2a;
        srcRect.right = 0xc8;
        srcRect.bottom = 0x54;
        primary.drawSurface(this.buttonSurface, srcRect, JOIN_LAYOUT.leaveButton.left, JOIN_LAYOUT.leaveButton.top);
        if (comm !== 0) {
          let packet = new CPacket().initPacket();
          if (packet !== 0) {
            const slotId = int16(this.playerSlotId);             // signed 16-bit test below
            if (slotId > 0) {
              const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 6);   // "Neah, leaving!"
              const playerName = G.app.getConfig().getPlayerName();
              packet.writeNoticeMessage(playerName, str, slotId);
            } else {
              const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 7);   // "Neah, leaving!"
              const playerName = G.app.getConfig().getPlayerName();
              packet.writeNoticeMessage(playerName, str, 0);
            }
            if (comm.sendPacket(packet) === 0) {
              if (packet !== 0) {
                packet.destroy(1);
              }
            }
          }
        }
        Sleep(BUTTON_PRESS_SLEEP_MS);
        return 1;
      }
      if (mx >= JOIN_LAYOUT.readyBox.left && mx <= JOIN_LAYOUT.readyBox.right && my >= JOIN_LAYOUT.readyBox.top && my <= JOIN_LAYOUT.readyBox.bottom) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        // only the low word of the result is stored
        this.isReady = ((1 - this.isReady) << 16) >> 16;
        return 0;
      }
      return 0;
    }

    // Original: sub_418741 at 0x418741
    /** Mouse release: forwards (x, y, released) to the scroll bar widget. */
    handleMouseUp(x: number, y: number) {
      return this.playerListScrollBar.dragThumb(uint16(x), uint16(y), 1);
    }

    // Original: sub_418765 at 0x418765
    // hoveredButton = 0 inside JOIN_LAYOUT.leaveButton, else -1 (OverButton.wav on entering).
    /** Mouse move: tracks the hovered leave button (hover sound) and drags the scroll bar. */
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
      return this.playerListScrollBar.dragThumb(mx, uint16(y), 0);
    }

    // Original: sub_4187d7
    // Dispatches on the control message type. Except for PLAYER_INFO and NOTICE (handed to the player list), the
    // packet is deleted at the end. (The original switches through a jump table on type - PLAYER_ID;
    // getControlMessageType returns an int32, so a switch on the type takes the same case.)
    /** Dispatches a host control packet (slot id, game info, player list, kick, abort); frees it. */
    handleNetworkPacket(packet: CPacket) {
      const comm = G.app.getCommObject();
      const kickedGames = G.app.getKickedGames();
      const peers = G.app.getGameList();
      // res holds values of several types (one register in the original); most paths return its last value.
      let res: any = packet.getControlMessageType();
      let infoWin: CInfoWindow | 0 = 0;                    // written before every read
      switch (res) {
        case CONTROL_MSG.PLAYER_ID: {
          const slotId = packet.readPlayerIdMessage();
          if (slotId !== null) {
            this.playerSlotId = slotId;
          }
          break;
        }
        case CONTROL_MSG.PLAYER_INFO:
        case CONTROL_MSG.NOTICE: {
          return this.playerList.applyPlayerPacket(packet);          // the message is kept by the list
        }
        case CONTROL_MSG.GAME_SETTINGS: {
          // A field the message does not reach keeps its value.
          // UNVERIFIED: the allied-victory flag is an uninitialised local in the original when it is not reached; 0
          // here.
          const settings = packet.readGameSettingsMessage();
          this.gameMode = settings.gameMode ?? this.gameMode;
          this.maxPlayers = settings.maxPlayers ?? this.maxPlayers;
          this.mapName = settings.mapName ?? this.mapName;
          this.gameDescription = settings.description ?? this.gameDescription;
          this.startingCash = settings.startingCash ?? this.startingCash;
          if ((settings.alliedVictory ?? 0) !== 0) {
            this.hostAlliedVictory = 1;
          } else {
            this.hostAlliedVictory = 0;
          }
          res = 0;
          this.mapName = this.mapName.slice(0, 0x31);
          this.gameDescription = this.gameDescription.slice(0, 0xff);
          break;
        }
        case CONTROL_MSG.KICK_PLAYER: {
          const kickedId = packet.readKickPlayerMessage();
          if (kickedId === null) break;
          if (uint16(this.playerSlotId) !== uint16(kickedId)) break;
          const kickWindow = new CInfoWindow();
          res = kickWindow;
          const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 8);   // "Info"
          infoWin = kickWindow.initInfoWindow(str, 1);
          res = infoWin;
          if ((infoWin as CInfoWindow | 0) === 0) break;
          res = infoWin.openWindow();
          if (res === 0) {
            res = discardPacketInfoWindow(infoWin, res);
            break;
          }
          infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 9));   // "You were kicked out from game!"
          infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xa));   // "Click OK to return to game list"
          res = G.app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
          if (comm !== 0) {
            const newPacket = new CPacket();
            res = newPacket;
            const notice: CPacket | 0 = newPacket.initPacket();
            res = notice;
            if (notice !== 0) {
              const slotId = int16(this.playerSlotId);           // signed 16-bit test below
              if (slotId > 0) {
                const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xb);   // "Neah, leaving!"
                const playerName = G.app.getConfig().getPlayerName();
                res = notice.writeNoticeMessage(playerName, str as string, slotId);
              } else {
                const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xc);   // "Neah, leaving!"
                const playerName = G.app.getConfig().getPlayerName();
                res = notice.writeNoticeMessage(playerName, str as string, 0);
              }
              res = comm.sendPacket(notice);
              if (res === 0) {
                if ((notice as CPacket | 0) !== 0) {
                  res = notice.destroy(1);
                }
              }
            }
          }
          // the chosen game is the one we were kicked from
          let session: CGameSessionInfo | 0 = peers.getFirstOrNextItem(1);
          res = session;
          if (session !== 0) {
            res = session.isSessionChosen();
            if (res === 0) {
              do {
                session = peers.getFirstOrNextItem(0);
                res = session;
                if (session === 0) break;
                res = session.isSessionChosen();
              } while (res === 0);
            }
          }
          if (session === 0) break;
          res = kickedGames.recordKick(session);
          break;
        }
        case CONTROL_MSG.GAME_FULL: {
          const fullWindow = new CInfoWindow();
          res = fullWindow;
          const str = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xd);   // "Info"
          infoWin = fullWindow.initInfoWindow(str, 1);
          res = infoWin;
          if ((infoWin as CInfoWindow | 0) === 0) break;
          res = infoWin.openWindow();
          if (res === 0) {
            res = discardPacketInfoWindow(infoWin, res);
            break;
          }
          infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xe));   // "You can't join game. Maximum"
          infoWin.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0xf));   // "player amount exceeded!"
          infoWin.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x10));   // "Click OK to return to game list!"
          res = G.app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
          break;
        }
        default:                                          // CHAT, DROP_PLAYER, TARGETED_CHAT and any other type
          break;
      }
      if ((packet as CPacket | 0) !== 0) {
        res = packet.destroy(1);
      }
      return res;
    }

    // Original: sub_418b30 at 0x418b30
    // Returns the last value computed on each path; the only caller ignores it.
    /** Polls joining: resends connect/join requests on timers, shows timeout info windows. */
    updateJoinHandshake() {
      // res holds values of several types (one register in the original); each path returns its last value.
      let res: any;
      const comm = G.app.getCommObject();
      const config = G.app.getConfig();
      const listComm = G.app.getListCommunication();
      res = G.app.getGameList();
      const gameList: CGameList = res;
      if (comm === 0) {
        if (this.pollAttempts > 5) {
          res = G.app.hasInfoWindow();
          if (res !== 0) {
            return res;
          }
          res = new CInfoWindow();
          let errorWindow: CInfoWindow | 0 = res;
          if (errorWindow) {
            res = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x11);   // "Error"
            res = errorWindow.initInfoWindow(res, 1);
            errorWindow = res;
          }
          if (errorWindow === 0) {
            return res;
          }
          res = errorWindow.openWindow();
          if (res === 0) {
            return discardHandshakeInfoWindow(errorWindow, res);
          }
          res = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x12);   // "Problem with list server!"
          res = errorWindow.setBodyLine(0, res);
          res = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x13);   // "Can't get game's ip address!"
          res = errorWindow.setBodyLine(1, res);
          res = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x14);   // "Click OK to return to game list"
          res = errorWindow.setBodyLine(3, res);
          res = G.app.replaceInfoWindow(errorWindow, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
          return res;
        }
        res = readTickCount();
        let deadline = (this.lastPollTick + ADDRESS_POLL_MS) | 0;
        if ((res | 0) <= deadline) {
          return res;
        }
        res = readTickCount();
        this.lastPollTick = res >>> 0;
        if (listComm === 0) {
          return res;
        }
        res = gameList.getFirstOrNextItem(1);
        let session: CGameSessionInfo | 0 = res;
        if (session !== 0) {
          res = session.isSessionChosen();
          if (res === 0) {
            for (;;) {
              res = gameList.getFirstOrNextItem(0);
              session = res as CGameSessionInfo | 0;
              if (session === 0) {
                break;
              }
              res = session.isSessionChosen();
              if (res !== 0) {
                break;
              }
            }
          }
        }
        if (session === 0) {
          return res;
        }
        res = new CDatagram();
        let request: CDatagram | 0 = res;
        if (request) {
          res = request.initDatagram();
          request = res;
        }
        if (request === 0) {
          return res;
        }
        const clientId = listComm.getClientId();
        res = session.getSessionId();
        request.buildListJoinRequest(res, clientId);
        res = session.getHostAddress();
        res = request.setPeerAddress(res);
        res = listComm.queueOutgoingMessage(request);
        this.pollAttempts = (this.pollAttempts + 1) | 0;
        return res;
      }
      res = G.app.hasInfoWindow();
      if (res !== 0) {
        return res;
      }
      res = readTickCount();
      let deadline = (this.lastPollTick + HANDSHAKE_POLL_MS) | 0;
      if ((res | 0) <= deadline) {
        return res;
      }
      res = readTickCount();
      this.lastPollTick = res >>> 0;
      res = new CPacket();
      let packet: CPacket | 0 = res;
      if (packet) {
        res = packet.initPacket();
        packet = res;
      }
      if (packet === 0) {
        return res;
      }
      if (this.playerSlotId >= 1) {
        const myClientId = (listComm as CCListCommunication).getClientId();
        // the callee reads only the low word
        const readyFlag = this.isReady;
        const inputText = this.nameInput.getText();
        const playerName = config.getPlayerName();
        // the callee reads only the low word of playerSlotId
        res = packet.writePlayerInfoMessage(this.playerSlotId, playerName, 0, inputText as string, readyFlag, myClientId);
        res = comm.sendPacket(packet);
        if (res === 0) {
          if ((packet as CPacket | 0) !== 0) {
            res = packet.destroy(1);
          }
        }
        if (this.pruneCounter > 0xf) {
          res = this.playerList.pruneStaleItems();
          this.pruneCounter = 0;
          return res;
        }
        this.pruneCounter = (this.pruneCounter + 1) | 0;
        return res;
      }
      if (this.pollAttempts > 0x19) {
        res = G.app.hasInfoWindow();
        if (res !== 0) {
          return res;
        }
        // the packet is not deleted on this path
        res = new CInfoWindow();
        let errorWindow: CInfoWindow | 0 = res;
        if (errorWindow) {
          res = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x15);   // "Error"
          res = errorWindow.initInfoWindow(res, 1);
          errorWindow = res;
        }
        if (errorWindow === 0) {
          return res;
        }
        res = errorWindow.openWindow();
        if (res === 0) {
          return discardHandshakeInfoWindow(errorWindow, res);
        }
        res = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x16);   // "Can't get connection to game!"
        res = errorWindow.setBodyLine(0, res);
        res = G.stringTable.getString(TEXT_GROUP.JOIN_GAME, 0x17);   // "Click OK to return to game list"
        res = errorWindow.setBodyLine(2, res);
        res = G.app.replaceInfoWindow(errorWindow, INFO_WINDOW_MODE.BACK_TO_GAME_LIST);
        return res;
      }
      this.pollAttempts = (this.pollAttempts + 1) | 0;
      if (this.joinRequestSent === 0) {
        res = packet.writeJoinRequestMessage();
        res = comm.sendPacket(packet);
        if (res !== 0) {
          this.joinRequestSent = 1;
          return res;
        }
      }
      if ((packet as CPacket | 0) === 0) {
        return res;
      }
      res = packet.destroy(1);
      return res;
    }

    // Original: sub_41f160 at 0x41f160
    /** Returns the embedded player list object. */
    getPlayerSlotList() {
      return this.playerList;
    }

    // Original: sub_417ac0 at 0x417ac0
    /** Touches the primary surface and loads screen surfaces; returns 1 on success, else 0. */
    prepareSurfaces() {
      const loaded = this.loadScreenSurfaces();
      return ult(loaded, 1) ? 0 : 1;
    }
}

// Helper (not an original function): the shared tail of handleNetworkPacket (at 0x418b10) when opening an info
// window failed.
function discardPacketInfoWindow(infoWin: CInfoWindow | 0, res: number) {
  if (infoWin === 0) {
    return res;
  }
  infoWin.releaseSurface();
  crtOperatorDelete(infoWin);
  // UNVERIFIED: the original carries operator delete's leftover value (p - 4) onward; the port returns 0 here.
  // No caller reads handleNetworkPacket's result.
  return 0;
}

// Helper (not an original function): the shared tail of updateJoinHandshake (at 0x418eec) when opening an info
// window failed (res is that result, 0).
function discardHandshakeInfoWindow(infoWin: CInfoWindow | 0, res: number) {
  if (infoWin) {
    res = infoWin.releaseSurface();
    crtOperatorDelete(infoWin);
    // UNVERIFIED: the original returns operator delete's leftover value (p - 4), which cannot be represented; the
    // port returns 0 here. The only caller ignores updateJoinHandshake's result.
    return 0;
  }
  return res;
}

