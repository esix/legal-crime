// CMainMenuScreen "CMainMenu" — no vtable, size 0x40 (UIObjectsSmall.md §4; _layouts.json "CMainMenuScreen").
// Fields: +0x0 ptr surface (Pics\MainMenu.bmp), +0x4 ptr surface (Pics\MainMeBu.bmp), +0x8 ptr palette (no non-zero
// writer), +0xc int32 hovered button 0..4 (-1 none), +0x10 uint32 last animation tick, +0x14 int32[5] per-slot
// animation frame (Int32Array), +0x28 int32[5] per-slot animation id (Int32Array), +0x3c int32 (0, never read).
// Read-only image data (_globals.json "mutable": false): 0x47698c button table, 5 entries × 8 bytes
// {+0 int32 top y, +4 int32 bottom y} (0x47698c..0x4769b3; the +4 dword of entry 0 is 0x476990), 0x4769b4 int32
// button left x (0x101), 0x4769b8 int32 button right x (0x21c).
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`, as in free_402000.js.
// Win32 imports are host shims named after the import: IAT 0x401f50 CreatePalette, 0x401f54
// GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (crt-library.md import table).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { elemPtr, localRef, ugt, uint16, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CDib } from "./classes.ts";
import { crtOperatorDelete, crtOperatorNew } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { readTickCount } from "./free_407e51.js";
import { restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>
import type { IDirectDraw } from "../host/comtypes.ts";

// CMainMenuScreen has no vtable; its member functions are methods of this class (create one with new CMainMenuScreen()).
export class CMainMenuScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_408ea0 at 0x408ea0
    // ctor. __thiscall/fastcall: ecx = this (@0x408ea6), plain `ret` (0x408ed9). The `push eax` @0x408ea3 only
    // reserves the local [ebp-0x4]; eax is not a param. Returns this.
    /** Clears surfaces, hover and animation slots and records the current tick. */
    initMainMenu(): any {
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.unknown3c = 0;
      // jmp 0x408eda (loop first). edx is kept as a byte offset from this+0x28.
      let slotOff = 0;
      do {
        // byte offset k; mov dword [eax+ebx+0x14], 0x0 → slotAnimFrames (+0x14)[k/4]
        this.slotAnimFrames[slotOff >> 2] = 0;
        this.slotAnimIds[slotOff >> 2] = -1;
        slotOff = slotOff + 4;
      } while (ugt(0x14, slotOff));                           // cmp esi(this+0x3c), edx
      this.lastAnimTick = readTickCount() >>> 0;
      return this;
    }

    // Original: sub_408ef5 at 0x408ef5
    // Cleanup. __thiscall: ecx = this (@0x408efa), plain `ret` (0x408f58). Releases both surfaces (+0x0 is cleared
    // only when its Release returns 0) and the palette (detaching it from the primary surface first).
    /** Releases the main menu and button surfaces and the palette. */
    releaseSurfaces() {
      let res = G.data_477994.getPrimarySurface();
      const primarySurf = res;
      let surf = this.backgroundSurface;
      if (surf !== 0) {
        res = surf.release();
        if (res === 0) {
          this.backgroundSurface = 0;
        }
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

    // Original: sub_408f60 at 0x408f60
    // __thiscall: ecx = this (spilled @0x408f64), one stack slot s0 (ret 4 @0x408f83), never read.
    // The `push eax` @0x408f63 only reserves the local [ebp-0x4]; eax is not a param.
    /** Loads the main menu bitmaps; returns 1 on success, 0 on failure. */
    openScreen(unusedHwnd: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      const loaded = this.loadSurfaces();
      // inc eax → 0 if eax == 0, else 1
      return ult(loaded, 1) ? 0 : 1;
    }

    // Original: sub_408f86 at 0x408f86
    // Load surfaces. __thiscall: ecx = this (@0x408f8e), plain `ret` (0x408ffd/0x4090a3/0x4090ca).
    // If a palette is held (+0x8), sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads Pics\MainMenu.bmp into +0x0 and
    // Pics\MainMeBu.bmp into +0x4 and sets the buttons' colour key with COLORREF -1. Returns 1, or 0 on failure.
    /** Loads MainMenu.bmp and MainMeBu.bmp and sets the button colour key; returns 1 or 0. */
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
        // Heap LOGPALETTE: W32_LOGPALETTE (palVersion +0x0, palNumEntries +0x2, PALETTEENTRY[256] +0x4).
        // The 4 bytes 0x404..0x407 of the 0x408-byte block have no SDK field and are never accessed here.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        // lpEntries = &esi->palPalEntry[0] (§12b: element 0 of the PALETTEENTRY array at +0x4).
        palObj.getEntries(0, 0, 0x100, elemPtr(logPal.field_0x4, 0, 4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
        // pops the sub_46af0c argument
      }
      // "Pics\MainMenu.bmp", _globals.md
      //                     call sub_407830; add esp, 0x10.
      // The caller pushes 4 slots (sub_407830 reads only the first two); all pushed values are passed.
      let surf = ddLoadBitmap(directDraw, 0x476a8c, 0, 0);
      this.backgroundSurface = surf;
      if (surf !== 0) {
        // "Pics\MainMeBu.bmp", _globals.md
        // 4 slots pushed, as above
        surf = ddLoadBitmap(directDraw, 0x476a9e, 0, 0);
        this.buttonSurface = surf;
        if (surf !== 0) {
          ddSetColorKey(surf, -1);
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          // pops the sub_407ce7 arguments
          return 1;
        }
      }
      // "Couldn't load surface", _globals.md
      appendErrorLog(0x476ab0, 0);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      return 0;
    }

    // Original: sub_4090d0 at 0x4090d0
    // Draw. __thiscall: ecx = this (@0x4090d9), plain `ret` (0x409292).
    // Blits MainMenu.bmp, then the hovered button (if +0xc >= 0) from MainMeBu.bmp. Every 200 ms advances the five
    // animation slots (+0x14 frame, +0x28 id; a free slot draws a random id 0..25 not already in use). Finally takes
    // and releases the back buffer's DC with nothing drawn in between.
    /** Blits the menu and hovered button and advances the five animation slots every 200 ms. */
    drawScreen() {
      let esi: any = this;
      const backBuffer = G.data_477994.getBackBuffer();
      // [ebp-0x30] RECT: +0x0 left [ebp-0x30], +0x4 top [ebp-0x2c], +0x8 right [ebp-0x28], +0xc bottom [ebp-0x24]
      const blitRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      blitRect.field_0x0 = 0;
      blitRect.field_0x4 = 0;
      blitRect.field_0x8 = 0x320;
      blitRect.field_0xc = 0x258;
      if (backBuffer === 0) {
        return backBuffer;
      }
      if (esi.backgroundSurface === 0) {
        return backBuffer;                                    // eax still = sub_41ab62 result
      }
      if (esi.buttonSurface === 0) {
        return backBuffer;                                    // eax still = sub_41ab62 result
      }
      let hr;
      for (;;) {
        hr = backBuffer.bltFast(0, 0, esi.backgroundSurface, blitRect, 0);
        if (hr === 0) break;
        if ((hr | 0) === (0x887601c2 | 0)) {
          hr = restoreAppSurfaces();
          if (hr !== 0) break;                           // else fall to 0x409150
        }
        if ((hr | 0) !== (0x8876021c | 0)) break;
      }
      if ((esi.hoveredButton | 0) >= 0) {
        blitRect.field_0x0 = 0;
        blitRect.field_0x4 = Math.imul(esi.hoveredButton, 0x2a);
        blitRect.field_0x8 = 0x11b;
        blitRect.field_0xc = (blitRect.field_0x4 + 0x2a) | 0;
        // 0x409177: mov [ebp-0x18], eax (&this->hoveredButton (+0xc)). Both are re-read per pass.
        for (;;) {
          hr = backBuffer.bltFast(ro_i32(0x4769b4), ro_i32(0x47698c + Math.imul(esi.hoveredButton, 8)),
            esi.buttonSurface, blitRect, 1);
          if (hr === 0) break;
          if ((hr | 0) === (0x887601c2 | 0)) {
            hr = restoreAppSurfaces();
            if (hr !== 0) break;
          }
          // else fall to 0x4091c0
          if ((hr | 0) !== (0x8876021c | 0)) break;
        }
      }
      if ((readTickCount() | 0) > ((esi.lastAnimTick + 0xc8) | 0)) {
        esi.lastAnimTick = readTickCount() >>> 0;
        const animIds = esi.slotAnimIds;                    // [ebp-0x10] (also [ebp-0x14], the scan base)
        const animFrames = esi.slotAnimFrames;                     // [ebp-0xc]
        let slotOff = 0;                                    // byte offset; element index = var_8 >> 2
        do {
          if ((animIds[slotOff >> 2] | 0) < 0) {
            animFrames[slotOff >> 2] = 0;
            esi = ((readTickCount() | 0) % 0x1a) | 0;           // `| 0` folds a JS -0 remainder to 0 (edx is an int32)
            let inUse = 0;
            let j = 0;                                // index into slotAnimIds (+0x28)
            do {
              if (animIds[j] === esi) {
                inUse = 1;
              }
              j = j + 1;
            } while (j < 5);
            if (inUse === 0) {
              animIds[slotOff >> 2] = esi;
            }
          } else {
            animFrames[slotOff >> 2] = (animFrames[slotOff >> 2] + 1) | 0;
            if ((animFrames[slotOff >> 2] | 0) > 4) {
              animFrames[slotOff >> 2] = 0;
              animIds[slotOff >> 2] = -1;
            }
          }
          slotOff = slotOff + 4;
        } while (ult(slotOff, 0x14));
      }
      const hdc = localRef(0);                         // [ebp-0x1c] HDC; UNVERIFIED: stack-uninitialised in original
      const dcResult = backBuffer.getDC(hdc);
      if (dcResult !== 0) {
        return dcResult;
      }
      return backBuffer.releaseDC(hdc.get());
    }

    // Original: sub_4092a4 at 0x4092a4
    // Click. __thiscall: ecx = this (spilled [ebp-0x14] @0x4092ad), two stack slots s0 = x, s1 = y (each read as a
    // word and zero-extended with movzx; compares against the int32 table are signed jle/jge; ret 8 @0x409363/0x40937d).
    // On a button: blits the pressed button, plays sound 0, sleeps 250 ms and returns button index + 1. Else 0.
    /** Presses the menu button under the point and returns its index + 1, or 0 if none. */
    handleClick(x: number, y: number) {
      const my = uint16(y);                               // edx is preserved by sub_407800
      const primarySurf = G.data_477994.getPrimarySurface();
      let eax = uint16(x);
      if (eax <= ro_i32(0x4769b4)) {
        return 0;
      }
      if (eax >= ro_i32(0x4769b8)) {
        return 0;
      }
      let entryPtr = 0x476990;                                 // +4 dword of button entry 0
      do {
        eax = ro_i32(entryPtr - 4);
        if (eax < my) {
          eax = my;
          if (eax < ro_i32(entryPtr)) {
            // [ebp-0x10] RECT: +0x0 left [ebp-0x10], +0x4 top [ebp-0xc], +0x8 right [ebp-0x8], +0xc bottom [ebp-0x4]
            const blitRect = zeroInit({}, 'W32_RECT');      // stack-local SDK struct
            blitRect.field_0x0 = 0;
            const btnIndex = (entryPtr - 0x476990) >>> 3;
            blitRect.field_0x4 = (Math.imul(btnIndex, 0x2a) + 0xd2) | 0;
            blitRect.field_0x8 = 0x11b;
            blitRect.field_0xc = (blitRect.field_0x4 + 0x2a) | 0;
            // BltFast; result unused
            primarySurf.bltFast(ro_i32(0x4769b4), ro_i32(0x47698c + Math.imul(btnIndex, 8)), this.buttonSurface, blitRect, 0x11);
            G.data_477994.playSound(0, 0);
            Sleep(0xfa);
            return btnIndex + 1;
          }
        }
        entryPtr = entryPtr + 8;
      } while (ult(entryPtr, 0x4769b8));
      return 0;
    }

    // Original: sub_409380 at 0x409380
    // Hover. __thiscall: ecx = this (spilled [ebp-0x4] @0x409387), two stack slots s0 = x, s1 = y (each read as a
    // word and zero-extended with movzx; signed compares against the int32 table; ret 8 @0x4093f4).
    // The `push eax` @0x409383 only reserves [ebp-0x4]. Sets +0xc to the last matching button index (no early exit),
    // else -1; plays sound 9 when it changes to a button. Returns this.
    /** Sets the hovered menu button from the point, playing a sound when it changes. */
    handleMouseMove(x: number, y: number) {
      const my = uint16(y);
      let hovered = -1;
      const mx = uint16(x);
      if (mx > ro_i32(0x4769b4) && mx < ro_i32(0x4769b8)) {
        let i = 0;
        let entryPtr = 0x476990;                               // +4 dword of button entry 0
        do {
          if (ro_i32(entryPtr - 4) < my && my < ro_i32(entryPtr)) {
            hovered = i;
          }
          entryPtr = entryPtr + 8;
          i = (i + 1) | 0;
        } while (ult(i, 5));
      }
      if (hovered !== -1 && this.hoveredButton !== hovered) {
        G.data_477994.playSound(9, 0);
      }
      this.hoveredButton = hovered;
      return this;
    }

    // Original: sub_4093f7 at 0x4093f7
    // Restore surfaces. __thiscall: ecx = this (@0x4093fc), plain `ret` (0x409427). No NULL checks on the surfaces.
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

