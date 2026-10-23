// The "start network game" screen: the game sessions and servers lists, the joined game's player list and chat,
// a scrolling ticker text, and the reliable message queue to the joined host.
// serverStatus and joinedSlot are int16 fields. The ticker text is the global char[0x100] G.data_4a13b4;
// G.data_488c10 holds 6 strings of string group 0xe.
// The read-only image table at 0x488a48 holds 16-byte rows { x, y, x2, y2 } of screen areas; every compare on
// it is signed.
// Original: size 0x2dc, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, fieldPtr, highInt16, highUint16, int16, localRef, ref, ugt, uint16, ule, ult } from "../runtime/mem.js";
import { CreatePalette, CreateSolidBrush, DeleteObject, FillRect, GetNearestPaletteIndex, GetTextExtentPoint32A, SelectObject, Sleep } from "../runtime/win32.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./bitmaps.js";
import { CDatagram, CDib, CInfoWindow } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, memmove, memset, sprintf, strcpy, strlen } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { addChatLine, addOrUpdatePlayer, addPendingPacket, countLobbyPlayers, countPendingPackets, destroyChatLineList, destroyPlayerList, destroyReliableMessageList, hasChatMessageId, initChatLineList, initPlayerList, initReliableMessageList, iterateChatLines, iteratePlayerList, pruneAbsentPlayers, removeAckedPacket, resendDuePackets, sumChatLineCounts } from "./lobby.js";
import { drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
import { htons } from "./winsock.js";
// </imports>

// CStartNetScreen has no vtable; its member functions are methods of this class (create one with new CStartNetScreen()).
export class CStartNetScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_41f070 at 0x41f070
    /** Stores the server-reported player count shown on the screen; returns it. */
    setOnlinePlayerCount(playerCount: any) {
      this.onlinePlayerCount = playerCount | 0;
      return playerCount;
    }

    // Original: sub_433db0 at 0x433db0
    // Returns this. Also fills G.data_488c10[0..5] with strings 0..5 of string group 0xe.
    /** Ctor: builds widgets/lists, loads string table 0xe, sets scroll bars and default sockaddr port. */
    initStartNetScreen(): any {
      this.peerScrollBar.initScrollBar();
      this.tickerNames.initTickerTextList();
      this.serverScrollBar.initScrollBar();
      this.lobbyScrollBar.initScrollBar();
      this.chatInput.initTextWidget();
      initChatLineList(this.chatLines);
      initPlayerList(this.lobbyPlayers);
      initReliableMessageList(this.pendingMessages);
      const gameList = G.data_477994.getGameList();
      G.data_488c10[0] = G.data_4a0cc0.getString(0xe, 0);
      G.data_488c10[1] = G.data_4a0cc0.getString(0xe, 1);
      G.data_488c10[2] = G.data_4a0cc0.getString(0xe, 2);
      G.data_488c10[3] = G.data_4a0cc0.getString(0xe, 3);
      G.data_488c10[4] = G.data_4a0cc0.getString(0xe, 4);
      G.data_488c10[5] = G.data_4a0cc0.getString(0xe, 5);
      this.backgroundSurface = 0;
      this.buttonsSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.hasChosenSession = 0;
      this.isServerListOpen = 0;
      this.serverStatus = 0;
      this.leaveState = -1;
      this.chosenButton = -1;
      let peer = gameList.getFirstOrNextItem(1);
      if (peer !== 0 && this.hasChosenSession === 0) {
        for (;;) {
          if (peer.isSessionChosen() !== 0) {
            this.hasChosenSession = 1;
          }
          peer = gameList.getFirstOrNextItem(0);
          if (peer === 0) break;
          if (this.hasChosenSession !== 0) break;
        }
      }
      this.serverList = G.data_477994.getServerList();
      if (G.data_477994.hasServerReply() !== 0) {
        this.hasServerReply = 1;
      } else {
        this.hasServerReply = 0;
      }
      this.silentTickCount = 0;
      this.isUnreachableWindowShown = 0;
      const peerBar = this.peerScrollBar;
      peerBar.setMaxValue(0);
      peerBar.setValue(0);
      peerBar.setStep(7);
      peerBar.setVertical(1);
      peerBar.setBarRect((ro_i32(0x488a80) + 5) | 0, ro_i32(0x488a7c), (ro_i32(0x488a80) + 0x19) | 0,
        (ro_i32(0x488a84) + 8) | 0, 1);
      peerBar.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      peerBar.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      peerBar.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
      this.tickerX = ro_i32(0x488b50);
      this.tickerCharIndex = 0;
      const localAddress = G.data_477994.getConfig().getLocalAddress();
      if (cbyte(localAddress, 0) !== 0) {
        // UNVERIFIED: original can overflow G.data_4a13b4 (char[0x100]) here (unbounded strcpy)
        strcpy(G.data_4a13b4, G.data_4a0cc0.getString(0xe, 6));
      } else {
        // UNVERIFIED: original can overflow G.data_4a13b4 (char[0x100]) here (unbounded strcpy)
        strcpy(G.data_4a13b4, this.tickerNames.getCurrentName());
      }
      this.animFrame = 0;
      this.lastAnimTick = readTickCount() >>> 0;
      const serverBar = this.serverScrollBar;
      serverBar.setMaxValue(0);
      serverBar.setValue(0);
      serverBar.setStep(7);
      serverBar.setVertical(1);
      serverBar.setBarRect((ro_i32(0x488ba0) + 3) | 0, ro_i32(0x488b9c), (ro_i32(0x488ba0) + 0x17) | 0, ro_i32(0x488ba4),
        1);
      serverBar.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      serverBar.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      serverBar.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
      this.onlinePlayerCount = 0;
      memset(this.hostSockAddr, 0, 0x10);
      this.hostSockAddr.field_0x2 = htons(0x31df) & 0xffff;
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
      chatBox.initLayout(0x4f, 0xf3, 0x11b, 0x209, 0x66, 0x18);
      chatBox.setScrollWhenFull(0);
      chatBox.setText(0x488c28);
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
    /** Dtor: releases surfaces and palette, destroys embedded lists, widgets and the name list. */
    destroyStartNetScreen() {
      const primary = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
      let surface = this.backgroundSurface;
      if (surface !== 0) {
        surface.release();
        this.backgroundSurface = 0;
      }
      surface = this.buttonsSurface;
      if (surface !== 0) {
        surface.release();
        this.buttonsSurface = 0;
      }
      if (this.palette !== 0) {
        if (primary !== 0) {
          primary.setPalette(0);
        }
        const pal = this.palette;
        pal.release();
        this.palette = 0;
      }
      destroyReliableMessageList(this.pendingMessages);
      destroyPlayerList(this.lobbyPlayers);
      destroyChatLineList(this.chatLines);
      this.chatInput.destructTextBox();
      this.lobbyScrollBar.destructSlider();
      this.serverScrollBar.destructSlider();
      this.tickerNames.destroyTickerTextList();
      return this.peerScrollBar.destructSlider();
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
    /** Queues the typed chat text as a reliable msg 0x3f to the joined host, then clears the input. */
    sendChatInput() {
      const text = this.chatInput.getText();
      const config = G.data_477994.getConfig();
      G.data_477994.getListCommunication();
      if (cbyte(text, 0) !== 0) {
        let msg = new CDatagram().initDatagram();
        if (msg !== 0) {
          const seq = this.nextMessageSequence();
          const location = config.getLocationName();
          const playerName = config.getPlayerName();
          msg.buildMsg3fPlayerInfo(seq, int16(this.joinedSlot), playerName, location, text);
          msg.setPeerAddress(this.hostSockAddr);
          addPendingPacket(this.pendingMessages, msg, seq);
        }
      }
      return this.chatInput.setText(0x488c28);
    }

    // Original: sub_434420 at 0x434420
    /** Clears the chat text input widget. */
    clearChatInput() {
      return this.chatInput.setText(0x488c28);
    }

    // Original: sub_434440 at 0x434440
    /** Returns the outgoing message sequence counter and post-increments it. */
    nextMessageSequence() {
      const seq = this.messageSequence;
      this.messageSequence = (this.messageSequence + 1) | 0;
      return seq;
    }

    // Original: sub_434460 at 0x434460
    // If a palette is held (never set, so a dead branch), sets it on the primary surface and reads its entries into a
    // LOGPALETTE to build/delete a GDI palette. Then loads Pics\StartNet.bmp into backgroundSurface and
    // Pics\StartNBu.bmp into buttonsSurface, sets the buttons' colour key and hands them to the three scroll bars.
    // Returns 1, or 0 on failure.
    /** Loads StartNet.bmp and StartNBu.bmp surfaces and hands buttons to scroll bars; 1 on success. */
    loadScreenSurfaces() {
      const dib1 = new CDib();                // stack CDibs, otherwise unused
      dib1.initDib();
      const dib2 = new CDib();
      dib2.initDib();
      const primary = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const pal = this.palette;
      if (pal !== 0) {
        primary.setPalette(pal);
        // The block is a LOGPALETTE with 256 entries (0x404 bytes). The 4 bytes past palPalEntry[255] have no SDK
        // field and are not represented. Every field is written (below, and by GetEntries) before CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();
          dib1.destructDib();
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const ddPalette = this.palette;
        // &palPalEntry is an interior pointer into the struct.
        ddPalette.getEntries(0, 0, 0x100, fieldPtr(logPal, 4));
        const hPalette = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPalette, 0x24a374f);
        DeleteObject(hPalette);
      }
      // "Pics\StartNet.bmp"
      let surface = ddLoadBitmap(directDraw, 0x488c29, 0, 0);
      this.backgroundSurface = surface;
      if (surface !== 0) {
        // "Pics\StartNBu.bmp"
        surface = ddLoadBitmap(directDraw, 0x488c3b, 0, 0);
        this.buttonsSurface = surface;
        if (surface !== 0) {
          const colorKey = getSurfacePixel(surface, 0x18c, 0x121);
          ddSetColorKey(this.buttonsSurface, colorKey);
          this.peerScrollBar.setSourceSurface(this.buttonsSurface);
          this.serverScrollBar.setSourceSurface(this.buttonsSurface);
          this.lobbyScrollBar.setSourceSurface(this.buttonsSurface);
          dib2.destructDib();
          dib1.destructDib();
          return 1;
        }
      }
      // "Couldn't load surface"
      appendErrorLog(0x488c4d, 0);
      dib2.destructDib();
      dib1.destructDib();
      return 0;
    }

    // Original: sub_4345f1 at 0x4345f1
    // State machine on leaveState (-1/0/1) while joinedSlot >= 0: state 0 queues a new CDatagram message in
    // pendingMessages (state 1 if that fails); state 1 waits until pendingMessages has entries, then resets chatLines,
    // joinedSlot, hostSockAddr and the state. Returns the result of the last call on each path, as the original.
    /** Leave state machine: queues msg 0x3d, then once acked resets chat, slot and host sockaddr. */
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
        if ((result | 0) <= 0) {
          return result;
        }
        this.chatLines.deleteAllItems();
        this.joinedSlot = -1;
        memset(this.hostSockAddr, 0, 0x10);
        result = htons(0x31df);
        this.hostSockAddr.field_0x2 = result & 0xffff;
        this.leaveState = -1;
        return result;
      }
      let msg: any = new CDatagram();
      result = msg;
      result = msg.initDatagram();
      msg = result;
      if (msg !== 0) {
        const seq = this.nextMessageSequence();
        const slot = this.getJoinedSlot();
        msg.buildMsg3d(seq, slot);
        msg.setPeerAddress(this.hostSockAddr);
        result = addPendingPacket(this.pendingMessages, msg, seq);
        if (result !== 0) {
          if (msg !== 0) {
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
      const backBuffer = G.data_477994.getBackBuffer();
      const gameList = G.data_477994.getGameList();
      const packetQueue = G.data_477994.getPacketQueue();
      let n;                                        // int32 scratch
      let eax;

      // ---- peer scroll bar range from the game list ----
      if ((gameList.getItemCount() | 0) > 8) {
        eax = (gameList.getItemCount() + -8) | 0;
        n = eax;
        const peerBar = this.peerScrollBar;
        peerBar.setMaxValue(eax);
        if ((peerBar.getValue() | 0) > n) {
          peerBar.setValue(n);
        }
      } else {
        const peerBar2 = this.peerScrollBar;
        peerBar2.setValue(0);
        peerBar2.setMaxValue(0);
      }
      this.peerScrollBar.autoRepeatPressedButton();

      // ---- server scroll bar range from the server list ----
      // serverList points to a CServerList whose CList sits at offset 0 (field_0x0)
      if ((this.serverList.field_0x0.getCountSigned() | 0) > 0xd) {
        eax = (this.serverList.field_0x0.getCountSigned() + -0xd) | 0;
        n = eax;
        const serverBar = this.serverScrollBar;
        serverBar.setMaxValue(eax);
        if ((serverBar.getValue() | 0) > n) {
          serverBar.setValue(n);
        }
      } else {
        const serverBar2 = this.serverScrollBar;
        serverBar2.setValue(0);
        serverBar2.setMaxValue(0);
      }
      this.serverScrollBar.autoRepeatPressedButton();

      // ---- lobby scroll bar range from the lobby player list ----
      eax = (countLobbyPlayers(this.lobbyPlayers) + -0xc) | 0;
      n = eax;
      if (eax > 0) {
        const lobbyBar = this.lobbyScrollBar;
        lobbyBar.setMaxValue(eax);
        if ((lobbyBar.getValue() | 0) > n) {
          lobbyBar.setValue(n);
        }
      } else {
        const lobbyBar2 = this.lobbyScrollBar;
        lobbyBar2.setMaxValue(0);
        lobbyBar2.setValue(0);
      }
      this.lobbyScrollBar.autoRepeatPressedButton();

      // ---- blink cycle counter G.data_488c64 ----
      if ((readTickCount() | 0) < ((this.serverSelectTick + 0x2710) | 0)) {
        if ((countLobbyPlayers(this.lobbyPlayers) | 0) >= 1 && (readTickCount() | 0) >= ((this.serverSelectTick + 0x3e8) | 0)) {
          G.data_488c64 = 0;
          this.serverSelectTick = 0xffffd8f0;
        } else {
          G.data_488c64 = (G.data_488c64 + 1) | 0;
          G.data_488c64 = (G.data_488c64 % 6) | 0;
        }
      } else {
        G.data_488c64 = 0;
      }

      // RECT: field_0x0 left, field_0x4 top, field_0x8 right, field_0xc bottom
      const rect = zeroInit({}, 'W32_RECT');           // stack-local SDK struct
      rect.field_0x0 = 0;
      rect.field_0x4 = 0;
      rect.field_0x8 = 0x320;
      rect.field_0xc = 0x258;
      if (backBuffer === 0 || this.backgroundSurface === 0 || this.buttonsSurface === 0) {
        return 3;
      }

      // ---- hasChosenSession = any game list entry has its session chosen ----
      this.hasChosenSession = 0;
      let item = gameList.getFirstOrNextItem(1);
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
      for (;;) {
        item = backBuffer.bltFast(0, 0, this.backgroundSurface, rect, 0);
        if (item === 0) break;
        if ((item | 0) === (0x887601c2 | 0)) {
          item = restoreAppSurfaces();
          if (item !== 0) break;
        }
        if ((item | 0) !== (0x8876021c | 0)) break;
      }

      // ---- button highlight blits ----
      // srcRow / dstRow: rows of the 0x488a48 table. Both are uninitialised stack slots in the original, but they are
      // always written before they are read: hoveredButton is only ever -1 or 0..2, so whenever the hover branch below
      // is taken one of its cases sets both. The initial 0 is never read.
      let srcRow = 0;
      let dstRow = 0;
      if (this.hasChosenSession !== 0 && this.hoveredButton !== 0) {
        srcRow = 0xa;
        dstRow = 0;
        rect.field_0x0 = ro_i32(0x488ae8);
        rect.field_0x4 = ro_i32(0x488aec);
        rect.field_0x8 = ro_i32(0x488af0);
        rect.field_0xc = ro_i32(0x488af4);
        // BltFast; result unused
        backBuffer.bltFast(ro_i32(0x488a48), ro_i32(0x488a4c), this.buttonsSurface, rect, 0x11);
      }
      if (this.hasServerReply !== 0) {
        srcRow = 0x11;
        dstRow = 1;
        rect.field_0x0 = ro_i32(0x488b58);
        rect.field_0x4 = ro_i32(0x488b5c);
        rect.field_0x8 = ro_i32(0x488b60);
        rect.field_0xc = ro_i32(0x488b64);
        // BltFast; result unused
        backBuffer.bltFast(ro_i32(0x488a58), ro_i32(0x488a5c), this.buttonsSurface, rect, 0x11);
      }
      n = 1;
      if (this.hasChosenSession !== 0) {
        n = 0;
      }
      eax = this.hoveredButton;
      if (eax >= n) {
        if (eax === 0) {
          srcRow = 4;
          dstRow = 0;
        } else if (eax === 1) {
          srcRow = 6;
          dstRow = 1;
        } else if (eax === 2) {
          srcRow = 8;
          dstRow = 2;
        }
        // rect = table row srcRow
        let rowOff = srcRow << 4;
        rect.field_0x0 = ro_i32(0x488a48 + rowOff);
        rect.field_0x4 = ro_i32(0x488a4c + rowOff);
        rect.field_0x8 = ro_i32(0x488a50 + rowOff);
        rect.field_0xc = ro_i32(0x488a54 + rowOff);
        rowOff = dstRow << 4;
        item = ro_i32(0x488a48 + rowOff);
        const dstY = ro_i32(0x488a4c + rowOff);
        if (this.hoveredButton !== 1 || this.hasServerReply !== 0) {
          // BltFast; result unused
          backBuffer.bltFast(item, dstY, this.buttonsSurface, rect, 0x11);
        }
      }

      // ---- animation frame ----
      if (this.hasServerReply === 0) {
        if (this.animFrame > 0x11) {
          this.animFrame = 0;
        }
        eax = this.animFrame;
        if (eax < 6) {
          rect.field_0x0 = (Math.imul(this.animFrame, 0x24) + 0x180) | 0;
          rect.field_0x4 = 0xd2;
          rect.field_0x8 = (rect.field_0x0 + 0x24) | 0;
          rect.field_0xc = 0x24;
          // BltFast; result unused
          backBuffer.bltFast(0xab, 0x13, this.buttonsSurface, rect, 0x11);
        } else if (eax >= 0xc) {
          rect.field_0x0 = (Math.imul(this.animFrame, 0x24) + -0x30) | 0;
          rect.field_0x4 = 0xd2;
          rect.field_0x8 = (rect.field_0x0 + 0x24) | 0;
          rect.field_0xc = 0x24;
          // BltFast; result unused
          backBuffer.bltFast(0x254, 0x13, this.buttonsSurface, rect, 0x11);
        } else {
          rect.field_0x0 = 0;
          item = (this.animFrame - 7) | 0;
          switch (ugt(item, 4) ? -1 : item) {
          case 0:
            rect.field_0x4 = 0x42;
            rect.field_0x8 = 0x91;
            break;
          case 1:
            rect.field_0x4 = 0x84;
            rect.field_0x8 = 0xd1;
            break;
          case 2:
            rect.field_0x4 = 0xc6;
            rect.field_0x8 = 0x114;
            break;
          case 3:
            rect.field_0x4 = 0x108;
            rect.field_0x8 = 0x14f;
            break;
          case 4:
            rect.field_0x4 = 0x14a;
            rect.field_0x8 = 0x185;
            break;
          default:                                        // animFrame == 6
            rect.field_0x4 = 0;
            rect.field_0x8 = 0x49;
            break;
          }
          rect.field_0xc = (rect.field_0x4 + 0x42) | 0;
          // BltFast; result unused
          backBuffer.bltFast(0xcf, 5, this.buttonsSurface, rect, 0x11);
        }
      } else {
        if (this.animFrame > 5) {
          this.animFrame = 0;
        }
        rect.field_0x0 = 0;
        rect.field_0x4 = (Math.imul((this.animFrame % 3) | 0, 0x42) + 0x18c) | 0;
        rect.field_0x8 = 0x185;
        rect.field_0xc = (rect.field_0x4 + 0x42) | 0;
        // BltFast; result unused
        backBuffer.bltFast(0xcf, 5, this.buttonsSurface, rect, 0x11);
        rect.field_0x0 = (Math.imul(this.animFrame, 0x24) + 0x180) | 0;
        rect.field_0x4 = 0xd2;
        rect.field_0x8 = (rect.field_0x0 + 0x24) | 0;
        rect.field_0xc = 0x24;
        // BltFast; result unused
        backBuffer.bltFast(0xab, 0x13, this.buttonsSurface, rect, 0x11);
        // BltFast; result unused
        backBuffer.bltFast(0x254, 0x13, this.buttonsSurface, rect, 0x11);
      }

      if ((readTickCount() | 0) > ((this.lastAnimTick + 0xc7) | 0)) {
        this.lastAnimTick = readTickCount() >>> 0;
        this.animFrame = (this.animFrame + 1) | 0;
      }
      const w_20 = this.peerScrollBar;
      w_20.draw();
      const w_234 = this.chatInput;
      w_234.draw();
      const w_194 = this.lobbyScrollBar;
      w_194.draw();

      const hdc = localRef(0);                        // HDC out-param (written by GetDC before any read)
      // char[0x100] stack buffer
      const textBuf = new Int8Array(0x100);
      let esi;

      if (backBuffer.getDC(hdc) === 0) {
        // ---- status line of the selected server list entry ----
        item = this.serverList.iterateEntries(1);
        if (item !== 0) {
          do {
            if (item.isSelected() !== 0) {
              if (G.data_488c64 < 3) {
                sprintf(textBuf, 0x488c7b, item.getEntryName());
                drawShadowedTextAligned(hdc.get(), textBuf, ro_i32(0x488b98), (ro_i32(0x488b8c) + 1) | 0,
                  (ro_i32(0x488ba0) - ((ro_i32(0x488b98) + 0x28) | 0)) | 0, 3, 5);
                sprintf(textBuf, 0x488c85, item.getEntryNumber());
                drawShadowedTextAligned(hdc.get(), textBuf, (ro_i32(0x488ba0) + -0x14) | 0, (ro_i32(0x488b8c) + 1) | 0, 0x28, 0x67,
                  5);
              }
              sprintf(textBuf, 0x488c7b, item.getEntryComment());
              drawShadowedTextAligned(hdc.get(), textBuf, (ro_i32(0x488b90) + 8) | 0, (ro_i32(0x488b8c) + 1) | 0, 0x190, 3, 0);
              item = 0;
            } else {
              item = this.serverList.iterateEntries(0);
            }
          } while (item !== 0);
        }

        // ---- lobby players, skipping the first lobbyScrollBar.getValue() entries ----
        item = iteratePlayerList(this.lobbyPlayers, 1);
        n = 0;
        if ((this.lobbyScrollBar.getValue() | 0) > 0 && item !== 0) {
          for (;;) {
            n = (n + 1) | 0;
            item = iteratePlayerList(this.lobbyPlayers, 0);
            if ((this.lobbyScrollBar.getValue() | 0) <= n) break;
            if (item === 0) break;
          }
        }
        let textY = ro_i32(0x488bac);
        if (item !== 0 && ((ro_i32(0x488bb4) + -0xe) | 0) > textY) {
          for (;;) {
            const playerInfo = item.getInfoText();
            const playerName = item.getName();
            sprintf(textBuf, 0x488c68, playerName, playerInfo);
            drawShadowedTextAligned(hdc.get(), textBuf, ro_i32(0x488ba8), textY, (ro_i32(0x488bb0) - ro_i32(0x488ba8)) | 0, 3, 0);
            textY = (textY + 0xf) | 0;
            item = iteratePlayerList(this.lobbyPlayers, 0);
            if (item === 0) break;
            if (!(((ro_i32(0x488bb4) + -0xe) | 0) > textY)) break;
          }
        }

        // ---- chat text lines (chatLines is a list of line groups) ----
        const lineTotal = sumChatLineCounts(this.chatLines, 0);
        n = 0;
        textY = ro_i32(0x488bbc);
        let lineGroup;                                      // current line group
        if ((lineTotal | 0) > 0xa) {
          lineGroup = iterateChatLines(this.chatLines, 1);
          eax = lineGroup.getLineCount();
          n = ((lineTotal | 0) + -0xa) | 0;
          if ((eax | 0) > n) {
            do {
              esi = lineGroup.getLineText(n);
              const textX = (ro_i32(0x488bb8) + 0x14) | 0;
              drawShadowedTextAligned(hdc.get(), esi, textX, textY, (ro_i32(0x488bc0) - textX) | 0, 1, 0);
              n = (n + 1) | 0;
              textY = (textY + 0xf) | 0;
            } while ((lineGroup.getLineCount() | 0) > n);
          }
          lineGroup = iterateChatLines(this.chatLines, 0);
        } else {
          lineGroup = iterateChatLines(this.chatLines, 1);
        }
        while (n < (lineTotal | 0)) {
          let lineIdx = 0;
          if ((lineGroup.getLineCount() | 0) > 0) {
            do {
              esi = lineGroup.getLineText(lineIdx);
              if (lineIdx !== 0) {
                const textX2 = (ro_i32(0x488bb8) + 0x14) | 0;
                drawShadowedTextAligned(hdc.get(), esi, textX2, textY, (ro_i32(0x488bc0) - textX2) | 0, 1, 0);
              } else {
                drawShadowedTextAligned(hdc.get(), esi, ro_i32(0x488bb8), textY, (ro_i32(0x488bc0) - ro_i32(0x488bb8)) | 0, 1,
                  0);
                let prefixLen = 0;
                if (strlen(esi) !== 0 && cbyte(esi, 0) !== 0x3a) {
                  // copy the prefix up to the first ':'
                  // UNVERIFIED: original can overflow the 0x100-byte stack buffer here (the copy is bounded only by
                  // strlen(esi)).
                  let k = 0;
                  for (;;) {
                    textBuf[k] = cbyte(esi, k);
                    k = (k + 1) | 0;
                    if (ule(strlen(esi), k)) break;
                    if (cbyte(esi, k) === 0x3a) break;
                  }
                  prefixLen = k;
                }
                textBuf[prefixLen] = cbyte(esi, prefixLen);
                prefixLen = (prefixLen + 1) | 0;
                textBuf[prefixLen] = 0;
                drawShadowedTextAligned(hdc.get(), textBuf, ro_i32(0x488bb8), textY,
                  (ro_i32(0x488bc0) - ro_i32(0x488bb8)) | 0, 1, 2);
              }
              n = (n + 1) | 0;
              lineIdx = (lineIdx + 1) | 0;
              textY = (textY + 0xf) | 0;
            } while ((lineGroup.getLineCount() | 0) > lineIdx);
          }
          lineGroup = iterateChatLines(this.chatLines, 0);
        }

        // ---- session rows of the game list ----
        const brush = CreateSolidBrush(0x2000000);
        esi = ro_i32(0x488a7c);
        item = gameList.getFirstOrNextItem(1);
        n = 0;
        if ((this.peerScrollBar.getValue() | 0) > 0 && item !== 0) {
          do {
            item = gameList.getFirstOrNextItem(0);
            n = (n + 1) | 0;
          } while ((this.peerScrollBar.getValue() | 0) > n && item !== 0);
        }
        if (item !== 0 && ((ro_i32(0x488a84) + -0xe) | 0) > esi) {
          for (;;) {
            if (item.isSessionChosen() !== 0) {
              rect.field_0x0 = ro_i32(0x488a78);
              rect.field_0x4 = esi;
              rect.field_0x8 = ro_i32(0x488a80);
              rect.field_0xc = (esi + 0xf) | 0;
              FillRect(hdc.get(), rect, brush);
            }
            // text colour/style for this row
            let textStyle;
            if (uint16(item.getVersionCode()) === highUint16(G.data_476970)) {
              textStyle = 0;
            } else {
              const nextVersion = highInt16(G.data_476970) + 1;
              if (nextVersion === int16(item.getVersionCode())) {
                // zero iff the value is even
                const v = int16(item.getVersionCode());
                const signMask = v >> 31;
                if ((signMask + ((v ^ signMask) & 1)) !== 0) {
                  textStyle = 1;
                } else {
                  textStyle = 2;
                }
              } else {
                textStyle = 1;
              }
            }
            if (gameList.getSortMode() === 0) {
              const hostName = item.getHostPlayerName();
              const hostLocation = item.getHostLocation();
              sprintf(textBuf, 0x488c68, hostLocation, hostName);
            } else {
              const hostLocation = item.getHostLocation();
              const hostName = item.getHostPlayerName();
              sprintf(textBuf, 0x488c68, hostName, hostLocation);
            }
            drawShadowedTextAligned(hdc.get(), textBuf, 0x26, esi, 0x96, 1, textStyle);
            const description = item.getSessionDescription();
            const maxPlayers = int16(item.getSessionMaxPlayers());
            const playerCount = int16(item.getSessionPlayerCount());
            sprintf(textBuf, 0x488c6e, playerCount, maxPlayers, description);
            drawShadowedTextAligned(hdc.get(), textBuf, 0xbd, esi, 0x82, 1, textStyle);
            if (uint16(item.getVersionCode()) === highUint16(G.data_476970)) {
              if (int16(item.getSessionGameOption()) >= 0 && int16(item.getSessionGameOption()) < 5) {
                sprintf(textBuf, 0x488c7b, G.data_488c10[int16(item.getSessionGameOption())]);
              } else {
                sprintf(textBuf, 0x488c7b, G.data_488c10[5]);
              }
            } else {
              let isEven = false;
              const nextVersion2 = highInt16(G.data_476970) + 1;
              if (nextVersion2 === int16(item.getVersionCode())) {
                const v = int16(item.getVersionCode());
                const signMask = v >> 31;
                isEven = (signMask + ((v ^ signMask) & 1)) === 0;
              }
              if (isEven) {
                // UNVERIFIED: the index is not range-checked here; outside 0..5 the original reads past G.data_488c10[6].
                sprintf(textBuf, 0x488c7e, G.data_488c10[int16(item.getSessionGameOption())]);
              } else {
                sprintf(textBuf, 0x488c7b, item.getSessionVersionText());
              }
            }
            drawShadowedTextAligned(hdc.get(), textBuf, 0x144, esi, 0x50, 1, textStyle);
            sprintf(textBuf, 0x488c7b, item.getSessionComment());
            drawShadowedTextAligned(hdc.get(), textBuf, 0x199, esi, 0x14f, 1, textStyle);
            esi = (esi + 0xf) | 0;
            item = gameList.getFirstOrNextItem(0);
            if (item === 0) break;
            if (!(((ro_i32(0x488a84) + -0xe) | 0) > esi)) break;
          }
        }
        DeleteObject(brush);

        // ---- scrolling ticker text (G.data_4a13b4 from tickerCharIndex, at tickerX) ----
        const startX = this.tickerX;
        drawShadowedTextAligned(hdc.get(), cadd(G.data_4a13b4, this.tickerCharIndex), startX, ro_i32(0x488b4c), (0x320 - startX) | 0, 0,
          0);
        this.tickerX = (this.tickerX + -3) | 0;
        if (this.tickerX < 0) {
          esi = SelectObject(hdc.get(), G.data_477994.getFont(0));
          const textSize = zeroInit({}, 'W32_SIZE');        // stack-local SDK struct
          GetTextExtentPoint32A(hdc.get(), cadd(G.data_4a13b4, this.tickerCharIndex), 1, textSize);
          SelectObject(hdc.get(), esi);
          this.tickerX = (this.tickerX + textSize.field_0x0) | 0;
          this.tickerCharIndex = (this.tickerCharIndex + 1) >>> 0;
          if (!ugt(strlen(G.data_4a13b4), this.tickerCharIndex)) {
            this.tickerX = ro_i32(0x488b50);
            this.tickerCharIndex = 0;
            if (cbyte(G.data_477994.getConfig().getLocalAddress(), 0) === 0) {
              this.tickerNames.advanceSelection();
              // UNVERIFIED: original can overflow G.data_4a13b4 (char[0x100]) here (unbounded strcpy)
              strcpy(G.data_4a13b4, this.tickerNames.getCurrentName());
            }
          }
        }

        // ---- comment of the server list entry whose address matches the packet queue's server address ----
        if (packetQueue !== 0) {
          esi = packetQueue.getServerAddress();
          item = this.serverList.iterateEntries(1);
          if (item !== 0) {
            const serverAddr = esi;
            do {
              const entryAddr = item.getSockAddr();
              if (serverAddr.field_0x4 === entryAddr.field_0x4) {
                drawShadowedTextAligned(hdc.get(), item.getEntryComment(), 0x1e, 0x202, 0x2bc, 3, 0);
                item = 0;
              } else {
                item = this.serverList.iterateEntries(0);
              }
            } while (item !== 0);
          }
        }

        // ---- online player count text ----
        eax = this.onlinePlayerCount;
        if (eax > 1) {
          sprintf(textBuf, G.data_4a0cc0.getString(0xe, 7), eax);
        } else {
          const s_18c = this.onlinePlayerCount;
          sprintf(textBuf, G.data_4a0cc0.getString(0xe, 8), s_18c);
        }
        if (this.onlinePlayerCount > 0) {
          drawShadowedTextAligned(hdc.get(), textBuf, 0x258, 0x142, 0x12c, 3, 2);
        }
        // ReleaseDC; result unused
        backBuffer.releaseDC(hdc.get());
        rect.field_0x0 = 0;
        rect.field_0x4 = ro_i32(0x488b4c);
        rect.field_0x8 = ro_i32(0x488b48);
        rect.field_0xc = ro_i32(0x488b54);
        // BltFast; result unused
        backBuffer.bltFast(0, ro_i32(0x488b4c), this.backgroundSurface, rect, 0x10);
        rect.field_0x0 = ro_i32(0x488b50);
        rect.field_0x4 = ro_i32(0x488b4c);
        rect.field_0x8 = 0x320;
        rect.field_0xc = ro_i32(0x488b54);
        // BltFast; result unused
        backBuffer.bltFast(ro_i32(0x488b50), ro_i32(0x488b4c), this.backgroundSurface, rect, 0x10);
      }

      // ---- server list panel ----
      if (this.isServerListOpen !== 0) {
        rect.field_0x0 = ro_i32(0x488b78);
        rect.field_0x4 = ro_i32(0x488b7c);
        rect.field_0x8 = ro_i32(0x488b80);
        rect.field_0xc = ro_i32(0x488b84);
        // BltFast; result unused
        backBuffer.bltFast(ro_i32(0x488b88), ro_i32(0x488b94), this.buttonsSurface, rect, 0x10);
        const listBar = this.serverScrollBar;
        listBar.draw();
        if (backBuffer.getDC(hdc) === 0) {
          esi = ro_i32(0x488b9c);
          item = this.serverList.iterateEntries(1);
          n = 0;
          if ((listBar.getValue() | 0) > 0 && item !== 0) {
            do {
              item = this.serverList.iterateEntries(0);
              n = (n + 1) | 0;
            } while ((listBar.getValue() | 0) > n && item !== 0);
          }
          if (item !== 0 && ((ro_i32(0x488ba4) + -0xe) | 0) > esi) {
            for (;;) {
              sprintf(textBuf, 0x488c7b, item.getEntryName());
              drawShadowedTextAligned(hdc.get(), textBuf, ro_i32(0x488b98), esi,
                (ro_i32(0x488ba0) - ((ro_i32(0x488b98) + 0x28) | 0)) | 0, 1, 0);
              sprintf(textBuf, 0x488c85, item.getEntryNumber());
              drawShadowedTextAligned(hdc.get(), textBuf, (ro_i32(0x488ba0) + -0x14) | 0, esi, 0x28, 0x65, 0);
              esi = (esi + 0xf) | 0;
              item = this.serverList.iterateEntries(0);
              if (item === 0) break;
              if (!(((ro_i32(0x488ba4) + -0xe) | 0) > esi)) break;
            }
          }
          // ReleaseDC; result unused
          backBuffer.releaseDC(hdc.get());
        }
      }

      // ---- bottom message panel while there is no server reply ----
      if (G.data_477994.hasServerReply() === 0) {
        if (G.data_477994.getFocusedWidget() !== 0) {
          G.data_477994.setFocusedWidget(0);
          this.chatInput.setFocused(0);
        }
        rect.field_0x0 = 0;
        rect.field_0x4 = 0x252;
        rect.field_0x8 = 0x258;
        rect.field_0xc = 0x2b6;
        // BltFast; result unused
        backBuffer.bltFast(0x64, 0xfa, this.buttonsSurface, rect, 0x10);
        if (backBuffer.getDC(hdc) === 0) {
          eax = int16(this.serverStatus);
          let idx;
          if (eax === 1) {
            idx = 9;
          } else if (eax === 2) {
            idx = 0xa;
          } else if (eax === 3) {
            idx = 0xb;
          } else {
            idx = 0xc;
          }
          drawShadowedTextAligned(hdc.get(), G.data_4a0cc0.getString(0xe, idx), 0x190, 0x118, 0x244, 0x68, 0);
          // ReleaseDC; result unused
          backBuffer.releaseDC(hdc.get());
        }
      }

      if (this.leaveState >= 0) {
        if (G.data_477994.getFocusedWidget() !== 0) {
          G.data_477994.setFocusedWidget(0);
          this.chatInput.setFocused(0);
        }
        rect.field_0x0 = 0;
        rect.field_0x4 = 0x252;
        rect.field_0x8 = 0x258;
        rect.field_0xc = 0x2b6;
        // BltFast; result unused
        backBuffer.bltFast(0x64, 0xfa, this.buttonsSurface, rect, 0x10);
        if (backBuffer.getDC(hdc) === 0) {
          if (this.chosenButton < 0) {
            drawShadowedTextAligned(hdc.get(), G.data_4a0cc0.getString(0xe, 0xd), 0x190, 0x118, 0x244, 0x68, 0);
          } else {
            drawShadowedTextAligned(hdc.get(), G.data_4a0cc0.getString(0xe, 0xe), 0x190, 0x118, 0x244, 0x68, 0);
          }
          // ReleaseDC; result unused
          backBuffer.releaseDC(hdc.get());
        }
      } else {
        if ((countLobbyPlayers(this.lobbyPlayers) | 0) > 0 && G.data_477994.getFocusedWidget() === 0) {
          G.data_477994.setFocusedWidget(this.chatInput);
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
    handleMouseDown(x: any, y: any) {
      const mouseY = uint16(y);
      const gameList = G.data_477994.getGameList();
      const primary = G.data_477994.getPrimarySurface();
      if ((this.chosenButton | 0) >= 0) {
        return 0;
      }
      if (this.isServerListOpen !== 0) {
        const clickX = uint16(x);
        if (clickX >= ro_i32(0x488b98) && clickX <= ro_i32(0x488ba0) && mouseY >= ro_i32(0x488b9c) && mouseY <= ro_i32(0x488ba4)) {
          let index = this.serverScrollBar.getValue();
          const eax = ((mouseY - ro_i32(0x488b9c)) | 0) / 0xf | 0;
          index = (index + eax) | 0;
          // serverList points to a CServerList whose CList sits at offset 0 (field_0x0)
          if ((this.serverList.field_0x0.getCountSigned() | 0) <= index) {
            return 0;
          }
          let i = 0;
          let entry = this.serverList.iterateEntries(1);
          if (entry === 0) {
            return 0;
          }
          for (;;) {
            if (i === index) {
              G.data_477994.playSound(0, 0);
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
      const eax = uint16(x);
      if (eax >= ro_i32(0x488b88) && eax <= ro_i32(0x488b90) && mouseY >= ro_i32(0x488b8c) && mouseY <= ro_i32(0x488b94) &&
          (this.leaveState | 0) < 0) {
        if (this.isServerListOpen === 0) {
          const now = readTickCount();
          if ((now | 0) < ((this.serverSelectTick + 0x2710) | 0)) {
            return 0;
          }
        }
        this.isServerListOpen = (1 - this.isServerListOpen) | 0;
        G.data_477994.playSound(0, 0);
        return 0;
      }
      this.isServerListOpen = 0;
      if (eax >= ro_i32(0x488a78) && eax <= ro_i32(0x488a80) && mouseY >= ro_i32(0x488a7c) && mouseY <= ro_i32(0x488a84)) {
        let index = this.peerScrollBar.getValue();
        const q = ((mouseY - ro_i32(0x488a7c)) | 0) / 0xf | 0;
        index = (index + q) | 0;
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
        G.data_477994.playSound(0, 0);
        return 0;
      }
      if (this.lobbyScrollBar.handleMouseDown(eax, mouseY) !== 0) {
        return 0;
      }
      if (this.peerScrollBar.handleMouseDown(eax, mouseY) !== 0) {
        return 0;
      }
      let index = 1;
      if (this.hasChosenSession !== 0) {
        index = 0;
      }
      let i = index;
      if (index < 3) {
        const mouseX = uint16(x);
        // points at the y2 field of the {x, y, x2, y2} row
        let rowPtr = (index << 4) + 0x488a54;
        do {
          if (!(ro_i32(rowPtr - 0xc) > mouseX) && !(uint16(x) > ro_i32(rowPtr - 4)) && !(mouseY < ro_i32(rowPtr - 8)) &&
              !(mouseY > ro_i32(rowPtr))) {
            let spriteRow = 9;
            if (i === 0) {
              spriteRow = 5;
            } else if (i === 1) {
              if (this.hasServerReply === 0) {
                return 0;
              }
              spriteRow = 7;
            } else if (i === 2) {
              spriteRow = 9;
            }
            G.data_477994.playSound(0, 0);
            const srcRect = zeroInit({}, 'W32_RECT');      // stack-local SDK struct
            srcRect.field_0x0 = ro_i32(0x488a48 + (spriteRow << 4));
            srcRect.field_0x4 = ro_i32(0x488a4c + (spriteRow << 4));
            srcRect.field_0x8 = ro_i32(0x488a50 + (spriteRow << 4));
            srcRect.field_0xc = ro_i32(0x488a54 + (spriteRow << 4));
            // BltFast; result unused
            primary.bltFast(ro_i32(0x488a48 + (i << 4)), ro_i32(0x488a4c + (i << 4)), this.buttonsSurface,
              srcRect, 0x11);
            this.leaveState = 0;
            Sleep(0xfa);
            this.chosenButton = (i + 1) | 0;
            return 0;
          }
          rowPtr = (rowPtr + 0x10) | 0;
          i = (i + 1) | 0;
        } while (i < 3);
      }
      const eax2 = uint16(x);
      // sort mode buttons
      if (eax2 >= ro_i32(0x488af8) && eax2 <= ro_i32(0x488b00) && mouseY >= ro_i32(0x488afc) && mouseY <= ro_i32(0x488b04)) {
        G.data_477994.playSound(0, 0);
        if (gameList.getSortMode() !== 0) {
          gameList.setSortMode(0);
        } else {
          gameList.setSortMode(2);
        }
        return 0;
      }
      if (eax2 >= ro_i32(0x488b18) && eax2 <= ro_i32(0x488b20) && mouseY >= ro_i32(0x488b1c) && mouseY <= ro_i32(0x488b24)) {
        G.data_477994.playSound(0, 0);
        gameList.setSortMode(3);
        return 0;
      }
      if (eax2 >= ro_i32(0x488b28) && eax2 <= ro_i32(0x488b30) && mouseY >= ro_i32(0x488b2c) && mouseY <= ro_i32(0x488b34)) {
        G.data_477994.playSound(0, 0);
        gameList.setSortMode(5);
        return 0;
      }
      if (eax2 < ro_i32(0x488b38) || eax2 > ro_i32(0x488b40) || mouseY < ro_i32(0x488b3c) || mouseY > ro_i32(0x488b44)) {
        return 0;
      }
      G.data_477994.playSound(0, 0);
      gameList.setSortMode(4);
      return 0;
    }

    // Original: sub_436502 at 0x436502
    // x and y are read as words. Returns the last dragThumb result.
    /** Mouse release: forwards (x, y, released) to the three scroll bar widgets. */
    handleMouseUp(x: any, y: any) {
      const mouseX = uint16(x);
      const mouseY = uint16(y);
      this.peerScrollBar.dragThumb(mouseX, mouseY, 1);
      this.serverScrollBar.dragThumb(mouseX, mouseY, 1);
      return this.lobbyScrollBar.dragThumb(mouseX, mouseY, 1);
    }

    // Original: sub_436560 at 0x436560
    // x and y are read as words. Returns nothing.
    /** Mouse move: tracks hovered button (hover sound) and drags the three scroll bars. */
    handleMouseMove(x: any, y: any) {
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
        // points at the y2 field of the {x, y, x2, y2} row
        let rowPtr = (firstButton << 4) + 0x488a54;
        do {
          if (!(ro_i32(rowPtr - 0xc) > mouseX) && !(mouseX > ro_i32(rowPtr - 4)) && !(mouseY < ro_i32(rowPtr - 8)) &&
              !(mouseY > ro_i32(rowPtr))) {
            if (i !== 1 || this.hasServerReply !== 0) {
              hovered = i;
            }
          }
          rowPtr = (rowPtr + 0x10) | 0;
          i = (i + 1) | 0;
        } while (i < 3);
      }
      const newHover = hovered;
      if (newHover !== -1 && (this.hoveredButton | 0) !== newHover) {
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hovered;
      this.peerScrollBar.dragThumb(mouseX, mouseY, 0);
      this.serverScrollBar.dragThumb(mouseX, mouseY, 0);
      this.lobbyScrollBar.dragThumb(mouseX, mouseY, 0);
      return;
    }

    // Original: sub_436674 at 0x436674
    // Returns the last Restore result.
    /** Restores both lost DirectDraw surfaces and reloads their bitmaps when both succeed. */
    restoreSurfaces() {
      let surface = this.backgroundSurface;
      let hr = surface.restore();
      if (hr === 0) {
        surface = this.buttonsSurface;
        hr = surface.restore();
        if (hr === 0) {
          this.loadScreenSurfaces();
        }
      }
      return hr;
    }

    // Original: sub_4366a5 at 0x4366a5
    // packet is a CDatagram. Returns the result of the last call on the path taken.
    /** Handles a lobby packet: acks 0x3c-0x3f, chat lines, player list, names, acks; frees it. */
    handleNetworkPacket(packet: any) {
      const backBuffer = G.data_477994.getBackBuffer();
      const listComm = G.data_477994.getListCommunication();
      // playerId, outValue and hdc are uninitialised stack slots in the original until a callee writes them; here they
      // start as 0. hdc is read only after GetDC returned DD_OK, outValue is never read here, and in the 0x3f path
      // playerId is read only after readMsg3fPlayerInfo returned 1 (it writes it first).
      // UNVERIFIED: in the first block readMsg3cTo40PlayerId leaves playerId unwritten when the packet is shorter than
      // 4 bytes, and the original then sends its stack garbage; 0 is sent here.
      const playerId = localRef(0);                         // int32 out-param
      const peerAddr = zeroInit({}, 'SOCKADDR_IN');
      if ((packet.getMessageType() | 0) >= 0x3c && (packet.getMessageType() | 0) < 0x40) {
        let reply = new CDatagram().initDatagram();
        if (reply !== 0) {
          packet.readMsg3cTo40PlayerId(playerId);
          packet.copyPeerAddressTo(peerAddr);
          reply.buildMsg40(playerId.get());
          reply.setPeerAddress(peerAddr);
          if (listComm.queueOutgoingMessage(reply) === 0) {
            if (reply !== 0) {
              reply.destroy(1);
            }
          }
        }
      }
      let result = packet.getMessageType();
      if (result === 0x100) {
        if (this.hasServerReply === 0) {
          this.silentTickCount = 0;
        }
        // writes the int16 serverStatus
        result = packet.readMsg100Word(ref(this, 'field_0x190'));
      } else if (result === 0xb) {
        return this.tickerNames.addItemIfAbsent(packet);
      } else if (result === 0x7a || result === 0x7b) {
        return result;
      } else if (result === 0x3e) {
        return addOrUpdatePlayer(this.lobbyPlayers, packet);
      } else if (result === 0x3f) {
        const hdc = localRef(0);                      // HDC (out-param of GetDC)
        result = backBuffer.getDC(hdc);
        if (result === 0) {
          const outValue = localRef(0);                     // int32 out-param
          const playerName = new Int8Array(0x1c);            // stack char buffers
          const shortBuf = new Int8Array(0xc);
          const chatText = new Int8Array(0x54);
          result = packet.readMsg3fPlayerInfo(playerId, outValue, playerName, shortBuf, chatText);
          if (result !== 0) {
            const chatList = this.chatLines;
            result = hasChatMessageId(chatList, playerId.get());
            if (result === 0) {
              const lineBuf = new Int8Array(0x70);         // stack char buffer
              sprintf(lineBuf, 0x488ca0, playerName, chatText);
              result = addChatLine(chatList, lineBuf, hdc.get(), playerId.get());
            }
          }
          result = backBuffer.releaseDC(hdc.get());
        }
      } else if (result === 0x40) {
        return removeAckedPacket(this.pendingMessages, packet);
      }
      if (packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_4368a0 at 0x4368a0
    // Periodic connect/retry step. Returns the result of the last call on the path taken.
    /** Joins the chosen session (msg 0x3c) or every 5 s sends keepalive 0x3e and prunes players. */
    updateGameConnection() {
      const config = G.data_477994.getConfig();
      G.data_477994.getListCommunication();
      if ((this.leaveState | 0) >= 0) {
        return pruneAbsentPlayers(this.lobbyPlayers);
      }
      let result;
      // sign of the 16-bit value
      if (int16(this.joinedSlot) >= 0) {
        result = readTickCount();
        if ((result | 0) <= ((this.lastKeepaliveTick + 0x1388) | 0)) {
          return result;
        }
        result = readTickCount();
        this.lastKeepaliveTick = result | 0;
        if ((this.keepaliveCounter | 0) > 2) {
          this.keepaliveCounter = 0;
          let esi: any = new CDatagram();
          result = esi;
          result = esi.initDatagram();
          esi = result;
          if (esi !== 0) {
            const seq = this.nextMessageSequence();
            const r_eeb0 = config.getLocationName();
            const r_4e20 = config.getPlayerName();
            esi.buildMsg3ePlayerInfo(seq, int16(this.joinedSlot), r_4e20, r_eeb0);
            esi.setPeerAddress(this.hostSockAddr);
            result = addPendingPacket(this.pendingMessages, esi, seq);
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
      let esi = this.serverList.iterateEntries(1);
      if (esi !== 0 && esi.isSelected() === 0) {
        for (;;) {
          esi = this.serverList.iterateEntries(0);
          if (esi === 0) break;
          if (esi.isSelected() !== 0) break;
        }
      }
      if (esi === 0) {
        esi = this.serverList.getLastEntry();
        result = esi;
        if (esi !== 0) {
          result = esi.setSelected(1);
        }
        return result;
      }
      const r_6f20 = esi.getSockAddr();
      const hostAddr = this.hostSockAddr;
      memmove(hostAddr, r_6f20, 0x10);
      result = htons(0x31df);
      this.hostSockAddr.field_0x2 = result & 0xffff;
      this.joinedSlot = 0;
      let msg: any = new CDatagram();
      result = msg;
      result = msg.initDatagram();
      msg = result;
      if (msg !== 0) {
        const seq = this.nextMessageSequence();
        const r_eeb0 = config.getLocationName();
        const r_4e20 = config.getPlayerName();
        msg.buildMsg3cPlayerInfo(seq, r_4e20, r_eeb0);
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
      G.data_477994.getListCommunication();
      G.data_477994.getGameList();
      if (G.data_477994.hasServerReply() !== 0) {
        this.silentTickCount = 0;
        this.hasServerReply = 1;
      } else {
        this.hasServerReply = 0;
      }
      this.silentTickCount = (this.silentTickCount + 1) | 0;
      let result = this.silentTickCount;
      if (!((result | 0) > 5 && this.hasServerReply === 0 && this.isUnreachableWindowShown === 0)) {
        result = G.data_477994.hasInfoWindow();
        if (result !== 0 && this.hasServerReply !== 0 && this.isUnreachableWindowShown === 1) {
          result = G.data_477994.replaceInfoWindow(0, 0);
          this.isUnreachableWindowShown = 0;
        }
        return result;
      }
      this.isUnreachableWindowShown = 1;
      let infoWindow: any = new CInfoWindow();
      result = infoWindow;
      const s_f = G.data_4a0cc0.getString(0xe, 0xf);
      result = infoWindow.initInfoWindow(s_f, 1);
      infoWindow = result;
      if (infoWindow === 0) {
        return result;
      }
      result = infoWindow.openInfoWindow(G.data_477994.getDirectDraw());
      if (result === 0) {
        if (infoWindow === 0) {
          return result;
        }
        infoWindow.releaseSurface();
        result = crtOperatorDelete(infoWindow);
        return result;
      }
      const s_10 = G.data_4a0cc0.getString(0xe, 0x10);
      const msgBuffer = new Int8Array(0x54);                 // stack char buffer
      // sprintf with no extra arguments
      sprintf(msgBuffer, s_10);
      infoWindow.setBodyLine(0, msgBuffer);
      const s_11 = G.data_4a0cc0.getString(0xe, 0x11);
      infoWindow.setBodyLine(2, s_11);
      result = G.data_477994.replaceInfoWindow(infoWindow, 1);
      return result;
    }

    // Original: sub_436c70 at 0x436c70
    /** Returns the int16 joined-game slot, sign-extended (-1 when not in a game). */
    getJoinedSlot() {
        return int16(this.joinedSlot);
    }
}

// Original: sub_434340 at 0x434340
// The second argument is never read.
/** Loads the start-net screen surfaces; returns 1 on success, else 0. */
export function prepareStartNetScreen(screen: any, unused1: any) {
  G.data_477994.getPrimarySurface();
  const loaded = screen.loadScreenSurfaces();
  // 0 if loaded == 0, else 1
  return ult(loaded, 1) ? 0 : 1;
}

