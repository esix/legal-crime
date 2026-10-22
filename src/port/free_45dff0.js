// free_45dff0.js — free functions (no owning class per _owners_final.json), batch B_45dff0.
// Strict port of: sub_45dff0, sub_45e0b0, sub_45e0d0, sub_45e240, sub_45e326, sub_45e340, sub_45e733, sub_45e870,
// sub_45e894, sub_45e906, sub_45eab1, sub_45ec08, sub_45ec60, sub_45ee60, sub_45f0b6, sub_45f0e3, sub_45f1e3,
// sub_45f400, sub_45f416.
//
// Representations used in this file (_conventions.md §4, §11 X2/X4/X5, §12):
//  - sub_45dff0..sub_45ec60 (except sub_45ee60) are methods of an unnamed "chat" screen object (bitmaps
//    "Pics\ChatDisp.bmp" / "Pics\ChatDiBu.bmp", strings 0x48e409/0x48e41b). It has NO entry in _layouts.json, and its
//    methods have no direct call site and no dword reference in the image (searched for every address of this batch);
//    _abi.json takes ecx as `this` by decision Q10. Its ctor sub_45dd50 / dtor sub_45df10 are in free_457d79.js.
//    The offsets used here mirror CStartNetScreen (ctor sub_45dd50 calls the same member ctors as sub_433db0):
//      +0x0 / +0x4  IDirectDrawSurface* (ChatDisp / ChatDiBu), +0x8 IDirectDrawPalette*, +0xc int32 hover state,
//      +0x10  embedded CTextWidget2 (sub_418f40/sub_419060/sub_418f60/sub_407228/sub_406c00/sub_406f90, vtable slot 0),
//      +0xb0  embedded CTextWidget (sub_414e00/sub_406960/sub_406928/sub_4072e0, vtable slot 0),
//      +0xf8  int16 (movsx / `cmp word ..., 0; jns`), +0xfc / +0x104 int32 counters,
//      +0x108 embedded CList (sub_45f730 init @0x45dd72; sub_45f860/sub_45f8f4/sub_45f935/sub_45f790),
//      +0x118 embedded SOCKADDR_IN (decision X4; passed by address to sub_4191e0),
//      +0x128 embedded CList (sub_45fab8 init @0x45dd7d; sub_436cf0/sub_45fbb5/sub_45fbe2/sub_45fc61),
//      +0x138 int32 sequence counter, +0x13c embedded CList (sub_45f400 init @0x45dd88; sub_45f460/sub_45f540/
//      sub_436c90/sub_45f4d0). Embedded members are nested objects: `lea ecx, [this+0xNN]` → this.field_0xNN.
//  - sub_45ee60: ecx = CRefItem_48e48c (only call 0x45f13f in sub_45f0f8); +0xbc is its SOCKADDR_IN (X4):
//    +0xbe = field_0xbc.field_0x2 (sin_port), +0xc0 = field_0xbc.field_0x4 (sin_addr).
//  - sub_45f0b6 / sub_45f0e3: ecx = CAppSub10810 (every call site loads [CStartNetScreen+0xe4]); its CList is
//    field_0x0 (decision X5, as in CAppSub10810.js).
//  - sub_45f400 / sub_45f416: ecx = a CList itself (callers pass &CStartNetScreen+0x2bc / &chat+0x13c, both CList
//    members per _layouts.json CStartNetScreen 0x2bc).
//  - WSOCK32 / GDI / KERNEL32 imports are called by their import names (crt-library.md import table): thunk
//    0x472c68 = #52 gethostbyname, 0x472c50 = #10 inet_addr, 0x472c6e = #9 htons; 0x401f50 CreatePalette,
//    0x401f54 GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep.
//  - DirectDraw COM calls: IDirectDrawSurface +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore,
//    +0x7c SetPalette; IDirectDrawPalette +0x10 GetEntries.
//  - Read-only image data (_globals.json "mutable": false) is read with ro_i32: 0x48e3a8..0x48e3b4 (table, stride 16)
//    and 0x48e3b8..0x48e3d4 (layout coordinates).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, i16, localRef } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CBuffer256, CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, sprintf } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { readTickCount } from "./free_407e51.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog, countLobbyPlayers, countPendingPackets, getPlayerInfoText, getWrappedLineCount, getWrappedLineText } from "./free_433b20.js";
import { addChatLine, addOrUpdatePlayer, addPendingPacket, hasChatMessageId, iterateChatLines, iteratePlayerList, pruneAbsentPlayers, removeAckedPacket, resendDuePackets, sumChatLineCounts } from "./free_45f460.js";
// </imports>

// Original: sub_45dff0 at 0x45dff0
// Send the text of the +0xb0 edit widget as a chat message, then clear the widget. ecx = this, plain `ret`.
// Returns sub_406960's eax.
/** Queues the chat edit-box text as a chat message to all players, then clears the edit box. */
export function sendChatInputMessage(chatScreen) {
  const text = chatScreen.field_0xb0.getText();
  const config = G.data_477994.getConfig();
  G.data_477994.getListCommunication();
  if (cbyte(text, 0) !== 0) {
    let packet = new CBuffer256().initBuffer256();
    if (packet !== 0) {
      const seq = nextChatSequenceNumber(chatScreen);
      // sub_41eeb0 and sub_414e20 read no stack slot, so this push and the push of sub_41eeb0's
      // result (0x45e059) stay on the stack and become the 5th / 4th stack arguments of sub_43eae0 (stack-sharing,
      // §7a; _abi.md §8 row sub_45dff0 0x45e070).
      const r_eeb0 = config.getLocationName();
      const r_4e20 = config.getPlayerName();
      packet.buildMsg3fPlayerInfo(seq, i16(chatScreen.field_0xf8), r_4e20, r_eeb0, text);
      packet.setPeerAddress(chatScreen.field_0x118);
      addPendingPacket(chatScreen.field_0x13c, packet, seq);
    }
  }
  // empty string, _globals.md 0x48e408
  return chatScreen.field_0xb0.setText(0x48e408);
}

// Original: sub_45e0b0 at 0x45e0b0
// Post-increment of the int32 sequence counter at +0x138. __thiscall (ecx = this), plain `ret`.
/** Returns the chat screen's message sequence counter and post-increments it. */
export function nextChatSequenceNumber(chatScreen) {
  const seq = chatScreen.field_0x138;
  chatScreen.field_0x138 = (chatScreen.field_0x138 + 1) | 0;
  return seq;
}

// Original: sub_45e0d0 at 0x45e0d0
// (Re)load the screen surfaces "Pics\ChatDisp.bmp" (+0x0) and "Pics\ChatDiBu.bmp" (+0x4), first refreshing the
// palette from +0x8. __thiscall (ecx = this), plain `ret`.
/** Refreshes the palette and loads the ChatDisp.bmp and ChatDiBu.bmp surfaces. */
export function loadChatSurfaces(chatScreen) {
  const dibA = new CDib();                // [ebp-0x20] stack CDib (decision X2 for stack-local structs)
  dibA.initDib();                                 // CDib ctor
  const dibB = new CDib();                // [ebp-0x18] stack CDib (decision X2 for stack-local structs)
  dibB.initDib();                                 // CDib ctor
  const primary = G.data_477994.getPrimarySurface();
  const directDraw = G.data_477994.getDirectDraw();
  const palette = chatScreen.field_0x8;
  if (palette !== 0) {
    primary.setPalette(palette);
    // mov esi, eax.
    // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE lists site 0x45e11d). The 4 bytes past
    // palPalEntry[255] have no SDK field and are not represented. Every field is written before CreatePalette.
    const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
    if (logPal === 0) {
      dibB.destructDib();                             // CDib dtor
      dibA.destructDib();                             // CDib dtor
      return 0;
    }
    logPal.field_0x0 = 0x300;
    logPal.field_0x2 = 0x100;
    const srcPalette = chatScreen.field_0x8;
    // (GetEntries). &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
    srcPalette.getEntries(0, 0, 0x100, fieldPtr(logPal, 0x4));
    const hPal = CreatePalette(logPal);
    crtOperatorDelete(logPal);
    GetNearestPaletteIndex(hPal, 0x24a374f);
    DeleteObject(hPal);
    // pops the sub_46af0c argument
  }
  // "Pics\ChatDisp.bmp", _globals.md B.4
  let surface = ddLoadBitmap(directDraw, 0x48e409, 0, 0);
  chatScreen.field_0x0 = surface;
  if (surface === 0) {
    // "Couldn't load Pics\ChatDisp.bmp"
    appendErrorLog(0x48e42d, 0);
    dibB.destructDib();                               // CDib dtor
    dibA.destructDib();                               // CDib dtor
    // pops the sub_437280 arguments
    return 0;
  }
  // "Pics\ChatDiBu.bmp", _globals.md B.4
  surface = ddLoadBitmap(directDraw, 0x48e41b, 0, 0);
  chatScreen.field_0x4 = surface;
  if (surface === 0) {
    // "Couldn't load Pics\ChatDiBu.bmp"
    appendErrorLog(0x48e44d, 0);
    dibB.destructDib();                               // CDib dtor
    dibA.destructDib();                               // CDib dtor
    // pops the sub_437280 arguments
    return 0;
  }
  ddSetColorKey(surface, -1);
  dibB.destructDib();                                 // CDib dtor
  dibA.destructDib();                                 // CDib dtor
  // mov eax, [ebp-0x10]. UNVERIFIED: [ebp-0x10] is never written in this function (the frame holds
  // CDib [ebp-0x20..-0x19], CDib [ebp-0x18..-0x11], [ebp-0xc], [ebp-0x8], [ebp-0x4]); the original returns stack
  // garbage here (ghidra/PseudoC agree: uninitialised local). Kept as 0 (§12d rule for unwritten stack slots).
  const result = 0;
  return result;
}

// Original: sub_45e240 at 0x45e240
// Queue a "leave" message (sub_43ee10) in the +0x13c list; if that fails, pump the list for up to 10000 ms.
/** Queues a chat leave message; on failure pumps the pending queue for up to 10 seconds. */
export function sendChatLeaveMessage(chatScreen) {
  const startTick = readTickCount();
  let packet = new CBuffer256();
  let result = packet;
  result = packet.initBuffer256();
  packet = result;
  if (packet === 0) {
    return result;
  }
  const seq = nextChatSequenceNumber(chatScreen);
  // ecx is still ebx (sub_45e0b0 only spills ecx @0x45e0b4, never writes it)
  result = getChatPlayerId(chatScreen);
  packet.buildMsg3d(seq, result);
  packet.setPeerAddress(chatScreen.field_0x118);
  result = addPendingPacket(chatScreen.field_0x13c, packet, seq);
  if (result !== 0) {
    if (packet !== 0) {
      result = packet.destroy(0x1);
    }
    return result;
  }
  result = readTickCount();
  const deadline = (startTick + 0x2710) | 0;
  if ((result | 0) >= deadline) {
    return result;
  }
  result = countPendingPackets(chatScreen.field_0x13c);
  if ((result | 0) <= 0) {
    return result;
  }
  do {
    resendDuePackets(chatScreen.field_0x13c);
    G.data_477994.dispatchListCommPackets();
    Sleep(0x64);
    result = readTickCount();
    if ((result | 0) >= deadline) {
      return result;
    }
    result = countPendingPackets(chatScreen.field_0x13c);
  } while ((result | 0) > 0);
  return result;
}

// Original: sub_45e326 at 0x45e326
/** Resends every pending reliable chat message whose resend timeout has elapsed. */
export function resendDueChatMessages(chatScreen) {
  return resendDuePackets(chatScreen.field_0x13c);
}

// Original: sub_45e340 at 0x45e340
// Draw the chat screen: scroll the +0x10 text widget, blit the background (+0x0) and, if +0xc == 0, the
// highlighted button part of +0x4, draw both widgets, then text-out the message lines (+0x108) and the player
// list (+0x128). ecx = this, plain `ret`. Returns the eax left by the path taken.
/** Draws the chat screen: background, button, widgets, message lines and the player list. */
export function drawChatScreen(chatScreen) {
  const backBuffer = G.data_477994.getBackBuffer();
  let result = countLobbyPlayers(chatScreen.field_0x128);
  let row = (result - 0x17) | 0;
  if (row > 0) {
    const scrollBar = chatScreen.field_0x10;
    scrollBar.setMaxValue(row);
    result = scrollBar.getValue();
    if ((result | 0) > row) {
      scrollBar.setValue(row);
    }
  } else {
    const scrollBar0 = chatScreen.field_0x10;
    scrollBar0.setMaxValue(0x0);
    scrollBar0.setValue(0x0);
  }
  chatScreen.field_0x10.autoRepeatPressedButton();
  result = 0;
  const rect = zeroInit({}, 'W32_RECT');            // [ebp-0x3c] RECT (stack-local SDK struct, §12d)
  rect.field_0x0 = result;
  rect.field_0x4 = result;
  rect.field_0x8 = 0x320;
  rect.field_0xc = 0x258;
  if (backBuffer === 0) {
    return result;
  }
  result = chatScreen;
  if (result.field_0x0 === 0) {
    return result;
  }
  if (result.field_0x4 === 0) {
    return result;
  }
  let y;
  for (;;) {
    y = backBuffer.bltFast(0, 0, chatScreen.field_0x0, rect, 0);
    if (y === 0) break;
    if ((y >>> 0) === 0x887601c2) {
      y = restoreAppSurfaces();
      // je 0x45e54a. ebx != 0 falls through to 0x45e42a
      // 0x8876021c test at 0x45e54a, which fails for 0 and jumps to 0x45e42a. Either way the retry loop ends.
      break;
    }
    if ((y >>> 0) !== 0x8876021c) break;
  }
  result = chatScreen;
  if (result.field_0xc === 0) {
    rect.field_0x0 = 0;
    rect.field_0x4 = 0;
    rect.field_0x8 = 0xc8;
    rect.field_0xc = 0x2a;
    const idx = result.field_0xc << 4;
    // BltFast; 0x11 = DDBLTFAST_SRCCOLORKEY | DDBLTFAST_WAIT
    // read-only int32 table, stride 16 (_globals.json "mutable": false).
    backBuffer.bltFast(ro_i32(0x48e3a8 + idx), ro_i32(0x48e3ac + idx), chatScreen.field_0x4, rect, 0x11);
  }
  // CTextWidget slot 0x0
  chatScreen.field_0xb0.draw();
  // CTextWidget2 slot 0x0
  chatScreen.field_0x10.draw();
  const hdc = localRef(0);                         // [ebp-0x28] HDC (out-param of GetDC)
  result = backBuffer.getDC(hdc);
  if (result !== 0) {
    return result;
  }
  const lineList = chatScreen.field_0x108;
  const totalLines = sumChatLineCounts(lineList, 0x0);
  row = 0;
  y = ro_i32(0x48e3bc);
  let line;
  let entry;
  if ((totalLines | 0) > 0x17) {
    line = iterateChatLines(chatScreen.field_0x108, 0x1);
    result = getWrappedLineCount(line);
    row = (totalLines - 0x17) | 0;
    if ((result | 0) > row) {
      do {
        entry = getWrappedLineText(line, row);
        const textX = (ro_i32(0x48e3b8) + 0x14) | 0;
        drawShadowedTextAligned(hdc.get(), entry, textX, y, (ro_i32(0x48e3c0) - textX) | 0, 0x1, 0x0);
        row = (row + 1) | 0;
        y = (y + 0xf) | 0;
        result = getWrappedLineCount(line);
      } while ((result | 0) > row);
    }
    line = iterateChatLines(chatScreen.field_0x108, 0x0);
  } else {
    line = iterateChatLines(lineList, 0x1);
  }
  while (row < (totalLines | 0)) {
    let wrapIdx = 0;
    result = getWrappedLineCount(line);
    if ((result | 0) > 0) {
      do {
        entry = getWrappedLineText(line, wrapIdx);
        if (wrapIdx !== 0) {
          const textX = (ro_i32(0x48e3b8) + 0x14) | 0;
          drawShadowedTextAligned(hdc.get(), entry, textX, y, (ro_i32(0x48e3c0) - textX) | 0, 0x1, 0x0);
        } else {
          drawShadowedTextAligned(hdc.get(), entry, ro_i32(0x48e3b8), y, (ro_i32(0x48e3c0) - ro_i32(0x48e3b8)) | 0, 0x1, 0x0);
        }
        row = (row + 1) | 0;
        wrapIdx = (wrapIdx + 1) | 0;
        y = (y + 0xf) | 0;
        result = getWrappedLineCount(line);
      } while ((result | 0) > wrapIdx);
    }
    line = iterateChatLines(chatScreen.field_0x108, 0x0);
  }
  const playerList = chatScreen.field_0x128;
  entry = iteratePlayerList(playerList, 0x1);
  row = 0;
  const scrollBar2 = chatScreen.field_0x10;
  result = scrollBar2.getValue();
  if ((result | 0) > row && entry !== 0) {
    do {
      row = (row + 1) | 0;
      entry = iteratePlayerList(playerList, 0x0);
      result = scrollBar2.getValue();
      if ((result | 0) <= row) break;
    } while (entry !== 0);
  }
  y = ro_i32(0x48e3cc);
  if (entry !== 0 && ((ro_i32(0x48e3d4) + -0xe) | 0) > ro_i32(0x48e3cc)) {
    const players = chatScreen.field_0x128;
    for (;;) {
      const nameWidth = (ro_i32(0x48e3d0) - ((ro_i32(0x48e3c8) + 0x69) | 0)) | 0;
      const s_1 = entry.getName();
      drawShadowedTextAligned(hdc.get(), s_1, ro_i32(0x48e3c8), y, nameWidth, 0x3, 0x0);
      const infoX = (ro_i32(0x48e3d0) + -0x64) | 0;
      const s_2 = getPlayerInfoText(entry);
      drawShadowedTextAligned(hdc.get(), s_2, infoX, y, 0x64, 0x3, 0x0);
      y = (y + 0xf) | 0;
      entry = iteratePlayerList(players, 0x0);
      if (entry === 0) break;
      if (!(((ro_i32(0x48e3d4) + -0xe) | 0) > y)) break;
    }
  }
  result = backBuffer.releaseDC(hdc.get());
  return result;
}

// Original: sub_45e733 at 0x45e733
// Mouse click at (s0, s1) (low words, read with `mov si/di, word [ebp+8/0xc]`). ecx = this, ret 0x8.
// Click in the +0xb0 edit widget: focus it, return 0. Click in the +0x10 widget or outside the button rectangle
// return 0. Click on the button: blit its pressed image, Sleep(250), return 1.
/** Handles a chat screen click: focuses the edit box, scrolls, or presses the button. */
export function handleChatMouseDown(chatScreen, x, y) {
  const mx = x & 0xffff;
  const my = y & 0xffff;
  const primary = G.data_477994.getPrimarySurface();
  let hit = chatScreen.field_0xb0.containsPoint(mx, my);
  if (hit !== 0) {
    const focused = G.data_477994.getFocusedWidget();
    if (focused !== 0) {
      focused.setFocused(0x0);
    }
    const textWidget = chatScreen.field_0xb0;
    G.data_477994.setFocusedWidget(textWidget);
    textWidget.setFocused(0x1);
    G.data_477994.playSound(0x0, 0x0);
    return 0;
  }
  hit = chatScreen.field_0x10.handleMouseDown(mx, my);
  if (hit !== 0) {
    return 0;
  }
  // [ebp-0x4] < [0x48e3a8] / > [0x48e3b0], [ebp-0x8] < [0x48e3ac] / > [0x48e3b4] → 0x45e7fe
  // (jl / jg / jl / jle: signed; 0x48e3a8..0x48e3b4 are read-only, _globals.json)
  if (mx < ro_i32(0x48e3a8) || mx > ro_i32(0x48e3b0)
      || my < ro_i32(0x48e3ac) || my > ro_i32(0x48e3b4)) {
    return 0;
  }
  G.data_477994.playSound(0x0, 0x0);
  const rect = zeroInit({}, 'W32_RECT');            // [ebp-0x20] RECT (stack-local SDK struct, §12d)
  rect.field_0x0 = 0x0;
  rect.field_0x4 = 0x2a;
  rect.field_0x8 = 0xc8;
  rect.field_0xc = 0x54;
  primary.bltFast(ro_i32(0x48e3a8), ro_i32(0x48e3ac), chatScreen.field_0x4, rect, 0x11);
  Sleep(0xfa);
  return 1;
}

// Original: sub_45e870 at 0x45e870
// Mouse-button event at (s0, s1) for the +0x10 widget. ecx = this, ret 0x8. Returns sub_406c00's eax.
/** Forwards a mouse release at (x, y) to the chat screen's scroll bar widget. */
export function handleChatMouseUp(chatScreen, x, y) {
  return chatScreen.field_0x10.dragThumb(x & 0xffff, y & 0xffff, 0x1);
}

// Original: sub_45e894 at 0x45e894
// Mouse move at (s0, s1): +0xc = 0 inside the button rectangle 0x48e3a8..0x48e3b4, else -1 (sound 9 on entering),
// then forward to the +0x10 widget. ecx = this, ret 0x8. Returns sub_406c00's eax.
/** Updates the chat button hover state (with sound) and forwards the move to the scroll bar. */
export function handleChatMouseMove(chatScreen, x, y) {
  const mx = x & 0xffff;
  let hover = -1;
  //                     cmp ecx, [0x48e3ac]; jl; cmp ecx, [0x48e3b4]; jg → 0x45e8ce (signed; read-only table)
  if (mx >= ro_i32(0x48e3a8) && mx <= ro_i32(0x48e3b0)
      && (y & 0xffff) >= ro_i32(0x48e3ac) && (y & 0xffff) <= ro_i32(0x48e3b4)) {
    hover = 0;
  }
  if (hover !== -1) {
    if (chatScreen.field_0xc !== hover) {
      G.data_477994.playSound(0x9, 0x0);
    }
  }
  chatScreen.field_0xc = hover;
  return chatScreen.field_0x10.dragThumb(mx, y & 0xffff, 0x0);
}

// Original: sub_45e906 at 0x45e906
// Network message handler. ecx = this, 1 stack slot (ret 0x4): s0 = message (CBuffer256 packet).
// Returns the eax left by the path taken.
/** Handles a received chat network message (join, presence, chat text, acknowledgement). */
export function handleChatNetMessage(chatScreen, message) {
  const backBuffer = G.data_477994.getBackBuffer();
  const listComm = G.data_477994.getListCommunication();
  // UNVERIFIED: [ebp-0x10] / [ebp-0xc] / [ebp-0x104] are uninitialised stack slots until a callee writes them
  // (sub_43ff54 / sub_43f7b0 / GetDC write them only on success); they start as 0 here.
  const senderId = localRef(0);                         // [ebp-0x10] int32 (out-param)
  if ((message.getMessageType() | 0) >= 0x3c && (message.getMessageType() | 0) < 0x40) {
    let reply = new CBuffer256().initBuffer256();
    if (reply !== 0) {
      message.readMsg3cTo40PlayerId(senderId);
      reply.buildMsg40(senderId.get());
      reply.setPeerAddress(chatScreen.field_0x118);
      if (listComm.queueOutgoingMessage(reply) === 0) {
        if (reply !== 0) {
          reply.destroy(0x1);
        }
      }
    }
  }
  let result = message.getMessageType();
  if (result === 0x3e) {
    return addOrUpdatePlayer(chatScreen.field_0x128, message);
  } else if (result === 0x3f) {
    const hdc = localRef(0);                      // [ebp-0x104] HDC (out-param of GetDC)
    //                     (IDirectDrawSurface::GetDC)
    result = backBuffer.getDC(hdc);
    if (result === 0) {
      const var_c = localRef(0);                      // [ebp-0xc] int32 (out-param)
      const senderName = new Int8Array(0x1c);             // [ebp-0xfc..-0xe1] char buffer (frame layout)
      const var_1c = new Int8Array(0xc);              // [ebp-0x1c..-0x11] char buffer (frame layout)
      const chatText = new Int8Array(0x54);             // [ebp-0xe0..-0x8d] char buffer (frame layout)
      result = message.readMsg3fPlayerInfo(senderId, var_c, senderName, var_1c, chatText);
      if (result !== 0) {
        const lineList = chatScreen.field_0x108;
        result = hasChatMessageId(lineList, senderId.get());
        if (result === 0) {
          const lineBuf = new Int8Array(0x70);         // [ebp-0x8c..-0x1d] char buffer (frame layout)
          // "%s: %s", _globals.md B.4
          // sprintf; its 4 slots are popped @0x45ea7d
          sprintf(lineBuf, 0x48e46d, senderName, chatText);
          result = addChatLine(lineList, lineBuf, hdc.get(), senderId.get());
        }
      }
      result = backBuffer.releaseDC(hdc.get());
    }
  } else if (result === 0x40) {
    return removeAckedPacket(chatScreen.field_0x13c, message);
  }
  // other message types
  if (message !== 0) {
    result = message.destroy(0x1);
  }
  return result;
}

// Original: sub_45eab1 at 0x45eab1
// Periodic step. __thiscall (ecx = this; only call 0x45dfe1 in sub_45dfb1), plain `ret`.
// Returns the eax left by the path taken.
/** Periodic chat step: sends join/heartbeat messages and expires stale players. */
export function updateChatPresence(chatScreen) {
  const config = G.data_477994.getConfig();
  G.data_477994.getListCommunication();
  let result = 0;
  let packet;
  let seq;
  // sign of the 16-bit value
  if (i16(chatScreen.field_0xf8) < 0) {
    chatScreen.field_0xf8 = result;
    packet = new CBuffer256();
    result = packet;
    result = packet.initBuffer256();
    packet = result;
    if (packet !== 0) {
      seq = nextChatSequenceNumber(chatScreen);
      const r_eeb0 = config.getLocationName();
      // sub_414e20 reads no stack slot, so this push stays on the stack and
      // becomes the 3rd stack argument of sub_43ed50 below (stack-sharing, §7a; _abi.md §8 row sub_45eab1 0x45eb20).
      // ecx is still [ebp-0x4]: sub_41eeb0 only spills ecx (0x41eeb4), never writes it.
      const r_4e20 = config.getPlayerName();
      packet.buildMsg3cPlayerInfo(seq, r_4e20, r_eeb0);
      packet.setPeerAddress(chatScreen.field_0x118);
      result = addPendingPacket(chatScreen.field_0x13c, packet, seq);
    }
    chatScreen.field_0xfc = 0x3;
    chatScreen.field_0x104 = 0x0;
    return result;
  }
  if ((chatScreen.field_0xfc | 0) > 0x2) {
    chatScreen.field_0xfc = result;
    packet = new CBuffer256();
    result = packet;
    result = packet.initBuffer256();
    packet = result;
    if (packet !== 0) {
      seq = nextChatSequenceNumber(chatScreen);
      const r_eeb0 = config.getLocationName();
      // sub_414e20 reads no stack slot, so this push stays on the stack and
      // becomes the 4th stack argument of sub_43e9e6 below (stack-sharing, §7a; _abi.md §8 row sub_45eab1 0x45ebc9).
      // ecx is still [ebp-0x4] (sub_41eeb0 never writes ecx).
      const r_4e20 = config.getPlayerName();
      packet.buildMsg3ePlayerInfo(seq, i16(chatScreen.field_0xf8), r_4e20, r_eeb0);
      packet.setPeerAddress(chatScreen.field_0x118);
      result = addPendingPacket(chatScreen.field_0x13c, packet, seq);
    }
  } else {
    chatScreen.field_0xfc = (chatScreen.field_0xfc + 1) | 0;
  }
  if ((chatScreen.field_0x104 | 0) > 0x3) {
    chatScreen.field_0x104 = 0x0;
    result = pruneAbsentPlayers(chatScreen.field_0x128);
    return result;
  }
  chatScreen.field_0x104 = (chatScreen.field_0x104 + 1) | 0;
  return result;
}

// Original: sub_45ec08 at 0x45ec08
// Restore lost surfaces: clear the primary palette, Restore +0x0 then +0x4; if both succeed, reload them
// (sub_45e0d0). ecx = this, plain `ret`. Returns the last Restore result.
/** Restores the lost chat surfaces and reloads their bitmaps if both restores succeed. */
export function restoreChatSurfaces(chatScreen) {
  let result = G.data_477994.getPrimarySurface();
  if (result !== 0) {
    result.setPalette(0x0);
  }
  const s_0 = chatScreen.field_0x0;
  result = s_0.restore();
  if (result === 0) {
    const s_4 = chatScreen.field_0x4;
    result = s_4.restore();
    if (result === 0) {
      loadChatSurfaces(chatScreen);
    }
  }
  return result;
}

// Original: sub_45ec60 at 0x45ec60
// __thiscall (ecx = this), plain `ret`. Returns the int16 at +0xf8 sign-extended.
/** Returns the chat screen's sign-extended 16-bit player id. */
export function getChatPlayerId(chatScreen) {
  return i16(chatScreen.field_0xf8);
}

// Original: sub_45f1e3 at 0x45f1e3
// Empty function (push ebp; mov ebp, esp; pop ebp; ret).
/** Empty function that does nothing. */
export function emptyStub45f1e3() {
  return; // eax not set: original returns caller's stale eax
}

// Original: sub_45f400 at 0x45f400
// Ctor: CList init on this. __fastcall (ecx = CList member, see header), plain `ret`. Returns this.
/** Initializes a list of pending reliable network messages and returns it. */
export function initReliableMessageList(list) {
  list.initList();
  return list;
}

// Original: sub_45f416 at 0x45f416
// Dtor: pop every item (deleting dtor on each), then CList destroy. __fastcall (ecx = CList member), plain `ret`.
/** Deletes every pending reliable message in the list, then destroys the list. */
export function destroyReliableMessageList(list) {
  let item = list.navigate(0x4);
  if (item !== 0) {
    do {
      list.removeCurrent();
      if (item !== 0) {
        item.destroy(0x1);
      }
      item = list.navigate(0x4);
    } while (item !== 0);
  }
  list.destroyList();
  return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
}
