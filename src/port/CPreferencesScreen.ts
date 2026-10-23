// The Preferences screen: player and location name text boxes, view-inset / sound / music sliders, and the
// OK / Cancel buttons (OK saves the settings to "Capone.config").
// 0x4889a4 is a read-only RECT[2] table (left, top, right, bottom; stride 0x10) of the two buttons; the hit-test
// loops walk it with a pointer to the `bottom` member (start 0x4889b0, end bound 0x4889d0).
// Original: size 0x288, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { fieldPtr, localRef, uint16, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew } from "./crt.js";
import { drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { IDirectDraw } from "../host/comtypes.ts";

// CPreferencesScreen has no vtable; its member functions are methods of this class (create one with new CPreferencesScreen()).
export class CPreferencesScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_432ee0 at 0x432ee0
    // Returns this.
    /** Constructs the two name text boxes and three volume/speed sliders from the app config. */
    initPreferencesScreen(): any {
      this.playerNameInput.initTextWidget();                         // CTextWidget ctor
      this.locationNameInput.initTextWidget();                         // CTextWidget ctor
      this.viewInsetSlider.initScrollBar();                         // CScrollBar ctor
      this.soundVolumeSlider.initScrollBar();                        // CScrollBar ctor
      this.musicVolumeSlider.initScrollBar();                        // CScrollBar ctor
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      const nameInput = this.playerNameInput;
      nameInput.initLayout(0x13, 0x12e, 0x8b, 0x1d4, 2, 0x18);
      nameInput.setText(G.data_477994.getConfig().getPlayerName());
      if (G.data_4779b4 !== 0) {
        nameInput.setFocused(0);
        nameInput.setNextWidget(nameInput);
        nameInput.setPrevWidget(nameInput);
      } else {
        const nameInput2 = this.playerNameInput;
        nameInput2.setFocused(1);
        const locInput2 = this.locationNameInput;
        nameInput2.setNextWidget(locInput2);
        nameInput2.setPrevWidget(locInput2);
      }
      const locInput = this.locationNameInput;
      locInput.initLayout(9, 0x12e, 0xd4, 0x1d4, 2, 0x18);
      locInput.setText(G.data_477994.getConfig().getLocationName());
      if (G.data_4779b4 !== 0) {
        locInput.setFocused(1);
        locInput.setNextWidget(locInput);
        locInput.setPrevWidget(locInput);
        G.data_477994.setFocusedWidget(locInput);
      } else {
        const locInput3 = this.locationNameInput;
        locInput3.setFocused(0);
        const nameInput3 = this.playerNameInput;
        locInput3.setNextWidget(nameInput3);
        locInput3.setPrevWidget(nameInput3);
        G.data_477994.setFocusedWidget(nameInput3);
      }
      // Slider #1
      const insetSlider = this.viewInsetSlider;
      insetSlider.setMaxValue(0xc8);
      insetSlider.setStep(0x28);
      insetSlider.setValue((0xc8 - G.data_477994.getConfig().getViewInset()) | 0);
      insetSlider.setBarRect(0x190, 0x1b7, 0x2b2, 0x1cb, 0);
      insetSlider.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      insetSlider.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      insetSlider.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      // Slider #2
      const soundSlider = this.soundVolumeSlider;
      soundSlider.setMaxValue(0xf);
      soundSlider.setValue(G.data_477994.getConfig().getSoundVolume());
      soundSlider.setBarRect(0x190, 0x122, 0x2b2, 0x136, 0);
      soundSlider.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      soundSlider.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      soundSlider.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      // Slider #3
      const musicSlider = this.musicVolumeSlider;
      musicSlider.setMaxValue(0xf);
      musicSlider.setValue(G.data_477994.getConfig().getMusicVolume());
      musicSlider.setBarRect(0x190, 0x16c, 0x2b2, 0x180, 0);
      musicSlider.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      musicSlider.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      musicSlider.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      this.lastSoundVolume = soundSlider.getValue() | 0;
      this.lastMusicVolume = musicSlider.getValue() | 0;
      return this;
    }

    // Original: sub_433250 at 0x433250
    // Returns the result of the last text box destructor.
    /** Clears app focus, releases surfaces and palette, and destroys the embedded widgets. */
    destroyPreferencesScreen() {
      const primary = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
      let surface = this.backgroundSurface;
      if (surface !== 0) {
        surface.release();
        this.backgroundSurface = 0;
      }
      surface = this.buttonSurface;
      if (surface !== 0) {
        surface.release();
        this.buttonSurface = 0;
      }
      if (this.palette !== 0) {
        if (primary !== 0) {
          primary.setPalette(0);
        }
        const pal = this.palette;
        pal.release();
        this.palette = 0;
      }
      this.musicVolumeSlider.destructSlider();                        // CScrollBar dtor
      this.soundVolumeSlider.destructSlider();                        // CScrollBar dtor
      this.viewInsetSlider.destructSlider();                         // CScrollBar dtor
      this.locationNameInput.destructTextBox();                         // CTextWidget dtor
      return this.playerNameInput.destructTextBox();                  // CTextWidget dtor
    }

    // Original: sub_4332f0 at 0x4332f0
    // unusedHwnd is never read.
    /** Loads the screen's bitmaps; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const ok = this.loadSurfaces();
      // 0 if ok == 0, else 1
      return ult(ok, 1) ? 0 : 1;
    }

    // Original: sub_433316 at 0x433316
    // If a palette is held (never set, so a dead branch), sets it on the primary surface and reads its entries into a
    // LOGPALETTE to build/delete a GDI palette. Then loads Pics\Preferen.bmp as the background and Pics\PreferBu.bmp
    // as the button surface, sets the buttons' colour key to -1 and hands the button surface to the three sliders.
    // Returns 1, or 0 on failure.
    /** Loads Preferen.bmp and PreferBu.bmp, sets colour key and slider surfaces; returns 1 or 0. */
    loadSurfaces() {
      const dib1 = new CDib();                // stack-local CDib
      dib1.initDib();                                 // CDib ctor
      const dib2 = new CDib();                // stack-local CDib
      dib2.initDib();                                 // CDib ctor
      const primary = G.data_477994.getPrimarySurface();
      const dd = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primary.setPalette(curPal);
        // The 0x408-byte block is a LOGPALETTE (256 entries = 0x404 bytes). The 4 bytes past palPalEntry[255] have no
        // SDK field and are not represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before
        // CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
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
      // "Pics\Preferen.bmp"
      let bmpSurface = ddLoadBitmap(dd, 0x4889c4, 0, 0);
      this.backgroundSurface = bmpSurface;
      if (bmpSurface === 0) {
        // "Couldn't load surface Pics\Preferen.bmp"
        appendErrorLog(0x4889e8, 0);
        dib2.destructDib();                               // CDib dtor
        dib1.destructDib();                               // CDib dtor
        return 0;
      }
      // "Pics\PreferBu.bmp"
      bmpSurface = ddLoadBitmap(dd, 0x4889d6, 0, 0);
      this.buttonSurface = bmpSurface;
      if (bmpSurface === 0) {
        // "Couldn't load surface Pics\PreferBu.bmp"
        appendErrorLog(0x488a10, 0);
        dib2.destructDib();                               // CDib dtor
        dib1.destructDib();                               // CDib dtor
        return 0;
      }
      ddSetColorKey(bmpSurface, -1);
      this.viewInsetSlider.setSourceSurface(this.buttonSurface);
      this.soundVolumeSlider.setSourceSurface(this.buttonSurface);
      this.musicVolumeSlider.setSourceSurface(this.buttonSurface);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      return 1;
    }

    // Original: sub_4334b7 at 0x4334b7
    // Updates the three sliders, blits the background and the hovered button, draws the five widgets, pushes changed
    // sound / music values to the app (plus sound 9) and the CD audio, and with the "-name" command-line flag
    // (G.data_4779b4) draws string-table text 0xd/0 inside a GetDC/ReleaseDC pair. Returns the result of the last
    // call (tracked in `result`; callers ignore it).
    /** Draws background, hovered button and widgets; applies changed slider values to app and CD audio. */
    drawScreen() {
      const backBuffer = G.data_477994.getBackBuffer();
      this.viewInsetSlider.autoRepeatPressedButton();
      this.soundVolumeSlider.autoRepeatPressedButton();
      let result = this.musicVolumeSlider.autoRepeatPressedButton();
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      srcRect.field_0x0 = 0;
      srcRect.field_0x4 = 0;
      srcRect.field_0x8 = 0x320;
      srcRect.field_0xc = 0x258;
      if (backBuffer === 0) {
        return result;
      }
      if (this.backgroundSurface === 0) {
        return result;
      }
      if (this.buttonSurface === 0) {
        return result;
      }
      G.data_477994.clearScreen(0, 0, 0);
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
      const hovered = this.hoveredButton;
      if (!(hovered < 0)) {
        // BltFast destination x / y. For hoveredButton >= 2 the original would blit with them unwritten, but that
        // cannot happen: hoveredButton is written only by the ctor (-1) and handleMouseMove (-1/0/1). 0 is only a
        // placeholder.
        let dstX = 0;
        let dstY = 0;
        if (hovered === 0) {
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = 0;
          srcRect.field_0x8 = 0xc8;
          srcRect.field_0xc = 0x2a;
          dstX = ro_i32(0x4889a4);
          dstY = ro_i32(0x4889a8);
        } else if (hovered === 1) {
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = 0x54;
          srcRect.field_0x8 = 0xc8;
          srcRect.field_0xc = 0x7e;
          dstX = ro_i32(0x4889b4);
          dstY = ro_i32(0x4889b8);
        }
        // buttonSurface is re-read every pass
        for (;;) {
          hr = backBuffer.bltFast(dstX, dstY, this.buttonSurface, srcRect, 1);
          if (hr === 0) break;
          if ((hr | 0) === (0x887601c2 | 0)) {
            hr = restoreAppSurfaces();
            if (hr !== 0) break;
          }
          if ((hr | 0) !== (0x8876021c | 0)) break;
        }
      }
      const w_10 = this.playerNameInput;
      w_10.draw();                             // CTextWidget slot 0
      const w_58 = this.locationNameInput;
      w_58.draw();                             // CTextWidget slot 0
      const w_a0 = this.viewInsetSlider;
      w_a0.draw();                             // CScrollBar slot 0
      const soundSlider = this.soundVolumeSlider;
      soundSlider.draw();                           // CScrollBar slot 0
      const w_1e0 = this.musicVolumeSlider;
      w_1e0.draw();                           // CScrollBar slot 0
      result = soundSlider.getValue();
      if ((result | 0) !== this.lastSoundVolume) {
        result = soundSlider.getValue();
        this.lastSoundVolume = result | 0;
        G.data_477994.setSoundVolume(result);
        result = G.data_477994.playSound(9, 0);
      }
      result = this.musicVolumeSlider.getValue();
      if ((result | 0) !== this.lastMusicVolume) {
        result = this.musicVolumeSlider.getValue();
        this.lastMusicVolume = result | 0;
        result = G.data_4a0e54.setMusicLevel(result);
      }
      if (G.data_4779b4 !== 0) {
        const hdcRef = localRef(0);                       // HDC out-param (written by GetDC before any read)
        result = backBuffer.getDC(hdcRef);
        if (result === 0) {
          const str = G.data_4a0cc0.getString(0xd, 0);
          drawShadowedTextAligned(hdcRef.get(), str, 0x2d0, 0x91, 0x32, 3, 2);
          // drawShadowedTextAligned returns nothing; result is overwritten by ReleaseDC below.
          result = backBuffer.releaseDC(hdcRef.get());
        }
      }
      return result;                                         // the result of the last call on the path
    }

    // Original: sub_433705 at 0x433705
    // x and y are read as 16-bit values and compared signed against the int32 RECT table 0x4889a4.
    // Returns 0, or 1 after one of the two buttons was pressed (button 0 first writes the settings back to the profile
    // and saves it to "Capone.config").
    /** Focuses a clicked text box, presses OK/Cancel (OK saves config) returning 1, or forwards to sliders. */
    handleMouseDown(x: number, y: number) {
      const px = uint16(x);
      const py = uint16(y);
      const primary = G.data_477994.getPrimarySurface();
      if (this.playerNameInput.containsPoint(px, py) !== 0 && G.data_4779b4 === 0) {
        const focused = G.data_477994.getFocusedWidget();
        if (focused !== 0) {
          focused.setFocused(0);
        }
        const nameInput = this.playerNameInput;
        G.data_477994.setFocusedWidget(nameInput);
        nameInput.setFocused(1);
        G.data_477994.playSound(0, 0);
        return 0;
      }
      if (this.locationNameInput.containsPoint(px, py) !== 0) {
        const focused2 = G.data_477994.getFocusedWidget();
        if (focused2 !== 0) {
          focused2.setFocused(0);
        }
        const locInput = this.locationNameInput;
        G.data_477994.setFocusedWidget(locInput);
        locInput.setFocused(1);
        G.data_477994.playSound(0, 0);
        return 0;
      }
      // rectPtr points at RECT[i].bottom of the RECT[2] table 0x4889a4 (stride 0x10)
      let rectPtr = 0x4889b0;
      do {
        if (!(ro_i32(rectPtr - 0xc) > px) && !(px > ro_i32(rectPtr - 4)) && !(py < ro_i32(rectPtr - 8)) &&
          !(py > ro_i32(rectPtr))) {
          G.data_477994.setFocusedWidget(0);
          const button = (rectPtr - 0x4889b0) >>> 4;
          if (button === 0) {
            const cfg = G.data_477994.getConfig();
            cfg.setPlayerName(this.playerNameInput.getText());
            cfg.setViewInset((0xc8 - this.viewInsetSlider.getValue()) | 0);
            cfg.setSoundVolume(this.soundVolumeSlider.getValue());
            cfg.setMusicVolume(this.musicVolumeSlider.getValue());
            cfg.setLocationName(this.locationNameInput.getText());
            // read-only ptr → 0x47799c "Capone.config"
            cfg.saveConfigFile(ro_u32(0x4779ac));
          }
          const srcRect = zeroInit({}, 'W32_RECT');        // stack-local SDK struct
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = (Math.imul(button, 0x54) + 0x2a) | 0;
          srcRect.field_0x8 = 0xc8;
          srcRect.field_0xc = (srcRect.field_0x4 + 0x2a) | 0;
          const off = button << 4;
          // BltFast; result unused
          primary.bltFast(ro_i32(0x4889a4 + off), ro_i32(0x4889a8 + off), this.buttonSurface, srcRect, 0x11);
          Sleep(0xfa);
          return 1;
        }
        rectPtr = (rectPtr + 0x10) | 0;
      } while (ult(rectPtr, 0x4889d0));
      if (this.viewInsetSlider.handleMouseDown(px, py) === 0) {
        if (this.soundVolumeSlider.handleMouseDown(px, py) === 0) {
          this.musicVolumeSlider.handleMouseDown(px, py);
        }
      }
      return 0;
    }

    // Original: sub_433986 at 0x433986
    // x and y are read as 16-bit values. Returns the last slider's result.
    /** Forwards a mouse-button release (x, y, 1) to the three sliders. */
    handleMouseUp(x: number, y: number) {
      const px = uint16(x);
      const py = uint16(y);
      this.viewInsetSlider.dragThumb(px, py, 1);
      this.soundVolumeSlider.dragThumb(px, py, 1);
      return this.musicVolumeSlider.dragThumb(px, py, 1);
    }

    // Original: sub_4339e7 at 0x4339e7
    // x and y are read as 16-bit values. Hit-tests the 2 button RECTs at 0x4889a4 (the last hit wins), plays sound 9
    // when the hovered button changes to another button, stores it and forwards (x, y, 0) to the three sliders.
    // Returns the last slider's result.
    /** Updates the hovered button (sound on change) and forwards the move to the three sliders. */
    handleMouseMove(x: number, y: number) {
      const px = uint16(x);
      const py = uint16(y);
      let hovered = -1;
      let i = 0;
      let rectPtr = 0x4889b0;                                 // RECT[0].bottom of table 0x4889a4
      do {
        if (!(ro_i32(rectPtr - 0xc) > px) && !(px > ro_i32(rectPtr - 4)) && !(py < ro_i32(rectPtr - 8)) &&
          !(py > ro_i32(rectPtr))) {
          hovered = i;
        }
        rectPtr = (rectPtr + 0x10) | 0;
        i = (i + 1) | 0;
      } while (ult(i, 2));
      if (hovered !== -1 && this.hoveredButton !== hovered) {
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hovered;
      this.viewInsetSlider.dragThumb(px, py, 0);
      this.soundVolumeSlider.dragThumb(px, py, 0);
      return this.musicVolumeSlider.dragThumb(px, py, 0);
    }

    // Original: sub_433ab3 at 0x433ab3
    // The reload result is discarded. Returns the last Restore result.
    /** Restores both DirectDraw surfaces and reloads the bitmaps when both succeed. */
    restoreSurfaces() {
      let surface = this.backgroundSurface;
      let hr = surface.restore();
      if (hr === 0) {
        surface = this.buttonSurface;
        hr = surface.restore();
        if (hr === 0) {
          this.loadSurfaces();
        }
      }
      return hr;
    }
}

