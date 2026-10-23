// CGameEndScreen "CGameEndScreen" — no vtable, size 0x80 (UIObjectsSmall.md §3; _layouts.json "CGameEndScreen").
// Fields: +0x0 ptr surface (Pics\GameOver.bmp / Pics\GameWin.bmp), +0x4 ptr surface (GameOvBu / GameWinB),
// +0x8 ptr surface (GameOvAn / GameWinA), +0xc ptr palette (COM; no non-zero writer found), +0x10 int32 hovered
// button (-1), +0x14 int32 animation frame, +0x18 int32 animation id (-1), +0x1c uint32 last animation tick,
// +0x20 embedded CTextWidget (0x48), +0x68 embedded CMsgLog (0x10), +0x78 int32 graph mode, +0x7c int32 graph max.
// Strict port of: sub_43c7f0, sub_43c891, sub_43c930, sub_43ca14, sub_43cab5, sub_43ccb0.
// Read-only image data: 0x4779ac dword (ptr → 0x47799c, config file name; mutable false),
// 0x48d504 empty string (first byte 0), 0x48d505.. 0x48d570 bitmap names / error text (_globals.md l.1935–1941).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`.
// Win32 imports are host shims named after the import: IAT 0x401f50 CreatePalette, 0x401f54
// GetNearestPaletteIndex, 0x401f5c DeleteObject.
//
// CGameEndScreen "CGameEndScreen" (part 2) — no vtable, size 0x80 (UIObjectsSmall.md §3; _layouts.json "CGameEndScreen").
// Fields: +0x0 ptr surface (background), +0x4 ptr surface (buttons), +0x8 ptr surface (animation strip),
// +0xc ptr palette, +0x10 int32 hovered button (-1 none), +0x14 int32 animation frame, +0x18 int32 animation id,
// +0x1c uint32 last animation tick, +0x20 embedded CTextWidget (0x48), +0x68 embedded CMsgLog (0x10),
// +0x78 int32 graph mode 0/1/2, +0x7c int32 graph maximum for mode 1.
// Read-only image data (_globals.md Part B): 0x48d4a4 button table {+0 x/left int32, +4 y/top int32, +8 right
// int32 (0x48d4ac), +0xc bottom int32 (0x48d4b0)}, stride 0x10 (indexed by +0x10 << 4); 0x48d4d4 animation
// position table {+0 x, +4 y (0x48d4d8)}, stride 0x10 (indexed by +0x18 << 4); doubles 0x48d58c 457.0,
// 0x48d594 280.0, 0x48d59c 465.0, 0x48d5a4 -90000.0, 0x48d5ac 2.0, 0x48d5b4 185.0; strings 0x48d585 "%ld",
// 0x48d589 "0"; jump tables 0x48d5bc (4 entries: 43d57d 43d57d 43d558 43d57d) and 0x48d5cc (11 entries:
// 43d795 43d7b0 43d7cb 43d7e6 43d801 43d819 43d879 43d831 43d849 43d861 43d879) (_globals.md B, jump tables).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`.
// Win32 imports (crt-library.md import table): 0x401f14 Sleep, 0x401f20 CreatePen, 0x401f24 MoveToEx,
// 0x401f28 LineTo, 0x401f5c DeleteObject, 0x401f70 SelectObject.
// DirectDraw HRESULTs compared in the BltFast retry loop (sub_43ccd0 @0x43cdd6 / @0x43d52f).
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
    // ctor. __thiscall: ecx = this (@0x43c7f5), one stack slot s0 (ret 4 @0x43c88e) → +0x7c. The `push eax` @0x43c7f3
    // only reserves the local [ebp-0x4]; eax is not a param. Returns this.
    /** Constructs the chat text box and message log; stores starting money as money-graph maximum. */
    initGameEndScreen(startingMoney: number): any {
      this.chatInput.initTextWidget();                         // CTextWidget ctor
      this.chatLog.initMsgLog();                         // CMsgLog ctor
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.animSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.animFrame = 0;
      this.animId = -1;
      this.lastAnimTick = readTickCount() >>> 0;
      const input = this.chatInput;                       // embedded CTextWidget
      input.initLayout(0x65, 0x5b, 0x23f, 0x2bc, 3, 0xa);
      if (G.data_477994.getCommObject() !== 0) {
        input.setFocused(1);
        // APP+0xd874 = this+0x20
        G.data_477994.setFocusedWidget(input);
      } else {
        this.chatInput.setFocused(0);
      }
      this.graphMode = 0;
      this.graphMaxValue = startingMoney | 0;
      return this;
    }

    // Original: sub_43c891 at 0x43c891
    // Cleanup. __thiscall: ecx = this (@0x43c896), plain `ret` (0x43c92d). Clears the APP focus pointer, releases the
    // three surfaces and the palette (detaching it from the primary surface first), then sub_408be2(1, 1), empties the
    // message log and destroys the text widget. Returns sub_406114's eax.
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
      this.chatLog.clearMessages();                         // CMsgLog clear
      const retVal = this.chatInput.destructTextBox();           // CTextWidget dtor
      // pops the sub_408be2 arguments
      return retVal;
    }

    // Original: sub_43c930 at 0x43c930
    // Open. __thiscall: ecx = this (spilled @0x43c935), one stack slot s0 (ret 4 @0x43ca08/0x43ca11), never read.
    // The `push eax` @0x43c933 only reserves the local [ebp-0x4]; eax is not a param.
    // On a win (sub_43dd70) plays sub_408be2(0, 1) and, in single player, raises the config's +0x3b8 counter (and the
    // +0x3bc maximum) and writes the config file; on a loss sub_408be2(4, 1). Then loads the bitmaps (sub_43cab5).
    // Returns 1 after sub_408a92(0x18 or 0x19, 0), or 0 when sub_43cab5 returned 0.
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
          // read-only, _globals.json "mutable": false
          config.saveConfigFile(ro_u32(0x4779ac));
        }
      } else {
        setCdMusicMode(4, 1);
      }
      // (sub_43cab5's success value is its stack-uninitialised [ebp-0xc], nonzero on every path here; see the note there.)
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
    // Load surfaces. __thiscall: ecx = this (@0x43cabe), plain `ret` (0x43cb3d/0x43cc7a/0x43ccaa).
    // If a palette is held (+0xc), sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads the win (sub_43dd70 != 0) or loss
    // bitmaps into +0x0 / +0x4 / +0x8 and sets the +0x4 colour key with COLORREF -1.
    /** Loads the win or loss background, button and animation bitmaps. */
    loadSurfaces() {
      const dib1 = new CDib();                // [ebp-0x24] stack CDib (decision X2 for stack-local structs)
      dib1.initDib();                                 // CDib ctor
      const dib2 = new CDib();                // [ebp-0x1c] stack CDib
      dib2.initDib();                                 // CDib ctor
      const dib3 = new CDib();                // [ebp-0x14] stack CDib
      dib3.initDib();                                 // CDib ctor
      const primarySurf = G.data_477994.getPrimarySurface();
      const dd = G.data_477994.getDirectDraw();
      const palObj = this.palette;
      if (palObj !== 0) {
        primarySurf.setPalette(palObj);
        // Heap LOGPALETTE: W32_LOGPALETTE (palVersion +0x0, palNumEntries +0x2, PALETTEENTRY[256] +0x4).
        // The 4 bytes 0x404..0x407 of the 0x408-byte block have no SDK field and are never accessed here.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib3.destructDib();                             // CDib dtor
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const pal2 = this.palette;
        // lpEntries = &edi->palPalEntry[0] (§12b: element 0 of the PALETTEENTRY array at +0x4).
        pal2.getEntries(0, 0, 0x100, elemPtr(logPal.field_0x4, 0, 4));
        const hpal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hpal, 0x24a374f);
        DeleteObject(hpal);
        // pops the sub_46af0c argument
      }
      // Each sub_407830 call: the caller pushes 4 slots (sub_407830 reads only the first two) and pops 0x10;
      // all pushed values are passed.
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
            dib3.destructDib();                           // CDib dtor
            dib2.destructDib();                           // CDib dtor
            dib1.destructDib();                           // CDib dtor
            // mov eax, [ebp-0xc]. The dword [ebp-0xc] is never written by this function (the CDib locals
            // occupy [ebp-0x24..ebp-0xd], [ebp-0x8] = primary surface, [ebp-0x4] = HPALETTE).
            // The original returns a stale stack dword here. At the only call site that reads the result
            // (sub_43c930 @0x43c9cd, which only tests it against 0: 0x43c9d2 test eax, eax) that slot is
            // [caller ebp-0x1c] and holds, on every path through sub_43c930: 1 (sub_408be2's `push eax` of movsx word
            // [ebp+0xc] = 1 @0x408be9; its callee sub_460a10 only reads that slot @0x460a1c, and sub_408e80 touches only
            // its [ebp-0x4]), or, on the single-player path, the saved esi pushed by sub_405d95 @0x405d99, which is
            // sub_43c930's caller's esi: sub_41adb0's `this` (esi = ecx @0x41adbc, not rewritten before the calls
            // 0x41b056 / 0x41bf6a, and dereferenced at 0x41b04d / 0x41bf5d, so nonzero). sub_43cab5 never writes
            // [ebp-0xc] (its CDib locals end at [ebp-0xd]). The other caller (sub_43dd22 @0x43dd57) discards eax
            // (0x43dd5c: mov eax, esi). So the result is nonzero, and 1 reproduces the only test made on it.
            return 1;
          }
        }
      }
      // "Couldn't load bitmap"
      appendErrorLog(0x48d570, 0);
      dib3.destructDib();                                 // CDib dtor
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      // pops the sub_437280 arguments
      return 0;
    }

    // Original: sub_43ccd0 at 0x43ccd0
    // Draw. __thiscall: ecx = this (spilled [ebp-0xbc] @0x43ccdc), plain `ret` (0x43d52e).
    // Drains the comm object's pending items, blits the background, the hovered button, the animation, the
    // graph-mode tab and the text widget, then on the back buffer's DC draws the message log, the labels, the
    // y-axis min/max values and the per-player history graph lines.
    // Returns eax: 0 (no back buffer), this (a surface missing), the GetDC HRESULT, or the ReleaseDC result.
    // (PseudoC also emits a separate sub_43d879.c for the jump-table target 0x43d879 inside this function.)
    /** Drains network messages and draws background, button, animation, chat log and history graphs. */
    drawScreen() {
      const backBuffer = G.data_477994.getBackBuffer();
      let logY = 5;                                     // message log y
      let graphMin = 0;
      let graphMax = 0xa;
      let playerListY = 0;                                     // player list y
      // comm object, APP+0xe0
      const commObj = G.data_477994.getCommObject();
      // CAppStats, APP+0xe8b8
      const stats = G.data_477994.getStats();
      const msgKindRef = localRef(0);                         // out-param of sub_43c688
      if (commObj !== 0) {
        // [ebp-0x50] out-param, stack-uninitialised in the original but never read before the callee writes it:
        // APP+0xe0 is a CCUDPGameServerComm (vt 0x491780) or CCUDPGameCommunication (vt 0x48dee4) (CApp.md +0xe0),
        // whose +0x1c (sub_4657d0 / sub_458900) store [s0] (0x465837 / 0x458946) on every path returning 1 and return 0
        // without storing; [ebp-0x50] is read only after a nonzero return (je 0x43cd63 @0x43cd42 / jne @0x43cd61).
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
      // [ebp-0xb8] RECT: +0x0 left [ebp-0xb8], +0x4 top [ebp-0xb4], +0x8 right [ebp-0xb0], +0xc bottom [ebp-0xac]
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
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
      // pointer to animId (+0x18), local only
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
      // embedded CTextWidget slot 0: draw
      this.chatInput.draw();
      const msgLog = this.chatLog;
      msgLog.expireOldMessages();                                  // expire old messages
      // [ebp-0xa4] HDC: stack-uninitialised in the original, but every read is on the GetDC == 0 path (jne 0x43d528
      // @0x43d1ec returns otherwise), where IDirectDrawSurface::GetDC has stored the HDC (host-layer.md §4.4).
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
          // Each target pushes: push colour; push 0x3; push 0x2bc; push [ebp-0x84]; push 0x5; push edi;
          switch (tgt) {
            case 0x43d558:                                // table 0x48d5bc entry 2 ([ebp-0x48] == 4)
              drawShadowedTextAligned(hdcRef.get(), cur, 5, logY, 0x2bc, 3, 0);
              break;
            case 0x43d57d:                                // table 0x48d5bc entries 0, 1, 3 ([ebp-0x48] == 2, 3, 5)
              drawShadowedTextAligned(hdcRef.get(), cur, 5, logY, 0x2bc, 3, 1);
              break;
            case 0x43d5a2:                                // default (ja)
              drawShadowedTextAligned(hdcRef.get(), cur, 5, logY, 0x2bc, 3, 2);
              break;
            default:
              // Unreachable: the 4 dwords at 0x48d5bc in the EXE image are 0x43d57d, 0x43d57d, 0x43d558, 0x43d57d
              // (all handled above), and ebx > 3 takes the ja to 0x43d5a2 at 0x43d54f.
              throw new Error('sub_43ccd0: jump table 0x48d5bc target ' + tgt);
          }
          logY = (logY + 0x10) | 0;
          cur = msgLog.iterateMessages(msgKindRef, 0);
        } while (cur !== 0);
      }
      if (commObj !== 0) {
        // slots s6..s2 of sub_41a648, §7a
        const commLabel = G.data_4a0cc0.getString(6, 0);
        drawShadowedTextAligned(hdcRef.get(), commLabel, 5, 0x23f, 0x5b, 3, 2);
      }
      // slots s6..s2 of sub_41a648, §7a
      // APP+0xd88c char buffer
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
        // pointer to graphMode (+0x78), local only
        do {
          value = 0;
          if ((stats.getCounter(1) | 0) > value) {
            do {
              // switch 0 / 1 / 2 (else 0x43d6c0)
              const scanMode = this.graphMode;
              // Each case: push ebx; push edi; ecx = esi; call sub_43de10/40/70 (s0 = row edi, s1 = column ebx)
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
      // [ebp-0x98] char[0x14] (up to [ebp-0x84]); fully written by sprintf before each use
      const numBuf = new Int8Array(0x14);
      // (caller-cleanup; popped by `add esp, 0x18` @0x43d3c6 together with the next sprintf)
      sprintf(numBuf, 0x48d585, graphMin);
      drawShadowedTextAligned(hdcRef.get(), numBuf, 0xee, 0x1c2, 0x50, 0xc8, 2);
      sprintf(numBuf, 0x48d585, graphMax);
      drawShadowedTextAligned(hdcRef.get(), numBuf, 0xee, 0xb4, 0x50, 0xc8, 2);
      let pen = CreatePen(0, 0, 0x2848c7b);
      let oldPen = SelectObject(hdcRef.get(), pen);
      MoveToEx(hdcRef.get(), 0xf1, 0xb9, 0);
      LineTo(hdcRef.get(), 0xf1, 0x1d1);
      const st_max = fromInt32(graphMax);
      const maxD = toDouble(st_max);                    // [ebp-0x5c] double max
      const st_min = fromInt32(graphMin);
      const minD = toDouble(st_min);                    // [ebp-0x64] double min
      const rangeD = toDouble(sub(st_max, st_min));       // [ebp-0x6c] double range (max - min)
      // [ebp-0x74] double, stack-uninitialised in the original but never read before a write: the read at 0x43d459
      // follows the fst at 0x43d43f; the read at 0x43d93a follows the store selected by this+0x78 (0x43d905 / 0x43d929 /
      // 0x43d937), and this+0x78 is always 0, 1 or 2 (written only at 0x43c87b = 0 and 0x43dc41..0x43dc94 = 0/1/2;
      // UIObjectsSmall.md CGameEndScreen +0x78); the reads at 0x43db04 / 0x43db1b follow the fst at 0x43da5e / 0x43daaa / 0x43daeb.
      let lineY = 0;
      // pops both sprintf calls
      if (graphMin < 0 && graphMax > 0) {
        // slots s6..s4 of sub_41a648, §7a
        //                     → 457.0 - (-min * 280.0) / (max - min)
        const st_0 = sub(fromDouble(ro_f64(0x48d58c)),
          div(mul(neg(fromDouble(minD)), fromDouble(ro_f64(0x48d594))), sub(fromDouble(maxD), fromDouble(minD))));
        const zeroLabelY = crtFtol(st_0);                  // ST0 → int32, chop
        drawShadowedTextAligned(hdcRef.get(), 0x48d589, 0xee, zeroLabelY, 0x50, 0xc8, 2);
        // lpPoint of MoveToEx
        //                     → 465.0 - (-min * 280.0) / (max - min)
        const st_1 = sub(fromDouble(ro_f64(0x48d59c)),
          div(mul(neg(fromDouble(minD)), fromDouble(ro_f64(0x48d594))), sub(fromDouble(maxD), fromDouble(minD))));
        lineY = toDouble(st_1);
        const zeroLineY = crtFtol(st_1);                  // pops the unrounded ST0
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
        // pointer to graphMode (+0x78), local only
        const incomeRefY = toDouble(sub(fromDouble(ro_f64(0x48d59c)),
          div(mul(sub(fromDouble(ro_f64(0x48d5a4)), fromDouble(minD)), fromDouble(ro_f64(0x48d594))), fromDouble(rangeD))));
        // pointer to graphMaxValue (+0x7c), local only
        const unitRefY = toDouble(sub(fromDouble(ro_f64(0x48d59c)),
          div(mul(sub(fromDouble(ro_f64(0x48d5ac)), fromDouble(minD)), fromDouble(ro_f64(0x48d594))), fromDouble(rangeD))));
        // = this + 0x78, local only
        // inc ecx → 0 if comm object NULL, else 1
        const hasComm = (commObj === 0) ? 0 : 1;          // CF = (ptr <u 1) = (ptr == NULL)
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
          // Each target: push colour; push 0x0; push [ebp-0x54]; call [0x401f20] CreatePen; mov [ebp-0xa0], eax
          if (!ugt(value, 0xa)) {
            const tgt = ro_u32(0x48d5cc + 4 * value);
            switch (tgt) {
              case 0x43d795: pen = CreatePen(penStyle, 0, 0x200ff00); break;  // 0x43d795..0x43d7a5 (entry 0)
              case 0x43d7b0: pen = CreatePen(penStyle, 0, 0x20000ff); break;  // 0x43d7b0..0x43d7c0 (entry 1)
              case 0x43d7cb: pen = CreatePen(penStyle, 0, 0x2ff0000); break;  // 0x43d7cb..0x43d7db (entry 2)
              case 0x43d7e6: pen = CreatePen(penStyle, 0, 0x200ffff); break;  // 0x43d7e6..0x43d7f6 (entry 3)
              case 0x43d801: pen = CreatePen(penStyle, 0, 0x2ff00ff); break;  // 0x43d801..0x43d811 (entry 4)
              case 0x43d819: pen = CreatePen(penStyle, 0, 0x2ffff00); break;  // 0x43d819..0x43d829 (entry 5)
              case 0x43d831: pen = CreatePen(penStyle, 0, 0x2800000); break;  // 0x43d831..0x43d841 (entry 7)
              case 0x43d849: pen = CreatePen(penStyle, 0, 0x2008080); break;  // 0x43d849..0x43d859 (entry 8)
              case 0x43d861: pen = CreatePen(penStyle, 0, 0x2808000); break;  // 0x43d861..0x43d871 (entry 9)
              case 0x43d879: pen = CreatePen(penStyle, 0, 0x2000080); break;  // 0x43d879..0x43d889 (entries 6, 10)
              default:
                // Unreachable: the 11 dwords at 0x48d5cc in the EXE image are 0x43d795, 0x43d7b0, 0x43d7cb, 0x43d7e6,
                // 0x43d801, 0x43d819, 0x43d879, 0x43d831, 0x43d849, 0x43d861, 0x43d879 (all handled above).
                throw new Error('sub_43ccd0: jump table 0x48d5cc target ' + tgt);
            }
          }
          // slots s6..s2 of sub_41a648, §7a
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
              // switch 0 / 1 / 2 (else 0x43db33)
              const plotMode = this.graphMode;
              if (plotMode === 0 || plotMode === 1 || plotMode === 2) {
                //   fstp tbyte [ebp-0x14]; call sub_43de10 / sub_43de40 / sub_43de70 (s0 = row edi, s1 = column ebx)
                const baseY = fromDouble(ro_f64(0x48d59c));  // [ebp-0x14] tbyte: kept as the X87 object
                let sampleVal;                               // [ebp-0xc4]: mov [ebp-0xc4], eax
                if (plotMode === 0) {
                  sampleVal = stats.getIncomeSample(cur, value);
                } else if (plotMode === 1) {
                  sampleVal = stats.getCashSample(cur, value);
                } else {
                  sampleVal = stats.getUnitCountSample(cur, value);
                }
                // fld tbyte [ebp-0x14]; fsubrp st(1), st → 465.0 - (v - min) * 280.0 / range
                const st_2 = sub(baseY,
                  div(mul(sub(fromInt32(sampleVal), fromDouble(minD)), fromDouble(ro_f64(0x48d594))), fromDouble(rangeD)));
                lineY = toDouble(st_2);
                // fcomp [0x48d5b4] (185.0) on the unrounded ST0; fnstsw ax; sahf; jae 0x43db04; jp 0x43db04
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
              // slots s6..s2, §7a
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
    // Click. __thiscall: ecx = this (esi @0x43db59), two stack slots s0 = x, s1 = y (each read as a word; ret 8).
    // On the button (table 0x48d4a4, compared with movzx + signed jl/jg): plays sound 0, blits the pressed
    // button, sleeps 250 ms and returns 1. Otherwise, inside the tab strip (0x90 < y < 0xaa, unsigned word
    // compares) switches the graph mode +0x78 by x and plays sound 0 when it changed; returns 0.
    /** Presses the exit button (returns 1) or switches the graph mode tab under the point (returns 0). */
    handleClick(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);                               // edx is preserved by sub_407800
      const primarySurf = G.data_477994.getPrimarySurface();
      const oldMode = this.graphMode;
      //                     movzx ecx, dx; cmp ecx, [0x48d4a8]; jl; cmp ecx, [0x48d4b0]; jg → 0x43dc07 (signed)
      if (clickX >= ro_i32(0x48d4a4) && clickX <= ro_i32(0x48d4ac) && clickY >= ro_i32(0x48d4a8) && clickY <= ro_i32(0x48d4b0)) {
        G.data_477994.playSound(0, 0);
        // [ebp-0x14] RECT: +0x0 left [ebp-0x14], +0x4 top [ebp-0x10], +0x8 right [ebp-0xc], +0xc bottom [ebp-0x8]
        const srcRect = zeroInit({}, 'W32_RECT');          // stack-local SDK struct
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
      // switch 0 / 1 / 2 (else 0x43dc9b)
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
    // Hover. __thiscall: ecx = this (spilled [ebp-0x4] @0x43dcc5), two stack slots s0 = x, s1 = y (each read as a
    // word with movzx; compares against the int32 table 0x48d4a4 are signed jl/jg; ret 8 @0x43dd1f).
    // Sets +0x10 to 0 over the button, else -1; plays sound 9 when entering the button. Returns this.
    // The `push eax` @0x43dcc3 only reserves the local [ebp-0x4]; eax is not a param.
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
    // __thiscall: ecx = this (@0x43ca1b), one stack slot s0 (ret 4 @0x43cab2). The `push eax` @0x43ca17 only reserves
    // the local [ebp-0x4]. When s0 == 0, the text box holds non-empty text and a comm object exists, builds a CPacket
    // (new(0x10c) + sub_442b70, filled by sub_442ec6 with the player name and the text) and sends it through comm
    // vt+0x28; if the send returns 0 the packet is deleted (vt+0x0 with 1). Always clears the text box to "".
    // Returns sub_406960's eax.
    /** Unless cancelled, sends the non-empty chat box text as a packet; always clears the box. */
    submitChatText(cancel: any) {
      const commObj = G.data_477994.getCommObject();
      if (cancel === 0) {
        const input = this.chatInput;
        // text buffer read through cbyte, §12b
        if (cbyte(input.getText(), 0) !== 0) {
          if (commObj !== 0) {
            let packet = new CPacket().initPacket(); // CPacket ctor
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
      // empty string, _globals.md l.1423
      return this.chatInput.setText(0x48d504);
    }

    // Original: sub_43ccb0 at 0x43ccb0
    // Add a message to the log. __thiscall: ecx = this (spilled @0x43ccb4), two stack slots (ret 8 @0x43cccd).
    // The `push eax` @0x43ccb3 only reserves the local [ebp-0x4]. Forwards to CMsgLog sub_43c563 with s2 = 4.
    // Returns sub_43c563's eax.
    /** Appends a kind-4 (chat) message to the screen's message log. */
    addChatMessage(text: any, location: any) {
      return this.chatLog.addMessage(text, location, 4);
    }

    // Original: sub_43dd22 at 0x43dd22
    // Restore. __thiscall: ecx = this (ebx @0x43dd27), plain `ret` (0x43dd61). Calls IDirectDrawSurface::Restore
    // (vtable +0x6c) on the three surfaces in order; if all return DD_OK (0), reloads the surfaces via sub_43cab5.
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

const DDERR_SURFACELOST = 0x887601c2 | 0;            // sub_43ccd0 0x43cdd6: cmp ebx, 0x887601c2
const DDERR_WASSTILLDRAWING = 0x8876021c | 0;        // sub_43ccd0 0x43d52f: cmp ebx, 0x8876021c

