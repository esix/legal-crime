// The "start network game" screen: the game sessions and servers lists, the joined game's player list and chat,
// a scrolling ticker text, and the reliable message queue to the joined host.
// serverStatus and joinedSlot are int16 fields. The ticker text is the global G.netTickerText;
// G.gameTypeNames holds 6 strings of TEXT_GROUP.START_NET.
// AREAS (startNetScreen/layout.ts) holds the screen areas and button sprite rectangles { left, top, right, bottom }
// (inclusive); every compare on it is signed.
// Original: size 0x2dc, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cbyte, int16, uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { CDatagram, CInfoWindow, DATAGRAM_TYPE, INFO_WINDOW_MODE, Rect, SockAddrIn } from "./classes.ts";
import { cString, crtOperatorDelete, format, memmove, memset } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { addChatLine, addOrUpdatePlayer, addPendingPacket, countPendingPackets, destroyChatLineList, destroyPlayerList, destroyReliableMessageList, hasChatMessageId, initChatLineList, initPlayerList, initReliableMessageList, pruneAbsentPlayers, removeAckedPacket, resendDuePackets } from "./lobby.ts";
import { NET_PORT } from "./sockets.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { drawAnimation, drawButtonHighlights, drawChatLines, drawConnectStatusPanel, drawLeavePanelOrFocusChat, drawLinkedServerComment, drawLobbyPlayers, drawOnlinePlayerCount, drawSelectedServerStatus, drawServerListPanel, drawSessionRows, drawTicker, redrawTickerStripEdges, updateHasChosenSession, updateListScrollRanges, updateServerStatusBlink } from "./startNetScreen/frame.ts";
import { AREAS, BUTTON_PRESS_SLEEP_MS, LOBBY_KEEPALIVE_MS, SERVER_BUTTON, SERVER_LIST, SERVER_SELECT_LOCK_MS, SESSION_LIST, SORT_COMMENT_HEADER, SORT_HOST_HEADER, SORT_OPTION_HEADER, SORT_PLAYERS_HEADER, TICKER_STRIP } from "./startNetScreen/layout.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { unportedHtons } from "./winsock.ts";
import type { Surface } from "../host/display.ts";
import type { CCListCommunication, CList, CLobbyChatLine, CLobbyPlayer, CPendingLobbyMessage, CScrollBar, CServerList, CTextWidget, CTickerTextList } from "./classes.ts";
// </imports>

// The setup the constructor gives each of the three list scroll bars (written out three times in the original): empty
// range, the step, vertical, the bar rectangle and the sprite rectangles of the thumb and the two buttons.
function setUpListScrollBar(bar: CScrollBar, step: number, left: number, top: number, right: number, bottom: number) {
  bar.setMaxValue(0);
  bar.setValue(0);
  bar.setStep(step);
  bar.setVertical(1);
  bar.setBarRect(left, top, right, bottom, 1);
  bar.setThumbSrcRect(0x122, 0, 0x136, 0x14);
  bar.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
  bar.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
}

// CStartNetScreen has no vtable; its member functions are methods of this class (create one with new CStartNetScreen()).
export class CStartNetScreen {
    // Fields in layout order (runtime/layouts.ts "CStartNetScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonsSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;
    declare hasChosenSession: number;
    declare isListServerConnected: number;         // the app's list-server link state (G.app.isListServerConnected()), refreshed by the constructor and checkServerReachable
    declare silentTickCount: number;
    declare isUnreachableWindowShown: number;
    declare sessionScrollBar: CScrollBar;
    declare tickerX: number;
    declare tickerCharIndex: number;
    declare tickerMessages: CTickerTextList;
    declare animFrame: number;
    declare lastAnimTick: number;
    declare serverList: CServerList;               // set by the constructor (the app's embedded server list)
    declare serverScrollBar: CScrollBar;
    declare isServerListOpen: number;
    declare onlinePlayerCount: number;
    declare serverStatus: number;
    declare lobbyScrollBar: CScrollBar;
    declare chatInput: CTextWidget;
    declare joinedSlot: number;
    declare keepaliveCounter: number;
    declare pruneCounter: number;
    declare chatLines: CList<CLobbyChatLine>;
    declare hostSockAddr: SockAddrIn;
    declare lobbyPlayers: CList<CLobbyPlayer>;
    declare messageSequence: number;
    declare pendingMessages: CList<CPendingLobbyMessage>;
    declare lastKeepaliveTick: number;
    declare leaveState: number;
    declare chosenButton: number;
    declare serverSelectTick: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_41f070 at 0x41f070
    /** Stores the server-reported player count shown on the screen; returns it. */
    setOnlinePlayerCount(playerCount: number) {
      this.onlinePlayerCount = playerCount | 0;
      return playerCount;
    }

    // Original: sub_433db0 at 0x433db0
    // Returns this. Also fills G.gameTypeNames[0..5] with strings 0..5 of TEXT_GROUP.START_NET.
    /** Ctor: builds widgets/lists, loads the TEXT_GROUP.START_NET game type names, sets scroll bars and the chat port. */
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
      if (G.app.isListServerConnected() !== 0) {
        this.isListServerConnected = 1;
      } else {
        this.isListServerConnected = 0;
      }
      this.silentTickCount = 0;
      this.isUnreachableWindowShown = 0;
      setUpListScrollBar(this.sessionScrollBar, 7, (SESSION_LIST.right + 5) | 0, SESSION_LIST.top, (SESSION_LIST.right + 0x19) | 0,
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
      setUpListScrollBar(this.serverScrollBar, 7, (SERVER_LIST.right + 3) | 0, SERVER_LIST.top, (SERVER_LIST.right + 0x17) | 0,
        SERVER_LIST.bottom);
      this.onlinePlayerCount = 0;
      memset(this.hostSockAddr, 0, 0x10);
      this.hostSockAddr.sinPort = unportedHtons(NET_PORT.LOBBY) & 0xffff;
      setUpListScrollBar(this.lobbyScrollBar, 6, 0xd9, 0x6d, 0xed, 0x138);
      const chatBox = this.chatInput;
      chatBox.configureTextBox(0x4f, 0xf3, 0x11b, 0x209, 0x66, 0x18);
      chatBox.setScrollWhenFull(0);
      chatBox.setText("");
      chatBox.setFocused(0);
      chatBox.setNextWidget(chatBox);
      chatBox.setPrevWidget(chatBox);
      this.keepaliveCounter = 0;
      this.joinedSlot = -1;
      this.pruneCounter = 0;
      this.messageSequence = 0;
      this.lastKeepaliveTick = 0;
      this.serverSelectTick = readTickCount() >>> 0;
      return this;
    }

    // Original: sub_434260 at 0x434260
    // Returns the last scroll bar destructor's result.
    /** Dtor: clears the surface fields, destroys embedded lists, widgets and the name list. */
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
      return this.sessionScrollBar.destructSlider();
    }

    // Original: sub_434322 at 0x434322
    /** Resets the chosen menu button to -1; returns this. */
    clearChosenButton() {
      this.chosenButton = -1;
      return this;
    }

    // Original: sub_434366 at 0x434366
    // If the chat input holds a non-empty string, builds a CDatagram message from it and queues it in
    // pendingMessages; then clears the input. Returns setText's result.
    /** Queues the typed chat text as a reliable LOBBY_CHAT to the joined host, then clears the input. */
    sendChatInput() {
      const text = this.chatInput.getText();
      const config = G.app.getConfig();
      G.app.getListCommunication();                       // kept: the original calls it and ignores the result
      if (cbyte(text, 0) !== 0) {
        let msg = new CDatagram().initDatagram();
        if (msg !== 0) {
          const seq = this.nextMessageSequence();
          const location = config.getLocationName();
          const playerName = config.getPlayerName();
          msg.buildLobbyChat(seq, int16(this.joinedSlot), playerName, location, text);
          msg.setPeerAddress(this.hostSockAddr);
          addPendingPacket(this.pendingMessages, msg, seq);
        }
      }
      return this.chatInput.setText("");
    }

    // Original: sub_434420 at 0x434420
    /** Clears the chat text input widget. */
    clearChatInput() {
      return this.chatInput.setText("");
    }

    // Original: sub_434440 at 0x434440
    /** Returns the outgoing message sequence counter and post-increments it. */
    nextMessageSequence() {
      const seq = this.messageSequence;
      this.messageSequence = (this.messageSequence + 1) | 0;
      return seq;
    }

    // Original: sub_434460 at 0x434460
    // Loads Pics\StartNet.bmp into backgroundSurface and Pics\StartNBu.bmp into buttonsSurface and hands them to the
    // three scroll bars. Returns 1, or 0 on failure.
    /** Loads StartNet.bmp and StartNBu.bmp surfaces and hands buttons to scroll bars; 1 on success. */
    loadScreenSurfaces() {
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
    // State machine on leaveState (-1/0/1) while joinedSlot >= 0: state 0 queues a LOBBY_LEAVE message in
    // pendingMessages and goes to state 1 (also when the datagram could not be allocated; it stays in state 0 when
    // the queue insert fails); state 1 resets chatLines,
    // joinedSlot, hostSockAddr and the state. Returns the result of the last call on each path, as the original.
    // Quirk of the original: state 1 does not wait for the leave to be acknowledged. It goes on while pendingMessages
    // is non-empty (the leave message is still queued, so on the next call) and waits only while the queue is empty.
    /** Leave state machine: queues a LOBBY_LEAVE, then resets chat, slot and host sockaddr. */
    stepLeaveGameHandshake() {
      let result: any = readTickCount();   // any: reused for a tick, the leave state, a count, a port, datagrams and statuses
      // sign of the 16-bit value
      if (int16(this.joinedSlot) < 0) {
        this.leaveState = -1;
        return result;
      }
      result = this.leaveState;
      if (result !== 0) {
        if (result !== 1) {
          return result;
        }
        result = countPendingPackets(this.pendingMessages);
        if ((result | 0) <= 0) {                          // (sic) waits while nothing is pending; see above
          return result;
        }
        this.chatLines.deleteAllItems();
        this.joinedSlot = -1;
        memset(this.hostSockAddr, 0, 0x10);
        result = unportedHtons(NET_PORT.LOBBY);
        this.hostSockAddr.sinPort = result & 0xffff;
        this.leaveState = -1;
        return result;
      }
      let msg: CDatagram | 0 = new CDatagram();
      result = msg;
      result = msg.initDatagram();
      msg = result;
      if (msg !== 0) {
        const seq = this.nextMessageSequence();
        const slot = this.getJoinedSlot();
        msg.buildLobbyLeave(seq, slot);
        msg.setPeerAddress(this.hostSockAddr);
        result = addPendingPacket(this.pendingMessages, msg, seq);
        if (result !== 0) {
          if ((msg as CDatagram | 0) !== 0) {
            result = msg.destroy(1);
          }
          return result;
        }
      }
      this.leaveState = 1;
      return result;
    }

    // Original: sub_434700 at 0x434700
    /** Runs the resend check on every queued reliable outgoing message. */
    resendPendingMessages() {
      return resendDuePackets(this.pendingMessages);
    }

    // Original: sub_434720 at 0x434720
    // Per-frame draw/update of the screen. Returns 3 when the back buffer or a surface is missing, else chosenButton
    // when leaveState < 0 after stepLeaveGameHandshake, else 0.
    /** Per-frame draw of session list, players, chat and buttons; returns chosen button or 0/3. */
    updateAndDraw() {
      const backBuffer = G.app.getBackBuffer();
      const gameList = G.app.getGameList();
      const packetQueue = G.app.getListServerLink();

      // ---- session scroll bar range from the game list ----
      updateListScrollRanges(this, gameList);

      // ---- blink cycle counter G.serverStatusBlinkCounter ----
      updateServerStatusBlink(this);

      const rect = new Rect();                         // stack-local SDK struct
      rect.left = 0;
      rect.top = 0;
      rect.right = 0x320;
      rect.bottom = 0x258;
      if (backBuffer === 0 || this.backgroundSurface === 0 || this.buttonsSurface === 0) {
        return 3;
      }

      // ---- hasChosenSession = any game list entry has its session chosen ----
      updateHasChosenSession(this, gameList);

      // ---- background blit, retried while the surface is lost / still drawing ----
      backBuffer.drawSurface(this.backgroundSurface, rect, 0, 0);

      // ---- button highlight blits ----
      drawButtonHighlights(this, backBuffer, rect);

      // ---- animation frame ----
      drawAnimation(this, backBuffer, rect);
      this.sessionScrollBar.draw();
      this.chatInput.draw();
      this.lobbyScrollBar.draw();

      // ---- status line of the selected server list entry ----
      drawSelectedServerStatus(this, backBuffer);

      // ---- lobby players, skipping the first lobbyScrollBar.getValue() entries ----
      drawLobbyPlayers(this, backBuffer);

      // ---- chat text lines (chatLines is a list of line groups) ----
      drawChatLines(this, backBuffer);

      // ---- session rows of the game list ----
      drawSessionRows(this, backBuffer, gameList);

      // ---- scrolling ticker text (G.netTickerText from tickerCharIndex, at tickerX) ----
      drawTicker(this, backBuffer);

      // ---- comment of the server list entry whose address matches the packet queue's server address ----
      drawLinkedServerComment(this, backBuffer, packetQueue);

      // ---- online player count text ----
      drawOnlinePlayerCount(this, backBuffer);
      redrawTickerStripEdges(this, backBuffer, rect);

      // ---- server list panel ----
      drawServerListPanel(this, backBuffer, rect);

      // ---- bottom message panel while there is no server reply ----
      drawConnectStatusPanel(this, backBuffer, rect);

      drawLeavePanelOrFocusChat(this, backBuffer, rect);

      this.stepLeaveGameHandshake();
      if (this.leaveState < 0) {
        return this.chosenButton;
      }
      return 0;
    }

    // Original: sub_435f75 at 0x435f75
    // x and y are read as zero-extended words. Every exit returns 0.
    /** Mouse click: selects session/player rows, toggles lists, presses buttons, sets sort mode. */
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
          let index = this.serverScrollBar.getValue();
          const rowOffset = ((mouseY - SERVER_LIST.top) | 0) / 0xf | 0;
          index = (index + rowOffset) | 0;
          // serverList points to a CServerList whose CList is its records
          if ((this.serverList.records.getCountSigned() | 0) <= index) {
            return 0;
          }
          let i = 0;
          let entry = this.serverList.iterateEntries(1);
          if (entry === 0) {
            return 0;
          }
          for (;;) {
            if (i === index) {
              G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
              // sign of the 16-bit value
              if (entry.isSelected() === 0 && int16(this.joinedSlot) >= 0) {
                this.serverSelectTick = readTickCount() >>> 0;
                this.leaveState = 0;
              }
              entry.setSelected(1);
              this.isServerListOpen = 0;
            } else {
              entry.setSelected(0);
            }
            i = (i + 1) | 0;
            entry = this.serverList.iterateEntries(0);
            if (entry === 0) {
              return 0;
            }
          }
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
        let index = this.sessionScrollBar.getValue();
        const rowOffset = ((mouseY - SESSION_LIST.top) | 0) / 0xf | 0;
        index = (index + rowOffset) | 0;
        if ((gameList.getItemCount() | 0) <= index) {
          return 0;
        }
        let entry = gameList.getFirstOrNextItem(1);
        let i = 0;
        this.hasChosenSession = i;
        if (entry !== 0) {
          for (;;) {
            if (i === index) {
              this.hasChosenSession = 1;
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
          if (!(button.left > mouseX) && !(uint16(x) > button.right) && !(mouseY < button.top) &&
              !(mouseY > button.bottom)) {
            let spriteRow = 9;
            if (i === 0) {
              spriteRow = 5;
            } else if (i === 1) {
              if (this.isListServerConnected === 0) {
                return 0;
              }
              spriteRow = 7;
            } else if (i === 2) {
              spriteRow = 9;
            }
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            const srcRect = new Rect();                    // stack-local SDK struct
            srcRect.left = AREAS[spriteRow].left;
            srcRect.top = AREAS[spriteRow].top;
            srcRect.right = AREAS[spriteRow].right;
            srcRect.bottom = AREAS[spriteRow].bottom;
            primary.drawSurface(this.buttonsSurface, srcRect, AREAS[i].left, AREAS[i].top);
            this.leaveState = 0;
            Sleep(BUTTON_PRESS_SLEEP_MS);
            this.chosenButton = (i + 1) | 0;
            return 0;
          }
          i = (i + 1) | 0;
        } while (i < 3);
      }
      const headerX = uint16(x);
      // sort mode buttons
      if (headerX >= SORT_HOST_HEADER.left && headerX <= SORT_HOST_HEADER.right && mouseY >= SORT_HOST_HEADER.top && mouseY <= SORT_HOST_HEADER.bottom) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        if (gameList.getSortMode() !== 0) {
          gameList.setSortMode(0);
        } else {
          gameList.setSortMode(2);
        }
        return 0;
      }
      if (headerX >= SORT_PLAYERS_HEADER.left && headerX <= SORT_PLAYERS_HEADER.right && mouseY >= SORT_PLAYERS_HEADER.top && mouseY <= SORT_PLAYERS_HEADER.bottom) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        gameList.setSortMode(3);
        return 0;
      }
      if (headerX >= SORT_OPTION_HEADER.left && headerX <= SORT_OPTION_HEADER.right && mouseY >= SORT_OPTION_HEADER.top && mouseY <= SORT_OPTION_HEADER.bottom) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        gameList.setSortMode(5);
        return 0;
      }
      if (headerX < SORT_COMMENT_HEADER.left || headerX > SORT_COMMENT_HEADER.right || mouseY < SORT_COMMENT_HEADER.top || mouseY > SORT_COMMENT_HEADER.bottom) {
        return 0;
      }
      G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
      gameList.setSortMode(4);
      return 0;
    }

    // Original: sub_436502 at 0x436502
    // x and y are read as words. Returns the last dragThumb result.
    /** Mouse release: forwards (x, y, released) to the three scroll bar widgets. */
    handleMouseUp(x: number, y: number) {
      const mouseX = uint16(x);
      const mouseY = uint16(y);
      this.sessionScrollBar.dragThumb(mouseX, mouseY, 1);
      this.serverScrollBar.dragThumb(mouseX, mouseY, 1);
      return this.lobbyScrollBar.dragThumb(mouseX, mouseY, 1);
    }

    // Original: sub_436560 at 0x436560
    // x and y are read as words. Returns nothing.
    /** Mouse move: tracks hovered button (hover sound) and drags the three scroll bars. */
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
          if (!(button.left > mouseX) && !(mouseX > button.right) && !(mouseY < button.top) &&
              !(mouseY > button.bottom)) {
            if (i !== 1 || this.isListServerConnected !== 0) {
              hovered = i;
            }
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
    // packet is a CDatagram. Returns the result of the last call on the path taken.
    /** Handles a lobby packet: acks lobby messages, chat lines, player list, ticker messages, acks; frees it. */
    handleNetworkPacket(packet: CDatagram) {
      const listComm = G.app.getListCommunication();
      // Original bug: readLobbySequence returns nothing when the packet is shorter than 4 bytes, and the original
      // then sends its stack garbage; 0 is sent here.
      const peerAddr = new SockAddrIn();
      if ((packet.getMessageType() | 0) >= DATAGRAM_TYPE.LOBBY_JOIN && (packet.getMessageType() | 0) < DATAGRAM_TYPE.LOBBY_ACK) {
        let reply = new CDatagram().initDatagram();
        if (reply !== 0) {
          const sequence = packet.readLobbySequence();
          packet.copyPeerAddressTo(peerAddr);
          reply.buildLobbyAck(sequence ?? 0);
          reply.setPeerAddress(peerAddr);
          if ((listComm as CCListCommunication).queueOutgoingMessage(reply) === 0) {
            if (reply !== 0) {
              reply.destroy(1);
            }
          }
        }
      }
      let result: any = packet.getMessageType();   // any: the message type, then 0 or the destructor's result
      if (result === DATAGRAM_TYPE.CONNECT_STATUS) {
        if (this.isListServerConnected === 0) {
          this.silentTickCount = 0;
        }
        const status = packet.readConnectStatus();
        if (status !== null) {
          this.serverStatus = status;
        }
      } else if (result === DATAGRAM_TYPE.TICKER_MESSAGE) {
        return this.tickerMessages.addItemIfAbsent(packet);
      } else if (result === DATAGRAM_TYPE.LIST_RECORD || result === DATAGRAM_TYPE.LIST_REMOVE) {
        return result;
      } else if (result === DATAGRAM_TYPE.LOBBY_PLAYER) {
        return addOrUpdatePlayer(this.lobbyPlayers, packet);
      } else if (result === DATAGRAM_TYPE.LOBBY_CHAT) {
        const info = packet.readLobbyChat();
        if (info !== null) {
          const chatList = this.chatLines;
          // the chat line keeps the record's sequence number, so a resent record (its ack was lost) is shown once
          if (hasChatMessageId(chatList, info.sequence) === 0) {
            addChatLine(chatList, format("%s: %s", info.name, info.text), info.sequence);
          }
        }
        result = 0;                                       // the original returns ReleaseDC's DD_OK here
      } else if (result === DATAGRAM_TYPE.LOBBY_ACK) {
        return removeAckedPacket(this.pendingMessages, packet);
      }
      if ((packet as CDatagram | 0) !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_4368a0 at 0x4368a0
    // Periodic connect/retry step. Returns the result of the last call on the path taken.
    /** Joins the selected server's lobby (LOBBY_JOIN), or every 5 s sends a LOBBY_PLAYER keep-alive and prunes players. */
    updateGameConnection() {
      const config = G.app.getConfig();
      G.app.getListCommunication();                       // kept: the original calls it and ignores the result
      if ((this.leaveState | 0) >= 0) {
        return pruneAbsentPlayers(this.lobbyPlayers);
      }
      let result;
      // sign of the 16-bit value
      if (int16(this.joinedSlot) >= 0) {
        result = readTickCount();
        if ((result | 0) <= ((this.lastKeepaliveTick + LOBBY_KEEPALIVE_MS) | 0)) {
          return result;
        }
        result = readTickCount();
        this.lastKeepaliveTick = result | 0;
        if ((this.keepaliveCounter | 0) > 2) {
          this.keepaliveCounter = 0;
          const keepalive = new CDatagram().initDatagram();
          result = keepalive;
          if (keepalive !== 0) {
            const seq = this.nextMessageSequence();
            const locationName = config.getLocationName();
            const playerName = config.getPlayerName();
            keepalive.buildLobbyPlayer(seq, int16(this.joinedSlot), playerName, locationName);
            keepalive.setPeerAddress(this.hostSockAddr);
            result = addPendingPacket(this.pendingMessages, keepalive, seq);
          }
        } else {
          this.keepaliveCounter = (this.keepaliveCounter + 1) | 0;
        }
        if ((this.pruneCounter | 0) > 3) {
          this.pruneCounter = 0;
          result = pruneAbsentPlayers(this.lobbyPlayers);
          return result;
        }
        this.pruneCounter = (this.pruneCounter + 1) | 0;
        return result;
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
        result = lastEntry;
        if (lastEntry !== 0) {
          result = lastEntry.setSelected(1);
        }
        return result;
      }
      const entryAddr = entry.getSockAddr();
      const hostAddr = this.hostSockAddr;
      memmove(hostAddr, entryAddr, 0x10);
      result = unportedHtons(NET_PORT.LOBBY);
      this.hostSockAddr.sinPort = result & 0xffff;
      this.joinedSlot = 0;
      const msg = new CDatagram().initDatagram();
      result = msg;
      if (msg !== 0) {
        const seq = this.nextMessageSequence();
        const locationName = config.getLocationName();
        const playerName = config.getPlayerName();
        msg.buildLobbyJoin(seq, playerName, locationName);
        msg.setPeerAddress(hostAddr);
        result = addPendingPacket(this.pendingMessages, msg, seq);
      }
      this.keepaliveCounter = 3;
      this.pruneCounter = 0;
      return result;
    }

    // Original: sub_436ae2 at 0x436ae2
    // Periodic state check. Returns the result of the last call on the path taken.
    /** Tracks server replies; after 5 silent ticks shows a 'server unreachable' info window. */
    checkServerReachable() {
      G.app.getListCommunication();                       // kept: the original calls these two getters and
      G.app.getGameList();                                // ignores the results
      if (G.app.isListServerConnected() !== 0) {
        this.silentTickCount = 0;
        this.isListServerConnected = 1;
      } else {
        this.isListServerConnected = 0;
      }
      this.silentTickCount = (this.silentTickCount + 1) | 0;
      let result: any = this.silentTickCount;   // any: a count, then flags, the new info window and call results
      if (!((result | 0) > 5 && this.isListServerConnected === 0 && this.isUnreachableWindowShown === 0)) {
        result = G.app.hasInfoWindow();
        if (result !== 0 && this.isListServerConnected !== 0 && this.isUnreachableWindowShown === 1) {
          result = G.app.replaceInfoWindow(0, INFO_WINDOW_MODE.NONE);
          this.isUnreachableWindowShown = 0;
        }
        return result;
      }
      this.isUnreachableWindowShown = 1;
      const newWindow = new CInfoWindow();
      result = newWindow;
      const titleText = G.stringTable.getString(TEXT_GROUP.START_NET, 0xf);   // "Error!"
      const infoWindow = newWindow.initInfoWindow(titleText, 1);
      result = infoWindow;
      if ((infoWindow as CInfoWindow | 0) === 0) {
        return result;
      }
      result = infoWindow.openWindow();
      if (result === 0) {
        if ((infoWindow as CInfoWindow | 0) === 0) {
          return result;
        }
        infoWindow.releaseSurface();
        result = crtOperatorDelete(infoWindow);
        return result;
      }
      const firstLineFormat = G.stringTable.getString(TEXT_GROUP.START_NET, 0x10);   // "Game list server doesn't answer!"
      const message = format(firstLineFormat);
      // sprintf with no extra arguments
      infoWindow.setBodyLine(0, message);
      const thirdLine = G.stringTable.getString(TEXT_GROUP.START_NET, 0x11);   // "Press OK to return to main menu!"
      infoWindow.setBodyLine(2, thirdLine);
      result = G.app.replaceInfoWindow(infoWindow, INFO_WINDOW_MODE.START_NET_TO_MAIN_MENU);
      return result;
    }

    // Original: sub_436c70 at 0x436c70
    /** Returns the int16 joined-game slot, sign-extended (-1 when not in a game). */
    getJoinedSlot() {
        return int16(this.joinedSlot);
    }
}

// Original: sub_434340 at 0x434340
// A member function of the screen in the original (like CJoinGameScreen.prepareSurfaces); a free function here,
// called by application/menuScreens.ts and windowMessages.ts.
/** Loads the start-net screen surfaces; returns 1 on success, else 0. */
export function prepareStartNetScreen(screen: CStartNetScreen) {
  const loaded = screen.loadScreenSurfaces();
  // 0 if loaded == 0, else 1
  return loaded === 0 ? 0 : 1;
}

