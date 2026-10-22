// CPreferencesScreen.js — CPreferencesScreen (no vtable, 0x288 bytes; ctor sub_432ee0), batch B_432ee0.
// Layout: docs/specs/structs/_layouts.json "CPreferencesScreen"; spec UIObjectsBig.md §CPreferencesScreen (lines 721-772).
// Strict port of: sub_432ee0, sub_433250, sub_4332f0, sub_433316, sub_4334b7, sub_433705, sub_433986, sub_4339e7,
// sub_433ab3.
//
// Representations used in this file:
//  - +0x10 / +0x58 are nested CTextWidget objects, +0xa0 / +0x140 / +0x1e0 nested CTextWidget2 objects (zeroInit'ed
//    by the allocation site, X2). `lea ecx,[this+off]` → `this.field_0xoff`.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore,
//    +0x7c SetPalette. IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); CD-audio object = G.data_4a0e54 (_globals.md 0x4a0e54, embedded CCDAudio); flag G.data_4779b4
//    (_globals.md 0x4779b4, "-name" command-line switch).
//  - Read-only image data (_globals.md §B.1): 0x4889a4 is RECT[2] (left, top, right, bottom; stride 0x10) of the two
//    buttons; the hit-test loops walk it with a pointer to the `bottom` member (start 0x4889b0, end bound 0x4889d0).
//    0x4779ac is a read-only char* (→ 0x47799c "Capone.config"), passed as its value (ro_u32).
//  - Win32 imports are host shims named after the import: IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { fieldPtr, lo16u, localRef, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// CPreferencesScreen has no vtable; its member functions are methods of this class (create one with new CPreferencesScreen()).
export class CPreferencesScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_432ee0 at 0x432ee0
    // ctor. __thiscall/fastcall: ecx = this (@0x432ee7), plain `ret` (0x43324c). Returns this (0x433246).
    /** Constructs the two name text boxes and three volume/speed sliders from the app config. */
    initPreferencesScreen(): any {
      this.playerNameInput.initTextWidget();                         // CTextWidget ctor
      this.locationNameInput.initTextWidget();                         // CTextWidget ctor
      this.viewInsetSlider.initTextWidget2();                         // CTextWidget2 ctor
      this.soundVolumeSlider.initTextWidget2();                        // CTextWidget2 ctor
      this.musicVolumeSlider.initTextWidget2();                        // CTextWidget2 ctor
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
      // Slider #1 (+0xa0)
      const insetSlider = this.viewInsetSlider;
      insetSlider.setMaxValue(0xc8);
      insetSlider.setStep(0x28);
      insetSlider.setValue((0xc8 - G.data_477994.getConfig().getViewInset()) | 0);
      insetSlider.setBarRect(0x190, 0x1b7, 0x2b2, 0x1cb, 0);
      insetSlider.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      insetSlider.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      insetSlider.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      // Slider #2 (+0x140)
      const soundSlider = this.soundVolumeSlider;
      soundSlider.setMaxValue(0xf);
      soundSlider.setValue(G.data_477994.getConfig().getSoundVolume());
      soundSlider.setBarRect(0x190, 0x122, 0x2b2, 0x136, 0);
      soundSlider.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      soundSlider.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      soundSlider.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      // Slider #3 (+0x1e0)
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
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x433255), plain `ret` (0x4332ed). Clears the app's focused widget,
    // releases both surfaces and the palette, then destroys the embedded widgets. Returns sub_406114's eax.
    /** Clears app focus, releases surfaces and palette, and destroys the embedded widgets. */
    destroyPreferencesScreen(): any {
      const primary = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
      let surface: any = this.backgroundSurface;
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
      this.musicVolumeSlider.destructSlider();                        // CTextWidget2 dtor
      this.soundVolumeSlider.destructSlider();                        // CTextWidget2 dtor
      this.viewInsetSlider.destructSlider();                         // CTextWidget2 dtor
      this.locationNameInput.destructTextBox();                         // CTextWidget dtor
      return this.playerNameInput.destructTextBox();                  // CTextWidget dtor
    }

    // Original: sub_4332f0 at 0x4332f0
    // __thiscall: ecx = this (spilled @0x4332f4), one stack slot s0 (ret 4 @0x433313), never read.
    // The `push eax` @0x4332f3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the screen's bitmaps; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: any): any {
      G.data_477994.getPrimarySurface();
      const ok = this.loadSurfaces();
      // inc eax → 0 if eax == 0, else 1
      return ult(ok, 1) ? 0 : 1;
    }

    // Original: sub_433316 at 0x433316
    // Loader. __thiscall: ecx = this (@0x43331e), plain `ret` (0x43338d/0x433468/0x43348f/0x4334b6).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\Preferen.bmp into +0x0 and
    // Pics\PreferBu.bmp into +0x4, sets the buttons' colour key to -1 and hands +0x4 to the three sliders.
    // Returns 1, or 0 on failure.
    /** Loads Preferen.bmp and PreferBu.bmp, sets colour key and slider surfaces; returns 1 or 0. */
    loadSurfaces(): any {
      const dib1 = new CDib();                // [ebp-0x28] stack CDib (decision X2 for stack-local structs)
      dib1.initDib();                                 // CDib ctor
      const dib2 = new CDib();                // [ebp-0x20] stack CDib (decision X2 for stack-local structs)
      dib2.initDib();                                 // CDib ctor
      const primary = G.data_477994.getPrimarySurface();
      const dd = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primary.setPalette(curPal);
        // mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x433368). The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        palObj.getEntries(0, 0, 0x100, fieldPtr(logPal, 0x4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
        // pops the sub_46af0c argument
      }
      // "Pics\Preferen.bmp", _globals.md B.4
      // 4 slots pushed, passed literally per _abi.json s0..s3
      let bmpSurface: any = ddLoadBitmap(dd, 0x4889c4, 0, 0);
      this.backgroundSurface = bmpSurface;
      if (bmpSurface === 0) {
        // "Couldn't load surface Pics\Preferen.bmp", _globals.md B.4
        appendErrorLog(0x4889e8, 0);
        dib2.destructDib();                               // CDib dtor
        dib1.destructDib();                               // CDib dtor
        // pops the sub_437280 arguments
        return 0;
      }
      // "Pics\PreferBu.bmp", _globals.md B.4
      // 4 slots pushed, as above
      bmpSurface = ddLoadBitmap(dd, 0x4889d6, 0, 0);
      // mov [ebp-0x4], ecx (var_4 = &this->+0x4, a local alias;
      // each `push dword [eax]` below re-reads ebx.buttonSurface (+0x4) through it)
      this.buttonSurface = bmpSurface;
      if (bmpSurface === 0) {
        // "Couldn't load surface Pics\PreferBu.bmp", _globals.md B.4
        appendErrorLog(0x488a10, 0);
        dib2.destructDib();                               // CDib dtor
        dib1.destructDib();                               // CDib dtor
        // pops the sub_437280 arguments
        return 0;
      }
      ddSetColorKey(bmpSurface, -1);
      this.viewInsetSlider.setSourceSurface(this.buttonSurface);
      this.soundVolumeSlider.setSourceSurface(this.buttonSurface);
      this.musicVolumeSlider.setSourceSurface(this.buttonSurface);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      // pops the sub_407ce7 arguments
      return 1;
    }

    // Original: sub_4334b7 at 0x4334b7
    // Draw. __thiscall: ecx = this (@0x4334c0), plain `ret` (0x4336f3, the only exit). Updates the three sliders, blits
    // the background and the hovered button, draws the five widgets, pushes changed slider #2 / #3 values to the app
    // (sub_41e9c0 + sound 9) and the CD audio (sub_460a44), and with the "-name" flag draws string-table text 0xd/0
    // inside a GetDC/ReleaseDC pair. Returns whatever eax holds at 0x4336ed (tracked in `eax` below; callers ignore it).
    /** Draws background, hovered button and widgets; applies changed slider values to app and CD audio. */
    drawScreen(): any {
      const backBuffer = G.data_477994.getBackBuffer();
      this.viewInsetSlider.autoRepeatPressedButton();
      this.soundVolumeSlider.autoRepeatPressedButton();
      let result: any = this.musicVolumeSlider.autoRepeatPressedButton();
      // [ebp-0x28] RECT: +0x0 left [ebp-0x28], +0x4 top [ebp-0x24], +0x8 right [ebp-0x20], +0xc bottom [ebp-0x1c]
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
      let hr: any;
      for (;;) {
        hr = backBuffer.bltFast(0, 0, this.backgroundSurface, srcRect, 0);
        if (hr === 0) break;
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();
          if (hr !== 0) break;                           // else fall to 0x433560
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      const hovered = this.hoveredButton;
      if (!(hovered < 0)) {                                   // sign of ecx - 0
        // [ebp-0x14] / [ebp-0x10]: BltFast destination x / y.
        // For hoveredButton (+0xc) >= 2 the original would reach 0x4335ca with [ebp-0x14]/[ebp-0x10] unwritten, but that cannot
        // happen: +0xc is written only by the ctor (-1, 0x432f24) and sub_4339e7 (edi = -1/0/1, 0x433a2d)
        // (UIObjectsBig.md CPreferencesScreen +0xc writers). 0 is only a placeholder.
        let dstX: any = 0;
        let dstY: any = 0;
        if (hovered === 0) {
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = 0;
          srcRect.field_0x8 = 0xc8;
          srcRect.field_0xc = 0x2a;
          dstX = ro_i32(0x4889a4);
          dstY = ro_i32(0x4889a8);
        } else if (hovered === 1) {                           // else jmp 0x4335ca
          srcRect.field_0x0 = 0;
          srcRect.field_0x4 = 0x54;
          srcRect.field_0x8 = 0xc8;
          srcRect.field_0xc = 0x7e;
          dstX = ro_i32(0x4889b4);
          dstY = ro_i32(0x4889b8);
        }
        // local alias of &this->+0x4, re-read every pass
        for (;;) {
          hr = backBuffer.bltFast(dstX, dstY, this.buttonSurface, srcRect, 1);
          if (hr === 0) break;
          if ((hr | 0) === (0x887601c2 | 0)) {
            hr = restoreAppSurfaces();
            if (hr !== 0) break;
          }
          // else fall to 0x433608
          if ((hr | 0) !== (0x8876021c | 0)) break;
        }
      }
      const w_10 = this.playerNameInput;
      w_10.draw();                             // CTextWidget slot 0
      const w_58 = this.locationNameInput;
      w_58.draw();                             // CTextWidget slot 0
      const w_a0 = this.viewInsetSlider;
      w_a0.draw();                             // CTextWidget2 slot 0
      const soundSlider = this.soundVolumeSlider;
      soundSlider.draw();                           // CTextWidget2 slot 0
      const w_1e0 = this.musicVolumeSlider;
      w_1e0.draw();                           // CTextWidget2 slot 0
      result = soundSlider.getValue();
      if ((result | 0) !== this.lastSoundVolume) {
        // call sub_419060 with ecx still = this+0x140 (sub_419060 @0x419060 does not modify ecx)
        result = soundSlider.getValue();
        this.lastSoundVolume = result | 0;
        G.data_477994.setSoundVolume(result);
        result = G.data_477994.playSound(9, 0);
      }
      result = this.musicVolumeSlider.getValue();
      if ((result | 0) !== this.lastMusicVolume) {
        // call sub_419060 with ecx still = this+0x1e0 (sub_419060 does not modify ecx)
        result = this.musicVolumeSlider.getValue();
        this.lastMusicVolume = result | 0;
        result = G.data_4a0e54.setMusicLevel(result);
      }
      if (G.data_4779b4 !== 0) {
        const hdcRef = localRef(0);                       // [ebp-0x18] HDC out-param (written by GetDC before any read)
        result = backBuffer.getDC(hdcRef);
        if (result === 0) {
          // Stack sharing: 0x4336b7..0x4336c9 push 2; push 3; push 0x32; push 0x91; push 0x2d0; push 0; push 0xd.
          // sub_467000 (ret 8) pops only 0xd and 0; the remaining 0x2d0, 0x91, 0x32, 3, 2 become slots s2..s6 of sub_41a648.
          const str = G.data_4a0cc0.getString(0xd, 0);
          // not read: _abi.json has no ecx
          drawShadowedTextAligned(hdcRef.get(), str, 0x2d0, 0x91, 0x32, 3, 2);
          // sub_41a648 returns none (eax stale); eax is overwritten by ReleaseDC below.
          result = backBuffer.releaseDC(hdcRef.get());
        }
      }
      return result;                                         // eax as left by the last call on the path
    }

    // Original: sub_433705 at 0x433705
    // Click. __thiscall: ecx = this (@0x43370e), two stack slots s0 = x, s1 = y (each read as a word @0x433710 /
    // 0x433714 and zero-extended with movzx; compares against the int32 RECT table 0x4889a4 are signed jl/jg; ret 8).
    // Returns 0, or 1 after one of the two buttons was pressed (button 0 first writes the settings back to the profile
    // and saves it to "Capone.config").
    /** Focuses a clicked text box, presses OK/Cancel (OK saves config) returning 1, or forwards to sliders. */
    handleMouseDown(x: any, y: any): any {
      const px = lo16u(x);
      const py = lo16u(y);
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
      // edx points at RECT[i].bottom of the RECT[2] table 0x4889a4 (stride 0x10)
      let rectPtr: any = 0x4889b0;
      do {
        // cmp [edx-0xc] (left), eax; jg next; jg next
        //                     movzx ecx, bx; cmp ecx, [edx-0x8] (top); jl next; cmp ecx, [edx] (bottom); jg next (all signed)
        if (!(ro_i32(rectPtr - 0xc) > px) && !(px > ro_i32(rectPtr - 0x4)) && !(py < ro_i32(rectPtr - 0x8)) &&
          !(py > ro_i32(rectPtr))) {
          G.data_477994.setFocusedWidget(0);
          // edx survives the call: sub_4072c0 (0x4072c0..0x4072d6) never writes edx.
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
          // [ebp-0x2c] RECT: +0x0 left [ebp-0x2c], +0x4 top [ebp-0x28], +0x8 right [ebp-0x24], +0xc bottom [ebp-0x20]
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
    // Mouse button down. __thiscall: ecx = this (@0x43398f), two stack slots s0 = x, s1 = y (each read as a word
    // @0x433991 / 0x433995, zero-extended with movzx; ret 8). Forwards (x, y, 1) to the three sliders. Returns the last
    // sub_406c00's eax.
    /** Forwards a mouse-button release (x, y, 1) to the three sliders. */
    handleMouseUp(x: any, y: any): any {
      const px = lo16u(x);
      const py = lo16u(y);
      this.viewInsetSlider.dragThumb(px, py, 1);
      this.soundVolumeSlider.dragThumb(px, py, 1);
      return this.musicVolumeSlider.dragThumb(px, py, 1);
    }

    // Original: sub_4339e7 at 0x4339e7
    // Mouse move. __thiscall: ecx = this (spilled @0x4339f0), two stack slots s0 = x, s1 = y (each read as a word
    // @0x4339f3 / 0x4339f7, zero-extended with movzx; ret 8). Hit-tests the 2 button RECTs at 0x4889a4 (the last hit
    // wins), plays sound 9 when the hovered button changes to another button, stores it in +0xc and forwards (x, y, 0)
    // to the three sliders. Returns the last sub_406c00's eax.
    /** Updates the hovered button (sound on change) and forwards the move to the three sliders. */
    handleMouseMove(x: any, y: any): any {
      const px = lo16u(x);
      const py = lo16u(y);
      let hovered: any = -1;
      let i: any = 0;
      let rectPtr: any = 0x4889b0;                                 // RECT[0].bottom of table 0x4889a4
      do {
        // jg next
        //                     (right); jg next; movzx eax, bx; cmp eax, [edx-0x8] (top); jl next; cmp eax, [edx] (bottom);
        //                     jg next (all signed)
        if (!(ro_i32(rectPtr - 0xc) > px) && !(px > ro_i32(rectPtr - 0x4)) && !(py < ro_i32(rectPtr - 0x8)) &&
          !(py > ro_i32(rectPtr))) {
          hovered = i;
        }
        rectPtr = (rectPtr + 0x10) | 0;
        i = (i + 1) | 0;
      } while (ult(i, 2));                              // else jmp 0x433a0f
      if (hovered !== -1 && this.hoveredButton !== hovered) {
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hovered;
      this.viewInsetSlider.dragThumb(px, py, 0);
      this.soundVolumeSlider.dragThumb(px, py, 0);
      return this.musicVolumeSlider.dragThumb(px, py, 0);
    }

    // Original: sub_433ab3 at 0x433ab3
    // Restore. __thiscall: ecx = this (@0x433ab8), plain `ret` (0x433ae3). Calls Restore (IDirectDrawSurface slot 0x6c)
    // on both surfaces; when both succeed (return 0) it reloads the bitmaps via sub_433316 (result discarded).
    // Returns the last Restore result (esi).
    /** Restores both DirectDraw surfaces and reloads the bitmaps when both succeed. */
    restoreSurfaces(): any {
      let surface: any = this.backgroundSurface;
      let hr: any = surface.restore();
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

