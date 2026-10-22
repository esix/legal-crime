// CJoinGameScreen_part1.js — CJoinGameScreen (no vtable, 0x29c bytes; ctor sub_417860), batch B_417860.
// Layout: docs/specs/structs/_layouts.json "CJoinGameScreen"; spec UIObjectsBig.md §CJoinGameScreen (lines 633-717).
// Strict port of: sub_417860, sub_417a32, sub_417ac0, sub_417ae6, sub_417b13, sub_417c90, sub_418500,
// sub_418741, sub_418765, sub_4187d7.
//
// Representations used in this file:
//  - +0x10 is a nested CTextWidget2 object, +0xb0 a nested CTextWidget object, +0xfc a nested CList object
//    (zeroInit'ed by the allocation site, X2). `lea ecx,[this+off]` → `this.field_0xoff`.
//  - +0x110 (char[0x32]) and +0x174 (char[0x100]) are Int8Array (strings rule §11).
//  - +0xf8 and +0x27c are int16 fields (X1: their dword pushes / the dword `sub` are narrow uses).
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x7c SetPalette.
//    IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_488c10 = char*[6] (_globals.md 0x488c10, written by sub_433db0).
//  - Read-only image data (_globals.md §B.1 numeric tables 0x477890..0x4778ec, §B.4 strings) is read with ro_i32 /
//    passed as its VA. The 0x477890 table is RECT[5] (left, top, right, bottom; stride 16).
//  - Win32 imports are host shims named after the import: IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
//
// CJoinGameScreen (part 2) — no vtable, size 0x29c (UIObjectsBig.md "CJoinGameScreen"; _layouts.json "CJoinGameScreen").
// Fields used here: +0x0/+0x4 ptr IDirectDrawSurface (COM), +0xb0 embedded CTextWidget, +0xf8 int16,
// +0xfc embedded CList, +0x10c int32, +0x27c int16, +0x280 uint32 tick, +0x284 int32, +0x298 int32.
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, lo16s, lo16u, localRef, ref, ugt, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CBuffer256, CDib, CInfoWindow, CPacket } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, sprintf, strcpy } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { formatNumberWithSpaces, isPlayerSlotStatusNegative, readTickCount } from "./free_407e51.js";
import { drawShadowedTextAligned, getGameRecordAddress, getGameRecordId, getListCountSigned, getPlayerEntryInfoText, getPlayerEntryName, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
import { parseKickPlayerMessage, parsePlayerIdMessage } from "./free_4431c0.js";
import { parseGameSetupPacket, pruneStalePlayerItems } from "./free_443ae4.js";
// </imports>

// CJoinGameScreen has no vtable; its member functions are methods of this class (create one with new CJoinGameScreen()).
export class CJoinGameScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_417860 at 0x417860
    // ctor. __thiscall/fastcall: ecx = this (@0x417867), plain `ret` (0x417a31). Returns this (0x417a2b).
    /** Ctor: builds scroll bar, chat input and player list; resets game info and timers. */
    initJoinGameScreen(): any {
      this.playerListScrollBar.initTextWidget2();                         // CTextWidget2 ctor
      this.nameInput.initTextWidget();                         // CTextWidget ctor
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
      // _globals.md B.4 0x4778f0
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
      // pops the two strcpy calls' arguments
      return this;
    }

    // Original: sub_417a32 at 0x417a32
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x417a37), plain `ret` (0x417abc). Releases both surfaces and the
    // palette, then destroys the embedded list and widgets. Returns sub_406a34's eax.
    /** Dtor: releases surfaces and palette, destroys the player list and both widgets. */
    destroyJoinGameScreen(): any {
      const primary = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
      let surf: any = this.backgroundSurface;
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
      this.nameInput.destructTextBox();                         // CTextWidget dtor
      return this.playerListScrollBar.destructSlider();                  // CTextWidget2 dtor
    }

    // Original: sub_417ae6 at 0x417ae6
    // __thiscall: ecx = this (spilled @0x417aea), plain `ret` (0x417b12). If the focused widget is this+0xb0, clears
    // its text. Returns sub_419020's result, or sub_406960's result when the text is cleared.
    /** Clears the chat input (+0xb0) if it currently has keyboard focus. */
    clearFocusedChatInput(): any {
      const focused = G.data_477994.getFocusedWidget();
      const input = this.nameInput;
      if (focused === input) {
        return input.setText(0x4778f2);
      }
      return focused;
    }

    // Original: sub_417b13 at 0x417b13
    // Loader. __thiscall: ecx = this (@0x417b1b), plain `ret` (0x417b8a/0x417c3b/0x417c62/0x417c89).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\JoinGame.bmp into +0x0 and
    // Pics\JoinGaBu.bmp into +0x4, sets the buttons' colour key to -1 and hands +0x4 to the scroll widget.
    // Returns 1, or 0 on failure.
    /** Loads JoinGame.bmp and JoinGaBu.bmp surfaces and hands buttons to the scroll bar; 1 on success. */
    loadScreenSurfaces(): any {
      const dib1 = new CDib();                // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      dib1.initDib();                                 // CDib ctor
      const dib2 = new CDib();                // [ebp-0x14] stack CDib (decision X2 for stack-local structs)
      dib2.initDib();                                 // CDib ctor
      const primary = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primary.setPalette(curPal);
        // mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x417b65). The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        palObj.getEntries(0, 0, 0x100, fieldPtr(logPal, 0x4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
        // pops the sub_46af0c argument
      }
      // "Pics\JoinGame.bmp", _globals.md B.4
      // 4 slots pushed, passed literally per _abi.json s0..s3
      let surf: any = ddLoadBitmap(directDraw, 0x4778f3, 0, 0);
      this.backgroundSurface = surf;
      if (surf === 0) {
        // "Couldn't load Pics\JoinGame.bmp", _globals.md B.4
        appendErrorLog(0x477917, 0);
        dib2.destructDib();                               // CDib dtor
        dib1.destructDib();                               // CDib dtor
        // pops the sub_437280 arguments
        return 0;
      }
      // "Pics\JoinGaBu.bmp", _globals.md B.4
      // 4 slots pushed, as above
      surf = ddLoadBitmap(directDraw, 0x477905, 0, 0);
      this.buttonSurface = surf;
      if (surf === 0) {
        // "Couldn't load Pics\JoinGaBu.bmp", _globals.md B.4
        appendErrorLog(0x477937, 0);
        dib2.destructDib();                               // CDib dtor
        dib1.destructDib();                               // CDib dtor
        // pops the sub_437280 arguments
        return 0;
      }
      ddSetColorKey(surf, -1);
      this.playerListScrollBar.setSourceSurface(this.buttonSurface);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      // pops the sub_407ce7 arguments
      return 1;
    }

    // Original: sub_417c90 at 0x417c90
    // Draw. __thiscall: ecx = this (@0x417c9c), plain `ret` (0x417d50, the only exit; eax = 0 on every path to it).
    // Updates the scroll range from the list count, blits the background, the hovered button (only when +0xc == 0),
    // the blinking button, draws both widgets, then (inside a GetDC/ReleaseDC pair) the game info texts and the visible
    // list rows; after ReleaseDC blits a marker per visible row, and finally queries every list entry that is not the
    // selected one through var_38->vtable[0x8], removing it from the list when that returns 0.
    /** Draws background, buttons, game info and player rows; drops players that stopped responding. */
    drawFrame(): any {
      const backBuffer = G.data_477994.getBackBuffer();
      const comm = G.data_477994.getCommObject();
      // X5: +0xfc is a CObjList444920 and sub_419040 is CList-typed (ecx straight to sub_414d80) → pass its backgroundSurface (+0x0)
      let res: any = (getListCountSigned(this.playerList.field_0x0) + -0x8) | 0;
      let count: any = res;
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
      // [ebp-0xb0] RECT: +0x0 left [ebp-0xb0], +0x4 top [ebp-0xac], +0x8 right [ebp-0xa8], +0xc bottom [ebp-0xa4]
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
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
      let entry: any;
      for (;;) {
        entry = backBuffer.bltFast(0, 0, this.backgroundSurface, srcRect, 0);
        if (entry === 0) break;
        if ((entry | 0) === (0x887601c2 | 0)) {
          entry = restoreAppSurfaces();
          if (entry !== 0) break;                           // else fall to 0x417d92
        }
        // else loop to 0x417d59
        if ((entry | 0) !== (0x8876021c | 0)) break;
      }
      if (this.hoveredButton === 0) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0;
        srcRect.field_0x8 = 0xc8;
        srcRect.field_0xc = 0x2a;
        const off = this.hoveredButton << 4;
        // BltFast; result unused
        backBuffer.bltFast(ro_i32(0x477890 + off), ro_i32(0x477894 + off), this.buttonSurface, srcRect, 0x11);
      }
      if (lo16u(this.isReady) === 1 || this.blinkState !== 0) {
        srcRect.field_0x0 = ro_i32(0x4778a0);
        srcRect.field_0x4 = ro_i32(0x4778a4);
        srcRect.field_0x8 = ro_i32(0x4778a8);
        srcRect.field_0xc = ro_i32(0x4778ac);
        // BltFast; result unused
        backBuffer.bltFast((ro_i32(0x4778c0) + 0xc) | 0, (ro_i32(0x4778c4) + 0x4) | 0, this.buttonSurface, srcRect,
          0x11);
      }
      if ((readTickCount() | 0) > ((this.blinkTick + 0xfa) | 0)) {
        this.blinkTick = readTickCount() >>> 0;
        this.blinkState = (1 - this.blinkState) | 0;
      }
      const w_b0 = this.nameInput;
      w_b0.draw();                             // CTextWidget slot 0
      const w_10 = this.playerListScrollBar;
      w_10.draw();                             // CTextWidget2 slot 0
      const hdcRef = localRef(0);                         // [ebp-0x9c] HDC out-param (written by GetDC before any read)
      // [ebp-0x98] char buffer: 0x54 bytes up to the next local [ebp-0x44] (stack frame layout of sub_417c90).
      const textBuf = new Int8Array(0x54);
      res = backBuffer.getDC(hdcRef);
      if (res === 0) {
        drawShadowedTextAligned(hdcRef.get(), G.data_488c10[this.gameMode], 0x147, 0x155, 0xc8, 2, 2);
        drawShadowedTextAligned(hdcRef.get(), this.mapName, 0x147, 0x133, 0x24a, 2, 2);
        // "%ld", _globals.md B.4
        // (sprintf; its 3 slots are popped by the add esp, 0xc @0x417f8c)
        sprintf(textBuf, 0x477957, this.maxPlayers);
        drawShadowedTextAligned(hdcRef.get(), textBuf, 0x147, 0x177, 0x64, 2, 2);
        const cashText = formatNumberWithSpaces(this.startingCash);
        drawShadowedTextAligned(hdcRef.get(), cashText, 0x147, 0x199, 0xc8, 2, 2);
        // pops the sprintf @0x417f2c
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
        let rowY: any = ro_i32(0x4778e4);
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
            if (lo16u(entry.getPlayerId()) === lo16u(this.playerSlotId)) {
              // (its 2 slots are popped by the add esp, 0x8 @0x41845a)
              sprintf(textBuf, G.data_4a0cc0.getString(8, 5));
              drawShadowedTextAligned(hdcRef.get(), textBuf, 0x12b, 0x73, 0x5f, 2, 2);
            } else {
              let nameColor: any;
              if (isPlayerSlotStatusNegative(entry) !== 0) {
                nameColor = 1;
              } else {
                nameColor = 2;
              }
              if (cbyte(getPlayerEntryName(entry), 0) !== 0) {
                if (isPlayerSlotStatusNegative(entry) !== 0) {
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0x98] here (
                  // unbounded sprintf of a packet string)
                  const entryName = getPlayerEntryName(entry);
                  sprintf(textBuf, G.data_4a0cc0.getString(8, 2), entryName);
                } else {
                  // "%s", _globals.md B.4
                  // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0x98] here
                  sprintf(textBuf, 0x47795b, getPlayerEntryName(entry));
                }
              } else {
                sprintf(textBuf, G.data_4a0cc0.getString(8, 3));
              }
              drawShadowedTextAligned(hdcRef.get(), textBuf, 0x4f, rowY, 0xdc, 1, nameColor);
              let ping: any = 0;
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
              if (cbyte(getPlayerEntryInfoText(entry), 0) !== 0) {
                // its 3 slots are popped by the add esp, 0xc @0x418412
                // UNVERIFIED: original can overflow the 0x54-byte stack buffer [ebp-0x98] here
                sprintf(textBuf, 0x47795b, getPlayerEntryInfoText(entry));
                drawShadowedTextAligned(hdcRef.get(), textBuf, ro_i32(0x4778d0), rowY, (ro_i32(0x4778d8) - ro_i32(0x4778d0)) | 0, 1, 2);
              }
              rowY = (rowY + 0xf) | 0;
            }
            entry = rowList.getFirstOrNextItem(0);
            if (entry === 0) break;
            if (!(((ro_i32(0x4778ec) + -0xe) | 0) > rowY)) break;
          }
        }
        // ReleaseDC; result unused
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
            if (lo16u(entry.getPlayerId()) !== lo16u(this.playerSlotId)) {
              if (lo16u(entry.getReadyFlag()) !== 0) {
                srcRect.field_0x0 = ro_i32(0x4778b0);
                srcRect.field_0x4 = ro_i32(0x4778b4);
                srcRect.field_0x8 = ro_i32(0x4778b8);
                srcRect.field_0xc = ro_i32(0x4778bc);
                // BltFast; result unused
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
        if (lo16u(entry.getPlayerId()) !== lo16u(this.playerSlotId)) {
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
    // Click. __thiscall: ecx = this (@0x418509), two stack slots s0 = x, s1 = y (each read as a word @0x41850b /
    // 0x41850f and zero-extended with movzx; compares against the int32 RECT table are signed jl/jg; ret 8).
    // Returns 0, or 1 after the "join" button (RECT 0x477890) was pressed.
    /** Click: focuses chat, scrolls, toggles flag +0x27c, or leaves (sends notice, returns 1). */
    handleMouseDown(x: any, y: any): any {
      const mx = lo16u(x);
      const my = lo16u(y);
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
        // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
        const srcRect = zeroInit({}, 'W32_RECT');          // stack-local SDK struct
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x2a;
        srcRect.field_0x8 = 0xc8;
        srcRect.field_0xc = 0x54;
        // BltFast; result unused
        primary.bltFast(ro_i32(0x477890), ro_i32(0x477894), this.buttonSurface, srcRect, 0x11);
        if (comm !== 0) {
          let packet: any = new CPacket().initPacket();
          if (packet !== 0) {
            const slotId = lo16s(this.playerSlotId);             // signed 16-bit test below
            if (slotId > 0) {
              // leftover slot for sub_442d60 (s2). The upper 16 bits of ecx are whatever
              // sub_442b70 left there; sub_442d60 reads only `movsx eax, word [ebp+0x10]` (@0x442d77), so the low word
              // (+0xf8) is passed.
              const str = G.data_4a0cc0.getString(8, 6);
              // pops 3: s0 = name, s1 = str, s2 = cx
              const playerName = G.data_477994.getConfig().getPlayerName();
              packet.writeNoticeMessage(playerName, str, slotId);
            } else {
              const str = G.data_4a0cc0.getString(8, 7);
              // s0 = name, s1 = str, s2 = 0 pushed @0x4186b8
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
        // (X1: the dword read is a narrow use; only the low word of the result is stored)
        this.isReady = ((1 - this.isReady) << 16) >> 16;
        return 0;
      }
      return 0;
    }

    // Original: sub_418741 at 0x418741
    // __thiscall: ecx = this (spilled @0x418745), s0 = x, s1 = y (words, movzx), ret 8. The `push eax` @0x418744 only
    // reserves the local. Forwards to the scroll widget with mode 1; returns its eax.
    /** Mouse release: forwards (x, y, released) to the scroll bar widget. */
    handleMouseUp(x: any, y: any): any {
      return this.playerListScrollBar.dragThumb(lo16u(x), lo16u(y), 1);
    }

    // Original: sub_418765 at 0x418765
    // Mouse move. __thiscall: ecx = this (@0x41876b), s0 = x, s1 = y (words, movzx), ret 8. Sets the hovered button
    // (+0xc: 0 inside RECT 0x477890, else -1; plays sound 9 on entering), then forwards to the scroll widget with
    // mode 0 and returns its eax.
    /** Mouse move: tracks the hovered leave button (hover sound) and drags the scroll bar. */
    handleMouseMove(x: any, y: any): any {
      const mx = lo16u(x);
      let hover: any = -1;
      if (mx >= ro_i32(0x477890) && mx <= ro_i32(0x477898) && lo16u(y) >= ro_i32(0x477894) &&
          lo16u(y) <= ro_i32(0x47789c)) {
        hover = 0;
      }
      if (hover !== -1 && (this.hoveredButton | 0) !== hover) {
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hover;
      return this.playerListScrollBar.dragThumb(mx, lo16u(y), 0);
    }

    // Original: sub_4187d7
    // disasm 0x4187d7
    // Network message handler. __thiscall: ecx = this (@0x4187e0), s0 = message (CPacket*), ret 4.
    // Dispatches on sub_443fd0(msg) through the jump table at 0x477960 (9 entries, index = type - 2; _globals.md B.2:
    // 418828 418853 41883c 418af8 4188b1 41883c 418af8 418af8 418a57). Except for types 4 and 7 (the message is
    // handed to the game list), the message is deleted through its virtual slot 0 at the end.
    /** Dispatches a host control packet (slot id, game info, player list, kick, abort); frees it. */
    handleNetworkPacket(packet: any): any {
      const comm = G.data_477994.getCommObject();
      const history = G.data_477994.getMessageHistory();
      const peers = G.data_477994.getPeerList();
      let res: any = packet.getControlMessageType();
      let obj: any = (res - 0x2) | 0;
      let infoWin: any = 0;                                     // [ebp-0x10]; written before every read (0x418903 / 0x418a84)
      let target: any = 0x418af8;
      if (!ugt(obj, 0x8)) {
        target = ro_u32(0x477960 + obj * 4);              // jump table 0x477960 (_globals.md B.2)
      }
      switch (target) {
        case 0x418828: {                                  // type 2
          // writes a word to +0xf8
          res = parsePlayerIdMessage(packet, ref(this, 'field_0xf8'));
          break;
        }
        case 0x41883c: {                                  // types 4 and 7
          return this.playerList.applyPlayerPacket(packet);          // the message is kept by the list
        }
        case 0x418853: {                                  // type 3
          // [ebp-0x8] out-int; UNVERIFIED: stack-uninitialised in the original if sub_443ae4 does not write it
          const optFlagRef = localRef(0);
          res = parseGameSetupPacket(packet, ref(this, 'field_0x278'), ref(this, 'field_0x274'), this.mapName, this.gameDescription,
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
          // [ebp-0x14] out-word (sub_4438d6 writes `mov word [ecx], ax` @0x443934); upper bytes never compared
          const kickIdRef = localRef(0);
          res = parseKickPlayerMessage(packet, kickIdRef);
          if (res === 0) break;
          if (lo16u(this.playerSlotId) !== lo16u(kickIdRef.get())) break;
          obj = new CInfoWindow();
          res = obj;
          const str = G.data_4a0cc0.getString(8, 8);
          // s0 = str, s1 = 1 pushed @0x4188e9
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
              const slotId = lo16s(this.playerSlotId);           // signed 16-bit test below
              if (slotId > 0) {
                // leftover slot for sub_442d60 (s2). The upper 16 bits of ecx are whatever
                // sub_442b70 left there; sub_442d60 reads only `movsx eax, word [ebp+0x10]` (@0x442d77), so the low
                // word (+0xf8) is passed.
                const str = G.data_4a0cc0.getString(8, 0xb);
                const playerName = G.data_477994.getConfig().getPlayerName();
                res = obj.writeNoticeMessage(playerName, str, slotId);
              } else {
                const str = G.data_4a0cc0.getString(8, 0xc);
                // s2 = 0 pushed @0x4189c9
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
          res = history.recordMessage(obj);
          break;
        }
        case 0x418a57: {                                  // type 10
          obj = new CInfoWindow();
          res = obj;
          const str = G.data_4a0cc0.getString(8, 0xd);
          // s0 = str, s1 = 1 pushed @0x418a6a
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
          break;                                          // falls through to 0x418af8
        }
        default:                                          // 0x418af8 (types 5, 8, 9 and out-of-range): eax = type
          break;
      }
      if (packet !== 0) {
        res = packet.destroy(1);
      }
      return res;
    }

    // Original: sub_418b30 at 0x418b30
    // Join-game poll step. __thiscall: ecx = this (@0x418b39 mov esi, ecx), plain `ret` (0x418d4a / 0x418f06).
    // Returns eax (the last value left in eax on each path; _abi.json returns "eax", the one caller 0x419ab7 ignores it).
    /** Polls joining: resends connect/join requests on timers, shows timeout info windows. */
    updateJoinHandshake(): any {
      let self: any = this;
      let res: any;
      let obj: any;
      let ptr: any;
      const comm = G.data_477994.getCommObject();
      const config = G.data_477994.getConfig();
      const listComm = G.data_477994.getListCommunication();
      res = G.data_477994.getPeerList();
      ptr = res;
      if (comm === 0) {
        if (self.field_0x284 > 0x5) {
          res = G.data_477994.hasInfoWindow();
          if (res !== 0) {
            return res;
          }
          res = new CInfoWindow();
          obj = res;
          if (obj) {
            // left on the stack by sub_467000 (callee pops 2 slots), becomes s1 of sub_447a41 (§7a stack sharing)
            res = G.data_4a0cc0.getString(8, 0x11);
            // CInfoWindow ctor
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
        let deadline: any = (self.field_0x280 + 0x1388) | 0;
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
        res = new CBuffer256();
        ptr = res;
        if (ptr) {
          res = ptr.initBuffer256();
          ptr = res;
        }
        if (ptr === 0) {
          return res;
        }
        const clientId = listComm.getClientId();
        res = getGameRecordId(obj);
        ptr.buildMsg01(res, clientId);
        // eax not set by sub_43edc7 (_abi.json returns "none"): eax still holds the sub_4191a0 result
        res = getGameRecordAddress(obj);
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
      let deadline: any = (self.field_0x280 + 0x3e8) | 0;
      if ((res | 0) <= deadline) {
        return res;
      }
      res = readTickCount();
      self.field_0x280 = res >>> 0;
      res = new CPacket();
      obj = res;
      if (obj) {
        res = obj.initPacket();                              // CPacket ctor
        obj = res;
      }
      if (obj === 0) {
        return res;
      }
      if (self.field_0xf8 >= 1) {
        const myClientId = listComm.getClientId();                    // pushed @0x418ced, s5
        // callee reads movsx word [ebp+0x18] @0x442d1b (X1: narrow read)
        const readyFlag = self.field_0x27c;
        const inputText = self.field_0xb0.getText();          // pushed @0x418cff, s3
        const playerName = config.getPlayerName();                   // pushed @0x418d0a, s1
        // callee reads movsx word [ebp+8] @0x442d20 (X1: narrow read)
        res = obj.writePlayerInfoMessage(self.field_0xf8, playerName, 0, inputText, readyFlag, myClientId);
        res = comm.sendPacket(obj);
        if (res === 0) {
          if (obj !== 0) {
            res = obj.destroy(1);
          }
        }
        if (self.field_0x10c > 0xf) {
          res = pruneStalePlayerItems(self.field_0xfc);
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
          // left on the stack by sub_467000 (callee pops 2 slots), becomes s1 of sub_447a41 (§7a stack sharing)
          res = G.data_4a0cc0.getString(8, 0x15);
          // CInfoWindow ctor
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
    // Restore surfaces. __thiscall: ecx = this (@0x418f0c mov ebx, ecx), plain `ret` (0x418f37). No NULL checks on the surfaces.
    /** Restores both lost DirectDraw surfaces and reloads their bitmaps when both succeed. */
    restoreSurfaces(): any {
      let surf: any = this.backgroundSurface;
      // IDirectDrawSurface::Restore, slot 27
      let hr: any = surf.restore();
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
    // __thiscall: ecx = this (@0x41f164), plain `ret` (0x41f172). Returns &this->+0xfc (embedded CObjList444920,
    // §4: the nested wrapper object; its CList is backgroundSurface (+0x0), decision X5).
    /** Returns the embedded player list object (+0xfc). */
    getPlayerSlotList(): any {
      return this.playerList;
    }

    // Original: sub_417ac0 at 0x417ac0
    // __thiscall: ecx = this (spilled @0x417ac4), one stack slot s0 (ret 4 @0x417ae3), never read.
    // The `push eax` @0x417ac3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Touches the primary surface and loads screen surfaces; returns 1 on success, else 0. */
    prepareSurfaces(unused1: any): any {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadScreenSurfaces();
      // inc eax → 0 if eax == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }
}

// Helper (not an original function): the shared tail at 0x418b10 of sub_4187d7, reached from 0x418923 and 0x418aa0
// when sub_447c10 failed. Returns the eax value the original carries to 0x418af8.
function cleanupInfoWindow_418b10(infoWin: any, res: any) {
  if (infoWin === 0) {
    return res;
  }
  infoWin.releaseSurface();
  crtOperatorDelete(infoWin);
  // UNVERIFIED: the original carries operator delete's eax (p - 4, crt.js sub_46af0c note) to 0x418af8; the port
  // returns 0 here. No caller reads sub_4187d7's result.
  return 0;
}

// Helper (not an original function): the shared tail at 0x418eec of sub_418b30, reached from 0x418da2 and 0x418e62
// when sub_447c10 failed. esi = the CInfoWindow, eax = the sub_447c10 result (0).
function cleanupInfoWindow_418eec(infoWin: any, res: any) {
  if (infoWin) {
    res = infoWin.releaseSurface();
    crtOperatorDelete(infoWin);
    // UNVERIFIED: the original returns operator delete's eax (p - 4, crt.js sub_46af0c note), which cannot be
    // represented; the port returns 0 here. The only caller (0x419ab7) ignores sub_418b30's result.
    return 0;
  }
  return res;
}

