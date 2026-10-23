// Modal message box drawn from Pics\InfoWin.bmp: a title, up to 10 body lines or one of the TIPTEXT tips, and
// an OK button (buttonMode 1) or two buttons (buttonMode 2).
// The shared TIPTEXT table G.data_4e341c is char*[21][18]; row r, column j is G.data_4e341c[r][j]
// (byte offset r*0x48 + j*4 in the original).
// Original: size 0x6c4, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, localRef, uge, ugt, uint16, ult } from "../runtime/mem.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CDib } from "./classes.ts";
import { crtChkstk, crtOperatorDelete, strcpy } from "./crt.js";
import { readEpisodeSection } from "./episode.js";
import { copyLine, drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { IDirectDraw } from "../host/comtypes.ts";

// CInfoWindow has no vtable; its member functions are methods of this class (create one with new CInfoWindow()).
export class CInfoWindow {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_447a41 at 0x447a41
    /** Constructor: sets title and button layout, clears body lines, no tip; returns this. */
    initInfoWindow(title: number, buttonMode: number): any {
      this.surface = 0;
      this.buttonMode = buttonMode | 0;
      this.hoveredButton = 0;
      // UNVERIFIED: original can overflow title (char[0x100]) here (unbounded strcpy)
      strcpy(this.title, title);
      // clears byte 0 of lines 0..9 (each line is 0x51 bytes)
      let lineIdx = 0;
      do {
        this.bodyLines[lineIdx][0] = 0;
        lineIdx = lineIdx + 1;
      } while (0x432 > 0x108 + lineIdx * 0x51);
      this.tipIndex = -1;
      return this;
    }

    // Original: sub_447a97 at 0x447a97
    // Unlike initInfoWindow, the original does not clear the body lines here. On first use (guard G.data_48dd4c)
    // it builds the TIPTEXT table G.data_4e341c: 21 rows (keys from the read-only char* table 0x48dcf4..0x48dd48),
    // 18 heap 0x100-byte lines per row, parsed from the "TIPTEXT" episode section; empty lines are freed and set
    // to NULL.
    /** Constructor with tip index; builds the shared TIPTEXT table on first use; returns this. */
    initTipWindow(title: number, buttonMode: number, tipIndex: number): any {
      crtChkstk();
      this.surface = 0;
      this.buttonMode = buttonMode | 0;
      this.hoveredButton = 0;
      // UNVERIFIED: original can overflow title (char[0x100]) here (unbounded strcpy)
      strcpy(this.title, title);
      this.tipIndex = tipIndex | 0;
      if (G.data_48dd4c === 0) {
        // Only byte 0 is written before readEpisodeSection fills it.
        // UNVERIFIED: the bytes past what readEpisodeSection writes are stack garbage in the original; zero here.
        const sectionBuf = new Int8Array(0x1000);
        let rowOff = 0;                                   // row byte offset
        let rowBase = 0;                                      // row byte offset r*0x48
        let keyPtr = 0x48dcf4;                             // key char* table, read-only
        do {
          let pos = 0;
          do {
            const lineBuf = new Uint8Array(0x100);          // operator new(0x100): raw buffer
            G.data_4e341c[(rowBase + pos) / 0x48 | 0][((rowBase + pos) % 0x48) >> 2] = lineBuf;
            lineBuf[0] = 0;
            pos = (pos + 4) | 0;
          } while (ult(pos, 0x48));
          sectionBuf[0] = 0;
          readEpisodeSection(0x48dd4e, ro_u32(keyPtr), sectionBuf, 0x1000);
          pos = 0;
          let cellOff = rowOff;
          const rowEnd = rowOff + 0x48;
          do {
            const copied = copyLine(G.data_4e341c[cellOff / 0x48 | 0][(cellOff % 0x48) >> 2], cadd(sectionBuf, pos));
            pos = (pos + copied) | 0;
            if (cbyte(sectionBuf, pos) === 0xa) {
              pos = (pos + 1) | 0;
            }
            cellOff = cellOff + 4;
          } while (ugt(rowEnd, cellOff));
          pos = 0;
          do {
            const cell = G.data_4e341c[(rowBase + pos) / 0x48 | 0][((rowBase + pos) % 0x48) >> 2];
            if (cbyte(cell, 0) === 0) {
              const freeOff = pos + rowOff;
              crtOperatorDelete(G.data_4e341c[freeOff / 0x48 | 0][(freeOff % 0x48) >> 2]);
              G.data_4e341c[freeOff / 0x48 | 0][(freeOff % 0x48) >> 2] = 0;
            }
            pos = (pos + 4) | 0;
          } while (ult(pos, 0x48));
          rowOff = rowOff + 0x48;
          rowBase = rowBase + 0x48;
          keyPtr = keyPtr + 4;
        } while (ult(keyPtr, 0x48dd48));
        G.data_48dd4c = 1;
      }
      return this;
    }

    // Original: sub_447bf4 at 0x447bf4
    /** Releases the window's bitmap surface and clears it. */
    releaseSurface() {
      let res = this.surface;
      if (res !== 0) {
        res = res.release();
        this.surface = 0;
      }
      return res;
    }

    // Original: sub_447c10 at 0x447c10
    // The argument is not used.
    /** Loads the window bitmap; returns 1 on success, 0 on failure. */
    openInfoWindow(unused1: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      let loaded = this.loadWindowBitmap();
      loaded = (loaded === 0) ? 0 : 1;
      return loaded;
    }

    // Original: sub_447c36 at 0x447c36
    /** Loads Pics\InfoWin.bmp into a surface with a colour key; returns 1 or 0. */
    loadWindowBitmap() {
      const dib = new CDib();                 // unused local CDib
      dib.initDib();
      // "Pics\InfoWin.bmp"
      const directDraw = G.data_477994.getDirectDraw();
      const surf = ddLoadBitmap(directDraw, 0x48dd56, 0, 0);
      this.surface = surf;
      if (surf === 0) {
        // "Couldn't load bitmap Pics\InfoWin.bmp"
        appendErrorLog(0x48dd67, 0);
        dib.destructDib();
        return 0;
      }
      ddSetColorKey(this.surface, -1);
      dib.destructDib();
      return 1;
    }

    // Original: sub_447cb0 at 0x447cb0
    // Blits the window, the button strip (by buttonMode) and the hovered button, then draws the title, the
    // button labels (string table section 7) and either the 10 body lines (tipIndex == -1) or the 17 tip lines
    // of TIPTEXT row tipIndex.
    /** Draws the window, buttons, title and either the body lines or the selected tip text. */
    drawInfoWindow() {
      const backBuffer = G.data_477994.getBackBuffer();
      // RECT: field_0x0 left, field_0x4 top, field_0x8 right, field_0xc bottom
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x190;
      srcRect.field_0xc = 0x12c;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;
      }
      let hr;
      for (;;) {
        hr = backBuffer.bltFast(0xc8, 0x96, this.surface, srcRect, 0);
        if (hr === 0) break;
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();
          if (hr !== 0) break;
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      const mode = this.buttonMode;
      if (mode === 1) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x12c;
        srcRect.field_0x8 = 0x190;
        srcRect.field_0xc = 0x154;
        // result unused
        backBuffer.bltFast(0xc8, 0x19a, this.surface, srcRect, 0x10);
      } else if (mode === 2) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x154;
        srcRect.field_0x8 = 0x190;
        srcRect.field_0xc = 0x17c;
        // result unused
        backBuffer.bltFast(0xc8, 0x19a, this.surface, srcRect, 0x10);
      }
      const hovered = this.hoveredButton;
      if (hovered === 1) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x17c;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x195;
        // result unused
        backBuffer.bltFast(0x15e, 0x1a2, this.surface, srcRect, 0x10);
      } else if (hovered === 2) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x17c;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x195;
        // result unused
        backBuffer.bltFast(0xfa, 0x1a2, this.surface, srcRect, 0x10);
      } else if (hovered === 3) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x17c;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x195;
        // result unused
        backBuffer.bltFast(0x1c2, 0x1a2, this.surface, srcRect, 0x10);
      }
      const hdcRef = localRef(0);                         // HDC; UNVERIFIED: uninitialised in the original
      const dcResult = backBuffer.getDC(hdcRef);
      if (dcResult !== 0) {
        return dcResult;
      }
      drawShadowedTextAligned(hdcRef.get(), this.title, 0xcd, 0x98, 0x122, 2, 2);
      if (this.buttonMode === 1) {
        const okLabel = G.data_4a0cc0.getString(7, 0);
        drawShadowedTextAligned(hdcRef.get(), okLabel, 0x17c, 0x1a2, 0x28, 2, 2);
      }
      if (this.buttonMode === 2) {
        const leftLabel = G.data_4a0cc0.getString(7, 1);
        drawShadowedTextAligned(hdcRef.get(), leftLabel, 0x118, 0x1a6, 0x28, 1, 2);
        const rightLabel = G.data_4a0cc0.getString(7, 2);
        drawShadowedTextAligned(hdcRef.get(), rightLabel, 0x1d1, 0x1a6, 0x46, 1, 2);
      }
      if (this.tipIndex === -1) {
        let lineIdx = 0;                                    // each line is 0x51 bytes
        let lineY = 0xb4;
        for (;;) {
          if (this.bodyLines[lineIdx][0] !== 0) {
            drawShadowedTextAligned(hdcRef.get(), this.bodyLines[lineIdx], 0xd2, lineY, 0x17c, 3, 0);
          }
          lineIdx = lineIdx + 1;
          lineY = (lineY + 0xf) | 0;
          if (uge(lineIdx * 0x51, 0x32a)) break;
        }
      } else {
        let colOff = 0;                                    // column byte offset j*4
        let tipY = 0xb4;
        do {
          // UNVERIFIED: a tip index outside 0..20 reads outside the TIPTEXT table in the original (no range check).
          const tipLine = G.data_4e341c[this.tipIndex][colOff >> 2];
          if (tipLine !== 0) {
            const tipText = G.data_4e341c[this.tipIndex][colOff >> 2];
            if (cbyte(tipText, 0) !== 0) {
              drawShadowedTextAligned(hdcRef.get(), tipLine, 0xd2, tipY, 0x17c, 3, 0);
            }
          }
          colOff = (colOff + 4) | 0;
          tipY = (tipY + 0xf) | 0;
        } while (ult(colOff, 0x44));
      }
      return backBuffer.releaseDC(hdcRef.get());
    }

    // Original: sub_448010 at 0x448010
    // x and y are compared as unsigned 16-bit values. Returns 1 (OK / first button), 2 (second button) or 0.
    // Plays sound 0 on a hit.
    /** Hit-tests the buttons for a click, plays click sound; returns 1, 2 or 0. */
    handleClick(x: number, y: number) {
      const mx = uint16(x);
      const my = uint16(y);
      const mode = this.buttonMode;
      if (mode === 1) {
        if (mx > 0x15e && mx < 0x1c2 && my > 0x1a2 && my < 0x1bb) {
          G.data_477994.playSound(0, 0);
          return 1;
        }
        return 0;
      }
      if (mode === 2) {
        if (mx > 0xfa && mx < 0x15e && my > 0x1a2 && my < 0x1bb) {
          G.data_477994.playSound(0, 0);
          return 1;
        }
        if (mx > 0x1c2 && mx < 0x226 && my > 0x1a2 && my < 0x1bb) {
          G.data_477994.playSound(0, 0);
          return 2;
        }
        return 0;
      }
      return 0;
    }

    // Original: sub_4480c1 at 0x4480c1
    // x and y are compared as unsigned 16-bit values. Sets hoveredButton (0..3); plays sound 9 when it becomes a
    // different non-zero value. Returns playSound's result when the sound is played, else hoveredButton.
    /** Sets the hovered button from the mouse position, playing a sound when it changes. */
    updateHoveredButton(x: number, y: number) {
      const mx = uint16(x);
      const my = uint16(y);
      const prevHover = this.hoveredButton;
      this.hoveredButton = 0;
      const mode = this.buttonMode;
      if (mode === 1) {
        if (mx > 0x15e && mx < 0x1c2 && my > 0x1a2 && my < 0x1bb) {
          this.hoveredButton = 1;
        }
      } else if (mode === 2) {
        if (mx > 0xfa && mx < 0x15e && my > 0x1a2 && my < 0x1bb) {
          this.hoveredButton = 2;
        }
        if (mx > 0x1c2 && mx < 0x226 && my > 0x1a2 && my < 0x1bb) {
          this.hoveredButton = 3;
        }
      }
      const hover = this.hoveredButton;
      if (hover > 0 && hover !== prevHover) {
        return G.data_477994.playSound(9, 0);
      }
      return hover;
    }

    // Original: sub_4481a5 at 0x4481a5
    // lineIndex is compared signed. Returns strcpy's result when copied, else lineIndex.
    /** Copies text into body line lineIndex if it is below 10. */
    setBodyLine(lineIndex: number, text: any) {
      const lineIdx = lineIndex | 0;
      if (lineIdx < 10) {
        // UNVERIFIED: a negative line index writes before bodyLines in the original (only `>= 10` is rejected);
        // not representable (JS array index -> undefined).
        // UNVERIFIED: original can overflow the 0x51-byte line here (unbounded strcpy)
        return strcpy(this.bodyLines[lineIdx], text);
      }
      return lineIdx;
    }

    // Original: sub_448183 at 0x448183
    // No null check on the surface.
    /** Restores the window surface and reloads its bitmap on success. */
    restoreSurface() {
      const surf = this.surface;
      const hr = surf.restore();
      if (hr === 0) {
        this.loadWindowBitmap();
      }
      return hr;
    }

    // Original: sub_4481d1 at 0x4481d1
    // No direct call site. The fields it writes match CInfoWindow's layout, so it is placed here. Returns strcpy's
    // result (the title buffer).
    /** Sets the button mode and copies a string into the title. */
    setTitleAndButtonMode(text: any, value: any) {
        this.buttonMode = value | 0;
        // UNVERIFIED: original can overflow title (char[256]) here (unbounded strcpy)
        return strcpy(this.title, text);
    }
}

