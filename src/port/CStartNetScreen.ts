// CStartNetScreen_part1.js — CStartNetScreen (no vtable, 0x2dc bytes; ctor sub_433db0), batch B_41f070.
// Layout: docs/specs/structs/_layouts.json "CStartNetScreen"; spec UIObjectsBig.md §CStartNetScreen (lines 534-627).
// Strict port of: sub_41f070, sub_433db0, sub_434260, sub_434322, sub_434340, sub_434366, sub_434420, sub_434440,
// sub_434460, sub_4345f1, sub_434700.
//
// Representations used in this file:
//  - +0x20, +0xe8, +0x194 are nested CTextWidget2 objects, +0x234 a nested CTextWidget, +0xc8 a nested
//    CNameList_45c350, +0x288/+0x2a8/+0x2bc nested CList objects, +0x298 a nested SOCKADDR_IN
//    (all created by zeroInit at the allocation site, X2). `lea ecx,[this+off]` → `this.field_0xoff`.
//    The word at +0x29a is SOCKADDR_IN +0x2 (sin_port) → `this.hostSockAddr (+0x298).field_0x2`.
//  - +0x190 and +0x27c are int16 fields (every access is 16-bit, UIObjectsBig.md "Overlapping access groups: None").
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x7c SetPalette. IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_488c10 = char*[6] (_globals.md 0x488c10); G.data_4a13b4 = char[0x100] (_globals.md 0x4a13b4).
//  - 0x488a7c/0x488a80/0x488a84/0x488b50/0x488b9c/0x488ba0/0x488ba4 are read-only int32 image data (_globals.md
//    numeric table, no writer) → ro_i32. 0x488c28 (""), 0x488c29 ("Pics\StartNet.bmp"), 0x488c3b
//    ("Pics\StartNBu.bmp"), 0x488c4d ("Couldn't load surface") are image strings passed by VA (_globals.md B.4).
//  - Win32 imports are host shims named after the import: IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject. sub_472c6e is the WSOCK32 #9 (htons) import thunk.
//
// CStartNetScreen_part2.js — CStartNetScreen (no vtable, 0x2dc bytes; ctor sub_433db0), batch B_434720.
// Layout: docs/specs/structs/_layouts.json "CStartNetScreen"; spec UIObjectsBig.md §CStartNetScreen (lines 534-627).
// Strict port of: sub_434720.
//
// Representations used in this file:
//  - +0x20, +0xe8, +0x194 are nested CTextWidget2 objects, +0x234 a nested CTextWidget, +0xc8 a nested
//    CNameList_45c350, +0x288/+0x2a8 nested CList objects (zeroInit'ed at the allocation site, X2).
//    `lea ecx,[this+off]` → `this.field_0xoff`. Local aliases of such addresses ([ebp-0x50], [ebp-0x2c], ...) are
//    the same nested object; `mov ecx,[alias]` of a scalar field alias re-reads the field.
//  - +0x190 is int16 (every access 16-bit; read here with movsx @0x4353df). +0xc4 / +0xe0 / +0x2d8 are uint32
//    fields; the compares this function does on +0xe0 / +0x2d8 are signed (jle/jl/jge) and are
//    ported as `| 0` compares at those sites.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); G.data_488c10 = char*[6] (_globals.md 0x488c10; [0x488c24] = G.data_488c10[5]);
//    G.data_4a13b4 = char[0x100] Uint8Array (_globals.md 0x4a13b4); G.data_488c64 = int32 cycle counter
//    (_globals.md 0x488c64, written only here). The word 0x476972 is the high half of the int32 property
//    G.data_476970 (_globals.md 0x476970: hi16 = word 0x476972) → hi16u / hi16s.
//  - 0x488a48..0x488bc0 are read-only int32 image data (_globals.json "mutable": false) → ro_i32. 0x488a48 is a
//    RECT-like table with stride 16 (_globals.json 0x488a48 "stride": 16). 0x488c68 ("%s/%s"), 0x488c6e
//    ("(%ld/%ld) %s"), 0x488c7b ("%s"), 0x488c7e ("%s (S)"), 0x488c85 ("%ld") are image strings passed by VA
//    (_globals.md B.4 rows 1898-1902).
//  - Win32 imports are host shims named after the import (§8; crt-library.md import table): IAT 0x401f58
//    CreateSolidBrush, 0x401f5c DeleteObject, 0x401f70 SelectObject, 0x401f74 GetTextExtentPoint32A,
//    0x401fdc FillRect.
//
// CStartNetScreen_part3.js — CStartNetScreen (no vtable, 0x2dc bytes; ctor sub_433db0), batch B_435f75.
// Layout: docs/specs/structs/_layouts.json "CStartNetScreen"; spec UIObjectsBig.md §CStartNetScreen (lines 534-627).
// Strict port of: sub_435f75, sub_436502, sub_436560, sub_436674, sub_4366a5, sub_4368a0, sub_436ae2.
//
// Representations used in this file:
//  - +0x20, +0xe8, +0x194 are nested CTextWidget2 objects, +0xc8 a nested CNameList_45c350, +0x288/+0x2a8/+0x2bc
//    nested CList objects, +0x298 a nested SOCKADDR_IN. `lea ecx,[this+off]` → `this.field_0xoff`.
//    The word at +0x29a is SOCKADDR_IN +0x2 (sin_port) → `this.hostSockAddr (+0x298).field_0x2`.
//  - +0x190 and +0x27c are int16 fields (UIObjectsBig.md "Overlapping access groups: None").
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0.
//  - 0x488a48.. (16-byte rows {x, y, x2, y2}, stride 0x10) and the scalars 0x488a78..0x488ba4 are read-only
//    image data (_globals.json "mutable": false) → ro_i32. Every compare on them is signed (jl/jg/jle).
//    0x488ca0 is the image string "%s: %s" (_globals.md line 1903), passed by VA.
//  - IAT 0x401f14 = KERNEL32 Sleep (crt-library.md import table) → Sleep host shim.
//  - sub_472c6e is the WSOCK32 #9 (htons) import thunk (_abi.json note).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, fieldPtr, hi16s, hi16u, i16, lo16u, localRef, ref, u16, ugt, ule, ult } from "../runtime/mem.js";
import { CreatePalette, CreateSolidBrush, DeleteObject, FillRect, GetNearestPaletteIndex, GetTextExtentPoint32A, SelectObject, Sleep } from "../runtime/win32.js";
import { sub_472c6e } from "./_stubs.js";
import { CBuffer256, CDib, CInfoWindow } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, memmove, memset, sprintf, strcpy, strlen } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { readTickCount } from "./free_407e51.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { copyPacketPeerAddress, getGameRecordVersion } from "./free_41bf1c.js";
import { appendErrorLog, countLobbyPlayers, countPendingPackets, getPlayerInfoText, getServerEntrySockAddr, getWrappedLineCount, getWrappedLineText, isServerEntrySelected, setServerEntrySelected } from "./free_433b20.js";
import { destroyReliableMessageList, initReliableMessageList } from "./free_45dff0.js";
import { addChatLine, addOrUpdatePlayer, addPendingPacket, destroyChatLineList, destroyPlayerList, hasChatMessageId, initChatLineList, initPlayerList, iterateChatLines, iteratePlayerList, pruneAbsentPlayers, removeAckedPacket, resendDuePackets, sumChatLineCounts } from "./free_45f460.js";
// </imports>

// CStartNetScreen has no vtable; its member functions are methods of this class (create one with new CStartNetScreen()).
export class CStartNetScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_41f070 at 0x41f070
    // Setter of +0x18c. __thiscall: ecx = this (spilled @0x41f074), one stack slot (ret 4 @0x41f086).
    // Returns s0 (eax = [ebp+0x8] @0x41f077).
    /** Stores the server-reported player count (+0x18c) shown on the screen; returns it. */
    setOnlinePlayerCount(playerCount: any): any {
      this.onlinePlayerCount = playerCount | 0;
      return playerCount;
    }

    // Original: sub_433db0 at 0x433db0
    // ctor. __thiscall/fastcall: ecx = this (@0x433db9), plain `ret` (0x434223). Returns this (0x43421b).
    // Also fills the globals data_488c10..data_488c24 with strings group 0xe, idx 0..5.
    /** Ctor: builds widgets/lists, loads string table 0xe, sets scroll bars and default sockaddr port. */
    initStartNetScreen(): any {
      this.peerScrollBar.initTextWidget2();                         // CTextWidget2 ctor
      this.tickerNames.initNameList();
      this.serverScrollBar.initTextWidget2();
      this.lobbyScrollBar.initTextWidget2();
      this.chatInput.initTextWidget();                        // CTextWidget ctor
      initChatLineList(this.chatLines);                        // CList init
      initPlayerList(this.lobbyPlayers);                        // CList init
      initReliableMessageList(this.pendingMessages);                        // CList init
      const peerList = G.data_477994.getPeerList();
      G.data_488c10[0] = G.data_4a0cc0.getString(0xe, 0); // 0x433e1d..0x433e2b → [0x488c10]
      G.data_488c10[1] = G.data_4a0cc0.getString(0xe, 1); // 0x433e30..0x433e3e → [0x488c14]
      G.data_488c10[2] = G.data_4a0cc0.getString(0xe, 2); // 0x433e43..0x433e51 → [0x488c18]
      G.data_488c10[3] = G.data_4a0cc0.getString(0xe, 3); // 0x433e56..0x433e64 → [0x488c1c]
      G.data_488c10[4] = G.data_4a0cc0.getString(0xe, 4); // 0x433e69..0x433e77 → [0x488c20]
      G.data_488c10[5] = G.data_4a0cc0.getString(0xe, 5); // 0x433e7c..0x433e8a → [0x488c24]
      this.backgroundSurface = 0;
      this.buttonsSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      // saved to [ebp-0x14] @0x433ec9; a local alias of &this->hasChosenSession (+0x10)
      this.hasChosenSession = 0;
      this.isServerListOpen = 0;
      this.serverStatus = 0;
      this.leaveState = -1;
      this.chosenButton = -1;
      let peer: any = peerList.getFirstOrNextItem(1);
      if (peer !== 0 && this.hasChosenSession === 0) {
        // another alias of &this->hasChosenSession (+0x10)
        for (;;) {
          if (peer.isSessionChosen() !== 0) {
            this.hasChosenSession = 1;
          }
          peer = peerList.getFirstOrNextItem(0);
          if (peer === 0) break;
          if (this.hasChosenSession !== 0) break;
        }
      }
      this.serverList = G.data_477994.getSessionList();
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
      peerBar.setBarRect((ro_i32(0x488a80) + 0x5) | 0, ro_i32(0x488a7c), (ro_i32(0x488a80) + 0x19) | 0,
        (ro_i32(0x488a84) + 0x8) | 0, 1);
      peerBar.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      peerBar.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      peerBar.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
      this.tickerX = ro_i32(0x488b50);
      this.tickerCharIndex = 0;
      const localAddress = G.data_477994.getConfig().getLocalAddress();
      if (cbyte(localAddress, 0) !== 0) {
        // UNVERIFIED: original can overflow 0x4a13b4 (char[0x100]) here (unbounded strcpy)
        strcpy(G.data_4a13b4, G.data_4a0cc0.getString(0xe, 6));
      } else {
        // UNVERIFIED: original can overflow 0x4a13b4 (char[0x100]) here (unbounded strcpy)
        strcpy(G.data_4a13b4, this.tickerNames.getCurrentName());
      }
      this.animFrame = 0;
      this.lastAnimTick = readTickCount() >>> 0;
      const serverBar = this.serverScrollBar;
      serverBar.setMaxValue(0);
      serverBar.setValue(0);
      serverBar.setStep(7);
      serverBar.setVertical(1);
      serverBar.setBarRect((ro_i32(0x488ba0) + 0x3) | 0, ro_i32(0x488b9c), (ro_i32(0x488ba0) + 0x17) | 0, ro_i32(0x488ba4),
        1);
      serverBar.setThumbSrcRect(0x122, 0, 0x136, 0x14);
      serverBar.setDecButtonSrcRects(0xfa, 0, 0x10e, 0x14, 0x14);
      serverBar.setIncButtonSrcRects(0x136, 0, 0x14a, 0x14, 0x14);
      this.onlinePlayerCount = 0;
      // memset; popped @0x434218
      memset(this.hostSockAddr, 0, 0x10);
      this.hostSockAddr.field_0x2 = sub_472c6e(0x31df) & 0xffff;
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
      chatBox.setFocused(0);                               // al result unused
      chatBox.setNextWidget(chatBox);
      chatBox.setPrevWidget(chatBox);
      this.keepaliveCounter = 0;
      this.joinedSlot = -1;
      this.pruneCounter = 0;
      this.messageSequence = 0;
      this.lastKeepaliveTick = 0;
      this.serverSelectTick = readTickCount() >>> 0;
      // pops the memset arguments pushed @0x4340d2..0x4340dc
      return this;
    }

    // Original: sub_434260 at 0x434260
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x434265), plain `ret` (0x434321). Releases both surfaces and the
    // palette, then destroys the embedded lists, widgets and the name list. Returns sub_406a34's eax.
    /** Dtor: releases surfaces and palette, destroys embedded lists, widgets and the name list. */
    destroyStartNetScreen(): any {
      const primary = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
      let surface: any = this.backgroundSurface;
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
      this.chatInput.destructTextBox();                        // CTextWidget dtor
      this.lobbyScrollBar.destructSlider();                        // CTextWidget2 dtor
      this.serverScrollBar.destructSlider();
      this.tickerNames.destroyNameList();                         // name list destroy
      return this.peerScrollBar.destructSlider();
    }

    // Original: sub_434322 at 0x434322
    // __thiscall: ecx = this (spilled @0x434326), plain `ret` (0x434339). Sets +0x2d4 = −1. Returns this
    // (eax = [ebp-0x4] @0x434329).
    /** Resets the chosen menu button (+0x2d4) to -1; returns this. */
    clearChosenButton(): any {
      this.chosenButton = -1;
      return this;
    }

    // Original: sub_434366 at 0x434366
    // __thiscall: ecx = this (@0x43436f), plain `ret` (0x43441e). If the text input (+0x234) holds a non-empty string,
    // builds a CBuffer256 message from it and queues it in +0x2bc; then clears the text input. Returns sub_406960's eax.
    /** Queues the typed chat text as a reliable msg 0x3f to the joined host, then clears the input. */
    sendChatInput(): any {
      const text = this.chatInput.getText();
      const config = G.data_477994.getConfig();
      G.data_477994.getListCommunication();
      if (cbyte(text, 0) !== 0) {
        let msg: any = new CBuffer256().initBuffer256(); // new memory is zero-filled
        if (msg !== 0) {
          const seq = this.nextMessageSequence();
          // Stack sharing (_abi.md §8 row sub_434366 @0x4343e6): `push edi` @0x4343c6 and `push eax` @0x4343cf stay on
          // the stack across sub_41eeb0 / sub_414e20 (both take ecx only) and become slots s4 / s3 of sub_43eae0.
          const location = config.getLocationName();
          const playerName = config.getPlayerName();
          msg.buildMsg3fPlayerInfo(seq, i16(this.joinedSlot), playerName, location, text);
          msg.setPeerAddress(this.hostSockAddr);
          addPendingPacket(this.pendingMessages, msg, seq);
        }
      }
      return this.chatInput.setText(0x488c28);
    }

    // Original: sub_434420 at 0x434420
    // __thiscall: ecx = this (spilled @0x434424), plain `ret` (0x43443d). Clears the text input (+0x234).
    // Returns sub_406960's eax.
    /** Clears the chat text input widget (+0x234). */
    clearChatInput(): any {
      return this.chatInput.setText(0x488c28);
    }

    // Original: sub_434440 at 0x434440
    // __thiscall: ecx = this (spilled @0x434444), plain `ret` (0x43445b). Returns +0x2b8, then increments it.
    /** Returns the outgoing message sequence counter (+0x2b8) and post-increments it. */
    nextMessageSequence(): any {
      const seq = this.messageSequence;
      this.messageSequence = (this.messageSequence + 1) | 0;
      return seq;
    }

    // Original: sub_434460 at 0x434460
    // Loader. __thiscall: ecx = this (@0x434468), plain `ret` (0x4344d7/0x4345c9/0x4345f0).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\StartNet.bmp into +0x0 and
    // Pics\StartNBu.bmp into +0x4, sets the buttons' colour key and hands +0x4 to the three scroll widgets.
    // Returns 1, or 0 on failure.
    /** Loads StartNet.bmp and StartNBu.bmp surfaces and hands buttons to scroll bars; 1 on success. */
    loadScreenSurfaces(): any {
      const dib1 = new CDib();                // [ebp-0x28] stack CDib (decision X2 for stack-local structs)
      dib1.initDib();                                 // CDib ctor
      const dib2 = new CDib();                // [ebp-0x20] stack CDib (decision X2 for stack-local structs)
      dib2.initDib();                                 // CDib ctor
      const primary = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const pal = this.palette;
      if (pal !== 0) {
        primary.setPalette(pal);
        // mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x4344b2). The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const ddPalette = this.palette;
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        ddPalette.getEntries(0, 0, 0x100, fieldPtr(logPal, 0x4));
        const hPalette = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPalette, 0x24a374f);
        DeleteObject(hPalette);
        // pops the sub_46af0c argument
      }
      // "Pics\StartNet.bmp", _globals.md B.4
      // 4 slots pushed, passed literally per _abi.json s0..s3
      let surface: any = ddLoadBitmap(directDraw, 0x488c29, 0, 0);
      this.backgroundSurface = surface;
      if (surface !== 0) {
        // "Pics\StartNBu.bmp", _globals.md B.4
        // 4 slots pushed, as above
        surface = ddLoadBitmap(directDraw, 0x488c3b, 0, 0);
        this.buttonsSurface = surface;
        if (surface !== 0) {
          const colorKey = getSurfacePixel(surface, 0x18c, 0x121);
          ddSetColorKey(this.buttonsSurface, colorKey);
          this.peerScrollBar.setSourceSurface(this.buttonsSurface);
          this.serverScrollBar.setSourceSurface(this.buttonsSurface);
          this.lobbyScrollBar.setSourceSurface(this.buttonsSurface);
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          // pops the sub_407ce7 arguments
          return 1;
        }
      }
      // "Couldn't load surface", _globals.md B.4
      appendErrorLog(0x488c4d, 0);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      // pops the sub_437280 arguments
      return 0;
    }

    // Original: sub_4345f1 at 0x4345f1
    // __thiscall: ecx = this (@0x4345f7), plain `ret` (0x434617/0x43467d/0x4346ea/0x4346fa).
    // State machine on +0x2d0 (−1/0/1) while +0x27c >= 0: state 0 queues a new CBuffer256 message in +0x2bc (state 1 if
    // that fails); state 1 waits until +0x2bc has entries, then resets +0x288, +0x27c, the sockaddr +0x298 and the state.
    // Returns the eax left by the last instruction on each path (_abi.json returns_detail):
    // sub_408b87's result; 0x43467d: +0x2d0 value / sub_436c90's result / sub_472c6e's result
    // the virtual call's result (or sub_45f460's when esi == 0); 0x4346fa: 0.
    /** Leave state machine: queues msg 0x3d, then once acked resets chat, slot and host sockaddr. */
    stepLeaveGameHandshake(): any {
      let result: any = readTickCount();
      // sign of the 16-bit value
      if (i16(this.joinedSlot) < 0) {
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
        // memset; popped @0x434675
        memset(this.hostSockAddr, 0, 0x10);
        result = sub_472c6e(0x31df);
        this.hostSockAddr.field_0x2 = result & 0xffff;
        this.leaveState = -1;
        // pops the memset arguments
        return result;
      }
      let msg: any = new CBuffer256(); // new memory is zero-filled
      result = msg;
      result = msg.initBuffer256();
      msg = result;
      if (msg !== 0) {
        const seq = this.nextMessageSequence();
        // ecx is still ebx: sub_434440 only spills ecx to its frame (0x434444) and never
        // writes it, so the ecx this call receives is the ecx set @0x43469e.
        const slot = this.getJoinedSlot();
        // returns none; eax not used
        msg.buildMsg3d(seq, slot);
        msg.setPeerAddress(this.hostSockAddr);
        result = addPendingPacket(this.pendingMessages, msg, seq);
        if (result !== 0) {
          if (msg !== 0) {
            // CBuffer256 vtable slot 0x0
            result = msg.destroy(1);
          }
          return result;
        }
      }
      this.leaveState = 1;
      return result;
    }

    // Original: sub_434700 at 0x434700
    // __thiscall: ecx = this (spilled @0x434704), plain `ret` (0x434718). Returns sub_45f540(+0x2bc)'s eax.
    /** Runs the resend check on every queued reliable outgoing message (+0x2bc). */
    resendPendingMessages(): any {
      return resendDuePackets(this.pendingMessages);
    }

    // Original: sub_434720 at 0x434720
    // Per-frame draw/update of the "start network game" screen. __thiscall/fastcall: ecx = this (@0x43472c, mov edi, ecx),
    // plain `ret` (0x434906 / 0x43554f / 0x435558). Returns 3 when the back buffer or a surface is missing (al = 3 with
    // eax zeroed @0x4348cb), else +0x2d4 when +0x2d0 < 0 after sub_4345f1, else 0.
    /** Per-frame draw of session list, players, chat and buttons; returns chosen button or 0/3. */
    updateAndDraw(): any {
      const backBuffer = G.data_477994.getBackBuffer();
      const peerList = G.data_477994.getPeerList();
      const packetQueue = G.data_477994.getPacketQueue();
      let n: any;                                        // [ebp-0x1a0] int32 scratch
      let eax: any;

      // ---- scroll bar #1 (+0x20) range from sub_436cb0(var_7c) ----
      if ((peerList.getItemCount() | 0) > 8) {
        eax = (peerList.getItemCount() + -0x8) | 0;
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

      // ---- scroll bar #2 (+0xe8) range from sub_436cd0(+0xe4) ----
      // X5: +0xe4 points to CAppSub10810 (CList at +0, held as backgroundSurface (+0x0)); sub_436cd0 is CList-typed → backgroundSurface (+0x0)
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

      // ---- scroll bar #3 (+0x194) range from sub_436cf0(+0x2a8) ----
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

      // ---- blink cycle counter data_488c64 ----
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

      // [ebp-0x1bc] RECT: +0x0 left [ebp-0x1bc], +0x4 top [ebp-0x1b8], +0x8 right [ebp-0x1b4], +0xc bottom [ebp-0x1b0]
      const rect = zeroInit({}, 'W32_RECT');           // stack-local SDK struct
      rect.field_0x0 = 0;
      rect.field_0x4 = 0;
      rect.field_0x8 = 0x320;
      rect.field_0xc = 0x258;
      if (backBuffer === 0 || this.backgroundSurface === 0 || this.buttonsSurface === 0) {
        return 3;
      }

      // ---- +0x10 = any entry of the var_7c list satisfies sub_419140 ----
      this.hasChosenSession = 0;
      let item: any = peerList.getFirstOrNextItem(1);
      if (item !== 0 && this.hasChosenSession === 0) {
        for (;;) {
          if (item.isSessionChosen() !== 0) {
            this.hasChosenSession = 1;
          }
          item = peerList.getFirstOrNextItem(0);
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
          if (item !== 0) break;                           // else fall to 0x434992
        }
        if ((item | 0) !== (0x8876021c | 0)) break;
      }

      // 0x434992 — button highlight blits
      // [ebp-0x1a8] / [ebp-0x1a4]: indices into the 0x488a48 table (stride 16).
      // Both are uninitialized stack slots, but they are always written before 0x434aef / 0x434b28 read them: +0xc is
      // written only by the ctor (-1, 0x433e9a) and sub_436560 (0x4365cb: -1 or the loop index 0..2, 0x436659), so when
      // 0x434a93 (+0xc >= 0 or 1) passes, +0xc is 0, 1 or 2 and 0x434aaf / 0x434ac5 / 0x434adb set both. The initial 0
      // is never read.
      let srcRow: any = 0;
      let dstRow: any = 0;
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
        } else if (eax === 2) {                           // else jmp 0x434aef
          srcRow = 8;
          dstRow = 2;
        }
        // rect = dwords [ecx+0x488a48 .. ecx+0x488a54]
        let rowOff: any = srcRow << 4;
        rect.field_0x0 = ro_i32(0x488a48 + rowOff);
        rect.field_0x4 = ro_i32(0x488a4c + rowOff);
        rect.field_0x8 = ro_i32(0x488a50 + rowOff);
        rect.field_0xc = ro_i32(0x488a54 + rowOff);
        rowOff = dstRow << 4;
        item = ro_i32(0x488a48 + rowOff);
        const dstY = ro_i32(0x488a4c + rowOff);
        // je 0x4355ca → 0x4355ca..0x4355d4: cmp dword [edi+0x14], 0x0
        if (this.hoveredButton !== 1 || this.hasServerReply !== 0) {
          // BltFast; result unused
          backBuffer.bltFast(item, dstY, this.buttonsSurface, rect, 0x11);
        }
      }

      // 0x434b66 — animation frame (+0xdc)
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
          // jump table 0x488c8c = {0x434bba, 0x434bd0, 0x434be6, 0x434bfc, 0x434c12} (reko Capone_CRT_XIA_0000.asm
          // l.5564-5565; _globals.md row 1709)
          switch (ugt(item, 4) ? -1 : item) {
          case 0:                                         // → 0x434bba
            rect.field_0x4 = 0x42;
            rect.field_0x8 = 0x91;
            break;
          case 1:                                         // → 0x434bd0
            rect.field_0x4 = 0x84;
            rect.field_0x8 = 0xd1;
            break;
          case 2:                                         // → 0x434be6
            rect.field_0x4 = 0xc6;
            rect.field_0x8 = 0x114;
            break;
          case 3:                                         // → 0x434bfc
            rect.field_0x4 = 0x108;
            rect.field_0x8 = 0x14f;
            break;
          case 4:                                         // → 0x434c12
            rect.field_0x4 = 0x14a;
            rect.field_0x8 = 0x185;
            break;
          default:                                        // → 0x434c28 (ebx >u 4, i.e. +0xdc == 6)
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
      w_20.draw();                             // CTextWidget2 slot 0
      const w_234 = this.chatInput;
      w_234.draw();                           // CTextWidget slot 0
      const w_194 = this.lobbyScrollBar;
      w_194.draw();                           // CTextWidget2 slot 0

      const hdc = localRef(0);                        // [ebp-0x184] HDC out-param (written by GetDC before any read)
      // [ebp-0x180] char buffer: 0x100 bytes up to the next local [ebp-0x80] (stack frame layout of sub_434720).
      const textBuf = new Int8Array(0x100);
      let esi: any;

      if (backBuffer.getDC(hdc) === 0) {
        // ---- status line of the +0xe4 list entry that matches sub_436d10 ----
        item = this.serverList.iterateEntries(1);
        if (item !== 0) {
          // alias of &this->serverList (+0xe4); `mov ecx,[esi]` re-reads the field
          do {
            if (isServerEntrySelected(item) !== 0) {
              if (G.data_488c64 < 3) {
                sprintf(textBuf, 0x488c7b, item.getEntryName());
                drawShadowedTextAligned(hdc.get(), textBuf, ro_i32(0x488b98), (ro_i32(0x488b8c) + 1) | 0,
                  (ro_i32(0x488ba0) - ((ro_i32(0x488b98) + 0x28) | 0)) | 0, 3, 5);
                sprintf(textBuf, 0x488c85, item.getEntryNumber());
                drawShadowedTextAligned(hdc.get(), textBuf, (ro_i32(0x488ba0) + -0x14) | 0, (ro_i32(0x488b8c) + 1) | 0, 0x28, 0x67,
                  5);
                // pops both sprintf calls
              }
              sprintf(textBuf, 0x488c7b, item.getEntryComment());
              drawShadowedTextAligned(hdc.get(), textBuf, (ro_i32(0x488b90) + 0x8) | 0, (ro_i32(0x488b8c) + 1) | 0, 0x190, 3, 0);
              item = 0;
            } else {
              item = this.serverList.iterateEntries(0);
            }
          } while (item !== 0);
        }

        // 0x434e51 — skip the first sub_419060(+0x194) entries of +0x2a8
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
        let textY: any = ro_i32(0x488bac);
        if (item !== 0 && ((ro_i32(0x488bb4) + -0xe) | 0) > textY) {
          for (;;) {
            const playerInfo = getPlayerInfoText(item);
            const playerName = item.getName();
            sprintf(textBuf, 0x488c68, playerName, playerInfo);
            drawShadowedTextAligned(hdc.get(), textBuf, ro_i32(0x488ba8), textY, (ro_i32(0x488bb0) - ro_i32(0x488ba8)) | 0, 3, 0);
            textY = (textY + 0xf) | 0;
            item = iteratePlayerList(this.lobbyPlayers, 0);
            if (item === 0) break;
            if (!(((ro_i32(0x488bb4) + -0xe) | 0) > textY)) break;
          }
        }

        // 0x434ea8 — chat text lines (+0x288 list of line groups)
        const lineTotal = sumChatLineCounts(this.chatLines, 0);
        n = 0;
        textY = ro_i32(0x488bbc);
        let lineGroup: any;                                      // [ebp-0x188] current line group
        if ((lineTotal | 0) > 0xa) {
          lineGroup = iterateChatLines(this.chatLines, 1);
          eax = getWrappedLineCount(lineGroup);
          n = ((lineTotal | 0) + -0xa) | 0;
          if ((eax | 0) > n) {
            do {
              esi = getWrappedLineText(lineGroup, n);
              const textX = (ro_i32(0x488bb8) + 0x14) | 0;
              drawShadowedTextAligned(hdc.get(), esi, textX, textY, (ro_i32(0x488bc0) - textX) | 0, 1, 0);
              n = (n + 1) | 0;
              textY = (textY + 0xf) | 0;
            } while ((getWrappedLineCount(lineGroup) | 0) > n);
          }
          // 0x435df9 / 0x435753 fallthrough: jmp 0x435759
          lineGroup = iterateChatLines(this.chatLines, 0);
        } else {
          lineGroup = iterateChatLines(this.chatLines, 1);
        }
        while (n < (lineTotal | 0)) {
          let lineIdx: any = 0;
          if ((getWrappedLineCount(lineGroup) | 0) > 0) {
            do {
              esi = getWrappedLineText(lineGroup, lineIdx);
              if (lineIdx !== 0) {
                const textX2 = (ro_i32(0x488bb8) + 0x14) | 0;
                drawShadowedTextAligned(hdc.get(), esi, textX2, textY, (ro_i32(0x488bc0) - textX2) | 0, 1, 0);
              } else {
                drawShadowedTextAligned(hdc.get(), esi, ro_i32(0x488bb8), textY, (ro_i32(0x488bc0) - ro_i32(0x488bb8)) | 0, 1,
                  0);
                let prefixLen: any = 0;
                if (strlen(esi) !== 0 && cbyte(esi, 0) !== 0x3a) {
                  // copy the prefix up to the first ':' (ebx = esi + k)
                  // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x180] here (
                  // the copy is bounded only by strlen(esi)).
                  let k: any = 0;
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
            } while ((getWrappedLineCount(lineGroup) | 0) > lineIdx);
          }
          lineGroup = iterateChatLines(this.chatLines, 0);
        }

        // 0x434eff — player rows of the var_7c list
        const brush = CreateSolidBrush(0x2000000);
        esi = ro_i32(0x488a7c);
        item = peerList.getFirstOrNextItem(1);
        n = 0;
        if ((this.peerScrollBar.getValue() | 0) > 0 && item !== 0) {
          do {
            item = peerList.getFirstOrNextItem(0);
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
            // [ebp-0x19c] text colour/style for this row
            let textStyle: any;
            if (u16(getGameRecordVersion(item)) === hi16u(G.data_476970)) {
              textStyle = 0;
            } else {
              const nextVersion = (hi16s(G.data_476970) + 1) | 0;
              if (nextVersion === i16(getGameRecordVersion(item))) {
                // zero iff the value is even
                const v = i16(getGameRecordVersion(item));
                const signMask = v >> 31;
                if (((signMask + ((v ^ signMask) & 1)) | 0) !== 0) {
                  textStyle = 1;
                } else {
                  textStyle = 2;
                }
              } else {
                textStyle = 1;
              }
            }
            if (peerList.getSortMode() === 0) {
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
            const maxPlayers = i16(item.getSessionMaxPlayers());
            const playerCount = i16(item.getSessionPlayerCount());
            sprintf(textBuf, 0x488c6e, playerCount, maxPlayers, description);
            drawShadowedTextAligned(hdc.get(), textBuf, 0xbd, esi, 0x82, 1, textStyle);
            if (u16(getGameRecordVersion(item)) === hi16u(G.data_476970)) {
              if (i16(item.getSessionGameOption()) >= 0 && i16(item.getSessionGameOption()) < 5) {
                sprintf(textBuf, 0x488c7b, G.data_488c10[i16(item.getSessionGameOption())]);
              } else {
                sprintf(textBuf, 0x488c7b, G.data_488c10[5]);
              }
            } else {
              let isEven: any = false;
              const nextVersion2 = (hi16s(G.data_476970) + 1) | 0;
              if (nextVersion2 === i16(getGameRecordVersion(item))) {
                const v = i16(getGameRecordVersion(item));
                const signMask = v >> 31;
                isEven = ((signMask + ((v ^ signMask) & 1)) | 0) === 0;
              }
              if (isEven) {
                // UNVERIFIED: the index is not range-checked here; outside 0..5 the original reads past data_488c10[6].
                sprintf(textBuf, 0x488c7e, G.data_488c10[i16(item.getSessionGameOption())]);
              } else {
                sprintf(textBuf, 0x488c7b, item.getSessionVersionText());
              }
            }
            drawShadowedTextAligned(hdc.get(), textBuf, 0x144, esi, 0x50, 1, textStyle);
            //                     (popped @0x435a37)
            sprintf(textBuf, 0x488c7b, item.getSessionComment());
            drawShadowedTextAligned(hdc.get(), textBuf, 0x199, esi, 0x14f, 1, textStyle);
            esi = (esi + 0xf) | 0;
            item = peerList.getFirstOrNextItem(0);
            if (item === 0) break;
            if (!(((ro_i32(0x488a84) + -0xe) | 0) > esi)) break;
          }
        }
        DeleteObject(brush);

        // ---- scrolling ticker text (global char[0x100] 0x4a13b4, index +0xc4, x offset +0xc0) ----
        const startX = this.tickerX;
        drawShadowedTextAligned(hdc.get(), cadd(G.data_4a13b4, this.tickerCharIndex), startX, ro_i32(0x488b4c), (0x320 - startX) | 0, 0,
          0);
        this.tickerX = (this.tickerX + -0x3) | 0;
        if (this.tickerX < 0) {
          esi = SelectObject(hdc.get(), G.data_477994.getFont(0));
          // [ebp-0x78] SIZE (8 bytes up to [ebp-0x70])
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
              //                     (strcpy); add esp, 0x8
              // UNVERIFIED: original can overflow 0x4a13b4 (char[0x100]) here (unbounded strcpy)
              strcpy(G.data_4a13b4, this.tickerNames.getCurrentName());
            }
          }
        }

        // 0x43507f — highlight the +0xe4 entry whose +0xbc block matches var_70's +0x20 block (dword +0x4)
        if (packetQueue !== 0) {
          esi = packetQueue.getServerAddress();
          item = this.serverList.iterateEntries(1);
          if (item !== 0) {
            // &esi->buttonsSurface (+0x4), re-read each pass
            const serverAddr = esi;
            do {
              const entryAddr = getServerEntrySockAddr(item);
              if (serverAddr.field_0x4 === entryAddr.field_0x4) {
                drawShadowedTextAligned(hdc.get(), item.getEntryComment(), 0x1e, 0x202, 0x2bc, 3, 0);
                item = 0;
              } else {
                item = this.serverList.iterateEntries(0);
              }
            } while (item !== 0);
          }
        }

        // 0x4350db — player count text (+0x18c)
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

      // 0x435218 — second panel (+0x188)
      if (this.isServerListOpen !== 0) {
        rect.field_0x0 = ro_i32(0x488b78);
        rect.field_0x4 = ro_i32(0x488b7c);
        rect.field_0x8 = ro_i32(0x488b80);
        rect.field_0xc = ro_i32(0x488b84);
        // BltFast; result unused
        backBuffer.bltFast(ro_i32(0x488b88), ro_i32(0x488b94), this.buttonsSurface, rect, 0x10);
        // CTextWidget2 slot 0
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

      // 0x435339 — bottom message panel when sub_41ef30(APP) == 0
      if (G.data_477994.hasServerReply() === 0) {
        if (G.data_477994.getFocusedWidget() !== 0) {
          G.data_477994.setFocusedWidget(0);
          this.chatInput.setFocused(0);                 // al result unused
        }
        rect.field_0x0 = 0;
        rect.field_0x4 = 0x252;
        rect.field_0x8 = 0x258;
        rect.field_0xc = 0x2b6;
        // BltFast; result unused
        backBuffer.bltFast(0x64, 0xfa, this.buttonsSurface, rect, 0x10);
        if (backBuffer.getDC(hdc) === 0) {
          eax = i16(this.serverStatus);
          let idx: any;
          if (eax === 1) {
            idx = 9;
          } else if (eax === 2) {
            idx = 0xa;
          } else if (eax === 3) {
            idx = 0xb;
          } else {
            idx = 0xc;
          }
          // 0x4353fa..0x435428 (and the three sibling blocks): push 0x0; push 0x68; push 0x244; push 0x118; push 0x190;
          // the five leading pushes are slots s2..s6 of sub_41a648, _abi.md §8 rows 1527-1530
          drawShadowedTextAligned(hdc.get(), G.data_4a0cc0.getString(0xe, idx), 0x190, 0x118, 0x244, 0x68, 0);
          // ReleaseDC; result unused
          backBuffer.releaseDC(hdc.get());
        }
      }

      // sign of +0x2d0
      if (this.leaveState >= 0) {
        if (G.data_477994.getFocusedWidget() !== 0) {
          G.data_477994.setFocusedWidget(0);
          this.chatInput.setFocused(0);                 // al result unused
        }
        rect.field_0x0 = 0;
        rect.field_0x4 = 0x252;
        rect.field_0x8 = 0x258;
        rect.field_0xc = 0x2b6;
        // BltFast; result unused
        backBuffer.bltFast(0x64, 0xfa, this.buttonsSurface, rect, 0x10);
        if (backBuffer.getDC(hdc) === 0) {
          // sign of +0x2d4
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
          this.chatInput.setFocused(1);                 // al result unused
        }
      }

      this.stepLeaveGameHandshake();
      if (this.leaveState < 0) {
        return this.chosenButton;
      }
      return 0;
    }

    // Original: sub_435f75 at 0x435f75
    // Mouse click. __thiscall: ecx = this (spilled to [ebp-0x68] @0x435f7e), 2 stack slots (ret 0x8):
    // s0 = x (word [ebp+0x8], read movzx), s1 = y (word [ebp+0xc] → si @0x435f81). Every exit returns eax = 0.
    /** Mouse click: selects session/player rows, toggles lists, presses buttons, sets sort mode. */
    handleMouseDown(x: any, y: any): any {
      const mouseY = lo16u(y);
      const peerList = G.data_477994.getPeerList();
      const primary = G.data_477994.getPrimarySurface();
      if ((this.chosenButton | 0) >= 0) {
        return 0;
      }
      if (this.isServerListOpen !== 0) {
        const clickX = lo16u(x);
        if (clickX >= ro_i32(0x488b98) && clickX <= ro_i32(0x488ba0) && mouseY >= ro_i32(0x488b9c) && mouseY <= ro_i32(0x488ba4)) {
          let index: any = this.serverScrollBar.getValue();
          const eax = ((mouseY - ro_i32(0x488b9c)) | 0) / 0xf | 0;
          index = (index + eax) | 0;
          // local alias of &this->serverList (+0xe4)
          // X5: [this+0xe4] = CAppSub10810 (CList at +0, held as backgroundSurface (+0x0)); sub_436cd0 is CList-typed → backgroundSurface (+0x0)
          if ((this.serverList.field_0x0.getCountSigned() | 0) <= index) {
            return 0;
          }
          let i: any = 0;
          let entry: any = this.serverList.iterateEntries(1);
          if (entry === 0) {
            return 0;
          }
          for (;;) {
            if (i === index) {
              G.data_477994.playSound(0, 0);
              // sign of the 16-bit value
              if (isServerEntrySelected(entry) === 0 && i16(this.joinedSlot) >= 0) {
                this.serverSelectTick = readTickCount() >>> 0;
                this.leaveState = 0;
              }
              setServerEntrySelected(entry, 1);
              this.isServerListOpen = 0;
            } else {
              setServerEntrySelected(entry, 0);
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
      const eax = lo16u(x);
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
        let index: any = this.peerScrollBar.getValue();
        const q = ((mouseY - ro_i32(0x488a7c)) | 0) / 0xf | 0;
        index = (index + q) | 0;
        if ((peerList.getItemCount() | 0) <= index) {
          return 0;
        }
        let entry: any = peerList.getFirstOrNextItem(1);
        let i: any = 0;
        this.hasChosenSession = i;
        if (entry !== 0) {
          // local alias of &this->hasChosenSession (+0x10)
          for (;;) {
            if (i === index) {
              this.hasChosenSession = 1;
              entry.setSessionChosen(1);
            } else {
              entry.setSessionChosen(0);
            }
            i = (i + 1) | 0;
            entry = peerList.getFirstOrNextItem(0);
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
      let index: any = 1;
      if (this.hasChosenSession !== 0) {
        index = 0;
      }
      let i: any = index;
      if (index < 3) {
        const mouseX = lo16u(x);
        // row pointer: {x, y, x2, y2} ends at edx
        let rowPtr: any = ((index << 4) + 0x488a54) | 0;
        do {
          if (!(ro_i32(rowPtr - 0xc) > mouseX) && !(lo16u(x) > ro_i32(rowPtr - 0x4)) && !(mouseY < ro_i32(rowPtr - 0x8)) &&
              !(mouseY > ro_i32(rowPtr))) {
            let spriteRow: any = 9;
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
            // IDirectDrawSurface::BltFast; result unused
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
      const eax2 = lo16u(x);
      // [0x488af8] <= x <= [0x488b00] && [0x488afc] <= y <= [0x488b04] → 0x436445
      if (eax2 >= ro_i32(0x488af8) && eax2 <= ro_i32(0x488b00) && mouseY >= ro_i32(0x488afc) && mouseY <= ro_i32(0x488b04)) {
        G.data_477994.playSound(0, 0);
        if (peerList.getSortMode() !== 0) {
          peerList.setSortMode(0);
        } else {
          // ecx is not reloaded: it is still [ebp-0x64], because
          // sub_436e20 only spills ecx to its frame (0x436e24) and never writes it.
          peerList.setSortMode(2);
        }
        return 0;
      }
      // [0x488b18] <= x <= [0x488b20] && [0x488b1c] <= y <= [0x488b24] → 0x43647d
      if (eax2 >= ro_i32(0x488b18) && eax2 <= ro_i32(0x488b20) && mouseY >= ro_i32(0x488b1c) && mouseY <= ro_i32(0x488b24)) {
        G.data_477994.playSound(0, 0);
        peerList.setSortMode(3);
        return 0;
      }
      // [0x488b28] <= x <= [0x488b30] && [0x488b2c] <= y <= [0x488b34] → 0x4364a1
      if (eax2 >= ro_i32(0x488b28) && eax2 <= ro_i32(0x488b30) && mouseY >= ro_i32(0x488b2c) && mouseY <= ro_i32(0x488b34)) {
        G.data_477994.playSound(0, 0);
        peerList.setSortMode(5);
        return 0;
      }
      // x < [0x488b38] || x > [0x488b40] || y < [0x488b3c] || y > [0x488b44] → 0x435ffb
      if (eax2 < ro_i32(0x488b38) || eax2 > ro_i32(0x488b40) || mouseY < ro_i32(0x488b3c) || mouseY > ro_i32(0x488b44)) {
        return 0;
      }
      G.data_477994.playSound(0, 0);
      peerList.setSortMode(4);
      return 0;
    }

    // Original: sub_436502 at 0x436502
    // __thiscall: ecx = this (ebx @0x43650b), 2 stack slots (ret 0x8): s0 = x (word, si), s1 = y (word, di).
    // Forwards (x, y, 1) to sub_406c00 of the three CTextWidget2 members. Returns the last sub_406c00 result.
    /** Mouse release: forwards (x, y, released) to the three scroll bar widgets. */
    handleMouseUp(x: any, y: any): any {
      const mouseX = lo16u(x);
      const mouseY = lo16u(y);
      this.peerScrollBar.dragThumb(mouseX, mouseY, 1);
      this.serverScrollBar.dragThumb(mouseX, mouseY, 1);
      return this.lobbyScrollBar.dragThumb(mouseX, mouseY, 1);
    }

    // Original: sub_436560 at 0x436560
    // Mouse move. __thiscall: ecx = this (spilled to [ebp-0x1c] @0x436569), 2 stack slots (ret 0x8):
    // s0 = x (word, di), s1 = y (word, si). _abi.json returns: none.
    /** Mouse move: tracks hovered button (hover sound) and drags the three scroll bars. */
    handleMouseMove(x: any, y: any): any {
      const mouseX = lo16u(x);
      const mouseY = lo16u(y);
      let hovered: any = -1;
      let firstButton: any = 1;
      if ((this.chosenButton | 0) >= 0) {
        return;                                           // returns: none; eax not set for the caller
      }
      if (this.hasChosenSession !== 0) {
        firstButton = 0;
      }
      let i: any = firstButton;
      if (firstButton < 3) {
        // local alias of &this->hasServerReply (+0x14)
        let rowPtr: any = ((firstButton << 4) + 0x488a54) | 0;
        do {
          if (!(ro_i32(rowPtr - 0xc) > mouseX) && !(mouseX > ro_i32(rowPtr - 0x4)) && !(mouseY < ro_i32(rowPtr - 0x8)) &&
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
      this.hoveredButton = hovered | 0;
      this.peerScrollBar.dragThumb(mouseX, mouseY, 0);
      this.serverScrollBar.dragThumb(mouseX, mouseY, 0);
      this.lobbyScrollBar.dragThumb(mouseX, mouseY, 0);
      return;                                             // returns: none; eax not set for the caller
    }

    // Original: sub_436674 at 0x436674
    // Surface restore. __thiscall: ecx = this (ebx @0x436679), plain `ret` (0x4366a4). Calls Restore (vt+0x6c) on
    // both surfaces; when both return 0 the loader sub_434460 reloads them. Returns the last Restore result (esi).
    /** Restores both lost DirectDraw surfaces and reloads their bitmaps when both succeed. */
    restoreSurfaces(): any {
      let surface: any = this.backgroundSurface;
      let hr: any = surface.restore();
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
    // Network message handler. __thiscall: ecx = this (edi @0x4366b1), 1 stack slot (ret 0x4): s0 = message
    // (CBuffer256 packet, ebx @0x4366b3). Returns eax as left by the path taken.
    /** Handles a lobby packet: acks 0x3c-0x3f, chat lines, player list, names, acks; frees it. */
    handleNetworkPacket(packet: any): any {
      const backBuffer = G.data_477994.getBackBuffer();
      const listComm = G.data_477994.getListCommunication();
      // Stack locals shared by both blocks below ([ebp-0x20] is written by sub_43ff54 and by sub_43f7b0).
      // [ebp-0x20] / [ebp-0x1c] / [ebp-0x114] are uninitialised stack slots until a callee writes them; they start as 0.
      // [ebp-0x114] is read only after GetDC returned DD_OK (0x4367f5), [ebp-0x1c] is never read here, and in the 0x3f
      // path [ebp-0x20] is read only after sub_43f7b0 returned 1 (it stores it at 0x43f7dd first).
      // UNVERIFIED: in the first block sub_43ff54 leaves [ebp-0x20] unwritten when [ebx+0x108] < 4 (0x43ff5a..0x43ff61,
      // returns 0), and 0x436723 then pushes the original's stack garbage; 0 is passed here.
      const playerId = localRef(0);                         // [ebp-0x20] int32 (out-param)
      const peerAddr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x14..-0x5] 16-byte sockaddr_in
      if ((packet.getMessageType() | 0) >= 0x3c && (packet.getMessageType() | 0) < 0x40) {
        let reply: any = new CBuffer256().initBuffer256();
        if (reply !== 0) {
          packet.readMsg3cTo40PlayerId(playerId);
          copyPacketPeerAddress(packet, peerAddr);
          reply.buildMsg40(playerId.get());
          reply.setPeerAddress(peerAddr);
          if (listComm.queueOutgoingMessage(reply) === 0) {
            if (reply !== 0) {
              // CBuffer256 vtable slot 0x0
              reply.destroy(1);
            }
          }
        }
      }
      let result: any = packet.getMessageType();
      // compare chain on eax (0x100, 0xb, 0x7a, 0x7b, 0x3e, 0x3f, 0x40; default → 0x43679e)
      if (result === 0x100) {
        if (this.hasServerReply === 0) {
          this.silentTickCount = 0;
        }
        // out int16* → +0x190
        result = packet.readMsg100Word(ref(this, 'field_0x190'));
      } else if (result === 0xb) {
        return this.tickerNames.addItemIfAbsent(packet);
      } else if (result === 0x7a || result === 0x7b) {
        return result;
      } else if (result === 0x3e) {
        return addOrUpdatePlayer(this.lobbyPlayers, packet);
      } else if (result === 0x3f) {
        const hdc = localRef(0);                      // [ebp-0x114] HDC (out-param of GetDC)
        //                     (IDirectDrawSurface::GetDC)
        result = backBuffer.getDC(hdc);
        if (result === 0) {
          const outValue = localRef(0);                     // [ebp-0x1c] int32 (out-param)
          const playerName = new Int8Array(0x1c);            // [ebp-0x10c..-0xf1] char buffer (frame layout)
          const shortBuf = new Int8Array(0xc);              // [ebp-0x2c..-0x21] char buffer (frame layout)
          const chatText = new Int8Array(0x54);             // [ebp-0xf0..-0x9d] char buffer (frame layout)
          result = packet.readMsg3fPlayerInfo(playerId, outValue, playerName, shortBuf, chatText);
          if (result !== 0) {
            const chatList = this.chatLines;
            result = hasChatMessageId(chatList, playerId.get());
            if (result === 0) {
              const lineBuf = new Int8Array(0x70);         // [ebp-0x9c..-0x2d] char buffer (frame layout)
              // sprintf; its 4 slots are popped @0x43686a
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
        // CBuffer256 vtable slot 0x0
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_4368a0 at 0x4368a0
    // Periodic connect/retry step. __thiscall: ecx = this (ebx @0x4368a9), plain `ret`. Returns eax as left by the
    // path taken.
    /** Joins the chosen session (msg 0x3c) or every 5 s sends keepalive 0x3e and prunes players. */
    updateGameConnection(): any {
      const config = G.data_477994.getConfig();
      G.data_477994.getListCommunication();
      if ((this.leaveState | 0) >= 0) {
        return pruneAbsentPlayers(this.lobbyPlayers);
      }
      let result: any;
      // sign of the 16-bit value
      if (i16(this.joinedSlot) >= 0) {
        result = readTickCount();
        if ((result | 0) <= ((this.lastKeepaliveTick + 0x1388) | 0)) {
          return result;
        }
        result = readTickCount();
        this.lastKeepaliveTick = result | 0;
        if ((this.keepaliveCounter | 0) > 2) {
          this.keepaliveCounter = 0;
          let esi: any = new CBuffer256();
          result = esi;
          result = esi.initBuffer256();
          esi = result;
          if (esi !== 0) {
            const seq = this.nextMessageSequence();
            const r_eeb0 = config.getLocationName();
            // sub_414e20 reads no stack slot, so this push stays on the stack
            // and becomes the 4th stack argument of sub_43e9e6 below (stack-sharing, §7a).
            // ecx is still [ebp-0xc]: sub_41eeb0 only spills ecx (0x41eeb4), never writes it.
            const r_4e20 = config.getPlayerName();
            esi.buildMsg3ePlayerInfo(seq, i16(this.joinedSlot), r_4e20, r_eeb0);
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
      let esi: any = this.serverList.iterateEntries(1);
      if (esi !== 0 && isServerEntrySelected(esi) === 0) {
        for (;;) {
          esi = this.serverList.iterateEntries(0);
          if (esi === 0) break;
          if (isServerEntrySelected(esi) !== 0) break;
        }
      }
      if (esi === 0) {
        esi = this.serverList.getLastEntry();
        result = esi;
        if (esi !== 0) {
          result = setServerEntrySelected(esi, 1);
        }
        return result;
      }
      // memcpy; its 3 slots are popped @0x4369cb
      const r_6f20 = getServerEntrySockAddr(esi);
      const hostAddr = this.hostSockAddr;
      memmove(hostAddr, r_6f20, 0x10);
      result = sub_472c6e(0x31df);
      this.hostSockAddr.field_0x2 = result & 0xffff;
      this.joinedSlot = 0;
      let msg: any = new CBuffer256();
      result = msg;
      result = msg.initBuffer256();
      msg = result;
      // pops the memcpy arguments
      if (msg !== 0) {
        const seq = this.nextMessageSequence();
        const r_eeb0 = config.getLocationName();
        // sub_414e20 reads no stack slot, so this push stays on the stack
        // and becomes the 3rd stack argument of sub_43ed50 below (stack-sharing, §7a).
        // ecx is still [ebp-0xc]: sub_41eeb0 only spills ecx (0x41eeb4), never writes it.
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
    // Periodic state check. __thiscall: ecx = this (ebx @0x436aea), plain `ret`. Returns eax as left by the path taken.
    /** Tracks server replies; after 5 silent ticks shows a 'server unreachable' info window. */
    checkServerReachable(): any {
      G.data_477994.getListCommunication();
      G.data_477994.getPeerList();
      if (G.data_477994.hasServerReply() !== 0) {
        this.silentTickCount = 0;
        this.hasServerReply = 1;
      } else {
        this.hasServerReply = 0;
      }
      this.silentTickCount = (this.silentTickCount + 1) | 0;
      let result: any = this.silentTickCount;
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
      // CInfoWindow ctor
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
      const msgBuffer = new Int8Array(0x54);                 // [ebp-0x54..-0x1] char buffer (frame: sub esp, 0x54)
      // call sub_46956c (sprintf, no extra args;
      //                     its 2 slots are popped @0x436c27)
      sprintf(msgBuffer, s_10);
      infoWindow.setBodyLine(0, msgBuffer);
      const s_11 = G.data_4a0cc0.getString(0xe, 0x11);
      infoWindow.setBodyLine(2, s_11);
      result = G.data_477994.replaceInfoWindow(infoWindow, 1);
      // pops the sprintf arguments
      return result;
    }

    // Original: sub_436c70 at 0x436c70
    // sign-extended int16 at +0x27c.
    /** Returns the int16 joined-game slot at +0x27c (-1 when not in a game). */
    getJoinedSlot(): any {
        return i16(this.joinedSlot);
    }
}

// Original: sub_434340 at 0x434340
// Init. __thiscall: ecx = this (spilled @0x434344), one stack slot s0 (ret 4 @0x434363), never read.
// The `push eax` @0x434343 only reserves the local [ebp-0x4]; eax is not a param. Returns 1 if the loader
// sub_434460 returned nonzero, else 0.
/** Loads the start-net screen surfaces; returns 1 on success, else 0. */
export function prepareStartNetScreen(screen: any, unused1: any) {
  G.data_477994.getPrimarySurface();
  const loaded = screen.loadScreenSurfaces();
  // inc eax → 0 if eax == 0, else 1
  return ult(loaded, 1) ? 0 : 1;
}

