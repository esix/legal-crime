// CInfoWindow — no vtable, no base, size 0x6c4 (UIObjectsBig.md §CInfoWindow; _layouts.json "CInfoWindow").
// Fields: +0x0 ptr IDirectDrawSurface (Pics\InfoWin.bmp), +0x4 int32 button layout (1 = OK, 2 = two buttons),
// +0x8 char[0x100] title, +0x108 char[10][0x51] body lines, +0x6bc int32 hovered button, +0x6c0 int32 tip index.
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`.
// The TIPTEXT table G.data_4e341c is char*[21][18] (_globals.md 0x4e341c); row r, column j is
// G.data_4e341c[r][j], i.e. C address 0x4e341c + r*0x48 + j*4.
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
    // ctor. __thiscall: ecx = this (edi @0x447a47), s0 = title char* ([ebp+0x8]), s1 = mode ([ebp+0xc]); ret 8.
    // Returns this.
    /** Constructor: sets title and button layout, clears body lines, no tip; returns this. */
    initInfoWindow(title: number, buttonMode: number): any {
      this.surface = 0;
      this.buttonMode = buttonMode | 0;
      this.hoveredButton = 0;
      // add esp, 8 @0x447a77
      // UNVERIFIED: original can overflow title (+0x8) (char[0x100]) here (unbounded strcpy; X8)
      strcpy(this.title, title);
      //   do { byte [ebx] = 0; ebx += 0x51; } while (esi > ebx)  (unsigned ja) → lines 0..9, byte 0 of each
      let lineIdx = 0;                                        // line index k: ebx = edi + 0x108 + k*0x51
      do {
        this.bodyLines[lineIdx][0] = 0;
        lineIdx = lineIdx + 1;
      } while (0x432 > 0x108 + lineIdx * 0x51);
      this.tipIndex = -1;
      return this;
    }

    // Original: sub_447a97 at 0x447a97
    // ctor with tip. __thiscall: ecx = this (spilled [ebp-0x1018] @0x447aa7), s0 = title char* ([ebp+0x8]),
    // s1 = mode ([ebp+0xc]), s2 = tip index ([ebp+0x10]); ret 0xc. Returns this.
    // Does NOT clear the +0x108 line buffers (UIObjectsBig.md quirk). On first use (int16 guard G.data_48dd4c) it
    // builds the TIPTEXT table G.data_4e341c: 21 rows (keys from the read-only char* table 0x48dcf4..0x48dd48),
    // 18 heap 0x100-byte lines per row, parsed from the "TIPTEXT" section by sub_468006; empty lines are freed and
    // set to NULL.
    /** Constructor with tip index; builds the shared TIPTEXT table on first use; returns this. */
    initTipWindow(title: number, buttonMode: number, tipIndex: number): any {
      crtChkstk();
      this.surface = 0;
      this.buttonMode = buttonMode | 0;
      this.hoveredButton = 0;
      // add esp, 8 @0x447ae2
      // UNVERIFIED: original can overflow title (+0x8) (char[0x100]) here (unbounded strcpy; X8)
      strcpy(this.title, title);
      this.tipIndex = tipIndex | 0;
      if (G.data_48dd4c === 0) {
        // [ebp-0x1014]: char[0x1000] stack buffer (only byte 0 is written before sub_468006 fills it).
        // UNVERIFIED: the bytes past what sub_468006 writes are stack garbage in the original; zero here.
        const sectionBuf = new Int8Array(0x1000);
        let rowOff = 0;                                   // row pointer; here: row byte offset
        let rowBase = 0;                                      // row byte offset r*0x48
        let keyPtr = 0x48dcf4;                             // key char* table, read-only
        do {
          let pos = 0;
          do {
            const lineBuf = new Uint8Array(0x100);          // operator new(0x100) @0x447b0a: raw buffer
            G.data_4e341c[(rowBase + pos) / 0x48 | 0][((rowBase + pos) % 0x48) >> 2] = lineBuf;
            lineBuf[0] = 0;
            pos = (pos + 4) | 0;
          } while (ult(pos, 0x48));
          sectionBuf[0] = 0;
          //                     call sub_468006; add esp, 0x10 @0x447b5b
          readEpisodeSection(0x48dd4e, ro_u32(keyPtr), sectionBuf, 0x1000);
          pos = 0;
          let cellOff = rowOff;
          const rowEnd = rowOff + 0x48;
          do {
            // add esp, 8 @0x447b72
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
    // Cleanup. __thiscall: ecx = this (ebx @0x447bf8), plain `ret`. Releases the surface at +0x0 and zeroes it.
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
    // __thiscall: ecx = this (spilled [ebp-0x4] @0x447c14), s0 = one stack slot never read (ret 4 @0x447c33).
    // Loads the bitmap (sub_447c36) and returns 1 on success, 0 on failure.
    /** Loads the window bitmap; returns 1 on success, 0 on failure. */
    openInfoWindow(unused1: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      let loaded = this.loadWindowBitmap();
      // inc eax  → CF = (eax == 0)
      loaded = (loaded === 0) ? 0 : 1;
      return loaded;
    }

    // Original: sub_447c36 at 0x447c36
    // Load Pics\InfoWin.bmp. __thiscall: ecx = this (spilled [ebp-0xc] @0x447c3c), plain `ret`. Returns 1 / 0.
    /** Loads Pics\InfoWin.bmp into a surface with a colour key; returns 1 or 0. */
    loadWindowBitmap() {
      const dib = new CDib();                 // [ebp-0x8] stack CDib (decision X2 for stack-local structs)
      dib.initDib();                                  // CDib ctor
      // "Pics\InfoWin.bmp", _globals.md
      //                     call sub_407820; push eax; call sub_407830; add esp, 0x10 @0x447c61
      // The caller pushes 4 slots (_abi.json sub_407830 params s0..s3, §7a).
      const directDraw = G.data_477994.getDirectDraw();
      const surf = ddLoadBitmap(directDraw, 0x48dd56, 0, 0);
      this.surface = surf;
      if (surf === 0) {
        // "Couldn't load bitmap Pics\InfoWin.bmp", _globals.md
        appendErrorLog(0x48dd67, 0);
        dib.destructDib();                                // CDib dtor
        return 0;
      }
      ddSetColorKey(this.surface, -1);
      dib.destructDib();                                  // CDib dtor
      return 1;
    }

    // Original: sub_447cb0 at 0x447cb0
    // Draw. __thiscall: ecx = this (esi @0x447cb9), plain `ret`.
    // Blits the window, the button strip (by +0x4) and the hovered button (by +0x6bc), then draws the title,
    // the button labels (string table section 7) and either the 10 body lines (+0x6c0 == -1) or the 17 tip lines
    // of TIPTEXT row +0x6c0.
    /** Draws the window, buttons, title and either the body lines or the selected tip text. */
    drawInfoWindow() {
      const backBuffer = G.data_477994.getBackBuffer();
      // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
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
          if (hr !== 0) break;                           // else fall to 0x447d27
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      const mode = this.buttonMode;
      if (mode === 1) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x12c;
        srcRect.field_0x8 = 0x190;
        srcRect.field_0xc = 0x154;
        // BltFast; result unused
        backBuffer.bltFast(0xc8, 0x19a, this.surface, srcRect, 0x10);
      } else if (mode === 2) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x154;
        srcRect.field_0x8 = 0x190;
        srcRect.field_0xc = 0x17c;
        // BltFast; result unused
        backBuffer.bltFast(0xc8, 0x19a, this.surface, srcRect, 0x10);
      }
      const hovered = this.hoveredButton;
      if (hovered === 1) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x17c;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x195;
        // BltFast; result unused
        backBuffer.bltFast(0x15e, 0x1a2, this.surface, srcRect, 0x10);
      } else if (hovered === 2) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x17c;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x195;
        // BltFast; result unused
        backBuffer.bltFast(0xfa, 0x1a2, this.surface, srcRect, 0x10);
      } else if (hovered === 3) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x17c;
        srcRect.field_0x8 = 0x64;
        srcRect.field_0xc = 0x195;
        // BltFast; result unused
        backBuffer.bltFast(0x1c2, 0x1a2, this.surface, srcRect, 0x10);
      }
      const hdcRef = localRef(0);                         // [ebp-0x14] HDC; UNVERIFIED: stack-uninitialised in original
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
        // line k at ebx = k*0x51
        let lineIdx = 0;                                    // line index k; C offset k*0x51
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
    // Click. __thiscall: ecx = this (spilled [ebp-0x4] @0x448014), s0 = x, s1 = y (each read as `mov r16, word`;
    // unsigned 16-bit compares jbe/jae/jb; ret 8). Returns 1 (OK / first button), 2 (second button) or 0.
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
    // Hover. __thiscall: ecx = this (edx @0x4480c7), s0 = x, s1 = y (each read as `mov r16, word`; unsigned 16-bit
    // compares; ret 8). Sets +0x6bc to the hovered button (0..3); plays sound 9 when it becomes a different
    // non-zero value. Returns eax: sub_41d670's result when the sound is played, else +0x6bc.
    /** Sets the hovered button (+0x6bc) from the mouse position, playing a sound when it changes. */
    updateHoveredButton(x: number, y: number) {
      const mx = uint16(x);
      const my = uint16(y);
      // local alias of hoveredButton (+0x6bc)
      const prevHover = this.hoveredButton;
      this.hoveredButton = 0;
      const mode = this.buttonMode;
      if (mode === 1) {
        // jae → 0x44815e
        if (mx > 0x15e && mx < 0x1c2 && my > 0x1a2 && my < 0x1bb) {
          this.hoveredButton = 1;
        }
      } else if (mode === 2) {
        // jae → 0x448138
        if (mx > 0xfa && mx < 0x15e && my > 0x1a2 && my < 0x1bb) {
          this.hoveredButton = 2;
        }
        // jae → 0x44815e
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
    // Set body line. __thiscall: ecx = this (spilled [ebp-0x4] @0x4481a9), s0 = line index (int32, signed jge),
    // s1 = text char*; ret 8. Returns eax: strcpy's dst when copied, else s0.
    /** Copies text into body line lineIndex if it is below 10. */
    setBodyLine(lineIndex: number, text: any) {
      const lineIdx = lineIndex | 0;
      if (lineIdx < 10) {
        //                     add esp, 8 @0x4481c8
        // UNVERIFIED: a negative line index writes before bodyLines (+0x108) in the original (only `>= 10` is rejected);
        // not representable (JS array index -> undefined).
        // UNVERIFIED: original can overflow the 0x51-byte line here (unbounded strcpy; X8)
        return strcpy(this.bodyLines[lineIdx], text);
      }
      return lineIdx;
    }

    // Original: sub_448183 at 0x448183
    // Restore surface. __thiscall: ecx = this (ebx @0x448188), plain `ret`. No NULL check on +0x0.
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
    // __thiscall, ret 8: ecx = this ([ebp-4]), s0 = src char* ([ebp+8]), s1 = int32 ([ebp+0xc]).
    // No direct call site (Q10 ecx param). Offsets +0x4 (i32) and +0x8 (char[256]) match the CInfoWindow layout
    // (_layouts.json, UIObjectsBig.md:498-499) but _owners_final.json lists this function as "free".
    // Returns eax of strcpy (sub_469210 returns its dst = ecx + 8).
    /** Stores an int at +0x4 and copies a string into +0x8 of an info-window record. */
    setTitleAndButtonMode(text: any, value: any) {
        this.buttonMode = value | 0;
        // UNVERIFIED: original can overflow field_0x8 (char[256]) here (unbounded strcpy; X8)
        return strcpy(this.title, text);
    }
}

