// CPreferencesScreen.js — CPreferencesScreen (no vtable, 0x288 bytes; ctor sub_432ee0), batch B_432ee0.
// Layout: docs/specs/structs/_layouts.json "CPreferencesScreen"; spec UIObjectsBig.md §CPreferencesScreen (lines 721-772).
// Strict port of: sub_432ee0, sub_433250, sub_4332f0, sub_433316, sub_4334b7, sub_433705, sub_433986, sub_4339e7,
// sub_433ab3.
//
// Representations used in this file (_conventions.md §4, §11, §12):
//  - +0x10 / +0x58 are nested CTextWidget objects, +0xa0 / +0x140 / +0x1e0 nested CTextWidget2 objects (zeroInit'ed
//    by the allocation site, X2). `lea ecx,[this+off]` → `this.field_0xoff`.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore,
//    +0x7c SetPalette. IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0); CD-audio object = G.data_4a0e54 (_globals.md 0x4a0e54, embedded CCDAudio); flag G.data_4779b4
//    (_globals.md 0x4779b4, "-name" command-line switch).
//  - Read-only image data (_globals.md §B.1): 0x4889a4 is RECT[2] (left, top, right, bottom; stride 0x10) of the two
//    buttons; the hit-test loops walk it with a pointer to the `bottom` member (start 0x4889b0, end bound 0x4889d0).
//    0x4779ac is a read-only char* (→ 0x47799c "Capone.config"), passed as its value (ro_u32).
//  - Win32 imports are host shims named after the import (§8): IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
// Faithful port; see docs/specs/structs/_conventions.md.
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


    // Port of sub_432ee0 — PseudoC-result/sub_432ee0.c; ghidra fcn.00432ee0.c; disasm 0x432ee0
    // ctor. __thiscall/fastcall: ecx = this (@0x432ee7), plain `ret` (0x43324c). Returns this (0x433246).
    /** Constructs the two name text boxes and three volume/speed sliders from the app config. */
    initPreferencesScreen(): any {
      this.playerNameInput.initTextWidget();                         // 0x432ee9..0x432eec: lea ecx, [ebx+0x10]; call sub_4060a1 (CTextWidget ctor)
      this.locationNameInput.initTextWidget();                         // 0x432ef1..0x432ef4: lea ecx, [ebx+0x58]; call sub_4060a1 (CTextWidget ctor)
      this.viewInsetSlider.initTextWidget2();                         // 0x432ef9..0x432eff: lea ecx, [ebx+0xa0]; call sub_406996 (CTextWidget2 ctor)
      this.soundVolumeSlider.initTextWidget2();                        // 0x432f04..0x432f0a: lea ecx, [ebx+0x140]; call sub_406996 (CTextWidget2 ctor)
      this.musicVolumeSlider.initTextWidget2();                        // 0x432f0f..0x432f15: lea ecx, [ebx+0x1e0]; call sub_406996 (CTextWidget2 ctor)
      this.backgroundSurface = 0;                                  // 0x432f1a..0x432f1c: xor eax, eax; mov [ebx], eax
      this.buttonSurface = 0;                                  // 0x432f1e: mov [ebx+0x4], eax
      this.palette = 0;                                  // 0x432f21: mov [ebx+0x8], eax
      this.hoveredButton = -1;                                 // 0x432f24: mov dword [ebx+0xc], 0xffffffff
      // 0x432f2b..0x432f46: push 0x18; push 0x2; push 0x1d4; push 0x8b; push 0x12e; push 0x13; lea ecx, [ebx+0x10];
      //                     mov [ebp-0x24], ecx; call sub_4068a6
      const var_24 = this.playerNameInput;
      var_24.initLayout(0x13, 0x12e, 0x8b, 0x1d4, 2, 0x18);
      // 0x432f4b..0x432f61: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_414e20; push eax; ecx = [ebp-0x24];
      //                     call sub_406960
      var_24.setText(G.data_477994.getConfig().getPlayerName());
      if (G.data_4779b4 !== 0) {                          // 0x432f66..0x432f6d: cmp dword [0x4779b4], 0x0; je 0x432f91
        var_24.setFocused(0);                            // 0x432f6f..0x432f74: push 0x0; ecx = [ebp-0x24]; call sub_4072e0
        var_24.setNextWidget(var_24);                       // 0x432f79..0x432f7f: eax = [ebp-0x24]; push eax; ecx = eax; call sub_418fe0
        var_24.setPrevWidget(var_24);                       // 0x432f84..0x432f8a: eax = [ebp-0x24]; push eax; ecx = eax; call sub_419000
      } else {
        const var_20 = this.playerNameInput;                    // 0x432f93..0x432f96: lea ecx, [ebx+0x10]; mov [ebp-0x20], ecx
        var_20.setFocused(1);                            // 0x432f91..0x432f99: push 0x1; call sub_4072e0
        const var_1c = this.locationNameInput;                    // 0x432f9e..0x432fa5: lea eax, [ebx+0x58]; mov [ebp-0x1c], eax
        var_20.setNextWidget(var_1c);                       // 0x432fa1..0x432fa8: push eax; ecx = [ebp-0x20]; call sub_418fe0
        var_20.setPrevWidget(var_1c);                       // 0x432fad..0x432fb4: push [ebp-0x1c]; ecx = [ebp-0x20]; call sub_419000
      }
      // 0x432fb9..0x432fd4: push 0x18; push 0x2; push 0x1d4; push 0xd4; push 0x12e; push 0x9; lea ecx, [ebx+0x58];
      //                     mov [ebp-0x18], ecx; call sub_4068a6
      const var_18 = this.locationNameInput;
      var_18.initLayout(9, 0x12e, 0xd4, 0x1d4, 2, 0x18);
      // 0x432fd9..0x432fef: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_41eeb0; push eax; ecx = [ebp-0x18];
      //                     call sub_406960
      var_18.setText(G.data_477994.getConfig().getLocationName());
      if (G.data_4779b4 !== 0) {                          // 0x432ff4..0x432ffb: cmp dword [0x4779b4], 0x0; je 0x43302e
        var_18.setFocused(1);                            // 0x432ffd..0x433002: push 0x1; ecx = [ebp-0x18]; call sub_4072e0
        var_18.setNextWidget(var_18);                       // 0x433007..0x43300d: eax = [ebp-0x18]; push eax; ecx = eax; call sub_418fe0
        var_18.setPrevWidget(var_18);                       // 0x433012..0x433018: eax = [ebp-0x18]; push eax; ecx = eax; call sub_419000
        G.data_477994.setFocusedWidget(var_18);                // 0x43301d..0x433027: push [ebp-0x18]; ecx = [0x477994]; call sub_4072c0
      } else {
        const var_14 = this.locationNameInput;                    // 0x433030..0x433033: lea ecx, [ebx+0x58]; mov [ebp-0x14], ecx
        var_14.setFocused(0);                            // 0x43302e..0x433036: push 0x0; call sub_4072e0
        const var_10 = this.playerNameInput;                    // 0x43303b..0x433042: lea eax, [ebx+0x10]; mov [ebp-0x10], eax
        var_14.setNextWidget(var_10);                       // 0x43303e..0x433045: push eax; ecx = [ebp-0x14]; call sub_418fe0
        var_14.setPrevWidget(var_10);                       // 0x43304a..0x433051: push [ebp-0x10]; ecx = [ebp-0x14]; call sub_419000
        G.data_477994.setFocusedWidget(var_10);                // 0x433056..0x433060: push [ebp-0x10]; ecx = [0x477994]; call sub_4072c0
      }
      // Slider #1 (+0xa0)
      const var_c = this.viewInsetSlider;                       // 0x43306a..0x433070: lea ecx, [ebx+0xa0]; mov [ebp-0xc], ecx
      var_c.setMaxValue(0xc8);                            // 0x433065..0x433073: push 0xc8; call sub_418f40
      var_c.setStep(0x28);                            // 0x433078..0x43307d: push 0x28; ecx = [ebp-0xc]; call sub_418f80
      // 0x433082..0x4330a3: mov eax, 0xc8; push eax; ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_414b60;
      //                     mov ecx, eax; pop eax; sub eax, ecx; push eax; ecx = [ebp-0xc]; call sub_418f60
      var_c.setValue((0xc8 - G.data_477994.getConfig().getViewInset()) | 0);
      // 0x4330a8..0x4330c1: push 0; push 0x1cb; push 0x2b2; push 0x1b7; push 0x190; ecx = [ebp-0xc]; call sub_406d24
      var_c.setBarRect(0x190, 0x1b7, 0x2b2, 0x1cb, 0);
      // 0x4330c6..0x4330d7: push 0xbc; push 0x3c; push 0xa8; push 0x28; call sub_406db0
      var_c.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      // 0x4330dc..0x4330ef: push 0x14; push 0xbc; push 0x14; push 0xa8; push 0x0; call sub_406e32
      var_c.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      // 0x4330f4..0x433107: push 0x14; push 0xbc; push 0x50; push 0xa8; push 0x3c; call sub_406ed0
      var_c.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      // Slider #2 (+0x140)
      const var_8 = this.soundVolumeSlider;                      // 0x43310e..0x433114: lea ecx, [ebx+0x140]; mov [ebp-0x8], ecx
      var_8.setMaxValue(0xf);                             // 0x43310c..0x433117: push 0xf; call sub_418f40
      // 0x43311c..0x433132: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_41ef70; push eax; ecx = [ebp-0x8];
      //                     call sub_418f60
      var_8.setValue(G.data_477994.getConfig().getSoundVolume());
      // 0x433137..0x433150: push 0; push 0x136; push 0x2b2; push 0x122; push 0x190; call sub_406d24
      var_8.setBarRect(0x190, 0x122, 0x2b2, 0x136, 0);
      // 0x433155..0x433166: push 0xbc; push 0x3c; push 0xa8; push 0x28; call sub_406db0
      var_8.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      // 0x43316b..0x43317e: push 0x14; push 0xbc; push 0x14; push 0xa8; push 0x0; call sub_406e32
      var_8.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      // 0x433183..0x433196: push 0x14; push 0xbc; push 0x50; push 0xa8; push 0x3c; call sub_406ed0
      var_8.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      // Slider #3 (+0x1e0)
      const var_4 = this.musicVolumeSlider;                      // 0x43319d..0x4331a3: lea ecx, [ebx+0x1e0]; mov [ebp-0x4], ecx
      var_4.setMaxValue(0xf);                             // 0x43319b..0x4331a6: push 0xf; call sub_418f40
      // 0x4331ab..0x4331c1: ecx = [0x477994]; call sub_414b40; ecx = eax; call sub_41ef50; push eax; ecx = [ebp-0x4];
      //                     call sub_418f60
      var_4.setValue(G.data_477994.getConfig().getMusicVolume());
      // 0x4331c6..0x4331df: push 0; push 0x180; push 0x2b2; push 0x16c; push 0x190; call sub_406d24
      var_4.setBarRect(0x190, 0x16c, 0x2b2, 0x180, 0);
      // 0x4331e4..0x4331f5: push 0xbc; push 0x3c; push 0xa8; push 0x28; call sub_406db0
      var_4.setThumbSrcRect(0x28, 0xa8, 0x3c, 0xbc);
      // 0x4331fa..0x43320d: push 0x14; push 0xbc; push 0x14; push 0xa8; push 0x0; call sub_406e32
      var_4.setDecButtonSrcRects(0, 0xa8, 0x14, 0xbc, 0x14);
      // 0x433212..0x433225: push 0x14; push 0xbc; push 0x50; push 0xa8; push 0x3c; call sub_406ed0
      var_4.setIncButtonSrcRects(0x3c, 0xa8, 0x50, 0xbc, 0x14);
      this.lastSoundVolume = var_8.getValue() | 0;            // 0x43322a..0x433232: ecx = [ebp-0x8]; call sub_419060; mov [ebx+0x280], eax
      this.lastMusicVolume = var_4.getValue() | 0;            // 0x433238..0x433240: ecx = [ebp-0x4]; call sub_419060; mov [ebx+0x284], eax
      return this;                                         // 0x433246: mov eax, ebx
    }

    // Port of sub_433250 — PseudoC-result/sub_433250.c; ghidra fcn.00433250.c; disasm 0x433250
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x433255), plain `ret` (0x4332ed). Clears the app's focused widget,
    // releases both surfaces and the palette, then destroys the embedded widgets. Returns sub_406114's eax.
    /** Clears app focus, releases surfaces and palette, and destroys the embedded widgets. */
    destroyPreferencesScreen(): any {
      const esi = G.data_477994.getPrimarySurface();              // 0x433257..0x433262: ecx = [0x477994]; call sub_407800; mov esi, eax
      G.data_477994.setFocusedWidget(0);                       // 0x433264..0x43326c: push 0x0; ecx = [0x477994]; call sub_4072c0
      let ecx: any = this.backgroundSurface;                            // 0x433271: mov ecx, [ebx]
      if (ecx !== 0) {                                    // 0x433273..0x433275: test ecx, ecx; je 0x433283
        ecx.release();                             // 0x433277..0x43327a: push ecx; mov ecx, [ecx]; call [ecx+0x8] (Release)
        this.backgroundSurface = 0;                                // 0x43327d: mov dword [ebx], 0x0
      }
      ecx = this.buttonSurface;                                // 0x433283: mov ecx, [ebx+0x4]
      if (ecx !== 0) {                                    // 0x433286..0x433288: test ecx, ecx; je 0x433297
        ecx.release();                             // 0x43328a..0x43328d: push ecx; mov ecx, [ecx]; call [ecx+0x8] (Release)
        this.buttonSurface = 0;                                // 0x433290: mov dword [ebx+0x4], 0x0
      }
      if (this.palette !== 0) {                          // 0x433297..0x43329b: cmp dword [ebx+0x8], 0x0; je 0x4332b9
        if (esi !== 0) {                                  // 0x43329d..0x43329f: test esi, esi; je 0x4332a9
          esi.setPalette(0);                       // 0x4332a1..0x4332a6: push 0; push esi; call [[esi]+0x7c] (SetPalette)
        }
        const eax = this.palette;                        // 0x4332a9: mov eax, [ebx+0x8]
        eax.release();                             // 0x4332ac..0x4332af: push eax; mov eax, [eax]; call [eax+0x8] (Release)
        this.palette = 0;                                // 0x4332b2: mov dword [ebx+0x8], 0x0
      }
      this.musicVolumeSlider.destructSlider();                        // 0x4332b9..0x4332bf: lea ecx, [ebx+0x1e0]; call sub_406a34 (CTextWidget2 dtor)
      this.soundVolumeSlider.destructSlider();                        // 0x4332c4..0x4332ca: lea ecx, [ebx+0x140]; call sub_406a34 (CTextWidget2 dtor)
      this.viewInsetSlider.destructSlider();                         // 0x4332cf..0x4332d5: lea ecx, [ebx+0xa0]; call sub_406a34 (CTextWidget2 dtor)
      this.locationNameInput.destructTextBox();                         // 0x4332da..0x4332dd: lea ecx, [ebx+0x58]; call sub_406114 (CTextWidget dtor)
      return this.playerNameInput.destructTextBox();                  // 0x4332e2..0x4332e5: lea ecx, [ebx+0x10]; call sub_406114 (CTextWidget dtor)
    }

    // Port of sub_4332f0 — PseudoC-result/sub_4332f0.c; ghidra fcn.004332f0.c; disasm 0x4332f0
    // __thiscall: ecx = this (spilled @0x4332f4), one stack slot s0 (ret 4 @0x433313), never read.
    // The `push eax` @0x4332f3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the screen's bitmaps; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: any): any {
      G.data_477994.getPrimarySurface();                          // 0x4332f7..0x4332fd: ecx = [0x477994]; call sub_407800 (result unused)
      const eax = this.loadSurfaces();                      // 0x433302..0x433305: ecx = [ebp-0x4]; call sub_433316
      // 0x43330a..0x43330f: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(eax, 1) ? 0 : 1;
    }

    // Port of sub_433316 — PseudoC-result/sub_433316.c; ghidra fcn.00433316.c; disasm 0x433316
    // Loader. __thiscall: ecx = this (@0x43331e), plain `ret` (0x43338d/0x433468/0x43348f/0x4334b6).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\Preferen.bmp into +0x0 and
    // Pics\PreferBu.bmp into +0x4, sets the buttons' colour key to -1 and hands +0x4 to the three sliders.
    // Returns 1, or 0 on failure.
    /** Loads Preferen.bmp and PreferBu.bmp, sets colour key and slider surfaces; returns 1 or 0. */
    loadSurfaces(): any {
      const var_28 = new CDib();                // [ebp-0x28] stack CDib (decision X2 for stack-local structs)
      var_28.initDib();                                 // 0x433320..0x433323: lea ecx, [ebp-0x28]; call sub_407d50 (CDib ctor)
      const var_20 = new CDib();                // [ebp-0x20] stack CDib (decision X2 for stack-local structs)
      var_20.initDib();                                 // 0x433328..0x43332b: lea ecx, [ebp-0x20]; call sub_407d50 (CDib ctor)
      const var_18 = G.data_477994.getPrimarySurface();           // 0x433330..0x43333b: ecx = [0x477994]; call sub_407800; mov [ebp-0x18], eax
      const var_10 = G.data_477994.getDirectDraw();           // 0x43333e..0x433349: ecx = [0x477994]; call sub_407820; mov [ebp-0x10], eax
      const eax = this.palette;                          // 0x43334c: mov eax, [ebx+0x8]
      if (eax !== 0) {                                    // 0x43334f..0x433351: test eax, eax; je 0x4333d9
        var_18.setPalette(eax);                 // 0x433357..0x433360: push eax; push [ebp-0x18]; call [[ecx]+0x7c] (SetPalette)
        // 0x433363..0x433370: push 0x408; call sub_46a378 (operator new); add esp, 4; mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x433368). The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const esi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (esi === 0) {                                  // 0x433372..0x433374: test esi, esi; jne 0x43338e
          var_20.destructDib();                             // 0x433376..0x433379: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
          var_28.destructDib();                             // 0x43337e..0x433381: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
          return 0;                                       // 0x433386: xor eax, eax
        }
        esi.field_0x0 = 0x300;                            // 0x43338e: mov word [esi], 0x300 (palVersion)
        esi.field_0x2 = 0x100;                            // 0x433393: mov word [esi+0x2], 0x100 (palNumEntries)
        const ecx_9 = this.palette;                      // 0x4333a6: mov ecx, [ebx+0x8]
        // 0x433399..0x4333ac: lea ecx, [esi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10] (GetEntries)
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        ecx_9.getEntries(0, 0, 0x100, fieldPtr(esi, 0x4));
        const var_14 = CreatePalette(esi);                // 0x4333af..0x4333b6: push esi; call [0x401f50] CreatePalette; mov [ebp-0x14], eax
        crtOperatorDelete(esi);                                  // 0x4333b9..0x4333ba: push esi; call sub_46af0c (operator delete)
        GetNearestPaletteIndex(var_14, 0x24a374f);        // 0x4333bf..0x4333c7: push 0x24a374f; push [ebp-0x14]; call [0x401f54] (result unused)
        DeleteObject(var_14);                             // 0x4333cd..0x4333d0: push [ebp-0x14]; call [0x401f5c] DeleteObject
        // 0x4333d6: add esp, 0x4 (pops the sub_46af0c argument)
      }
      // 0x4333d9..0x4333ea: push 0; push 0; push 0x4889c4 ("Pics\Preferen.bmp", _globals.md B.4); push [ebp-0x10];
      //                     call sub_407830; add esp, 0x10 (4 slots pushed, passed literally per _abi.json s0..s3)
      let eax_6: any = ddLoadBitmap(var_10, 0x4889c4, 0, 0);
      this.backgroundSurface = eax_6;                              // 0x4333ed: mov [ebx], eax
      if (eax_6 === 0) {                                  // 0x4333ef..0x4333f1: test eax, eax; je 0x433469
        // 0x433469..0x433470: push 0; push 0x4889e8 ("Couldn't load surface Pics\Preferen.bmp", _globals.md B.4);
        //                     call sub_437280
        appendErrorLog(0x4889e8, 0);
        var_20.destructDib();                               // 0x433475..0x433478: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
        var_28.destructDib();                               // 0x43347d..0x433480: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
        // 0x433485: add esp, 0x8 (pops the sub_437280 arguments)
        return 0;                                         // 0x433488: xor eax, eax
      }
      // 0x4333f3..0x433404: push 0; push 0; push 0x4889d6 ("Pics\PreferBu.bmp", _globals.md B.4); push [ebp-0x10];
      //                     call sub_407830; add esp, 0x10 (4 slots pushed, as above)
      eax_6 = ddLoadBitmap(var_10, 0x4889d6, 0, 0);
      // 0x433407..0x43340e: lea ecx, [ebx+0x4]; mov [ecx], eax; mov [ebp-0x4], ecx (var_4 = &this->+0x4, a local alias;
      // each `push dword [eax]` below re-reads ebx.field_0x4 through it)
      this.buttonSurface = eax_6;
      if (eax_6 === 0) {                                  // 0x43340c..0x433411: test eax, eax; je 0x433490
        // 0x433490..0x433497: push 0; push 0x488a10 ("Couldn't load surface Pics\PreferBu.bmp", _globals.md B.4);
        //                     call sub_437280
        appendErrorLog(0x488a10, 0);
        var_20.destructDib();                               // 0x43349c..0x43349f: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
        var_28.destructDib();                               // 0x4334a4..0x4334a7: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
        // 0x4334ac: add esp, 0x8 (pops the sub_437280 arguments)
        return 0;                                         // 0x4334af: xor eax, eax
      }
      ddSetColorKey(eax_6, -1);                              // 0x433413..0x433416: push -0x1; push eax; call sub_407ce7
      this.viewInsetSlider.setSourceSurface(this.buttonSurface);          // 0x43341b..0x433426: eax = [ebp-0x4]; push [eax]; lea ecx, [ebx+0xa0]; call sub_406f74
      this.soundVolumeSlider.setSourceSurface(this.buttonSurface);         // 0x43342b..0x433436: eax = [ebp-0x4]; push [eax]; lea ecx, [ebx+0x140]; call sub_406f74
      this.musicVolumeSlider.setSourceSurface(this.buttonSurface);         // 0x43343b..0x433446: eax = [ebp-0x4]; push [eax]; lea ecx, [ebx+0x1e0]; call sub_406f74
      var_20.destructDib();                                 // 0x43344b..0x43344e: lea ecx, [ebp-0x20]; call sub_407d73 (CDib dtor)
      var_28.destructDib();                                 // 0x433453..0x433456: lea ecx, [ebp-0x28]; call sub_407d73 (CDib dtor)
      // 0x43345b: add esp, 0x8 (pops the sub_407ce7 arguments)
      return 1;                                           // 0x43345e: mov eax, 0x1
    }

    // Port of sub_4334b7 — PseudoC-result/sub_4334b7.c; ghidra fcn.004334b7.c; disasm 0x4334b7
    // Draw. __thiscall: ecx = this (@0x4334c0), plain `ret` (0x4336f3, the only exit). Updates the three sliders, blits
    // the background and the hovered button, draws the five widgets, pushes changed slider #2 / #3 values to the app
    // (sub_41e9c0 + sound 9) and the CD audio (sub_460a44), and with the "-name" flag draws string-table text 0xd/0
    // inside a GetDC/ReleaseDC pair. Returns whatever eax holds at 0x4336ed (tracked in `eax` below; callers ignore it).
    /** Draws background, hovered button and widgets; applies changed slider values to app and CD audio. */
    drawScreen(): any {
      const esi = G.data_477994.getBackBuffer();              // 0x4334c2..0x4334cd: ecx = [0x477994]; call sub_41ab62; mov esi, eax (back buffer)
      this.viewInsetSlider.autoRepeatPressedButton();                         // 0x4334cf..0x4334d5: lea ecx, [edi+0xa0]; call sub_407228
      this.soundVolumeSlider.autoRepeatPressedButton();                        // 0x4334da..0x4334e0: lea ecx, [edi+0x140]; call sub_407228
      let eax: any = this.musicVolumeSlider.autoRepeatPressedButton();              // 0x4334e5..0x4334eb: lea ecx, [edi+0x1e0]; call sub_407228
      // [ebp-0x28] RECT: +0x0 left [ebp-0x28], +0x4 top [ebp-0x24], +0x8 right [ebp-0x20], +0xc bottom [ebp-0x1c]
      const var_28 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_28.field_0x0 = 0;                               // 0x4334f0..0x4334f2: xor ecx, ecx; mov [ebp-0x28], ecx
      var_28.field_0x4 = 0;                               // 0x4334f5: mov [ebp-0x24], ecx
      var_28.field_0x8 = 0x320;                           // 0x4334f8: mov dword [ebp-0x20], 0x320
      var_28.field_0xc = 0x258;                           // 0x4334ff: mov dword [ebp-0x1c], 0x258
      if (esi === 0) {                                    // 0x433506..0x433508: test esi, esi; je 0x4336ed
        return eax;
      }
      if (this.backgroundSurface === 0) {                          // 0x43350e..0x433510: cmp dword [edi], ecx(0); je 0x4336ed
        return eax;
      }
      if (this.buttonSurface === 0) {                          // 0x433516..0x433519: cmp dword [edi+0x4], ecx(0); je 0x4336ed
        return eax;
      }
      G.data_477994.clearScreen(0, 0, 0);                 // 0x43351f..0x433528: push ecx(0) x3; ecx = [0x477994]; call sub_419c00
      let ebx: any;
      for (;;) {
        // 0x43352d..0x43353c: push 0; push &rect; push dword [edi]; push 0; push 0; push esi; call [[esi]+0x1c] (BltFast)
        ebx = esi.bltFast(0, 0, this.backgroundSurface, var_28, 0);   // 0x43353f: mov ebx, eax
        if (ebx === 0) break;                             // 0x433541..0x433543: test ebx, ebx; je 0x433560
        // 0x433545..0x43354b: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x4336f4
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x433551..0x433556: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x433558..0x43355a: test ebx, ebx; je 0x4336f4 (else fall to 0x433560)
        }
        // 0x4336f4..0x433700: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x43352d; jmp 0x433560
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x433560
      const ecx = this.hoveredButton;                          // 0x433560..0x433563: mov ecx, [edi+0xc]; xor edx, edx
      if (!(ecx < 0)) {                                   // 0x433565..0x433567: cmp ecx, edx; js 0x433608 (sign of ecx - 0)
        // [ebp-0x14] / [ebp-0x10]: BltFast destination x / y.
        // For field_0xc >= 2 the original would reach 0x4335ca with [ebp-0x14]/[ebp-0x10] unwritten, but that cannot
        // happen: +0xc is written only by the ctor (-1, 0x432f24) and sub_4339e7 (edi = -1/0/1, 0x433a2d)
        // (UIObjectsBig.md CPreferencesScreen +0xc writers). 0 is only a placeholder.
        let var_14: any = 0;
        let var_10: any = 0;
        if (ecx === 0) {                                  // 0x43356d..0x43356f: cmp ecx, edx; je 0x433578
          var_28.field_0x0 = 0;                           // 0x433578: mov [ebp-0x28], edx
          var_28.field_0x4 = 0;                           // 0x43357b: mov [ebp-0x24], edx
          var_28.field_0x8 = 0xc8;                        // 0x43357e: mov dword [ebp-0x20], 0xc8
          var_28.field_0xc = 0x2a;                        // 0x433585: mov dword [ebp-0x1c], 0x2a
          var_14 = ro_i32(0x4889a4);                      // 0x43358c..0x433592: mov ecx, [0x4889a4]; mov [ebp-0x14], ecx (RECT[0].left)
          var_10 = ro_i32(0x4889a8);                      // 0x433595..0x43359b: mov ecx, [0x4889a8]; mov [ebp-0x10], ecx (RECT[0].top)
        } else if (ecx === 1) {                           // 0x433571..0x433574: cmp ecx, 0x1; je 0x4335a0 (else jmp 0x4335ca)
          var_28.field_0x0 = 0;                           // 0x4335a0: mov [ebp-0x28], edx
          var_28.field_0x4 = 0x54;                        // 0x4335a3: mov dword [ebp-0x24], 0x54
          var_28.field_0x8 = 0xc8;                        // 0x4335aa: mov dword [ebp-0x20], 0xc8
          var_28.field_0xc = 0x7e;                        // 0x4335b1: mov dword [ebp-0x1c], 0x7e
          var_14 = ro_i32(0x4889b4);                      // 0x4335b8..0x4335be: mov ecx, [0x4889b4]; mov [ebp-0x14], ecx (RECT[1].left)
          var_10 = ro_i32(0x4889b8);                      // 0x4335c1..0x4335c7: mov ecx, [0x4889b8]; mov [ebp-0x10], ecx (RECT[1].top)
        }
        // 0x4335ca..0x4335cd: lea ecx, [edi+0x4]; mov [ebp-0xc], ecx (local alias of &this->+0x4, re-read every pass)
        for (;;) {
          // 0x4335d0..0x4335e4: push 1; push &rect; push [[ebp-0xc]]; push [ebp-0x10]; push [ebp-0x14]; push esi;
          //                     call [[esi]+0x1c] (BltFast)
          ebx = esi.bltFast(var_14, var_10, this.buttonSurface, var_28, 1);   // 0x4335e7: mov ebx, eax
          if (ebx === 0) break;                           // 0x4335e9..0x4335eb: test ebx, ebx; je 0x433608
          // 0x4335ed..0x4335f3: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x433600
          if ((ebx | 0) === (0x887601c2 | 0)) {
            ebx = restoreAppSurfaces();                           // 0x4335f5..0x4335fa: call sub_419290; mov ebx, eax
            if (ebx !== 0) break;                         // 0x4335fc..0x4335fe: test ebx, ebx; jne 0x433608
          }
          // 0x433600..0x433606: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x4335d0 (else fall to 0x433608)
          if ((ebx | 0) !== (0x8876021c | 0)) break;
        }
      }
      // 0x433608
      const w_10 = this.playerNameInput;
      w_10.draw();                             // 0x433608..0x43360e: lea ecx, [edi+0x10]; call [[edi+0x10]] (CTextWidget slot 0)
      const w_58 = this.locationNameInput;
      w_58.draw();                             // 0x433610..0x433616: lea ecx, [edi+0x58]; call [[edi+0x58]] (CTextWidget slot 0)
      const w_a0 = this.viewInsetSlider;
      w_a0.draw();                             // 0x433618..0x433624: lea ecx, [edi+0xa0]; call [[edi+0xa0]] (CTextWidget2 slot 0)
      const var_4 = this.soundVolumeSlider;                      // 0x433626..0x43362e: lea ecx, [edi+0x140]; mov edx, [ecx]; mov [ebp-0x4], ecx
      var_4.draw();                           // 0x433631: call [edx] (CTextWidget2 slot 0)
      const w_1e0 = this.musicVolumeSlider;
      w_1e0.draw();                           // 0x433633..0x43363f: lea ecx, [edi+0x1e0]; call [[edi+0x1e0]] (CTextWidget2 slot 0)
      eax = var_4.getValue();                            // 0x433641..0x433644: ecx = [ebp-0x4]; call sub_419060
      if ((eax | 0) !== this.lastSoundVolume) {               // 0x433649..0x43364f: cmp eax, [edi+0x280]; je 0x433677 (32-bit)
        // 0x433651: call sub_419060 with ecx still = this+0x140 (sub_419060 @0x419060 does not modify ecx)
        eax = var_4.getValue();
        this.lastSoundVolume = eax | 0;                        // 0x433656: mov [edi+0x280], eax
        G.data_477994.setSoundVolume(eax);                   // 0x43365c..0x433663: push eax; ecx = [0x477994]; call sub_41e9c0
        eax = G.data_477994.playSound(9, 0);            // 0x433668..0x433672: push 0; push 9; ecx = [0x477994]; call sub_41d670
      }
      // 0x433677..0x43367d: lea ecx, [edi+0x1e0]; call sub_419060
      eax = this.musicVolumeSlider.getValue();
      if ((eax | 0) !== this.lastMusicVolume) {               // 0x433682..0x433688: cmp eax, [edi+0x284]; je 0x4336a0 (32-bit)
        // 0x43368a: call sub_419060 with ecx still = this+0x1e0 (sub_419060 does not modify ecx)
        eax = this.musicVolumeSlider.getValue();
        this.lastMusicVolume = eax | 0;                        // 0x43368f: mov [edi+0x284], eax
        eax = G.data_4a0e54.setMusicLevel(eax);             // 0x433695..0x43369b: push eax; mov ecx, 0x4a0e54; call sub_460a44
      }
      if (G.data_4779b4 !== 0) {                          // 0x4336a0..0x4336a7: cmp dword [0x4779b4], 0x0; je 0x4336ed
        const var_18 = localRef(0);                       // [ebp-0x18] HDC out-param (written by GetDC before any read)
        // 0x4336a9..0x4336b0: lea eax, [ebp-0x18]; push eax; push esi; call [[esi]+0x44] (GetDC)
        eax = esi.getDC(var_18);
        if (eax === 0) {                                  // 0x4336b3..0x4336b5: test eax, eax; jne 0x4336ed
          // Stack sharing (§7a): 0x4336b7..0x4336c9 push 2; push 3; push 0x32; push 0x91; push 0x2d0; push 0; push 0xd.
          // sub_467000 (ret 8) pops only 0xd and 0; the remaining 0x2d0, 0x91, 0x32, 3, 2 become slots s2..s6 of sub_41a648.
          const str = G.data_4a0cc0.getString(0xd, 0);  // 0x4336cb..0x4336d0: mov ecx, 0x4a0cc0; call sub_467000
          // 0x4336d5..0x4336df: push eax; push [ebp-0x18]; ecx = [0x477994] (not read: _abi.json has no ecx); call sub_41a648
          drawShadowedTextAligned(var_18.get(), str, 0x2d0, 0x91, 0x32, 3, 2);
          // sub_41a648 returns none (eax stale); eax is overwritten by ReleaseDC below.
          // 0x4336e4..0x4336ea: push [ebp-0x18]; push esi; call [[esi]+0x68] (ReleaseDC)
          eax = esi.releaseDC(var_18.get());
        }
      }
      return eax;                                         // 0x4336ed: eax as left by the last call on the path
    }

    // Port of sub_433705 — PseudoC-result/sub_433705.c; ghidra fcn.00433705.c; disasm 0x433705
    // Click. __thiscall: ecx = this (@0x43370e), two stack slots s0 = x, s1 = y (each read as a word @0x433710 /
    // 0x433714 and zero-extended with movzx; compares against the int32 RECT table 0x4889a4 are signed jl/jg; ret 8).
    // Returns 0, or 1 after one of the two buttons was pressed (button 0 first writes the settings back to the profile
    // and saves it to "Capone.config").
    /** Focuses a clicked text box, presses OK/Cancel (OK saves config) returning 1, or forwards to sliders. */
    handleMouseDown(x: any, y: any): any {
      const si = lo16u(x);                               // 0x433710: mov si, word [ebp+0x8]
      const bx = lo16u(y);                               // 0x433714: mov bx, word [ebp+0xc]
      const var_1c = G.data_477994.getPrimarySurface();           // 0x433718..0x433723: ecx = [0x477994]; call sub_407800; mov [ebp-0x1c], eax
      // 0x433726..0x433731: movzx ecx, bx; push ecx; movzx ecx, si; push ecx; lea ecx, [edi+0x10]; call sub_406928
      // 0x433736..0x433741: test eax, eax; je 0x433793; cmp dword [0x4779b4], 0x0; jne 0x433793
      if (this.playerNameInput.containsPoint(si, bx) !== 0 && G.data_4779b4 === 0) {
        const ebx_1 = G.data_477994.getFocusedWidget();          // 0x433743..0x43374e: ecx = [0x477994]; call sub_419020; mov ebx, eax
        if (ebx_1 !== 0) {                                // 0x433750..0x433752: test ebx, ebx; je 0x43375d
          ebx_1.setFocused(0);                           // 0x433754..0x433758: push 0x0; mov ecx, ebx; call sub_4072e0
        }
        const var_18 = this.playerNameInput;                    // 0x43375d..0x433767: lea eax, [edi+0x10]; mov [ebp-0x18], eax
        G.data_477994.setFocusedWidget(var_18);                // 0x433760..0x43376a: push eax; ecx = [0x477994]; call sub_4072c0
        var_18.setFocused(1);                            // 0x43376f..0x433774: push 0x1; ecx = [ebp-0x18]; call sub_4072e0
        G.data_477994.playSound(0, 0);                  // 0x433779..0x433783: push 0; push 0; ecx = [0x477994]; call sub_41d670
        return 0;                                         // 0x433788: xor eax, eax
      }
      // 0x433793..0x4337a1: movzx ecx, bx; push ecx; movzx ecx, si; push ecx; mov [ebp-0x14], ecx; lea ecx, [edi+0x58];
      //                     call sub_406928
      const var_14 = si;
      if (this.locationNameInput.containsPoint(var_14, bx) !== 0) {   // 0x4337a6..0x4337a8: test eax, eax; jne 0x433936
        // 0x433936
        const ebx_2 = G.data_477994.getFocusedWidget();          // 0x433936..0x433941: ecx = [0x477994]; call sub_419020; mov ebx, eax
        if (ebx_2 !== 0) {                                // 0x433943..0x433945: test ebx, ebx; je 0x433950
          ebx_2.setFocused(0);                           // 0x433947..0x43394b: push 0x0; mov ecx, ebx; call sub_4072e0
        }
        const var_4 = this.locationNameInput;                     // 0x433950..0x43395a: lea eax, [edi+0x58]; mov [ebp-0x4], eax
        G.data_477994.setFocusedWidget(var_4);                 // 0x433953..0x43395d: push eax; ecx = [0x477994]; call sub_4072c0
        var_4.setFocused(1);                             // 0x433962..0x433967: push 0x1; ecx = [ebp-0x4]; call sub_4072e0
        G.data_477994.playSound(0, 0);                  // 0x43396c..0x433976: push 0; push 0; ecx = [0x477994]; call sub_41d670
        return 0;                                         // 0x43397b: xor eax, eax
      }
      const eax = var_14;                                 // 0x4337ae: mov eax, [ebp-0x14]
      // 0x4337b1: mov edx, 0x4889b0 — edx points at RECT[i].bottom of the RECT[2] table 0x4889a4 (stride 0x10)
      let edx: any = 0x4889b0;
      do {
        // 0x4337b6..0x4337db: cmp [edx-0xc] (left), eax; jg next; movzx ecx, si; cmp ecx, [edx-0x4] (right); jg next;
        //                     movzx ecx, bx; cmp ecx, [edx-0x8] (top); jl next; cmp ecx, [edx] (bottom); jg next (all signed)
        if (!(ro_i32(edx - 0xc) > eax) && !(si > ro_i32(edx - 0x4)) && !(bx < ro_i32(edx - 0x8)) &&
          !(bx > ro_i32(edx))) {
          G.data_477994.setFocusedWidget(0);                   // 0x4337e1..0x4337e9: push 0x0; ecx = [0x477994]; call sub_4072c0
          // edx survives the call: sub_4072c0 (0x4072c0..0x4072d6) never writes edx.
          const esi = (edx - 0x4889b0) >>> 4;             // 0x4337ee..0x4337f6: mov esi, edx; sub esi, 0x4889b0; shr esi, 0x4
          if (esi === 0) {                                // 0x4337f9: jne 0x433877
            const ebx_3 = G.data_477994.getConfig();      // 0x4337fb..0x433806: ecx = [0x477994]; call sub_414b40; mov ebx, eax
            // 0x433808..0x433813: lea ecx, [edi+0x10]; call sub_414e00; push eax; ecx = ebx; call sub_405fc7
            ebx_3.setPlayerName(this.playerNameInput.getText());
            // 0x433818..0x43382f: mov ecx, 0xc8; push ecx; lea ecx, [edi+0xa0]; call sub_419060; pop ecx; sub ecx, eax;
            //                     push ecx; ecx = ebx; call sub_405f64
            ebx_3.setViewInset((0xc8 - this.viewInsetSlider.getValue()) | 0);
            // 0x433834..0x433842: lea ecx, [edi+0x140]; call sub_419060; push eax; ecx = ebx; call sub_405ef0
            ebx_3.setSoundVolume(this.soundVolumeSlider.getValue());
            // 0x433847..0x433855: lea ecx, [edi+0x1e0]; call sub_419060; push eax; ecx = ebx; call sub_405f86
            ebx_3.setMusicVolume(this.musicVolumeSlider.getValue());
            // 0x43385a..0x433865: lea ecx, [edi+0x58]; call sub_414e00; push eax; ecx = ebx; call sub_405f12
            ebx_3.setLocationName(this.locationNameInput.getText());
            // 0x43386a..0x433872: push dword [0x4779ac] (read-only ptr → 0x47799c "Capone.config"); ecx = ebx; call sub_405d95
            ebx_3.saveConfigFile(ro_u32(0x4779ac));
          }
          // 0x433877
          // [ebp-0x2c] RECT: +0x0 left [ebp-0x2c], +0x4 top [ebp-0x28], +0x8 right [ebp-0x24], +0xc bottom [ebp-0x20]
          const var_2c = zeroInit({}, 'W32_RECT');        // stack-local SDK struct (§12d)
          var_2c.field_0x0 = 0;                           // 0x433877: mov dword [ebp-0x2c], 0x0
          // 0x43387e..0x433886: mov ecx, esi; imul edx, ecx, 0x54; add edx, 0x2a; mov [ebp-0x28], edx
          var_2c.field_0x4 = (Math.imul(esi, 0x54) + 0x2a) | 0;
          var_2c.field_0x8 = 0xc8;                        // 0x433889: mov dword [ebp-0x24], 0xc8
          var_2c.field_0xc = (var_2c.field_0x4 + 0x2a) | 0;   // 0x433890..0x433896: edx = [ebp-0x28]; add edx, 0x2a; mov [ebp-0x20], edx
          const off = esi << 4;                           // 0x4338a2: shl ecx, 0x4
          // 0x433899..0x4338b9: push 0x11; push &rect; push [edi+0x4]; push [ecx+0x4889a8]; push [ecx+0x4889a4];
          //                     push [ebp-0x1c]; call [[ebp-0x1c]+0x1c] (BltFast; result unused)
          var_1c.bltFast(ro_i32(0x4889a4 + off), ro_i32(0x4889a8 + off), this.buttonSurface, var_2c, 0x11);
          Sleep(0xfa);                                    // 0x4338bc..0x4338c1: push 0xfa; call [0x401f14] Sleep
          return 1;                                       // 0x4338c7: mov eax, 0x1
        }
        edx = (edx + 0x10) | 0;                           // 0x4338d5: add edx, 0x10
      } while (ult(edx, 0x4889d0));                       // 0x4338d8..0x4338de: cmp edx, 0x4889d0; jb 0x4337b6
      // 0x4338e4..0x4338f8: movzx ecx, bx; push ecx; movzx edx, si; push edx; [ebp-0xc] = ecx; lea ecx, [edi+0xa0];
      //                     [ebp-0x8] = edx; call sub_406f90
      const var_c = bx;
      const var_8 = si;
      if (this.viewInsetSlider.handleMouseDown(var_8, var_c) === 0) {          // 0x4338fd..0x4338ff: test eax, eax; jne 0x43392b
        // 0x433901..0x43390f: push [ebp-0xc]; push [ebp-0x8]; lea ecx, [edi+0x140]; call sub_406f90
        if (this.soundVolumeSlider.handleMouseDown(var_8, var_c) === 0) {       // 0x433914..0x433916: test eax, eax; jne 0x43392b
          // 0x433918..0x433926: push [ebp-0xc]; push [ebp-0x8]; lea ecx, [edi+0x1e0]; call sub_406f90
          this.musicVolumeSlider.handleMouseDown(var_8, var_c);
        }
      }
      return 0;                                           // 0x43392b: xor eax, eax
    }

    // Port of sub_433986 — PseudoC-result/sub_433986.c; ghidra fcn.00433986.c; disasm 0x433986
    // Mouse button down. __thiscall: ecx = this (@0x43398f), two stack slots s0 = x, s1 = y (each read as a word
    // @0x433991 / 0x433995, zero-extended with movzx; ret 8). Forwards (x, y, 1) to the three sliders. Returns the last
    // sub_406c00's eax.
    /** Forwards a mouse-button release (x, y, 1) to the three sliders. */
    handleMouseUp(x: any, y: any): any {
      const si = lo16u(x);                               // 0x433991: mov si, word [ebp+0x8]
      const di = lo16u(y);                               // 0x433995: mov di, word [ebp+0xc]
      const var_8 = di;                                   // 0x43399b, 0x4339a3: movzx ecx, di; mov [ebp-0x8], ecx
      const var_4 = si;                                   // 0x43399f, 0x4339ac: movzx edx, si; mov [ebp-0x4], edx
      // 0x433999..0x4339af: push 0x1; push ecx; push edx; lea ecx, [ebx+0xa0]; call sub_406c00
      this.viewInsetSlider.dragThumb(var_4, var_8, 1);
      // 0x4339b4..0x4339c4: push 0x1; push [ebp-0x8]; push [ebp-0x4]; lea ecx, [ebx+0x140]; call sub_406c00
      this.soundVolumeSlider.dragThumb(var_4, var_8, 1);
      // 0x4339c9..0x4339d9: push 0x1; push [ebp-0x8]; push [ebp-0x4]; lea ecx, [ebx+0x1e0]; call sub_406c00
      return this.musicVolumeSlider.dragThumb(var_4, var_8, 1);
    }

    // Port of sub_4339e7 — PseudoC-result/sub_4339e7.c; ghidra fcn.004339e7.c; disasm 0x4339e7
    // Mouse move. __thiscall: ecx = this (spilled @0x4339f0), two stack slots s0 = x, s1 = y (each read as a word
    // @0x4339f3 / 0x4339f7, zero-extended with movzx; ret 8). Hit-tests the 2 button RECTs at 0x4889a4 (the last hit
    // wins), plays sound 9 when the hovered button changes to another button, stores it in +0xc and forwards (x, y, 0)
    // to the three sliders. Returns the last sub_406c00's eax.
    /** Updates the hovered button (sound on change) and forwards the move to the three sliders. */
    handleMouseMove(x: any, y: any): any {
      const si = lo16u(x);                               // 0x4339f3: mov si, word [ebp+0x8]
      const bx = lo16u(y);                               // 0x4339f7: mov bx, word [ebp+0xc]
      let edi: any = -1;                                       // 0x4339fb: mov edi, 0xffffffff
      let ecx: any = 0;                                        // 0x433a00: xor ecx, ecx
      const var_10 = si;                                  // 0x433a02..0x433a05: movzx eax, si; mov [ebp-0x10], eax
      let edx: any = 0x4889b0;                                 // 0x433a08: mov edx, 0x4889b0 (RECT[0].bottom of table 0x4889a4)
      // 0x433a0d: jmp 0x433a87
      do {
        // 0x433a87..0x433aa1: eax = [edx-0xc] (left); cmp eax, [ebp-0x10]; jg next; movzx eax, si; cmp eax, [edx-0x4]
        //                     (right); jg next; movzx eax, bx; cmp eax, [edx-0x8] (top); jl next; cmp eax, [edx] (bottom);
        //                     jg next (all signed)
        if (!(ro_i32(edx - 0xc) > var_10) && !(si > ro_i32(edx - 0x4)) && !(bx < ro_i32(edx - 0x8)) &&
          !(bx > ro_i32(edx))) {
          edi = ecx;                                      // 0x433aa3: mov edi, ecx
        }
        edx = (edx + 0x10) | 0;                           // 0x433aa5: add edx, 0x10
        ecx = (ecx + 1) | 0;                              // 0x433aa8: inc ecx
      } while (ult(ecx, 2));                              // 0x433aa9..0x433aac: cmp ecx, 0x2; jb 0x433a87 (else jmp 0x433a0f)
      // 0x433a0f..0x433a1c: cmp edi, -0x1; je 0x433a2d; ecx = [ebp-0x14]; ecx = [ecx+0xc]; cmp ecx, edi; je 0x433a2d
      if (edi !== -1 && this.hoveredButton !== edi) {
        G.data_477994.playSound(9, 0);                  // 0x433a1e..0x433a28: push 0; push 9; ecx = [0x477994]; call sub_41d670
      }
      this.hoveredButton = edi;                             // 0x433a2d..0x433a30: ecx = [ebp-0x14]; mov [ecx+0xc], edi
      const var_4 = bx;                                   // 0x433a35, 0x433a46: movzx edx, bx; mov [ebp-0x4], edx
      const var_8 = si;                                   // 0x433a39, 0x433a43: movzx eax, si; mov [ebp-0x8], eax
      // 0x433a33..0x433a49: push 0x0; push edx; push eax; ecx += 0xa0; call sub_406c00
      this.viewInsetSlider.dragThumb(var_8, var_4, 0);
      // 0x433a4e..0x433a61: push 0x0; push [ebp-0x4]; push [ebp-0x8]; ecx = [ebp-0x14] + 0x140; call sub_406c00
      this.soundVolumeSlider.dragThumb(var_8, var_4, 0);
      // 0x433a66..0x433a79: push 0x0; push [ebp-0x4]; push [ebp-0x8]; ecx = [ebp-0x14] + 0x1e0; call sub_406c00
      return this.musicVolumeSlider.dragThumb(var_8, var_4, 0);
    }

    // Port of sub_433ab3 — PseudoC-result/sub_433ab3.c; ghidra fcn.00433ab3.c; disasm 0x433ab3
    // Restore. __thiscall: ecx = this (@0x433ab8), plain `ret` (0x433ae3). Calls Restore (IDirectDrawSurface slot 0x6c)
    // on both surfaces; when both succeed (return 0) it reloads the bitmaps via sub_433316 (result discarded).
    // Returns the last Restore result (esi).
    /** Restores both DirectDraw surfaces and reloads the bitmaps when both succeed. */
    restoreSurfaces(): any {
      let ecx: any = this.backgroundSurface;                            // 0x433aba: mov ecx, [ebx]
      // 0x433abc..0x433abf: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore)
      let esi: any = ecx.restore();                    // 0x433ac2: mov esi, eax
      if (esi === 0) {                                    // 0x433ac4..0x433ac6: test esi, esi; jne 0x433ade
        ecx = this.buttonSurface;                              // 0x433ac8: mov ecx, [ebx+0x4]
        esi = ecx.restore();                      // 0x433acb..0x433ad1: push ecx; mov ecx, [ecx]; call [ecx+0x6c]; mov esi, eax
        if (esi === 0) {                                  // 0x433ad3..0x433ad5: test esi, esi; jne 0x433ade
          this.loadSurfaces();                                // 0x433ad7..0x433ad9: mov ecx, ebx; call sub_433316
        }
      }
      return esi;                                         // 0x433ade: mov eax, esi
    }
}

