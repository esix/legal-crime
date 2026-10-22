// C43c7f0 "CGameEndScreen" — no vtable, size 0x80 (UIObjectsSmall.md §3; _layouts.json "C43c7f0").
// Fields: +0x0 ptr surface (Pics\GameOver.bmp / Pics\GameWin.bmp), +0x4 ptr surface (GameOvBu / GameWinB),
// +0x8 ptr surface (GameOvAn / GameWinA), +0xc ptr palette (COM; no non-zero writer found), +0x10 int32 hovered
// button (-1), +0x14 int32 animation frame, +0x18 int32 animation id (-1), +0x1c uint32 last animation tick,
// +0x20 embedded CTextWidget (0x48), +0x68 embedded CMsgLog (0x10), +0x78 int32 graph mode, +0x7c int32 graph max.
// Strict port of: sub_43c7f0, sub_43c891, sub_43c930, sub_43ca14, sub_43cab5, sub_43ccb0.
// Read-only image data (_globals.md): 0x4779ac dword (ptr → 0x47799c, config file name; mutable false),
// 0x48d504 empty string (first byte 0), 0x48d505.. 0x48d570 bitmap names / error text (_globals.md l.1935–1941).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)` (§5, §12d).
// Win32 imports are host shims named after the import (§8): IAT 0x401f50 CreatePalette, 0x401f54
// GetNearestPaletteIndex, 0x401f5c DeleteObject.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// C43c7f0 "CGameEndScreen" (part 2) — no vtable, size 0x80 (UIObjectsSmall.md §3; _layouts.json "C43c7f0").
// Fields: +0x0 ptr surface (background), +0x4 ptr surface (buttons), +0x8 ptr surface (animation strip),
// +0xc ptr palette, +0x10 int32 hovered button (-1 none), +0x14 int32 animation frame, +0x18 int32 animation id,
// +0x1c uint32 last animation tick, +0x20 embedded CTextWidget (0x48), +0x68 embedded CMsgLog (0x10),
// +0x78 int32 graph mode 0/1/2, +0x7c int32 graph maximum for mode 1.
// Read-only image data (_globals.md Part B): 0x48d4a4 button table {+0 x/left int32, +4 y/top int32, +8 right
// int32 (0x48d4ac), +0xc bottom int32 (0x48d4b0)}, stride 0x10 (indexed by +0x10 << 4); 0x48d4d4 animation
// position table {+0 x, +4 y (0x48d4d8)}, stride 0x10 (indexed by +0x18 << 4); doubles 0x48d58c 457.0,
// 0x48d594 280.0, 0x48d59c 465.0, 0x48d5a4 -90000.0, 0x48d5ac 2.0, 0x48d5b4 185.0; strings 0x48d585 "%ld",
// 0x48d589 "0"; jump tables 0x48d5bc (4 entries: 43d57d 43d57d 43d558 43d57d) and 0x48d5cc (11 entries:
// 43d795 43d7b0 43d7cb 43d7e6 43d801 43d819 43d879 43d831 43d849 43d861 43d879) (_globals.md B, jump tables).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)` (§12d).
// Win32 imports (crt-library.md import table): 0x401f14 Sleep, 0x401f20 CreatePen, 0x401f24 MoveToEx,
// 0x401f28 LineTo, 0x401f5c DeleteObject, 0x401f70 SelectObject.
// Faithful port; see docs/specs/structs/_conventions.md.
// DirectDraw HRESULTs compared in the BltFast retry loop (sub_43ccd0 @0x43cdd6 / @0x43d52f).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f64, ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, elemPtr, lo16u, localRef, ugt } from "../runtime/mem.js";
import { CreatePalette, CreatePen, DeleteObject, GetNearestPaletteIndex, LineTo, MoveToEx, SelectObject, Sleep } from "../runtime/win32.js";
import { div, fcomSW, fromDouble, fromInt32, mul, neg, sub, toDouble } from "../runtime/x87.js";
import { CDib, CPacket } from "./classes.ts";
import { crtFtol, crtOperatorDelete, crtOperatorNew, sprintf } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { playGameSound, readTickCount, setCdMusicMode } from "./free_407e51.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C43c7f0 has no vtable; its member functions are methods of this class (create one with new C43c7f0()).
export class C43c7f0 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_43c7f0 — PseudoC-result/sub_43c7f0.c; ghidra fcn.0043c7f0.c; disasm 0x43c7f0
    // ctor. __thiscall: ecx = this (@0x43c7f5), one stack slot s0 (ret 4 @0x43c88e) → +0x7c. The `push eax` @0x43c7f3
    // only reserves the local [ebp-0x4]; eax is not a param. Returns this.
    /** Constructs the chat text box and message log; stores starting money as money-graph maximum. */
    initGameEndScreen(startingMoney: any): any {
      this.chatInput.initTextWidget();                         // 0x43c7f7..0x43c7fa: lea ecx, [ebx+0x20]; call sub_4060a1 (CTextWidget ctor)
      this.chatLog.initMsgLog();                         // 0x43c7ff..0x43c802: lea ecx, [ebx+0x68]; call sub_43c505 (CMsgLog ctor)
      this.backgroundSurface = 0;                                  // 0x43c807..0x43c809: xor eax, eax; mov [ebx], eax
      this.buttonSurface = 0;                                  // 0x43c80b: mov [ebx+0x4], eax
      this.animSurface = 0;                                  // 0x43c80e: mov [ebx+0x8], eax
      this.palette = 0;                                  // 0x43c811: mov [ebx+0xc], eax
      this.hoveredButton = -1;                                // 0x43c814..0x43c815: dec eax; mov [ebx+0x10], eax
      this.animFrame = 0;                                 // 0x43c818: mov dword [ebx+0x14], 0x0
      this.animId = -1;                                // 0x43c81f: mov [ebx+0x18], eax (-1)
      this.lastAnimTick = readTickCount() >>> 0;                // 0x43c822..0x43c827: call sub_408b87 (GetTickCount); mov [ebx+0x1c], eax
      // 0x43c82a..0x43c842: push 0xa; push 0x3; push 0x2bc; push 0x23f; push 0x5b; push 0x65;
      //                     lea ecx, [ebx+0x20]; mov [ebp-0x4], ecx; call sub_4068a6 (ret 0x18)
      const var_4 = this.chatInput;                       // [ebp-0x4] = this+0x20 (embedded CTextWidget)
      var_4.initLayout(0x65, 0x5b, 0x23f, 0x2bc, 3, 0xa);
      // 0x43c847..0x43c854: ecx = [0x477994]; call sub_408e80; test eax, eax; je 0x43c871
      if (G.data_477994.getCommObject() !== 0) {
        var_4.setFocused(1);                             // 0x43c856..0x43c85b: push 0x1; ecx = [ebp-0x4]; call sub_4072e0
        // 0x43c860..0x43c86a: eax = [ebp-0x4]; push eax; ecx = [0x477994]; call sub_4072c0 (APP+0xd874 = this+0x20)
        G.data_477994.setFocusedWidget(var_4);
        // 0x43c86f: jmp 0x43c87b
      } else {
        this.chatInput.setFocused(0);                    // 0x43c871..0x43c876: push 0x0; lea ecx, [ebx+0x20]; call sub_4072e0
      }
      this.graphMode = 0;                                 // 0x43c87b: mov dword [ebx+0x78], 0x0
      this.graphMaxValue = startingMoney | 0;                            // 0x43c882..0x43c885: mov eax, [ebp+0x8]; mov [ebx+0x7c], eax
      return this;                                         // 0x43c888: mov eax, ebx
    }

    // Port of sub_43c891 — PseudoC-result/sub_43c891.c; ghidra fcn.0043c891.c; disasm 0x43c891
    // Cleanup. __thiscall: ecx = this (@0x43c896), plain `ret` (0x43c92d). Clears the APP focus pointer, releases the
    // three surfaces and the palette (detaching it from the primary surface first), then sub_408be2(1, 1), empties the
    // message log and destroys the text widget. Returns sub_406114's eax.
    /** Releases surfaces and palette, switches music, clears the message log and destroys the text box. */
    destroyGameEndScreen(): any {
      const esi = G.data_477994.getPrimarySurface();              // 0x43c898..0x43c8a3: ecx = [0x477994]; call sub_407800; mov esi, eax
      G.data_477994.setFocusedWidget(0);                       // 0x43c8a5..0x43c8ad: push 0x0; ecx = [0x477994]; call sub_4072c0
      let ecx: any = this.backgroundSurface;                            // 0x43c8b2: mov ecx, [ebx]
      if (ecx !== 0) {                                    // 0x43c8b4..0x43c8b6: test ecx, ecx; je 0x43c8c4
        ecx.release();                             // 0x43c8b8..0x43c8bb: push ecx; call [[ecx]+0x8] (Release)
        this.backgroundSurface = 0;                                // 0x43c8be: mov dword [ebx], 0x0
      }
      ecx = this.buttonSurface;                                // 0x43c8c4: mov ecx, [ebx+0x4]
      if (ecx !== 0) {                                    // 0x43c8c7..0x43c8c9: test ecx, ecx; je 0x43c8d8
        ecx.release();                             // 0x43c8cb..0x43c8ce: push ecx; call [[ecx]+0x8] (Release)
        this.buttonSurface = 0;                                // 0x43c8d1: mov dword [ebx+0x4], 0x0
      }
      ecx = this.animSurface;                                // 0x43c8d8: mov ecx, [ebx+0x8]
      if (ecx !== 0) {                                    // 0x43c8db..0x43c8dd: test ecx, ecx; je 0x43c8ec
        ecx.release();                             // 0x43c8df..0x43c8e2: push ecx; call [[ecx]+0x8] (Release)
        this.animSurface = 0;                                // 0x43c8e5: mov dword [ebx+0x8], 0x0
      }
      if (this.palette !== 0) {                          // 0x43c8ec..0x43c8f0: cmp dword [ebx+0xc], 0x0; je 0x43c90e
        if (esi !== 0) {                                  // 0x43c8f2..0x43c8f4: test esi, esi; je 0x43c8fe
          esi.setPalette(0);                       // 0x43c8f6..0x43c8fb: push 0; push esi; call [[esi]+0x7c] (SetPalette)
        }
        const eax = this.palette;                        // 0x43c8fe: mov eax, [ebx+0xc]
        eax.release();                             // 0x43c901..0x43c904: push eax; call [[eax]+0x8] (Release)
        this.palette = 0;                                // 0x43c907: mov dword [ebx+0xc], 0x0
      }
      setCdMusicMode(1, 1);                                   // 0x43c90e..0x43c912: push 0x1; push 0x1; call sub_408be2 (popped @0x43c927)
      this.chatLog.clearMessages();                         // 0x43c917..0x43c91a: lea ecx, [ebx+0x68]; call sub_43c520 (CMsgLog clear)
      const eax_1 = this.chatInput.destructTextBox();           // 0x43c91f..0x43c922: lea ecx, [ebx+0x20]; call sub_406114 (CTextWidget dtor)
      // 0x43c927: add esp, 0x8 (pops the sub_408be2 arguments)
      return eax_1;                                       // 0x43c92a..0x43c92d: eax = sub_406114 result
    }

    // Port of sub_43c930 — PseudoC-result/sub_43c930.c; ghidra fcn.0043c930.c; disasm 0x43c930
    // Open. __thiscall: ecx = this (spilled @0x43c935), one stack slot s0 (ret 4 @0x43ca08/0x43ca11), never read.
    // The `push eax` @0x43c933 only reserves the local [ebp-0x4]; eax is not a param.
    // On a win (sub_43dd70) plays sub_408be2(0, 1) and, in single player, raises the config's +0x3b8 counter (and the
    // +0x3bc maximum) and writes the config file; on a loss sub_408be2(4, 1). Then loads the bitmaps (sub_43cab5).
    // Returns 1 after sub_408a92(0x18 or 0x19, 0), or 0 when sub_43cab5 returned 0.
    /** Plays win/loss music, records a single-player win in config, loads bitmaps; returns 1 or 0. */
    openScreen(unusedHwnd: any): any {
      G.data_477994.getPrimarySurface();                          // 0x43c938..0x43c93e: ecx = [0x477994]; call sub_407800 (result unused)
      // 0x43c943..0x43c950: ecx = [0x477994]; call sub_43dd70; test eax, eax; je 0x43c9be
      if (G.data_477994.isGameWon() !== 0) {
        setCdMusicMode(0, 1);                                 // 0x43c952..0x43c95b: push 0x1; push 0x0; call sub_408be2; add esp, 0x8
        // 0x43c95e..0x43c96b: ecx = [0x477994]; call sub_408e80; test eax, eax; jne 0x43c9ca
        if (G.data_477994.getCommObject() === 0) {
          const ebx = G.data_477994.getConfig();          // 0x43c96d..0x43c978: ecx = [0x477994]; call sub_414b40; mov ebx, eax
          // 0x43c97a..0x43c985: ecx = ebx; call sub_414eb0; inc eax; push eax; ecx = ebx; call sub_406010
          ebx.setCurrentEpisode((ebx.getCurrentEpisode() + 1) | 0);
          const eax_5 = ebx.getHighestEpisode();                  // 0x43c98a..0x43c991: ecx = ebx; call sub_43dd90; push eax
          const ecx_6 = ebx.getCurrentEpisode();                  // 0x43c992..0x43c999: ecx = ebx; call sub_414eb0; mov ecx, eax
          // 0x43c99b..0x43c99e: pop eax; cmp eax, ecx; jge 0x43c9af (signed)
          if ((eax_5 | 0) < (ecx_6 | 0)) {
            ebx.setHighestEpisode(ebx.getCurrentEpisode());             // 0x43c9a0..0x43c9aa: ecx = ebx; call sub_414eb0; push eax; ecx = ebx; call sub_43ddb0
          }
          // 0x43c9af..0x43c9b7: push dword [0x4779ac] (read-only, _globals.json "mutable": false); ecx = ebx; call sub_405d95
          ebx.saveConfigFile(ro_u32(0x4779ac));
          // 0x43c9bc: jmp 0x43c9ca
        }
      } else {
        setCdMusicMode(4, 1);                                 // 0x43c9be..0x43c9c7: push 0x1; push 0x4; call sub_408be2; add esp, 0x8
      }
      // 0x43c9ca..0x43c9d4: ecx = [ebp-0x4]; call sub_43cab5; test eax, eax; je 0x43ca0b
      // (sub_43cab5's success value is its stack-uninitialised [ebp-0xc], nonzero on every path here; see the note there.)
      if (this.loadSurfaces() === 0) {
        return 0;                                         // 0x43ca0b: xor eax, eax
      }
      // 0x43c9d6..0x43c9e3: ecx = [0x477994]; call sub_43dd70; test eax, eax; je 0x43c9f3
      if (G.data_477994.isGameWon() !== 0) {
        playGameSound(0x18, 0);                              // 0x43c9e5..0x43c9ee: push 0x0; push 0x18; call sub_408a92; add esp, 0x8
      } else {
        playGameSound(0x19, 0);                              // 0x43c9f3..0x43c9fc: push 0x0; push 0x19; call sub_408a92; add esp, 0x8
      }
      return 1;                                           // 0x43c9ff: mov eax, 0x1
    }

    // Port of sub_43cab5 — PseudoC-result/sub_43cab5.c; ghidra fcn.0043cab5.c; disasm 0x43cab5
    // Load surfaces. __thiscall: ecx = this (@0x43cabe), plain `ret` (0x43cb3d/0x43cc7a/0x43ccaa).
    // If a palette is held (+0xc), sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads the win (sub_43dd70 != 0) or loss
    // bitmaps into +0x0 / +0x4 / +0x8 and sets the +0x4 colour key with COLORREF -1.
    /** Loads the win or loss background, button and animation bitmaps. */
    loadSurfaces(): any {
      const var_24 = new CDib();                // [ebp-0x24] stack CDib (decision X2 for stack-local structs)
      var_24.initDib();                                 // 0x43cac0..0x43cac3: lea ecx, [ebp-0x24]; call sub_407d50 (CDib ctor)
      const var_1c = new CDib();                // [ebp-0x1c] stack CDib
      var_1c.initDib();                                 // 0x43cac8..0x43cacb: lea ecx, [ebp-0x1c]; call sub_407d50 (CDib ctor)
      const var_14 = new CDib();                // [ebp-0x14] stack CDib
      var_14.initDib();                                 // 0x43cad0..0x43cad3: lea ecx, [ebp-0x14]; call sub_407d50 (CDib ctor)
      const var_8 = G.data_477994.getPrimarySurface();            // 0x43cad8..0x43cae3: ecx = [0x477994]; call sub_407800; mov [ebp-0x8], eax
      const esi = G.data_477994.getDirectDraw();              // 0x43cae6..0x43caf1: ecx = [0x477994]; call sub_407820; mov esi, eax
      const ecx = this.palette;                          // 0x43caf3: mov ecx, [ebx+0xc]
      if (ecx !== 0) {                                    // 0x43caf6..0x43caf8: test ecx, ecx; je 0x43cb89
        var_8.setPalette(ecx);                   // 0x43cafe..0x43cb07: push ecx; push [ebp-0x8]; call [[ecx]+0x7c] (SetPalette)
        // 0x43cb0a..0x43cb17: push 0x408; call sub_46a378 (operator new); add esp, 4; mov edi, eax
        // Heap LOGPALETTE (§12d): W32_LOGPALETTE (palVersion +0x0, palNumEntries +0x2, PALETTEENTRY[256] +0x4).
        // The 4 bytes 0x404..0x407 of the 0x408-byte block have no SDK field and are never accessed here.
        const edi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (edi === 0) {                                  // 0x43cb19..0x43cb1b: test edi, edi; jne 0x43cb3e
          var_14.destructDib();                             // 0x43cb1d..0x43cb20: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
          var_1c.destructDib();                             // 0x43cb25..0x43cb28: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
          var_24.destructDib();                             // 0x43cb2d..0x43cb30: lea ecx, [ebp-0x24]; call sub_407d73 (CDib dtor)
          return 0;                                       // 0x43cb35: xor eax, eax
        }
        edi.field_0x0 = 0x300;                            // 0x43cb3e: mov word [edi], 0x300 (palVersion)
        edi.field_0x2 = 0x100;                            // 0x43cb43: mov word [edi+0x2], 0x100 (palNumEntries)
        const ecx_12 = this.palette;                     // 0x43cb56: mov ecx, [ebx+0xc]
        // 0x43cb49..0x43cb5c: lea ecx, [edi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10] (GetEntries)
        // lpEntries = &edi->palPalEntry[0] (§12b: element 0 of the PALETTEENTRY array at +0x4).
        ecx_12.getEntries(0, 0, 0x100, elemPtr(edi.field_0x4, 0, 4));
        const var_4 = CreatePalette(edi);                 // 0x43cb5f..0x43cb66: push edi; call [0x401f50] CreatePalette; mov [ebp-0x4], eax
        crtOperatorDelete(edi);                                  // 0x43cb69..0x43cb6a: push edi; call sub_46af0c (operator delete)
        GetNearestPaletteIndex(var_4, 0x24a374f);         // 0x43cb6f..0x43cb77: push 0x24a374f; push [ebp-0x4]; call [0x401f54] (result unused)
        DeleteObject(var_4);                              // 0x43cb7d..0x43cb80: push [ebp-0x4]; call [0x401f5c] DeleteObject
        // 0x43cb86: add esp, 0x4 (pops the sub_46af0c argument)
      }
      // Each sub_407830 call: the caller pushes 4 slots (sub_407830 reads only the first two) and pops 0x10;
      // all pushed values are passed (§7a, _abi.json).
      // 0x43cb89..0x43cb96: ecx = [0x477994]; call sub_43dd70; test eax, eax; je 0x43cbae
      if (G.data_477994.isGameWon() !== 0) {
        // 0x43cb98..0x43cba9: push 0; push 0; push 0x48d505 ("Pics\GameWin.bmp"); push esi; call sub_407830; mov [ebx], eax
        this.backgroundSurface = ddLoadBitmap(esi, 0x48d505, 0, 0);
      } else {
        // 0x43cbae..0x43cbbd: push 0; push 0; push 0x48d516 ("Pics\GameOver.bmp"); push esi; call sub_407830; mov [ebx], eax
        this.backgroundSurface = ddLoadBitmap(esi, 0x48d516, 0, 0);
      }
      if (this.backgroundSurface !== 0) {                          // 0x43cbc2..0x43cbc5: cmp dword [ebx], 0x0; je 0x43cc7b
        // 0x43cbcb..0x43cbd8: ecx = [0x477994]; call sub_43dd70; test eax, eax; je 0x43cbf1
        if (G.data_477994.isGameWon() !== 0) {
          // 0x43cbda..0x43cbe9: push 0; push 0; push 0x48d528 ("Pics\GameWinB.bmp"); push esi; call sub_407830; mov [ebx+0x4], eax
          this.buttonSurface = ddLoadBitmap(esi, 0x48d528, 0, 0);
        } else {
          // 0x43cbf1..0x43cc00: push 0; push 0; push 0x48d53a ("Pics\GameOvBu.bmp"); push esi; call sub_407830; mov [ebx+0x4], eax
          this.buttonSurface = ddLoadBitmap(esi, 0x48d53a, 0, 0);
        }
        const ecx_16 = this.buttonSurface;                     // 0x43cc06: mov ecx, [ebx+0x4]
        if (ecx_16 !== 0) {                               // 0x43cc09..0x43cc0b: test ecx, ecx; je 0x43cc7b
          ddSetColorKey(ecx_16, -1);                         // 0x43cc0d..0x43cc15: push -0x1; push ecx; call sub_407ce7; add esp, 0x8
          // 0x43cc18..0x43cc25: ecx = [0x477994]; call sub_43dd70; test eax, eax; je 0x43cc3e
          if (G.data_477994.isGameWon() !== 0) {
            // 0x43cc27..0x43cc36: push 0; push 0; push 0x48d54c ("Pics\GameWinA.bmp"); push esi; call sub_407830; mov [ebx+0x8], eax
            this.animSurface = ddLoadBitmap(esi, 0x48d54c, 0, 0);
          } else {
            // 0x43cc3e..0x43cc4d: push 0; push 0; push 0x48d55e ("Pics\GameOvAn.bmp"); push esi; call sub_407830; mov [ebx+0x8], eax
            this.animSurface = ddLoadBitmap(esi, 0x48d55e, 0, 0);
          }
          if (this.animSurface !== 0) {                      // 0x43cc53..0x43cc57: cmp dword [ebx+0x8], 0x0; je 0x43cc7b
            var_14.destructDib();                           // 0x43cc59..0x43cc5c: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
            var_1c.destructDib();                           // 0x43cc61..0x43cc64: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
            var_24.destructDib();                           // 0x43cc69..0x43cc6c: lea ecx, [ebp-0x24]; call sub_407d73 (CDib dtor)
            // 0x43cc71: mov eax, [ebp-0xc]. The dword [ebp-0xc] is never written by this function (the CDib locals
            // occupy [ebp-0x24..ebp-0xd], [ebp-0x8] = primary surface, [ebp-0x4] = HPALETTE).
            // The original returns a stale stack dword here. At the only call site that reads the result
            // (sub_43c930 @0x43c9cd, which only tests it against 0: 0x43c9d2 test eax, eax) that slot is
            // [caller ebp-0x1c] and holds, on every path through sub_43c930: 1 (sub_408be2's `push eax` of movsx word
            // [ebp+0xc] = 1 @0x408be9; its callee sub_460a10 only reads that slot @0x460a1c, and sub_408e80 touches only
            // its [ebp-0x4]), or, on the single-player path, the saved esi pushed by sub_405d95 @0x405d99, which is
            // sub_43c930's caller's esi: sub_41adb0's `this` (esi = ecx @0x41adbc, not rewritten before the calls
            // 0x41b056 / 0x41bf6a, and dereferenced at 0x41b04d / 0x41bf5d, so nonzero). sub_43cab5 never writes
            // [ebp-0xc] (its CDib locals end at [ebp-0xd]). The other caller (sub_43dd22 @0x43dd57) discards eax
            // (0x43dd5c: mov eax, esi). So the result is nonzero, and 1 reproduces the only test made on it.
            return 1;
          }
        }
      }
      // 0x43cc7b..0x43cc82: push 0; push 0x48d570 ("Couldn't load bitmap"); call sub_437280
      appendErrorLog(0x48d570, 0);
      var_14.destructDib();                                 // 0x43cc87..0x43cc8a: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
      var_1c.destructDib();                                 // 0x43cc8f..0x43cc92: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
      var_24.destructDib();                                 // 0x43cc97..0x43cc9a: lea ecx, [ebp-0x24]; call sub_407d73 (CDib dtor)
      // 0x43cc9f: add esp, 0x8 (pops the sub_437280 arguments)
      return 0;                                           // 0x43cca2: xor eax, eax
    }

    // Port of sub_43ccd0 — PseudoC-result/sub_43ccd0.c; ghidra fcn.0043ccd0.c; disasm 0x43ccd0
    // Draw. __thiscall: ecx = this (spilled [ebp-0xbc] @0x43ccdc), plain `ret` (0x43d52e).
    // Drains the comm object's pending items, blits the background, the hovered button, the animation, the
    // graph-mode tab and the text widget, then on the back buffer's DC draws the message log, the labels, the
    // y-axis min/max values and the per-player history graph lines.
    // Returns eax: 0 (no back buffer), this (a surface missing), the GetDC HRESULT, or the ReleaseDC result.
    // (PseudoC also emits a separate sub_43d879.c for the jump-table target 0x43d879 inside this function.)
    /** Drains network messages and draws background, button, animation, chat log and history graphs. */
    drawScreen(): any {
      // 0x43cce2..0x43cced: ecx = [0x477994]; call sub_41ab62; mov [ebp-0xa8], eax (back-buffer surface)
      const var_a8 = G.data_477994.getBackBuffer();
      let var_84: any = 5;                                     // 0x43ccf3: mov dword [ebp-0x84], 0x5 (message log y)
      let var_80: any = 0;                                     // 0x43ccfd..0x43ccff: xor eax, eax; mov [ebp-0x80], eax (graph min)
      let var_7c: any = 0xa;                                   // 0x43cd02: mov dword [ebp-0x7c], 0xa (graph max)
      let var_78: any = 0;                                     // 0x43cd09: mov [ebp-0x78], eax (player list y)
      // 0x43cd0c..0x43cd17: ecx = [0x477994]; call sub_408e80; mov [ebp-0x4c], eax (comm object, APP+0xe0)
      const var_4c = G.data_477994.getCommObject();
      // 0x43cd1a..0x43cd25: ecx = [0x477994]; call sub_414e50; mov esi, eax (CAppStats, APP+0xe8b8)
      const esi = G.data_477994.getStats();
      const var_48 = localRef(0);                         // 0x43cd27: mov dword [ebp-0x48], 0x0 (out-param of sub_43c688)
      if (var_4c !== 0) {                                 // 0x43cd2e..0x43cd32: cmp dword [ebp-0x4c], 0x0; je 0x43cd63
        // [ebp-0x50] out-param, stack-uninitialised in the original but never read before the callee writes it:
        // APP+0xe0 is a CCUDPGameServerComm (vt 0x491780) or CCUDPGameCommunication (vt 0x48dee4) (CApp.md +0xe0),
        // whose +0x1c (sub_4657d0 / sub_458900) store [s0] (0x465837 / 0x458946) on every path returning 1 and return 0
        // without storing; [ebp-0x50] is read only after a nonzero return (je 0x43cd63 @0x43cd42 / jne @0x43cd61).
        const var_50 = localRef(0);
        // 0x43cd34..0x43cd3d: lea eax, [ebp-0x50]; push eax; ecx = [ebp-0x4c]; call [[ecx]+0x1c]
        if (var_4c.receiveGamePacket(var_50) !== 0) {  // 0x43cd40..0x43cd42: test eax, eax; je 0x43cd63
          do {
            if (var_50.get() !== 0) {                     // 0x43cd44..0x43cd48: cmp dword [ebp-0x50], 0x0; je 0x43cd53
              const ecx_1 = var_50.get();                 // 0x43cd4c: mov ecx, [ebp-0x50]
              ecx_1.destroy(1);                // 0x43cd4a..0x43cd51: push 0x1; call [[ecx]] (deleting dtor)
            }
            // 0x43cd53..0x43cd5c: lea eax, [ebp-0x50]; push eax; ecx = [ebp-0x4c]; call [[ecx]+0x1c]
          } while (var_4c.receiveGamePacket(var_50) !== 0);  // 0x43cd5f..0x43cd61: test eax, eax; jne 0x43cd44
        }
      }
      // [ebp-0xb8] RECT: +0x0 left [ebp-0xb8], +0x4 top [ebp-0xb4], +0x8 right [ebp-0xb0], +0xc bottom [ebp-0xac]
      const var_b8 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_b8.field_0x0 = 0;                               // 0x43cd63..0x43cd65: xor eax, eax; mov [ebp-0xb8], eax
      var_b8.field_0x4 = 0;                               // 0x43cd6b: mov [ebp-0xb4], eax
      var_b8.field_0x8 = 0x320;                           // 0x43cd71: mov dword [ebp-0xb0], 0x320
      var_b8.field_0xc = 0x258;                           // 0x43cd7b: mov dword [ebp-0xac], 0x258
      if (var_a8 === 0) {                                 // 0x43cd85..0x43cd8b: cmp [ebp-0xa8], eax(0); je 0x43d528
        return 0;                                         // 0x43d528: eax = 0 (xor @0x43cd63)
      }
      if (this.backgroundSurface === 0) {                       // 0x43cd91..0x43cd9a: eax = this; cmp dword [eax], 0x0; je 0x43d528
        return this;                                    // 0x43d528: eax = this
      }
      if (this.buttonSurface === 0) {                       // 0x43cda0..0x43cda4: cmp dword [eax+0x4], 0x0; je 0x43d528
        return this;                                    // 0x43d528: eax = this
      }
      let ebx: any;
      for (;;) {
        // 0x43cdaa..0x43cdcd: push 0; push &rect; push dword [this]; push 0; push 0; push [ebp-0xa8];
        //                     call [[ebp-0xa8]+0x1c] (BltFast)
        ebx = var_a8.bltFast(0, 0, this.backgroundSurface, var_b8, 0);  // 0x43cdd0: mov ebx, eax
        if (ebx === 0) break;                             // 0x43cdd2..0x43cdd4: test ebx, ebx; je 0x43cdf1
        if ((ebx | 0) === DDERR_SURFACELOST) {            // 0x43cdd6..0x43cddc: cmp ebx, 0x887601c2; jne 0x43d52f
          ebx = restoreAppSurfaces();                             // 0x43cde2..0x43cde7: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x43cde9..0x43cdeb: test ebx, ebx; je 0x43d52f (else 0x43cdf1)
        }
        // 0x43d52f..0x43d53b: cmp ebx, 0x8876021c; je 0x43cdaa; jmp 0x43cdf1
        if ((ebx | 0) !== DDERR_WASSTILLDRAWING) break;
      }
      // 0x43cdf1
      if (this.hoveredButton === 0) {                      // 0x43cdf1..0x43cdfb: cmp dword [eax+0x10], 0x0; jne 0x43ce4e
        var_b8.field_0x0 = 0;                             // 0x43cdfd..0x43cdff: xor ecx, ecx; mov [ebp-0xb8], ecx
        var_b8.field_0x4 = 0;                             // 0x43ce05: mov [ebp-0xb4], ecx
        var_b8.field_0x8 = 0x11b;                         // 0x43ce0b: mov dword [ebp-0xb0], 0x11b
        var_b8.field_0xc = 0x2a;                          // 0x43ce15: mov dword [ebp-0xac], 0x2a
        const eax_1 = this.hoveredButton << 4;             // 0x43ce2b..0x43ce2e: mov eax, [eax+0x10]; shl eax, 0x4
        // 0x43ce1f..0x43ce4b: push 0x11; push &rect; push [this+0x4]; push [eax+0x48d4a8]; push [eax+0x48d4a4];
        //                     push [ebp-0xa8]; call [[ebp-0xa8]+0x1c] (BltFast; result unused)
        var_a8.bltFast(ro_i32(0x48d4a4 + eax_1), ro_i32(0x48d4a8 + eax_1), this.buttonSurface, var_b8, 0x11);
      }
      // 0x43ce4e..0x43ce5a: eax = this + 0x18; [ebp-0x8] = eax (pointer to field_0x18, local only)
      if (this.animId === -1) {                     // 0x43ce57..0x43ce5d: cmp dword [eax], -0x1; jne 0x43cf88
        // 0x43ce63..0x43ce69: ecx = [0x477994]; call sub_43dd70
        if (G.data_477994.isGameWon() !== 0) {            // 0x43ce6e..0x43ce70: test eax, eax; je 0x43cf1c
          // 0x43ce76..0x43ce81: call sub_408b87 (GetTickCount); mov ecx, 0xa; cdq; idiv ecx
          const edx_1 = (readTickCount() | 0) % 0xa;
          if (edx_1 > 3) {                                // 0x43ce83..0x43ce8a: mov eax, 0x3; cmp edx, eax; jle 0x43d0ee (signed)
            // 0x43ce90..0x43cea0: call sub_408b87; mov ecx, 0x3; cdq; idiv ecx; mov [[ebp-0x8]], edx
            this.animId = (readTickCount() | 0) % 3;
            var_b8.field_0x0 = 0;                         // 0x43cea2..0x43cea4: xor ecx, ecx; mov [ebp-0xb8], ecx
            var_b8.field_0x4 = Math.imul(this.animId, 0x64);  // 0x43ceaa..0x43ceaf: imul edx, [eax], 0x64
            var_b8.field_0x8 = 0x64;                      // 0x43ceb5: mov dword [ebp-0xb0], 0x64
            var_b8.field_0xc = (var_b8.field_0x4 + 0x64) | 0;  // 0x43cebf..0x43cec8: edx = [ebp-0xb4] + 0x64
            const eax_2 = this.animId << 4;         // 0x43cee0..0x43cee2: mov eax, [eax]; shl eax, 0x4
            // 0x43cece..0x43ceff: push 0x10; push &rect; push [this+0x8]; push [eax+0x48d4d8]; push [eax+0x48d4d4];
            //                     push [ebp-0xa8]; call [[ebp-0xa8]+0x1c] (BltFast; result unused)
            var_a8.bltFast(ro_i32(0x48d4d4 + eax_2), ro_i32(0x48d4d8 + eax_2), this.animSurface, var_b8, 0x10);
            // 0x43cf02..0x43cf0d: call sub_408b87; mov [this+0x1c], eax
            this.lastAnimTick = readTickCount() >>> 0;
            this.animFrame = 0;                        // 0x43cf10: mov dword [ecx+0x14], 0x0
          }
          // 0x43cf17: jmp 0x43d0ee
        } else {
          this.animId = 0;                          // 0x43cf1c..0x43cf24: xor eax, eax; mov [ecx+0x18], eax
          var_b8.field_0x0 = 0;                           // 0x43cf27: mov [ebp-0xb8], eax
          var_b8.field_0x4 = 0;                           // 0x43cf2d: mov [ebp-0xb4], eax
          var_b8.field_0x8 = 0x1e;                        // 0x43cf33: mov dword [ebp-0xb0], 0x1e
          var_b8.field_0xc = 0x28;                        // 0x43cf3d: mov dword [ebp-0xac], 0x28
          // 0x43cf47..0x43cf6b: push 0x10; push &rect; push [this+0x8]; push 0x1d6; push 0x2ee; push [ebp-0xa8];
          //                     call [[ebp-0xa8]+0x1c] (BltFast; result unused)
          var_a8.bltFast(0x2ee, 0x1d6, this.animSurface, var_b8, 0x10);
          // 0x43cf6e..0x43cf79: call sub_408b87; mov [this+0x1c], eax
          this.lastAnimTick = readTickCount() >>> 0;
          this.animFrame = 0;                          // 0x43cf7c: mov dword [ecx+0x14], 0x0
          // 0x43cf83: jmp 0x43d0ee
        }
      } else {
        const eax_3 = readTickCount();                       // 0x43cf88: call sub_408b87
        // 0x43cf8d..0x43cf9e: edx = [this+0x1c] + 0xfa; cmp eax, edx; jle 0x43cfe4 (signed)
        if ((eax_3 | 0) > ((this.lastAnimTick + 0xfa) | 0)) {
          this.animFrame = (this.animFrame + 1) | 0;  // 0x43cfa0: inc dword [ecx+0x14]
          if (this.animFrame > 5) {                    // 0x43cfa3..0x43cfa9: cmp eax, 0x5; jle 0x43cfd6 (signed)
            // 0x43cfab..0x43cfb1: ecx = [0x477994]; call sub_43dd70
            if (G.data_477994.isGameWon() !== 0) {        // 0x43cfb6..0x43cfb8: test eax, eax; je 0x43cfc9
              this.animId = -1;                     // 0x43cfba..0x43cfc0: mov dword [eax+0x18], 0xffffffff
            } else {
              this.animFrame = 0;                      // 0x43cfc9..0x43cfcf: mov dword [eax+0x14], 0x0
            }
          }
          // 0x43cfd6..0x43cfe1: call sub_408b87; mov [this+0x1c], eax
          this.lastAnimTick = readTickCount() >>> 0;
        }
        // 0x43cfe4
        if (this.animId > -1) {                     // 0x43cfea..0x43cfee: cmp dword [eax+0x18], -0x1; jle 0x43d0ee (signed)
          // 0x43cff4..0x43cffa: ecx = [0x477994]; call sub_43dd70
          if (G.data_477994.isGameWon() !== 0) {          // 0x43cfff..0x43d001: test eax, eax; je 0x43d092
            if (this.animFrame === 3) {                // 0x43d007..0x43d011: cmp dword [eax+0x14], 0x3; jne 0x43d01f
              var_b8.field_0x0 = 0x190;                   // 0x43d013: mov dword [ebp-0xb8], 0x190
            } else {
              var_b8.field_0x0 = Math.imul(this.animFrame, 0x64);  // 0x43d01f..0x43d02b: imul eax, [this+0x14], 0x64
            }
            var_b8.field_0x4 = Math.imul(this.animId, 0x64);    // 0x43d031..0x43d03d: imul ecx, [this+0x18], 0x64
            var_b8.field_0x8 = (var_b8.field_0x0 + 0x64) | 0;        // 0x43d043..0x43d04c: ecx = [ebp-0xb8] + 0x64
            var_b8.field_0xc = (var_b8.field_0x4 + 0x64) | 0;        // 0x43d052..0x43d05b: ecx = [ebp-0xb4] + 0x64
            const eax_4 = this.animId << 4;         // 0x43d06d..0x43d070: mov eax, [eax+0x18]; shl eax, 0x4
            // 0x43d061..0x43d08d: push 0x10; push &rect; push [this+0x8]; push [eax+0x48d4d8]; push [eax+0x48d4d4];
            //                     push [ebp-0xa8]; call [[ebp-0xa8]+0x1c] (BltFast; result unused)
            var_a8.bltFast(ro_i32(0x48d4d4 + eax_4), ro_i32(0x48d4d8 + eax_4), this.animSurface, var_b8, 0x10);
            // 0x43d090: jmp 0x43d0ee
          } else {
            var_b8.field_0x0 = Math.imul(this.animFrame, 0x1e);   // 0x43d092..0x43d09e: imul ecx, [this+0x14], 0x1e
            var_b8.field_0x4 = 0;                         // 0x43d0a4: mov dword [ebp-0xb4], 0x0
            var_b8.field_0x8 = (var_b8.field_0x0 + 0x1e) | 0;        // 0x43d0ae..0x43d0b7: ecx = [ebp-0xb8] + 0x1e
            var_b8.field_0xc = 0x28;                      // 0x43d0bd: mov dword [ebp-0xac], 0x28
            // 0x43d0c7..0x43d0eb: push 0x10; push &rect; push [this+0x8]; push 0x1d6; push 0x2ee; push [ebp-0xa8];
            //                     call [[ebp-0xa8]+0x1c] (BltFast; result unused)
            var_a8.bltFast(0x2ee, 0x1d6, this.animSurface, var_b8, 0x10);
          }
        }
      }
      // 0x43d0ee..0x43d105: eax = [this+0x78]; switch 0 / 1 / 2 (else rect unchanged)
      {
        const eax_5 = this.graphMode;
        if (eax_5 === 0) {                                // 0x43d0f7..0x43d0f9: test eax, eax; je 0x43d107
          var_b8.field_0x0 = 0;                           // 0x43d107: mov dword [ebp-0xb8], 0x0
          var_b8.field_0x4 = 0x54;                        // 0x43d111: mov dword [ebp-0xb4], 0x54
          var_b8.field_0x8 = 0x10b;                       // 0x43d11b: mov dword [ebp-0xb0], 0x10b
          var_b8.field_0xc = 0x6e;                        // 0x43d125: mov dword [ebp-0xac], 0x6e
        } else if (eax_5 === 1) {                         // 0x43d0fb..0x43d0fe: cmp eax, 0x1; je 0x43d131
          var_b8.field_0x0 = 0;                           // 0x43d131: mov dword [ebp-0xb8], 0x0
          var_b8.field_0x4 = 0x6e;                        // 0x43d13b: mov dword [ebp-0xb4], 0x6e
          var_b8.field_0x8 = 0x10b;                       // 0x43d145: mov dword [ebp-0xb0], 0x10b
          var_b8.field_0xc = 0x88;                        // 0x43d14f: mov dword [ebp-0xac], 0x88
        } else if (eax_5 === 2) {                         // 0x43d100..0x43d103: cmp eax, 0x2; je 0x43d15b
          var_b8.field_0x0 = 0;                           // 0x43d15b: mov dword [ebp-0xb8], 0x0
          var_b8.field_0x4 = 0x88;                        // 0x43d165: mov dword [ebp-0xb4], 0x88
          var_b8.field_0x8 = 0x10b;                       // 0x43d16f: mov dword [ebp-0xb0], 0x10b
          var_b8.field_0xc = 0xa2;                        // 0x43d179: mov dword [ebp-0xac], 0xa2
        }
      }
      // 0x43d183..0x43d1aa: push 0x11; push &rect; push [this+0x4]; push 0x91; push 0x28; push [ebp-0xa8];
      //                     call [[ebp-0xa8]+0x1c] (BltFast; result unused)
      var_a8.bltFast(0x28, 0x91, this.buttonSurface, var_b8, 0x11);
      // 0x43d1ad..0x43d1bf: ecx = this + 0x20; edx = [this+0x20]; call [edx] (embedded CTextWidget slot 0: draw)
      this.chatInput.draw();
      const var_4 = this.chatLog;                    // 0x43d1c1..0x43d1ca: ecx = this + 0x68; mov [ebp-0x4], ecx
      var_4.expireOldMessages();                                  // 0x43d1cd: call sub_43c6e0 (expire old messages)
      // [ebp-0xa4] HDC: stack-uninitialised in the original, but every read is on the GetDC == 0 path (jne 0x43d528
      // @0x43d1ec returns otherwise), where IDirectDrawSurface::GetDC has stored the HDC (host-layer.md §4.4).
      const var_a4 = localRef(0);
      // 0x43d1d2..0x43d1e7: lea eax, [ebp-0xa4]; push eax; push [ebp-0xa8]; call [[ebp-0xa8]+0x44] (GetDC)
      const eax_6 = var_a8.getDC(var_a4);
      if (eax_6 !== 0) {                                  // 0x43d1ea..0x43d1ec: test eax, eax; jne 0x43d528
        return eax_6;                                     // 0x43d528: eax = GetDC result
      }
      // 0x43d1f2..0x43d1fb: push 0x1; lea ecx, [ebp-0x48]; push ecx; ecx = [ebp-0x4]; call sub_43c688
      let edi: any = var_4.iterateMessages(var_48, 1);
      if (edi !== 0) {                                    // 0x43d200..0x43d204: mov edi, eax; test edi, edi; jne 0x43d540
        const var_44 = var_4;                             // 0x43d540..0x43d543: ecx = [ebp-0x4]; mov [ebp-0x44], ecx
        do {
          // 0x43d546..0x43d551: ebx = [ebp-0x48] - 2; cmp ebx, 0x3; ja 0x43d5a2; jmp [4*ebx + 0x48d5bc]
          ebx = (var_48.get() - 2) | 0;
          const tgt = ugt(ebx, 3) ? 0x43d5a2 : ro_u32(0x48d5bc + 4 * ebx);
          // Each target pushes: push colour; push 0x3; push 0x2bc; push [ebp-0x84]; push 0x5; push edi;
          // push [ebp-0xa4]; ecx = [0x477994]; call sub_41a648 (stdcall, 7 slots)
          switch (tgt) {
            case 0x43d558:                                // table 0x48d5bc entry 2 ([ebp-0x48] == 4)
              drawShadowedTextAligned(var_a4.get(), edi, 5, var_84, 0x2bc, 3, 0);  // 0x43d558..0x43d576: push 0x0 ...
              break;                                      // 0x43d57b: jmp 0x43d5c5
            case 0x43d57d:                                // table 0x48d5bc entries 0, 1, 3 ([ebp-0x48] == 2, 3, 5)
              drawShadowedTextAligned(var_a4.get(), edi, 5, var_84, 0x2bc, 3, 1);  // 0x43d57d..0x43d59b: push 0x1 ...
              break;                                      // 0x43d5a0: jmp 0x43d5c5
            case 0x43d5a2:                                // default (ja)
              drawShadowedTextAligned(var_a4.get(), edi, 5, var_84, 0x2bc, 3, 2);  // 0x43d5a2..0x43d5c0: push 0x2 ...
              break;
            default:
              // Unreachable: the 4 dwords at 0x48d5bc in the EXE image are 0x43d57d, 0x43d57d, 0x43d558, 0x43d57d
              // (all handled above), and ebx > 3 takes the ja to 0x43d5a2 at 0x43d54f.
              throw new Error('sub_43ccd0: jump table 0x48d5bc target ' + tgt);
          }
          var_84 = (var_84 + 0x10) | 0;                   // 0x43d5c5: add dword [ebp-0x84], 0x10
          // 0x43d5cc..0x43d5d5: push 0x0; lea ecx, [ebp-0x48]; push ecx; ecx = [ebp-0x44]; call sub_43c688
          edi = var_44.iterateMessages(var_48, 0);
        } while (edi !== 0);                              // 0x43d5da..0x43d5de: mov edi, eax; test edi, edi; jne 0x43d546
        // 0x43d5e4: jmp 0x43d20a
      }
      // 0x43d20a
      if (var_4c !== 0) {                                 // 0x43d20a..0x43d20e: cmp dword [ebp-0x4c], 0x0; je 0x43d23d
        // 0x43d210..0x43d21b: push 0x2; push 0x3; push 0x5b; push 0x23f; push 0x5 (slots s6..s2 of sub_41a648, §7a)
        // 0x43d21d..0x43d226: push 0x0; push 0x6; ecx = 0x4a0cc0 (string table); call sub_467000 (ret 8)
        const eax_7 = G.data_4a0cc0.getString(6, 0);
        // 0x43d22b..0x43d238: push eax; push [ebp-0xa4]; ecx = [0x477994]; call sub_41a648
        drawShadowedTextAligned(var_a4.get(), eax_7, 5, 0x23f, 0x5b, 3, 2);
      }
      // 0x43d23d..0x43d248: push 0x2; push 0x66; push 0x316; push 0x69; push 0x190 (slots s6..s2 of sub_41a648, §7a)
      // 0x43d24d..0x43d253: ecx = [0x477994]; call sub_43ddd0 (APP+0xd88c char buffer)
      const eax_8 = G.data_477994.getGameEndText();
      // 0x43d258..0x43d265: push eax; push [ebp-0xa4]; ecx = [0x477994]; call sub_41a648
      drawShadowedTextAligned(var_a4.get(), eax_8, 0x190, 0x69, 0x316, 0x66, 2);
      // 0x43d26a..0x43d281: eax = [this+0x78]; switch 0 / 1 / 2 (else min/max unchanged)
      {
        const eax_9 = this.graphMode;
        if (eax_9 === 0) {                                // 0x43d273..0x43d275: test eax, eax; je 0x43d283
          var_80 = 0xfffea070 | 0;                        // 0x43d283: mov dword [ebp-0x80], 0xfffea070 (-90000)
          var_7c = 0;                                     // 0x43d28a: mov dword [ebp-0x7c], 0x0
        } else if (eax_9 === 1) {                         // 0x43d277..0x43d27a: cmp eax, 0x1; je 0x43d293
          var_80 = 0;                                     // 0x43d293..0x43d295: xor eax, eax; mov [ebp-0x80], eax
          const ecx_2 = this.graphMaxValue;                // 0x43d298..0x43d29e: ecx = [this+0x7c]
          if (ecx_2 > 0) {                                // 0x43d2a1..0x43d2a3: cmp ecx, eax(0); jle 0x43d2aa (signed)
            var_7c = ecx_2;                               // 0x43d2a5: mov [ebp-0x7c], ecx
          } else {
            var_7c = 0x30d40;                             // 0x43d2aa: mov dword [ebp-0x7c], 0x30d40
          }
        } else if (eax_9 === 2) {                         // 0x43d27c..0x43d27f: cmp eax, 0x2; je 0x43d2b3
          var_80 = 0;                                     // 0x43d2b3: mov dword [ebp-0x80], 0x0
          var_7c = 5;                                     // 0x43d2ba: mov dword [ebp-0x7c], 0x5
        }
      }
      edi = 0;                                            // 0x43d2c1: xor edi, edi
      // 0x43d2c3..0x43d2cd: push edi(0); ecx = esi; call sub_43ddf0; cmp eax, edi; jg 0x43d5e9 (signed)
      if ((esi.getCounter(edi) | 0) > edi) {
        // 0x43d5e9..0x43d5f2: ecx = this + 0x78; mov [ebp-0x40], ecx (pointer to field_0x78, local only)
        do {
          ebx = 0;                                        // 0x43d5f5: xor ebx, ebx
          // 0x43d5f7..0x43d602: push 0x1; ecx = esi; call sub_43ddf0; cmp eax, ebx; jle 0x43d6d2 (signed)
          if ((esi.getCounter(1) | 0) > ebx) {
            do {
              // 0x43d608..0x43d61b: ecx = [[ebp-0x40]] (= this+0x78); switch 0 / 1 / 2 (else 0x43d6c0)
              const ecx_3 = this.graphMode;
              // Each case: push ebx; push edi; ecx = esi; call sub_43de10/40/70 (s0 = row edi, s1 = column ebx)
              if (ecx_3 === 0) {                          // 0x43d60d..0x43d60f: test ecx, ecx; je 0x43d620
                // 0x43d620..0x43d62c: call sub_43de10; cmp eax, [ebp-0x80]; jge 0x43d63a (signed)
                if ((esi.getIncomeSample(edi, ebx) | 0) < var_80) {
                  var_80 = esi.getIncomeSample(edi, ebx);     // 0x43d62e..0x43d637: call sub_43de10; mov [ebp-0x80], eax
                }
                // 0x43d63a..0x43d646: call sub_43de10; cmp eax, [ebp-0x7c]; jle 0x43d6c0 (signed)
                if ((esi.getIncomeSample(edi, ebx) | 0) > var_7c) {
                  var_7c = esi.getIncomeSample(edi, ebx);     // 0x43d648..0x43d651: call sub_43de10; mov [ebp-0x7c], eax
                }
              } else if (ecx_3 === 1) {                   // 0x43d611..0x43d614: cmp ecx, 0x1; je 0x43d656
                // 0x43d656..0x43d662: call sub_43de40; cmp eax, [ebp-0x80]; jge 0x43d670 (signed)
                if ((esi.getCashSample(edi, ebx) | 0) < var_80) {
                  var_80 = esi.getCashSample(edi, ebx);     // 0x43d664..0x43d66d: call sub_43de40; mov [ebp-0x80], eax
                }
                // 0x43d670..0x43d67c: call sub_43de40; cmp eax, [ebp-0x7c]; jle 0x43d6c0 (signed)
                if ((esi.getCashSample(edi, ebx) | 0) > var_7c) {
                  var_7c = esi.getCashSample(edi, ebx);     // 0x43d67e..0x43d687: call sub_43de40; mov [ebp-0x7c], eax
                }
              } else if (ecx_3 === 2) {                   // 0x43d616..0x43d619: cmp ecx, 0x2; je 0x43d68c
                // 0x43d68c..0x43d698: call sub_43de70; cmp eax, [ebp-0x80]; jge 0x43d6a6 (signed)
                if ((esi.getUnitCountSample(edi, ebx) | 0) < var_80) {
                  var_80 = esi.getUnitCountSample(edi, ebx);     // 0x43d69a..0x43d6a3: call sub_43de70; mov [ebp-0x80], eax
                }
                // 0x43d6a6..0x43d6b2: call sub_43de70; cmp eax, [ebp-0x7c]; jle 0x43d6c0 (signed)
                if ((esi.getUnitCountSample(edi, ebx) | 0) > var_7c) {
                  var_7c = esi.getUnitCountSample(edi, ebx);     // 0x43d6b4..0x43d6bd: call sub_43de70; mov [ebp-0x7c], eax
                }
              }
              ebx = (ebx + 1) | 0;                        // 0x43d6c0: inc ebx
              // 0x43d6c1..0x43d6cc: push 0x1; ecx = esi; call sub_43ddf0; cmp eax, ebx; jg 0x43d608 (signed)
            } while ((esi.getCounter(1) | 0) > ebx);
          }
          edi = (edi + 1) | 0;                            // 0x43d6d2: inc edi
          // 0x43d6d3..0x43d6de: push 0x0; ecx = esi; call sub_43ddf0; cmp eax, edi; jg 0x43d5f5 (signed)
        } while ((esi.getCounter(0) | 0) > edi);
        // 0x43d6e4: jmp 0x43d2d3
      }
      // 0x43d2d3
      {
        const eax_10 = (var_80 + 5) | 0;                  // 0x43d2d3..0x43d2d6: eax = [ebp-0x80] + 0x5
        if (eax_10 > var_7c) {                            // 0x43d2d9..0x43d2dc: cmp eax, [ebp-0x7c]; jle 0x43d2e1 (signed)
          var_7c = eax_10;                                // 0x43d2de: mov [ebp-0x7c], eax
        }
      }
      // [ebp-0x98] char[0x14] (up to [ebp-0x84]); fully written by sprintf before each use
      const var_98 = new Int8Array(0x14);
      // 0x43d2e1..0x43d2f0: push [ebp-0x80]; push 0x48d585 ("%ld"); lea eax, [ebp-0x98]; push eax; call sub_46956c
      // (caller-cleanup; popped by `add esp, 0x18` @0x43d3c6 together with the next sprintf)
      sprintf(var_98, 0x48d585, var_80);
      // 0x43d2f5..0x43d31b: push 0x2; push 0xc8; push 0x50; push 0x1c2; push 0xee; push &buf; push [ebp-0xa4];
      //                     ecx = [0x477994]; call sub_41a648
      drawShadowedTextAligned(var_a4.get(), var_98, 0xee, 0x1c2, 0x50, 0xc8, 2);
      // 0x43d320..0x43d32f: push [ebp-0x7c]; push 0x48d585 ("%ld"); lea eax, [ebp-0x98]; push eax; call sub_46956c
      sprintf(var_98, 0x48d585, var_7c);
      // 0x43d334..0x43d35a: push 0x2; push 0xc8; push 0x50; push 0xb4; push 0xee; push &buf; push [ebp-0xa4];
      //                     ecx = [0x477994]; call sub_41a648
      drawShadowedTextAligned(var_a4.get(), var_98, 0xee, 0xb4, 0x50, 0xc8, 2);
      // 0x43d35f..0x43d36e: push 0x2848c7b; push 0x0; push 0x0; call [0x401f20] CreatePen; mov [ebp-0xa0], eax
      let var_a0: any = CreatePen(0, 0, 0x2848c7b);
      // 0x43d374..0x43d381: push eax; push [ebp-0xa4]; call [0x401f70] SelectObject; mov [ebp-0x9c], eax
      let var_9c: any = SelectObject(var_a4.get(), var_a0);
      MoveToEx(var_a4.get(), 0xf1, 0xb9, 0);              // 0x43d387..0x43d399: push 0; push 0xb9; push 0xf1; push hdc; call [0x401f24]
      LineTo(var_a4.get(), 0xf1, 0x1d1);                  // 0x43d39f..0x43d3af: push 0x1d1; push 0xf1; push hdc; call [0x401f28]
      // 0x43d3b5..0x43d3c3: fild [ebp-0x7c]; fst qword [ebp-0x5c]; fild [ebp-0x80]; fst qword [ebp-0x64];
      //                     fsubp st(1), st; fstp qword [ebp-0x6c]
      const st_max = fromInt32(var_7c);
      const var_5c = toDouble(st_max);                    // [ebp-0x5c] double max
      const st_min = fromInt32(var_80);
      const var_64 = toDouble(st_min);                    // [ebp-0x64] double min
      const var_6c = toDouble(sub(st_max, st_min));       // [ebp-0x6c] double range (max - min)
      // [ebp-0x74] double, stack-uninitialised in the original but never read before a write: the read at 0x43d459
      // follows the fst at 0x43d43f; the read at 0x43d93a follows the store selected by this+0x78 (0x43d905 / 0x43d929 /
      // 0x43d937), and this+0x78 is always 0, 1 or 2 (written only at 0x43c87b = 0 and 0x43dc41..0x43dc94 = 0/1/2;
      // UIObjectsSmall.md C43c7f0 +0x78); the reads at 0x43db04 / 0x43db1b follow the fst at 0x43da5e / 0x43daaa / 0x43daeb.
      let var_74: any = 0;
      // 0x43d3c6: add esp, 0x18 (pops both sprintf calls)
      // 0x43d3c9..0x43d3d7: cmp dword [ebp-0x80], 0x0; jns 0x43d475; cmp dword [ebp-0x7c], 0x0; jle 0x43d475
      if (var_80 < 0 && var_7c > 0) {
        // 0x43d3dd..0x43d3e4: push 0x2; push 0xc8; push 0x50 (slots s6..s4 of sub_41a648, §7a)
        // 0x43d3e6..0x43d3ff: fld [0x48d58c] (457.0); fld [ebp-0x64]; fchs; fmul [0x48d594] (280.0);
        //                     fld [ebp-0x5c]; fsub [ebp-0x64]; fdivp st(1), st; fsubp st(1), st
        //                     → 457.0 - (-min * 280.0) / (max - min)
        const st_0 = sub(fromDouble(ro_f64(0x48d58c)),
          div(mul(neg(fromDouble(var_64)), fromDouble(ro_f64(0x48d594))), sub(fromDouble(var_5c), fromDouble(var_64))));
        const eax_11 = crtFtol(st_0);                  // 0x43d401: call sub_469efb (ST0 → int32, chop)
        // 0x43d406..0x43d41d: push eax; push 0xee; push 0x48d589 ("0"); push [ebp-0xa4]; ecx = [0x477994]; call sub_41a648
        drawShadowedTextAligned(var_a4.get(), 0x48d589, 0xee, eax_11, 0x50, 0xc8, 2);
        // 0x43d422: push 0x0 (lpPoint of MoveToEx)
        // 0x43d424..0x43d43d: fld [0x48d59c] (465.0); fld [ebp-0x64]; fchs; fmul [0x48d594] (280.0);
        //                     fld [ebp-0x5c]; fsub [ebp-0x64]; fdivp st(1), st; fsubp st(1), st
        //                     → 465.0 - (-min * 280.0) / (max - min)
        const st_1 = sub(fromDouble(ro_f64(0x48d59c)),
          div(mul(neg(fromDouble(var_64)), fromDouble(ro_f64(0x48d594))), sub(fromDouble(var_5c), fromDouble(var_64))));
        var_74 = toDouble(st_1);                          // 0x43d43f: fst qword [ebp-0x74]
        const eax_12 = crtFtol(st_1);                  // 0x43d442: call sub_469efb (pops the unrounded ST0)
        MoveToEx(var_a4.get(), 0xf1, eax_12, 0);          // 0x43d447..0x43d453: push eax; push 0xf1; push hdc; call [0x401f24]
        const eax_13 = crtFtol(fromDouble(var_74));    // 0x43d459..0x43d45c: fld qword [ebp-0x74]; call sub_469efb
        LineTo(var_a4.get(), 0x1ea, eax_13);              // 0x43d461..0x43d46d: push eax; push 0x1ea; push hdc; call [0x401f28]
        // 0x43d473: jmp 0x43d4dd
      } else {
        if (var_80 === 0) {                               // 0x43d475..0x43d479: cmp dword [ebp-0x80], 0x0; jne 0x43d4a9
          MoveToEx(var_a4.get(), 0xf1, 0x1d1, 0);         // 0x43d47b..0x43d48d: push 0; push 0x1d1; push 0xf1; push hdc; call [0x401f24]
          LineTo(var_a4.get(), 0x1ea, 0x1d1);             // 0x43d493..0x43d4a3: push 0x1d1; push 0x1ea; push hdc; call [0x401f28]
        }
        if (var_7c === 0) {                               // 0x43d4a9..0x43d4ad: cmp dword [ebp-0x7c], 0x0; jne 0x43d4dd
          MoveToEx(var_a4.get(), 0xf1, 0xb9, 0);          // 0x43d4af..0x43d4c1: push 0; push 0xb9; push 0xf1; push hdc; call [0x401f24]
          LineTo(var_a4.get(), 0x1ea, 0xb9);              // 0x43d4c7..0x43d4d7: push 0xb9; push 0x1ea; push hdc; call [0x401f28]
        }
      }
      // 0x43d4dd
      SelectObject(var_a4.get(), var_9c);                 // 0x43d4dd..0x43d4e9: push [ebp-0x9c]; push hdc; call [0x401f70]
      DeleteObject(var_a0);                               // 0x43d4ef..0x43d4f5: push [ebp-0xa0]; call [0x401f5c]
      // 0x43d4fb..0x43d504: push 0x0; ecx = esi; call sub_43ddf0; lea edi, [eax-0x1]
      edi = (esi.getCounter(0) - 1) | 0;
      if (edi >= 0) {                                     // 0x43d507..0x43d50b: xor ecx, ecx; cmp edi, ecx; jns 0x43d6e9
        // 0x43d6e9..0x43d6f2: ecx = this + 0x78; mov [ebp-0x34], ecx (pointer to field_0x78, local only)
        // 0x43d6f5..0x43d70f: fld [0x48d59c] (465.0); fld [0x48d5a4] (-90000.0); fsub [ebp-0x64]; fmul [0x48d594] (280.0);
        //                     fdiv [ebp-0x6c]; fsubp st(1), st; fstp qword [ebp-0x30]
        const var_30 = toDouble(sub(fromDouble(ro_f64(0x48d59c)),
          div(mul(sub(fromDouble(ro_f64(0x48d5a4)), fromDouble(var_64)), fromDouble(ro_f64(0x48d594))), fromDouble(var_6c))));
        // 0x43d712..0x43d71b: edx = this + 0x7c; mov [ebp-0x28], edx (pointer to field_0x7c, local only)
        // 0x43d71e..0x43d738: fld [0x48d59c] (465.0); fld [0x48d5ac] (2.0); fsub [ebp-0x64]; fmul [0x48d594] (280.0);
        //                     fdiv [ebp-0x6c]; fsubp st(1), st; fstp qword [ebp-0x24]
        const var_24 = toDouble(sub(fromDouble(ro_f64(0x48d59c)),
          div(mul(sub(fromDouble(ro_f64(0x48d5ac)), fromDouble(var_64)), fromDouble(ro_f64(0x48d594))), fromDouble(var_6c))));
        // 0x43d73b: mov [ebp-0x3c], ecx (= this + 0x78, local only)
        // 0x43d73e..0x43d745: cmp dword [ebp-0x4c], 0x1; sbb ecx, ecx; inc ecx → 0 if comm object NULL, else 1
        const var_1c = (var_4c === 0) ? 0 : 1;          // CF = (ptr <u 1) = (ptr == NULL)
        // 0x43d748..0x43d753: ecx = edi * 0xf + 0xbb; mov [ebp-0x18], ecx (legend row y)
        let var_18: any = (Math.imul(edi, 0xf) + 0xbb) | 0;
        let var_54: any;
        do {
          // 0x43d756
          if (edi < 0xb) {                                // 0x43d756..0x43d759: cmp edi, 0xb; jge 0x43d764 (signed)
            var_54 = 0;                                   // 0x43d75b: mov dword [ebp-0x54], 0x0 (PS_SOLID)
          } else if (edi < 0x16) {                        // 0x43d764..0x43d767: cmp edi, 0x16; jge 0x43d772 (signed)
            var_54 = 2;                                   // 0x43d769: mov dword [ebp-0x54], 0x2
          } else {
            var_54 = 1;                                   // 0x43d772: mov dword [ebp-0x54], 0x1
          }
          // 0x43d779..0x43d783: eax = edi; mov ecx, 0xb; cdq; idiv ecx; mov ebx, edx
          ebx = edi % 0xb;
          // 0x43d785..0x43d78e: cmp ebx, 0xa; ja 0x43d88f; jmp [4*ebx + 0x48d5cc]
          // Each target: push colour; push 0x0; push [ebp-0x54]; call [0x401f20] CreatePen; mov [ebp-0xa0], eax
          if (!ugt(ebx, 0xa)) {
            const tgt = ro_u32(0x48d5cc + 4 * ebx);
            switch (tgt) {
              case 0x43d795: var_a0 = CreatePen(var_54, 0, 0x200ff00); break;  // 0x43d795..0x43d7a5 (entry 0)
              case 0x43d7b0: var_a0 = CreatePen(var_54, 0, 0x20000ff); break;  // 0x43d7b0..0x43d7c0 (entry 1)
              case 0x43d7cb: var_a0 = CreatePen(var_54, 0, 0x2ff0000); break;  // 0x43d7cb..0x43d7db (entry 2)
              case 0x43d7e6: var_a0 = CreatePen(var_54, 0, 0x200ffff); break;  // 0x43d7e6..0x43d7f6 (entry 3)
              case 0x43d801: var_a0 = CreatePen(var_54, 0, 0x2ff00ff); break;  // 0x43d801..0x43d811 (entry 4)
              case 0x43d819: var_a0 = CreatePen(var_54, 0, 0x2ffff00); break;  // 0x43d819..0x43d829 (entry 5)
              case 0x43d831: var_a0 = CreatePen(var_54, 0, 0x2800000); break;  // 0x43d831..0x43d841 (entry 7)
              case 0x43d849: var_a0 = CreatePen(var_54, 0, 0x2008080); break;  // 0x43d849..0x43d859 (entry 8)
              case 0x43d861: var_a0 = CreatePen(var_54, 0, 0x2808000); break;  // 0x43d861..0x43d871 (entry 9)
              case 0x43d879: var_a0 = CreatePen(var_54, 0, 0x2000080); break;  // 0x43d879..0x43d889 (entries 6, 10)
              default:
                // Unreachable: the 11 dwords at 0x48d5cc in the EXE image are 0x43d795, 0x43d7b0, 0x43d7cb, 0x43d7e6,
                // 0x43d801, 0x43d819, 0x43d879, 0x43d831, 0x43d849, 0x43d861, 0x43d879 (all handled above).
                throw new Error('sub_43ccd0: jump table 0x48d5cc target ' + tgt);
            }
          }
          // 0x43d88f..0x43d89c: push 0x2; push 0x0; push 0x5a; push [ebp-0x18] - 7; push 0x36 (slots s6..s2 of sub_41a648, §7a)
          // 0x43d89e..0x43d8a1: push edi; ecx = esi; call sub_43dea0 (ret 4: player name row)
          const eax_14 = esi.getPlayerName(edi);
          // 0x43d8a6..0x43d8b3: push eax; push [ebp-0xa4]; ecx = [0x477994]; call sub_41a648
          drawShadowedTextAligned(var_a4.get(), eax_14, 0x36, (var_18 + -7) | 0, 0x5a, 0, 2);
          // 0x43d8b8..0x43d8ca: push [ebp-0xa0]; push hdc; call [0x401f70] SelectObject; mov [ebp-0x9c], eax
          var_9c = SelectObject(var_a4.get(), var_a0);
          MoveToEx(var_a4.get(), 0x91, var_18, 0);        // 0x43d8d0..0x43d8e0: push 0; push [ebp-0x18]; push 0x91; push hdc; call [0x401f24]
          LineTo(var_a4.get(), 0xaf, var_18);             // 0x43d8e6..0x43d8f4: push [ebp-0x18]; push 0xaf; push hdc; call [0x401f28]
          if (this.graphMode === 0) {                  // 0x43d8fa..0x43d900: ecx = [ebp-0x34]; cmp dword [ecx], 0x0; jne 0x43d908
            var_74 = var_30;                              // 0x43d902..0x43d905: fld qword [ebp-0x30]; fstp qword [ebp-0x74]
          }
          if (this.graphMode === 1) {                  // 0x43d908..0x43d90e: cmp dword [ecx], 0x1; jne 0x43d92c
            // 0x43d910..0x43d929: fld [0x48d59c] (465.0); ecx = [ebp-0x28]; fild dword [ecx] (this+0x7c);
            //                     fsub [ebp-0x64]; fmul [0x48d594] (280.0); fdiv [ebp-0x6c]; fsubp st(1), st;
            //                     fstp qword [ebp-0x74]
            var_74 = toDouble(sub(fromDouble(ro_f64(0x48d59c)),
              div(mul(sub(fromInt32(this.graphMaxValue), fromDouble(var_64)), fromDouble(ro_f64(0x48d594))), fromDouble(var_6c))));
          }
          if (this.graphMode === 2) {                  // 0x43d92c..0x43d932: cmp dword [ecx], 0x2; jne 0x43d93a
            var_74 = var_24;                              // 0x43d934..0x43d937: fld qword [ebp-0x24]; fstp qword [ebp-0x74]
          }
          // 0x43d93a..0x43d948: fld [ebp-0x74]; fcomp [0x48d5b4] (185.0); fnstsw ax; sahf; jae 0x43d953; jp 0x43d953
          let sw: any = fcomSW(fromDouble(var_74), fromDouble(ro_f64(0x48d5b4)));
          if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
            var_74 = ro_f64(0x48d5b4);                    // 0x43d94a..0x43d950: fld [0x48d5b4]; fstp qword [ebp-0x74]
          }
          // 0x43d953..0x43d95f: fld [ebp-0x74]; fcomp [0x48d59c] (465.0); fnstsw ax; sahf; jbe 0x43d96a
          sw = fcomSW(fromDouble(var_74), fromDouble(ro_f64(0x48d59c)));
          if ((sw & 0x4100) === 0) {
            var_74 = ro_f64(0x48d59c);                    // 0x43d961..0x43d967: fld [0x48d59c]; fstp qword [ebp-0x74]
          }
          // 0x43d96a: push 0x0; 0x43d96c..0x43d96f: fld qword [ebp-0x74]; call sub_469efb
          const eax_15 = crtFtol(fromDouble(var_74));
          MoveToEx(var_a4.get(), 0xf2, eax_15, 0);        // 0x43d974..0x43d980: push eax; push 0xf2; push hdc; call [0x401f24]
          ebx = 0;                                        // 0x43d986: xor ebx, ebx
          // 0x43d988..0x43d993: push 0x1; ecx = esi; call sub_43ddf0; cmp eax, ebx; jg 0x43da0c (signed)
          if ((esi.getCounter(1) | 0) > ebx) {
            let var_38: any = 0xfa;                            // 0x43da0c: mov dword [ebp-0x38], 0xfa (sample x)
            do {
              // 0x43da13..0x43da2a: ecx = [[ebp-0x3c]] (= this+0x78); switch 0 / 1 / 2 (else 0x43db33)
              const ecx_4 = this.graphMode;
              if (ecx_4 === 0 || ecx_4 === 1 || ecx_4 === 2) {
                // 0x43da2f / 0x43da7b / 0x43dabc: fld [0x48d59c] (465.0); push ebx; push edi; ecx = esi;
                //   fstp tbyte [ebp-0x14]; call sub_43de10 / sub_43de40 / sub_43de70 (s0 = row edi, s1 = column ebx)
                const var_14 = fromDouble(ro_f64(0x48d59c));  // [ebp-0x14] tbyte: kept as the X87 object (§12a)
                let var_c4: any;                               // [ebp-0xc4]: mov [ebp-0xc4], eax
                if (ecx_4 === 0) {                        // 0x43da18..0x43da1a: test ecx, ecx; je 0x43da2f
                  var_c4 = esi.getIncomeSample(edi, ebx);     // 0x43da3c..0x43da41
                } else if (ecx_4 === 1) {                 // 0x43da1c..0x43da1f: cmp ecx, 0x1; je 0x43da7b
                  var_c4 = esi.getCashSample(edi, ebx);     // 0x43da88..0x43da8d
                } else {                                  // 0x43da21..0x43da24: cmp ecx, 0x2; je 0x43dabc
                  var_c4 = esi.getUnitCountSample(edi, ebx);     // 0x43dac9..0x43dace
                }
                // fild dword [ebp-0xc4]; fsub [ebp-0x64]; fmul [0x48d594] (280.0); fdiv [ebp-0x6c];
                // fld tbyte [ebp-0x14]; fsubrp st(1), st → 465.0 - (v - min) * 280.0 / range
                const st_2 = sub(var_14,
                  div(mul(sub(fromInt32(var_c4), fromDouble(var_64)), fromDouble(ro_f64(0x48d594))), fromDouble(var_6c)));
                var_74 = toDouble(st_2);                  // fst qword [ebp-0x74]
                // fcomp [0x48d5b4] (185.0) on the unrounded ST0; fnstsw ax; sahf; jae 0x43db04; jp 0x43db04
                sw = fcomSW(st_2, fromDouble(ro_f64(0x48d5b4)));
                if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
                  var_74 = ro_f64(0x48d5b4);              // 0x43dafb..0x43db01: fld [0x48d5b4]; fstp qword [ebp-0x74]
                }
                // 0x43db04..0x43db10: fld [ebp-0x74]; fcomp [0x48d59c] (465.0); fnstsw ax; sahf; jbe 0x43db1b
                sw = fcomSW(fromDouble(var_74), fromDouble(ro_f64(0x48d59c)));
                if ((sw & 0x4100) === 0) {
                  var_74 = ro_f64(0x48d59c);              // 0x43db12..0x43db18: fld [0x48d59c]; fstp qword [ebp-0x74]
                }
                // 0x43db1b..0x43db1e: fld qword [ebp-0x74]; call sub_469efb
                const eax_16 = crtFtol(fromDouble(var_74));
                LineTo(var_a4.get(), var_38, eax_16);     // 0x43db23..0x43db2d: push eax; push [ebp-0x38]; push hdc; call [0x401f28]
              }
              var_38 = (var_38 + 8) | 0;                  // 0x43db33: add dword [ebp-0x38], 0x8
              ebx = (ebx + 1) | 0;                        // 0x43db37: inc ebx
              // 0x43db38..0x43db43: push 0x1; ecx = esi; call sub_43ddf0; cmp eax, ebx; jg 0x43da13 (signed)
            } while ((esi.getCounter(1) | 0) > ebx);
            // 0x43db49: jmp 0x43d995
          }
          // 0x43d995
          SelectObject(var_a4.get(), var_9c);             // 0x43d995..0x43d9a1: push [ebp-0x9c]; push hdc; call [0x401f70]
          DeleteObject(var_a0);                           // 0x43d9a7..0x43d9ad: push [ebp-0xa0]; call [0x401f5c]
          if (var_1c !== 0) {                             // 0x43d9b3..0x43d9b7: cmp dword [ebp-0x1c], 0x0; je 0x43d9fa
            const eax_17 = esi.getPlayer(edi);          // 0x43d9b9..0x43d9bc: push edi; ecx = esi; call sub_43dec0
            // 0x43d9c1..0x43d9c7: push eax; ecx = [ebp-0x4c]; call [[ecx]+0x8]
            if ((var_4c.getPlayerPing(eax_17) | 0) > 0) {  // 0x43d9ca..0x43d9cc: test eax, eax; jle 0x43d9fa
              // 0x43d9ce..0x43d9d7: push 0x2; push 0x3; push 0x5a; push [ebp-0x78]; push 0x2bc (slots s6..s2, §7a)
              const eax_18 = esi.getPlayerName(edi);        // 0x43d9dc..0x43d9df: push edi; ecx = esi; call sub_43dea0
              // 0x43d9e4..0x43d9f1: push eax; push [ebp-0xa4]; ecx = [0x477994]; call sub_41a648
              drawShadowedTextAligned(var_a4.get(), eax_18, 0x2bc, var_78, 0x5a, 3, 2);
              var_78 = (var_78 + 0xf) | 0;                // 0x43d9f6: add dword [ebp-0x78], 0xf
            }
          }
          var_18 = (var_18 + -0xf) | 0;                   // 0x43d9fa: add dword [ebp-0x18], -0xf
          edi = (edi - 1) | 0;                            // 0x43d9fe: dec edi
        } while (edi >= 0);                               // 0x43d9ff..0x43da01: test edi, edi; jns 0x43d756
        // 0x43da07: jmp 0x43d511
      }
      // 0x43d511..0x43d525: push [ebp-0xa4]; push [ebp-0xa8]; call [[ebp-0xa8]+0x68] (ReleaseDC)
      return var_a8.releaseDC(var_a4.get());   // 0x43d528: eax = ReleaseDC result
    }

    // Port of sub_43db50 — PseudoC-result/sub_43db50.c; ghidra fcn.0043db50.c; disasm 0x43db50
    // Click. __thiscall: ecx = this (esi @0x43db59), two stack slots s0 = x, s1 = y (each read as a word; ret 8).
    // On the button (table 0x48d4a4, compared with movzx + signed jl/jg): plays sound 0, blits the pressed
    // button, sleeps 250 ms and returns 1. Otherwise, inside the tab strip (0x90 < y < 0xaa, unsigned word
    // compares) switches the graph mode +0x78 by x and plays sound 0 when it changed; returns 0.
    /** Presses the exit button (returns 1) or switches the graph mode tab under the point (returns 0). */
    handleClick(x: any, y: any): any {
      const bx = lo16u(x);                               // 0x43db5b: mov bx, word [ebp+0x8]
      const dx = lo16u(y);                               // 0x43db5f: mov dx, word [ebp+0xc] (edx is preserved by sub_407800)
      // 0x43db63..0x43db6e: ecx = [0x477994]; call sub_407800; mov edi, eax (primary surface)
      const edi = G.data_477994.getPrimarySurface();
      const var_4 = this.graphMode;                       // 0x43db70..0x43db73: mov ecx, [esi+0x78]; mov [ebp-0x4], ecx
      // 0x43db76..0x43db9e: movzx ecx, bx; cmp ecx, [0x48d4a4]; jl; cmp ecx, [0x48d4ac]; jg;
      //                     movzx ecx, dx; cmp ecx, [0x48d4a8]; jl; cmp ecx, [0x48d4b0]; jg → 0x43dc07 (signed)
      if (bx >= ro_i32(0x48d4a4) && bx <= ro_i32(0x48d4ac) && dx >= ro_i32(0x48d4a8) && dx <= ro_i32(0x48d4b0)) {
        G.data_477994.playSound(0, 0);                  // 0x43dba0..0x43dbaa: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
        // [ebp-0x14] RECT: +0x0 left [ebp-0x14], +0x4 top [ebp-0x10], +0x8 right [ebp-0xc], +0xc bottom [ebp-0x8]
        const var_14 = zeroInit({}, 'W32_RECT');          // stack-local SDK struct (§12d)
        var_14.field_0x0 = 0;                             // 0x43dbaf: mov dword [ebp-0x14], 0x0
        var_14.field_0x4 = 0x2a;                          // 0x43dbb6..0x43dbbb: mov ecx, 0x2a; mov [ebp-0x10], ecx
        var_14.field_0x8 = 0x11b;                         // 0x43dbbe: mov dword [ebp-0xc], 0x11b
        var_14.field_0xc = (var_14.field_0x4 + 0x2a) | 0; // 0x43dbc5..0x43dbca: edx = [ebp-0x10] + ecx(0x2a); mov [ebp-0x8], edx
        const ecx_1 = this.hoveredButton << 4;                // 0x43dbd6..0x43dbd9: mov ecx, [esi+0x10]; shl ecx, 0x4
        // 0x43dbcd..0x43dbeb: push 0x11; push &rect; push [esi+0x4]; push [ecx+0x48d4a8]; push [ecx+0x48d4a4];
        //                     push edi; call [[edi]+0x1c] (BltFast; result unused)
        edi.bltFast(ro_i32(0x48d4a4 + ecx_1), ro_i32(0x48d4a8 + ecx_1), this.buttonSurface, var_14, 0x11);
        Sleep(0xfa);                                      // 0x43dbee..0x43dbf3: push 0xfa; call [0x401f14] Sleep
        return 1;                                         // 0x43dbf9: mov eax, 0x1; ret 0x8
      }
      // 0x43dc07
      if (dx <= 0x90) {                                   // 0x43dc07..0x43dc0c: cmp dx, 0x90; jbe 0x43dc15 (unsigned)
        return 0;                                         // 0x43dc15: xor eax, eax; ret 0x8
      }
      if (dx >= 0xaa) {                                   // 0x43dc0e..0x43dc13: cmp dx, 0xaa; jb 0x43dc20 (unsigned)
        return 0;                                         // 0x43dc15: xor eax, eax
      }
      // 0x43dc20..0x43dc31: ecx = [esi+0x78]; switch 0 / 1 / 2 (else 0x43dc9b)
      const ecx_2 = this.graphMode;
      if (ecx_2 === 0 || ecx_2 === 1) {
        if (ecx_2 === 0) {                                // 0x43dc23..0x43dc25: test ecx, ecx; je 0x43dc33
          if (bx > 0x88 && bx < 0xce) {                   // 0x43dc33..0x43dc3f: cmp bx, 0x88; jbe; cmp bx, 0xce; jae (unsigned)
            this.graphMode = 1;                           // 0x43dc41: mov dword [esi+0x78], 0x1
          }
          // 0x43dc48: jmp 0x43dc5d
        } else {                                          // 0x43dc27..0x43dc2a: cmp ecx, 0x1; je 0x43dc4a
          if (bx > 0x28 && bx < 0x7a) {                   // 0x43dc4a..0x43dc54: cmp bx, 0x28; jbe; cmp bx, 0x7a; jae (unsigned)
            this.graphMode = 0;                           // 0x43dc56: mov dword [esi+0x78], 0x0
          }
        }
        // 0x43dc5d
        if (bx > 0xce && bx < 0x12c) {                    // 0x43dc5d..0x43dc69: cmp bx, 0xce; jbe; cmp bx, 0x12c; jae (unsigned)
          this.graphMode = 2;                             // 0x43dc6b: mov dword [esi+0x78], 0x2
        }
        // 0x43dc72: jmp 0x43dc9b
      } else if (ecx_2 === 2) {                           // 0x43dc2c..0x43dc2f: cmp ecx, 0x2; je 0x43dc74
        if (bx > 0x32 && bx < 0x7a) {                     // 0x43dc74..0x43dc7e: cmp bx, 0x32; jbe; cmp bx, 0x7a; jae (unsigned)
          this.graphMode = 0;                             // 0x43dc80: mov dword [esi+0x78], 0x0
        }
        if (bx > 0x7a && bx < 0xcc) {                     // 0x43dc87..0x43dc92: cmp bx, 0x7a; jbe; cmp bx, 0xcc; jae (unsigned)
          this.graphMode = 1;                             // 0x43dc94: mov dword [esi+0x78], 0x1
        }
      }
      // 0x43dc9b..0x43dca1: mov eax, [esi+0x78]; cmp eax, [ebp-0x4]; je 0x43dc15
      if (this.graphMode !== var_4) {
        G.data_477994.playSound(0, 0);                  // 0x43dca7..0x43dcb1: push 0x0; push 0x0; ecx = [0x477994]; call sub_41d670
      }
      return 0;                                           // 0x43dc15: xor eax, eax; ret 0x8
    }

    // Port of sub_43dcc0 — PseudoC-result/sub_43dcc0.c; ghidra fcn.0043dcc0.c; disasm 0x43dcc0
    // Hover. __thiscall: ecx = this (spilled [ebp-0x4] @0x43dcc5), two stack slots s0 = x, s1 = y (each read as a
    // word with movzx; compares against the int32 table 0x48d4a4 are signed jl/jg; ret 8 @0x43dd1f).
    // Sets +0x10 to 0 over the button, else -1; plays sound 9 when entering the button. Returns this.
    // The `push eax` @0x43dcc3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Sets the hovered-button state from the point, playing a sound when entering the button. */
    handleMouseMove(x: any, y: any): any {
      let ebx: any = -1;                                       // 0x43dcc8: mov ebx, 0xffffffff
      let eax: any = lo16u(x);                                // 0x43dccd: movzx eax, word [ebp+0x8]
      if (eax >= ro_i32(0x48d4a4)) {                      // 0x43dcd1..0x43dcd7: cmp eax, [0x48d4a4]; jl 0x43dcf7 (signed)
        if (eax <= ro_i32(0x48d4ac)) {                    // 0x43dcd9..0x43dcdf: cmp eax, [0x48d4ac]; jg 0x43dcf7 (signed)
          eax = lo16u(y);                                // 0x43dce1: movzx eax, word [ebp+0xc]
          if (eax >= ro_i32(0x48d4a8)) {                  // 0x43dce5..0x43dceb: cmp eax, [0x48d4a8]; jl 0x43dcf7 (signed)
            if (eax <= ro_i32(0x48d4b0)) {                // 0x43dced..0x43dcf3: cmp eax, [0x48d4b0]; jg 0x43dcf7 (signed)
              ebx = 0;                                    // 0x43dcf5: xor ebx, ebx
            }
          }
        }
      }
      // 0x43dcf7..0x43dd04: cmp ebx, -0x1; je 0x43dd15; eax = [this+0x10]; cmp eax, ebx; je 0x43dd15
      if (ebx !== -1 && this.hoveredButton !== ebx) {
        G.data_477994.playSound(9, 0);                  // 0x43dd06..0x43dd10: push 0x0; push 0x9; ecx = [0x477994]; call sub_41d670
      }
      this.hoveredButton = ebx;                             // 0x43dd15..0x43dd18: mov eax, [ebp-0x4]; mov [eax+0x10], ebx
      return this;                                       // 0x43dd1f: ret 0x8 (eax = this)
    }

    // Port of sub_43ca14 — PseudoC-result/sub_43ca14.c; ghidra fcn.0043ca14.c; disasm 0x43ca14
    // __thiscall: ecx = this (@0x43ca1b), one stack slot s0 (ret 4 @0x43cab2). The `push eax` @0x43ca17 only reserves
    // the local [ebp-0x4]. When s0 == 0, the text box holds non-empty text and a comm object exists, builds a CPacket
    // (new(0x10c) + sub_442b70, filled by sub_442ec6 with the player name and the text) and sends it through comm
    // vt+0x28; if the send returns 0 the packet is deleted (vt+0x0 with 1). Always clears the text box to "".
    // Returns sub_406960's eax.
    /** Unless cancelled, sends the non-empty chat box text as a packet; always clears the box. */
    submitChatText(cancel: any): any {
      const esi = G.data_477994.getCommObject();              // 0x43ca1d..0x43ca28: ecx = [0x477994]; call sub_408e80; mov esi, eax
      if (cancel === 0) {                                     // 0x43ca2a..0x43ca2e: cmp dword [ebp+0x8], 0x0; jne 0x43ca9f
        const var_4 = this.chatInput;                     // 0x43ca30..0x43ca33: lea ecx, [edi+0x20]; mov [ebp-0x4], ecx
        // 0x43ca36..0x43ca3e: call sub_414e00; cmp byte [eax], 0x0; je 0x43ca9f (text buffer read through cbyte, §12b)
        if (cbyte(var_4.getText(), 0) !== 0) {
          if (esi !== 0) {                                // 0x43ca40..0x43ca42: test esi, esi; je 0x43ca9f
            // 0x43ca44..0x43ca51: push 0x10c; call sub_46a378 (operator new); add esp, 0x4; mov ebx, eax
            let ebx: any = new CPacket();
            if (ebx !== 0) {                              // 0x43ca53..0x43ca55: test ebx, ebx; je 0x43ca60
              ebx = ebx.initPacket();                      // 0x43ca57..0x43ca5e: mov ecx, ebx; call sub_442b70 (CPacket ctor); mov ebx, eax
            }
            if (ebx !== 0) {                              // 0x43ca60..0x43ca62: test ebx, ebx; je 0x43ca9f
              const eax_5 = var_4.getText();            // 0x43ca64..0x43ca6c: ecx = [ebp-0x4]; call sub_414e00; push eax (s1)
              // 0x43ca6d..0x43ca7f: ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_414e20; push eax (s0)
              const eax_7 = G.data_477994.getConfig().getPlayerName();
              ebx.writeChatMessage(eax_7, eax_5);              // 0x43ca80..0x43ca82: mov ecx, ebx; call sub_442ec6 (ret 8)
              // 0x43ca87..0x43ca8c: push ebx; mov ecx, esi; edx = [esi]; call [edx+0x28] (comm send)
              if (esi.sendPacket(ebx) === 0) {     // 0x43ca8f..0x43ca91: test eax, eax; jne 0x43ca9f
                if (ebx !== 0) {                          // 0x43ca93..0x43ca95: test ebx, ebx; je 0x43ca9f
                  ebx.destroy(1);                // 0x43ca97..0x43ca9d: push 0x1; mov ecx, ebx; edx = [ebx]; call [edx] (deleting dtor)
                }
              }
            }
          }
        }
      }
      // 0x43ca9f..0x43caa7: push 0x48d504 (empty string, _globals.md l.1423); lea ecx, [edi+0x20]; call sub_406960
      return this.chatInput.setText(0x48d504);
    }

    // Port of sub_43ccb0 — PseudoC-result/sub_43ccb0.c; ghidra fcn.0043ccb0.c; disasm 0x43ccb0
    // Add a message to the log. __thiscall: ecx = this (spilled @0x43ccb4), two stack slots (ret 8 @0x43cccd).
    // The `push eax` @0x43ccb3 only reserves the local [ebp-0x4]. Forwards to CMsgLog sub_43c563 with s2 = 4.
    // Returns sub_43c563's eax.
    /** Appends a kind-4 (chat) message to the screen's message log. */
    addChatMessage(text: any, location: any): any {
      // 0x43ccb7..0x43ccc5: push 0x4; push [ebp+0xc]; push [ebp+0x8]; ecx = [ebp-0x4] + 0x68; call sub_43c563 (ret 0xc)
      return this.chatLog.addMessage(text, location, 4);
    }

    // Port of sub_43dd22 — PseudoC-result/sub_43dd22.c; ghidra fcn.0043dd22.c; disasm 0x43dd22
    // Restore. __thiscall: ecx = this (ebx @0x43dd27), plain `ret` (0x43dd61). Calls IDirectDrawSurface::Restore
    // (vtable +0x6c) on the three surfaces in order; if all return DD_OK (0), reloads the surfaces via sub_43cab5.
    // Returns the first non-zero Restore result, or 0.
    /** Restores the three lost DirectDraw surfaces and reloads them when all succeed. */
    restoreSurfaces(): any {
      let ecx: any = this.backgroundSurface;                            // 0x43dd29: mov ecx, [ebx]
      let esi: any = ecx.restore();                    // 0x43dd2b..0x43dd31: push ecx; call [[ecx]+0x6c] (Restore); mov esi, eax
      if (esi === 0) {                                    // 0x43dd33..0x43dd35: test esi, esi; jne 0x43dd5c
        ecx = this.buttonSurface;                              // 0x43dd37: mov ecx, [ebx+0x4]
        esi = ecx.restore();                      // 0x43dd3a..0x43dd40: push ecx; call [[ecx]+0x6c] (Restore); mov esi, eax
        if (esi === 0) {                                  // 0x43dd42..0x43dd44: test esi, esi; jne 0x43dd5c
          ecx = this.animSurface;                            // 0x43dd46: mov ecx, [ebx+0x8]
          esi = ecx.restore();                    // 0x43dd49..0x43dd4f: push ecx; call [[ecx]+0x6c] (Restore); mov esi, eax
          if (esi === 0) {                                // 0x43dd51..0x43dd53: test esi, esi; jne 0x43dd5c
            this.loadSurfaces();                              // 0x43dd55..0x43dd57: mov ecx, ebx; call sub_43cab5 (result unused)
          }
        }
      }
      return esi;                                         // 0x43dd5c: mov eax, esi
    }
}

const DDERR_SURFACELOST = 0x887601c2 | 0;            // sub_43ccd0 0x43cdd6: cmp ebx, 0x887601c2
const DDERR_WASSTILLDRAWING = 0x8876021c | 0;        // sub_43ccd0 0x43d52f: cmp ebx, 0x8876021c

