// C408ea0 "CMainMenu" — no vtable, size 0x40 (UIObjectsSmall.md §4; _layouts.json "C408ea0").
// Fields: +0x0 ptr surface (Pics\MainMenu.bmp), +0x4 ptr surface (Pics\MainMeBu.bmp), +0x8 ptr palette (no non-zero
// writer), +0xc int32 hovered button 0..4 (-1 none), +0x10 uint32 last animation tick, +0x14 int32[5] per-slot
// animation frame (Int32Array), +0x28 int32[5] per-slot animation id (Int32Array), +0x3c int32 (0, never read).
// Read-only image data (_globals.json "mutable": false): 0x47698c button table, 5 entries × 8 bytes
// {+0 int32 top y, +4 int32 bottom y} (0x47698c..0x4769b3; the +4 dword of entry 0 is 0x476990), 0x4769b4 int32
// button left x (0x101), 0x4769b8 int32 button right x (0x21c).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)` (§5), as in free_402000.js.
// Win32 imports are host shims named after the import (§8): IAT 0x401f50 CreatePalette, 0x401f54
// GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { elemPtr, lo16u, localRef, ugt, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { readTickCount } from "./free_407e51.js";
import { restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C408ea0 has no vtable; its member functions are methods of this class (create one with new C408ea0()).
export class C408ea0 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_408ea0 — PseudoC-result/sub_408ea0.c; ghidra fcn.00408ea0.c; disasm 0x408ea0
    // ctor. __thiscall/fastcall: ecx = this (@0x408ea6), plain `ret` (0x408ed9). The `push eax` @0x408ea3 only
    // reserves the local [ebp-0x4]; eax is not a param. Returns this.
    /** Clears surfaces, hover and animation slots and records the current tick. */
    initMainMenu(): any {
      this.backgroundSurface = 0;                                  // 0x408ea8..0x408eaa: xor eax, eax; mov [ebx], eax
      this.buttonSurface = 0;                                  // 0x408eac: mov [ebx+0x4], eax
      this.palette = 0;                                  // 0x408eaf: mov [ebx+0x8], eax
      this.hoveredButton = -1;                                 // 0x408eb2: mov dword [ebx+0xc], 0xffffffff
      this.unknown3c = 0;                                 // 0x408eb9: mov [ebx+0x3c], eax
      // 0x408ebc..0x408ec5: edx = this+0x28; [ebp-0x4] = edx; ecx = [ebp-0x4] (= this+0x28); esi = this+0x3c
      // 0x408ec8: jmp 0x408eda (loop first). edx is kept as a byte offset from this+0x28.
      let edx: any = 0;
      do {
        // 0x408eda..0x408ede: eax = edx - ecx (byte offset k); mov dword [eax+ebx+0x14], 0x0 → field_0x14[k/4]
        this.slotAnimFrames[edx >> 2] = 0;
        this.slotAnimIds[edx >> 2] = -1;                    // 0x408ee6: mov dword [edx], 0xffffffff
        edx = edx + 4;                                    // 0x408eec: add edx, 0x4
      } while (ugt(0x14, edx));                           // 0x408eef..0x408ef1: cmp esi(this+0x3c), edx; ja 0x408eda (unsigned)
      // 0x408ef3: jmp 0x408eca
      this.lastAnimTick = readTickCount() >>> 0;                // 0x408eca..0x408ecf: call sub_408b87 (GetTickCount); mov [ebx+0x10], eax
      return this;                                         // 0x408ed2: mov eax, ebx
    }

    // Port of sub_408ef5 — PseudoC-result/sub_408ef5.c; ghidra fcn.00408ef5.c; disasm 0x408ef5
    // Cleanup. __thiscall: ecx = this (@0x408efa), plain `ret` (0x408f58). Releases both surfaces (+0x0 is cleared
    // only when its Release returns 0) and the palette (detaching it from the primary surface first).
    /** Releases the main menu and button surfaces and the palette. */
    releaseSurfaces(): any {
      // 0x408efc..0x408f07: ecx = [0x477994]; call sub_407800; mov esi, eax (primary surface)
      let eax: any = G.data_477994.getPrimarySurface();
      const esi = eax;
      let ecx: any = this.backgroundSurface;                            // 0x408f09: mov ecx, [ebx]
      if (ecx !== 0) {                                    // 0x408f0b..0x408f0d: test ecx, ecx; je 0x408f1f
        eax = ecx.release();                       // 0x408f0f..0x408f12: push ecx; call [[ecx]+0x8] (Release)
        if (eax === 0) {                                  // 0x408f15..0x408f17: test eax, eax; jne 0x408f1f
          this.backgroundSurface = 0;                              // 0x408f19: mov dword [ebx], 0x0
        }
      }
      ecx = this.buttonSurface;                                // 0x408f1f: mov ecx, [ebx+0x4]
      if (ecx !== 0) {                                    // 0x408f22..0x408f24: test ecx, ecx; je 0x408f33
        eax = ecx.release();                       // 0x408f26..0x408f29: push ecx; call [[ecx]+0x8] (Release)
        this.buttonSurface = 0;                                // 0x408f2c: mov dword [ebx+0x4], 0x0
      }
      if (this.palette !== 0) {                          // 0x408f33..0x408f37: cmp dword [ebx+0x8], 0x0; je 0x408f55
        if (esi !== 0) {                                  // 0x408f39..0x408f3b: test esi, esi; je 0x408f45
          esi.setPalette(0);                       // 0x408f3d..0x408f42: push 0; push esi; call [[esi]+0x7c] (SetPalette)
        }
        eax = this.palette;                              // 0x408f45: mov eax, [ebx+0x8]
        eax = eax.release();                       // 0x408f48..0x408f4b: push eax; call [[eax]+0x8] (Release)
        this.palette = 0;                                // 0x408f4e: mov dword [ebx+0x8], 0x0
      }
      return eax;                                         // 0x408f55..0x408f58: eax = last Release result, or sub_407800 result
    }

    // Port of sub_408f60 — PseudoC-result/sub_408f60.c; ghidra fcn.00408f60.c; disasm 0x408f60
    // __thiscall: ecx = this (spilled @0x408f64), one stack slot s0 (ret 4 @0x408f83), never read.
    // The `push eax` @0x408f63 only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the main menu bitmaps; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: any): any {
      G.data_477994.getPrimarySurface();                          // 0x408f67..0x408f6d: ecx = [0x477994]; call sub_407800 (result unused)
      const eax = this.loadSurfaces();                      // 0x408f72..0x408f75: ecx = [ebp-0x4]; call sub_408f86
      // 0x408f7a..0x408f7f: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(eax, 1) ? 0 : 1;
    }

    // Port of sub_408f86 — PseudoC-result/sub_408f86.c; ghidra fcn.00408f86.c; disasm 0x408f86
    // Load surfaces. __thiscall: ecx = this (@0x408f8e), plain `ret` (0x408ffd/0x4090a3/0x4090ca).
    // If a palette is held (+0x8), sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads Pics\MainMenu.bmp into +0x0 and
    // Pics\MainMeBu.bmp into +0x4 and sets the buttons' colour key with COLORREF -1. Returns 1, or 0 on failure.
    /** Loads MainMenu.bmp and MainMeBu.bmp and sets the button colour key; returns 1 or 0. */
    loadSurfaces(): any {
      const var_1c = new CDib();                // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      var_1c.initDib();                                 // 0x408f90..0x408f93: lea ecx, [ebp-0x1c]; call sub_407d50 (CDib ctor)
      const var_14 = new CDib();                // [ebp-0x14] stack CDib (decision X2 for stack-local structs)
      var_14.initDib();                                 // 0x408f98..0x408f9b: lea ecx, [ebp-0x14]; call sub_407d50 (CDib ctor)
      const var_c = G.data_477994.getPrimarySurface();            // 0x408fa0..0x408fab: ecx = [0x477994]; call sub_407800; mov [ebp-0xc], eax
      const var_4 = G.data_477994.getDirectDraw();            // 0x408fae..0x408fb9: ecx = [0x477994]; call sub_407820; mov [ebp-0x4], eax
      const eax = this.palette;                          // 0x408fbc: mov eax, [ebx+0x8]
      if (eax !== 0) {                                    // 0x408fbf..0x408fc1: test eax, eax; je 0x409049
        var_c.setPalette(eax);                   // 0x408fc7..0x408fd0: push eax; push [ebp-0xc]; call [[ecx]+0x7c] (SetPalette)
        // 0x408fd3..0x408fe0: push 0x408; call sub_46a378 (operator new); add esp, 4; mov esi, eax
        // Heap LOGPALETTE (§12d): W32_LOGPALETTE (palVersion +0x0, palNumEntries +0x2, PALETTEENTRY[256] +0x4).
        // The 4 bytes 0x404..0x407 of the 0x408-byte block have no SDK field and are never accessed here.
        const esi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (esi === 0) {                                  // 0x408fe2..0x408fe4: test esi, esi; jne 0x408ffe
          var_14.destructDib();                             // 0x408fe6..0x408fe9: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
          var_1c.destructDib();                             // 0x408fee..0x408ff1: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
          return 0;                                       // 0x408ff6: xor eax, eax
        }
        esi.field_0x0 = 0x300;                            // 0x408ffe: mov word [esi], 0x300 (palVersion)
        esi.field_0x2 = 0x100;                            // 0x409003: mov word [esi+0x2], 0x100 (palNumEntries)
        const ecx_9 = this.palette;                      // 0x409016: mov ecx, [ebx+0x8]
        // 0x409009..0x40901c: lea ecx, [esi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10] (GetEntries)
        // lpEntries = &esi->palPalEntry[0] (§12b: element 0 of the PALETTEENTRY array at +0x4).
        ecx_9.getEntries(0, 0, 0x100, elemPtr(esi.field_0x4, 0, 4));
        const var_8 = CreatePalette(esi);                 // 0x40901f..0x409026: push esi; call [0x401f50] CreatePalette; mov [ebp-0x8], eax
        crtOperatorDelete(esi);                                  // 0x409029..0x40902a: push esi; call sub_46af0c (operator delete)
        GetNearestPaletteIndex(var_8, 0x24a374f);         // 0x40902f..0x409037: push 0x24a374f; push [ebp-0x8]; call [0x401f54] (result unused)
        DeleteObject(var_8);                              // 0x40903d..0x409040: push [ebp-0x8]; call [0x401f5c] DeleteObject
        // 0x409046: add esp, 0x4 (pops the sub_46af0c argument)
      }
      // 0x409049..0x40905a: push 0; push 0; push 0x476a8c ("Pics\MainMenu.bmp", _globals.md); push [ebp-0x4];
      //                     call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (sub_407830 reads only the first two); all pushed values are passed (§7a, _abi.json).
      let eax_6: any = ddLoadBitmap(var_4, 0x476a8c, 0, 0);
      this.backgroundSurface = eax_6;                              // 0x40905d: mov [ebx], eax
      if (eax_6 !== 0) {                                  // 0x40905f..0x409061: test eax, eax; je 0x4090a4
        // 0x409063..0x409074: push 0; push 0; push 0x476a9e ("Pics\MainMeBu.bmp", _globals.md); push [ebp-0x4];
        //                     call sub_407830; add esp, 0x10 (4 slots pushed, as above)
        eax_6 = ddLoadBitmap(var_4, 0x476a9e, 0, 0);
        this.buttonSurface = eax_6;                            // 0x409077: mov [ebx+0x4], eax
        if (eax_6 !== 0) {                                // 0x40907a..0x40907c: test eax, eax; je 0x4090a4
          ddSetColorKey(eax_6, -1);                          // 0x40907e..0x409081: push -0x1; push eax; call sub_407ce7
          var_14.destructDib();                             // 0x409086..0x409089: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
          var_1c.destructDib();                             // 0x40908e..0x409091: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
          // 0x409096: add esp, 0x8 (pops the sub_407ce7 arguments)
          return 1;                                       // 0x409099: mov eax, 0x1
        }
      }
      // 0x4090a4..0x4090ab: push 0; push 0x476ab0 ("Couldn't load surface", _globals.md); call sub_437280
      appendErrorLog(0x476ab0, 0);
      var_14.destructDib();                                 // 0x4090b0..0x4090b3: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
      var_1c.destructDib();                                 // 0x4090b8..0x4090bb: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
      // 0x4090c0: add esp, 0x8
      return 0;                                           // 0x4090c3: xor eax, eax
    }

    // Port of sub_4090d0 — PseudoC-result/sub_4090d0.c; ghidra fcn.004090d0.c; disasm 0x4090d0
    // Draw. __thiscall: ecx = this (@0x4090d9), plain `ret` (0x409292).
    // Blits MainMenu.bmp, then the hovered button (if +0xc >= 0) from MainMeBu.bmp. Every 200 ms advances the five
    // animation slots (+0x14 frame, +0x28 id; a free slot draws a random id 0..25 not already in use). Finally takes
    // and releases the back buffer's DC with nothing drawn in between.
    /** Blits the menu and hovered button and advances the five animation slots every 200 ms. */
    drawScreen(): any {
      let esi: any = this;                                     // 0x4090d9: mov esi, ecx
      // 0x4090db..0x4090e6: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x20], eax (back-buffer surface)
      const var_20 = G.data_477994.getBackBuffer();
      // [ebp-0x30] RECT: +0x0 left [ebp-0x30], +0x4 top [ebp-0x2c], +0x8 right [ebp-0x28], +0xc bottom [ebp-0x24]
      const var_30 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_30.field_0x0 = 0;                               // 0x4090e9..0x4090eb: xor ecx, ecx; mov [ebp-0x30], ecx
      var_30.field_0x4 = 0;                               // 0x4090ee: mov [ebp-0x2c], ecx
      var_30.field_0x8 = 0x320;                           // 0x4090f1: mov dword [ebp-0x28], 0x320
      var_30.field_0xc = 0x258;                           // 0x4090f8: mov dword [ebp-0x24], 0x258
      if (var_20 === 0) {                                 // 0x4090ff..0x409101: test eax, eax; je 0x40928c
        return var_20;                                    // 0x40928c: eax = sub_41ab62 result (0)
      }
      if (esi.backgroundSurface === 0) {                          // 0x409107..0x409109: cmp dword [esi], ecx(0); je 0x40928c
        return var_20;                                    // 0x40928c: eax still = sub_41ab62 result
      }
      if (esi.buttonSurface === 0) {                          // 0x40910f..0x409112: cmp dword [esi+0x4], ecx(0); je 0x40928c
        return var_20;                                    // 0x40928c: eax still = sub_41ab62 result
      }
      let ebx: any;
      for (;;) {
        // 0x409118..0x40912c: push 0; push &rect; push dword [esi]; push 0; push 0; push [ebp-0x20];
        //                     call [[ebp-0x20]+0x1c] (BltFast)
        ebx = var_20.bltFast(0, 0, esi.backgroundSurface, var_30, 0);   // 0x40912f: mov ebx, eax
        if (ebx === 0) break;                             // 0x409131..0x409133: test ebx, ebx; je 0x409150
        // 0x409135..0x40913b: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x409293
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x409141..0x409146: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x409148..0x40914a: test ebx, ebx; je 0x409293 (else fall to 0x409150)
        }
        // 0x409293..0x40929f: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x409118; jmp 0x409150
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x409150..0x409157: lea eax, [esi+0xc]; xor ecx, ecx; cmp dword [eax], ecx; js 0x4091c0
      if ((esi.hoveredButton | 0) >= 0) {
        var_30.field_0x0 = 0;                             // 0x409159: mov [ebp-0x30], ecx(0)
        var_30.field_0x4 = Math.imul(esi.hoveredButton, 0x2a);  // 0x40915c..0x409161: ecx = [eax]; imul ecx, ecx, 0x2a; mov [ebp-0x2c], ecx
        var_30.field_0x8 = 0x11b;                         // 0x409164: mov dword [ebp-0x28], 0x11b
        var_30.field_0xc = (var_30.field_0x4 + 0x2a) | 0; // 0x40916b..0x409171: ecx = [ebp-0x2c] + 0x2a; mov [ebp-0x24], ecx
        // 0x409174: lea edi, [esi+0x4]; 0x409177: mov [ebp-0x18], eax (&this->field_0xc). Both are re-read per pass.
        for (;;) {
          // 0x40917a..0x40919c: push 0x1; push &rect; push dword [edi] (this+0x4); ecx = dword [[ebp-0x18]];
          //                     push dword [8*ecx + 0x47698c]; push dword [0x4769b4]; push [ebp-0x20];
          //                     call [[ebp-0x20]+0x1c] (BltFast)
          ebx = var_20.bltFast(ro_i32(0x4769b4), ro_i32(0x47698c + Math.imul(esi.hoveredButton, 8)),
            esi.buttonSurface, var_30, 1);                    // 0x40919f: mov ebx, eax
          if (ebx === 0) break;                           // 0x4091a1..0x4091a3: test ebx, ebx; je 0x4091c0
          // 0x4091a5..0x4091ab: cmp ebx, 0x887601c2; jne 0x4091b8
          if ((ebx | 0) === (0x887601c2 | 0)) {
            ebx = restoreAppSurfaces();                           // 0x4091ad..0x4091b2: call sub_419290; mov ebx, eax
            if (ebx !== 0) break;                         // 0x4091b4..0x4091b6: test ebx, ebx; jne 0x4091c0
          }
          // 0x4091b8..0x4091be: cmp ebx, 0x8876021c; je 0x40917a (else fall to 0x4091c0)
          if ((ebx | 0) !== (0x8876021c | 0)) break;
        }
      }
      // 0x4091c0..0x4091d0: call sub_408b87; ecx = [esi+0x10] + 0xc8; cmp eax, ecx; jle 0x40926b (signed)
      if ((readTickCount() | 0) > ((esi.lastAnimTick + 0xc8) | 0)) {
        esi.lastAnimTick = readTickCount() >>> 0;              // 0x4091d6..0x4091db: call sub_408b87; mov [esi+0x10], eax
        // 0x4091de..0x4091f7: [ebp-0x10] = this+0x28; [ebp-0xc] = this+0x14; [ebp-0x14] = this+0x28;
        //                     [ebp-0x4] = this+0x3c. These local bases stay valid after esi is overwritten below.
        const var_10 = esi.slotAnimIds;                    // [ebp-0x10] (also [ebp-0x14], the scan base)
        const var_c = esi.slotAnimFrames;                     // [ebp-0xc]
        let var_8: any = 0;                                    // 0x4091ea: mov dword [ebp-0x8], 0x0 (byte offset; element index = var_8 >> 2)
        do {
          // 0x4091fa..0x409205: eax = [ebp-0x8]; ecx = [ebp-0x10]; xor edx, edx; cmp dword [eax+ecx], edx; jns 0x409243
          if ((var_10[var_8 >> 2] | 0) < 0) {
            var_c[var_8 >> 2] = 0;                        // 0x409207..0x40920a: ecx = [ebp-0xc]; mov [eax+ecx], edx(0)
            // 0x40920d..0x40921a: call sub_408b87; mov ecx, 0x1a; cdq; idiv ecx; mov esi, edx (signed remainder)
            esi = ((readTickCount() | 0) % 0x1a) | 0;           // `| 0` folds a JS -0 remainder to 0 (edx is an int32)
            let edi: any = 0;                                  // 0x40921c: xor edi, edi
            let ebx_1: any = 0;                                // 0x40921e: mov ebx, [ebp-0x14] (index into field_0x28)
            do {
              // 0x409221..0x409225: ecx = [ebx]; cmp ecx, esi; jne 0x40922c
              if (var_10[ebx_1] === esi) {
                edi = 1;                                  // 0x409227: mov edi, 0x1
              }
              ebx_1 = ebx_1 + 1;                          // 0x40922c: add ebx, 0x4
            } while (ebx_1 < 5);                          // 0x40922f..0x409232: cmp ebx, [ebp-0x4] (this+0x3c); jb 0x409221 (unsigned)
            if (edi === 0) {                              // 0x409234..0x409236: test edi, edi; jne 0x409261
              var_10[var_8 >> 2] = esi;                   // 0x409238..0x40923e: eax = [ebp-0x8]; ecx = [ebp-0x10]; mov [eax+ecx], esi
            }
            // 0x409241: jmp 0x409261
          } else {
            // 0x409243..0x409249: eax = [ebp-0x8] + [ebp-0xc]; inc dword [eax]
            var_c[var_8 >> 2] = (var_c[var_8 >> 2] + 1) | 0;
            // 0x40924b..0x409250: ecx = [eax]; cmp ecx, 0x4; jle 0x409261 (signed)
            if ((var_c[var_8 >> 2] | 0) > 4) {
              var_c[var_8 >> 2] = 0;                      // 0x409252: mov [eax], edx(0)
              var_10[var_8 >> 2] = -1;                    // 0x409254..0x40925a: mov dword [[ebp-0x8]+[ebp-0x10]], 0xffffffff
            }
          }
          var_8 = var_8 + 4;                              // 0x409261: add dword [ebp-0x8], 0x4
        } while (ult(var_8, 0x14));                       // 0x409265..0x409269: cmp dword [ebp-0x8], 0x14; jb 0x4091fa
      }
      // 0x40926b
      const var_1c = localRef(0);                         // [ebp-0x1c] HDC; UNVERIFIED: stack-uninitialised in original
      // 0x40926b..0x409277: lea eax, [ebp-0x1c]; push eax; push [ebp-0x20]; call [[ebp-0x20]+0x44] (GetDC)
      const eax = var_20.getDC(var_1c);
      if (eax !== 0) {                                    // 0x40927a..0x40927c: test eax, eax; jne 0x40928c
        return eax;                                       // 0x40928c: eax = GetDC result
      }
      // 0x40927e..0x409289: push [ebp-0x1c]; push [ebp-0x20]; call [[ebp-0x20]+0x68] (ReleaseDC)
      return var_20.releaseDC(var_1c.get());   // 0x40928c: eax = ReleaseDC result
    }

    // Port of sub_4092a4 — PseudoC-result/sub_4092a4.c; ghidra fcn.004092a4.c; disasm 0x4092a4
    // Click. __thiscall: ecx = this (spilled [ebp-0x14] @0x4092ad), two stack slots s0 = x, s1 = y (each read as a
    // word and zero-extended with movzx; compares against the int32 table are signed jle/jge; ret 8 @0x409363/0x40937d).
    // On a button: blits the pressed button, plays sound 0, sleeps 250 ms and returns button index + 1. Else 0.
    /** Presses the menu button under the point and returns its index + 1, or 0 if none. */
    handleClick(x: any, y: any): any {
      const dx = lo16u(y);                               // 0x4092b0: mov dx, word [ebp+0xc] (edx is preserved by sub_407800)
      // 0x4092b4..0x4092bf: ecx = [0x477994]; call sub_407800; mov edi, eax (primary surface)
      const edi = G.data_477994.getPrimarySurface();
      let eax: any = lo16u(x);                                // 0x4092c1: movzx eax, word [ebp+0x8]
      if (eax <= ro_i32(0x4769b4)) {                      // 0x4092c5..0x4092cb: cmp eax, [0x4769b4]; jle 0x409375 (signed)
        return 0;                                         // 0x409375: xor eax, eax
      }
      if (eax >= ro_i32(0x4769b8)) {                      // 0x4092d1..0x4092d7: cmp eax, [0x4769b8]; jge 0x409375 (signed)
        return 0;
      }
      const ecx = dx;                                     // 0x4092dd: movzx ecx, dx
      let ebx: any = 0x476990;                                 // 0x4092e0: mov ebx, 0x476990 (+4 dword of button entry 0)
      do {
        eax = ro_i32(ebx - 0x4);                          // 0x4092e5: mov eax, [ebx-0x4]
        if (eax < ecx) {                                  // 0x4092e8..0x4092ea: cmp eax, ecx; jge 0x409366 (signed)
          eax = dx;                                       // 0x4092ec: movzx eax, dx
          if (eax < ro_i32(ebx)) {                        // 0x4092ef..0x4092f1: cmp eax, [ebx]; jge 0x409366 (signed)
            // [ebp-0x10] RECT: +0x0 left [ebp-0x10], +0x4 top [ebp-0xc], +0x8 right [ebp-0x8], +0xc bottom [ebp-0x4]
            const var_10 = zeroInit({}, 'W32_RECT');      // stack-local SDK struct (§12d)
            var_10.field_0x0 = 0;                         // 0x4092f3..0x4092f5: xor ecx, ecx; mov [ebp-0x10], ecx
            const esi = (ebx - 0x476990) >>> 3;           // 0x4092f8..0x409300: esi = ebx - 0x476990; shr esi, 0x3
            // 0x409303..0x40930e: edx = esi; imul edx, edx, 0x2a; add edx, 0xd2; mov [ebp-0xc], edx
            var_10.field_0x4 = (Math.imul(esi, 0x2a) + 0xd2) | 0;
            var_10.field_0x8 = 0x11b;                     // 0x409311: mov dword [ebp-0x8], 0x11b
            var_10.field_0xc = (var_10.field_0x4 + 0x2a) | 0;  // 0x409318..0x40931e: edx = [ebp-0xc] + 0x2a; mov [ebp-0x4], edx
            // 0x409321..0x40933d: push 0x11; push &rect; push dword [this+0x4]; push dword [8*esi + 0x47698c];
            //                     push dword [0x4769b4]; push edi; call [[edi]+0x1c] (BltFast; result unused)
            edi.bltFast(ro_i32(0x4769b4), ro_i32(0x47698c + Math.imul(esi, 8)), this.buttonSurface, var_10, 0x11);
            G.data_477994.playSound(0, 0);              // 0x409340..0x40934a: push 0; push 0; ecx = [0x477994]; call sub_41d670
            Sleep(0xfa);                                  // 0x40934f..0x409354: push 0xfa; call [0x401f14] Sleep
            return (esi + 1) | 0;                         // 0x40935a: lea eax, [esi+0x1]
          }
        }
        ebx = ebx + 8;                                    // 0x409366: add ebx, 0x8
      } while (ult(ebx, 0x4769b8));                       // 0x409369..0x40936f: cmp ebx, 0x4769b8; jb 0x4092e5 (unsigned)
      return 0;                                           // 0x409375: xor eax, eax
    }

    // Port of sub_409380 — PseudoC-result/sub_409380.c; ghidra fcn.00409380.c; disasm 0x409380
    // Hover. __thiscall: ecx = this (spilled [ebp-0x4] @0x409387), two stack slots s0 = x, s1 = y (each read as a
    // word and zero-extended with movzx; signed compares against the int32 table; ret 8 @0x4093f4).
    // The `push eax` @0x409383 only reserves [ebp-0x4]. Sets +0xc to the last matching button index (no early exit),
    // else -1; plays sound 9 when it changes to a button. Returns this.
    /** Sets the hovered menu button from the point, playing a sound when it changes. */
    handleMouseMove(x: any, y: any): any {
      const di = lo16u(y);                               // 0x40938a: mov di, word [ebp+0xc]
      let esi: any = -1;                                       // 0x40938e: mov esi, 0xffffffff
      const ecx = lo16u(x);                              // 0x409393: movzx ecx, word [ebp+0x8]
      // 0x409397..0x4093a5: cmp ecx, [0x4769b4]; jle 0x4093ca; cmp ecx, [0x4769b8]; jge 0x4093ca (signed)
      if (ecx > ro_i32(0x4769b4) && ecx < ro_i32(0x4769b8)) {
        let edx: any = 0;                                      // 0x4093a7: xor edx, edx
        const eax = di;                                   // 0x4093a9: movzx eax, di
        let ebx: any = 0x476990;                               // 0x4093ac: mov ebx, 0x476990 (+4 dword of button entry 0)
        do {
          // 0x4093b1..0x4093b6: ecx = [ebx-0x4]; cmp ecx, eax; jge 0x4093c1 (signed)
          // 0x4093b8..0x4093bd: movzx ecx, di; cmp ecx, [ebx]; jge 0x4093c1 (signed)
          if (ro_i32(ebx - 0x4) < eax && di < ro_i32(ebx)) {
            esi = edx;                                    // 0x4093bf: mov esi, edx
          }
          ebx = ebx + 8;                                  // 0x4093c1: add ebx, 0x8
          edx = (edx + 1) | 0;                            // 0x4093c4: inc edx
        } while (ult(edx, 5));                            // 0x4093c5..0x4093c8: cmp edx, 0x5; jb 0x4093b1 (unsigned)
      }
      // 0x4093ca..0x4093cd: cmp esi, -0x1; je 0x4093e8
      // 0x4093cf..0x4093d7: eax = [this+0xc]; cmp eax, esi; je 0x4093e8
      if (esi !== -1 && this.hoveredButton !== esi) {
        G.data_477994.playSound(9, 0);                  // 0x4093d9..0x4093e3: push 0; push 9; ecx = [0x477994]; call sub_41d670
      }
      this.hoveredButton = esi;                              // 0x4093e8..0x4093eb: eax = [ebp-0x4]; mov [eax+0xc], esi
      return this;                                       // 0x4093ee..0x4093f4: eax = this
    }

    // Port of sub_4093f7 — PseudoC-result/sub_4093f7.c; ghidra fcn.004093f7.c; disasm 0x4093f7
    // Restore surfaces. __thiscall: ecx = this (@0x4093fc), plain `ret` (0x409427). No NULL checks on the surfaces.
    /** Restores both DirectDraw surfaces and reloads the bitmaps when both succeed. */
    restoreSurfaces(): any {
      let ecx: any = this.backgroundSurface;                            // 0x4093fe: mov ecx, [ebx]
      // 0x409400..0x409403: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::IsLost)
      let esi: any = ecx.restore();                    // 0x409406: mov esi, eax
      if (esi === 0) {                                    // 0x409408..0x40940a: test esi, esi; jne 0x409422
        ecx = this.buttonSurface;                              // 0x40940c: mov ecx, [ebx+0x4]
        esi = ecx.restore();                      // 0x40940f..0x409415: push ecx; call [[ecx]+0x6c]; mov esi, eax
        if (esi === 0) {                                  // 0x409417..0x409419: test esi, esi; jne 0x409422
          this.loadSurfaces();                                // 0x40941b..0x40941d: mov ecx, ebx; call sub_408f86
        }
      }
      return esi;                                         // 0x409422: mov eax, esi
    }
}

