// The multiplayer "join game" lobby screen on the client side: game info sent by the host, the player list with
// pings, a chat/name input box, and the join/leave handshake with the host.
// The button rectangles at 0x477890 are a read-only RECT[5] table (left, top, right, bottom; stride 16).
// Original: size 0x29c, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, int16, localRef, ref, ugt, uint16, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CDatagram, CDib, CInfoWindow, CPacket } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, sprintf, strcpy } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { drawShadowedTextAligned, formatNumberWithSpaces } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>

// CJoinGameScreen has no vtable; its member functions are methods of this class (create one with new CJoinGameScreen()).
export class CJoinGameScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_417860 at 0x417860
    /** Ctor: builds scroll bar, chat input and player list; resets game info and timers. */
    initJoinGameScreen(): any {
      this.playerListScrollBar.initScrollBar();
      this.nameInput.initTextWidget();
      this.playerList.initObjList();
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
      input.initLayout(0x28, ro_i32(0x4778d0), ro_i32(0x4778d4), (ro_i32(0x4778d8) - ro_i32(0x4778d0)) | 0, 2,
        (ro_i32(0x4778dc) - ro_i32(0x4778d4)) | 0);
      input.setScrollWhenFull(1);
      input.setText(0x4778f2);
      input.setFocused(1);
      input.setNextWidget(input);
      input.setPrevWidget(input);
      G.data_477994.setFocusedWidget(input);
      this.pruneCounter = 0;
      // empty string
      strcpy(this.mapName, 0x4778f0);
      strcpy(this.gameDescription, 0x4778f0);
      this.gameMode = 0;
      this.maxPlayers = 2;
      this.playerSlotId = 0;
      this.lastPollTick = readTickCount() >>> 0;
      this.pollAttempts = 0;
      this.blinkState = 1;
      this.blinkTick = readTickCount() >>> 0;
      this.hostOptionFlag = 1;
      this.startingCash = 0x30d40;
      this.joinRequestSent = 0;
      return this;
    }

    // Original: sub_417a32 at 0x417a32
    // Returns the scroll bar destructor's result.
    /** Dtor: releases surfaces and palette, destroys the player list and both widgets. */
    destroyJoinGameScreen() {
      const primary = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
      let surf = this.backgroundSurface;
      if (surf !== 0) {
        surf.release();
        this.backgroundSurface = 0;
      }
      surf = this.buttonSurface;
      if (surf !== 0) {
        surf.release();
        this.buttonSurface = 0;
      }
      if (this.palette !== 0) {
        if (primary !== 0) {
          primary.setPalette(0);
        }
        const curPal = this.palette;
        curPal.release();
        this.palette = 0;
      }
      this.playerList.destroyObjList();
      this.nameInput.destructTextBox();
      return this.playerListScrollBar.destructSlider();
    }

    // Original: sub_417ae6 at 0x417ae6
    // Returns the focused widget, or setText's result when the text is cleared.
    /** Clears the chat input if it currently has keyboard focus. */
    clearFocusedChatInput() {
      const focused = G.data_477994.getFocusedWidget();
      const input = this.nameInput;
      if (focused === input) {
        return input.setText(0x4778f2);
      }
      return focused;
    }

    // Original: sub_417b13 at 0x417b13
    // The palette branch is dead: this.palette is never set.
    /** Loads JoinGame.bmp and JoinGaBu.bmp surfaces and hands buttons to the scroll bar; 1 on success. */
    loadScreenSurfaces() {
      const dib1 = new CDib();
      dib1.initDib();
      const dib2 = new CDib();
      dib2.initDib();
      const primary = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primary.setPalette(curPal);
        // A LOGPALETTE with 256 entries. The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written before CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();
          dib1.destructDib();
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        // fieldPtr(logPal, 4) is palPalEntry
        palObj.getEntries(0, 0, 0x100, fieldPtr(logPal, 4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
      }
      // "Pics\JoinGame.bmp"
      let surf = ddLoadBitmap(directDraw, 0x4778f3, 0, 0);
      this.backgroundSurface = surf;
      if (surf === 0) {
        // "Couldn't load Pics\JoinGame.bmp"
        appendErrorLog(0x477917, 0);
        dib2.destructDib();
        dib1.destructDib();
        return 0;
      }
      // "Pics\JoinGaBu.bmp"
      surf = ddLoadBitmap(directDraw, 0x477905, 0, 0);
      this.buttonSurface = surf;
      if (surf === 0) {
        // "Couldn't load Pics\JoinGaBu.bmp"
        appendErrorLog(0x477937, 0);
        dib2.destructDib();
        dib1.destructDib();
        return 0;
      }
      ddSetColorKey(surf, -1);
      this.playerListScrollBar.setSourceSurface(this.buttonSurface);
      dib2.destructDib();
      dib1.destructDib();
      return 1;
    }

    // Original: sub_417c90 at 0x417c90
    // Updates the scroll range from the list count, blits the background, the hovered button and the blinking
    // button, draws both widgets, then (inside a GetDC/ReleaseDC pair) the game info texts and the visible list rows;
    // after ReleaseDC blits a ready marker per visible row, and finally removes every other player whose ping is 0.
    // Always returns 0.
    /** Draws background, buttons, game info and player rows; drops players that stopped responding. */
    drawFrame() {
      const backBuffer = G.data_477994.getBackBuffer();
      const comm = G.data_477994.getCommObject();
      // count of the player list's embedded CList
      let res = (this.playerList.field_0x0.getSignedCount() + -8) | 0;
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
      const srcRect = zeroInit({}, 'W32_RECT');            // left, top, right, bottom
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x320;
      srcRect.field_0xc = 0x258;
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
      for (;;) {
        entry = backBuffer.bltFast(0, 0, this.backgroundSurface, srcRect, 0);
        if (entry === 0) break;
        if ((entry | 0) === (0x887601c2 | 0)) {
          entry = restoreAppSurfaces();
          if (entry !== 0) break;
        }
        if ((entry | 0) !== (0x8876021c | 0)) break;
      }
      if (this.hoveredButton === 0) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0;
        srcRect.field_0x8 = 0xc8;
        srcRect.field_0xc = 0x2a;
        const off = this.hoveredButton << 4;
        backBuffer.bltFast(ro_i32(0x477890 + off), ro_i32(0x477894 + off), this.buttonSurface, srcRect, 0x11);
      }
      if (uint16(this.isReady) === 1 || this.blinkState !== 0) {
        srcRect.field_0x0 = ro_i32(0x4778a0);
        srcRect.field_0x4 = ro_i32(0x4778a4);
        srcRect.field_0x8 = ro_i32(0x4778a8);
        srcRect.field_0xc = ro_i32(0x4778ac);
        backBuffer.bltFast((ro_i32(0x4778c0) + 0xc) | 0, (ro_i32(0x4778c4) + 4) | 0, this.buttonSurface, srcRect,
          0x11);
      }
      if ((readTickCount() | 0) > ((this.blinkTick + 0xfa) | 0)) {
        this.blinkTick = readTickCount() >>> 0;
        this.blinkState = (1 - this.blinkState) | 0;
      }
      const w_b0 = this.nameInput;
      w_b0.draw();
      const w_10 = this.playerListScrollBar;
      w_10.draw();
      const hdcRef = localRef(0);                         // HDC out-param (written by GetDC before any read)
      // 0x54-byte stack buffer in the original
      const textBuf = new Int8Array(0x54);
      res = backBuffer.getDC(hdcRef);
      if (res === 0) {
        drawShadowedTextAligned(hdcRef.get(), G.data_488c10[this.gameMode], 0x147, 0x155, 0xc8, 2, 2);
        drawShadowedTextAligned(hdcRef.get(), this.mapName, 0x147, 0x133, 0x24a, 2, 2);
        // "%ld"
        sprintf(textBuf, 0x477957, this.maxPlayers);
        drawShadowedTextAligned(hdcRef.get(), textBuf, 0x147, 0x177, 0x64, 2, 2);
        const cashText = formatNumberWithSpaces(this.startingCash);
        drawShadowedTextAligned(hdcRef.get(), cashText, 0x147, 0x199, 0xc8, 2, 2);
        if (this.hostOptionFlag !== 0) {
          // sprintf with the table string as format, no further arguments
          sprintf(textBuf, G.data_4a0cc0.getString(8, 0));
        } else {
          sprintf(textBuf, G.data_4a0cc0.getString(8, 1));
        }
        drawShadowedTextAligned(hdcRef.get(), textBuf, 0x147, 0x1bb, 0x64, 2, 2);
        drawShadowedTextAligned(hdcRef.get(), this.gameDescription, 0x148, 0x1de, 0x1bd, 2, 2);
        const playerName = G.data_477994.getConfig().getPlayerName();
        drawShadowedTextAligned(hdcRef.get(), playerName, 0x4f, 0x73, 0xdc, 2, 2);
        let rowY = ro_i32(0x4778e4);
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
        if (entry !== 0 && ((ro_i32(0x4778ec) + -0xe) | 0) > rowY) {
          const rowList = this.playerList;
          for (;;) {
            if (uint16(entry.getPlayerId()) === uint16(this.playerSlotId)) {
              sprintf(textBuf, G.data_4a0cc0.getString(8, 5));
              drawShadowedTextAligned(hdcRef.get(), textBuf, 0x12b, 0x73, 0x5f, 2, 2);
            } else {
              let nameColor;
              if (entry.isStatusNegative() !== 0) {
                nameColor = 1;
              } else {
                nameColor = 2;
              }
              if (cbyte(entry.getPlayerName(), 0) !== 0) {
                if (entry.isStatusNegative() !== 0) {
                  // UNVERIFIED: the original can overflow the 0x54-byte stack buffer here (unbounded sprintf of a
                  // packet string)
                  const entryName = entry.getPlayerName();
                  sprintf(textBuf, G.data_4a0cc0.getString(8, 2), entryName);
                } else {
                  // "%s"
                  // UNVERIFIED: the original can overflow the 0x54-byte stack buffer here
                  sprintf(textBuf, 0x47795b, entry.getPlayerName());
                }
              } else {
                sprintf(textBuf, G.data_4a0cc0.getString(8, 3));
              }
              drawShadowedTextAligned(hdcRef.get(), textBuf, 0x4f, rowY, 0xdc, 1, nameColor);
              let ping = 0;
              if (comm === 0) {
                sprintf(textBuf, G.data_4a0cc0.getString(8, 4));
              } else {
                const playerId = entry.getPlayerId();
                ping = comm.getPlayerPing(playerId);
                sprintf(textBuf, 0x477957, ping);
              }
              if ((ping | 0) <= 0x3e8) {
                drawShadowedTextAligned(hdcRef.get(), textBuf, 0x12b, rowY, 0x5f, 1, 0);
              } else if ((ping | 0) <= 0x5dc) {
                drawShadowedTextAligned(hdcRef.get(), textBuf, 0x12b, rowY, 0x5f, 1, 2);
              } else {
                drawShadowedTextAligned(hdcRef.get(), textBuf, 0x12b, rowY, 0x5f, 1, 1);
              }
              if (cbyte(entry.getInfoText(), 0) !== 0) {
                // UNVERIFIED: the original can overflow the 0x54-byte stack buffer here
                sprintf(textBuf, 0x47795b, entry.getInfoText());
                drawShadowedTextAligned(hdcRef.get(), textBuf, ro_i32(0x4778d0), rowY, (ro_i32(0x4778d8) - ro_i32(0x4778d0)) | 0, 1, 2);
              }
              rowY = (rowY + 0xf) | 0;
            }
            entry = rowList.getFirstOrNextItem(0);
            if (entry === 0) break;
            if (!(((ro_i32(0x4778ec) + -0xe) | 0) > rowY)) break;
          }
        }
        backBuffer.releaseDC(hdcRef.get());
        rowY = ro_i32(0x4778e4);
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
        if (entry !== 0 && ((ro_i32(0x4778ec) + -0xe) | 0) > rowY) {
          const markList = this.playerList;
          do {
            if (uint16(entry.getPlayerId()) !== uint16(this.playerSlotId)) {
              if (uint16(entry.getReadyFlag()) !== 0) {
                srcRect.field_0x0 = ro_i32(0x4778b0);
                srcRect.field_0x4 = ro_i32(0x4778b4);
                srcRect.field_0x8 = ro_i32(0x4778b8);
                srcRect.field_0xc = ro_i32(0x4778bc);
                backBuffer.bltFast((ro_i32(0x4778c0) + 0xc) | 0, rowY, this.buttonSurface, srcRect, 0x11);
              }
              rowY = (rowY + 0xf) | 0;
            }
            entry = markList.getFirstOrNextItem(0);
            if (entry === 0) break;
          } while (((ro_i32(0x4778ec) + -0xe) | 0) > rowY);
        }
      }
      const pruneList = this.playerList;
      entry = pruneList.getFirstOrNextItem(1);
      if (entry === 0) {
        return 0;
      }
      for (;;) {
        if (uint16(entry.getPlayerId()) !== uint16(this.playerSlotId)) {
          const playerId = entry.getPlayerId();
          if (comm.getPlayerPing(playerId) === 0) {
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
    // Returns 0, or 1 after the leave button (RECT 0x477890) was pressed.
    /** Click: focuses chat, scrolls, toggles the ready flag, or leaves (sends notice, returns 1). */
    handleMouseDown(x: any, y: any) {
      const mx = uint16(x);
      const my = uint16(y);
      const primary = G.data_477994.getPrimarySurface();
      const comm = G.data_477994.getCommObject();
      if (this.nameInput.containsPoint(mx, my) !== 0) {
        const focused = G.data_477994.getFocusedWidget();
        if (focused !== 0) {
          focused.setFocused(0);
        }
        const input = this.nameInput;
        G.data_477994.setFocusedWidget(input);
        input.setFocused(1);
        G.data_477994.playSound(0, 0);
        return 0;
      }
      if (this.playerListScrollBar.handleMouseDown(mx, my) !== 0) {
        return 0;
      }
      if (mx >= ro_i32(0x477890) && mx <= ro_i32(0x477898) && my >= ro_i32(0x477894) && my <= ro_i32(0x47789c)) {
        G.data_477994.playSound(0, 0);
        const srcRect = zeroInit({}, 'W32_RECT');          // left, top, right, bottom
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x2a;
        srcRect.field_0x8 = 0xc8;
        srcRect.field_0xc = 0x54;
        primary.bltFast(ro_i32(0x477890), ro_i32(0x477894), this.buttonSurface, srcRect, 0x11);
        if (comm !== 0) {
          let packet = new CPacket().initPacket();
          if (packet !== 0) {
            const slotId = int16(this.playerSlotId);             // signed 16-bit test below
            if (slotId > 0) {
              const str = G.data_4a0cc0.getString(8, 6);
              const playerName = G.data_477994.getConfig().getPlayerName();
              packet.writeNoticeMessage(playerName, str, slotId);
            } else {
              const str = G.data_4a0cc0.getString(8, 7);
              const playerName = G.data_477994.getConfig().getPlayerName();
              packet.writeNoticeMessage(playerName, str, 0);
            }
            if (comm.sendPacket(packet) === 0) {
              if (packet !== 0) {
                packet.destroy(1);
              }
            }
          }
        }
        Sleep(0xfa);
        return 1;
      }
      if (mx >= ro_i32(0x4778c0) && mx <= ro_i32(0x4778c8) && my >= ro_i32(0x4778c4) && my <= ro_i32(0x4778cc)) {
        G.data_477994.playSound(0, 0);
        // only the low word of the result is stored
        this.isReady = ((1 - this.isReady) << 16) >> 16;
        return 0;
      }
      return 0;
    }

    // Original: sub_418741 at 0x418741
    /** Mouse release: forwards (x, y, released) to the scroll bar widget. */
    handleMouseUp(x: any, y: any) {
      return this.playerListScrollBar.dragThumb(uint16(x), uint16(y), 1);
    }

    // Original: sub_418765 at 0x418765
    // hoveredButton = 0 inside RECT 0x477890, else -1 (sound 9 on entering).
    /** Mouse move: tracks the hovered leave button (hover sound) and drags the scroll bar. */
    handleMouseMove(x: any, y: any) {
      const mx = uint16(x);
      let hover = -1;
      if (mx >= ro_i32(0x477890) && mx <= ro_i32(0x477898) && uint16(y) >= ro_i32(0x477894) &&
          uint16(y) <= ro_i32(0x47789c)) {
        hover = 0;
      }
      if (hover !== -1 && (this.hoveredButton | 0) !== hover) {
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hover;
      return this.playerListScrollBar.dragThumb(mx, uint16(y), 0);
    }

    // Original: sub_4187d7
    // Dispatches on the control message type through the original's jump table at 0x477960 (9 entries,
    // index = type - 2). Except for types 4 and 7 (handed to the player list), the packet is deleted at the end.
    /** Dispatches a host control packet (slot id, game info, player list, kick, abort); frees it. */
    handleNetworkPacket(packet: any) {
      const comm = G.data_477994.getCommObject();
      const kickedGames = G.data_477994.getKickedGames();
      const peers = G.data_477994.getGameList();
      let res: any = packet.getControlMessageType();
      let obj: any = (res - 2) | 0;
      let infoWin = 0;                                     // written before every read
      let target = 0x418af8;
      if (!ugt(obj, 8)) {
        target = ro_u32(0x477960 + obj * 4);              // jump table
      }
      switch (target) {
        case 0x418828: {                                  // type 2
          // writes a word to playerSlotId
          res = packet.readPlayerIdMessage(ref(this, 'field_0xf8'));
          break;
        }
        case 0x41883c: {                                  // types 4 and 7
          return this.playerList.applyPlayerPacket(packet);          // the message is kept by the list
        }
        case 0x418853: {                                  // type 3
          // UNVERIFIED: uninitialised in the original if readGameSettingsMessage does not write it
          const optFlagRef = localRef(0);
          res = packet.readGameSettingsMessage(ref(this, 'field_0x278'), ref(this, 'field_0x274'), this.mapName, this.gameDescription,
            ref(this, 'field_0x290'), optFlagRef);
          if (optFlagRef.get() !== 0) {
            this.hostOptionFlag = 1;
          } else {
            this.hostOptionFlag = 0;
          }
          res = 0;
          this.mapName[0x31] = 0;
          this.gameDescription[0xff] = 0;
          break;
        }
        case 0x4188b1: {                                  // type 6
          // out-word; the upper bytes are never compared
          const kickIdRef = localRef(0);
          res = packet.readKickPlayerMessage(kickIdRef);
          if (res === 0) break;
          if (uint16(this.playerSlotId) !== uint16(kickIdRef.get())) break;
          obj = new CInfoWindow();
          res = obj;
          const str = G.data_4a0cc0.getString(8, 8);
          obj = obj.initInfoWindow(str, 1);
          res = obj;
          infoWin = obj;
          if (obj === 0) break;
          res = obj.openInfoWindow(G.data_477994.getDirectDraw());
          if (res === 0) {
            res = cleanupInfoWindow_418b10(infoWin, res);
            break;
          }
          obj.setBodyLine(0, G.data_4a0cc0.getString(8, 9));
          obj.setBodyLine(2, G.data_4a0cc0.getString(8, 0xa));
          res = G.data_477994.replaceInfoWindow(obj, 2);
          if (comm !== 0) {
            obj = new CPacket();
            res = obj;
            obj = obj.initPacket();
            res = obj;
            if (obj !== 0) {
              const slotId = int16(this.playerSlotId);           // signed 16-bit test below
              if (slotId > 0) {
                const str = G.data_4a0cc0.getString(8, 0xb);
                const playerName = G.data_477994.getConfig().getPlayerName();
                res = obj.writeNoticeMessage(playerName, str, slotId);
              } else {
                const str = G.data_4a0cc0.getString(8, 0xc);
                const playerName = G.data_477994.getConfig().getPlayerName();
                res = obj.writeNoticeMessage(playerName, str, 0);
              }
              res = comm.sendPacket(obj);
              if (res === 0) {
                if (obj !== 0) {
                  res = obj.destroy(1);
                }
              }
            }
          }
          obj = peers.getFirstOrNextItem(1);
          res = obj;
          if (obj !== 0) {
            res = obj.isSessionChosen();
            if (res === 0) {
              do {
                obj = peers.getFirstOrNextItem(0);
                res = obj;
                if (obj === 0) break;
                res = obj.isSessionChosen();
              } while (res === 0);
            }
          }
          if (obj === 0) break;
          res = kickedGames.recordKick(obj);
          break;
        }
        case 0x418a57: {                                  // type 10
          obj = new CInfoWindow();
          res = obj;
          const str = G.data_4a0cc0.getString(8, 0xd);
          obj = obj.initInfoWindow(str, 1);
          res = obj;
          infoWin = obj;
          if (obj === 0) break;
          res = obj.openInfoWindow(G.data_477994.getDirectDraw());
          if (res === 0) {
            res = cleanupInfoWindow_418b10(infoWin, res);
            break;
          }
          obj.setBodyLine(0, G.data_4a0cc0.getString(8, 0xe));
          obj.setBodyLine(1, G.data_4a0cc0.getString(8, 0xf));
          obj.setBodyLine(3, G.data_4a0cc0.getString(8, 0x10));
          res = G.data_477994.replaceInfoWindow(obj, 2);
          break;
        }
        default:                                          // types 5, 8, 9 and out-of-range
          break;
      }
      if (packet !== 0) {
        res = packet.destroy(1);
      }
      return res;
    }

    // Original: sub_418b30 at 0x418b30
    // Returns the last value computed on each path; the only caller ignores it.
    /** Polls joining: resends connect/join requests on timers, shows timeout info windows. */
    updateJoinHandshake() {
      let self = this;
      let res;
      let obj;
      let ptr;
      const comm = G.data_477994.getCommObject();
      const config = G.data_477994.getConfig();
      const listComm = G.data_477994.getListCommunication();
      res = G.data_477994.getGameList();
      ptr = res;
      if (comm === 0) {
        if (self.field_0x284 > 5) {
          res = G.data_477994.hasInfoWindow();
          if (res !== 0) {
            return res;
          }
          res = new CInfoWindow();
          obj = res;
          if (obj) {
            res = G.data_4a0cc0.getString(8, 0x11);
            res = obj.initInfoWindow(res, 1);
            obj = res;
          }
          self = obj;                                        // this is no longer kept
          if (obj === 0) {
            return res;
          }
          res = G.data_477994.getDirectDraw();
          res = obj.openInfoWindow(res);
          if (res === 0) {
            return cleanupInfoWindow_418eec(self, res);
          }
          res = G.data_4a0cc0.getString(8, 0x12);
          res = obj.setBodyLine(0, res);
          res = G.data_4a0cc0.getString(8, 0x13);
          res = obj.setBodyLine(1, res);
          res = G.data_4a0cc0.getString(8, 0x14);
          res = obj.setBodyLine(3, res);
          res = G.data_477994.replaceInfoWindow(obj, 2);
          return res;
        }
        res = readTickCount();
        let deadline = (self.field_0x280 + 0x1388) | 0;
        if ((res | 0) <= deadline) {
          return res;
        }
        res = readTickCount();
        self.field_0x280 = res >>> 0;
        if (listComm === 0) {
          return res;
        }
        res = ptr.getFirstOrNextItem(1);
        obj = res;
        if (obj !== 0) {
          res = obj.isSessionChosen();
          if (res === 0) {
            for (;;) {
              res = ptr.getFirstOrNextItem(0);
              obj = res;
              if (obj === 0) {
                break;
              }
              res = obj.isSessionChosen();
              if (res !== 0) {
                break;
              }
            }
          }
        }
        if (obj === 0) {
          return res;
        }
        res = new CDatagram();
        ptr = res;
        if (ptr) {
          res = ptr.initDatagram();
          ptr = res;
        }
        if (ptr === 0) {
          return res;
        }
        const clientId = listComm.getClientId();
        res = obj.getSessionId();
        ptr.buildMsg01(res, clientId);
        res = obj.getHostAddress();
        res = ptr.setPeerAddress(res);
        res = listComm.queueOutgoingMessage(ptr);
        self.field_0x284 = (self.field_0x284 + 1) | 0;
        return res;
      }
      res = G.data_477994.hasInfoWindow();
      if (res !== 0) {
        return res;
      }
      res = readTickCount();
      let deadline = (self.field_0x280 + 0x3e8) | 0;
      if ((res | 0) <= deadline) {
        return res;
      }
      res = readTickCount();
      self.field_0x280 = res >>> 0;
      res = new CPacket();
      obj = res;
      if (obj) {
        res = obj.initPacket();
        obj = res;
      }
      if (obj === 0) {
        return res;
      }
      if (self.field_0xf8 >= 1) {
        const myClientId = listComm.getClientId();
        // the callee reads only the low word
        const readyFlag = self.field_0x27c;
        const inputText = self.field_0xb0.getText();
        const playerName = config.getPlayerName();
        // the callee reads only the low word of field_0xf8
        res = obj.writePlayerInfoMessage(self.field_0xf8, playerName, 0, inputText, readyFlag, myClientId);
        res = comm.sendPacket(obj);
        if (res === 0) {
          if (obj !== 0) {
            res = obj.destroy(1);
          }
        }
        if (self.field_0x10c > 0xf) {
          res = self.field_0xfc.pruneStaleItems();
          self.field_0x10c = 0;
          return res;
        }
        self.field_0x10c = (self.field_0x10c + 1) | 0;
        return res;
      }
      if (self.field_0x284 > 0x19) {
        res = G.data_477994.hasInfoWindow();
        if (res !== 0) {
          return res;
        }
        res = new CInfoWindow();
        obj = res;
        if (obj) {
          res = G.data_4a0cc0.getString(8, 0x15);
          res = obj.initInfoWindow(res, 1);
          obj = res;
        }
        self = obj;                                          // this is no longer kept
        if (obj === 0) {
          return res;
        }
        res = G.data_477994.getDirectDraw();
        res = obj.openInfoWindow(res);
        if (res === 0) {
          return cleanupInfoWindow_418eec(self, res);
        }
        res = G.data_4a0cc0.getString(8, 0x16);
        res = obj.setBodyLine(0, res);
        res = G.data_4a0cc0.getString(8, 0x17);
        res = obj.setBodyLine(2, res);
        res = G.data_477994.replaceInfoWindow(obj, 2);
        return res;
      }
      self.field_0x284 = (self.field_0x284 + 1) | 0;
      if (self.field_0x298 === 0) {
        res = obj.writeJoinRequestMessage();
        res = comm.sendPacket(obj);
        if (res !== 0) {
          self.field_0x298 = 1;
          return res;
        }
      }
      if (obj === 0) {
        return res;
      }
      res = obj.destroy(1);
      return res;
    }

    // Original: sub_418f07 at 0x418f07
    // No null checks on the surfaces.
    /** Restores both lost DirectDraw surfaces and reloads their bitmaps when both succeed. */
    restoreSurfaces() {
      let surf = this.backgroundSurface;
      let hr = surf.restore();
      if (hr === 0) {
        surf = this.buttonSurface;
        hr = surf.restore();
        if (hr === 0) {
          this.loadScreenSurfaces();
        }
      }
      return hr;
    }

    // Original: sub_41f160 at 0x41f160
    /** Returns the embedded player list object. */
    getPlayerSlotList() {
      return this.playerList;
    }

    // Original: sub_417ac0 at 0x417ac0
    // The argument is never read.
    /** Touches the primary surface and loads screen surfaces; returns 1 on success, else 0. */
    prepareSurfaces(unused1: any) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadScreenSurfaces();
      return ult(loaded, 1) ? 0 : 1;
    }
}

// Helper (not an original function): the shared tail of handleNetworkPacket when opening an info window failed.
function cleanupInfoWindow_418b10(infoWin: any, res: any) {
  if (infoWin === 0) {
    return res;
  }
  infoWin.releaseSurface();
  crtOperatorDelete(infoWin);
  // UNVERIFIED: the original carries operator delete's leftover value (p - 4) onward; the port returns 0 here.
  // No caller reads handleNetworkPacket's result.
  return 0;
}

// Helper (not an original function): the shared tail of updateJoinHandshake when opening an info window failed
// (res is that result, 0).
function cleanupInfoWindow_418eec(infoWin: any, res: any) {
  if (infoWin) {
    res = infoWin.releaseSurface();
    crtOperatorDelete(infoWin);
    // UNVERIFIED: the original returns operator delete's leftover value (p - 4), which cannot be represented; the
    // port returns 0 here. The only caller ignores updateJoinHandshake's result.
    return 0;
  }
  return res;
}

