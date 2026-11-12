// Modal message box drawn from Pics\InfoWin.bmp: a title, up to 10 body lines or one of the TIPTEXT tips, and
// an OK button (buttonMode 1) or two buttons (buttonMode 2).
// The shared TIPTEXT table G.infoTipLines is char*[21][18]; row r, column j is G.infoTipLines[r][j]
// (byte offset r*0x48 + j*4 in the original).
// Original: size 0x6c4, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { coverBlit } from "../host/overlay.ts";
import { G } from "../runtime/globals.ts";
import { uint16 } from "../runtime/mem.ts";
import { cString, crtChkstk } from "./crt.ts";
import { readEpisodeSection } from "./episode.ts";
import { textLines } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { Rect } from "./classes.ts";
import { showInfoWindowText } from "../ui/infoWindow.ts";
// </imports>
import type { Surface } from "../host/display.ts";
import type { CText } from "../runtime/mem.ts";

// char* addresses of the file names "episode\\ep1.epi" .. "episode\\ep21.epi" whose TIPTEXT sections fill the
// tip table (one row per file). Table at 0x48dcf4.
const EPISODE_FILE_NAME_PTRS = [
  "episode\\ep1.epi", "episode\\ep2.epi", "episode\\ep3.epi", "episode\\ep4.epi", "episode\\ep5.epi", "episode\\ep6.epi", "episode\\ep7.epi", "episode\\ep8.epi", "episode\\ep9.epi", "episode\\ep10.epi", "episode\\ep11.epi",
  "episode\\ep12.epi", "episode\\ep13.epi", "episode\\ep14.epi", "episode\\ep15.epi", "episode\\ep16.epi", "episode\\ep17.epi", "episode\\ep18.epi", "episode\\ep19.epi", "episode\\ep20.epi", "episode\\ep21.epi",
];

// CInfoWindow has no vtable; its member functions are methods of this class (create one with new CInfoWindow()).
export class CInfoWindow {
    surface: Surface | 0 = 0;                       // +0x00
    buttonMode = 0;                                 // +0x04
    title = "";                                     // +0x08 int8[256]
    bodyLines: string[] = new Array(10).fill("");   // +0x108 int8[10][81]
    hoveredButton = 0;                              // +0x6bc 0 none, 1..3 a button (unlike the other screens, which use -1 for none)
    tipIndex = 0;                                   // +0x6c0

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
    /**
     * Constructor with tip index; builds the shared TIPTEXT table on first use; returns this.
     *
     * Unlike initInfoWindow, the original does not clear the body lines here. On first use (guard G.tipTableLoaded)
     * it builds the TIPTEXT table G.infoTipLines: 21 rows (keys from the read-only char* table 0x48dcf4..0x48dd48),
     * 18 heap 0x100-byte lines per row, parsed from the "TIPTEXT" episode section; empty lines are freed and set
     * to NULL.
     */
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
    /** Destructor: clears the window's bitmap surface field (callers then free the window). */
    destroyInfoWindow() {
      this.surface = 0;
    }

    // Original: sub_447c10 at 0x447c10
    /** Loads the window bitmap; returns 1 on success, 0 on failure. */
    openWindow() {
      let loaded = this.loadWindowBitmap();
      loaded = (loaded === 0) ? 0 : 1;
      return loaded;
    }

    // Original: sub_447c36 at 0x447c36
    /** Loads Pics\InfoWin.bmp into a surface; returns 1 or 0. */
    loadWindowBitmap() {
      const surf = loadPictureSurface("Pics\\InfoWin.bmp");
      this.surface = surf;
      if (surf === 0) {
        appendErrorLog("Couldn't load bitmap Pics\\InfoWin.bmp", 0);
        return 0;
      }
      return 1;
    }

    // Original: sub_447cb0 at 0x447cb0
    /**
     * Draws the window, buttons, title and either the body lines or the selected tip text.
     *
     * Blits the window, the button strip (by buttonMode) and the hovered button, then shows the title, the
     * button labels (string table section 7) and either the 10 body lines (tipIndex == -1) or the 17 tip lines
     * of TIPTEXT row tipIndex.
     */
    drawWindow() {
      const backBuffer = G.app.getBackBuffer();
      const srcRect = new Rect();                          // stack-local SDK struct
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x190;
      srcRect.bottom = 0x12c;
      if (backBuffer === 0) {
        return;
      }
      if (this.surface === 0) {
        return;
      }
      // ui.css .info-window places the text over the picture at this position: move both together
      backBuffer.drawSurface(this.surface, srcRect, 0xc8, 0x96);
      coverBlit(srcRect, 0xc8, 0x96);   // the window hides HTML text drawn before it
      const mode = this.buttonMode;
      if (mode === 1) {
        srcRect.left = 0;
        srcRect.top = 0x12c;
        srcRect.right = 0x190;
        srcRect.bottom = 0x154;
        backBuffer.drawSurface(this.surface, srcRect, 0xc8, 0x19a);
      } else if (mode === 2) {
        srcRect.left = 0;
        srcRect.top = 0x154;
        srcRect.right = 0x190;
        srcRect.bottom = 0x17c;
        backBuffer.drawSurface(this.surface, srcRect, 0xc8, 0x19a);
      }
      const hovered = this.hoveredButton;
      if (hovered === 1) {
        srcRect.left = 0;
        srcRect.top = 0x17c;
        srcRect.right = 0x64;
        srcRect.bottom = 0x195;
        backBuffer.drawSurface(this.surface, srcRect, 0x15e, 0x1a2);
      } else if (hovered === 2) {
        srcRect.left = 0;
        srcRect.top = 0x17c;
        srcRect.right = 0x64;
        srcRect.bottom = 0x195;
        backBuffer.drawSurface(this.surface, srcRect, 0xfa, 0x1a2);
      } else if (hovered === 3) {
        srcRect.left = 0;
        srcRect.top = 0x17c;
        srcRect.right = 0x64;
        srcRect.bottom = 0x195;
        backBuffer.drawSurface(this.surface, srcRect, 0x1c2, 0x1a2);
      }
      // The text goes into the HTML layer (ui/infoWindow.ts) instead of the frame. The original draws it here with
      // sub_41a648 (showShadowedTextAligned): the title in ARIAL24_BOLD at (0xcd, 0x98), at most 0x122 wide; the button labels
      // (string table section 7) in ARIAL24_BOLD at (0x17c, 0x1a2) for buttonMode 1, in ARIAL16 at (0x118, 0x1a6)
      // and (0x1d1, 0x1a6) for buttonMode 2; the lines in ARIAL16_BOLD green from (0xd2, 0xb4), 0xf apart, at most
      // 0x17c wide; everything else yellow.
      // Divergence: the button labels are centred on their buttons (ui.css), not drawn left-aligned at these x.
      let buttonLabels: (string | 0)[] = [];
      if (this.buttonMode === 1) {
        buttonLabels = [G.stringTable.getString(TEXT_GROUP.INFO_WINDOW, 0)];   // "OK"
      } else if (this.buttonMode === 2) {
        buttonLabels = [G.stringTable.getString(TEXT_GROUP.INFO_WINDOW, 1),    // "OK"
          G.stringTable.getString(TEXT_GROUP.INFO_WINDOW, 2)];                 // "Cancel"
      }
      let lines: (string | 0)[];
      if (this.tipIndex === -1) {
        lines = this.bodyLines;   // 10 lines (char[0x51] each in the original)
      } else {
        // Original bug: a tip index outside 0..20 reads outside the TIPTEXT table in the original (no range check).
        lines = G.infoTipLines[this.tipIndex].slice(0, 17);   // the 17 lines of the tip (an empty one is 0)
      }
      showInfoWindowText({
        buttonMode: this.buttonMode,
        title: this.title,
        buttonLabels: buttonLabels.map((label) => label || ""),
        lines: lines.map((line) => line || ""),
        isTip: this.tipIndex !== -1,
      });
    }

    // Original: sub_448010 at 0x448010
    /**
     * Hit-tests the buttons for a click, plays click sound; returns 1, 2 or 0.
     *
     * x and y are compared as unsigned 16-bit values. Returns 1 (OK / first button), 2 (second button) or 0.
     * Plays sound 0 on a hit. The window opens both in the menus and in the game, so the id stays a number: it plays
     * ButtonClick.wav (MENU_SOUND.BUTTON_CLICK) in the menus and Click.wav (SOUND.CLICK) in the game.
     */
    handleMouseDown(x: number, y: number) {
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
    /**
     * Sets the hovered button from the mouse position, playing a sound when it changes.
     *
     * x and y are compared as unsigned 16-bit values. Sets hoveredButton (0..3); plays sound 9 when it becomes a
     * different non-zero value.
     * Sound 9 is OverButton.wav in the menus and select.wav (SOUND.SELECT) in the game.
     */
    handleMouseMove(x: number, y: number) {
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
        G.app.playSound(9, 0);
      }
    }

    // Original: sub_4481a5 at 0x4481a5
    /**
     * Sets body line lineIndex if it is below 10.
     *
     * lineIndex is compared signed.
     */
    setBodyLine(lineIndex: number, text: CText | 0) {
      const lineIdx = lineIndex | 0;
      if (lineIdx < 10) {
        // Original bug: a negative line index writes before bodyLines in the original (only `>= 10` is rejected);
        // here the store would add a "-1"-style property to the array instead. No caller passes one: all pass 0..9.
        this.bodyLines[lineIdx] = cString(text);
      }
    }

}

