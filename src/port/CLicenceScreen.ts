// CLicenceScreen.js — CLicenceScreen (no vtable, 0x228 bytes; ctor sub_45c600), batch B_45c600.
// Layout: docs/specs/structs/_layouts.json "CLicenceScreen"; spec UIObjectsBig.md §CLicenceScreen (lines 776-833).
// Strict port of: sub_45c600, sub_45c8b1, sub_45c920, sub_45c946, sub_45cab2, sub_45cd91, sub_45cfb0, sub_45d020.
//
// Representations used in this file (_conventions.md §4, §7b, §11, §12):
//  - +0x14 is an Int32 array of 7 (field_0x14[i] = C `*(this+0x14+4*i)`); +0x30 is a JS Array of 7 nested CTextWidget
//    objects (stride 0x48, zeroInit'ed by the allocation site, X2). `lea ecx,[this+0x30+0x48*i]` → `this.field_0x30[i]`.
//    The original walks both arrays with loop-carried pointers (UIObjectsBig.md "Loop-carried pointers"); the port
//    walks them with the element index i and cites the pointer arithmetic.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...) (§12d). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore,
//    +0x7c SetPalette. IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0). The word flag 0x476970 is the low half of the int32 property G.data_476970 (_globals.md 0x476970).
//  - Image strings (_globals.md lines 1995-2003): 0x48e24c "", 0x48e24e "Pics\Licence.bmp", 0x48e25f
//    "Pics\LicencB.bmp", 0x48e270 "Couldn't load surface Pics\Licence.bmp", 0x48e297 "Couldn't load surface
//    Pics\LicencB.bmp", 0x48e2be "%ld", 0x48e2c2 "LCData.bin", 0x48e2cd "w", 0x48e2cf "%ld %ld %ld %ld %ld %ld %ld\n".
//  - Win32 imports are host shims named after the import (§8): IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, fieldPtr, lo16u, localRef, setLo16, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CDib } from "./classes.ts";
import { atol, crtOperatorDelete, crtOperatorNew, crtVecCtor, fclose, fopen, fprintf, sprintf, strcmp } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
import { destroyLicenceTextWidgets } from "./free_457d79.js";
// </imports>

// CLicenceScreen has no vtable; its member functions are methods of this class (create one with new CLicenceScreen()).
export class CLicenceScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_45c600 — PseudoC-result/sub_45c600.c; ghidra fcn.0045c600.c; disasm 0x45c600
    // ctor. __fastcall: ecx = this (@0x45c609), plain `ret` (0x45c8b0). Builds the 7 CTextWidget input fields (vector
    // ctor), clears the surfaces/palette/hover/valid flag and the 7 licence numbers, places each field at x 0x194 with
    // y 0xb6 + 0x2c*i, links them into a ring 0→1→…→6→0, focuses element 0. Returns this (0x45c8a8).
    /** Constructor: builds the 7 licence input fields in a focus ring and clears state. */
    initLicenceScreen(): any {
      // 0x45c60b..0x45c61a: push 0 (dtor); push 0x4060a1 (CTextWidget ctor); push 7; push 0x48; lea ecx, [ebx+0x30];
      //                     push ecx; call sub_46b8e8 (__vec_ctor). Cleaned by add esp, 0x14 @0x45c647.
      crtVecCtor(this.numberInputs, 0x48, 7, 0x4060a1, 0);
      this.backgroundSurface = 0;                                  // 0x45c61f: mov dword [ebx], 0x0
      this.buttonSurface = 0;                                  // 0x45c625: mov dword [ebx+0x4], 0x0
      this.palette = 0;                                  // 0x45c62c: mov dword [ebx+0x8], 0x0
      this.hoveredButton = -1;                                 // 0x45c633: mov dword [ebx+0xc], 0xffffffff
      this.isLicenceValid = 0;                                 // 0x45c63a: mov dword [ebx+0x10], 0x0
      // 0x45c641..0x45c655: lea esi, [ebx+0x14]; lea edi, [ebx+0x30];
      //                     loop: mov dword [esi], 0x0; add esi, 0x4; cmp edi, esi; ja loop (unsigned: esi < this+0x30)
      let i: any = 0;
      do {
        this.licenceNumbers[i] = 0;
        i = i + 1;
      } while (i < 7);
      // [ebp-0x30]..[ebp-0x1d]: char buffer, 0x14 bytes (next local is [ebp-0x1c])
      const var_30 = new Int8Array(0x14);
      // 0x45c657..0x45c660: push 0x48e24c (""); lea eax, [ebp-0x30]; push eax; call sub_46956c (sprintf);
      //                     its 2 slots are popped by add esp, 0x8 @0x45c8a5
      sprintf(var_30, 0x48e24c);
      // Element 0 (+0x30)
      // 0x45c665..0x45c680: push 0x18; push 0x2; push 0xb4; push 0xb6; push 0x194; push 0xb; lea ecx, [ebx+0x30];
      //                     mov [ebp-0x1c], ecx; call sub_4068a6
      const var_1c = this.numberInputs[0];
      var_1c.initLayout(0xb, 0x194, 0xb6, 0xb4, 2, 0x18);
      var_1c.setText(var_30);                         // 0x45c685..0x45c68c: lea eax, [ebp-0x30]; push eax; ecx = [ebp-0x1c]; call sub_406960
      var_1c.setFocused(1);                              // 0x45c691..0x45c696: push 0x1; ecx = [ebp-0x1c]; call sub_4072e0
      const var_18 = this.numberInputs[1];                   // 0x45c69b: lea eax, [ebx+0x78]; [ebp-0x18] = eax @0x45c6a2
      var_1c.setNextWidget(var_18);                         // 0x45c69e..0x45c6a5: push eax; ecx = [ebp-0x1c]; call sub_418fe0
      const var_14 = this.numberInputs[6];                   // 0x45c6aa: lea eax, [ebx+0x1e0]; [ebp-0x14] = eax @0x45c6b4
      var_1c.setPrevWidget(var_14);                         // 0x45c6b0..0x45c6b7: push eax; ecx = [ebp-0x1c]; call sub_419000
      // Element 1 (+0x78)
      // 0x45c6bc..0x45c6d4: push 0x18; push 0x2; push 0xb4; push 0xe2; push 0x194; push 0xb; ecx = [ebp-0x18]; call sub_4068a6
      var_18.initLayout(0xb, 0x194, 0xe2, 0xb4, 2, 0x18);
      var_18.setText(var_30);                         // 0x45c6d9..0x45c6e0: lea eax, [ebp-0x30]; push eax; ecx = [ebp-0x18]; call sub_406960
      var_18.setFocused(0);                              // 0x45c6e5..0x45c6ea: push 0x0; ecx = [ebp-0x18]; call sub_4072e0
      const var_10 = this.numberInputs[2];                   // 0x45c6ef: lea eax, [ebx+0xc0]; [ebp-0x10] = eax @0x45c6f9
      var_18.setNextWidget(var_10);                         // 0x45c6f5..0x45c6fc: push eax; ecx = [ebp-0x18]; call sub_418fe0
      var_18.setPrevWidget(var_1c);                         // 0x45c701..0x45c708: eax = [ebp-0x1c]; push eax; ecx = [ebp-0x18]; call sub_419000
      // Element 2 (+0xc0)
      // 0x45c70d..0x45c725: push 0x18; push 0x2; push 0xb4; push 0x10e; push 0x194; push 0xb; ecx = [ebp-0x10]; call sub_4068a6
      var_10.initLayout(0xb, 0x194, 0x10e, 0xb4, 2, 0x18);
      var_10.setText(var_30);                         // 0x45c72a..0x45c731: lea eax, [ebp-0x30]; push eax; ecx = [ebp-0x10]; call sub_406960
      var_10.setFocused(0);                              // 0x45c736..0x45c73b: push 0x0; ecx = [ebp-0x10]; call sub_4072e0
      const var_c = this.numberInputs[3];                    // 0x45c740: lea eax, [ebx+0x108]; [ebp-0xc] = eax @0x45c74a
      var_10.setNextWidget(var_c);                          // 0x45c746..0x45c74d: push eax; ecx = [ebp-0x10]; call sub_418fe0
      var_10.setPrevWidget(var_18);                         // 0x45c752..0x45c759: eax = [ebp-0x18]; push eax; ecx = [ebp-0x10]; call sub_419000
      // Element 3 (+0x108)
      // 0x45c75e..0x45c776: push 0x18; push 0x2; push 0xb4; push 0x13a; push 0x194; push 0xb; ecx = [ebp-0xc]; call sub_4068a6
      var_c.initLayout(0xb, 0x194, 0x13a, 0xb4, 2, 0x18);
      var_c.setText(var_30);                          // 0x45c77b..0x45c782: lea eax, [ebp-0x30]; push eax; ecx = [ebp-0xc]; call sub_406960
      var_c.setFocused(0);                               // 0x45c787..0x45c78c: push 0x0; ecx = [ebp-0xc]; call sub_4072e0
      const var_8 = this.numberInputs[4];                    // 0x45c791: lea eax, [ebx+0x150]; [ebp-0x8] = eax @0x45c79b
      var_c.setNextWidget(var_8);                           // 0x45c797..0x45c79e: push eax; ecx = [ebp-0xc]; call sub_418fe0
      var_c.setPrevWidget(var_10);                          // 0x45c7a3..0x45c7aa: eax = [ebp-0x10]; push eax; ecx = [ebp-0xc]; call sub_419000
      // Element 4 (+0x150)
      // 0x45c7af..0x45c7c7: push 0x18; push 0x2; push 0xb4; push 0x166; push 0x194; push 0xb; ecx = [ebp-0x8]; call sub_4068a6
      var_8.initLayout(0xb, 0x194, 0x166, 0xb4, 2, 0x18);
      var_8.setText(var_30);                          // 0x45c7cc..0x45c7d3: lea eax, [ebp-0x30]; push eax; ecx = [ebp-0x8]; call sub_406960
      var_8.setFocused(0);                               // 0x45c7d8..0x45c7dd: push 0x0; ecx = [ebp-0x8]; call sub_4072e0
      const var_4 = this.numberInputs[5];                    // 0x45c7e2: lea eax, [ebx+0x198]; [ebp-0x4] = eax @0x45c7ec
      var_8.setNextWidget(var_4);                           // 0x45c7e8..0x45c7ef: push eax; ecx = [ebp-0x8]; call sub_418fe0
      var_8.setPrevWidget(var_c);                           // 0x45c7f4..0x45c7fb: eax = [ebp-0xc]; push eax; ecx = [ebp-0x8]; call sub_419000
      // Element 5 (+0x198)
      // 0x45c800..0x45c818: push 0x18; push 0x2; push 0xb4; push 0x192; push 0x194; push 0xb; ecx = [ebp-0x4]; call sub_4068a6
      var_4.initLayout(0xb, 0x194, 0x192, 0xb4, 2, 0x18);
      var_4.setText(var_30);                          // 0x45c81d..0x45c824: lea eax, [ebp-0x30]; push eax; ecx = [ebp-0x4]; call sub_406960
      var_4.setFocused(0);                               // 0x45c829..0x45c82e: push 0x0; ecx = [ebp-0x4]; call sub_4072e0
      var_4.setNextWidget(var_14);                          // 0x45c833..0x45c83a: eax = [ebp-0x14]; push eax; ecx = [ebp-0x4]; call sub_418fe0
      var_4.setPrevWidget(var_8);                           // 0x45c83f..0x45c846: eax = [ebp-0x8]; push eax; ecx = [ebp-0x4]; call sub_419000
      // Element 6 (+0x1e0)
      // 0x45c84b..0x45c863: push 0x18; push 0x2; push 0xb4; push 0x1be; push 0x194; push 0xb; ecx = [ebp-0x14]; call sub_4068a6
      var_14.initLayout(0xb, 0x194, 0x1be, 0xb4, 2, 0x18);
      var_14.setText(var_30);                         // 0x45c868..0x45c86f: lea eax, [ebp-0x30]; push eax; ecx = [ebp-0x14]; call sub_406960
      var_14.setFocused(0);                              // 0x45c874..0x45c879: push 0x0; ecx = [ebp-0x14]; call sub_4072e0
      var_14.setNextWidget(var_1c);                         // 0x45c87e..0x45c885: eax = [ebp-0x1c]; push eax; ecx = [ebp-0x14]; call sub_418fe0
      var_14.setPrevWidget(var_4);                          // 0x45c88a..0x45c891: eax = [ebp-0x4]; push eax; ecx = [ebp-0x14]; call sub_419000
      G.data_477994.setFocusedWidget(var_1c);                  // 0x45c896..0x45c8a0: eax = [ebp-0x1c]; push eax; ecx = [0x477994]; call sub_4072c0
      // 0x45c8a5: add esp, 0x8 (pops the sprintf arguments)
      return this;                                         // 0x45c8a8: mov eax, ebx
    }

    // Port of sub_45c920 — PseudoC-result/sub_45c920.c; ghidra fcn.0045c920.c; disasm 0x45c920
    // __thiscall: ecx = this (spilled @0x45c924), one stack slot s0 (ret 4 @0x45c943), never read.
    // The `push eax` @0x45c923 only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the licence screen surfaces; returns 1 on success, 0 on failure. */
    setupLicenceScreen(unused1: any): any {
      G.data_477994.getPrimarySurface();                          // 0x45c927..0x45c92d: ecx = [0x477994]; call sub_407800 (result unused)
      const eax = this.loadSurfaces();                      // 0x45c932..0x45c935: ecx = [ebp-0x4]; call sub_45c946
      // 0x45c93a..0x45c93f: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(eax, 1) ? 0 : 1;
    }

    // Port of sub_45c946 — PseudoC-result/sub_45c946.c; ghidra fcn.0045c946.c; disasm 0x45c946
    // Loader. __thiscall: ecx = this (@0x45c94e), plain `ret` (0x45c9bd/0x45ca63/0x45ca8a/0x45cab1).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\Licence.bmp into +0x0 and
    // Pics\LicencB.bmp into +0x4 and sets the buttons' colour key to -1. Returns 1, or 0 on failure.
    /** Loads Licence.bmp and LicencB.bmp surfaces (and palette); returns 1 or 0. */
    loadSurfaces(): any {
      const var_1c = new CDib();                // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      var_1c.initDib();                                 // 0x45c950..0x45c953: lea ecx, [ebp-0x1c]; call sub_407d50 (CDib ctor)
      const var_14 = new CDib();                // [ebp-0x14] stack CDib (decision X2 for stack-local structs)
      var_14.initDib();                                 // 0x45c958..0x45c95b: lea ecx, [ebp-0x14]; call sub_407d50 (CDib ctor)
      const var_c = G.data_477994.getPrimarySurface();            // 0x45c960..0x45c96b: ecx = [0x477994]; call sub_407800; mov [ebp-0xc], eax
      const var_8 = G.data_477994.getDirectDraw();            // 0x45c96e..0x45c979: ecx = [0x477994]; call sub_407820; mov [ebp-0x8], eax
      const eax = this.palette;                          // 0x45c97c: mov eax, [ebx+0x8]
      if (eax !== 0) {                                    // 0x45c97f..0x45c981: test eax, eax; je 0x45ca09
        var_c.setPalette(eax);                   // 0x45c987..0x45c990: push eax; push [ebp-0xc]; call [[ecx]+0x7c] (SetPalette)
        // 0x45c993..0x45c9a0: push 0x408; call sub_46a378 (operator new); add esp, 4; mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x45c998). The 4 bytes past palPalEntry[255] have no SDK field and are not
        // represented. Every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const esi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (esi === 0) {                                  // 0x45c9a2..0x45c9a4: test esi, esi; jne 0x45c9be
          var_14.destructDib();                             // 0x45c9a6..0x45c9a9: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
          var_1c.destructDib();                             // 0x45c9ae..0x45c9b1: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
          return 0;                                       // 0x45c9b6: xor eax, eax
        }
        esi.field_0x0 = 0x300;                            // 0x45c9be: mov word [esi], 0x300 (palVersion)
        esi.field_0x2 = 0x100;                            // 0x45c9c3: mov word [esi+0x2], 0x100 (palNumEntries)
        const ecx_9 = this.palette;                      // 0x45c9d6: mov ecx, [ebx+0x8]
        // 0x45c9c9..0x45c9dc: lea ecx, [esi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10] (GetEntries)
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        ecx_9.getEntries(0, 0, 0x100, fieldPtr(esi, 0x4));
        const var_4 = CreatePalette(esi);                 // 0x45c9df..0x45c9e6: push esi; call [0x401f50] CreatePalette; mov [ebp-0x4], eax
        crtOperatorDelete(esi);                                  // 0x45c9e9..0x45c9ea: push esi; call sub_46af0c (operator delete)
        GetNearestPaletteIndex(var_4, 0x24a374f);         // 0x45c9ef..0x45c9f7: push 0x24a374f; push [ebp-0x4]; call [0x401f54] (result unused)
        DeleteObject(var_4);                              // 0x45c9fd..0x45ca00: push [ebp-0x4]; call [0x401f5c] DeleteObject
        // 0x45ca06: add esp, 0x4 (pops the sub_46af0c argument)
      }
      // 0x45ca09..0x45ca1a: push 0; push 0; push 0x48e24e ("Pics\Licence.bmp", _globals.md line 1996); push [ebp-0x8];
      //                     call sub_407830; add esp, 0x10 (4 slots pushed, passed literally per _abi.json s0..s3)
      let eax_6: any = ddLoadBitmap(var_8, 0x48e24e, 0, 0);
      this.backgroundSurface = eax_6;                              // 0x45ca1d: mov [ebx], eax
      if (eax_6 === 0) {                                  // 0x45ca1f..0x45ca21: test eax, eax; je 0x45ca64
        // 0x45ca64..0x45ca6b: push 0; push 0x48e270 ("Couldn't load surface Pics\Licence.bmp", _globals.md line 1998);
        //                     call sub_437280
        appendErrorLog(0x48e270, 0);
        var_14.destructDib();                               // 0x45ca70..0x45ca73: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
        var_1c.destructDib();                               // 0x45ca78..0x45ca7b: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
        // 0x45ca80: add esp, 0x8 (pops the sub_437280 arguments)
        return 0;                                         // 0x45ca83: xor eax, eax
      }
      // 0x45ca23..0x45ca34: push 0; push 0; push 0x48e25f ("Pics\LicencB.bmp", _globals.md line 1997); push [ebp-0x8];
      //                     call sub_407830; add esp, 0x10 (4 slots pushed, as above)
      eax_6 = ddLoadBitmap(var_8, 0x48e25f, 0, 0);
      this.buttonSurface = eax_6;                              // 0x45ca37: mov [ebx+0x4], eax
      if (eax_6 === 0) {                                  // 0x45ca3a..0x45ca3c: test eax, eax; je 0x45ca8b
        // 0x45ca8b..0x45ca92: push 0; push 0x48e297 ("Couldn't load surface Pics\LicencB.bmp", _globals.md line 1999);
        //                     call sub_437280
        appendErrorLog(0x48e297, 0);
        var_14.destructDib();                               // 0x45ca97..0x45ca9a: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
        var_1c.destructDib();                               // 0x45ca9f..0x45caa2: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
        // 0x45caa7: add esp, 0x8 (pops the sub_437280 arguments)
        return 0;                                         // 0x45caaa: xor eax, eax
      }
      ddSetColorKey(eax_6, -1);                              // 0x45ca3e..0x45ca41: push -0x1; push eax; call sub_407ce7
      var_14.destructDib();                                 // 0x45ca46..0x45ca49: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
      var_1c.destructDib();                                 // 0x45ca4e..0x45ca51: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
      // 0x45ca56: add esp, 0x8 (pops the sub_407ce7 arguments)
      return 1;                                           // 0x45ca59: mov eax, 0x1
    }

    // Port of sub_45cab2 — PseudoC-result/sub_45cab2.c; ghidra fcn.0045cab2.c; disasm 0x45cab2
    // Draw. __thiscall: ecx = this (spilled to [ebp-0x4c] @0x45cabb), plain `ret` (0x45ccfb, the only exit). Blits the
    // background; for each of the 7 fields parses its text with atol into +0x14[i], re-formats it with "%ld" and writes
    // the result back into the field when it differs (unless both the number is 0 and the text is empty), and draws the
    // field. Then recomputes the licence-valid flag +0x10 from the checksum, blits the accept button (if valid) and the
    // hovered button, and draws string-table text 0xa/0 inside a GetDC/ReleaseDC pair. Returns whatever eax holds at
    // 0x45ccf5 (tracked in `eax` below; the only caller ignores it).
    /** Draws background and fields, parses licence numbers and updates the valid flag. */
    drawLicenceScreen(): any {
      const edi = G.data_477994.getBackBuffer();              // 0x45cabe..0x45cac9: ecx = [0x477994]; call sub_41ab62; mov edi, eax (back buffer)
      let eax: any = 0;                                        // 0x45cacb: xor eax, eax
      // [ebp-0x48] RECT: +0x0 left [ebp-0x48], +0x4 top [ebp-0x44], +0x8 right [ebp-0x40], +0xc bottom [ebp-0x3c]
      const var_48 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_48.field_0x0 = 0;                               // 0x45cacd: mov [ebp-0x48], eax
      var_48.field_0x4 = 0;                               // 0x45cad0: mov [ebp-0x44], eax
      var_48.field_0x8 = 0x320;                           // 0x45cad3: mov dword [ebp-0x40], 0x320
      var_48.field_0xc = 0x258;                           // 0x45cada: mov dword [ebp-0x3c], 0x258
      if (edi === 0) {                                    // 0x45cae1..0x45cae3: test edi, edi; je 0x45ccf5
        return eax;
      }
      eax = this;                                       // 0x45cae9: mov eax, [ebp-0x4c]
      if (eax.backgroundSurface === 0) {                          // 0x45caec..0x45caef: cmp dword [eax], 0x0; je 0x45ccf5
        return eax;
      }
      if (eax.buttonSurface === 0) {                          // 0x45caf5..0x45caf9: cmp dword [eax+0x4], 0x0; je 0x45ccf5
        return eax;
      }
      let ebx: any;
      for (;;) {
        // 0x45caff..0x45cb11: push 0; lea ecx, [ebp-0x48]; push ecx; push dword [this]; push 0; push 0; push edi;
        //                     call [[edi]+0x1c] (BltFast)
        ebx = edi.bltFast(0, 0, this.backgroundSurface, var_48, 0);   // 0x45cb14: mov ebx, eax
        if (ebx === 0) break;                             // 0x45cb16..0x45cb18: test ebx, ebx; je 0x45cb35
        // 0x45cb1a..0x45cb20: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x45ccfc
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x45cb26..0x45cb2b: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x45cb2d..0x45cb2f: test ebx, ebx; je 0x45ccfc (else fall to 0x45cb35)
        }
        // 0x45ccfc..0x45cd08: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x45caff; jmp 0x45cb35
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x45cb35..0x45cb5a: [ebp-0x1c] = [ebp-0x10] = ebx = this+0x30 (widget pointer); [ebp-0x18] = [ebp-0xc] = esi =
      //                     this+0x14 (number pointer); [ebp-0x8] = this+0x228 (end of the widget array).
      //                     Element i: ebx = this+0x30+0x48*i → field_0x30[i]; esi = this+0x14+4*i → field_0x14[i].
      // [ebp-0x34]..[ebp-0x21]: char buffer, 0x14 bytes (next local is [ebp-0x20])
      const var_34 = new Int8Array(0x14);
      let i: any = 0;
      do {
        // 0x45cb5d..0x45cb65: ecx = ebx - [ebp-0x10] + [ebp-0x1c] (= ebx, the same widget); mov [ebp-0x4], ecx
        const var_4 = this.numberInputs[i];
        // 0x45cb68..0x45cb6e: call sub_414e00 (ecx = [ebp-0x4] value); push eax; call sub_46b340 (atol)
        const n = atol(var_4.getText());
        // 0x45cb73..0x45cb7b: ecx = esi - [ebp-0xc]; edx = [ebp-0x18]; mov [ecx+edx], eax (= *esi)
        this.licenceNumbers[i] = n | 0;
        // 0x45cb7e..0x45cb88: push eax; push 0x48e2be ("%ld"); lea ecx, [ebp-0x34]; push ecx; call sub_46956c (sprintf);
        //                     add esp, 0x10 @0x45cb8d (pops the atol argument and the 3 sprintf slots)
        sprintf(var_34, 0x48e2be, n);
        // 0x45cb90..0x45cb9c: ecx = ebx; call sub_414e00; push eax; lea ecx, [ebp-0x34]; push ecx; call sub_4691c0 (strcmp);
        //                     add esp, 0x8 @0x45cba1
        const r = strcmp(var_34, this.numberInputs[i].getText());
        if (r !== 0) {                                    // 0x45cba4..0x45cba6: test eax, eax; je 0x45cbc5
          // 0x45cba8..0x45cbab: cmp dword [esi], 0x0; jne 0x45cbb9
          // 0x45cbad..0x45cbb7: ecx = ebx; call sub_414e00; cmp byte [eax], 0x0; je 0x45cbc5
          if (this.licenceNumbers[i] !== 0 || cbyte(this.numberInputs[i].getText(), 0) !== 0) {
            var_4.setText(var_34);                    // 0x45cbb9..0x45cbc0: lea ecx, [ebp-0x34]; push ecx; ecx = [ebp-0x4]; call sub_406960
          }
        }
        const w = this.numberInputs[i];
        w.draw();                                 // 0x45cbc5..0x45cbc9: ecx = ebx; edx = [ebx]; call [edx] (CTextWidget slot 0)
        // 0x45cbcb..0x45cbda: add ebx, 0x48; mov ecx, 0x4; add esi, ecx; edx = [ebp-0x8]; cmp edx, ebx; ja 0x45cb5d
        //                     (unsigned: loops while this+0x30+0x48*(i+1) < this+0x228, i.e. i+1 < 7). ecx stays 4.
        i = i + 1;
      } while (i < 7);
      eax = this;                                       // 0x45cbe0: mov eax, [ebp-0x4c]
      const edx = this.licenceNumbers[0];                   // 0x45cbe3: mov edx, [eax+0x14]
      let valid: any = false;
      // 0x45cbe6..0x45cbec: cmp edx, 0x3e7; jg 0x45cd0d (signed)
      // 0x45cd0d..0x45cd13: cmp edx, 0x9c4; jl 0x45cbf2 (signed)
      if (edx > 0x3e7 && !(edx < 0x9c4)) {
        let var_38: any = 0;                                   // 0x45cd19: mov dword [ebp-0x38], 0x0
        let ebx_1: any = 1;                                    // 0x45cd20: mov ebx, 0x1
        // 0x45cd25..0x45cd2b: add eax, 0x14; mov [ebp-0x14], eax (= this+0x14); mov esi, ecx (= 4, left by the loop above)
        let esi: any = 4;
        do {
          // 0x45cd2d..0x45cd37: mov eax, ebx; cdq; xor eax, edx; and eax, 0x1; add edx, eax
          const sgn = ebx_1 >> 31;
          const odd = (sgn + ((ebx_1 ^ sgn) & 1)) | 0;
          const v = this.licenceNumbers[esi >> 2];          // [esi + [ebp-0x14]] = *(this+0x14+esi)
          if (odd === 0) {                                // 0x45cd39..0x45cd3b: test edx, edx; jne 0x45cd48
            var_38 = (var_38 + v) | 0;                    // 0x45cd3d..0x45cd43: ecx = [esi + this+0x14]; add [ebp-0x38], ecx
          } else {
            // 0x45cd48..0x45cd53: ecx = [esi + this+0x14]; lea ecx, [ecx+4*ecx]; add ecx, ecx; add [ebp-0x38], ecx
            var_38 = (var_38 + Math.imul(v, 10)) | 0;
          }
          esi = (esi + 4) | 0;                            // 0x45cd56: add esi, 0x4
          ebx_1 = (ebx_1 + 1) | 0;                        // 0x45cd59: inc ebx
        } while (ult(ebx_1, 6));                          // 0x45cd5a..0x45cd5d: cmp ebx, 0x6; jb 0x45cd2d
        if (var_38 > 0) {                                 // 0x45cd5f..0x45cd63: cmp dword [ebp-0x38], 0x0; jle 0x45cbf2 (signed)
          // 0x45cd69..0x45cd74: mov ecx, 0x3039; eax = [ebp-0x38]; cdq; idiv ecx; mov [ebp-0x38], edx (signed remainder)
          var_38 = (var_38 % 0x3039) | 0;
          // 0x45cd77..0x45cd7f: eax = [ebp-0x4c]; ecx = [eax+0x2c] (= field_0x14[6]); cmp ecx, edx; jne 0x45cbf2
          if (this.licenceNumbers[6] === var_38) {
            this.isLicenceValid = 1;                        // 0x45cd85: mov dword [eax+0x10], 0x1; jmp 0x45cbfc
            valid = true;
          }
        }
      }
      if (!valid) {
        this.isLicenceValid = 0;                            // 0x45cbf2..0x45cbf5: eax = [ebp-0x4c]; mov dword [eax+0x10], 0x0
      }
      eax = this;                                       // 0x45cbfc: mov eax, [ebp-0x4c]
      if (eax.isLicenceValid !== 0) {                         // 0x45cbff..0x45cc03: cmp dword [eax+0x10], 0x0; je 0x45cc31
        var_48.field_0x0 = 0;                             // 0x45cc05..0x45cc07: xor ecx, ecx; mov [ebp-0x48], ecx
        var_48.field_0x4 = 0;                             // 0x45cc0a: mov [ebp-0x44], ecx
        var_48.field_0x8 = 0xc6;                          // 0x45cc0d: mov dword [ebp-0x40], 0xc6
        var_48.field_0xc = 0x2a;                          // 0x45cc14: mov dword [ebp-0x3c], 0x2a
        // 0x45cc1b..0x45cc2e: push 0x11; push &rect; push [eax+0x4]; push 0x217; push 0x66; push edi; call [[edi]+0x1c] (BltFast)
        eax = edi.bltFast(0x66, 0x217, eax.field_0x4, var_48, 0x11);
      }
      eax = this;                                       // 0x45cc31: mov eax, [ebp-0x4c]
      const ecx = eax.hoveredButton;                          // 0x45cc34: mov ecx, [eax+0xc]
      if (ecx === 0) {                                    // 0x45cc37..0x45cc39: test ecx, ecx; je 0x45cc42
        var_48.field_0x0 = 0;                             // 0x45cc42: mov dword [ebp-0x48], 0x0
        var_48.field_0x4 = 0x2a;                          // 0x45cc49: mov dword [ebp-0x44], 0x2a
        var_48.field_0x8 = 0xc6;                          // 0x45cc50: mov dword [ebp-0x40], 0xc6
        var_48.field_0xc = 0x54;                          // 0x45cc57: mov dword [ebp-0x3c], 0x54
        // 0x45cc5e..0x45cc74: push 0x11; push &rect; push [this+0x4]; push 0x217; push 0x66; push edi; call [[edi]+0x1c] (BltFast)
        eax = edi.bltFast(0x66, 0x217, this.buttonSurface, var_48, 0x11);
      } else if (ecx === 1) {                             // 0x45cc3b..0x45cc3e: cmp ecx, 0x1; je 0x45cc79 (else jmp 0x45ccae)
        var_48.field_0x0 = 0;                             // 0x45cc79: mov dword [ebp-0x48], 0x0
        var_48.field_0x4 = 0x54;                          // 0x45cc80: mov dword [ebp-0x44], 0x54
        var_48.field_0x8 = 0xc6;                          // 0x45cc87: mov dword [ebp-0x40], 0xc6
        var_48.field_0xc = 0x7e;                          // 0x45cc8e: mov dword [ebp-0x3c], 0x7e
        // 0x45cc95..0x45ccab: push 0x11; push &rect; push [eax+0x4]; push 0x217; push 0x1f6; push edi; call [[edi]+0x1c] (BltFast)
        eax = edi.bltFast(0x1f6, 0x217, eax.field_0x4, var_48, 0x11);
      }
      const var_20 = localRef(0);                         // [ebp-0x20] HDC out-param (written by GetDC before any read)
      // 0x45ccae..0x45ccb5: lea eax, [ebp-0x20]; push eax; push edi; call [[edi]+0x44] (GetDC)
      eax = edi.getDC(var_20);
      if (eax === 0) {                                    // 0x45ccb8..0x45ccba: test eax, eax; jne 0x45ccf5
        // Stack sharing (§7a): 0x45ccbc..0x45ccd1 push 2; push 0x67; push 0x30c; push 0x244; push 0x190; push 0; push 0xa.
        // sub_467000 (ret 8) pops only 0xa and 0; the remaining 0x190, 0x244, 0x30c, 0x67, 2 become slots s2..s6 of sub_41a648.
        const str = G.data_4a0cc0.getString(0xa, 0);    // 0x45ccd3..0x45ccd8: mov ecx, 0x4a0cc0; call sub_467000
        // 0x45ccdd..0x45cce7: push eax; push [ebp-0x20]; ecx = [0x477994] (not read: _abi.json has no ecx); call sub_41a648
        drawShadowedTextAligned(var_20.get(), str, 0x190, 0x244, 0x30c, 0x67, 2);
        // sub_41a648 returns none (eax stale); eax is overwritten by ReleaseDC below.
        // 0x45ccec..0x45ccf2: push [ebp-0x20]; push edi; call [[edi]+0x68] (ReleaseDC)
        eax = edi.releaseDC(var_20.get());
      }
      return eax;                                         // 0x45ccf5: eax as left by the last call on the path
    }

    // Port of sub_45c8b1 — PseudoC-result/sub_45c8b1.c; ghidra fcn.0045c8b1.c; disasm 0x45c8b1
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x45c8b6), plain `ret` (0x45c918). Releases both surfaces and the
    // palette (detaching it from the primary surface first), then destroys the 7 embedded widgets via sub_45d060.
    /** Releases both surfaces and the palette, then destroys the seven input widgets. */
    destroyLicenceScreen(): any {
      const esi = G.data_477994.getPrimarySurface();              // 0x45c8b8..0x45c8c3: ecx = [0x477994]; call sub_407800; mov esi, eax
      let ecx: any = this.backgroundSurface;                            // 0x45c8c5: mov ecx, [ebx]
      if (ecx !== 0) {                                    // 0x45c8c7..0x45c8c9: test ecx, ecx; je 0x45c8d7
        ecx.release();                             // 0x45c8cb..0x45c8ce: push ecx; mov ecx, [ecx]; call [ecx+0x8] (Release)
        this.backgroundSurface = 0;                                // 0x45c8d1: mov dword [ebx], 0x0
      }
      ecx = this.buttonSurface;                                // 0x45c8d7: mov ecx, [ebx+0x4]
      if (ecx !== 0) {                                    // 0x45c8da..0x45c8dc: test ecx, ecx; je 0x45c8eb
        ecx.release();                             // 0x45c8de..0x45c8e1: push ecx; mov ecx, [ecx]; call [ecx+0x8] (Release)
        this.buttonSurface = 0;                                // 0x45c8e4: mov dword [ebx+0x4], 0x0
      }
      if (this.palette !== 0) {                          // 0x45c8eb..0x45c8ef: cmp dword [ebx+0x8], 0x0; je 0x45c90d
        if (esi !== 0) {                                  // 0x45c8f1..0x45c8f3: test esi, esi; je 0x45c8fd
          esi.setPalette(0);                       // 0x45c8f5..0x45c8fa: push 0x0; push esi; call [[esi]+0x7c] (SetPalette)
        }
        const eax = this.palette;                        // 0x45c8fd: mov eax, [ebx+0x8]
        eax.release();                             // 0x45c900..0x45c903: push eax; mov eax, [eax]; call [eax+0x8] (Release)
        this.palette = 0;                                // 0x45c906: mov dword [ebx+0x8], 0x0
      }
      destroyLicenceTextWidgets(this.numberInputs);                         // 0x45c90d..0x45c910: lea ecx, [ebx+0x30]; call sub_45d060 (array dtor)
      return; // eax not set: original returns caller's stale eax (sub_45d060 returns none, _abi.json)
    }

    // Port of sub_45cd91 — PseudoC-result/sub_45cd91.c; ghidra fcn.0045cd91.c; disasm 0x45cd91
    // Click. __thiscall: ecx = this (@0x45cd9a), two stack slots s0 = x, s1 = y (each read as a word @0x45cdae /
    // 0x45cdb2 / 0x45cdcc / 0x45cdea / 0x45cdfe; button tests are unsigned 16-bit jbe/jae/jb; ret 8).
    // A click on one of the 7 fields moves the focus to it (returns 0). Otherwise, inside y∈(0x217,0x241): button 0
    // (x∈(0x66,0x12c), only when +0x10 is set) writes the 7 numbers to "LCData.bin" and returns 1 (0 if fopen fails);
    // button 1 (x∈(0x1f6,0x2bc)) sets the word flag 0x476970 to 1 and returns 2. Anything else returns 0.
    /** Focuses a clicked field, or handles OK (writes LCData.bin, returns 1) and Cancel (returns 2). */
    handleClick(x: any, y: any): any {
      const var_14 = G.data_477994.getPrimarySurface();           // 0x45cd9c..0x45cda7: ecx = [0x477994]; call sub_407800; mov [ebp-0x14], eax
      let edi: any = lo16u(y);                                // 0x45cdaa: movzx edi, word [ebp+0xc]
      const var_10 = lo16u(x);                           // 0x45cdae..0x45cdb2: movzx ecx, word [ebp+0x8]; mov [ebp-0x10], ecx
      // 0x45cdb5..0x45cdc4: lea ebx, [esi+0x30]; [ebp-0xc] = ebx; [ebp-0x8] = [ebp-0xc] + 0x1f8 (= this+0x228, end)
      //                     Element i: ebx = this+0x30+0x48*i → field_0x30[i].
      // 0x45cdc7: jmp 0x45ce84
      let i: any = 0;
      do {
        // 0x45ce84..0x45ce8a: push edi; push [ebp-0x10]; mov ecx, ebx; call sub_406928
        if (this.numberInputs[i].containsPoint(var_10, edi) !== 0) {   // 0x45ce8f..0x45ce91: test eax, eax; je 0x45cef7
          // 0x45ce93..0x45cea0: eax = ebx - [ebp-0xc]; mov ecx, 0x48; cdq; idiv ecx; mov edi, eax (= i)
          edi = i;
          const eax = G.data_477994.getFocusedWidget();          // 0x45cea2..0x45cea8: ecx = [0x477994]; call sub_419020
          if (eax !== 0) {                                // 0x45cead..0x45ceaf: test eax, eax; je 0x45ceba
            eax.setFocused(0);                           // 0x45ceb1..0x45ceb5: push 0x0; mov ecx, eax; call sub_4072e0
          }
          // 0x45ceba..0x45cec5: mov ecx, edi; imul ecx, ecx, 0x48; add ecx, esi; add ecx, 0x30; push ecx; mov [ebp-0x4], ecx
          const var_4 = this.numberInputs[edi];
          G.data_477994.setFocusedWidget(var_4);               // 0x45cec8..0x45cece: ecx = [0x477994]; call sub_4072c0
          var_4.setFocused(1);                           // 0x45ced3..0x45ced8: push 0x1; ecx = [ebp-0x4]; call sub_4072e0
          G.data_477994.playSound(0, 0);                // 0x45cedd..0x45cee7: push 0; push 0; ecx = [0x477994]; call sub_41d670
          return 0;                                       // 0x45ceec: xor eax, eax
        }

        // 0x45cef7..0x45ceff: add ebx, 0x48; ecx = [ebp-0x8]; cmp ecx, ebx; ja 0x45ce84
        //                     (unsigned: loops while this+0x30+0x48*(i+1) < this+0x228, i.e. i+1 < 7)
        i = i + 1;
      } while (i < 7);
      // 0x45cf05: jmp 0x45cdcc
      let ax: any = lo16u(y);                                 // 0x45cdcc: mov ax, word [ebp+0xc]
      if (ax <= 0x217) {                                  // 0x45cdd0..0x45cdd4: cmp ax, 0x217; jbe 0x45ce79 (unsigned)
        return 0;                                         // 0x45ce79: xor eax, eax
      }
      if (ax >= 0x241) {                                  // 0x45cdda..0x45cdde: cmp ax, 0x241; jae 0x45ce79 (unsigned)
        return 0;                                         // 0x45ce79: xor eax, eax
      }
      if (this.isLicenceValid !== 0) {                         // 0x45cde4..0x45cde8: cmp dword [esi+0x10], 0x0; je 0x45cdfe
        ax = lo16u(x);                                   // 0x45cdea: mov ax, word [ebp+0x8]
        // 0x45cdee..0x45cdf8: cmp ax, 0x66; jbe 0x45cdfe; cmp ax, 0x12c; jb 0x45cf0a (unsigned)
        if (ax > 0x66 && ax < 0x12c) {
          // 0x45cf0a
          G.data_477994.playSound(0, 0);                // 0x45cf0a..0x45cf14: push 0; push 0; ecx = [0x477994]; call sub_41d670
          // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
          const var_24 = zeroInit({}, 'W32_RECT');        // stack-local SDK struct (§12d)
          var_24.field_0x0 = 0;                           // 0x45cf19: mov dword [ebp-0x24], 0x0
          var_24.field_0x4 = 0x7e;                        // 0x45cf20: mov dword [ebp-0x20], 0x7e
          var_24.field_0x8 = 0xc6;                        // 0x45cf27: mov dword [ebp-0x1c], 0xc6
          var_24.field_0xc = 0xa8;                        // 0x45cf2e: mov dword [ebp-0x18], 0xa8
          // 0x45cf35..0x45cf4d: push 0x11; push &rect; push [esi+0x4]; push 0x217; push 0x66; push [ebp-0x14];
          //                     call [[ebp-0x14]+0x1c] (BltFast; result unused)
          var_14.bltFast(0x66, 0x217, this.buttonSurface, var_24, 0x11);
          // 0x45cf50..0x45cf62: push 0x48e2cd ("w"); push 0x48e2c2 ("LCData.bin"); call sub_46af58 (fopen); add esp, 0x8;
          //                     mov ebx, eax
          const ebx = fopen(0x48e2c2, 0x48e2cd);
          if (ebx === 0) {                                // 0x45cf64..0x45cf66: test ebx, ebx; je 0x45ce79
            return 0;                                     // 0x45ce79: xor eax, eax
          }
          // 0x45cf6c..0x45cf87: push [esi+0x2c]; push [esi+0x28]; push [esi+0x24]; push [esi+0x20]; push [esi+0x1c];
          //                     push [esi+0x18]; push [esi+0x14]; push 0x48e2cf ("%ld %ld %ld %ld %ld %ld %ld\n"); push ebx;
          //                     call sub_46950c (fprintf) — 9 slots pushed
          fprintf(ebx, 0x48e2cf, this.licenceNumbers[0], this.licenceNumbers[1], this.licenceNumbers[2], this.licenceNumbers[3],
            this.licenceNumbers[4], this.licenceNumbers[5], this.licenceNumbers[6]);
          fclose(ebx);                                // 0x45cf8c..0x45cf8d: push ebx; call sub_46ae64 (fclose)
          Sleep(0xfa);                                    // 0x45cf92..0x45cf97: push 0xfa; call [0x401f14] Sleep
          // 0x45cf9d: add esp, 0x28 (pops the 9 fprintf and 1 fclose slots)
          return 1;                                       // 0x45cfa0: mov eax, 0x1
        }
      }
      ax = lo16u(x);                                     // 0x45cdfe: mov ax, word [ebp+0x8]
      if (ax <= 0x1f6) {                                  // 0x45ce02..0x45ce06: cmp ax, 0x1f6; jbe 0x45ce79 (unsigned)
        return 0;                                         // 0x45ce79: xor eax, eax
      }
      if (ax >= 0x2bc) {                                  // 0x45ce08..0x45ce0c: cmp ax, 0x2bc; jae 0x45ce79 (unsigned)
        return 0;                                         // 0x45ce79: xor eax, eax
      }
      G.data_476970 = setLo16(G.data_476970, 1);          // 0x45ce0e: mov word [0x476970], 0x1 (lo16 of G.data_476970)
      G.data_477994.playSound(0, 0);                    // 0x45ce17..0x45ce21: push 0; push 0; ecx = [0x477994]; call sub_41d670
      // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
      const var_24 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_24.field_0x0 = 0;                               // 0x45ce26: mov dword [ebp-0x24], 0x0
      var_24.field_0x4 = 0xa8;                            // 0x45ce2d: mov dword [ebp-0x20], 0xa8
      var_24.field_0x8 = 0xc6;                            // 0x45ce34: mov dword [ebp-0x1c], 0xc6
      var_24.field_0xc = 0xd2;                            // 0x45ce3b: mov dword [ebp-0x18], 0xd2
      // 0x45ce42..0x45ce5d: push 0x11; push &rect; push [esi+0x4]; push 0x217; push 0x1f6; push [ebp-0x14];
      //                     call [[ebp-0x14]+0x1c] (BltFast; result unused)
      var_14.bltFast(0x1f6, 0x217, this.buttonSurface, var_24, 0x11);
      Sleep(0xfa);                                        // 0x45ce60..0x45ce65: push 0xfa; call [0x401f14] Sleep
      return 2;                                           // 0x45ce6b: mov eax, 0x2
    }

    // Port of sub_45cfb0 — PseudoC-result/sub_45cfb0.c; ghidra fcn.0045cfb0.c; disasm 0x45cfb0
    // Mouse move. __thiscall: ecx = this (@0x45cfb5), two stack slots s0 = x, s1 = y (each read as a word @0x45cfb7 /
    // 0x45cfc0; compares are unsigned 16-bit jbe/jae; ret 8). Hit-tests the two buttons inside y∈(0x217,0x241): button 0
    // x∈(0x66,0x12c) only when +0x10 is set, button 1 x∈(0x1f6,0x2bc) (tested after button 0, so it wins). Plays sound 9
    // when the hovered button changes to another button and stores the result (-1 none) in +0xc.
    /** Tracks the hovered button in +0xc and plays a sound when it changes. */
    handleMouseMove(x: any, y: any): any {
      const cx = lo16u(x);                               // 0x45cfb7: mov cx, word [ebp+0x8]
      let ebx: any = -1;                                       // 0x45cfbb: mov ebx, 0xffffffff
      const dx = lo16u(y);                               // 0x45cfc0: mov dx, word [ebp+0xc]
      // 0x45cfc4..0x45cfd0: cmp dx, 0x217; jbe 0x45cffa; cmp dx, 0x241; jae 0x45cffa (unsigned)
      if (dx > 0x217 && dx < 0x241) {
        // 0x45cfd2..0x45cfe3: cmp dword [esi+0x10], 0x0; je 0x45cfe7; cmp cx, 0x66; jbe 0x45cfe7; cmp cx, 0x12c;
        //                     jae 0x45cfe7 (unsigned)
        if (this.isLicenceValid !== 0 && cx > 0x66 && cx < 0x12c) {
          ebx = 0;                                        // 0x45cfe5: xor ebx, ebx
        }

        // 0x45cfe7..0x45cff3: cmp cx, 0x1f6; jbe 0x45cffa; cmp cx, 0x2bc; jae 0x45cffa (unsigned)
        if (cx > 0x1f6 && cx < 0x2bc) {
          ebx = 1;                                        // 0x45cff5: mov ebx, 0x1
        }
      }
      // 0x45cffa..0x45d004: cmp ebx, -0x1; je 0x45d015; ecx = [esi+0xc]; cmp ecx, ebx; je 0x45d015
      if (ebx !== -1 && this.hoveredButton !== ebx) {
        G.data_477994.playSound(9, 0);                  // 0x45d006..0x45d010: push 0x0; push 0x9; ecx = [0x477994]; call sub_41d670
      }
      this.hoveredButton = ebx;                                // 0x45d015: mov [esi+0xc], ebx
      return; // eax not set: original returns caller's stale eax (_abi.json returns none)
    }

    // Port of sub_45d020 — PseudoC-result/sub_45d020.c; ghidra fcn.0045d020.c; disasm 0x45d020
    // Restore. __thiscall: ecx = this (@0x45d025), plain `ret` (0x45d050). Calls Restore (IDirectDrawSurface slot 0x6c)
    // on both surfaces; when both succeed (return 0) it reloads the bitmaps via sub_45c946 (result discarded).
    // Returns the last Restore result (esi).
    /** Restores both lost DirectDraw surfaces and reloads their bitmaps on success. */
    restoreSurfaces(): any {
      let ecx: any = this.backgroundSurface;                            // 0x45d027: mov ecx, [ebx]
      // 0x45d029..0x45d02c: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::Restore)
      let esi: any = ecx.restore();                    // 0x45d02f: mov esi, eax
      if (esi === 0) {                                    // 0x45d031..0x45d033: test esi, esi; jne 0x45d04b
        ecx = this.buttonSurface;                              // 0x45d035: mov ecx, [ebx+0x4]
        esi = ecx.restore();                      // 0x45d038..0x45d03e: push ecx; mov ecx, [ecx]; call [ecx+0x6c]; mov esi, eax
        if (esi === 0) {                                  // 0x45d040..0x45d042: test esi, esi; jne 0x45d04b
          this.loadSurfaces();                                // 0x45d044..0x45d046: mov ecx, ebx; call sub_45c946
        }
      }
      return esi;                                         // 0x45d04b: mov eax, esi
    }
}

