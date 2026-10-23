// CCreditsScreen "CCredits" — no vtable, size 0x18 (UIObjectsSmall.md §10; _layouts.json "CCreditsScreen").
// Fields: +0x0 ptr surface (Pics\Credit.bmp), +0x4 ptr surface (Pics\CreditBu.bmp), +0x8 ptr palette
// (no non-zero writer), +0xc int32 hovered button, +0x10 int32 (-10, never read), +0x14 int32 (0, never read).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`, as in free_402000.js.
// Win32 imports are host shims named after the import: IAT 0x401f50 CreatePalette, 0x401f54
// GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { fieldPtr, uint16, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey, getSurfacePixel } from "./free_402000.js";
import { restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>
import type { IDirectDraw } from "../host/comtypes.ts";

// CCreditsScreen has no vtable; its member functions are methods of this class (create one with new CCreditsScreen()).
export class CCreditsScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_407300 at 0x407300
    // ctor. __thiscall/fastcall: ecx = this (@0x407304), plain `ret` (0x407396). Returns this.
    // Also fills six entries of the string-pointer list G.data_476744 (char*[32], _globals.md 0x476744) from
    // string-table section 3.
    /** Clears fields and fills six credits string pointers from string-table section 3. */
    initCreditsScreen(): any {
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.unknown10 = -10;
      this.unknown14 = 0;
      G.data_476744[0] = G.data_4a0cc0.getString(3, 0);
      // (element (0x476758 - 0x476744) / 4 = 5)
      G.data_476744[5] = G.data_4a0cc0.getString(3, 1);
      G.data_476744[12] = G.data_4a0cc0.getString(3, 2);
      G.data_476744[17] = G.data_4a0cc0.getString(3, 3);
      G.data_476744[22] = G.data_4a0cc0.getString(3, 4);
      G.data_476744[29] = G.data_4a0cc0.getString(3, 5);
      return this;
    }

    // Original: sub_407397 at 0x407397
    // Cleanup. __thiscall: ecx = this (@0x40739c), plain `ret` (0x4073f6). Releases both surfaces and the palette
    // (detaching it from the primary surface first). Returns the last eax (see return comment).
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
    // __thiscall: ecx = this (spilled @0x4073fb), one stack slot s0 (ret 4 @0x40741a), never read.
    // The `push eax` @0x4073fa only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the credits bitmaps; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurfaces();
      // inc eax → 0 if eax == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_407420 at 0x407420
    // Load surfaces. __thiscall: ecx = this (@0x407428), plain `ret` (0x407497/0x40754b/0x407572).
    // If a palette is held (+0x8), sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads Pics\Credit.bmp into +0x0 and
    // Pics\CreditBu.bmp into +0x4 and sets the buttons' colour key from pixel (4, 3). Returns 1, or 0 on failure.
    /** Loads Credit.bmp and CreditBu.bmp and sets the button colour key; returns 1 or 0. */
    loadSurfaces() {
      const dib1 = new CDib();                // [ebp-0x1c] stack CDib (decision X2 for stack-local structs)
      dib1.initDib();                                 // CDib ctor
      const dib2 = new CDib();                // [ebp-0x14] stack CDib (decision X2 for stack-local structs)
      dib2.initDib();                                 // CDib ctor
      const primarySurf = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primarySurf.setPalette(curPal);
        // mov esi, eax.
        // The block is a LOGPALETTE (§12d, _layouts_extra.json W32_LOGPALETTE, 256 entries = 0x404 bytes). The 4 bytes
        // past palPalEntry[255] have no SDK field and are not represented. The heap contents are uninitialised in the
        // original; zeroInit gives 0, and every field is written (+0x0/+0x2 below, +0x4.. by GetEntries) before CreatePalette.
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
        palObj.getEntries(0, 0, 0x100, fieldPtr(logPal, 4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
        // pops the sub_46af0c argument
      }
      //                     call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (sub_407830 reads only [ebp+0x8] and [ebp+0xc]); all pushed values are passed
      // literally (_abi.json sub_407830 params s0..s3, §7a).
      let surf = ddLoadBitmap(directDraw, 0x476844, 0, 0);
      this.backgroundSurface = surf;
      if (surf !== 0) {
        // "Pics\CreditBu.bmp", _globals.md
        // 4 slots pushed, as above
        surf = ddLoadBitmap(directDraw, 0x476854, 0, 0);
        this.buttonSurface = surf;
        if (surf !== 0) {
          const colorKey = getSurfacePixel(surf, 4, 3);
          ddSetColorKey(this.buttonSurface, colorKey);
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          // pops the sub_407ce7 arguments
          return 1;
        }
      }
      // "Couldn't load surface", _globals.md
      appendErrorLog(0x476866, 0);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      return 0;
    }

    // Original: sub_407573 at 0x407573
    // Draw. __thiscall: ecx = this (spilled [ebp-0x18] @0x40757c), plain `ret` (0x4076a8).
    // Blits the full Credit.bmp, the button (when not hovered: +0xc == 0) and two text strips of Credit.bmp.
    /** Blits the credits background, the button when hovered, and two credit text strips. */
    drawScreen() {
      const backBuffer = G.data_477994.getBackBuffer();
      // [ebp-0x14] RECT: +0x0 left [ebp-0x14], +0x4 top [ebp-0x10], +0x8 right [ebp-0xc], +0xc bottom [ebp-0x8]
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
          if (hr !== 0) break;                           // else fall to 0x4075fa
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
    // Click. __thiscall: ecx = this (spilled [ebp-0x14] @0x4076c7), two stack slots s0 = x, s1 = y (each read as
    // `mov ax, word`; unsigned 16-bit compares jbe/jae; ret 8 @0x407752/0x40775b).
    // Inside the button box (0x12c < x < 0x1f4, 0x21c < y < 0x246): plays sound 0, blits the pressed button,
    // sleeps 250 ms and returns 1. Otherwise returns 0.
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
      // [ebp-0x10] RECT: +0x0 left [ebp-0x10], +0x4 top [ebp-0xc], +0x8 right [ebp-0x8], +0xc bottom [ebp-0x4]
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
    // Hover. __thiscall: ecx = this (spilled [ebp-0x4] @0x407765), two stack slots s0 = x, s1 = y (each read as
    // `mov ax, word`; unsigned 16-bit compares; ret 8 @0x4077b7). The `push eax` @0x407763 only reserves [ebp-0x4].
    // Sets +0xc to 0 inside the button box, else -1; plays sound 9 when it changes to the button. Returns this.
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
    // Restore surfaces. __thiscall: ecx = this (@0x4077c5), plain `ret` (0x4077f0). No NULL checks on the surfaces.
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

