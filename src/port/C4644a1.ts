// C4644a1 "CScenarioScreen" — no vtable, size 0xc8 (UIObjectsSmall.md §2; _layouts.json "C4644a1").
// Fields: +0x0 ptr surface (Pics\ScenDisp.bmp), +0x4 ptr surface (Pics\ScenDiBu.bmp), +0x8 ptr palette (no
// non-zero writer), +0xc int32 hovered button (-1 none), +0x10 int32 selected scenario index, +0x14 embedded
// CMapList, +0x24 int32 (0, never read), +0x28 embedded CTextWidget2 (vertical scroll bar).
// Mutable static table G.data_4e3a2c: ScenarioText[21] (stride 0x4c; _globals.md 0x4e3a2c; _layouts.json
// "ScenarioText"): +0x0 char* name, +0x4 char*[14] story lines, +0x3c char*[3] objective lines, +0x48 char*.
// Built once by the ctor (guard word G.data_49169c).
// Read-only image data (_globals.json "mutable": false):
//   0x491638 char*[21] episode file names ("episode\ep1.epi".."episode\ep21.epi");
//   0x491458 button table, 2 entries × 16 bytes {+0 left/src x, +4 top/src y, +8 right, +0xc bottom}
//            (entry 0 = 0x98,0x20b,0x160,0x235; entry 1 = 0x1f4,0x20b,0x2bc,0x235; 0x491464 = +0xc of entry 0);
//   0x491478..0x491484 rect {0x2d9,0x63,0x308,0x7c} (index-up area), 0x491488..0x491494 rect {0x2d9,0x1aa,0x308,0x1c3}
//            (index-down area) — values read from Capone.EXE;
//   0x4779ac char* -> 0x47799c "Capone.config".
// Strings (Capone.EXE): 0x49169e "SCENARIONAME", 0x4916ab "", 0x4916ac "STORYTEXT", 0x4916b6 "OBJECTIVETEXT",
//   0x4916c4 "Scenarion map list loading failed!", 0x4916e7 "Panic", 0x4916ed "Pics\ScenDisp.bmp",
//   0x4916ff "Pics\ScenDiBu.bmp", 0x491711 "Couldn't load surface".
// DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`. IDirectDrawSurface
// slots: 0x8 Release, 0x1c BltFast, 0x44 GetDC, 0x68 ReleaseDC, 0x6c Restore, 0x7c SetPalette; IDirectDrawPalette
// 0x8 Release, 0x10 GetEntries.
// Win32 imports are host shims named after the import: IAT 0x401f50 CreatePalette, 0x401f54
// GetNearestPaletteIndex, 0x401f5c DeleteObject, 0x401f14 Sleep (same IAT slots as C408ea0.js).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, elemPtr, lo16u, localRef, uge, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { CDib } from "./classes.ts";
import { crtChkstk, crtOperatorDelete, crtOperatorNew, strcpy, strlen } from "./crt.js";
import { ddLoadBitmap, ddSetColorKey } from "./free_402000.js";
import { drawShadowedTextAligned, restoreAppSurfaces } from "./free_4167a0.js";
import { appendErrorLog } from "./free_433b20.js";
import { copyTextLine } from "./free_464460.js";
import { readEpisodeMapName, readEpisodeSection } from "./free_4670a5.js";
// </imports>

// C4644a1 has no vtable; its member functions are methods of this class (create one with new C4644a1()).
export class C4644a1 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_41f180 at 0x41f180
    // Getter of +0x10 (selected scenario index). __thiscall: ecx = this (spilled @0x41f184), plain `ret` (0x41f190).
    // The `push eax` @0x41f183 only reserves the local [ebp-0x4].
    /** Returns the selected scenario index (+0x10). */
    getSelectedScenario(): any {
      return this.selectedScenario;
    }

    // Original: sub_4644a1 at 0x4644a1
    // ctor. __thiscall: ecx = this (spilled [ebp-0x1028] @0x4644b1), plain `ret` (0x464816). Returns this.
    // PseudoC renders `result = sub_46ca33(0x1028)`; sub_46ca33 is the stack probe (eax = frame size) and `this`
    // stays in ecx (UIObjectsSmall.md §2).
    // On the first construction (word G.data_49169c == 0) it fills the 21 ScenarioText records from the episode
    // files 0x491638[i] through sub_468006 (keys SCENARIONAME / STORYTEXT / OBJECTIVETEXT) and sub_468120.
    /** Constructor: builds map list and scroll bar, and loads scenario texts from episode files once. */
    initScenarioScreen(): any {
      crtChkstk();
      this.mapList.initMapList();                    // CMapList ctor
      this.scrollBar.initTextWidget2();                    // CTextWidget2 ctor
      if (G.data_49169c === 0) {
        // [ebp-0x1024] char[0x1000] stack buffer (0x1024 - 0x24); raw byte buffer.
        // UNVERIFIED: stack-uninitialised in the original; every use below first writes byte 0 and lets the callee fill it.
        const buf = new Uint8Array(0x1000);
        // kept here as the record index ebx / 0x4c.
        let fileNamePtr: any = 0x491638;                            // image char*[21] file names
        let recOff: any = 0;                                      // byte offset of the record, stride 0x4c
        do {
          const rec = G.data_4e3a2c[(recOff / 0x4c) | 0];    // record at 0x4e3a2c + ebx; [ebp-0x18] = &rec.field_0x48
          buf[0] = 0;
          readEpisodeSection(0x49169e, ro_u32(fileNamePtr), buf, 0x1000);
          if (buf[0] !== 0) {
            const nameBuf = new Uint8Array((strlen(buf) + 1) | 0);  // operator new(strlen+1) @0x464828: raw buffer
            rec.field_0x0 = nameBuf;
            strcpy(nameBuf, buf);
          } else {
            rec.field_0x0 = 0x4916ab;
          }
          // byte offset into rec.buttonSurface (+0x4)
          let slotOff: any = 0;
          do {
            const storyLine = new Uint8Array(0x100);          // operator new(0x100) @0x464534: raw buffer
            rec.field_0x4[slotOff >> 2] = storyLine;
            storyLine[0] = 0;
            slotOff = (slotOff + 4) | 0;
          } while (ult(slotOff, 0x38));
          buf[0] = 0;
          readEpisodeSection(0x4916ac, ro_u32(fileNamePtr), buf, 0x1000);
          let textPos: any = 0;                                    // offset into buf
          let line: any = 0;                                  // index into rec.buttonSurface (+0x4)
          const lineCount = 14;                              // [ebp-0x10] as an index (0x38 / 4)
          do {
            textPos = (textPos + copyTextLine(rec.field_0x4[line], buf.subarray(textPos))) | 0;
            // UNVERIFIED: if edi reaches 0x1000 the original reads past the end of the stack buffer here.
            if (buf[textPos] === 0xa) {
              textPos = (textPos + 1) | 0;
            }
            line = line + 1;
          } while (lineCount > line);
          slotOff = 0;
          do {
            if (cbyte(rec.field_0x4[slotOff >> 2], 0) === 0) {
              crtOperatorDelete(rec.field_0x4[slotOff >> 2]);
              rec.field_0x4[slotOff >> 2] = 0;
            }
            slotOff = (slotOff + 4) | 0;
          } while (ult(slotOff, 0x38));
          slotOff = 0;                                        // byte offset into rec.field_0x3c
          do {
            const objLine = new Uint8Array(0x100);          // operator new(0x100) @0x4645fa: raw buffer
            rec.field_0x3c[slotOff >> 2] = objLine;
            objLine[0] = 0;
            slotOff = (slotOff + 4) | 0;
          } while (ult(slotOff, 0xc));
          buf[0] = 0;
          readEpisodeSection(0x4916b6, ro_u32(fileNamePtr), buf, 0x1000);
          // pops the sub_468006 and sub_464460 slots
          textPos = copyTextLine(rec.field_0x3c[0], buf);
          if (buf[textPos] === 0xa) {
            textPos = (textPos + 1) | 0;
          }
          textPos = (textPos + copyTextLine(rec.field_0x3c[1], buf.subarray(textPos))) | 0;
          if (buf[textPos] === 0xa) {
            textPos = (textPos + 1) | 0;
          }
          copyTextLine(rec.field_0x3c[2], buf.subarray(textPos));
          slotOff = 0;
          do {
            if (cbyte(rec.field_0x3c[slotOff >> 2], 0) === 0) {
              crtOperatorDelete(rec.field_0x3c[slotOff >> 2]);
              rec.field_0x3c[slotOff >> 2] = 0;
            }
            slotOff = (slotOff + 4) | 0;
          } while (ult(slotOff, 0xc));
          buf[0] = 0;
          // (3 slots, cleaned by the add esp, 0x18 @0x46472b; _abi.json sub_468120 params s0..s2)
          readEpisodeMapName(ro_u32(fileNamePtr), buf, 0x1000);
          const mapName = new Uint8Array((strlen(buf) + 1) | 0);  // operator new(strlen+1) @0x464706: raw buffer
          rec.field_0x48 = mapName;
          strcpy(mapName, buf);
          // next record; implicit in rec = table[ebx / 0x4c]
          fileNamePtr = (fileNamePtr + 4) | 0;
          recOff = (recOff + 0x4c) | 0;
        } while (ult(recOff, 0x63c));
        G.data_49169c = 1;
      }
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.unknown24 = 0;
      const episode = G.data_477994.getConfig().getCurrentEpisode();
      this.selectedScenario = episode | 0;
      const bar = this.scrollBar;
      bar.setMaxValue(0);
      bar.setValue(0);
      bar.setStep(7);
      bar.setVertical(1);
      bar.setBarRect(0x2bd, 0xd3, 0x2d1, 0x19c, 1);
      bar.setThumbSrcRect(0x60, 0xd2, 0x74, 0xe6);
      bar.setDecButtonSrcRects(0x38, 0xd2, 0x4c, 0xe6, 0x14);
      bar.setIncButtonSrcRects(0x74, 0xd2, 0x88, 0xe6, 0x14);
      return this;
    }

    // Original: sub_464848 at 0x464848
    // Cleanup. __thiscall: ecx = this (mov ebx, ecx @0x46484d), plain `ret` (0x4648c4).
    // Clears the APP focus pointer (sub_4072c0(APP, 0)), releases both surfaces and the palette (detaching it from the
    // primary surface first), then destroys the embedded scroll bar and map list.
    /** Releases surfaces and palette, then destroys the scroll bar and map list. */
    destroyScenarioScreen(): any {
      const primarySurf = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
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
        if (primarySurf !== 0) {
          primarySurf.setPalette(0);
        }
        const curPal = this.palette;
        curPal.release();
        this.palette = 0;
      }
      this.scrollBar.destructSlider();                         // CTextWidget2 dtor
      this.mapList.clearMaps();                         // CMapList dtor
      return; // eax not set: original returns caller's stale eax (sub_448350 is `returns: none` in _abi.json)
    }

    // Original: sub_4648c5 at 0x4648c5
    // Init. __thiscall: ecx = this (mov ebx, ecx @0x4648c9), one stack slot s0 (ret 4 @0x4648f8/0x464915), never read.
    // Fills the map list from Maps\*.map, hands the buttons surface to the scroll bar and loads the surfaces.
    // Returns 1 on success, 0 on failure.
    /** Fills the map list, attaches the button surface to the scroll bar, loads bitmaps; returns 1/0. */
    openScenarioScreen(unused1: any): any {
      G.data_477994.getPrimarySurface();
      let res: any = this.mapList.scanMapFiles();
      if (res === 0) {
        // "Scenarion map list loading failed!"
        appendErrorLog(0x4916c4, 0x1e0);
        return 0;
      }
      this.scrollBar.setSourceSurface(this.buttonSurface);
      res = this.loadScenarioSurfaces();
      // inc eax → 0 if eax == 0, else 1
      return ult(res, 1) ? 0 : 1;
    }

    // Original: sub_464918 at 0x464918
    // __thiscall: ecx = this (spilled [ebp-0x8] @0x464920), one stack slot s0 = selector (ret 4).
    // Walks the map list from the first item until sub_426910(item) != 0. Returns "Panic" (0x4916e7) when no such
    // item exists, else sub_426930(item) when s0 != 0, or sub_426950(item) (the item's name buffer) when s0 == 0.
    /** Returns the selected map's display text or name, or "Panic" if nothing is selected. */
    getSelectedMapText(wantDisplayText: any): any {
      const maps = this.mapList;
      let item: any = maps.iterateMaps(1);
      if (item !== 0) {
        if (item.isSelected() === 0) {
          for (;;) {
            item = maps.iterateMaps(0);
            if (item === 0) break;
            if (item.isSelected() !== 0) break;
          }
        }
      }
      if (item === 0) {
        return 0x4916e7;
      }
      if (wantDisplayText !== 0) {
        return item.getDisplayText();
      }
      return item.getMapName();
    }

    // Original: sub_464996 at 0x464996
    // Load surfaces. __thiscall: ecx = this (mov ebx, ecx @0x46499e), plain `ret` (0x464a0d/0x464ab3/0x464ada).
    // If a palette is held (+0x8), sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads Pics\ScenDisp.bmp into +0x0 and
    // Pics\ScenDiBu.bmp into +0x4 and sets the buttons' colour key with COLORREF -1. Returns 1, or 0 on failure.
    /** Applies the palette and loads ScenDisp/ScenDiBu bitmaps into surfaces; returns 1 or 0. */
    loadScenarioSurfaces(): any {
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
      // add esp, 0x10.
      // The caller pushes 4 slots (sub_407830 reads only the first two); all pushed values are passed.
      let surf: any = ddLoadBitmap(directDraw, 0x4916ed, 0, 0);
      this.backgroundSurface = surf;
      if (surf !== 0) {
        surf = ddLoadBitmap(directDraw, 0x4916ff, 0, 0);
        this.buttonSurface = surf;
        if (surf !== 0) {
          ddSetColorKey(surf, -1);
          dib2.destructDib();                             // CDib dtor
          dib1.destructDib();                             // CDib dtor
          // pops the sub_407ce7 arguments
          return 1;
        }
      }
      // "Couldn't load surface"
      appendErrorLog(0x491711, 0);
      dib2.destructDib();                                 // CDib dtor
      dib1.destructDib();                                 // CDib dtor
      return 0;
    }

    // Original: sub_464ae0 at 0x464ae0
    // Draw. __thiscall: ecx = this (spilled [ebp-0x28] @0x464ae9), plain `ret` (0x464e34).
    // Sets the scroll bar's range from the map count (max = count - 13 when count > 13, clamping the value), runs the
    // scroll bar's auto-repeat, blits ScenDisp.bmp, the static button strip and the hovered button from ScenDiBu.bmp,
    // a column of 7-pixel steps for the selected index, then draws the selected ScenarioText record's name, story
    // and objective lines, and finally its +0x48 text, each inside its own GetDC/ReleaseDC pair.
    /** Draws the scenario screen: background, buttons, scroll bar and selected scenario's texts. */
    drawScenarioScreen(): any {
      const backBuffer = G.data_477994.getBackBuffer();
      const maps = this.mapList;
      if ((maps.getMapCount() | 0) > 0xd) {
        const ebx = (maps.getMapCount() - 0xd) | 0;
        const bar = this.scrollBar;
        bar.setMaxValue(ebx);
        if ((bar.getValue() | 0) > ebx) {
          bar.setValue(ebx);
        }
      } else {
        const bar2 = this.scrollBar;
        bar2.setValue(0);
        bar2.setMaxValue(0);
      }
      this.scrollBar.autoRepeatPressedButton();
      // [ebp-0x24] RECT: +0x0 left [ebp-0x24], +0x4 top [ebp-0x20], +0x8 right [ebp-0x1c], +0xc bottom [ebp-0x18]
      const blitRect = zeroInit({}, 'W32_RECT');            // stack-local SDK struct
      let eax: any = 0;
      blitRect.field_0x0 = 0;
      blitRect.field_0x4 = 0;
      blitRect.field_0x8 = 0x320;
      blitRect.field_0xc = 0x258;
      if (backBuffer === 0) {
        return eax;
      }
      eax = this;
      if (eax.backgroundSurface === 0) {
        return eax;
      }
      if (eax.buttonSurface === 0) {
        return eax;
      }
      let ebx: any;
      for (;;) {
        ebx = backBuffer.bltFast(0, 0, this.backgroundSurface, blitRect, 0);
        if (ebx === 0) break;
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();
          if (ebx !== 0) break;                           // else fall to 0x464bd3
        }
        if ((ebx | 0) !== (0x8876021c | 0)) break;
      }
      blitRect.field_0x0 = 0;
      blitRect.field_0x4 = 0xa8;
      blitRect.field_0x8 = 0xc8;
      blitRect.field_0xc = 0xd2;
      ebx = this;
      // BltFast; result unused
      backBuffer.bltFast(ro_i32(0x491458), ro_i32(0x49145c), ebx.buttonSurface, blitRect, 0x11);
      eax = ebx.hoveredButton;
      if (eax === 0) {
        blitRect.field_0x0 = 0;
        blitRect.field_0x4 = 0;
        blitRect.field_0x8 = 0xc8;
        blitRect.field_0xc = 0x2a;
        const off_c = this.hoveredButton << 4;
        backBuffer.bltFast(ro_i32(0x491458 + off_c), ro_i32(0x49145c + off_c), this.buttonSurface, blitRect, 0x11);
      } else if (eax === 1) {                             // else jmp 0x464c9d
        blitRect.field_0x0 = 0;
        blitRect.field_0x4 = 0x54;
        blitRect.field_0x8 = 0xc8;
        blitRect.field_0xc = 0x7e;
        const off_c = ebx.field_0xc << 4;
        backBuffer.bltFast(ro_i32(0x491458 + off_c), ro_i32(0x49145c + off_c), ebx.field_0x4, blitRect, 0x11);
      }
      blitRect.field_0x0 = 0x2de;
      blitRect.field_0x4 = 0x19c;
      blitRect.field_0x8 = 0x303;
      blitRect.field_0xc = 0x1a3;
      eax = this;
      if ((eax.selectedScenario | 0) > 0) {
        // re-read per pass as [esi]
        let stepY: any = 0;
        let stepEnd: any;
        do {
          // BltFast; result unused
          backBuffer.bltFast(0x2de, (0x195 - stepY) | 0, this.backgroundSurface, blitRect, 0x10);
          stepY = (stepY + 7) | 0;
          stepEnd = Math.imul(eax.selectedScenario, 7);
        } while (stepEnd > stepY);
      }
      // [ebp-0x10] HDC: stack garbage until GetDC fills it; read only on the eax == 0 (DD_OK) paths after the GetDC calls
      // at 0x464d09 / 0x464de9, where IDirectDrawSurface::GetDC has stored the HDC, so the initial value is never observed.
      const hdc = localRef(0);
      eax = backBuffer.getDC(hdc);
      if (eax === 0) {
        drawShadowedTextAligned(hdc.get(), G.data_4e3a2c[this.selectedScenario].field_0x0, 0x19a, 0x46, 0x2bc, 0x68, 2);
        // re-read per pass as [esi]
        let lineOff: any = 0;                                    // byte offset into the record's +0x4 array
        let textY: any = 0x6d;
        do {
          const storyLine = G.data_4e3a2c[this.selectedScenario].field_0x4[lineOff >> 2];
          if (storyLine !== 0) {
            drawShadowedTextAligned(hdc.get(), storyLine, 0xb7, textY, 0x20d, 3, 0);
          }
          lineOff = (lineOff + 4) | 0;
          textY = (textY + 0xf) | 0;
        } while (ult(lineOff, 0x38));
        lineOff = 0;                                        // byte offset into the record's +0x3c array
        textY = 0x165;
        do {
          const objLine = G.data_4e3a2c[this.selectedScenario].field_0x3c[lineOff >> 2];
          if (objLine !== 0) {
            drawShadowedTextAligned(hdc.get(), objLine, 0xb7, textY, 0x20d, 3, 0);
          }
          lineOff = (lineOff + 4) | 0;
          textY = (textY + 0xf) | 0;
        } while (ult(lineOff, 0xc));
        // ReleaseDC; result unused
        backBuffer.releaseDC(hdc.get());
      }
      eax = backBuffer.getDC(hdc);
      if (eax !== 0) {
        return eax;
      }
      drawShadowedTextAligned(hdc.get(), G.data_4e3a2c[this.selectedScenario].field_0x48, 0xb3, 0x1a5, 0x20d, 2, 0);
      return backBuffer.releaseDC(hdc.get());
    }

    // Original: sub_464e46 at 0x464e46
    // Click. __thiscall: ecx = this (spilled [ebp-0x24] @0x464e4f), two stack slots s0 = x, s1 = y (each read as a word,
    // zero-extended with movzx where compared; compares against the int32 tables are signed; ret 8).
    // Up area (0x491478 rect): increments +0x10 while it is < 0x14 and below sub_43dd90(config). Down area (0x491488
    // rect): decrements +0x10 while > 0. Button areas (0x491458 table, 2 entries): blits the pressed button; button 0
    // also stores +0x10 into the config (sub_406010) and writes "Capone.config" (sub_405d95). Then sleeps 250 ms and
    // returns button index + 1. Otherwise returns 0.
    /** Handles a click: steps scenario index up/down or presses a button; returns button index + 1. */
    handleClick(x: any, y: any): any {
      const mx = lo16u(x);
      const my = lo16u(y);                               // edx is not touched by sub_407800
      const primarySurf = G.data_477994.getPrimarySurface();
      let eax: any = mx;
      // x in [ [0x491478], [0x491480] ] and y in [ [0x49147c], [0x491484] ] (jl/jg, signed)
      if (!(eax < ro_i32(0x491478)) && !(eax > ro_i32(0x491480))) {
        eax = my;
        if (!(eax < ro_i32(0x49147c)) && !(eax > ro_i32(0x491484))) {
          if ((this.selectedScenario | 0) < 0x14) {
            eax = G.data_477994.getConfig().getHighestEpisode();
            if ((eax | 0) > (this.selectedScenario | 0)) {
              this.selectedScenario = (this.selectedScenario + 1) | 0;
              G.data_477994.playSound(0, 0);
            }
          }
          return 0;
        }
      }
      eax = mx;
      // x in [ [0x491488], [0x491490] ] and y in [ [0x49148c], [0x491494] ] (jl/jg/jle, signed)
      if (!(eax < ro_i32(0x491488)) && !(eax > ro_i32(0x491490))) {
        if (!(my < ro_i32(0x49148c)) && my <= ro_i32(0x491494)) {
          if ((this.selectedScenario | 0) > 0) {
            this.selectedScenario = (this.selectedScenario - 1) | 0;
            G.data_477994.playSound(0, 0);
          }
          return 0;
        }
      }
      const px = eax;
      let entryPtr: any = 0x491464;                                 // +0xc of button entry 0
      for (;;) {
        // [ebx-0xc] <= x, x <= [ebx-0x4], y >= [ebx-0x8], y <= [ebx] (jg/jl/jg, signed)
        if (!(ro_i32(entryPtr - 0xc) > px) && !(mx > ro_i32(entryPtr - 0x4)) && !(my < ro_i32(entryPtr - 0x8)) &&
            !(my > ro_i32(entryPtr))) {
          G.data_477994.playSound(0, 0);
          // [ebp-0x20] RECT: +0x0 left [ebp-0x20], +0x4 top [ebp-0x1c], +0x8 right [ebp-0x18], +0xc bottom [ebp-0x14]
          const blitRect = zeroInit({}, 'W32_RECT');        // stack-local SDK struct
          blitRect.field_0x0 = 0;
          const btnIndex = (entryPtr - 0x491464) >>> 4;
          blitRect.field_0x4 = (Math.imul(btnIndex, 0x54) + 0x2a) | 0;
          blitRect.field_0x8 = 0xc8;
          blitRect.field_0xc = (blitRect.field_0x4 + 0x2a) | 0;
          // BltFast; result unused
          primarySurf.bltFast(ro_i32(0x491458 + (btnIndex << 4)), ro_i32(0x49145c + (btnIndex << 4)), this.buttonSurface,
            blitRect, 0x11);
          if (btnIndex === 0) {
            G.data_477994.getConfig().setCurrentEpisode(this.selectedScenario);
            G.data_477994.getConfig().saveConfigFile(ro_u32(0x4779ac));
          }
          Sleep(0xfa);
          return (btnIndex + 1) | 0;
        }
        entryPtr = (entryPtr + 0x10) | 0;
        if (uge(entryPtr, 0x491484)) {
          return 0;
        }
      }
    }

    // Original: sub_465018 at 0x465018
    // Mouse button release forwarded to the scroll bar. __thiscall: ecx = this (spilled [ebp-0x4] @0x46501c), two
    // stack slots s0 = x, s1 = y (words, zero-extended); ret 8. Returns sub_406c00's result.
    // The `push eax` @0x46501b only reserves the local [ebp-0x4].
    /** Forwards a mouse button release to the scroll bar and returns its result. */
    handleMouseRelease(x: any, y: any): any {
      return this.scrollBar.dragThumb(lo16u(x), lo16u(y), 1);
    }

    // Original: sub_465040 at 0x465040
    // Mouse move. __thiscall: ecx = this (spilled [ebp-0x10] @0x465049), two stack slots s0 = x, s1 = y (words,
    // zero-extended; compares against the int32 button table are signed); ret 8.
    // Forwards the move to the scroll bar, finds the hovered button (last match of the 2 entries at 0x491458, -1 none),
    // plays sound 9 via sub_41d670 when it changes to a button, stores it in +0xc and returns it.
    /** Forwards mouse move to scroll bar, finds hovered button (-1 none), plays hover sound; returns it. */
    updateHoveredButton(x: any, y: any): any {
      const my = lo16u(y);
      let hovered: any = -1;
      const mx = lo16u(x);
      this.scrollBar.dragThumb(mx, my, 0);
      let i: any = 0;
      let entryPtr: any = 0x491464;                                 // +0xc of button entry 0
      do {
        // [ebx-0xc] <= x ([ebp-0x8]), movzx x <= [ebx-0x4], y >= [ebx-0x8], y <= [ebx] (signed)
        if (!(ro_i32(entryPtr - 0xc) > mx) && !(lo16u(x) > ro_i32(entryPtr - 0x4)) && !(my < ro_i32(entryPtr - 0x8)) &&
            !(my > ro_i32(entryPtr))) {
          hovered = i;
        }
        entryPtr = (entryPtr + 0x10) | 0;
        i = (i + 1) | 0;
      } while (ult(i, 2));
      const newHover = hovered;
      if (newHover !== -1) {
        if (this.hoveredButton !== newHover) {
          G.data_477994.playSound(9, 0);
        }
      }
      this.hoveredButton = hovered;
      return hovered;
    }

    // Original: sub_4650e0 at 0x4650e0
    // Restore surfaces. __thiscall: ecx = this (mov ebx, ecx @0x4650e5), plain `ret` (0x465129).
    // Detaches the palette from the primary surface, restores +0x0 and +0x4 (IDirectDrawSurface::Restore) and reloads
    // the bitmaps (sub_464996, result unused) when both restores succeeded. Returns the first non-zero Restore result, or 0.
    /** Detaches the palette, restores both surfaces and reloads the bitmaps on success. */
    restoreScenarioSurfaces(): any {
      let esi: any = G.data_477994.getPrimarySurface();
      if (esi !== 0) {
        esi.setPalette(0);
      }
      let surf: any = this.backgroundSurface;
      esi = surf.restore();
      if (esi === 0) {
        surf = this.buttonSurface;
        esi = surf.restore();
        if (esi === 0) {
          this.loadScenarioSurfaces();
        }
      }
      return esi;
    }
}

