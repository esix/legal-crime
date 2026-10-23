// The licence-number screen: seven numeric input fields in a focus ring; when the numbers pass the checksum the
// OK button writes them to LCData.bin; Cancel sets the low word of G.data_476970 instead.
// Original: size 0x228, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, localRef, setLo16, uint16, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CDib } from "./classes.ts";
import { atol, crtOperatorDelete, crtOperatorNew, crtVecCtor, fclose, fopen, fprintf, sprintf, strcmp } from "./crt.js";
import { drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
import { destroyLicenceTextWidgets } from "./textWidgets.js";
// </imports>
import type { IDirectDraw } from "../host/comtypes.ts";

// CLicenceScreen has no vtable; its member functions are methods of this class (create one with new CLicenceScreen()).
export class CLicenceScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45c600 at 0x45c600
    // Builds the 7 CTextWidget input fields (vector ctor), clears the surfaces/palette/hover/valid flag and the
    // 7 licence numbers, places each field at x 0x194 with y 0xb6 + 0x2c*i, links them into a ring 0→1→…→6→0,
    // focuses element 0. Returns this.
    /** Constructor: builds the 7 licence input fields in a focus ring and clears state. */
    initLicenceScreen(): any {
      // CTextWidget ctor on each of the 7 fields
      crtVecCtor(this.numberInputs, 0x48, 7, 0x4060a1, 0);
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.isLicenceValid = 0;
      let i = 0;
      do {
        this.licenceNumbers[i] = 0;
        i = i + 1;
      } while (i < 7);
      // char buffer, 0x14 bytes
      const emptyText = new Int8Array(0x14);
      sprintf(emptyText, 0x48e24c);
      // Element 0
      const input0 = this.numberInputs[0];
      input0.initLayout(0xb, 0x194, 0xb6, 0xb4, 2, 0x18);
      input0.setText(emptyText);
      input0.setFocused(1);
      const input1 = this.numberInputs[1];
      input0.setNextWidget(input1);
      const input6 = this.numberInputs[6];
      input0.setPrevWidget(input6);
      // Element 1
      input1.initLayout(0xb, 0x194, 0xe2, 0xb4, 2, 0x18);
      input1.setText(emptyText);
      input1.setFocused(0);
      const input2 = this.numberInputs[2];
      input1.setNextWidget(input2);
      input1.setPrevWidget(input0);
      // Element 2
      input2.initLayout(0xb, 0x194, 0x10e, 0xb4, 2, 0x18);
      input2.setText(emptyText);
      input2.setFocused(0);
      const input3 = this.numberInputs[3];
      input2.setNextWidget(input3);
      input2.setPrevWidget(input1);
      // Element 3
      input3.initLayout(0xb, 0x194, 0x13a, 0xb4, 2, 0x18);
      input3.setText(emptyText);
      input3.setFocused(0);
      const input4 = this.numberInputs[4];
      input3.setNextWidget(input4);
      input3.setPrevWidget(input2);
      // Element 4
      input4.initLayout(0xb, 0x194, 0x166, 0xb4, 2, 0x18);
      input4.setText(emptyText);
      input4.setFocused(0);
      const input5 = this.numberInputs[5];
      input4.setNextWidget(input5);
      input4.setPrevWidget(input3);
      // Element 5
      input5.initLayout(0xb, 0x194, 0x192, 0xb4, 2, 0x18);
      input5.setText(emptyText);
      input5.setFocused(0);
      input5.setNextWidget(input6);
      input5.setPrevWidget(input4);
      // Element 6
      input6.initLayout(0xb, 0x194, 0x1be, 0xb4, 2, 0x18);
      input6.setText(emptyText);
      input6.setFocused(0);
      input6.setNextWidget(input0);
      input6.setPrevWidget(input5);
      G.data_477994.setFocusedWidget(input0);
      return this;
    }

    // Original: sub_45c920 at 0x45c920
    // The argument is never read.
    /** Loads the licence screen surfaces; returns 1 on success, 0 on failure. */
    setupLicenceScreen(unused1: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurfaces();
      // 0 if the loader returned 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_45c946 at 0x45c946
    // If a palette is held (never set, so this branch is dead), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\Licence.bmp into backgroundSurface and
    // Pics\LicencB.bmp into buttonSurface and sets the buttons' colour key to -1. Returns 1, or 0 on failure.
    /** Loads Licence.bmp and LicencB.bmp surfaces (and palette); returns 1 or 0. */
    loadSurfaces() {
      const dib1 = new CDib();                // stack-local CDib
      dib1.initDib();
      const dib2 = new CDib();                // stack-local CDib
      dib2.initDib();
      const primary = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primary.setPalette(curPal);
        // The block is a LOGPALETTE (256 entries = 0x404 bytes; the game allocates 0x408). The 4 bytes past
        // palPalEntry[255] have no SDK field and are not represented. Every field is written (+0x0/+0x2 below,
        // +0x4.. by GetEntries) before CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();
          dib1.destructDib();
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        // &logPal->palPalEntry is an interior pointer into the struct.
        palObj.getEntries(0, 0, 0x100, fieldPtr(logPal, 4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
      }
      // "Pics\Licence.bmp"
      let surf = ddLoadBitmap(directDraw, 0x48e24e, 0, 0);
      this.backgroundSurface = surf;
      if (surf === 0) {
        // "Couldn't load surface Pics\Licence.bmp"
        appendErrorLog(0x48e270, 0);
        dib2.destructDib();
        dib1.destructDib();
        return 0;
      }
      // "Pics\LicencB.bmp"
      surf = ddLoadBitmap(directDraw, 0x48e25f, 0, 0);
      this.buttonSurface = surf;
      if (surf === 0) {
        // "Couldn't load surface Pics\LicencB.bmp"
        appendErrorLog(0x48e297, 0);
        dib2.destructDib();
        dib1.destructDib();
        return 0;
      }
      ddSetColorKey(surf, -1);
      dib2.destructDib();
      dib1.destructDib();
      return 1;
    }

    // Original: sub_45cab2 at 0x45cab2
    // Blits the background; for each of the 7 fields parses its text with atol into licenceNumbers[i], re-formats it
    // with "%ld" and writes the result back into the field when it differs (unless both the number is 0 and the text
    // is empty), and draws the field. Then recomputes isLicenceValid from the checksum, blits the accept button (if
    // valid) and the hovered button, and draws string-table text 0xa/0 inside a GetDC/ReleaseDC pair. Returns the
    // result of the last call on the path (tracked in `res`; the only caller ignores it).
    /** Draws background and fields, parses licence numbers and updates the valid flag. */
    drawLicenceScreen() {
      const backBuffer = G.data_477994.getBackBuffer();
      let res: any = 0;
      const srcRect = zeroInit({}, 'W32_RECT');
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x320;
      srcRect.field_0xc = 0x258;
      if (backBuffer === 0) {
        return res;
      }
      res = this;
      if (res.backgroundSurface === 0) {
        return res;
      }
      if (res.buttonSurface === 0) {
        return res;
      }
      let hr;
      for (;;) {
        hr = backBuffer.bltFast(0, 0, this.backgroundSurface, srcRect, 0);
        if (hr === 0) break;
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();
          if (hr !== 0) break;
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      // char buffer, 0x14 bytes
      const numText = new Int8Array(0x14);
      let i = 0;
      do {
        const input = this.numberInputs[i];
        const n = atol(input.getText());
        this.licenceNumbers[i] = n | 0;
        sprintf(numText, 0x48e2be, n);
        const r = strcmp(numText, this.numberInputs[i].getText());
        if (r !== 0) {
          if (this.licenceNumbers[i] !== 0 || cbyte(this.numberInputs[i].getText(), 0) !== 0) {
            input.setText(numText);
          }
        }
        const w = this.numberInputs[i];
        w.draw();
        i = i + 1;
      } while (i < 7);
      res = this;
      const first = this.licenceNumbers[0];
      let valid = false;
      if (first > 0x3e7 && !(first < 0x9c4)) {
        let checksum = 0;
        let k = 1;
        // byte offset of licenceNumbers[1]
        let off = 4;
        do {
          const sgn = k >> 31;
          const odd = sgn + ((k ^ sgn) & 1);
          const v = this.licenceNumbers[off >> 2];
          if (odd === 0) {
            checksum = (checksum + v) | 0;
          } else {
            checksum = (checksum + Math.imul(v, 10)) | 0;
          }
          off = (off + 4) | 0;
          k = (k + 1) | 0;
        } while (ult(k, 6));
        if (checksum > 0) {
          checksum = (checksum % 0x3039) | 0;
          if (this.licenceNumbers[6] === checksum) {
            this.isLicenceValid = 1;
            valid = true;
          }
        }
      }
      if (!valid) {
        this.isLicenceValid = 0;
      }
      res = this;
      if (res.isLicenceValid !== 0) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0;
        srcRect.field_0x8 = 0xc6;
        srcRect.field_0xc = 0x2a;
        res = backBuffer.bltFast(0x66, 0x217, res.field_0x4, srcRect, 0x11);
      }
      res = this;
      const hovered = res.hoveredButton;
      if (hovered === 0) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x2a;
        srcRect.field_0x8 = 0xc6;
        srcRect.field_0xc = 0x54;
        res = backBuffer.bltFast(0x66, 0x217, this.buttonSurface, srcRect, 0x11);
      } else if (hovered === 1) {
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x54;
        srcRect.field_0x8 = 0xc6;
        srcRect.field_0xc = 0x7e;
        res = backBuffer.bltFast(0x1f6, 0x217, res.field_0x4, srcRect, 0x11);
      }
      const hdcRef = localRef(0);                         // HDC out-param (written by GetDC before any read)
      res = backBuffer.getDC(hdcRef);
      if (res === 0) {
        const str = G.data_4a0cc0.getString(0xa, 0);
        drawShadowedTextAligned(hdcRef.get(), str, 0x190, 0x244, 0x30c, 0x67, 2);
        res = backBuffer.releaseDC(hdcRef.get());
      }
      return res;                                         // result of the last call on the path
    }

    // Original: sub_45c8b1 at 0x45c8b1
    // Releases both surfaces and the palette (detaching it from the primary surface first), then destroys the 7
    // embedded widgets.
    /** Releases both surfaces and the palette, then destroys the seven input widgets. */
    destroyLicenceScreen() {
      const primary = G.data_477994.getPrimarySurface();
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
      if (this.palette !== 0) {
        if (primary !== 0) {
          primary.setPalette(0);
        }
        const curPal = this.palette;
        curPal.release();
        this.palette = 0;
      }
      destroyLicenceTextWidgets(this.numberInputs);
      return; // the original returns no value
    }

    // Original: sub_45cd91 at 0x45cd91
    // x and y are used as unsigned 16-bit values.
    // A click on one of the 7 fields moves the focus to it (returns 0). Otherwise, inside y∈(0x217,0x241): button 0
    // (x∈(0x66,0x12c), only when isLicenceValid is set) writes the 7 numbers to "LCData.bin" and returns 1 (0 if fopen
    // fails); button 1 (x∈(0x1f6,0x2bc)) sets the low word of G.data_476970 to 1 and returns 2. Anything else returns 0.
    /** Focuses a clicked field, or handles OK (writes LCData.bin, returns 1) and Cancel (returns 2). */
    handleClick(x: any, y: any) {
      const primary = G.data_477994.getPrimarySurface();
      let edi = uint16(y);
      const mx = uint16(x);
      let i = 0;
      do {
        if (this.numberInputs[i].containsPoint(mx, edi) !== 0) {
          edi = i;
          const focused = G.data_477994.getFocusedWidget();
          if (focused !== 0) {
            focused.setFocused(0);
          }
          const input = this.numberInputs[edi];
          G.data_477994.setFocusedWidget(input);
          input.setFocused(1);
          G.data_477994.playSound(0, 0);
          return 0;
        }

        i = i + 1;
      } while (i < 7);
      let coord = uint16(y);
      if (coord <= 0x217) {
        return 0;
      }
      if (coord >= 0x241) {
        return 0;
      }
      if (this.isLicenceValid !== 0) {
        coord = uint16(x);
        if (coord > 0x66 && coord < 0x12c) {
          G.data_477994.playSound(0, 0);
          const srcRect = zeroInit({}, 'W32_RECT');
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = 0x7e;
          srcRect.field_0x8 = 0xc6;
          srcRect.field_0xc = 0xa8;
          // BltFast; result unused
          primary.bltFast(0x66, 0x217, this.buttonSurface, srcRect, 0x11);
          const file = fopen(0x48e2c2, 0x48e2cd);
          if (file === 0) {
            return 0;
          }
          // "%ld %ld %ld %ld %ld %ld %ld\n"
          fprintf(file, 0x48e2cf, this.licenceNumbers[0], this.licenceNumbers[1], this.licenceNumbers[2], this.licenceNumbers[3],
            this.licenceNumbers[4], this.licenceNumbers[5], this.licenceNumbers[6]);
          fclose(file);
          Sleep(0xfa);
          return 1;
        }
      }
      coord = uint16(x);
      if (coord <= 0x1f6) {
        return 0;
      }
      if (coord >= 0x2bc) {
        return 0;
      }
      G.data_476970 = setLo16(G.data_476970, 1);
      G.data_477994.playSound(0, 0);
      const srcRect = zeroInit({}, 'W32_RECT');
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0xa8;
      srcRect.field_0x8 = 0xc6;
      srcRect.field_0xc = 0xd2;
      // BltFast; result unused
      primary.bltFast(0x1f6, 0x217, this.buttonSurface, srcRect, 0x11);
      Sleep(0xfa);
      return 2;
    }

    // Original: sub_45cfb0 at 0x45cfb0
    // x and y are used as unsigned 16-bit values. Hit-tests the two buttons inside y∈(0x217,0x241): button 0
    // x∈(0x66,0x12c) only when isLicenceValid is set, button 1 x∈(0x1f6,0x2bc) (tested after button 0, so it wins).
    // Plays sound 9 when the hovered button changes to another button and stores the result (-1 none) in hoveredButton.
    /** Tracks the hovered button and plays a sound when it changes. */
    handleMouseMove(x: any, y: any) {
      const mx = uint16(x);
      let hover = -1;
      const my = uint16(y);
      if (my > 0x217 && my < 0x241) {
        if (this.isLicenceValid !== 0 && mx > 0x66 && mx < 0x12c) {
          hover = 0;
        }

        if (mx > 0x1f6 && mx < 0x2bc) {
          hover = 1;
        }
      }
      if (hover !== -1 && this.hoveredButton !== hover) {
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hover;
      return; // the original returns no value
    }

    // Original: sub_45d020 at 0x45d020
    // Calls Restore on both surfaces; when both succeed (return 0) it reloads the bitmaps (result discarded).
    // Returns the last Restore result.
    /** Restores both lost DirectDraw surfaces and reloads their bitmaps on success. */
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

