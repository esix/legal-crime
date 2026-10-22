// C407300 "CCredits" — no vtable, size 0x18 (UIObjectsSmall.md §10; _layouts.json "C407300").
// Fields: +0x0 ptr surface (Pics\Credit.bmp), +0x4 ptr surface (Pics\CreditBu.bmp), +0x8 ptr palette
// (no non-zero writer), +0xc int32 hovered button, +0x10 int32 (-10, never read), +0x14 int32 (0, never read).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)` (§5), as in free_402000.js.
// Win32 imports are host shims named after the import (§8): IAT 0x401f50 CreatePalette, 0x401f54
// GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { fieldPtr, lo16u, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C407300 has no vtable; its member functions are methods of this class (create one with new C407300()).
export class C407300 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_407300 — PseudoC-result/sub_407300.c; ghidra fcn.00407300.c; disasm 0x407300
    // ctor. __thiscall/fastcall: ecx = this (@0x407304), plain `ret` (0x407396). Returns this.
    // Also fills six entries of the string-pointer list G.data_476744 (char*[32], _globals.md 0x476744) from
    // string-table section 3.
    /** Clears fields and fills six credits string pointers from string-table section 3. */
    initCreditsScreen(): any {
      this.backgroundSurface = 0;                                  // 0x407306..0x407308: xor eax, eax; mov [ebx], eax
      this.buttonSurface = 0;                                  // 0x40730a: mov [ebx+0x4], eax
      this.palette = 0;                                  // 0x40730d: mov [ebx+0x8], eax
      this.hoveredButton = -1;                                 // 0x407310: mov dword [ebx+0xc], 0xffffffff
      this.unknown10 = -10;                               // 0x407317: mov dword [ebx+0x10], 0xfffffff6
      this.unknown14 = 0;                                 // 0x40731e: mov [ebx+0x14], eax
      // 0x407321..0x40732e: push eax(0); push 3; ecx = 0x4a0cc0; call sub_467000; mov [0x476744], eax (element 0)
      G.data_476744[0] = G.data_4a0cc0.getString(3, 0);
      // 0x407333..0x407341: push 1; push 3; ecx = 0x4a0cc0; call sub_467000; mov [0x476758], eax
      // (element (0x476758 - 0x476744) / 4 = 5)
      G.data_476744[5] = G.data_4a0cc0.getString(3, 1);
      // 0x407346..0x407354: push 2; push 3; call sub_467000; mov [0x476774], eax (element 0x30/4 = 12)
      G.data_476744[12] = G.data_4a0cc0.getString(3, 2);
      // 0x407359..0x407367: push 3; push 3; call sub_467000; mov [0x476788], eax (element 0x44/4 = 17)
      G.data_476744[17] = G.data_4a0cc0.getString(3, 3);
      // 0x40736c..0x40737a: push 4; push 3; call sub_467000; mov [0x47679c], eax (element 0x58/4 = 22)
      G.data_476744[22] = G.data_4a0cc0.getString(3, 4);
      // 0x40737f..0x40738d: push 5; push 3; call sub_467000; mov [0x4767b8], eax (element 0x74/4 = 29)
      G.data_476744[29] = G.data_4a0cc0.getString(3, 5);
      return this;                                         // 0x407392: mov eax, ebx
    }

    // Port of sub_407397 — PseudoC-result/sub_407397.c; ghidra fcn.00407397.c; disasm 0x407397
    // Cleanup. __thiscall: ecx = this (@0x40739c), plain `ret` (0x4073f6). Releases both surfaces and the palette
    // (detaching it from the primary surface first). Returns the last eax (see return comment).
    /** Releases the credits and button surfaces and the palette. */
    releaseSurfaces(): any {
      // 0x40739e..0x4073a9: ecx = [0x477994]; call sub_407800; mov esi, eax (primary surface)
      let eax: any = G.data_477994.getPrimarySurface();
      const esi = eax;
      let ecx: any = this.backgroundSurface;                            // 0x4073ab: mov ecx, [ebx]
      if (ecx !== 0) {                                    // 0x4073ad..0x4073af: test ecx, ecx; je 0x4073bd
        eax = ecx.release();                       // 0x4073b1..0x4073b4: push ecx; call [[ecx]+0x8] (Release)
        this.backgroundSurface = 0;                                // 0x4073b7: mov dword [ebx], 0x0
      }
      ecx = this.buttonSurface;                                // 0x4073bd: mov ecx, [ebx+0x4]
      if (ecx !== 0) {                                    // 0x4073c0..0x4073c2: test ecx, ecx; je 0x4073d1
        eax = ecx.release();                       // 0x4073c4..0x4073c7: push ecx; call [[ecx]+0x8] (Release)
        this.buttonSurface = 0;                                // 0x4073ca: mov dword [ebx+0x4], 0x0
      }
      if (this.palette !== 0) {                          // 0x4073d1..0x4073d5: cmp dword [ebx+0x8], 0x0; je 0x4073f3
        if (esi !== 0) {                                  // 0x4073d7..0x4073d9: test esi, esi; je 0x4073e3
          esi.setPalette(0);                       // 0x4073db..0x4073e0: push 0; push esi; call [[esi]+0x7c] (SetPalette)
        }
        eax = this.palette;                              // 0x4073e3: mov eax, [ebx+0x8]
        eax = eax.release();                       // 0x4073e6..0x4073e9: push eax; call [[eax]+0x8] (Release)
        this.palette = 0;                                // 0x4073ec: mov dword [ebx+0x8], 0x0
      }
      return eax;                                         // 0x4073f3..0x4073f6: eax = last Release result, or sub_407800 result
    }

    // Port of sub_4073f7 — PseudoC-result/sub_4073f7.c; ghidra fcn.004073f7.c; disasm 0x4073f7
    // __thiscall: ecx = this (spilled @0x4073fb), one stack slot s0 (ret 4 @0x40741a), never read.
    // The `push eax` @0x4073fa only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the credits bitmaps; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: any): any {
      G.data_477994.getPrimarySurface();                          // 0x4073fe..0x407404: ecx = [0x477994]; call sub_407800 (result unused)
      const eax = this.loadSurfaces();                      // 0x407409..0x40740c: ecx = [ebp-0x4]; call sub_407420
      // 0x407411..0x407416: cmp eax, 0x1; sbb eax, eax; inc eax → 0 if eax == 0, else 1
      return ult(eax, 1) ? 0 : 1;
    }

    // Port of sub_407420 — PseudoC-result/sub_407420.c; ghidra fcn.00407420.c; disasm 0x407420
    // Load surfaces. __thiscall: ecx = this (@0x407428), plain `ret` (0x407497/0x40754b/0x407572).
    // If a palette is held (+0x8), sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads Pics\Credit.bmp into +0x0 and
    // Pics\CreditBu.bmp into +0x4 and sets the buttons' colour key from pixel (4, 3). Returns 1, or 0 on failure.
    /** Loads Credit.bmp and CreditBu.bmp and sets the button colour key; returns 1 or 0. */
    loadSurfaces(): any {
      const var_1c = new CDib();                // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      var_1c.initDib();                                 // 0x40742a..0x40742d: lea ecx, [ebp-0x1c]; call sub_407d50 (CDib ctor)
      const var_14 = new CDib();                // [ebp-0x14] stack CDib (decision X2 for stack-local structs)
      var_14.initDib();                                 // 0x407432..0x407435: lea ecx, [ebp-0x14]; call sub_407d50 (CDib ctor)
      const var_c = G.data_477994.getPrimarySurface();            // 0x40743a..0x407445: ecx = [0x477994]; call sub_407800; mov [ebp-0xc], eax
      const var_4 = G.data_477994.getDirectDraw();            // 0x407448..0x407453: ecx = [0x477994]; call sub_407820; mov [ebp-0x4], eax
      const eax = this.palette;                          // 0x407456: mov eax, [ebx+0x8]
      if (eax !== 0) {                                    // 0x407459..0x40745b: test eax, eax; je 0x4074e3
        var_c.setPalette(eax);                   // 0x407461..0x40746a: push eax; push [ebp-0xc]; call [[ecx]+0x7c] (SetPalette)
        // 0x40746d..0x40747a: push 0x408; call sub_46a378 (operator new); add esp, 4; mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes). The 4 bytes
        // past palPalEntry[255] have no SDK field and are not represented. The heap contents are uninitialised in the
        // original; zeroInit gives 0, and every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
        const esi = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (esi === 0) {                                  // 0x40747c..0x40747e: test esi, esi; jne 0x407498
          var_14.destructDib();                             // 0x407480..0x407483: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
          var_1c.destructDib();                             // 0x407488..0x40748b: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
          return 0;                                       // 0x407490: xor eax, eax
        }
        esi.field_0x0 = 0x300;                            // 0x407498: mov word [esi], 0x300 (palVersion)
        esi.field_0x2 = 0x100;                            // 0x40749d: mov word [esi+0x2], 0x100 (palNumEntries)
        const ecx_9 = this.palette;                      // 0x4074b0: mov ecx, [ebx+0x8]
        // 0x4074a3..0x4074b6: lea ecx, [esi+0x4]; push ecx; push 0x100; push 0; push 0; push pal; call [[pal]+0x10] (GetEntries)
        // &esi->palPalEntry is an interior pointer into the struct (§12b fieldPtr).
        ecx_9.getEntries(0, 0, 0x100, fieldPtr(esi, 0x4));
        const var_8 = CreatePalette(esi);                 // 0x4074b9..0x4074c0: push esi; call [0x401f50] CreatePalette; mov [ebp-0x8], eax
        crtOperatorDelete(esi);                                  // 0x4074c3..0x4074c4: push esi; call sub_46af0c (operator delete)
        GetNearestPaletteIndex(var_8, 0x24a374f);         // 0x4074c9..0x4074d1: push 0x24a374f; push [ebp-0x8]; call [0x401f54] (result unused)
        DeleteObject(var_8);                              // 0x4074d7..0x4074da: push [ebp-0x8]; call [0x401f5c] DeleteObject
        // 0x4074e0: add esp, 0x4 (pops the sub_46af0c argument)
      }
      // 0x4074e3..0x4074f4: push 0; push 0; push 0x476844 ("Pics\Credit.bmp", _globals.md); push [ebp-0x4];
      //                     call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (sub_407830 reads only [ebp+0x8] and [ebp+0xc]); all pushed values are passed
      // literally (_abi.json sub_407830 params s0..s3, §7a).
      let eax_6: any = ddLoadBitmap(var_4, 0x476844, 0, 0);
      this.backgroundSurface = eax_6;                              // 0x4074f7: mov [ebx], eax
      if (eax_6 !== 0) {                                  // 0x4074f9..0x4074fb: test eax, eax; je 0x40754c
        // 0x4074fd..0x40750e: push 0; push 0; push 0x476854 ("Pics\CreditBu.bmp", _globals.md); push [ebp-0x4];
        //                     call sub_407830; add esp, 0x10 (4 slots pushed, as above)
        eax_6 = ddLoadBitmap(var_4, 0x476854, 0, 0);
        this.buttonSurface = eax_6;                            // 0x407511: mov [ebx+0x4], eax
        if (eax_6 !== 0) {                                // 0x407514..0x407516: test eax, eax; je 0x40754c
          // 0x407518..0x407522: push 3; push 4; push eax; call sub_407d14; add esp, 0xc
          const eax_8 = getSurfacePixel(eax_6, 4, 3);
          // 0x407525..0x407529: push eax; push dword [ebx+0x4]; call sub_407ce7
          ddSetColorKey(this.buttonSurface, eax_8);
          var_14.destructDib();                             // 0x40752e..0x407531: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
          var_1c.destructDib();                             // 0x407536..0x407539: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
          // 0x40753e: add esp, 0x8 (pops the sub_407ce7 arguments)
          return 1;                                       // 0x407541: mov eax, 0x1
        }
      }
      // 0x40754c..0x407553: push 0; push 0x476866 ("Couldn't load surface", _globals.md); call sub_437280
      appendErrorLog(0x476866, 0);
      var_14.destructDib();                                 // 0x407558..0x40755b: lea ecx, [ebp-0x14]; call sub_407d73 (CDib dtor)
      var_1c.destructDib();                                 // 0x407560..0x407563: lea ecx, [ebp-0x1c]; call sub_407d73 (CDib dtor)
      // 0x407568: add esp, 0x8
      return 0;                                           // 0x40756b: xor eax, eax
    }

    // Port of sub_407573 — PseudoC-result/sub_407573.c; ghidra fcn.00407573.c; disasm 0x407573
    // Draw. __thiscall: ecx = this (spilled [ebp-0x18] @0x40757c), plain `ret` (0x4076a8).
    // Blits the full Credit.bmp, the button (when not hovered: +0xc == 0) and two text strips of Credit.bmp.
    /** Blits the credits background, the button when hovered, and two credit text strips. */
    drawScreen(): any {
      // 0x40757f..0x40758a: ecx = [0x477994]; call sub_41ab62; mov [ebp-0x4], eax (back-buffer surface)
      const var_4 = G.data_477994.getBackBuffer();
      // [ebp-0x14] RECT: +0x0 left [ebp-0x14], +0x4 top [ebp-0x10], +0x8 right [ebp-0xc], +0xc bottom [ebp-0x8]
      const var_14 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_14.field_0x0 = 0;                               // 0x40758d..0x40758f: xor ecx, ecx; mov [ebp-0x14], ecx
      var_14.field_0x4 = 0;                               // 0x407592: mov [ebp-0x10], ecx
      var_14.field_0x8 = 0x320;                           // 0x407595: mov dword [ebp-0xc], 0x320
      var_14.field_0xc = 0x258;                           // 0x40759c: mov dword [ebp-0x8], 0x258
      if (var_4 === 0) {                                  // 0x4075a3..0x4075a5: test eax, eax; je 0x4076a2
        return var_4;                                     // 0x4076a2: eax = sub_41ab62 result (0)
      }
      // 0x4075ab: mov eax, [ebp-0x18]
      if (this.backgroundSurface === 0) {                       // 0x4075ae..0x4075b0: cmp dword [eax], ecx(0); je 0x4076a2
        return this;                                    // 0x4076a2: eax = this
      }
      if (this.buttonSurface === 0) {                       // 0x4075b6..0x4075b9: cmp dword [eax+0x4], ecx(0); je 0x4076a2
        return this;                                    // 0x4076a2: eax = this
      }
      let ebx: any;
      for (;;) {
        // 0x4075bf..0x4075d6: push 0; push &rect; push dword [this]; push 0; push 0; push [ebp-0x4];
        //                     call [[ebp-0x4]+0x1c] (BltFast)
        ebx = var_4.bltFast(0, 0, this.backgroundSurface, var_14, 0);   // 0x4075d9: mov ebx, eax
        if (ebx === 0) break;                             // 0x4075db..0x4075dd: test ebx, ebx; je 0x4075fa
        // 0x4075df..0x4075e5: cmp ebx, 0x887601c2 (DDERR_SURFACELOST); jne 0x4076a9
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();                             // 0x4075eb..0x4075f0: call sub_419290; mov ebx, eax
          if (ebx !== 0) break;                           // 0x4075f2..0x4075f4: test ebx, ebx; je 0x4076a9 (else fall to 0x4075fa)
        }
        // 0x4076a9..0x4076b5: cmp ebx, 0x8876021c (DDERR_WASSTILLDRAWING); je 0x4075bf; jmp 0x4075fa
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      // 0x4075fa: mov eax, [ebp-0x18]
      if (this.hoveredButton === 0) {                       // 0x4075fd..0x407601: cmp dword [eax+0xc], 0x0; jne 0x407637
        var_14.field_0x0 = 0;                             // 0x407603..0x407605: xor ecx, ecx; mov [ebp-0x14], ecx
        var_14.field_0x4 = 0;                             // 0x407608: mov [ebp-0x10], ecx
        var_14.field_0x8 = 0xc8;                          // 0x40760b: mov dword [ebp-0xc], 0xc8
        var_14.field_0xc = 0x2a;                          // 0x407612: mov dword [ebp-0x8], 0x2a
        // 0x407619..0x407634: push 0x11; push &rect; push dword [eax+0x4]; push 0x21c; push 0x12c; push [ebp-0x4];
        //                     call [[ebp-0x4]+0x1c] (BltFast; result unused)
        var_4.bltFast(0x12c, 0x21c, this.buttonSurface, var_14, 0x11);
      }
      // 0x407637
      var_14.field_0x0 = 0x64;                            // 0x407637..0x40763c: mov eax, 0x64; mov [ebp-0x14], eax
      var_14.field_0x4 = 0x159;                           // 0x40763f: mov dword [ebp-0x10], 0x159
      var_14.field_0x8 = 0x2bc;                           // 0x407646..0x40764b: mov ecx, 0x2bc; mov [ebp-0xc], ecx
      var_14.field_0xc = 0x172;                           // 0x40764e: mov dword [ebp-0x8], 0x172
      // 0x407655..0x40766e: push 0x10; push &rect; ebx = [ebp-0x18]; push dword [ebx]; push 0x159; push eax(0x64);
      //                     push [ebp-0x4]; esi = [ebp-0x4]; call [[esi]+0x1c] (BltFast; result unused)
      const esi = var_4;
      esi.bltFast(0x64, 0x159, this.backgroundSurface, var_14, 0x10);
      var_14.field_0x0 = 0x64;                            // 0x407671: mov dword [ebp-0x14], 0x64
      var_14.field_0x4 = 0x1f4;                           // 0x407678: mov dword [ebp-0x10], 0x1f4
      var_14.field_0x8 = 0x2bc;                           // 0x40767f: mov dword [ebp-0xc], 0x2bc
      var_14.field_0xc = 0x217;                           // 0x407686: mov dword [ebp-0x8], 0x217
      // 0x40768d..0x40769f: push 0x10; push &rect; push dword [ebx]; push 0x1f4; push 0x64; push esi; call [[esi]+0x1c]
      return esi.bltFast(0x64, 0x1f4, this.backgroundSurface, var_14, 0x10);   // 0x4076a2: eax = BltFast result
    }

    // Port of sub_4076c0 — PseudoC-result/sub_4076c0.c; ghidra fcn.004076c0.c; disasm 0x4076c0
    // Click. __thiscall: ecx = this (spilled [ebp-0x14] @0x4076c7), two stack slots s0 = x, s1 = y (each read as
    // `mov ax, word`; unsigned 16-bit compares jbe/jae; ret 8 @0x407752/0x40775b).
    // Inside the button box (0x12c < x < 0x1f4, 0x21c < y < 0x246): plays sound 0, blits the pressed button,
    // sleeps 250 ms and returns 1. Otherwise returns 0.
    /** If the point is on the button, plays a sound, shows it pressed and returns 1; else 0. */
    handleClick(x: any, y: any): any {
      // 0x4076ca..0x4076d5: ecx = [0x477994]; call sub_407800; mov ebx, eax (primary surface)
      const ebx = G.data_477994.getPrimarySurface();
      let ax: any = lo16u(y);                                 // 0x4076d7: mov ax, word [ebp+0xc]
      if (ax <= 0x21c) {                                  // 0x4076db..0x4076df: cmp ax, 0x21c; jbe 0x407755 (unsigned)
        return 0;                                         // 0x407755: xor eax, eax
      }
      if (ax >= 0x246) {                                  // 0x4076e1..0x4076e5: cmp ax, 0x246; jae 0x407755 (unsigned)
        return 0;
      }
      ax = lo16u(x);                                     // 0x4076e7: mov ax, word [ebp+0x8]
      if (ax <= 0x12c) {                                  // 0x4076eb..0x4076ef: cmp ax, 0x12c; jbe 0x407755 (unsigned)
        return 0;
      }
      if (ax >= 0x1f4) {                                  // 0x4076f1..0x4076f5: cmp ax, 0x1f4; jae 0x407755 (unsigned)
        return 0;
      }
      G.data_477994.playSound(0, 0);                    // 0x4076f7..0x407701: push 0; push 0; ecx = [0x477994]; call sub_41d670
      // [ebp-0x10] RECT: +0x0 left [ebp-0x10], +0x4 top [ebp-0xc], +0x8 right [ebp-0x8], +0xc bottom [ebp-0x4]
      const var_10 = zeroInit({}, 'W32_RECT');            // stack-local SDK struct (§12d)
      var_10.field_0x0 = 0;                               // 0x407706: mov dword [ebp-0x10], 0x0
      var_10.field_0x4 = 0x2a;                            // 0x40770d: mov dword [ebp-0xc], 0x2a
      var_10.field_0x8 = 0xc8;                            // 0x407714: mov dword [ebp-0x8], 0xc8
      var_10.field_0xc = 0x54;                            // 0x40771b: mov dword [ebp-0x4], 0x54
      // 0x407722..0x40773b: push 0x11; push &rect; push dword [this+0x4]; push 0x21c; push 0x12c; push ebx;
      //                     call [[ebx]+0x1c] (BltFast; result unused)
      ebx.bltFast(0x12c, 0x21c, this.buttonSurface, var_10, 0x11);
      Sleep(0xfa);                                        // 0x40773e..0x407743: push 0xfa; call [0x401f14] Sleep
      return 1;                                           // 0x407749: mov eax, 0x1
    }

    // Port of sub_407760 — PseudoC-result/sub_407760.c; ghidra fcn.00407760.c; disasm 0x407760
    // Hover. __thiscall: ecx = this (spilled [ebp-0x4] @0x407765), two stack slots s0 = x, s1 = y (each read as
    // `mov ax, word`; unsigned 16-bit compares; ret 8 @0x4077b7). The `push eax` @0x407763 only reserves [ebp-0x4].
    // Sets +0xc to 0 inside the button box, else -1; plays sound 9 when it changes to the button. Returns this.
    /** Sets the hovered-button state from the point, playing a sound when entering the button. */
    handleMouseMove(x: any, y: any): any {
      let ebx: any = -1;                                       // 0x407768: mov ebx, 0xffffffff
      let ax: any = lo16u(y);                                 // 0x40776d: mov ax, word [ebp+0xc]
      // 0x407771..0x40777b: cmp ax, 0x21c; jbe 0x40778f; cmp ax, 0x246; jae 0x40778f (unsigned)
      if (ax > 0x21c && ax < 0x246) {
        ax = lo16u(x);                                   // 0x40777d: mov ax, word [ebp+0x8]
        // 0x407781..0x40778b: cmp ax, 0x12c; jbe 0x40778f; cmp ax, 0x1f4; jae 0x40778f (unsigned)
        if (ax > 0x12c && ax < 0x1f4) {
          ebx = 0;                                        // 0x40778d: xor ebx, ebx
        }
      }
      // 0x40778f..0x407792: cmp ebx, -0x1; je 0x4077ad
      // 0x407794..0x40779c: eax = [this+0xc]; cmp eax, ebx; je 0x4077ad
      if (ebx !== -1 && this.hoveredButton !== ebx) {
        G.data_477994.playSound(9, 0);                  // 0x40779e..0x4077a8: push 0; push 9; ecx = [0x477994]; call sub_41d670
      }
      this.hoveredButton = ebx;                              // 0x4077ad..0x4077b0: eax = [ebp-0x4]; mov [eax+0xc], ebx
      return this;                                       // 0x4077b3..0x4077b7: eax = this
    }

    // Port of sub_4077c0 — PseudoC-result/sub_4077c0.c; ghidra fcn.004077c0.c; disasm 0x4077c0
    // Restore surfaces. __thiscall: ecx = this (@0x4077c5), plain `ret` (0x4077f0). No NULL checks on the surfaces.
    /** Restores both DirectDraw surfaces and reloads the bitmaps when both succeed. */
    restoreSurfaces(): any {
      let ecx: any = this.backgroundSurface;                            // 0x4077c7: mov ecx, [ebx]
      // 0x4077c9..0x4077cc: push ecx; mov ecx, [ecx]; call [ecx+0x6c] (IDirectDrawSurface::IsLost)
      let esi: any = ecx.restore();                    // 0x4077cf: mov esi, eax
      if (esi === 0) {                                    // 0x4077d1..0x4077d3: test esi, esi; jne 0x4077eb
        ecx = this.buttonSurface;                              // 0x4077d5: mov ecx, [ebx+0x4]
        esi = ecx.restore();                      // 0x4077d8..0x4077de: push ecx; call [[ecx]+0x6c]; mov esi, eax
        if (esi === 0) {                                  // 0x4077e0..0x4077e2: test esi, esi; jne 0x4077eb
          this.loadSurfaces();                                // 0x4077e4..0x4077e6: mov ecx, ebx; call sub_407420
        }
      }
      return esi;                                         // 0x4077eb: mov eax, esi
    }
}

