// The "start network game" screen: the game sessions and servers lists, the joined game's player list and chat,
// a scrolling ticker text, and the reliable message queue to the joined host.
// serverStatus and joinedSlot are int16 fields. The ticker text is the global G.netTickerText;
// G.gameTypeNames holds 6 strings of TEXT_GROUP.START_NET.
// AREAS (below) holds the screen areas and button sprite rectangles { x, y, x2, y2 }; every compare on it is signed.
// Original: size 0x2dc, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { fillRect, textWidth } from "../host/draw.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cadd, cbyte, highInt16, highUint16, int16, rd32, ugt, uint16, ult } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { CDatagram, CInfoWindow, CONNECT_STATUS, DATAGRAM_TYPE, INFO_WINDOW_MODE, Rect, SockAddrIn } from "./classes.ts";
import { cString, crtOperatorDelete, format, memmove, memset, strlen } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { addChatLine, addOrUpdatePlayer, addPendingPacket, countLobbyPlayers, countPendingPackets, destroyChatLineList, destroyPlayerList, destroyReliableMessageList, hasChatMessageId, initChatLineList, initPlayerList, initReliableMessageList, iterateChatLines, iteratePlayerList, pruneAbsentPlayers, removeAckedPacket, resendDuePackets, sumChatLineCounts } from "./lobby.ts";
import { NET_PORT } from "./sockets.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { drawShadowedTextAligned } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { unportedHtons } from "./winsock.ts";
import type { Surface } from "../host/display.ts";
import type { CCListCommunication, CList, CLobbyChatLine, CLobbyPlayer, CPendingLobbyMessage, CScrollBar, CServerList, CTextWidget, CTickerTextList } from "./classes.ts";
// </imports>

// Text style arguments of drawShadowedTextAligned: the font index (CApp.getFont), plus ALIGN_CENTER to centre the
// text on x, and the colour index of its table.
// TODO(r13): move to P5's text style module (FONT, ALIGN_CENTER, ALIGNED_TEXT_COLOR).
const FONT = { ARIAL14: 0, ARIAL16: 1, ARIAL24_BOLD: 2, ARIAL16_BOLD: 3, ARIAL28_BOLD: 4 } as const;
const ALIGN_CENTER = 100;
const ALIGNED_TEXT_COLOR = { GREEN: 0, RED: 1, YELLOW: 2, BLUE: 3, BROWN: 4, BROWN_NO_SHADOW: 5 } as const;

// Screen areas and button sprite rectangles { x, y, x2, y2 } (table at 0x488a48, 16-byte rows).
// Rows 0..2 are the three bottom buttons (the hover/click code indexes them by button number); the other rows used by
// index are source rectangles in buttonsSurface (4/5: button 0 hovered/pressed, 6/7: button 1, 8/9: button 2,
// 10: button 0 enabled, 17: button 1 enabled). Rows 12 and 18 are not read.
const AREAS = [
  { x: 35, y: 539, x2: 234, y2: 581 },    // 0: button 0
  { x: 301, y: 539, x2: 500, y2: 581 },   // 1: button 1
  { x: 569, y: 539, x2: 768, y2: 581 },   // 2: button 2
  { x: 36, y: 378, x2: 747, y2: 498 },    // 3: game session list
  { x: 402, y: 288, x2: 600, y2: 330 },   // 4: sprite, button 0 hovered
  { x: 402, y: 330, x2: 600, y2: 372 },   // 5: sprite, button 0 pressed
  { x: 402, y: 414, x2: 600, y2: 456 },   // 6: sprite, button 1 hovered
  { x: 402, y: 456, x2: 600, y2: 498 },   // 7: sprite, button 1 pressed
  { x: 402, y: 498, x2: 600, y2: 540 },   // 8: sprite, button 2 hovered
  { x: 402, y: 540, x2: 600, y2: 582 },   // 9: sprite, button 2 pressed
  { x: 402, y: 246, x2: 600, y2: 288 },   // 10: sprite, button 0 enabled
  { x: 35, y: 340, x2: 141, y2: 364 },    // 11: sort header, host/location column
  { x: 705, y: 340, x2: 753, y2: 364 },   // 12: (not read)
  { x: 190, y: 340, x2: 243, y2: 364 },   // 13: sort header, players column
  { x: 322, y: 340, x2: 381, y2: 364 },   // 14: sort header, game option column
  { x: 409, y: 340, x2: 753, y2: 364 },   // 15: sort header, comment column
  { x: 25, y: 585, x2: 775, y2: 600 },    // 16: ticker strip
  { x: 402, y: 372, x2: 600, y2: 414 },   // 17: sprite, button 1 enabled
  { x: 36, y: 155, x2: 747, y2: 275 },    // 18: (not read)
  { x: 350, y: 0, x2: 600, y2: 210 },     // 19: sprite, open server list panel
  { x: 114, y: 86, x2: 364, y2: 106 },    // 20: server selector line (click toggles the server list)
  { x: 120, y: 109, x2: 337, y2: 313 },   // 21: server list
  { x: 38, y: 121, x2: 211, y2: 301 },    // 22: lobby player list
  { x: 243, y: 121, x2: 764, y2: 271 },   // 23: chat text
];
const SESSION_LIST = AREAS[3];
const SORT_HOST_HEADER = AREAS[11];
const SORT_PLAYERS_HEADER = AREAS[13];
const SORT_OPTION_HEADER = AREAS[14];
const SORT_COMMENT_HEADER = AREAS[15];
const TICKER_STRIP = AREAS[16];
const SERVER_PANEL_SPRITE = AREAS[19];
const SERVER_BUTTON = AREAS[20];
const SERVER_LIST = AREAS[21];
const LOBBY_LIST = AREAS[22];
const CHAT_LIST = AREAS[23];

// Timings, in ms. After a server is selected, the server list stays closed and the status line blinks for
// SERVER_SELECT_LOCK_MS (the blink stops after SERVER_SELECT_BLINK_MS once lobby players arrive).
const SERVER_SELECT_LOCK_MS = 10000;
const SERVER_SELECT_BLINK_MS = 1000;
const ANIM_FRAME_MS = 199;                // the animation advances when more than this has passed
const LOBBY_KEEPALIVE_MS = 5000;          // the period of updateGameConnection's keep-alive / prune step
const BUTTON_PRESS_SLEEP_MS = 250;        // the pressed button stays on screen this long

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
    declare tickerNames: CTickerTextList;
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
      this.tickerNames.initTickerTextList();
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
      const sessionBar = this.sessionScrollBar;
      sessionBar.setMaxValue(0);
      sessionBar.setValue(0);
      sessionBar.setStep(7);
      sessionBar.setVertical(1);
      sessionBar.setBarRect((SESSION_LIST.x2 + 5) | 0, SESSION_LIST.y, (SESSION_LIST.x2 + 0x19) | 0,
        (SESSION_LIST.y2 + 8) | 0, 1);
      sessionBar.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      sessionBar.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      sessionBar.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
      this.tickerX = TICKER_STRIP.x2;
      this.tickerCharIndex = 0;
      const localAddress = G.app.getConfig().getLocalAddress();
      if (cbyte(localAddress, 0) !== 0) {
        G.netTickerText = cString(G.stringTable.getString(TEXT_GROUP.START_NET, 6));   // "This game client is run local list server mode!..."
      } else {
        G.netTickerText = cString(this.tickerNames.getCurrentMessage());
      }
      this.animFrame = 0;
      this.lastAnimTick = readTickCount() >>> 0;
      const serverBar = this.serverScrollBar;
      serverBar.setMaxValue(0);
      serverBar.setValue(0);
      serverBar.setStep(7);
      serverBar.setVertical(1);
      serverBar.setBarRect((SERVER_LIST.x2 + 3) | 0, SERVER_LIST.y, (SERVER_LIST.x2 + 0x17) | 0, SERVER_LIST.y2,
        1);
      serverBar.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      serverBar.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      serverBar.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
      this.onlinePlayerCount = 0;
      memset(this.hostSockAddr, 0, 0x10);
      this.hostSockAddr.sinPort = unportedHtons(NET_PORT.LOBBY) & 0xffff;
      const lobbyBar = this.lobbyScrollBar;
      lobbyBar.setMaxValue(0);
      lobbyBar.setValue(0);
      lobbyBar.setStep(6);
      lobbyBar.setVertical(1);
      lobbyBar.setBarRect(0xd9, 0x6d, 0xed, 0x138, 1);
      lobbyBar.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      lobbyBar.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      lobbyBar.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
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
      this.tickerNames.destroyTickerTextList();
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
      let result: any = readTickCount();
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
      if ((gameList.getItemCount() | 0) > 8) {
        const sessionMax = (gameList.getItemCount() + -8) | 0;
        const sessionBar = this.sessionScrollBar;
        sessionBar.setMaxValue(sessionMax);
        if ((sessionBar.getValue() | 0) > sessionMax) {
          sessionBar.setValue(sessionMax);
        }
      } else {
        const sessionBar2 = this.sessionScrollBar;
        sessionBar2.setValue(0);
        sessionBar2.setMaxValue(0);
      }
      this.sessionScrollBar.autoRepeatPressedButton();

      // ---- server scroll bar range from the server list ----
      // serverList points to a CServerList whose CList is its records
      if ((this.serverList.records.getCountSigned() | 0) > 0xd) {
        const serverMax = (this.serverList.records.getCountSigned() + -0xd) | 0;
        const serverBar = this.serverScrollBar;
        serverBar.setMaxValue(serverMax);
        if ((serverBar.getValue() | 0) > serverMax) {
          serverBar.setValue(serverMax);
        }
      } else {
        const serverBar2 = this.serverScrollBar;
        serverBar2.setValue(0);
        serverBar2.setMaxValue(0);
      }
      this.serverScrollBar.autoRepeatPressedButton();

      // ---- lobby scroll bar range from the lobby player list ----
      const lobbyMax = (countLobbyPlayers(this.lobbyPlayers) + -0xc) | 0;
      if (lobbyMax > 0) {
        const lobbyBar = this.lobbyScrollBar;
        lobbyBar.setMaxValue(lobbyMax);
        if ((lobbyBar.getValue() | 0) > lobbyMax) {
          lobbyBar.setValue(lobbyMax);
        }
      } else {
        const lobbyBar2 = this.lobbyScrollBar;
        lobbyBar2.setMaxValue(0);
        lobbyBar2.setValue(0);
      }
      this.lobbyScrollBar.autoRepeatPressedButton();

      // ---- blink cycle counter G.serverStatusBlinkCounter ----
      if ((readTickCount() | 0) < ((this.serverSelectTick + SERVER_SELECT_LOCK_MS) | 0)) {
        if ((countLobbyPlayers(this.lobbyPlayers) | 0) >= 1 && (readTickCount() | 0) >= ((this.serverSelectTick + SERVER_SELECT_BLINK_MS) | 0)) {
          G.serverStatusBlinkCounter = 0;
          this.serverSelectTick = (-SERVER_SELECT_LOCK_MS) >>> 0;   // ends the lock
        } else {
          G.serverStatusBlinkCounter = (G.serverStatusBlinkCounter + 1) | 0;
          G.serverStatusBlinkCounter = (G.serverStatusBlinkCounter % 6) | 0;
        }
      } else {
        G.serverStatusBlinkCounter = 0;
      }

      const rect = new Rect();                         // stack-local SDK struct
      rect.left = 0;
      rect.top = 0;
      rect.right = 0x320;
      rect.bottom = 0x258;
      if (backBuffer === 0 || this.backgroundSurface === 0 || this.buttonsSurface === 0) {
        return 3;
      }

      // ---- hasChosenSession = any game list entry has its session chosen ----
      this.hasChosenSession = 0;
      let item: any = gameList.getFirstOrNextItem(1);   // reused for the server entries and lobby players below
      if (item !== 0 && this.hasChosenSession === 0) {
        for (;;) {
          if (item.isSessionChosen() !== 0) {
            this.hasChosenSession = 1;
          }
          item = gameList.getFirstOrNextItem(0);
          if (item === 0) break;
          if (this.hasChosenSession !== 0) break;
        }
      }

      // ---- background blit, retried while the surface is lost / still drawing ----
      backBuffer.drawSurface(this.backgroundSurface, rect, 0, 0);

      // ---- button highlight blits ----
      // srcRow / dstRow: rows of AREAS. Both are uninitialised stack slots in the original, but they are
      // always written before they are read: hoveredButton is only ever -1 or 0..2, so whenever the hover branch below
      // is taken one of its cases sets both. The initial 0 is never read.
      let srcRow = 0;
      let dstRow = 0;
      if (this.hasChosenSession !== 0 && this.hoveredButton !== 0) {
        srcRow = 0xa;
        dstRow = 0;
        rect.left = AREAS[10].x;
        rect.top = AREAS[10].y;
        rect.right = AREAS[10].x2;
        rect.bottom = AREAS[10].y2;
        backBuffer.drawSurface(this.buttonsSurface, rect, AREAS[0].x, AREAS[0].y);
      }
      if (this.isListServerConnected !== 0) {
        srcRow = 0x11;
        dstRow = 1;
        rect.left = AREAS[17].x;
        rect.top = AREAS[17].y;
        rect.right = AREAS[17].x2;
        rect.bottom = AREAS[17].y2;
        backBuffer.drawSurface(this.buttonsSurface, rect, AREAS[1].x, AREAS[1].y);
      }
      let minHoverButton = 1;
      if (this.hasChosenSession !== 0) {
        minHoverButton = 0;
      }
      const hovered = this.hoveredButton;
      if (hovered >= minHoverButton) {
        if (hovered === 0) {
          srcRow = 4;
          dstRow = 0;
        } else if (hovered === 1) {
          srcRow = 6;
          dstRow = 1;
        } else if (hovered === 2) {
          srcRow = 8;
          dstRow = 2;
        }
        // rect = table row srcRow
        rect.left = AREAS[srcRow].x;
        rect.top = AREAS[srcRow].y;
        rect.right = AREAS[srcRow].x2;
        rect.bottom = AREAS[srcRow].y2;
        const dstX = AREAS[dstRow].x;
        const dstY = AREAS[dstRow].y;
        if (this.hoveredButton !== 1 || this.isListServerConnected !== 0) {
          backBuffer.drawSurface(this.buttonsSurface, rect, dstX, dstY);
        }
      }

      // ---- animation frame ----
      if (this.isListServerConnected === 0) {
        if (this.animFrame > 0x11) {
          this.animFrame = 0;
        }
        const frame = this.animFrame;
        if (frame < 6) {
          rect.left = (Math.imul(this.animFrame, 0x24) + 0x180) | 0;
          rect.top = 0xd2;
          rect.right = (rect.left + 0x24) | 0;
          rect.bottom = 0x24;
          backBuffer.drawSurface(this.buttonsSurface, rect, 0xab, 0x13);
        } else if (frame >= 0xc) {
          rect.left = (Math.imul(this.animFrame, 0x24) + -0x30) | 0;
          rect.top = 0xd2;
          rect.right = (rect.left + 0x24) | 0;
          rect.bottom = 0x24;
          backBuffer.drawSurface(this.buttonsSurface, rect, 0x254, 0x13);
        } else {
          rect.left = 0;
          const frameCase = (this.animFrame - 7) | 0;
          switch (ugt(frameCase, 4) ? -1 : frameCase) {
          case 0:
            rect.top = 0x42;
            rect.right = 0x91;
            break;
          case 1:
            rect.top = 0x84;
            rect.right = 0xd1;
            break;
          case 2:
            rect.top = 0xc6;
            rect.right = 0x114;
            break;
          case 3:
            rect.top = 0x108;
            rect.right = 0x14f;
            break;
          case 4:
            rect.top = 0x14a;
            rect.right = 0x185;
            break;
          default:                                        // animFrame == 6
            rect.top = 0;
            rect.right = 0x49;
            break;
          }
          rect.bottom = (rect.top + 0x42) | 0;
          backBuffer.drawSurface(this.buttonsSurface, rect, 0xcf, 5);
        }
      } else {
        if (this.animFrame > 5) {
          this.animFrame = 0;
        }
        rect.left = 0;
        rect.top = (Math.imul((this.animFrame % 3) | 0, 0x42) + 0x18c) | 0;
        rect.right = 0x185;
        rect.bottom = (rect.top + 0x42) | 0;
        backBuffer.drawSurface(this.buttonsSurface, rect, 0xcf, 5);
        rect.left = (Math.imul(this.animFrame, 0x24) + 0x180) | 0;
        rect.top = 0xd2;
        rect.right = (rect.left + 0x24) | 0;
        rect.bottom = 0x24;
        backBuffer.drawSurface(this.buttonsSurface, rect, 0xab, 0x13);
        backBuffer.drawSurface(this.buttonsSurface, rect, 0x254, 0x13);
      }

      if ((readTickCount() | 0) > ((this.lastAnimTick + ANIM_FRAME_MS) | 0)) {
        this.lastAnimTick = readTickCount() >>> 0;
        this.animFrame = (this.animFrame + 1) | 0;
      }
      this.sessionScrollBar.draw();
      this.chatInput.draw();
      this.lobbyScrollBar.draw();

      // char[0x100] stack buffer
      let textBuf = "";

      // ---- status line of the selected server list entry ----
      item = this.serverList.iterateEntries(1);
      if (item !== 0) {
        do {
          if (item.isSelected() !== 0) {
            if (G.serverStatusBlinkCounter < 3) {
              textBuf = format("%s", item.getEntryName());
              drawShadowedTextAligned(backBuffer, textBuf, SERVER_LIST.x, (SERVER_BUTTON.y + 1) | 0,
                (SERVER_LIST.x2 - ((SERVER_LIST.x + 0x28) | 0)) | 0, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.BROWN_NO_SHADOW);
              textBuf = format("%ld", item.getEntryNumber());
              drawShadowedTextAligned(backBuffer, textBuf, (SERVER_LIST.x2 + -0x14) | 0, (SERVER_BUTTON.y + 1) | 0, 0x28, FONT.ARIAL16_BOLD + ALIGN_CENTER,
                ALIGNED_TEXT_COLOR.BROWN_NO_SHADOW);
            }
            textBuf = format("%s", item.getEntryComment());
            drawShadowedTextAligned(backBuffer, textBuf, (SERVER_BUTTON.x2 + 8) | 0, (SERVER_BUTTON.y + 1) | 0, 0x190, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.GREEN);
            item = 0;
          } else {
            item = this.serverList.iterateEntries(0);
          }
        } while (item !== 0);
      }

      // ---- lobby players, skipping the first lobbyScrollBar.getValue() entries ----
      item = iteratePlayerList(this.lobbyPlayers, 1);
      let skippedPlayers = 0;
      if ((this.lobbyScrollBar.getValue() | 0) > 0 && item !== 0) {
        for (;;) {
          skippedPlayers = (skippedPlayers + 1) | 0;
          item = iteratePlayerList(this.lobbyPlayers, 0);
          if ((this.lobbyScrollBar.getValue() | 0) <= skippedPlayers) break;
          if (item === 0) break;
        }
      }
      let textY = LOBBY_LIST.y;
      if (item !== 0 && ((LOBBY_LIST.y2 + -0xe) | 0) > textY) {
        for (;;) {
          const playerInfo = item.getInfoText();
          const playerName = item.getName();
          textBuf = format("%s/%s", playerName, playerInfo);
          drawShadowedTextAligned(backBuffer, textBuf, LOBBY_LIST.x, textY, (LOBBY_LIST.x2 - LOBBY_LIST.x) | 0, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.GREEN);
          textY = (textY + 0xf) | 0;
          item = iteratePlayerList(this.lobbyPlayers, 0);
          if (item === 0) break;
          if (!(((LOBBY_LIST.y2 + -0xe) | 0) > textY)) break;
        }
      }

      // ---- chat text lines (chatLines is a list of line groups) ----
      const lineTotal = sumChatLineCounts(this.chatLines, 0);
      let lineNo = 0;                                     // lines drawn or skipped so far
      textY = CHAT_LIST.y;
      let lineGroup: CLobbyChatLine;                      // current line group
      if ((lineTotal | 0) > 0xa) {
        lineGroup = iterateChatLines(this.chatLines, 1) as CLobbyChatLine;
        const firstGroupLines = lineGroup.getLineCount();
        lineNo = ((lineTotal | 0) + -0xa) | 0;
        if ((firstGroupLines | 0) > lineNo) {
          do {
            const lineText = lineGroup.getLineText(lineNo);
            const textX = (CHAT_LIST.x + 0x14) | 0;
            drawShadowedTextAligned(backBuffer, lineText, textX, textY, (CHAT_LIST.x2 - textX) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
            lineNo = (lineNo + 1) | 0;
            textY = (textY + 0xf) | 0;
          } while ((lineGroup.getLineCount() | 0) > lineNo);
        }
        lineGroup = iterateChatLines(this.chatLines, 0) as CLobbyChatLine;
      } else {
        lineGroup = iterateChatLines(this.chatLines, 1) as CLobbyChatLine;
      }
      while (lineNo < (lineTotal | 0)) {
        let lineIdx = 0;
        if ((lineGroup.getLineCount() | 0) > 0) {
          do {
            const lineText = lineGroup.getLineText(lineIdx);
            if (lineIdx !== 0) {
              const textX2 = (CHAT_LIST.x + 0x14) | 0;
              drawShadowedTextAligned(backBuffer, lineText, textX2, textY, (CHAT_LIST.x2 - textX2) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
            } else {
              drawShadowedTextAligned(backBuffer, lineText, CHAT_LIST.x, textY, (CHAT_LIST.x2 - CHAT_LIST.x) | 0, FONT.ARIAL16,
                ALIGNED_TEXT_COLOR.GREEN);
              // the sender prefix up to and including the first ':' (the whole line without one), redrawn highlighted
              const colon = lineText.indexOf(":");
              const prefix = colon >= 0 ? lineText.slice(0, colon + 1) : lineText;
              drawShadowedTextAligned(backBuffer, prefix, CHAT_LIST.x, textY,
                (CHAT_LIST.x2 - CHAT_LIST.x) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
            }
            lineNo = (lineNo + 1) | 0;
            lineIdx = (lineIdx + 1) | 0;
            textY = (textY + 0xf) | 0;
          } while ((lineGroup.getLineCount() | 0) > lineIdx);
        }
        lineGroup = iterateChatLines(this.chatLines, 0) as CLobbyChatLine;
      }

      // ---- session rows of the game list ----
      let rowY = SESSION_LIST.y;
      item = gameList.getFirstOrNextItem(1);
      let skippedRows = 0;
      if ((this.sessionScrollBar.getValue() | 0) > 0 && item !== 0) {
        do {
          item = gameList.getFirstOrNextItem(0);
          skippedRows = (skippedRows + 1) | 0;
        } while ((this.sessionScrollBar.getValue() | 0) > skippedRows && item !== 0);
      }
      if (item !== 0 && ((SESSION_LIST.y2 + -0xe) | 0) > rowY) {
        for (;;) {
          if (item.isSessionChosen() !== 0) {
            fillRect(backBuffer, SESSION_LIST.x, rowY, SESSION_LIST.x2, (rowY + 0xf) | 0, 0x000000);
          }
          // the row's colour: green for this version, yellow for a server game (version + 1, even), red otherwise
          let textStyle;
          if (uint16(item.getVersionCode()) === highUint16(G.versionAndUnlicensedFlag)) {
            textStyle = ALIGNED_TEXT_COLOR.GREEN;
          } else {
            const nextVersion = highInt16(G.versionAndUnlicensedFlag) + 1;
            if (nextVersion === int16(item.getVersionCode())) {
              // zero iff the value is even
              const v = int16(item.getVersionCode());
              const signMask = v >> 31;
              if ((signMask + ((v ^ signMask) & 1)) !== 0) {
                textStyle = ALIGNED_TEXT_COLOR.RED;
              } else {
                textStyle = ALIGNED_TEXT_COLOR.YELLOW;
              }
            } else {
              textStyle = ALIGNED_TEXT_COLOR.RED;
            }
          }
          if (gameList.getSortMode() === 0) {
            const hostName = item.getHostPlayerName();
            const hostLocation = item.getHostLocation();
            textBuf = format("%s/%s", hostLocation, hostName);
          } else {
            const hostLocation = item.getHostLocation();
            const hostName = item.getHostPlayerName();
            textBuf = format("%s/%s", hostName, hostLocation);
          }
          drawShadowedTextAligned(backBuffer, textBuf, 0x26, rowY, 0x96, FONT.ARIAL16, textStyle);
          const description = item.getSessionDescription();
          const maxPlayers = int16(item.getSessionMaxPlayers());
          const playerCount = int16(item.getSessionPlayerCount());
          textBuf = format("(%ld/%ld) %s", playerCount, maxPlayers, description);
          drawShadowedTextAligned(backBuffer, textBuf, 0xbd, rowY, 0x82, FONT.ARIAL16, textStyle);
          if (uint16(item.getVersionCode()) === highUint16(G.versionAndUnlicensedFlag)) {
            if (int16(item.getSessionGameOption()) >= 0 && int16(item.getSessionGameOption()) < 5) {
              textBuf = format("%s", G.gameTypeNames[int16(item.getSessionGameOption())]);
            } else {
              textBuf = format("%s", G.gameTypeNames[5]);
            }
          } else {
            let isEven = false;
            const nextVersion2 = highInt16(G.versionAndUnlicensedFlag) + 1;
            if (nextVersion2 === int16(item.getVersionCode())) {
              const v = int16(item.getVersionCode());
              const signMask = v >> 31;
              isEven = (signMask + ((v ^ signMask) & 1)) === 0;
            }
            if (isEven) {
              // UNVERIFIED: the index is not range-checked here; outside 0..5 the original reads past G.gameTypeNames[6].
              textBuf = format("%s (S)", G.gameTypeNames[int16(item.getSessionGameOption())]);
            } else {
              textBuf = format("%s", item.getSessionVersionText());
            }
          }
          drawShadowedTextAligned(backBuffer, textBuf, 0x144, rowY, 0x50, FONT.ARIAL16, textStyle);
          textBuf = format("%s", item.getSessionComment());
          drawShadowedTextAligned(backBuffer, textBuf, 0x199, rowY, 0x14f, FONT.ARIAL16, textStyle);
          rowY = (rowY + 0xf) | 0;
          item = gameList.getFirstOrNextItem(0);
          if (item === 0) break;
          if (!(((SESSION_LIST.y2 + -0xe) | 0) > rowY)) break;
        }
      }

      // ---- scrolling ticker text (G.netTickerText from tickerCharIndex, at tickerX) ----
      const startX = this.tickerX;
      drawShadowedTextAligned(backBuffer, cadd(G.netTickerText, this.tickerCharIndex), startX, TICKER_STRIP.y, (0x320 - startX) | 0, FONT.ARIAL14,
        ALIGNED_TEXT_COLOR.GREEN);
      this.tickerX = (this.tickerX + -3) | 0;
      if (this.tickerX < 0) {
        // advance by the width (in font 0) of the character that scrolled out
        const charWidth = textWidth(G.app.getFont(0), cadd(G.netTickerText, this.tickerCharIndex), 1);
        this.tickerX = (this.tickerX + charWidth) | 0;
        this.tickerCharIndex = (this.tickerCharIndex + 1) >>> 0;
        if (!ugt(strlen(G.netTickerText), this.tickerCharIndex)) {
          this.tickerX = TICKER_STRIP.x2;
          this.tickerCharIndex = 0;
          if (cbyte(G.app.getConfig().getLocalAddress(), 0) === 0) {
            this.tickerNames.advanceSelection();
            G.netTickerText = cString(this.tickerNames.getCurrentMessage());
          }
        }
      }

      // ---- comment of the server list entry whose address matches the packet queue's server address ----
      // The packet queue keeps the server's SOCKADDR_IN as 16 raw bytes; the original compares the dword at offset 4
      // (sin_addr) with the entry's sin_addr.
      // (the original tests packetQueue for NULL: never, it is a CApp member)
      const serverAddr = packetQueue.getServerAddress();
      item = this.serverList.iterateEntries(1);
      if (item !== 0) {
        do {
          const entryAddr = item.getSockAddr();
          if ((rd32(serverAddr, 4) >>> 0) === (entryAddr.sinAddr >>> 0)) {
            drawShadowedTextAligned(backBuffer, item.getEntryComment(), 0x1e, 0x202, 0x2bc, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.GREEN);
            item = 0;
          } else {
            item = this.serverList.iterateEntries(0);
          }
        } while (item !== 0);
      }

      // ---- online player count text ----
      const onlineCount = this.onlinePlayerCount;
      if (onlineCount > 1) {
        textBuf = format(G.stringTable.getString(TEXT_GROUP.START_NET, 7), onlineCount);   // "%ld players online!"
      } else {
        textBuf = format(G.stringTable.getString(TEXT_GROUP.START_NET, 8), this.onlinePlayerCount);   // "%ld player online!"
      }
      if (this.onlinePlayerCount > 0) {
        drawShadowedTextAligned(backBuffer, textBuf, 0x258, 0x142, 0x12c, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      }
      rect.left = 0;
      rect.top = TICKER_STRIP.y;
      rect.right = TICKER_STRIP.x;
      rect.bottom = TICKER_STRIP.y2;
      backBuffer.drawSurface(this.backgroundSurface, rect, 0, TICKER_STRIP.y);
      rect.left = TICKER_STRIP.x2;
      rect.top = TICKER_STRIP.y;
      rect.right = 0x320;
      rect.bottom = TICKER_STRIP.y2;
      backBuffer.drawSurface(this.backgroundSurface, rect, TICKER_STRIP.x2, TICKER_STRIP.y);

      // ---- server list panel ----
      if (this.isServerListOpen !== 0) {
        rect.left = SERVER_PANEL_SPRITE.x;
        rect.top = SERVER_PANEL_SPRITE.y;
        rect.right = SERVER_PANEL_SPRITE.x2;
        rect.bottom = SERVER_PANEL_SPRITE.y2;
        backBuffer.drawSurface(this.buttonsSurface, rect, SERVER_BUTTON.x, SERVER_BUTTON.y2);
        const listBar = this.serverScrollBar;
        listBar.draw();
        let serverRowY = SERVER_LIST.y;
        item = this.serverList.iterateEntries(1);
        let skippedServers = 0;
        if ((listBar.getValue() | 0) > 0 && item !== 0) {
          do {
            item = this.serverList.iterateEntries(0);
            skippedServers = (skippedServers + 1) | 0;
          } while ((listBar.getValue() | 0) > skippedServers && item !== 0);
        }
        if (item !== 0 && ((SERVER_LIST.y2 + -0xe) | 0) > serverRowY) {
          for (;;) {
            textBuf = format("%s", item.getEntryName());
            drawShadowedTextAligned(backBuffer, textBuf, SERVER_LIST.x, serverRowY,
              (SERVER_LIST.x2 - ((SERVER_LIST.x + 0x28) | 0)) | 0, FONT.ARIAL16, ALIGNED_TEXT_COLOR.GREEN);
            textBuf = format("%ld", item.getEntryNumber());
            drawShadowedTextAligned(backBuffer, textBuf, (SERVER_LIST.x2 + -0x14) | 0, serverRowY, 0x28, FONT.ARIAL16 + ALIGN_CENTER, ALIGNED_TEXT_COLOR.GREEN);
            serverRowY = (serverRowY + 0xf) | 0;
            item = this.serverList.iterateEntries(0);
            if (item === 0) break;
            if (!(((SERVER_LIST.y2 + -0xe) | 0) > serverRowY)) break;
          }
        }
      }

      // ---- bottom message panel while there is no server reply ----
      if (G.app.isListServerConnected() === 0) {
        if (G.app.getFocusedWidget() !== 0) {
          G.app.setFocusedWidget(0);
          this.chatInput.setFocused(0);
        }
        rect.left = 0;
        rect.top = 0x252;
        rect.right = 0x258;
        rect.bottom = 0x2b6;
        backBuffer.drawSurface(this.buttonsSurface, rect, 0x64, 0xfa);
        const status = int16(this.serverStatus);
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
        drawShadowedTextAligned(backBuffer, G.stringTable.getString(TEXT_GROUP.START_NET, idx), 0x190, 0x118, 0x244, FONT.ARIAL28_BOLD + ALIGN_CENTER, ALIGNED_TEXT_COLOR.GREEN);
      }

      if (this.leaveState >= 0) {
        if (G.app.getFocusedWidget() !== 0) {
          G.app.setFocusedWidget(0);
          this.chatInput.setFocused(0);
        }
        rect.left = 0;
        rect.top = 0x252;
        rect.right = 0x258;
        rect.bottom = 0x2b6;
        backBuffer.drawSurface(this.buttonsSurface, rect, 0x64, 0xfa);
        if (this.chosenButton < 0) {
          drawShadowedTextAligned(backBuffer, G.stringTable.getString(TEXT_GROUP.START_NET, 0xd), 0x190, 0x118, 0x244, FONT.ARIAL28_BOLD + ALIGN_CENTER, ALIGNED_TEXT_COLOR.GREEN);   // "Changing chat channel! Please wait!"
        } else {
          drawShadowedTextAligned(backBuffer, G.stringTable.getString(TEXT_GROUP.START_NET, 0xe), 0x190, 0x118, 0x244, FONT.ARIAL28_BOLD + ALIGN_CENTER, ALIGNED_TEXT_COLOR.GREEN);   // "Deregistering chat channel! Please wait!"
        }
      } else {
        if ((countLobbyPlayers(this.lobbyPlayers) | 0) > 0 && G.app.getFocusedWidget() === 0) {
          G.app.setFocusedWidget(this.chatInput);
          this.chatInput.setFocused(1);
        }
      }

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
        if (clickX >= SERVER_LIST.x && clickX <= SERVER_LIST.x2 && mouseY >= SERVER_LIST.y && mouseY <= SERVER_LIST.y2) {
          let index = this.serverScrollBar.getValue();
          const rowOffset = ((mouseY - SERVER_LIST.y) | 0) / 0xf | 0;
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
      if (pointX >= SERVER_BUTTON.x && pointX <= SERVER_BUTTON.x2 && mouseY >= SERVER_BUTTON.y && mouseY <= SERVER_BUTTON.y2 &&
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
      if (pointX >= SESSION_LIST.x && pointX <= SESSION_LIST.x2 && mouseY >= SESSION_LIST.y && mouseY <= SESSION_LIST.y2) {
        let index = this.sessionScrollBar.getValue();
        const rowOffset = ((mouseY - SESSION_LIST.y) | 0) / 0xf | 0;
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
          if (!(button.x > mouseX) && !(uint16(x) > button.x2) && !(mouseY < button.y) &&
              !(mouseY > button.y2)) {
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
            srcRect.left = AREAS[spriteRow].x;
            srcRect.top = AREAS[spriteRow].y;
            srcRect.right = AREAS[spriteRow].x2;
            srcRect.bottom = AREAS[spriteRow].y2;
            primary.drawSurface(this.buttonsSurface, srcRect, AREAS[i].x, AREAS[i].y);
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
      if (headerX >= SORT_HOST_HEADER.x && headerX <= SORT_HOST_HEADER.x2 && mouseY >= SORT_HOST_HEADER.y && mouseY <= SORT_HOST_HEADER.y2) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        if (gameList.getSortMode() !== 0) {
          gameList.setSortMode(0);
        } else {
          gameList.setSortMode(2);
        }
        return 0;
      }
      if (headerX >= SORT_PLAYERS_HEADER.x && headerX <= SORT_PLAYERS_HEADER.x2 && mouseY >= SORT_PLAYERS_HEADER.y && mouseY <= SORT_PLAYERS_HEADER.y2) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        gameList.setSortMode(3);
        return 0;
      }
      if (headerX >= SORT_OPTION_HEADER.x && headerX <= SORT_OPTION_HEADER.x2 && mouseY >= SORT_OPTION_HEADER.y && mouseY <= SORT_OPTION_HEADER.y2) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        gameList.setSortMode(5);
        return 0;
      }
      if (headerX < SORT_COMMENT_HEADER.x || headerX > SORT_COMMENT_HEADER.x2 || mouseY < SORT_COMMENT_HEADER.y || mouseY > SORT_COMMENT_HEADER.y2) {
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
          if (!(button.x > mouseX) && !(mouseX > button.x2) && !(mouseY < button.y) &&
              !(mouseY > button.y2)) {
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
    /** Handles a lobby packet: acks lobby messages, chat lines, player list, ticker names, acks; frees it. */
    handleNetworkPacket(packet: CDatagram) {
      const listComm = G.app.getListCommunication();
      // UNVERIFIED: readLobbySequence returns nothing when the packet is shorter than 4 bytes, and the original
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
      let result: any = packet.getMessageType();
      if (result === DATAGRAM_TYPE.CONNECT_STATUS) {
        if (this.isListServerConnected === 0) {
          this.silentTickCount = 0;
        }
        const status = packet.readConnectStatus();
        if (status !== null) {
          this.serverStatus = status;
        }
      } else if (result === DATAGRAM_TYPE.TICKER_NAME) {
        return this.tickerNames.addItemIfAbsent(packet);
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
      let result: any = this.silentTickCount;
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
  return ult(loaded, 1) ? 0 : 1;
}

