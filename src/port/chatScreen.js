// The network chat screen: drawing, input and chat messages.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, int16, localRef } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Ordinal_WSOCK32_9, Sleep } from "../runtime/win32.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CDatagram, CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew, memmove, memset, sprintf } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { addChatLine, addOrUpdatePlayer, addPendingPacket, countLobbyPlayers, countPendingPackets, destroyChatLineList, destroyPlayerList, destroyReliableMessageList, hasChatMessageId, initChatLineList, initPlayerList, initReliableMessageList, iterateChatLines, iteratePlayerList, pruneAbsentPlayers, removeAckedPacket, resendDuePackets, sumChatLineCounts } from "./lobby.js";
import { drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>

// Original: sub_45dd50 at 0x45dd50
// `address` is a SOCKADDR_IN or 0. Returns chat.
/** Constructs the chat display object: members, address/port, scrollbar and text input. */
export function initChatDisplay(chat, address) {
  chat.field_0x10.initScrollBar();
  chat.field_0xb0.initTextWidget();
  initChatLineList(chat.field_0x108);
  initPlayerList(chat.field_0x128);
  initReliableMessageList(chat.field_0x13c);
  if (address !== 0) {
    memmove(chat.field_0x118, address, 0x10);
  } else {
    memset(chat.field_0x118, 0, 0x10);
  }
  chat.field_0x118.field_0x2 = Ordinal_WSOCK32_9(0x31df) & 0xffff;
  chat.field_0x0 = 0;
  chat.field_0x4 = 0;
  chat.field_0x8 = 0;
  chat.field_0xc = -1;
  const slider = chat.field_0x10;
  slider.setMaxValue(0);
  slider.setValue(0);
  slider.setStep(6);
  slider.setVertical(1);
  slider.setBarRect(0x2f0, 0x51, 0x304, 0x1c3, 1);
  slider.setThumbSrcRect(0x28, 0x54, 0x3c, 0x6c);
  slider.setDecButtonSrcRects(0, 0x54, 0x14, 0x6c, 0x14);
  slider.setIncButtonSrcRects(0x3c, 0x54, 0x50, 0x68, 0x14);
  // Text box rectangle (left, top, right, bottom) at 0x48e3e8: 0x91, 0x1d9, 0x302, 0x1f2.
  const h = (ro_i32(0x48e3f4) - ro_i32(0x48e3ec)) | 0;
  const w = (ro_i32(0x48e3f0) - ro_i32(0x48e3e8)) | 0;
  const textBox = chat.field_0xb0;
  textBox.initLayout(0x4f, ro_i32(0x48e3e8), ro_i32(0x48e3ec), w, 2, h);
  textBox.setScrollWhenFull(0);
  textBox.setText(0x48e408);                       // empty string
  textBox.setFocused(1);
  textBox.setNextWidget(textBox);
  textBox.setPrevWidget(textBox);
  G.data_477994.setFocusedWidget(textBox);
  chat.field_0xfc = 0;
  chat.field_0xf8 = -1;
  chat.field_0x100 = readTickCount();
  chat.field_0x104 = 0;
  chat.field_0x138 = 0;
  return chat;
}

// Original: sub_45df10 at 0x45df10
// Clears the focus, releases the surfaces field_0x0/field_0x4 and the palette field_0x8 (detached from the primary
// surface first), then destroys the embedded members in reverse order. Returns the scroll bar destructor's result.
/** Releases the chat display's surfaces and palette and destroys its embedded members. */
export function destroyChatDisplay(chat) {
  const primarySurf = G.data_477994.getPrimarySurface();
  G.data_477994.setFocusedWidget(0);
  let comObj = chat.field_0x0;
  if (comObj !== 0) {
    comObj.release();
    chat.field_0x0 = 0;
  }
  comObj = chat.field_0x4;
  if (comObj !== 0) {
    comObj.release();
    chat.field_0x4 = 0;
  }
  if (chat.field_0x8 !== 0) {
    if (primarySurf !== 0) {
      primarySurf.setPalette(0);
    }
    const eax = chat.field_0x8;
    eax.release();
    chat.field_0x8 = 0;
  }
  destroyReliableMessageList(chat.field_0x13c);
  destroyPlayerList(chat.field_0x128);
  destroyChatLineList(chat.field_0x108);
  chat.field_0xb0.destructTextBox();
  const eax = chat.field_0x10.destructSlider();
  return eax;
}

// Original: sub_45dfb1 at 0x45dfb1
// The argument is never read.
/** Binds the scrollbar surface and loads chat bitmaps; returns 1 on success, else 0. */
export function loadChatDisplay(chat, unused1) {
  G.data_477994.getPrimarySurface();
  chat.field_0x10.setSourceSurface(chat.field_0x4);
  const loaded = loadChatSurfaces(chat);
  if (loaded === 0) {
    return 0;
  }
  updateChatPresence(chat);
  return 1;
}

// Original: sub_45dff0 at 0x45dff0
// Returns the result of clearing the edit box.
/** Queues the chat edit-box text as a chat message to all players, then clears the edit box. */
export function sendChatInputMessage(chatScreen) {
  const text = chatScreen.field_0xb0.getText();
  const config = G.data_477994.getConfig();
  G.data_477994.getListCommunication();
  if (cbyte(text, 0) !== 0) {
    let packet = new CDatagram().initDatagram();
    if (packet !== 0) {
      const seq = nextChatSequenceNumber(chatScreen);
      const r_eeb0 = config.getLocationName();
      const r_4e20 = config.getPlayerName();
      packet.buildMsg3fPlayerInfo(seq, int16(chatScreen.field_0xf8), r_4e20, r_eeb0, text);
      packet.setPeerAddress(chatScreen.field_0x118);
      addPendingPacket(chatScreen.field_0x13c, packet, seq);
    }
  }
  // empty string
  return chatScreen.field_0xb0.setText(0x48e408);
}

// Original: sub_45e0b0 at 0x45e0b0
/** Returns the chat screen's message sequence counter and post-increments it. */
export function nextChatSequenceNumber(chatScreen) {
  const seq = chatScreen.field_0x138;
  chatScreen.field_0x138 = (chatScreen.field_0x138 + 1) | 0;
  return seq;
}

// Original: sub_45e0d0 at 0x45e0d0
// Loads into field_0x0 and field_0x4, first refreshing the palette from field_0x8.
/** Refreshes the palette and loads the ChatDisp.bmp and ChatDiBu.bmp surfaces. */
export function loadChatSurfaces(chatScreen) {
  const dibA = new CDib();
  dibA.initDib();
  const dibB = new CDib();
  dibB.initDib();
  const primary = G.data_477994.getPrimarySurface();
  const directDraw = G.data_477994.getDirectDraw();
  const palette = chatScreen.field_0x8;
  if (palette !== 0) {
    primary.setPalette(palette);
    // A LOGPALETTE. The 4 bytes past palPalEntry[255] have no SDK field and are not represented. Every field is
    // written before CreatePalette.
    const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
    if (logPal === 0) {
      dibB.destructDib();
      dibA.destructDib();
      return 0;
    }
    logPal.field_0x0 = 0x300;
    logPal.field_0x2 = 0x100;
    const srcPalette = chatScreen.field_0x8;
    // fieldPtr(logPal, 4) is palPalEntry
    srcPalette.getEntries(0, 0, 0x100, fieldPtr(logPal, 4));
    const hPal = CreatePalette(logPal);
    crtOperatorDelete(logPal);
    GetNearestPaletteIndex(hPal, 0x24a374f);
    DeleteObject(hPal);
  }
  // "Pics\ChatDisp.bmp"
  let surface = ddLoadBitmap(directDraw, 0x48e409, 0, 0);
  chatScreen.field_0x0 = surface;
  if (surface === 0) {
    // "Couldn't load Pics\ChatDisp.bmp"
    appendErrorLog(0x48e42d, 0);
    dibB.destructDib();
    dibA.destructDib();
    return 0;
  }
  // "Pics\ChatDiBu.bmp"
  surface = ddLoadBitmap(directDraw, 0x48e41b, 0, 0);
  chatScreen.field_0x4 = surface;
  if (surface === 0) {
    // "Couldn't load Pics\ChatDiBu.bmp"
    appendErrorLog(0x48e44d, 0);
    dibB.destructDib();
    dibA.destructDib();
    return 0;
  }
  ddSetColorKey(surface, -1);
  dibB.destructDib();
  dibA.destructDib();
  // UNVERIFIED: the original returns an uninitialised local (stack garbage) here; kept as 0.
  const result = 0;
  return result;
}

// Original: sub_45e240 at 0x45e240
/** Queues a chat leave message; on failure pumps the pending queue for up to 10 seconds. */
export function sendChatLeaveMessage(chatScreen) {
  const startTick = readTickCount();
  let packet = new CDatagram();
  let result = packet;
  result = packet.initDatagram();
  packet = result;
  if (packet === 0) {
    return result;
  }
  const seq = nextChatSequenceNumber(chatScreen);
  result = getChatPlayerId(chatScreen);
  packet.buildMsg3d(seq, result);
  packet.setPeerAddress(chatScreen.field_0x118);
  result = addPendingPacket(chatScreen.field_0x13c, packet, seq);
  if (result !== 0) {
    if (packet !== 0) {
      result = packet.destroy(1);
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
// The highlighted button is drawn only while field_0xc (hover state) is 0. Returns the result of the last call on
// the path taken.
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
    scrollBar0.setMaxValue(0);
    scrollBar0.setValue(0);
  }
  chatScreen.field_0x10.autoRepeatPressedButton();
  result = 0;
  const rect = zeroInit({}, 'W32_RECT');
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
      // Either way the retry loop ends after a surface restore.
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
    // 0x11 = DDBLTFAST_SRCCOLORKEY | DDBLTFAST_WAIT; button positions are a read-only table, stride 16
    backBuffer.bltFast(ro_i32(0x48e3a8 + idx), ro_i32(0x48e3ac + idx), chatScreen.field_0x4, rect, 0x11);
  }
  chatScreen.field_0xb0.draw();
  chatScreen.field_0x10.draw();
  const hdc = localRef(0);                         // HDC (out-param of GetDC)
  result = backBuffer.getDC(hdc);
  if (result !== 0) {
    return result;
  }
  const lineList = chatScreen.field_0x108;
  const totalLines = sumChatLineCounts(lineList, 0);
  row = 0;
  y = ro_i32(0x48e3bc);
  let line;
  let entry;
  if ((totalLines | 0) > 0x17) {
    line = iterateChatLines(chatScreen.field_0x108, 1);
    result = line.getLineCount();
    row = (totalLines - 0x17) | 0;
    if ((result | 0) > row) {
      do {
        entry = line.getLineText(row);
        const textX = (ro_i32(0x48e3b8) + 0x14) | 0;
        drawShadowedTextAligned(hdc.get(), entry, textX, y, (ro_i32(0x48e3c0) - textX) | 0, 1, 0);
        row = (row + 1) | 0;
        y = (y + 0xf) | 0;
        result = line.getLineCount();
      } while ((result | 0) > row);
    }
    line = iterateChatLines(chatScreen.field_0x108, 0);
  } else {
    line = iterateChatLines(lineList, 1);
  }
  while (row < (totalLines | 0)) {
    let wrapIdx = 0;
    result = line.getLineCount();
    if ((result | 0) > 0) {
      do {
        entry = line.getLineText(wrapIdx);
        if (wrapIdx !== 0) {
          const textX = (ro_i32(0x48e3b8) + 0x14) | 0;
          drawShadowedTextAligned(hdc.get(), entry, textX, y, (ro_i32(0x48e3c0) - textX) | 0, 1, 0);
        } else {
          drawShadowedTextAligned(hdc.get(), entry, ro_i32(0x48e3b8), y, (ro_i32(0x48e3c0) - ro_i32(0x48e3b8)) | 0, 1, 0);
        }
        row = (row + 1) | 0;
        wrapIdx = (wrapIdx + 1) | 0;
        y = (y + 0xf) | 0;
        result = line.getLineCount();
      } while ((result | 0) > wrapIdx);
    }
    line = iterateChatLines(chatScreen.field_0x108, 0);
  }
  const playerList = chatScreen.field_0x128;
  entry = iteratePlayerList(playerList, 1);
  row = 0;
  const scrollBar2 = chatScreen.field_0x10;
  result = scrollBar2.getValue();
  if ((result | 0) > row && entry !== 0) {
    do {
      row = (row + 1) | 0;
      entry = iteratePlayerList(playerList, 0);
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
      drawShadowedTextAligned(hdc.get(), s_1, ro_i32(0x48e3c8), y, nameWidth, 3, 0);
      const infoX = (ro_i32(0x48e3d0) + -0x64) | 0;
      const s_2 = entry.getInfoText();
      drawShadowedTextAligned(hdc.get(), s_2, infoX, y, 0x64, 3, 0);
      y = (y + 0xf) | 0;
      entry = iteratePlayerList(players, 0);
      if (entry === 0) break;
      if (!(((ro_i32(0x48e3d4) + -0xe) | 0) > y)) break;
    }
  }
  result = backBuffer.releaseDC(hdc.get());
  return result;
}

// Original: sub_45e733 at 0x45e733
// Only the low 16 bits of x and y are used. A click on the button blits its pressed image, sleeps 250 ms and
// returns 1; every other click returns 0.
/** Handles a chat screen click: focuses the edit box, scrolls, or presses the button. */
export function handleChatMouseDown(chatScreen, x, y) {
  const mx = x & 0xffff;
  const my = y & 0xffff;
  const primary = G.data_477994.getPrimarySurface();
  let hit = chatScreen.field_0xb0.containsPoint(mx, my);
  if (hit !== 0) {
    const focused = G.data_477994.getFocusedWidget();
    if (focused !== 0) {
      focused.setFocused(0);
    }
    const textWidget = chatScreen.field_0xb0;
    G.data_477994.setFocusedWidget(textWidget);
    textWidget.setFocused(1);
    G.data_477994.playSound(0, 0);
    return 0;
  }
  hit = chatScreen.field_0x10.handleMouseDown(mx, my);
  if (hit !== 0) {
    return 0;
  }
  // button rectangle at 0x48e3a8 (signed compares)
  if (mx < ro_i32(0x48e3a8) || mx > ro_i32(0x48e3b0)
      || my < ro_i32(0x48e3ac) || my > ro_i32(0x48e3b4)) {
    return 0;
  }
  G.data_477994.playSound(0, 0);
  const rect = zeroInit({}, 'W32_RECT');
  rect.field_0x0 = 0;
  rect.field_0x4 = 0x2a;
  rect.field_0x8 = 0xc8;
  rect.field_0xc = 0x54;
  primary.bltFast(ro_i32(0x48e3a8), ro_i32(0x48e3ac), chatScreen.field_0x4, rect, 0x11);
  Sleep(0xfa);
  return 1;
}

// Original: sub_45e870 at 0x45e870
/** Forwards a mouse release at (x, y) to the chat screen's scroll bar widget. */
export function handleChatMouseUp(chatScreen, x, y) {
  return chatScreen.field_0x10.dragThumb(x & 0xffff, y & 0xffff, 1);
}

// Original: sub_45e894 at 0x45e894
// field_0xc = 0 inside the button rectangle at 0x48e3a8, else -1 (sound 9 on entering).
/** Updates the chat button hover state (with sound) and forwards the move to the scroll bar. */
export function handleChatMouseMove(chatScreen, x, y) {
  const mx = x & 0xffff;
  let hover = -1;
  if (mx >= ro_i32(0x48e3a8) && mx <= ro_i32(0x48e3b0)
      && (y & 0xffff) >= ro_i32(0x48e3ac) && (y & 0xffff) <= ro_i32(0x48e3b4)) {
    hover = 0;
  }
  if (hover !== -1) {
    if (chatScreen.field_0xc !== hover) {
      G.data_477994.playSound(9, 0);
    }
  }
  chatScreen.field_0xc = hover;
  return chatScreen.field_0x10.dragThumb(mx, y & 0xffff, 0);
}

// Original: sub_45e906 at 0x45e906
// Returns the result of the last call on the path taken.
/** Handles a received chat network message (join, presence, chat text, acknowledgement). */
export function handleChatNetMessage(chatScreen, message) {
  const backBuffer = G.data_477994.getBackBuffer();
  const listComm = G.data_477994.getListCommunication();
  // UNVERIFIED: senderId, var_c and hdc are uninitialised in the original until a callee writes them (only on
  // success); they start as 0 here.
  const senderId = localRef(0);                         // int32 (out-param)
  if ((message.getMessageType() | 0) >= 0x3c && (message.getMessageType() | 0) < 0x40) {
    let reply = new CDatagram().initDatagram();
    if (reply !== 0) {
      message.readMsg3cTo40PlayerId(senderId);
      reply.buildMsg40(senderId.get());
      reply.setPeerAddress(chatScreen.field_0x118);
      if (listComm.queueOutgoingMessage(reply) === 0) {
        if (reply !== 0) {
          reply.destroy(1);
        }
      }
    }
  }
  let result = message.getMessageType();
  if (result === 0x3e) {
    return addOrUpdatePlayer(chatScreen.field_0x128, message);
  } else if (result === 0x3f) {
    const hdc = localRef(0);                      // HDC (out-param of GetDC)
    result = backBuffer.getDC(hdc);
    if (result === 0) {
      const var_c = localRef(0);                      // int32 (out-param)
      const senderName = new Int8Array(0x1c);
      const var_1c = new Int8Array(0xc);
      const chatText = new Int8Array(0x54);
      result = message.readMsg3fPlayerInfo(senderId, var_c, senderName, var_1c, chatText);
      if (result !== 0) {
        const lineList = chatScreen.field_0x108;
        result = hasChatMessageId(lineList, senderId.get());
        if (result === 0) {
          const lineBuf = new Int8Array(0x70);
          // "%s: %s"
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
    result = message.destroy(1);
  }
  return result;
}

// Original: sub_45eab1 at 0x45eab1
// Returns the result of the last call on the path taken.
/** Periodic chat step: sends join/heartbeat messages and expires stale players. */
export function updateChatPresence(chatScreen) {
  const config = G.data_477994.getConfig();
  G.data_477994.getListCommunication();
  let result = 0;
  let packet;
  let seq;
  // sign of the 16-bit value
  if (int16(chatScreen.field_0xf8) < 0) {
    chatScreen.field_0xf8 = result;
    packet = new CDatagram();
    result = packet;
    result = packet.initDatagram();
    packet = result;
    if (packet !== 0) {
      seq = nextChatSequenceNumber(chatScreen);
      const r_eeb0 = config.getLocationName();
      const r_4e20 = config.getPlayerName();
      packet.buildMsg3cPlayerInfo(seq, r_4e20, r_eeb0);
      packet.setPeerAddress(chatScreen.field_0x118);
      result = addPendingPacket(chatScreen.field_0x13c, packet, seq);
    }
    chatScreen.field_0xfc = 3;
    chatScreen.field_0x104 = 0;
    return result;
  }
  if ((chatScreen.field_0xfc | 0) > 2) {
    chatScreen.field_0xfc = result;
    packet = new CDatagram();
    result = packet;
    result = packet.initDatagram();
    packet = result;
    if (packet !== 0) {
      seq = nextChatSequenceNumber(chatScreen);
      const r_eeb0 = config.getLocationName();
      const r_4e20 = config.getPlayerName();
      packet.buildMsg3ePlayerInfo(seq, int16(chatScreen.field_0xf8), r_4e20, r_eeb0);
      packet.setPeerAddress(chatScreen.field_0x118);
      result = addPendingPacket(chatScreen.field_0x13c, packet, seq);
    }
  } else {
    chatScreen.field_0xfc = (chatScreen.field_0xfc + 1) | 0;
  }
  if ((chatScreen.field_0x104 | 0) > 3) {
    chatScreen.field_0x104 = 0;
    result = pruneAbsentPlayers(chatScreen.field_0x128);
    return result;
  }
  chatScreen.field_0x104 = (chatScreen.field_0x104 + 1) | 0;
  return result;
}

// Original: sub_45ec08 at 0x45ec08
// Returns the last restore() result.
/** Restores the lost chat surfaces and reloads their bitmaps if both restores succeed. */
export function restoreChatSurfaces(chatScreen) {
  let result = G.data_477994.getPrimarySurface();
  if (result !== 0) {
    result.setPalette(0);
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
/** Returns the chat screen's sign-extended 16-bit player id. */
export function getChatPlayerId(chatScreen) {
  return int16(chatScreen.field_0xf8);
}
