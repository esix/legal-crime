// The credits screen: shows Pics\Credit.bmp with a single button (Pics\CreditBu.bmp). Original: size 0x18, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { SCREEN_H, SCREEN_W } from "../runtime/winsdk.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { BUTTON_HEIGHT, BUTTON_PRESS_MS } from "./uiStyle.ts";
import { Rect } from "./classes.ts";
import type { Surface } from "../host/display.ts";
// </imports>

export class CCreditsScreen {
    // Fields in layout order (runtime/layouts.ts "CCreditsScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;                 // -1 none, else the button index
    declare unused10: number;                     // only set by the constructor (-10)
    declare unused14: number;                     // only zeroed by the constructor
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_407300 at 0x407300
    // Returns this. Also fills six entries of the string-pointer list G.creditLines with the credits role titles, which
    // nothing reads: drawScreen draws no text (dead in the original).
    /** Clears fields and fills six credits string pointers (never read) from TEXT_GROUP.CREDITS. */
    initCreditsScreen(): this {
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.unused10 = -10;
      this.unused14 = 0;
      G.creditLines[0] = G.stringTable.getString(TEXT_GROUP.CREDITS, 0);   // "Music"
      G.creditLines[5] = G.stringTable.getString(TEXT_GROUP.CREDITS, 1);   // "Voices"
      G.creditLines[12] = G.stringTable.getString(TEXT_GROUP.CREDITS, 2);   // "Sound Effects"
      G.creditLines[17] = G.stringTable.getString(TEXT_GROUP.CREDITS, 3);   // "Graphics Assistant"
      G.creditLines[22] = G.stringTable.getString(TEXT_GROUP.CREDITS, 4);   // "Quality Assurance"
      G.creditLines[29] = G.stringTable.getString(TEXT_GROUP.CREDITS, 5);   // "Spanish Version"
      return this;
    }

    // Original: sub_407397 at 0x407397
    // Returns 0 if a surface field was cleared, otherwise the primary surface.
    /** Destructor (called before operator delete): clears the credits and button surface fields. */
    destroyCreditsScreen() {
      let res: Surface | 0 = G.app.getPrimarySurface();
      if (this.backgroundSurface !== 0) {
        res = 0;
        this.backgroundSurface = 0;
      }
      if (this.buttonSurface !== 0) {
        res = 0;
        this.buttonSurface = 0;
      }
      return res;
    }

    // Original: sub_4073f7 at 0x4073f7
    /** Loads the credits bitmaps; returns 1 on success, 0 on failure. */
    openScreen() {
      const loaded = this.loadSurfaces();
      return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_407420 at 0x407420
    // Loads Pics\Credit.bmp and Pics\CreditBu.bmp. Returns 1, or 0 on failure.
    /** Loads Credit.bmp and CreditBu.bmp; returns 1 or 0. */
    loadSurfaces() {
      let surf = loadPictureSurface("Pics\\Credit.bmp");
      this.backgroundSurface = surf;
      if (surf !== 0) {
        surf = loadPictureSurface("Pics\\CreditBu.bmp");
        this.buttonSurface = surf;
        if (surf !== 0) {
          return 1;
        }
      }
      appendErrorLog("Couldn't load surface", 0);
      return 0;
    }

    // Original: sub_407573 at 0x407573
    // The two strips it blits last are parts of the background copied onto themselves, where the credit texts would go;
    // no text is drawn (G.creditLines is never read).
    /** Blits the credits background, the button when hovered, and two background strips onto themselves. */
    drawScreen() {
      const backBuffer = G.app.getBackBuffer();
      const blitRect = new Rect();                          // stack-local SDK struct
      blitRect.left = 0;
      blitRect.top = 0;
      blitRect.right = SCREEN_W;
      blitRect.bottom = SCREEN_H;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.backgroundSurface === 0) {
        return this;
      }
      if (this.buttonSurface === 0) {
        return this;
      }
      backBuffer.drawSurface(this.backgroundSurface, blitRect, 0, 0);
      if (this.hoveredButton === 0) {
        blitRect.left = 0;
        blitRect.top = 0;
        blitRect.right = 0xc8;
        blitRect.bottom = BUTTON_HEIGHT;
        backBuffer.drawSurface(this.buttonSurface, blitRect, 0x12c, 0x21c);
      }
      blitRect.left = 0x64;
      blitRect.top = 0x159;
      blitRect.right = 0x2bc;
      blitRect.bottom = 0x172;
      backBuffer.drawSurface(this.backgroundSurface, blitRect, 0x64, 0x159);
      blitRect.left = 0x64;
      blitRect.top = 0x1f4;
      blitRect.right = 0x2bc;
      blitRect.bottom = 0x217;
      return backBuffer.drawSurface(this.backgroundSurface, blitRect, 0x64, 0x1f4);
    }

    // Original: sub_4076c0 at 0x4076c0
    // x and y are compared as unsigned 16-bit values. Inside the button box (0x12c < x < 0x1f4,
    // 0x21c < y < 0x246): plays ButtonClick.wav, blits the pressed button, sleeps 250 ms and returns 1. Otherwise
    // returns 0.
    /** If the point is on the button, plays a sound, shows it pressed and returns 1; else 0. */
    handleMouseDown(x: number, y: number) {
      const primarySurf = G.app.getPrimarySurface();
      let coord = uint16(y);
      if (coord <= 0x21c) {
        return 0;
      }
      if (coord >= 0x246) {
        return 0;
      }
      coord = uint16(x);
      if (coord <= 0x12c) {
        return 0;
      }
      if (coord >= 0x1f4) {
        return 0;
      }
      G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
      const blitRect = new Rect();                          // stack-local SDK struct
      blitRect.left = 0;
      blitRect.top = BUTTON_HEIGHT;
      blitRect.right = 0xc8;
      blitRect.bottom = 2 * BUTTON_HEIGHT;
      primarySurf.drawSurface(this.buttonSurface, blitRect, 0x12c, 0x21c);
      Sleep(BUTTON_PRESS_MS);
      return 1;
    }

    // Original: sub_407760 at 0x407760
    // x and y are compared as unsigned 16-bit values. Sets hoveredButton to 0 inside the button box, else -1;
    // plays OverButton.wav when it changes to the button. Returns this.
    /** Sets the hovered-button state from the point, playing a sound when entering the button. */
    handleMouseMove(x: number, y: number) {
      let hovered = -1;
      let coord = uint16(y);
      if (coord > 0x21c && coord < 0x246) {
        coord = uint16(x);
        if (coord > 0x12c && coord < 0x1f4) {
          hovered = 0;
        }
      }
      if (hovered !== -1 && this.hoveredButton !== hovered) {
        G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
      }
      this.hoveredButton = hovered;
      return this;
    }

}

