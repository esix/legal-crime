// The main menu screen: background and button pictures, the hovered button (-1 none) and five animation slots.
// The button geometry is read from the original image: five {top y, bottom y} int32 pairs at 0x47698c, the
// buttons' left x at 0x4769b4 and right x at 0x4769b8. The palette field is never set to a non-zero value.
// Original: size 0x40, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { elemPtr, localRef, ugt, uint16, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { IDirectDraw } from "../host/comtypes.ts";

export class CMainMenuScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_408ea0 at 0x408ea0
    // Returns this.
    /** Clears surfaces, hover and animation slots and records the current tick. */
    initMainMenu(): any {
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
    // The background surface field is cleared only when its Release returns 0. The palette is detached from the
    // primary surface before it is released.
    /** Releases the main menu and button surfaces and the palette. */
    releaseSurfaces() {
      let res = G.data_477994.getPrimarySurface();
      const primarySurf = res;
      let surf = this.backgroundSurface;
      if (surf !== 0) {
        res = surf.release();
        if (res === 0) {
          this.backgroundSurface = 0;
        }
      }
      surf = this.buttonSurface;
      if (surf !== 0) {
        res = surf.release();
        this.buttonSurface = 0;
      }
      if (this.palette !== 0) {
        if (primarySurf !== 0) {
          primarySurf.setPalette(0);
        }
        res = this.palette;
        res = res.release();
        this.palette = 0;
      }
      return res;
    }

    // Original: sub_408f60 at 0x408f60
    // The argument is never read.
    /** Loads the main menu bitmaps; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurfaces();
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_408f86 at 0x408f86
    // If a palette is held, sets it on the primary surface and reads its entries into a LOGPALETTE to build and
    // delete a GDI palette (the GetNearestPaletteIndex result is unused). The two CDibs are constructed and
    // destroyed but never used.
    /** Loads MainMenu.bmp and MainMeBu.bmp and sets the button colour key; returns 1 or 0. */
    loadSurfaces() {
      const dib1 = new CDib();
      dib1.initDib();
      const dib2 = new CDib();
      dib2.initDib();
      const primarySurf = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primarySurf.setPalette(curPal);
        // LOGPALETTE: palVersion +0x0, palNumEntries +0x2, PALETTEENTRY[256] +0x4. The last 4 bytes of the
        // 0x408-byte block are never accessed.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();
          dib1.destructDib();
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        palObj.getEntries(0, 0, 0x100, elemPtr(logPal.field_0x4, 0, 4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
      }
      // "Pics\MainMenu.bmp". ddLoadBitmap reads only the first two arguments.
      let surf = ddLoadBitmap(directDraw, 0x476a8c, 0, 0);
      this.backgroundSurface = surf;
      if (surf !== 0) {
        // "Pics\MainMeBu.bmp"
        surf = ddLoadBitmap(directDraw, 0x476a9e, 0, 0);
        this.buttonSurface = surf;
        if (surf !== 0) {
          ddSetColorKey(surf, -1);
          dib2.destructDib();
          dib1.destructDib();
          return 1;
        }
      }
      // "Couldn't load surface"
      appendErrorLog(0x476ab0, 0);
      dib2.destructDib();
      dib1.destructDib();
      return 0;
    }

    // Original: sub_4090d0 at 0x4090d0
    // A free animation slot draws a random id 0..25 not already in use. Finally takes and releases the back
    // buffer's DC with nothing drawn in between.
    /** Blits the menu and hovered button and advances the five animation slots every 200 ms. */
    drawScreen() {
      let esi: any = this;
      const backBuffer = G.data_477994.getBackBuffer();
      // RECT: +0x0 left, +0x4 top, +0x8 right, +0xc bottom
      const blitRect = zeroInit({}, 'W32_RECT');
      blitRect.field_0x0 = 0;
      blitRect.field_0x4 = 0;
      blitRect.field_0x8 = 0x320;
      blitRect.field_0xc = 0x258;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (esi.backgroundSurface === 0) {
        return backBuffer;
      }
      if (esi.buttonSurface === 0) {
        return backBuffer;
      }
      let hr;
      for (;;) {
        hr = backBuffer.bltFast(0, 0, esi.backgroundSurface, blitRect, 0);
        if (hr === 0) break;
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();
          if (hr !== 0) break;
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      if ((esi.hoveredButton | 0) >= 0) {
        blitRect.field_0x0 = 0;
        blitRect.field_0x4 = Math.imul(esi.hoveredButton, 0x2a);
        blitRect.field_0x8 = 0x11b;
        blitRect.field_0xc = (blitRect.field_0x4 + 0x2a) | 0;
        // hoveredButton is re-read on every pass.
        for (;;) {
          hr = backBuffer.bltFast(ro_i32(0x4769b4), ro_i32(0x47698c + Math.imul(esi.hoveredButton, 8)),
            esi.buttonSurface, blitRect, 1);
          if (hr === 0) break;
          if ((hr | 0) === (0x887601c2 | 0)) {
            hr = restoreAppSurfaces();
            if (hr !== 0) break;
          }
          if ((hr | 0) !== (0x8876021c | 0)) break;
        }
      }
      if ((readTickCount() | 0) > ((esi.lastAnimTick + 0xc8) | 0)) {
        esi.lastAnimTick = readTickCount() >>> 0;
        const animIds = esi.slotAnimIds;
        const animFrames = esi.slotAnimFrames;
        let slotOff = 0;                                    // byte offset; element index = slotOff >> 2
        do {
          if ((animIds[slotOff >> 2] | 0) < 0) {
            animFrames[slotOff >> 2] = 0;
            esi = ((readTickCount() | 0) % 0x1a) | 0;           // `| 0` folds a JS -0 remainder to 0
            let inUse = 0;
            let j = 0;                                // index into slotAnimIds
            do {
              if (animIds[j] === esi) {
                inUse = 1;
              }
              j = j + 1;
            } while (j < 5);
            if (inUse === 0) {
              animIds[slotOff >> 2] = esi;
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
      const hdc = localRef(0);                         // UNVERIFIED: uninitialised in the original
      const dcResult = backBuffer.getDC(hdc);
      if (dcResult !== 0) {
        return dcResult;
      }
      return backBuffer.releaseDC(hdc.get());
    }

    // Original: sub_4092a4 at 0x4092a4
    // x and y are read as unsigned 16-bit values; the comparisons against the int32 table are signed.
    // On a button: blits the pressed button, plays sound 0 and sleeps 250 ms.
    /** Presses the menu button under the point and returns its index + 1, or 0 if none. */
    handleClick(x: number, y: number) {
      const my = uint16(y);
      const primarySurf = G.data_477994.getPrimarySurface();
      let eax = uint16(x);
      if (eax <= ro_i32(0x4769b4)) {
        return 0;
      }
      if (eax >= ro_i32(0x4769b8)) {
        return 0;
      }
      let entryPtr = 0x476990;                                 // bottom y of button 0
      do {
        eax = ro_i32(entryPtr - 4);
        if (eax < my) {
          eax = my;
          if (eax < ro_i32(entryPtr)) {
            // RECT: +0x0 left, +0x4 top, +0x8 right, +0xc bottom
            const blitRect = zeroInit({}, 'W32_RECT');
            blitRect.field_0x0 = 0;
            const btnIndex = (entryPtr - 0x476990) >>> 3;
            blitRect.field_0x4 = (Math.imul(btnIndex, 0x2a) + 0xd2) | 0;
            blitRect.field_0x8 = 0x11b;
            blitRect.field_0xc = (blitRect.field_0x4 + 0x2a) | 0;
            // BltFast; result unused
            primarySurf.bltFast(ro_i32(0x4769b4), ro_i32(0x47698c + Math.imul(btnIndex, 8)), this.buttonSurface, blitRect, 0x11);
            G.data_477994.playSound(0, 0);
            Sleep(0xfa);
            return btnIndex + 1;
          }
        }
        entryPtr = entryPtr + 8;
      } while (ult(entryPtr, 0x4769b8));
      return 0;
    }

    // Original: sub_409380 at 0x409380
    // x and y are read as unsigned 16-bit values; the comparisons against the int32 table are signed. Takes the
    // last matching button (no early exit), else -1; plays sound 9 when it changes to a button. Returns this.
    /** Sets the hovered menu button from the point, playing a sound when it changes. */
    handleMouseMove(x: number, y: number) {
      const my = uint16(y);
      let hovered = -1;
      const mx = uint16(x);
      if (mx > ro_i32(0x4769b4) && mx < ro_i32(0x4769b8)) {
        let i = 0;
        let entryPtr = 0x476990;                               // bottom y of button 0
        do {
          if (ro_i32(entryPtr - 4) < my && my < ro_i32(entryPtr)) {
            hovered = i;
          }
          entryPtr = entryPtr + 8;
          i = (i + 1) | 0;
        } while (ult(i, 5));
      }
      if (hovered !== -1 && this.hoveredButton !== hovered) {
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hovered;
      return this;
    }

    // Original: sub_4093f7 at 0x4093f7
    // No null checks on the surfaces.
    /** Restores both DirectDraw surfaces and reloads the bitmaps when both succeed. */
    restoreSurfaces() {
      let surf = this.backgroundSurface;
      let hr = surf.restore();
      if (hr === 0) {
        surf = this.buttonSurface;
        hr = surf.restore();
        if (hr === 0) {
          this.loadSurfaces();
        }
      }
      return hr;
    }
}

