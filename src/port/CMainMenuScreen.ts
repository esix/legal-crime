// The main menu screen: background and button pictures, the hovered button (-1 none) and five animation slots. The
// button geometry is MENU_BUTTONS below. Original: size 0x40, no vtable. <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { ugt, uint16, ult } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { readTickCount } from "./gameTime.ts";
import { appendErrorLog } from "./textLog.ts";
import { Rect } from "./classes.ts";
import type { Surface } from "../host/display.ts";
import { MENU_SOUND } from "./soundIds.ts";
// </imports>

// Main menu button geometry (table at 0x47698c): the five buttons share one left/right x (exclusive bounds) and each
// has its own {top, bottom} y (exclusive bounds); the button picture is blitted at (left, top).
const MENU_BUTTONS = {
    left: 257,
    right: 540,
    rows: [
        { top: 152, bottom: 194 },
        { top: 237, bottom: 269 },
        { top: 321, bottom: 363 },
        { top: 407, bottom: 449 },
        { top: 491, bottom: 533 },
    ],
};

export class CMainMenuScreen {
    // Fields in layout order (runtime/layouts.ts "CMainMenuScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;
    declare lastAnimTick: number;
    declare slotAnimFrames: Int32Array;
    declare slotAnimIds: Int32Array;
    declare unknown3c: number;                     // only zeroed by the constructor
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_408ea0 at 0x408ea0
    // Returns this.
    /** Clears surfaces, hover and animation slots and records the current tick. */
    initMainMenu(): this {
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.unknown3c = 0;
      // slotOff is a byte offset into the int32 slot arrays.
      let slotOff = 0;
      do {
        this.slotAnimFrames[slotOff >> 2] = 0;
        this.slotAnimIds[slotOff >> 2] = -1;
        slotOff = slotOff + 4;
      } while (ugt(0x14, slotOff));
      this.lastAnimTick = readTickCount() >>> 0;
      return this;
    }

    // Original: sub_408ef5 at 0x408ef5
    // Returns 0 if a surface field was cleared, otherwise the primary surface.
    /** Clears the main menu and button surface fields. */
    releaseSurfaces() {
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

    // Original: sub_408f60 at 0x408f60
    /** Loads the main menu bitmaps; returns 1 on success, 0 on failure. */
    openScreen() {
      const loaded = this.loadSurfaces();
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_408f86 at 0x408f86
    /** Loads MainMenu.bmp and MainMeBu.bmp; returns 1 or 0. */
    loadSurfaces() {
      // "Pics\MainMenu.bmp"
      let surf = loadPictureSurface("Pics\\MainMenu.bmp");
      this.backgroundSurface = surf;
      if (surf !== 0) {
        // "Pics\MainMeBu.bmp"
        surf = loadPictureSurface("Pics\\MainMeBu.bmp");
        this.buttonSurface = surf;
        if (surf !== 0) {
          return 1;
        }
      }
      // "Couldn't load surface"
      appendErrorLog("Couldn't load surface", 0);
      return 0;
    }

    // Original: sub_4090d0 at 0x4090d0
    // A free animation slot draws a random id 0..25 not already in use. (The original then takes and releases the
    // back buffer's DC with nothing drawn in between.)
    /** Blits the menu and hovered button and advances the five animation slots every 200 ms. */
    drawScreen() {
      const backBuffer = G.app.getBackBuffer();
      // RECT: +0x0 left, +0x4 top, +0x8 right, +0xc bottom
      const blitRect = new Rect();
      blitRect.left = 0;
      blitRect.top = 0;
      blitRect.right = 0x320;
      blitRect.bottom = 0x258;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.backgroundSurface === 0) {
        return backBuffer;
      }
      if (this.buttonSurface === 0) {
        return backBuffer;
      }
      backBuffer.drawSurface(this.backgroundSurface, blitRect, 0, 0);
      if ((this.hoveredButton | 0) >= 0) {
        blitRect.left = 0;
        blitRect.top = Math.imul(this.hoveredButton, 0x2a);
        blitRect.right = 0x11b;
        blitRect.bottom = (blitRect.top + 0x2a) | 0;
        // hoveredButton is re-read on every pass.
        backBuffer.drawSurface(this.buttonSurface, blitRect, MENU_BUTTONS.left, MENU_BUTTONS.rows[this.hoveredButton].top);
      }
      if ((readTickCount() | 0) > ((this.lastAnimTick + 0xc8) | 0)) {
        this.lastAnimTick = readTickCount() >>> 0;
        const animIds = this.slotAnimIds;
        const animFrames = this.slotAnimFrames;
        let slotOff = 0;                                    // byte offset; element index = slotOff >> 2
        do {
          if ((animIds[slotOff >> 2] | 0) < 0) {
            animFrames[slotOff >> 2] = 0;
            const animId = ((readTickCount() | 0) % 0x1a) | 0;  // `| 0` folds a JS -0 remainder to 0
            let inUse = 0;
            let j = 0;                                // index into slotAnimIds
            do {
              if (animIds[j] === animId) {
                inUse = 1;
              }
              j = j + 1;
            } while (j < 5);
            if (inUse === 0) {
              animIds[slotOff >> 2] = animId;
            }
          } else {
            animFrames[slotOff >> 2] = (animFrames[slotOff >> 2] + 1) | 0;
            if ((animFrames[slotOff >> 2] | 0) > 4) {
              animFrames[slotOff >> 2] = 0;
              animIds[slotOff >> 2] = -1;
            }
          }
          slotOff = slotOff + 4;
        } while (ult(slotOff, 0x14));
      }
      return 0;
    }

    // Original: sub_4092a4 at 0x4092a4
    // x and y are read as unsigned 16-bit values; the comparisons against the int32 table are signed.
    // On a button: blits the pressed button, plays ButtonClick.wav and sleeps 250 ms.
    /** Presses the menu button under the point and returns its index + 1, or 0 if none. */
    handleClick(x: number, y: number) {
      const my = uint16(y);
      const primarySurf = G.app.getPrimarySurface();
      const mx = uint16(x);
      if (mx <= MENU_BUTTONS.left) {
        return 0;
      }
      if (mx >= MENU_BUTTONS.right) {
        return 0;
      }
      let btnIndex = 0;
      do {
        if (MENU_BUTTONS.rows[btnIndex].top < my) {
          if (my < MENU_BUTTONS.rows[btnIndex].bottom) {
            // RECT: +0x0 left, +0x4 top, +0x8 right, +0xc bottom
            const blitRect = new Rect();
            blitRect.left = 0;
            blitRect.top = (Math.imul(btnIndex, 0x2a) + 0xd2) | 0;
            blitRect.right = 0x11b;
            blitRect.bottom = (blitRect.top + 0x2a) | 0;
            primarySurf.drawSurface(this.buttonSurface, blitRect, MENU_BUTTONS.left, MENU_BUTTONS.rows[btnIndex].top);
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
            Sleep(0xfa);
            return btnIndex + 1;
          }
        }
        btnIndex = btnIndex + 1;
      } while (btnIndex < 5);
      return 0;
    }

    // Original: sub_409380 at 0x409380
    // x and y are read as unsigned 16-bit values; the comparisons against the int32 table are signed. Takes the
    // last matching button (no early exit), else -1; plays OverButton.wav when it changes to a button. Returns this.
    /** Sets the hovered menu button from the point, playing a sound when it changes. */
    handleMouseMove(x: number, y: number) {
      const my = uint16(y);
      let hovered = -1;
      const mx = uint16(x);
      if (mx > MENU_BUTTONS.left && mx < MENU_BUTTONS.right) {
        let i = 0;
        do {
          if (MENU_BUTTONS.rows[i].top < my && my < MENU_BUTTONS.rows[i].bottom) {
            hovered = i;
          }
          i = (i + 1) | 0;
        } while (ult(i, 5));
      }
      if (hovered !== -1 && this.hoveredButton !== hovered) {
        G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
      }
      this.hoveredButton = hovered;
      return this;
    }

}

