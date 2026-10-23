// The credits screen: shows Pics\Credit.bmp with a single button (Pics\CreditBu.bmp).
// The palette field is never set to a non-zero value.
// Original: size 0x18, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { fieldPtr, uint16, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./bitmaps.js";
import { CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew } from "./crt.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { IDirectDraw } from "../host/comtypes.ts";

export class CCreditsScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_407300 at 0x407300
    // Returns this. Also fills six entries of the string-pointer list G.data_476744 from string-table section 3.
    /** Clears fields and fills six credits string pointers from string-table section 3. */
    initCreditsScreen(): any {
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.unknown10 = -10;
      this.unknown14 = 0;
      G.data_476744[0] = G.data_4a0cc0.getString(3, 0);
      G.data_476744[5] = G.data_4a0cc0.getString(3, 1);
      G.data_476744[12] = G.data_4a0cc0.getString(3, 2);
      G.data_476744[17] = G.data_4a0cc0.getString(3, 3);
      G.data_476744[22] = G.data_4a0cc0.getString(3, 4);
      G.data_476744[29] = G.data_4a0cc0.getString(3, 5);
      return this;
    }

    // Original: sub_407397 at 0x407397
    // Detaches the palette from the primary surface before releasing it. Returns the result of the last call.
    /** Releases the credits and button surfaces and the palette. */
    releaseSurfaces() {
      let res = G.data_477994.getPrimarySurface();
      const primarySurf = res;
      let surf = this.backgroundSurface;
      if (surf !== 0) {
        res = surf.release();
        this.backgroundSurface = 0;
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

    // Original: sub_4073f7 at 0x4073f7
    // The argument is never read.
    /** Loads the credits bitmaps; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurfaces();
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_407420 at 0x407420
    // If a palette is held, sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build and delete a GDI palette (GetNearestPaletteIndex result unused). Then loads Pics\Credit.bmp and
    // Pics\CreditBu.bmp and sets the button's colour key from pixel (4, 3). Returns 1, or 0 on failure.
    /** Loads Credit.bmp and CreditBu.bmp and sets the button colour key; returns 1 or 0. */
    loadSurfaces() {
      const dib1 = new CDib();                // stack-local CDib
      dib1.initDib();                                 // CDib ctor
      const dib2 = new CDib();                // stack-local CDib
      dib2.initDib();                                 // CDib ctor
      const primarySurf = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primarySurf.setPalette(curPal);
        // A LOGPALETTE with 256 entries (0x404 bytes); the 4 extra bytes allocated are not represented. The heap
        // block is uninitialised in the original, but every field is written before CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        // pointer to logPal's palPalEntry array
        palObj.getEntries(0, 0, 0x100, fieldPtr(logPal, 4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
      }
      // "Pics\Credit.bmp"
      let surf = ddLoadBitmap(directDraw, 0x476844, 0, 0);
      this.backgroundSurface = surf;
      if (surf !== 0) {
        // "Pics\CreditBu.bmp"
        surf = ddLoadBitmap(directDraw, 0x476854, 0, 0);
        this.buttonSurface = surf;
        if (surf !== 0) {
          const colorKey = getSurfacePixel(surf, 4, 3);
          ddSetColorKey(this.buttonSurface, colorKey);
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          return 1;
        }
      }
      // "Couldn't load surface"
      appendErrorLog(0x476866, 0);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      return 0;
    }

    // Original: sub_407573 at 0x407573
    /** Blits the credits background, the button when hovered, and two credit text strips. */
    drawScreen() {
      const backBuffer = G.data_477994.getBackBuffer();
      // RECT: +0x0 left, +0x4 top, +0x8 right, +0xc bottom
      const blitRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      blitRect.field_0x0 = 0;
      blitRect.field_0x4 = 0;
      blitRect.field_0x8 = 0x320;
      blitRect.field_0xc = 0x258;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (this.backgroundSurface === 0) {
        return this;
      }
      if (this.buttonSurface === 0) {
        return this;
      }
      let hr;
      for (;;) {
        hr = backBuffer.bltFast(0, 0, this.backgroundSurface, blitRect, 0);
        if (hr === 0) break;
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();
          if (hr !== 0) break;
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      if (this.hoveredButton === 0) {
        blitRect.field_0x0 = 0;
        blitRect.field_0x4 = 0;
        blitRect.field_0x8 = 0xc8;
        blitRect.field_0xc = 0x2a;
        // BltFast; result unused
        backBuffer.bltFast(0x12c, 0x21c, this.buttonSurface, blitRect, 0x11);
      }
      blitRect.field_0x0 = 0x64;
      blitRect.field_0x4 = 0x159;
      blitRect.field_0x8 = 0x2bc;
      blitRect.field_0xc = 0x172;
      // BltFast; result unused
      backBuffer.bltFast(0x64, 0x159, this.backgroundSurface, blitRect, 0x10);
      blitRect.field_0x0 = 0x64;
      blitRect.field_0x4 = 0x1f4;
      blitRect.field_0x8 = 0x2bc;
      blitRect.field_0xc = 0x217;
      return backBuffer.bltFast(0x64, 0x1f4, this.backgroundSurface, blitRect, 0x10);
    }

    // Original: sub_4076c0 at 0x4076c0
    // x and y are compared as unsigned 16-bit values. Inside the button box (0x12c < x < 0x1f4,
    // 0x21c < y < 0x246): plays sound 0, blits the pressed button, sleeps 250 ms and returns 1. Otherwise returns 0.
    /** If the point is on the button, plays a sound, shows it pressed and returns 1; else 0. */
    handleClick(x: number, y: number) {
      const primarySurf = G.data_477994.getPrimarySurface();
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
      G.data_477994.playSound(0, 0);
      // RECT: +0x0 left, +0x4 top, +0x8 right, +0xc bottom
      const blitRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      blitRect.field_0x0 = 0;
      blitRect.field_0x4 = 0x2a;
      blitRect.field_0x8 = 0xc8;
      blitRect.field_0xc = 0x54;
      // BltFast; result unused
      primarySurf.bltFast(0x12c, 0x21c, this.buttonSurface, blitRect, 0x11);
      Sleep(0xfa);
      return 1;
    }

    // Original: sub_407760 at 0x407760
    // x and y are compared as unsigned 16-bit values. Sets hoveredButton to 0 inside the button box, else -1;
    // plays sound 9 when it changes to the button. Returns this.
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
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hovered;
      return this;
    }

    // Original: sub_4077c0 at 0x4077c0
    // No NULL checks on the surfaces.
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

