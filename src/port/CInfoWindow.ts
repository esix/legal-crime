// Modal message box drawn from Pics\InfoWin.bmp: a title, up to 10 body lines or one of the TIPTEXT tips, and
// an OK button (buttonMode 1) or two buttons (buttonMode 2).
// The shared TIPTEXT table G.infoTipLines is char*[21][18]; row r, column j is G.infoTipLines[r][j]
// (byte offset r*0x48 + j*4 in the original).
// Original: size 0x6c4, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { uge, uint16, ult } from "../runtime/mem.ts";
import { cString, crtChkstk } from "./crt.ts";
import { readEpisodeSection } from "./episode.ts";
import { drawShadowedTextAligned, textLines } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { Rect } from "./classes.ts";
import { ALIGNED_TEXT_COLOR, FONT } from "./textStyle.ts";
// </imports>
import type { Surface } from "../host/display.ts";
import type { CText } from "../host/draw.ts";

// char* addresses of the file names "episode\\ep1.epi" .. "episode\\ep21.epi" whose TIPTEXT sections fill the
// tip table (one row per file). Table at 0x48dcf4.
const EPISODE_FILE_NAME_PTRS = [
  "episode\\ep1.epi", "episode\\ep2.epi", "episode\\ep3.epi", "episode\\ep4.epi", "episode\\ep5.epi", "episode\\ep6.epi", "episode\\ep7.epi", "episode\\ep8.epi", "episode\\ep9.epi", "episode\\ep10.epi", "episode\\ep11.epi",
  "episode\\ep12.epi", "episode\\ep13.epi", "episode\\ep14.epi", "episode\\ep15.epi", "episode\\ep16.epi", "episode\\ep17.epi", "episode\\ep18.epi", "episode\\ep19.epi", "episode\\ep20.epi", "episode\\ep21.epi",
];

// CInfoWindow has no vtable; its member functions are methods of this class (create one with new CInfoWindow()).
export class CInfoWindow {
    // Fields in layout order (runtime/layouts.ts "CInfoWindow").
    declare surface: Surface | 0;
    declare buttonMode: number;
    declare title: string;
    declare bodyLines: string[];
    declare hoveredButton: number;
    declare tipIndex: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_447a41 at 0x447a41
    /** Constructor: sets title and button layout, clears body lines, no tip; returns this. */
    initInfoWindow(title: CText | 0, buttonMode: number): this {
      this.surface = 0;
      this.buttonMode = buttonMode | 0;
      this.hoveredButton = 0;
      this.title = cString(title);
      this.bodyLines.fill("");
      this.tipIndex = -1;
      return this;
    }

    // Original: sub_447a97 at 0x447a97
    // Unlike initInfoWindow, the original does not clear the body lines here. On first use (guard G.tipTableLoaded)
    // it builds the TIPTEXT table G.infoTipLines: 21 rows (keys from the read-only char* table 0x48dcf4..0x48dd48),
    // 18 heap 0x100-byte lines per row, parsed from the "TIPTEXT" episode section; empty lines are freed and set
    // to NULL.
    /** Constructor with tip index; builds the shared TIPTEXT table on first use; returns this. */
    initTipWindow(title: CText | 0, buttonMode: number, tipIndex: number): this {
      crtChkstk();
      this.surface = 0;
      this.buttonMode = buttonMode | 0;
      this.hoveredButton = 0;
      this.title = cString(title);
      this.tipIndex = tipIndex | 0;
      if (G.tipTableLoaded === 0) {
        // 18 lines per file; an empty line is 0 (the original frees it)
        EPISODE_FILE_NAME_PTRS.forEach((fileName, row) => {
          const lines = textLines(readEpisodeSection("TIPTEXT", fileName, 0x1000), 18);
          G.infoTipLines[row] = lines.map((line) => line || 0);
        });
        G.tipTableLoaded = 1;
      }
      return this;
    }

    // Original: sub_447bf4 at 0x447bf4
    /** Clears the window's bitmap surface field. */
    releaseSurface() {
      this.surface = 0;
      return 0;
    }

    // Original: sub_447c10 at 0x447c10
    /** Loads the window bitmap; returns 1 on success, 0 on failure. */
    openInfoWindow() {
      let loaded = this.loadWindowBitmap();
      loaded = (loaded === 0) ? 0 : 1;
      return loaded;
    }

    // Original: sub_447c36 at 0x447c36
    /** Loads Pics\InfoWin.bmp into a surface; returns 1 or 0. */
    loadWindowBitmap() {
      // "Pics\InfoWin.bmp"
      const surf = loadPictureSurface("Pics\\InfoWin.bmp");
      this.surface = surf;
      if (surf === 0) {
        // "Couldn't load bitmap Pics\InfoWin.bmp"
        appendErrorLog("Couldn't load bitmap Pics\\InfoWin.bmp", 0);
        return 0;
      }
      return 1;
    }

    // Original: sub_447cb0 at 0x447cb0
    // Blits the window, the button strip (by buttonMode) and the hovered button, then draws the title, the
    // button labels (string table section 7) and either the 10 body lines (tipIndex == -1) or the 17 tip lines
    // of TIPTEXT row tipIndex.
    /** Draws the window, buttons, title and either the body lines or the selected tip text. */
    drawInfoWindow() {
      const backBuffer = G.app.getBackBuffer();
      const srcRect = new Rect();                          // stack-local SDK struct
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x190;
      srcRect.bottom = 0x12c;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.surface === 0) {
        return backBuffer;
      }
      let hr;
      hr = backBuffer.drawSurface(this.surface, srcRect, 0xc8, 0x96);
      const mode = this.buttonMode;
      if (mode === 1) {
        srcRect.left = 0;
        srcRect.top = 0x12c;
        srcRect.right = 0x190;
        srcRect.bottom = 0x154;
        // result unused
        backBuffer.drawSurface(this.surface, srcRect, 0xc8, 0x19a);
      } else if (mode === 2) {
        srcRect.left = 0;
        srcRect.top = 0x154;
        srcRect.right = 0x190;
        srcRect.bottom = 0x17c;
        // result unused
        backBuffer.drawSurface(this.surface, srcRect, 0xc8, 0x19a);
      }
      const hovered = this.hoveredButton;
      if (hovered === 1) {
        srcRect.left = 0;
        srcRect.top = 0x17c;
        srcRect.right = 0x64;
        srcRect.bottom = 0x195;
        // result unused
        backBuffer.drawSurface(this.surface, srcRect, 0x15e, 0x1a2);
      } else if (hovered === 2) {
        srcRect.left = 0;
        srcRect.top = 0x17c;
        srcRect.right = 0x64;
        srcRect.bottom = 0x195;
        // result unused
        backBuffer.drawSurface(this.surface, srcRect, 0xfa, 0x1a2);
      } else if (hovered === 3) {
        srcRect.left = 0;
        srcRect.top = 0x17c;
        srcRect.right = 0x64;
        srcRect.bottom = 0x195;
        // result unused
        backBuffer.drawSurface(this.surface, srcRect, 0x1c2, 0x1a2);
      }
      drawShadowedTextAligned(backBuffer, this.title, 0xcd, 0x98, 0x122, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      if (this.buttonMode === 1) {
        const okLabel = G.stringTable.getString(TEXT_GROUP.INFO_WINDOW, 0);   // "OK"
        drawShadowedTextAligned(backBuffer, okLabel, 0x17c, 0x1a2, 0x28, FONT.ARIAL24_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      }
      if (this.buttonMode === 2) {
        const leftLabel = G.stringTable.getString(TEXT_GROUP.INFO_WINDOW, 1);   // "OK"
        drawShadowedTextAligned(backBuffer, leftLabel, 0x118, 0x1a6, 0x28, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
        const rightLabel = G.stringTable.getString(TEXT_GROUP.INFO_WINDOW, 2);   // "Cancel"
        drawShadowedTextAligned(backBuffer, rightLabel, 0x1d1, 0x1a6, 0x46, FONT.ARIAL16, ALIGNED_TEXT_COLOR.YELLOW);
      }
      if (this.tipIndex === -1) {
        let lineIdx = 0;                                    // each line is 0x51 bytes
        let lineY = 0xb4;
        for (;;) {
          if (this.bodyLines[lineIdx] !== "") {
            drawShadowedTextAligned(backBuffer, this.bodyLines[lineIdx], 0xd2, lineY, 0x17c,
                FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.GREEN);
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
          const tipLine = G.infoTipLines[this.tipIndex][colOff >> 2];
          if (tipLine !== 0 && tipLine !== "") {
            drawShadowedTextAligned(backBuffer, tipLine, 0xd2, tipY, 0x17c, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.GREEN);
          }
          colOff = (colOff + 4) | 0;
          tipY = (tipY + 0xf) | 0;
        } while (ult(colOff, 0x44));
      }
      return 0;
    }

    // Original: sub_448010 at 0x448010
    // x and y are compared as unsigned 16-bit values. Returns 1 (OK / first button), 2 (second button) or 0.
    // Plays sound 0 on a hit. The window opens both in the menus and in the game, so the id stays a number: it plays
    // ButtonClick.wav (MENU_SOUND.BUTTON_CLICK) in the menus and Click.wav (SOUND.CLICK) in the game.
    /** Hit-tests the buttons for a click, plays click sound; returns 1, 2 or 0. */
    handleClick(x: number, y: number) {
      const mx = uint16(x);
      const my = uint16(y);
      const mode = this.buttonMode;
      if (mode === 1) {
        if (mx > 0x15e && mx < 0x1c2 && my > 0x1a2 && my < 0x1bb) {
          G.app.playSound(0, 0);
          return 1;
        }
        return 0;
      }
      if (mode === 2) {
        if (mx > 0xfa && mx < 0x15e && my > 0x1a2 && my < 0x1bb) {
          G.app.playSound(0, 0);
          return 1;
        }
        if (mx > 0x1c2 && mx < 0x226 && my > 0x1a2 && my < 0x1bb) {
          G.app.playSound(0, 0);
          return 2;
        }
        return 0;
      }
      return 0;
    }

    // Original: sub_4480c1 at 0x4480c1
    // x and y are compared as unsigned 16-bit values. Sets hoveredButton (0..3); plays sound 9 when it becomes a
    // different non-zero value. Returns playSound's result when the sound is played, else hoveredButton.
    // Sound 9 is OverButton.wav in the menus and select.wav (SOUND.SELECT) in the game.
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
        return G.app.playSound(9, 0);
      }
      return hover;
    }

    // Original: sub_4481a5 at 0x4481a5
    // lineIndex is compared signed. Returns the line's text when set, else lineIndex.
    /** Sets body line lineIndex if it is below 10. */
    setBodyLine(lineIndex: number, text: CText | 0) {
      const lineIdx = lineIndex | 0;
      if (lineIdx < 10) {
        // UNVERIFIED: a negative line index writes before bodyLines in the original (only `>= 10` is rejected);
        // not representable (JS array index -> undefined).
        this.bodyLines[lineIdx] = cString(text);
        return this.bodyLines[lineIdx];
      }
      return lineIdx;
    }

}

