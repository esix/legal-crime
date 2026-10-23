// The game-over / victory screen: win or loss artwork with animation, the chat box and message log,
// and the per-player history graphs (income, cash, unit count) with a tab to switch between them.
// Original: size 0x80, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f64, ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, elemPtr, localRef, ugt, uint16 } from "../runtime/mem.js";
import { CreatePalette, CreatePen, DeleteObject, GetNearestPaletteIndex, LineTo, MoveToEx, SelectObject, Sleep } from "../runtime/win32.js";
import { div, fcomSW, fromDouble, fromInt32, mul, neg, sub, toDouble } from "../runtime/x87.js";
import { playGameSound, restoreAppSurfaces, setCdMusicMode } from "./app.js";
import { ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CDib, CPacket } from "./classes.ts";
import { crtFtol, crtOperatorDelete, crtOperatorNew, sprintf } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { IDirectDraw } from "../host/comtypes.ts";

// CGameEndScreen has no vtable; its member functions are methods of this class (create one with new CGameEndScreen()).
export class CGameEndScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43c7f0 at 0x43c7f0
    // Returns this.
    /** Constructs the chat text box and message log; stores starting money as money-graph maximum. */
    initGameEndScreen(startingMoney: number): any {
      this.chatInput.initTextWidget();
      this.chatLog.initMsgLog();
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.animSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.animFrame = 0;
      this.animId = -1;
      this.lastAnimTick = readTickCount() >>> 0;
      const input = this.chatInput;
      input.initLayout(0x65, 0x5b, 0x23f, 0x2bc, 3, 0xa);
      if (G.data_477994.getCommObject() !== 0) {
        input.setFocused(1);
        G.data_477994.setFocusedWidget(input);
      } else {
        this.chatInput.setFocused(0);
      }
      this.graphMode = 0;
      this.graphMaxValue = startingMoney | 0;
      return this;
    }

    // Original: sub_43c891 at 0x43c891
    // Clears the app's focused widget, releases the three surfaces and the palette (detaching it from the primary
    // surface first), then setCdMusicMode(1, 1), empties the message log and destroys the text widget.
    // Returns the text widget destructor's result.
    /** Releases surfaces and palette, switches music, clears the message log and destroys the text box. */
    destroyGameEndScreen() {
      const primarySurf = G.data_477994.getPrimarySurface();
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
      surf = this.animSurface;
      if (surf !== 0) {
        surf.release();
        this.animSurface = 0;
      }
      if (this.palette !== 0) {
        if (primarySurf !== 0) {
          primarySurf.setPalette(0);
        }
        const pal = this.palette;
        pal.release();
        this.palette = 0;
      }
      setCdMusicMode(1, 1);
      this.chatLog.clearMessages();
      const retVal = this.chatInput.destructTextBox();
      return retVal;
    }

    // Original: sub_43c930 at 0x43c930
    // The argument is never read. On a win plays setCdMusicMode(0, 1) and, in single player, advances the config's
    // current episode (and the highest episode) and writes the config file; on a loss setCdMusicMode(4, 1).
    // Then loads the bitmaps. Returns 1 after playing sound 0x18 or 0x19, or 0 when loadSurfaces returned 0.
    /** Plays win/loss music, records a single-player win in config, loads bitmaps; returns 1 or 0. */
    openScreen(unusedHwnd: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      if (G.data_477994.isGameWon() !== 0) {
        setCdMusicMode(0, 1);
        if (G.data_477994.getCommObject() === 0) {
          const config = G.data_477994.getConfig();
          config.setCurrentEpisode((config.getCurrentEpisode() + 1) | 0);
          const highest = config.getHighestEpisode();
          const current = config.getCurrentEpisode();
          if ((highest | 0) < (current | 0)) {
            config.setHighestEpisode(config.getCurrentEpisode());
          }
          // config file name pointer
          config.saveConfigFile(ro_u32(0x4779ac));
        }
      } else {
        setCdMusicMode(4, 1);
      }
      // (loadSurfaces' success value is a stale stack value in the original, nonzero on every path here; see the
      // note there.)
      if (this.loadSurfaces() === 0) {
        return 0;
      }
      if (G.data_477994.isGameWon() !== 0) {
        playGameSound(0x18, 0);
      } else {
        playGameSound(0x19, 0);
      }
      return 1;
    }

    // Original: sub_43cab5 at 0x43cab5
    // If a palette is held, sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads the win or loss bitmaps into
    // backgroundSurface / buttonSurface / animSurface and sets the button colour key with COLORREF -1.
    /** Loads the win or loss background, button and animation bitmaps. */
    loadSurfaces() {
      const dib1 = new CDib();                // stack-local CDibs
      dib1.initDib();
      const dib2 = new CDib();
      dib2.initDib();
      const dib3 = new CDib();
      dib3.initDib();
      const primarySurf = G.data_477994.getPrimarySurface();
      const dd = G.data_477994.getDirectDraw();
      const palObj = this.palette;
      if (palObj !== 0) {
        primarySurf.setPalette(palObj);
        // Heap LOGPALETTE (palVersion +0x0, palNumEntries +0x2, PALETTEENTRY[256] +0x4).
        // The 4 bytes 0x404..0x407 of the 0x408-byte block have no SDK field and are never accessed here.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib3.destructDib();
          dib2.destructDib();
          dib1.destructDib();
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const pal2 = this.palette;
        // lpEntries = &logPal->palPalEntry[0] (element 0 of the PALETTEENTRY array at +0x4).
        pal2.getEntries(0, 0, 0x100, elemPtr(logPal.field_0x4, 0, 4));
        const hpal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hpal, 0x24a374f);
        DeleteObject(hpal);
      }
      if (G.data_477994.isGameWon() !== 0) {
        this.backgroundSurface = ddLoadBitmap(dd, 0x48d505, 0, 0);
      } else {
        this.backgroundSurface = ddLoadBitmap(dd, 0x48d516, 0, 0);
      }
      if (this.backgroundSurface !== 0) {
        if (G.data_477994.isGameWon() !== 0) {
          this.buttonSurface = ddLoadBitmap(dd, 0x48d528, 0, 0);
        } else {
          this.buttonSurface = ddLoadBitmap(dd, 0x48d53a, 0, 0);
        }
        const btnSurf = this.buttonSurface;
        if (btnSurf !== 0) {
          ddSetColorKey(btnSurf, -1);
          if (G.data_477994.isGameWon() !== 0) {
            this.animSurface = ddLoadBitmap(dd, 0x48d54c, 0, 0);
          } else {
            this.animSurface = ddLoadBitmap(dd, 0x48d55e, 0, 0);
          }
          if (this.animSurface !== 0) {
            dib3.destructDib();
            dib2.destructDib();
            dib1.destructDib();
            // The original returns a stale, never-written stack value here. The only caller that reads the result
            // (openScreen) just tests it against 0, and on every path through openScreen that stack slot holds a
            // nonzero value left by earlier calls; restoreSurfaces discards it. So 1 reproduces the only test made
            // on it.
            return 1;
          }
        }
      }
      // "Couldn't load bitmap"
      appendErrorLog(0x48d570, 0);
      dib3.destructDib();
      dib2.destructDib();
      dib1.destructDib();
      return 0;
    }

    // Original: sub_43ccd0 at 0x43ccd0
    // Drains the comm object's pending items, blits the background, the hovered button, the animation, the
    // graph-mode tab and the text widget, then on the back buffer's DC draws the message log, the labels, the
    // y-axis min/max values and the per-player history graph lines.
    // Returns 0 (no back buffer), this (a surface missing), the GetDC HRESULT, or the ReleaseDC result.
    /** Drains network messages and draws background, button, animation, chat log and history graphs. */
    drawScreen() {
      const backBuffer = G.data_477994.getBackBuffer();
      let logY = 5;                                     // message log y
      let graphMin = 0;
      let graphMax = 0xa;
      let playerListY = 0;                                     // player list y
      const commObj = G.data_477994.getCommObject();
      const stats = G.data_477994.getStats();
      const msgKindRef = localRef(0);                         // out-param of iterateMessages
      if (commObj !== 0) {
        // The out-param is uninitialised in the original but never read before the callee writes it: the comm
        // object (CCUDPGameServerComm or CCUDPGameCommunication) stores it on every path returning 1, and it is
        // read only after a nonzero return.
        const packetRef = localRef(0);
        if (commObj.receiveGamePacket(packetRef) !== 0) {
          do {
            if (packetRef.get() !== 0) {
              const packet = packetRef.get();
              packet.destroy(1);
            }
          } while (commObj.receiveGamePacket(packetRef) !== 0);
        }
      }
      const srcRect = zeroInit({}, 'W32_RECT');
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x320;
      srcRect.field_0xc = 0x258;
      if (backBuffer === 0) {
        return 0;
      }
      if (this.backgroundSurface === 0) {
        return this;
      }
      if (this.buttonSurface === 0) {
        return this;
      }
      let value;
      for (;;) {
        value = backBuffer.bltFast(0, 0, this.backgroundSurface, srcRect, 0);
        if (value === 0) break;
        if ((value | 0) === DDERR_SURFACELOST) {
          value = restoreAppSurfaces();
          if (value !== 0) break;
        }
        if ((value | 0) !== DDERR_WASSTILLDRAWING) break;
      }
      if (this.hoveredButton === 0) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0;
        srcRect.field_0x8 = 0x11b;
        srcRect.field_0xc = 0x2a;
        const btnOfs = this.hoveredButton << 4;
        // BltFast; result unused
        backBuffer.bltFast(ro_i32(0x48d4a4 + btnOfs), ro_i32(0x48d4a8 + btnOfs), this.buttonSurface, srcRect, 0x11);
      }
      if (this.animId === -1) {
        if (G.data_477994.isGameWon() !== 0) {
          const tickMod = (readTickCount() | 0) % 0xa;
          if (tickMod > 3) {
            this.animId = (readTickCount() | 0) % 3;
            srcRect.field_0x0 = 0;
            srcRect.field_0x4 = Math.imul(this.animId, 0x64);
            srcRect.field_0x8 = 0x64;
            srcRect.field_0xc = (srcRect.field_0x4 + 0x64) | 0;
            const animOfs = this.animId << 4;
            // BltFast; result unused
            backBuffer.bltFast(ro_i32(0x48d4d4 + animOfs), ro_i32(0x48d4d8 + animOfs), this.animSurface, srcRect, 0x10);
            this.lastAnimTick = readTickCount() >>> 0;
            this.animFrame = 0;
          }
        } else {
          this.animId = 0;
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = 0;
          srcRect.field_0x8 = 0x1e;
          srcRect.field_0xc = 0x28;
          // BltFast; result unused
          backBuffer.bltFast(0x2ee, 0x1d6, this.animSurface, srcRect, 0x10);
          this.lastAnimTick = readTickCount() >>> 0;
          this.animFrame = 0;
        }
      } else {
        const tick = readTickCount();
        if ((tick | 0) > ((this.lastAnimTick + 0xfa) | 0)) {
          this.animFrame = (this.animFrame + 1) | 0;
          if (this.animFrame > 5) {
            if (G.data_477994.isGameWon() !== 0) {
              this.animId = -1;
            } else {
              this.animFrame = 0;
            }
          }
          this.lastAnimTick = readTickCount() >>> 0;
        }
        if (this.animId > -1) {
          if (G.data_477994.isGameWon() !== 0) {
            if (this.animFrame === 3) {
              srcRect.field_0x0 = 0x190;
            } else {
              srcRect.field_0x0 = Math.imul(this.animFrame, 0x64);
            }
            srcRect.field_0x4 = Math.imul(this.animId, 0x64);
            srcRect.field_0x8 = (srcRect.field_0x0 + 0x64) | 0;
            srcRect.field_0xc = (srcRect.field_0x4 + 0x64) | 0;
            const animOfs2 = this.animId << 4;
            // BltFast; result unused
            backBuffer.bltFast(ro_i32(0x48d4d4 + animOfs2), ro_i32(0x48d4d8 + animOfs2), this.animSurface, srcRect, 0x10);
          } else {
            srcRect.field_0x0 = Math.imul(this.animFrame, 0x1e);
            srcRect.field_0x4 = 0;
            srcRect.field_0x8 = (srcRect.field_0x0 + 0x1e) | 0;
            srcRect.field_0xc = 0x28;
            // BltFast; result unused
            backBuffer.bltFast(0x2ee, 0x1d6, this.animSurface, srcRect, 0x10);
          }
        }
      }
      // switch 0 / 1 / 2 (else rect unchanged)
      {
        const tabMode = this.graphMode;
        if (tabMode === 0) {
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = 0x54;
          srcRect.field_0x8 = 0x10b;
          srcRect.field_0xc = 0x6e;
        } else if (tabMode === 1) {
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = 0x6e;
          srcRect.field_0x8 = 0x10b;
          srcRect.field_0xc = 0x88;
        } else if (tabMode === 2) {
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = 0x88;
          srcRect.field_0x8 = 0x10b;
          srcRect.field_0xc = 0xa2;
        }
      }
      // BltFast; result unused
      backBuffer.bltFast(0x28, 0x91, this.buttonSurface, srcRect, 0x11);
      this.chatInput.draw();
      const msgLog = this.chatLog;
      msgLog.expireOldMessages();                                  // expire old messages
      // HDC: uninitialised in the original, but every read is on the GetDC == 0 path, where GetDC has stored it.
      const hdcRef = localRef(0);
      const hr = backBuffer.getDC(hdcRef);
      if (hr !== 0) {
        return hr;
      }
      let cur = msgLog.iterateMessages(msgKindRef, 1);
      if (cur !== 0) {
        do {
          value = (msgKindRef.get() - 2) | 0;
          const tgt = ugt(value, 3) ? 0x43d5a2 : ro_u32(0x48d5bc + 4 * value);
          // Jump table 0x48d5bc picks the text colour by message kind.
          switch (tgt) {
            case 0x43d558:                                // entry 2 (kind 4)
              drawShadowedTextAligned(hdcRef.get(), cur, 5, logY, 0x2bc, 3, 0);
              break;
            case 0x43d57d:                                // entries 0, 1, 3 (kinds 2, 3, 5)
              drawShadowedTextAligned(hdcRef.get(), cur, 5, logY, 0x2bc, 3, 1);
              break;
            case 0x43d5a2:                                // default (kind out of range)
              drawShadowedTextAligned(hdcRef.get(), cur, 5, logY, 0x2bc, 3, 2);
              break;
            default:
              // Unreachable: the 4 table entries are 0x43d57d, 0x43d57d, 0x43d558, 0x43d57d (all handled above),
              // and an index > 3 goes to 0x43d5a2.
              throw new Error('sub_43ccd0: jump table 0x48d5bc target ' + tgt);
          }
          logY = (logY + 0x10) | 0;
          cur = msgLog.iterateMessages(msgKindRef, 0);
        } while (cur !== 0);
      }
      if (commObj !== 0) {
        const commLabel = G.data_4a0cc0.getString(6, 0);
        drawShadowedTextAligned(hdcRef.get(), commLabel, 5, 0x23f, 0x5b, 3, 2);
      }
      const endText = G.data_477994.getGameEndText();
      drawShadowedTextAligned(hdcRef.get(), endText, 0x190, 0x69, 0x316, 0x66, 2);
      // switch 0 / 1 / 2 (else min/max unchanged)
      {
        const rangeMode = this.graphMode;
        if (rangeMode === 0) {
          graphMin = 0xfffea070 | 0;
          graphMax = 0;
        } else if (rangeMode === 1) {
          graphMin = 0;
          const maxValue = this.graphMaxValue;
          if (maxValue > 0) {
            graphMax = maxValue;
          } else {
            graphMax = 0x30d40;
          }
        } else if (rangeMode === 2) {
          graphMin = 0;
          graphMax = 5;
        }
      }
      cur = 0;
      if ((stats.getCounter(cur) | 0) > cur) {
        do {
          value = 0;
          if ((stats.getCounter(1) | 0) > value) {
            do {
              // switch 0 / 1 / 2 (else nothing)
              const scanMode = this.graphMode;
              if (scanMode === 0) {
                if ((stats.getIncomeSample(cur, value) | 0) < graphMin) {
                  graphMin = stats.getIncomeSample(cur, value);
                }
                if ((stats.getIncomeSample(cur, value) | 0) > graphMax) {
                  graphMax = stats.getIncomeSample(cur, value);
                }
              } else if (scanMode === 1) {
                if ((stats.getCashSample(cur, value) | 0) < graphMin) {
                  graphMin = stats.getCashSample(cur, value);
                }
                if ((stats.getCashSample(cur, value) | 0) > graphMax) {
                  graphMax = stats.getCashSample(cur, value);
                }
              } else if (scanMode === 2) {
                if ((stats.getUnitCountSample(cur, value) | 0) < graphMin) {
                  graphMin = stats.getUnitCountSample(cur, value);
                }
                if ((stats.getUnitCountSample(cur, value) | 0) > graphMax) {
                  graphMax = stats.getUnitCountSample(cur, value);
                }
              }
              value = (value + 1) | 0;
            } while ((stats.getCounter(1) | 0) > value);
          }
          cur = (cur + 1) | 0;
        } while ((stats.getCounter(0) | 0) > cur);
      }
      {
        const minPlus5 = (graphMin + 5) | 0;
        if (minPlus5 > graphMax) {
          graphMax = minPlus5;
        }
      }
      // char[0x14]; fully written by sprintf before each use
      const numBuf = new Int8Array(0x14);
      sprintf(numBuf, 0x48d585, graphMin);
      drawShadowedTextAligned(hdcRef.get(), numBuf, 0xee, 0x1c2, 0x50, 0xc8, 2);
      sprintf(numBuf, 0x48d585, graphMax);
      drawShadowedTextAligned(hdcRef.get(), numBuf, 0xee, 0xb4, 0x50, 0xc8, 2);
      let pen = CreatePen(0, 0, 0x2848c7b);
      let oldPen = SelectObject(hdcRef.get(), pen);
      MoveToEx(hdcRef.get(), 0xf1, 0xb9, 0);
      LineTo(hdcRef.get(), 0xf1, 0x1d1);
      const st_max = fromInt32(graphMax);
      const maxD = toDouble(st_max);                    // double max
      const st_min = fromInt32(graphMin);
      const minD = toDouble(st_min);                    // double min
      const rangeD = toDouble(sub(st_max, st_min));       // double range (max - min)
      // lineY is uninitialised in the original but never read before a write (graphMode is always 0, 1 or 2, so
      // one of the stores below always runs first).
      let lineY = 0;
      if (graphMin < 0 && graphMax > 0) {
        // 457.0 - (-min * 280.0) / (max - min)
        const st_0 = sub(fromDouble(ro_f64(0x48d58c)),
          div(mul(neg(fromDouble(minD)), fromDouble(ro_f64(0x48d594))), sub(fromDouble(maxD), fromDouble(minD))));
        const zeroLabelY = crtFtol(st_0);
        drawShadowedTextAligned(hdcRef.get(), 0x48d589, 0xee, zeroLabelY, 0x50, 0xc8, 2);
        // 465.0 - (-min * 280.0) / (max - min)
        const st_1 = sub(fromDouble(ro_f64(0x48d59c)),
          div(mul(neg(fromDouble(minD)), fromDouble(ro_f64(0x48d594))), sub(fromDouble(maxD), fromDouble(minD))));
        lineY = toDouble(st_1);
        const zeroLineY = crtFtol(st_1);
        MoveToEx(hdcRef.get(), 0xf1, zeroLineY, 0);
        const zeroLineY2 = crtFtol(fromDouble(lineY));
        LineTo(hdcRef.get(), 0x1ea, zeroLineY2);
      } else {
        if (graphMin === 0) {
          MoveToEx(hdcRef.get(), 0xf1, 0x1d1, 0);
          LineTo(hdcRef.get(), 0x1ea, 0x1d1);
        }
        if (graphMax === 0) {
          MoveToEx(hdcRef.get(), 0xf1, 0xb9, 0);
          LineTo(hdcRef.get(), 0x1ea, 0xb9);
        }
      }
      SelectObject(hdcRef.get(), oldPen);
      DeleteObject(pen);
      cur = (stats.getCounter(0) - 1) | 0;
      if (cur >= 0) {
        const incomeRefY = toDouble(sub(fromDouble(ro_f64(0x48d59c)),
          div(mul(sub(fromDouble(ro_f64(0x48d5a4)), fromDouble(minD)), fromDouble(ro_f64(0x48d594))), fromDouble(rangeD))));
        const unitRefY = toDouble(sub(fromDouble(ro_f64(0x48d59c)),
          div(mul(sub(fromDouble(ro_f64(0x48d5ac)), fromDouble(minD)), fromDouble(ro_f64(0x48d594))), fromDouble(rangeD))));
        const hasComm = (commObj === 0) ? 0 : 1;
        // legend row y
        let legendY = (Math.imul(cur, 0xf) + 0xbb) | 0;
        let penStyle;
        do {
          if (cur < 0xb) {
            penStyle = 0;
          } else if (cur < 0x16) {
            penStyle = 2;
          } else {
            penStyle = 1;
          }
          value = cur % 0xb;
          // Jump table 0x48d5cc picks the pen colour by player index % 11.
          if (!ugt(value, 0xa)) {
            const tgt = ro_u32(0x48d5cc + 4 * value);
            switch (tgt) {
              case 0x43d795: pen = CreatePen(penStyle, 0, 0x200ff00); break;
              case 0x43d7b0: pen = CreatePen(penStyle, 0, 0x20000ff); break;
              case 0x43d7cb: pen = CreatePen(penStyle, 0, 0x2ff0000); break;
              case 0x43d7e6: pen = CreatePen(penStyle, 0, 0x200ffff); break;
              case 0x43d801: pen = CreatePen(penStyle, 0, 0x2ff00ff); break;
              case 0x43d819: pen = CreatePen(penStyle, 0, 0x2ffff00); break;
              case 0x43d831: pen = CreatePen(penStyle, 0, 0x2800000); break;
              case 0x43d849: pen = CreatePen(penStyle, 0, 0x2008080); break;
              case 0x43d861: pen = CreatePen(penStyle, 0, 0x2808000); break;
              case 0x43d879: pen = CreatePen(penStyle, 0, 0x2000080); break;
              default:


                throw new Error('sub_43ccd0: jump table 0x48d5cc target ' + tgt);
            }
          }
          const legendName = stats.getPlayerName(cur);
          drawShadowedTextAligned(hdcRef.get(), legendName, 0x36, (legendY + -7) | 0, 0x5a, 0, 2);
          oldPen = SelectObject(hdcRef.get(), pen);
          MoveToEx(hdcRef.get(), 0x91, legendY, 0);
          LineTo(hdcRef.get(), 0xaf, legendY);
          if (this.graphMode === 0) {
            lineY = incomeRefY;
          }
          if (this.graphMode === 1) {
            lineY = toDouble(sub(fromDouble(ro_f64(0x48d59c)),
              div(mul(sub(fromInt32(this.graphMaxValue), fromDouble(minD)), fromDouble(ro_f64(0x48d594))), fromDouble(rangeD))));
          }
          if (this.graphMode === 2) {
            lineY = unitRefY;
          }
          let sw = fcomSW(fromDouble(lineY), fromDouble(ro_f64(0x48d5b4)));
          if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
            lineY = ro_f64(0x48d5b4);
          }
          sw = fcomSW(fromDouble(lineY), fromDouble(ro_f64(0x48d59c)));
          if ((sw & 0x4100) === 0) {
            lineY = ro_f64(0x48d59c);
          }
          const startY = crtFtol(fromDouble(lineY));
          MoveToEx(hdcRef.get(), 0xf2, startY, 0);
          value = 0;
          if ((stats.getCounter(1) | 0) > value) {
            let sampleX = 0xfa;
            do {
              // switch 0 / 1 / 2 (else nothing)
              const plotMode = this.graphMode;
              if (plotMode === 0 || plotMode === 1 || plotMode === 2) {
                const baseY = fromDouble(ro_f64(0x48d59c));  // kept as an 80-bit x87 value
                let sampleVal;
                if (plotMode === 0) {
                  sampleVal = stats.getIncomeSample(cur, value);
                } else if (plotMode === 1) {
                  sampleVal = stats.getCashSample(cur, value);
                } else {
                  sampleVal = stats.getUnitCountSample(cur, value);
                }
                // 465.0 - (v - min) * 280.0 / range
                const st_2 = sub(baseY,
                  div(mul(sub(fromInt32(sampleVal), fromDouble(minD)), fromDouble(ro_f64(0x48d594))), fromDouble(rangeD)));
                lineY = toDouble(st_2);
                // compared with 185.0 before rounding
                sw = fcomSW(st_2, fromDouble(ro_f64(0x48d5b4)));
                if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
                  lineY = ro_f64(0x48d5b4);
                }
                sw = fcomSW(fromDouble(lineY), fromDouble(ro_f64(0x48d59c)));
                if ((sw & 0x4100) === 0) {
                  lineY = ro_f64(0x48d59c);
                }
                const sampleY = crtFtol(fromDouble(lineY));
                LineTo(hdcRef.get(), sampleX, sampleY);
              }
              sampleX = (sampleX + 8) | 0;
              value = (value + 1) | 0;
            } while ((stats.getCounter(1) | 0) > value);
          }
          SelectObject(hdcRef.get(), oldPen);
          DeleteObject(pen);
          if (hasComm !== 0) {
            const pingPlayer = stats.getPlayer(cur);
            if ((commObj.getPlayerPing(pingPlayer) | 0) > 0) {
              const pingName = stats.getPlayerName(cur);
              drawShadowedTextAligned(hdcRef.get(), pingName, 0x2bc, playerListY, 0x5a, 3, 2);
              playerListY = (playerListY + 0xf) | 0;
            }
          }
          legendY = (legendY + -0xf) | 0;
          cur = (cur - 1) | 0;
        } while (cur >= 0);
      }
      return backBuffer.releaseDC(hdcRef.get());
    }

    // Original: sub_43db50 at 0x43db50
    // x and y are used as unsigned 16-bit values. On the button (table 0x48d4a4, signed compares): plays sound 0,
    // blits the pressed button, sleeps 250 ms and returns 1. Otherwise, inside the tab strip (0x90 < y < 0xaa)
    // switches the graph mode by x and plays sound 0 when it changed; returns 0.
    /** Presses the exit button (returns 1) or switches the graph mode tab under the point (returns 0). */
    handleClick(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);
      const primarySurf = G.data_477994.getPrimarySurface();
      const oldMode = this.graphMode;
      if (clickX >= ro_i32(0x48d4a4) && clickX <= ro_i32(0x48d4ac) && clickY >= ro_i32(0x48d4a8) && clickY <= ro_i32(0x48d4b0)) {
        G.data_477994.playSound(0, 0);
        const srcRect = zeroInit({}, 'W32_RECT');
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x2a;
        srcRect.field_0x8 = 0x11b;
        srcRect.field_0xc = (srcRect.field_0x4 + 0x2a) | 0;
        const btnOfs = this.hoveredButton << 4;
        // BltFast; result unused
        primarySurf.bltFast(ro_i32(0x48d4a4 + btnOfs), ro_i32(0x48d4a8 + btnOfs), this.buttonSurface, srcRect, 0x11);
        Sleep(0xfa);
        return 1;
      }
      if (clickY <= 0x90) {
        return 0;
      }
      if (clickY >= 0xaa) {
        return 0;
      }
      // switch 0 / 1 / 2 (else unchanged)
      const mode = this.graphMode;
      if (mode === 0 || mode === 1) {
        if (mode === 0) {
          if (clickX > 0x88 && clickX < 0xce) {
            this.graphMode = 1;
          }
        } else {
          if (clickX > 0x28 && clickX < 0x7a) {
            this.graphMode = 0;
          }
        }
        if (clickX > 0xce && clickX < 0x12c) {
          this.graphMode = 2;
        }
      } else if (mode === 2) {
        if (clickX > 0x32 && clickX < 0x7a) {
          this.graphMode = 0;
        }
        if (clickX > 0x7a && clickX < 0xcc) {
          this.graphMode = 1;
        }
      }
      if (this.graphMode !== oldMode) {
        G.data_477994.playSound(0, 0);
      }
      return 0;
    }

    // Original: sub_43dcc0 at 0x43dcc0
    // x and y are used as unsigned 16-bit values; compares against the int32 button table are signed.
    // Sets hoveredButton to 0 over the button, else -1; plays sound 9 when entering the button. Returns this.
    /** Sets the hovered-button state from the point, playing a sound when entering the button. */
    handleMouseMove(x: number, y: number) {
      let hovered = -1;
      let coord = uint16(x);
      if (coord >= ro_i32(0x48d4a4)) {
        if (coord <= ro_i32(0x48d4ac)) {
          coord = uint16(y);
          if (coord >= ro_i32(0x48d4a8)) {
            if (coord <= ro_i32(0x48d4b0)) {
              hovered = 0;
            }
          }
        }
      }
      if (hovered !== -1 && this.hoveredButton !== hovered) {
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hovered;
      return this;
    }

    // Original: sub_43ca14 at 0x43ca14
    // When cancel == 0, the text box holds non-empty text and a comm object exists, builds a chat CPacket with the
    // player name and the text and sends it; if the send returns 0 the packet is deleted. Always clears the text
    // box to "". Returns setText()'s result.
    /** Unless cancelled, sends the non-empty chat box text as a packet; always clears the box. */
    submitChatText(cancel: any) {
      const commObj = G.data_477994.getCommObject();
      if (cancel === 0) {
        const input = this.chatInput;
        if (cbyte(input.getText(), 0) !== 0) {
          if (commObj !== 0) {
            let packet = new CPacket().initPacket();
            if (packet !== 0) {
              const chatText = input.getText();
              const playerName = G.data_477994.getConfig().getPlayerName();
              packet.writeChatMessage(playerName, chatText);
              if (commObj.sendPacket(packet) === 0) {
                if (packet !== 0) {
                  packet.destroy(1);
                }
              }
            }
          }
        }
      }
      // empty string
      return this.chatInput.setText(0x48d504);
    }

    // Original: sub_43ccb0 at 0x43ccb0
    /** Appends a kind-4 (chat) message to the screen's message log. */
    addChatMessage(text: any, location: any) {
      return this.chatLog.addMessage(text, location, 4);
    }

    // Original: sub_43dd22 at 0x43dd22
    // Calls Restore on the three surfaces in order; if all return DD_OK (0), reloads the surfaces.
    // Returns the first non-zero Restore result, or 0.
    /** Restores the three lost DirectDraw surfaces and reloads them when all succeed. */
    restoreSurfaces() {
      let surf = this.backgroundSurface;
      let hr = surf.restore();
      if (hr === 0) {
        surf = this.buttonSurface;
        hr = surf.restore();
        if (hr === 0) {
          surf = this.animSurface;
          hr = surf.restore();
          if (hr === 0) {
            this.loadSurfaces();
          }
        }
      }
      return hr;
    }
}

// DirectDraw HRESULTs compared in the BltFast retry loop.
const DDERR_SURFACELOST = 0x887601c2 | 0;
const DDERR_WASSTILLDRAWING = 0x8876021c | 0;

