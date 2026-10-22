// CLicenceScreen.js — CLicenceScreen (no vtable, 0x228 bytes; ctor sub_45c600), batch B_45c600.
// Layout: docs/specs/structs/_layouts.json "CLicenceScreen"; spec UIObjectsBig.md §CLicenceScreen (lines 776-833).
// Strict port of: sub_45c600, sub_45c8b1, sub_45c920, sub_45c946, sub_45cab2, sub_45cd91, sub_45cfb0, sub_45d020.
//
// Representations used in this file:
//  - +0x14 is an Int32 array of 7 (licenceNumbers (+0x14)[i] = C `*(this+0x14+4*i)`); +0x30 is a JS Array of 7 nested CTextWidget
//    objects (stride 0x48, zeroInit'ed by the allocation site, X2). `lea ecx,[this+0x30+0x48*i]` → `this.numberInputs (+0x30)[i]`.
//    The original walks both arrays with loop-carried pointers (UIObjectsBig.md "Loop-carried pointers"); the port
//    walks them with the element index i and cites the pointer arithmetic.
//  - DirectDraw COM objects are host objects called through obj.vtable[off](obj, ...). IDirectDrawSurface
//    slots (DirectX 5 SDK order): +0x8 Release, +0x1c BltFast, +0x44 GetDC, +0x68 ReleaseDC, +0x6c Restore,
//    +0x7c SetPalette. IDirectDrawPalette: +0x8 Release, +0x10 GetEntries.
//  - APP = G.data_477994 (mutable global ptr, _globals.md 0x477994); string table = G.data_4a0cc0 (_globals.md
//    0x4a0cc0). The word flag 0x476970 is the low half of the int32 property G.data_476970 (_globals.md 0x476970).
//  - Image strings (_globals.md lines 1995-2003): 0x48e24c "", 0x48e24e "Pics\Licence.bmp", 0x48e25f
//    "Pics\LicencB.bmp", 0x48e270 "Couldn't load surface Pics\Licence.bmp", 0x48e297 "Couldn't load surface
//    Pics\LicencB.bmp", 0x48e2be "%ld", 0x48e2c2 "LCData.bin", 0x48e2cd "w", 0x48e2cf "%ld %ld %ld %ld %ld %ld %ld\n".
//  - Win32 imports are host shims named after the import: IAT 0x401f50 CreatePalette, 0x401f54
//    GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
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


    // Original: sub_45c600 at 0x45c600
    // ctor. __fastcall: ecx = this (@0x45c609), plain `ret` (0x45c8b0). Builds the 7 CTextWidget input fields (vector
    // ctor), clears the surfaces/palette/hover/valid flag and the 7 licence numbers, places each field at x 0x194 with
    // y 0xb6 + 0x2c*i, links them into a ring 0→1→…→6→0, focuses element 0. Returns this (0x45c8a8).
    /** Constructor: builds the 7 licence input fields in a focus ring and clears state. */
    initLicenceScreen(): any {
      // CTextWidget ctor
      //                     push ecx; call sub_46b8e8 (__vec_ctor). Cleaned by add esp, 0x14 @0x45c647.
      crtVecCtor(this.numberInputs, 0x48, 7, 0x4060a1, 0);
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.isLicenceValid = 0;
      //                     loop: mov dword [esi], 0x0; add esi, 0x4; cmp edi, esi; ja loop (unsigned: esi < this+0x30)
      let i: any = 0;
      do {
        this.licenceNumbers[i] = 0;
        i = i + 1;
      } while (i < 7);
      // [ebp-0x30]..[ebp-0x1d]: char buffer, 0x14 bytes (next local is [ebp-0x1c])
      const emptyText = new Int8Array(0x14);
      //                     its 2 slots are popped by add esp, 0x8 @0x45c8a5
      sprintf(emptyText, 0x48e24c);
      // Element 0 (+0x30)
      const input0 = this.numberInputs[0];
      input0.initLayout(0xb, 0x194, 0xb6, 0xb4, 2, 0x18);
      input0.setText(emptyText);
      input0.setFocused(1);
      const input1 = this.numberInputs[1];
      input0.setNextWidget(input1);
      const input6 = this.numberInputs[6];
      input0.setPrevWidget(input6);
      // Element 1 (+0x78)
      input1.initLayout(0xb, 0x194, 0xe2, 0xb4, 2, 0x18);
      input1.setText(emptyText);
      input1.setFocused(0);
      const input2 = this.numberInputs[2];
      input1.setNextWidget(input2);
      input1.setPrevWidget(input0);
      // Element 2 (+0xc0)
      input2.initLayout(0xb, 0x194, 0x10e, 0xb4, 2, 0x18);
      input2.setText(emptyText);
      input2.setFocused(0);
      const input3 = this.numberInputs[3];
      input2.setNextWidget(input3);
      input2.setPrevWidget(input1);
      // Element 3 (+0x108)
      input3.initLayout(0xb, 0x194, 0x13a, 0xb4, 2, 0x18);
      input3.setText(emptyText);
      input3.setFocused(0);
      const input4 = this.numberInputs[4];
      input3.setNextWidget(input4);
      input3.setPrevWidget(input2);
      // Element 4 (+0x150)
      input4.initLayout(0xb, 0x194, 0x166, 0xb4, 2, 0x18);
      input4.setText(emptyText);
      input4.setFocused(0);
      const input5 = this.numberInputs[5];
      input4.setNextWidget(input5);
      input4.setPrevWidget(input3);
      // Element 5 (+0x198)
      input5.initLayout(0xb, 0x194, 0x192, 0xb4, 2, 0x18);
      input5.setText(emptyText);
      input5.setFocused(0);
      input5.setNextWidget(input6);
      input5.setPrevWidget(input4);
      // Element 6 (+0x1e0)
      input6.initLayout(0xb, 0x194, 0x1be, 0xb4, 2, 0x18);
      input6.setText(emptyText);
      input6.setFocused(0);
      input6.setNextWidget(input0);
      input6.setPrevWidget(input5);
      G.data_477994.setFocusedWidget(input0);
      // pops the sprintf arguments
      return this;
    }

    // Original: sub_45c920 at 0x45c920
    // __thiscall: ecx = this (spilled @0x45c924), one stack slot s0 (ret 4 @0x45c943), never read.
    // The `push eax` @0x45c923 only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the licence screen surfaces; returns 1 on success, 0 on failure. */
    setupLicenceScreen(unused1: any): any {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurfaces();
      // inc eax → 0 if eax == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_45c946 at 0x45c946
    // Loader. __thiscall: ecx = this (@0x45c94e), plain `ret` (0x45c9bd/0x45ca63/0x45ca8a/0x45cab1).
    // If a palette is held (+0x8; never set, UIObjectsBig.md "dead branch"), sets it on the primary surface and reads its
    // entries into a LOGPALETTE to build/delete a GDI palette. Then loads Pics\Licence.bmp into +0x0 and
    // Pics\LicencB.bmp into +0x4 and sets the buttons' colour key to -1. Returns 1, or 0 on failure.
    /** Loads Licence.bmp and LicencB.bmp surfaces (and palette); returns 1 or 0. */
    loadSurfaces(): any {
      const dib1 = new CDib();                // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      dib1.initDib();                                 // CDib ctor
      const dib2 = new CDib();                // [ebp-0x14] stack CDib (decision X2 for stack-local structs)
      dib2.initDib();                                 // CDib ctor
      const primary = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primary.setPalette(curPal);
        // mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes; UIObjectsBig.md
        // "The 0x408-byte allocations", site 0x45c998). The 4 bytes past palPalEntry[255] have no SDK field and are not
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
      // "Pics\Licence.bmp", _globals.md line 1996
      // 4 slots pushed, passed literally per _abi.json s0..s3
      let surf: any = ddLoadBitmap(directDraw, 0x48e24e, 0, 0);
      this.backgroundSurface = surf;
      if (surf === 0) {
        // "Couldn't load surface Pics\Licence.bmp", _globals.md line 1998
        appendErrorLog(0x48e270, 0);
        dib2.destructDib();                               // CDib dtor
        dib1.destructDib();                               // CDib dtor
        // pops the sub_437280 arguments
        return 0;
      }
      // "Pics\LicencB.bmp", _globals.md line 1997
      // 4 slots pushed, as above
      surf = ddLoadBitmap(directDraw, 0x48e25f, 0, 0);
      this.buttonSurface = surf;
      if (surf === 0) {
        // "Couldn't load surface Pics\LicencB.bmp", _globals.md line 1999
        appendErrorLog(0x48e297, 0);
        dib2.destructDib();                               // CDib dtor
        dib1.destructDib();                               // CDib dtor
        // pops the sub_437280 arguments
        return 0;
      }
      ddSetColorKey(surf, -1);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      // pops the sub_407ce7 arguments
      return 1;
    }

    // Original: sub_45cab2 at 0x45cab2
    // Draw. __thiscall: ecx = this (spilled to [ebp-0x4c] @0x45cabb), plain `ret` (0x45ccfb, the only exit). Blits the
    // background; for each of the 7 fields parses its text with atol into +0x14[i], re-formats it with "%ld" and writes
    // the result back into the field when it differs (unless both the number is 0 and the text is empty), and draws the
    // field. Then recomputes the licence-valid flag +0x10 from the checksum, blits the accept button (if valid) and the
    // hovered button, and draws string-table text 0xa/0 inside a GetDC/ReleaseDC pair. Returns whatever eax holds at
    // 0x45ccf5 (tracked in `eax` below; the only caller ignores it).
    /** Draws background and fields, parses licence numbers and updates the valid flag. */
    drawLicenceScreen(): any {
      const backBuffer = G.data_477994.getBackBuffer();
      let res: any = 0;
      // [ebp-0x48] RECT: +0x0 left [ebp-0x48], +0x4 top [ebp-0x44], +0x8 right [ebp-0x40], +0xc bottom [ebp-0x3c]
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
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
      let hr: any;
      for (;;) {
        hr = backBuffer.bltFast(0, 0, this.backgroundSurface, srcRect, 0);
        if (hr === 0) break;
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();
          if (hr !== 0) break;                           // else fall to 0x45cb35
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      //                     this+0x14 (number pointer); [ebp-0x8] = this+0x228 (end of the widget array).
      //                     Element i: ebx = this+0x30+0x48*i → numberInputs (+0x30)[i]; esi = this+0x14+4*i → licenceNumbers (+0x14)[i].
      // [ebp-0x34]..[ebp-0x21]: char buffer, 0x14 bytes (next local is [ebp-0x20])
      const numText = new Int8Array(0x14);
      let i: any = 0;
      do {
        // = ebx, the same widget
        const input = this.numberInputs[i];
        const n = atol(input.getText());
        this.licenceNumbers[i] = n | 0;
        //                     add esp, 0x10 @0x45cb8d (pops the atol argument and the 3 sprintf slots)
        sprintf(numText, 0x48e2be, n);
        //                     add esp, 0x8 @0x45cba1
        const r = strcmp(numText, this.numberInputs[i].getText());
        if (r !== 0) {
          if (this.licenceNumbers[i] !== 0 || cbyte(this.numberInputs[i].getText(), 0) !== 0) {
            input.setText(numText);
          }
        }
        const w = this.numberInputs[i];
        w.draw();                                 // CTextWidget slot 0
        //                     (unsigned: loops while this+0x30+0x48*(i+1) < this+0x228, i.e. i+1 < 7). ecx stays 4.
        i = i + 1;
      } while (i < 7);
      res = this;
      const first = this.licenceNumbers[0];
      let valid: any = false;
      if (first > 0x3e7 && !(first < 0x9c4)) {
        let checksum: any = 0;
        let k: any = 1;
        // = 4, left by the loop above
        let off: any = 4;
        do {
          const sgn = k >> 31;
          const odd = (sgn + ((k ^ sgn) & 1)) | 0;
          const v = this.licenceNumbers[off >> 2];          // [esi + [ebp-0x14]] = *(this+0x14+esi)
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
      } else if (hovered === 1) {                             // else jmp 0x45ccae
        srcRect.field_0x0 = 0;
        srcRect.field_0x4 = 0x54;
        srcRect.field_0x8 = 0xc6;
        srcRect.field_0xc = 0x7e;
        res = backBuffer.bltFast(0x1f6, 0x217, res.field_0x4, srcRect, 0x11);
      }
      const hdcRef = localRef(0);                         // [ebp-0x20] HDC out-param (written by GetDC before any read)
      res = backBuffer.getDC(hdcRef);
      if (res === 0) {
        // Stack sharing: 0x45ccbc..0x45ccd1 push 2; push 0x67; push 0x30c; push 0x244; push 0x190; push 0; push 0xa.
        // sub_467000 (ret 8) pops only 0xa and 0; the remaining 0x190, 0x244, 0x30c, 0x67, 2 become slots s2..s6 of sub_41a648.
        const str = G.data_4a0cc0.getString(0xa, 0);
        // not read: _abi.json has no ecx
        drawShadowedTextAligned(hdcRef.get(), str, 0x190, 0x244, 0x30c, 0x67, 2);
        // sub_41a648 returns none (eax stale); eax is overwritten by ReleaseDC below.
        res = backBuffer.releaseDC(hdcRef.get());
      }
      return res;                                         // eax as left by the last call on the path
    }

    // Original: sub_45c8b1 at 0x45c8b1
    // Cleanup ("dtor"). __thiscall: ecx = this (@0x45c8b6), plain `ret` (0x45c918). Releases both surfaces and the
    // palette (detaching it from the primary surface first), then destroys the 7 embedded widgets via sub_45d060.
    /** Releases both surfaces and the palette, then destroys the seven input widgets. */
    destroyLicenceScreen(): any {
      const primary = G.data_477994.getPrimarySurface();
      let surf: any = this.backgroundSurface;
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
      return; // eax not set: original returns caller's stale eax (sub_45d060 returns none, _abi.json)
    }

    // Original: sub_45cd91 at 0x45cd91
    // Click. __thiscall: ecx = this (@0x45cd9a), two stack slots s0 = x, s1 = y (each read as a word @0x45cdae /
    // 0x45cdb2 / 0x45cdcc / 0x45cdea / 0x45cdfe; button tests are unsigned 16-bit jbe/jae/jb; ret 8).
    // A click on one of the 7 fields moves the focus to it (returns 0). Otherwise, inside y∈(0x217,0x241): button 0
    // (x∈(0x66,0x12c), only when +0x10 is set) writes the 7 numbers to "LCData.bin" and returns 1 (0 if fopen fails);
    // button 1 (x∈(0x1f6,0x2bc)) sets the word flag 0x476970 to 1 and returns 2. Anything else returns 0.
    /** Focuses a clicked field, or handles OK (writes LCData.bin, returns 1) and Cancel (returns 2). */
    handleClick(x: any, y: any): any {
      const primary = G.data_477994.getPrimarySurface();
      let edi: any = lo16u(y);
      const mx = lo16u(x);
      //                     Element i: ebx = this+0x30+0x48*i → numberInputs (+0x30)[i].
      let i: any = 0;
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

        //                     (unsigned: loops while this+0x30+0x48*(i+1) < this+0x228, i.e. i+1 < 7)
        i = i + 1;
      } while (i < 7);
      let coord: any = lo16u(y);
      if (coord <= 0x217) {
        return 0;
      }
      if (coord >= 0x241) {
        return 0;
      }
      if (this.isLicenceValid !== 0) {
        coord = lo16u(x);
        if (coord > 0x66 && coord < 0x12c) {
          G.data_477994.playSound(0, 0);
          // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
          const srcRect = zeroInit({}, 'W32_RECT');        // stack-local SDK struct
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
          //                     call sub_46950c (fprintf) — 9 slots pushed
          fprintf(file, 0x48e2cf, this.licenceNumbers[0], this.licenceNumbers[1], this.licenceNumbers[2], this.licenceNumbers[3],
            this.licenceNumbers[4], this.licenceNumbers[5], this.licenceNumbers[6]);
          fclose(file);
          Sleep(0xfa);
          // pops the 9 fprintf and 1 fclose slots
          return 1;
        }
      }
      coord = lo16u(x);
      if (coord <= 0x1f6) {
        return 0;
      }
      if (coord >= 0x2bc) {
        return 0;
      }
      G.data_476970 = setLo16(G.data_476970, 1);          // lo16 of G.data_476970
      G.data_477994.playSound(0, 0);
      // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
      const srcRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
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
    // Mouse move. __thiscall: ecx = this (@0x45cfb5), two stack slots s0 = x, s1 = y (each read as a word @0x45cfb7 /
    // 0x45cfc0; compares are unsigned 16-bit jbe/jae; ret 8). Hit-tests the two buttons inside y∈(0x217,0x241): button 0
    // x∈(0x66,0x12c) only when +0x10 is set, button 1 x∈(0x1f6,0x2bc) (tested after button 0, so it wins). Plays sound 9
    // when the hovered button changes to another button and stores the result (-1 none) in +0xc.
    /** Tracks the hovered button in +0xc and plays a sound when it changes. */
    handleMouseMove(x: any, y: any): any {
      const mx = lo16u(x);
      let hover: any = -1;
      const my = lo16u(y);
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
      return; // eax not set: original returns caller's stale eax (_abi.json returns none)
    }

    // Original: sub_45d020 at 0x45d020
    // Restore. __thiscall: ecx = this (@0x45d025), plain `ret` (0x45d050). Calls Restore (IDirectDrawSurface slot 0x6c)
    // on both surfaces; when both succeed (return 0) it reloads the bitmaps via sub_45c946 (result discarded).
    // Returns the last Restore result (esi).
    /** Restores both lost DirectDraw surfaces and reloads their bitmaps on success. */
    restoreSurfaces(): any {
      let surf: any = this.backgroundSurface;
      let hr: any = surf.restore();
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

