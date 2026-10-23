// The scenario (episode) selection screen: background and button bitmaps, map list, scroll bar, and the story and
// objective texts of the 21 episodes.
// The texts live in the global table G.data_4e3a2c: 21 records { name, 14 story lines, 3 objective lines, map name },
// filled from the episode files by the first constructor (guard G.data_49169c).
// The image table at 0x491458 holds the 2 buttons as { left, top, right, bottom }; the rects at 0x491478 and
// 0x491488 are the index-up and index-down click areas.
// Original: size 0xc8, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, elemPtr, localRef, uge, uint16, ult } from "../runtime/mem.js";
import { CreatePalette, DeleteObject, GetNearestPaletteIndex, Sleep } from "../runtime/win32.js";
import { restoreAppSurfaces } from "./app.js";
import { ddLoadBitmap, ddSetColorKey } from "./bitmaps.js";
import { CDib } from "./classes.ts";
import { crtChkstk, crtOperatorDelete, crtOperatorNew, strcpy, strlen } from "./crt.js";
import { readEpisodeMapName, readEpisodeSection } from "./episode.js";
import { copyTextLine, drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>
import type { IDirectDraw } from "../host/comtypes.ts";

// CScenarioScreen has no vtable; its member functions are methods of this class (create one with new CScenarioScreen()).
export class CScenarioScreen {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_41f180 at 0x41f180
    /** Returns the selected scenario index (+0x10). */
    getSelectedScenario() {
      return this.selectedScenario;
    }

    // Original: sub_4644a1 at 0x4644a1
    // Returns this.
    // On the first construction (G.data_49169c == 0) it fills the 21 episode text records from the episode files
    // (sections SCENARIONAME / STORYTEXT / OBJECTIVETEXT, and the map name).
    /** Constructor: builds map list and scroll bar, and loads scenario texts from episode files once. */
    initScenarioScreen(): any {
      crtChkstk();
      this.mapList.initMapList();
      this.scrollBar.initScrollBar();
      if (G.data_49169c === 0) {
        // char[0x1000] stack buffer.
        // UNVERIFIED: stack-uninitialised in the original; every use below first writes byte 0 and lets the callee fill it.
        const buf = new Uint8Array(0x1000);
        let fileNamePtr = 0x491638;                            // image char*[21] episode file names
        let recOff = 0;                                      // byte offset of the record, stride 0x4c
        do {
          const rec = G.data_4e3a2c[(recOff / 0x4c) | 0];
          buf[0] = 0;
          readEpisodeSection(0x49169e, ro_u32(fileNamePtr), buf, 0x1000);
          if (buf[0] !== 0) {
            const nameBuf = new Uint8Array((strlen(buf) + 1) | 0);  // operator new(strlen+1)
            rec.field_0x0 = nameBuf;
            strcpy(nameBuf, buf);
          } else {
            rec.field_0x0 = 0x4916ab;
          }
          // byte offset into the story lines
          let slotOff = 0;
          do {
            const storyLine = new Uint8Array(0x100);          // operator new(0x100)
            rec.field_0x4[slotOff >> 2] = storyLine;
            storyLine[0] = 0;
            slotOff = (slotOff + 4) | 0;
          } while (ult(slotOff, 0x38));
          buf[0] = 0;
          readEpisodeSection(0x4916ac, ro_u32(fileNamePtr), buf, 0x1000);
          let textPos = 0;                                    // offset into buf
          let line = 0;                                  // index into the story lines
          const lineCount = 14;
          do {
            textPos = (textPos + copyTextLine(rec.field_0x4[line], buf.subarray(textPos))) | 0;
            // UNVERIFIED: if textPos reaches 0x1000 the original reads past the end of the stack buffer here.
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
          slotOff = 0;                                        // byte offset into the objective lines
          do {
            const objLine = new Uint8Array(0x100);          // operator new(0x100)
            rec.field_0x3c[slotOff >> 2] = objLine;
            objLine[0] = 0;
            slotOff = (slotOff + 4) | 0;
          } while (ult(slotOff, 0xc));
          buf[0] = 0;
          readEpisodeSection(0x4916b6, ro_u32(fileNamePtr), buf, 0x1000);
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
          readEpisodeMapName(ro_u32(fileNamePtr), buf, 0x1000);
          const mapName = new Uint8Array((strlen(buf) + 1) | 0);  // operator new(strlen+1)
          rec.field_0x48 = mapName;
          strcpy(mapName, buf);
          // next record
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
    // Clears the app's focused widget, releases both surfaces and the palette (detaching it from the
    // primary surface first), then destroys the embedded scroll bar and map list.
    /** Releases surfaces and palette, then destroys the scroll bar and map list. */
    destroyScenarioScreen() {
      const primarySurf = G.data_477994.getPrimarySurface();
      G.data_477994.setFocusedWidget(0);
      let surf = this.backgroundSurface;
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
      this.scrollBar.destructSlider();
      this.mapList.clearMaps();
      return; // the original returns a stale value here
    }

    // Original: sub_4648c5 at 0x4648c5
    // The argument is never read.
    // Fills the map list from Maps\*.map, hands the buttons surface to the scroll bar and loads the surfaces.
    // Returns 1 on success, 0 on failure.
    /** Fills the map list, attaches the button surface to the scroll bar, loads bitmaps; returns 1/0. */
    openScenarioScreen(unused1: IDirectDraw) {
      G.data_477994.getPrimarySurface();
      let res = this.mapList.scanMapFiles();
      if (res === 0) {
        // "Scenarion map list loading failed!"
        appendErrorLog(0x4916c4, 0x1e0);
        return 0;
      }
      this.scrollBar.setSourceSurface(this.buttonSurface);
      res = this.loadScenarioSurfaces();
      // 0 if res == 0, else 1
      return ult(res, 1) ? 0 : 1;
    }

    // Original: sub_464918 at 0x464918
    // Walks the map list from the first item to the first selected one. Returns "Panic" (0x4916e7) when there is
    // none, else the item's display text when wantDisplayText != 0, or its name buffer when it is 0.
    /** Returns the selected map's display text or name, or "Panic" if nothing is selected. */
    getSelectedMapText(wantDisplayText: number) {
      const maps = this.mapList;
      let item = maps.iterateMaps(1);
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
    // If a palette is held, sets it on the primary surface and reads its entries into a LOGPALETTE to
    // build/delete a GDI palette (GetNearestPaletteIndex result unused). Then loads Pics\ScenDisp.bmp into backgroundSurface and
    // Pics\ScenDiBu.bmp into buttonSurface and sets the buttons' colour key with COLORREF -1. Returns 1, or 0 on failure.
    /** Applies the palette and loads ScenDisp/ScenDiBu bitmaps into surfaces; returns 1 or 0. */
    loadScenarioSurfaces() {
      const dib1 = new CDib();                // stack CDibs, otherwise unused
      dib1.initDib();
      const dib2 = new CDib();
      dib2.initDib();
      const primarySurf = G.data_477994.getPrimarySurface();
      const directDraw = G.data_477994.getDirectDraw();
      const curPal = this.palette;
      if (curPal !== 0) {
        primarySurf.setPalette(curPal);
        // Heap LOGPALETTE (palVersion, palNumEntries, PALETTEENTRY[256]).
        // The last 4 bytes of the 0x408-byte block have no SDK field and are never accessed here.
        const logPal = zeroInit(crtOperatorNew(0x408), 'W32_LOGPALETTE');
        if (logPal === 0) {
          dib2.destructDib();
          dib1.destructDib();
          return 0;
        }
        logPal.field_0x0 = 0x300;
        logPal.field_0x2 = 0x100;
        const palObj = this.palette;
        // lpEntries = &palPalEntry[0]
        palObj.getEntries(0, 0, 0x100, elemPtr(logPal.field_0x4, 0, 4));
        const hPal = CreatePalette(logPal);
        crtOperatorDelete(logPal);
        GetNearestPaletteIndex(hPal, 0x24a374f);
        DeleteObject(hPal);
      }
      let surf = ddLoadBitmap(directDraw, 0x4916ed, 0, 0);
      this.backgroundSurface = surf;
      if (surf !== 0) {
        surf = ddLoadBitmap(directDraw, 0x4916ff, 0, 0);
        this.buttonSurface = surf;
        if (surf !== 0) {
          ddSetColorKey(surf, -1);
          dib2.destructDib();
          dib1.destructDib();
          return 1;
        }
      }
      // "Couldn't load surface"
      appendErrorLog(0x491711, 0);
      dib2.destructDib();
      dib1.destructDib();
      return 0;
    }

    // Original: sub_464ae0 at 0x464ae0
    // Sets the scroll bar's range from the map count (max = count - 13 when count > 13, clamping the value), runs the
    // scroll bar's auto-repeat, blits ScenDisp.bmp, the static button strip and the hovered button from ScenDiBu.bmp,
    // a column of 7-pixel steps for the selected index, then draws the selected ScenarioText record's name, story
    // and objective lines, and finally its map name, each inside its own GetDC/ReleaseDC pair.
    /** Draws the scenario screen: background, buttons, scroll bar and selected scenario's texts. */
    drawScenarioScreen() {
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
      // RECT: field_0x0 left, field_0x4 top, field_0x8 right, field_0xc bottom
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
      let ebx;
      for (;;) {
        ebx = backBuffer.bltFast(0, 0, this.backgroundSurface, blitRect, 0);
        if (ebx === 0) break;
        if ((ebx | 0) === (0x887601c2 | 0)) {
          ebx = restoreAppSurfaces();
          if (ebx !== 0) break;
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
      } else if (eax === 1) {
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
        let stepY = 0;
        let stepEnd: any;
        do {
          // BltFast; result unused
          backBuffer.bltFast(0x2de, (0x195 - stepY) | 0, this.backgroundSurface, blitRect, 0x10);
          stepY = (stepY + 7) | 0;
          stepEnd = Math.imul(eax.selectedScenario, 7);
        } while (stepEnd > stepY);
      }
      // HDC: stack garbage in the original until GetDC fills it; read only on the DD_OK paths after GetDC, so the
      // initial value is never observed.
      const hdc = localRef(0);
      eax = backBuffer.getDC(hdc);
      if (eax === 0) {
        drawShadowedTextAligned(hdc.get(), G.data_4e3a2c[this.selectedScenario].field_0x0, 0x19a, 0x46, 0x2bc, 0x68, 2);
        let lineOff = 0;                                    // byte offset into the story lines
        let textY = 0x6d;
        do {
          const storyLine = G.data_4e3a2c[this.selectedScenario].field_0x4[lineOff >> 2];
          if (storyLine !== 0) {
            drawShadowedTextAligned(hdc.get(), storyLine, 0xb7, textY, 0x20d, 3, 0);
          }
          lineOff = (lineOff + 4) | 0;
          textY = (textY + 0xf) | 0;
        } while (ult(lineOff, 0x38));
        lineOff = 0;                                        // byte offset into the objective lines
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
    // x and y are read as zero-extended words; the compares against the int32 tables are signed.
    // Up area: increments selectedScenario while it is < 0x14 and below the highest unlocked episode. Down area:
    // decrements it while > 0. Button areas: blits the pressed button; button 0 also stores selectedScenario into the
    // config and writes "Capone.config". Then sleeps 250 ms and returns button index + 1. Otherwise returns 0.
    /** Handles a click: steps scenario index up/down or presses a button; returns button index + 1. */
    handleClick(x: number, y: number) {
      const mx = uint16(x);
      const my = uint16(y);
      const primarySurf = G.data_477994.getPrimarySurface();
      let eax = mx;
      // index-up area (signed compares)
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
      // index-down area (signed compares)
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
      let entryPtr = 0x491464;                                 // bottom of button entry 0
      for (;;) {
        // left <= x <= right, top <= y <= bottom (signed)
        if (!(ro_i32(entryPtr - 0xc) > px) && !(mx > ro_i32(entryPtr - 4)) && !(my < ro_i32(entryPtr - 8)) &&
            !(my > ro_i32(entryPtr))) {
          G.data_477994.playSound(0, 0);
          // RECT: field_0x0 left, field_0x4 top, field_0x8 right, field_0xc bottom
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
          return btnIndex + 1;
        }
        entryPtr = (entryPtr + 0x10) | 0;
        if (uge(entryPtr, 0x491484)) {
          return 0;
        }
      }
    }

    // Original: sub_465018 at 0x465018
    // x and y are read as zero-extended words.
    /** Forwards a mouse button release to the scroll bar and returns its result. */
    handleMouseRelease(x: number, y: number) {
      return this.scrollBar.dragThumb(uint16(x), uint16(y), 1);
    }

    // Original: sub_465040 at 0x465040
    // x and y are read as zero-extended words; the compares against the int32 button table are signed.
    // Forwards the move to the scroll bar, finds the hovered button (last match of the 2 entries, -1 none),
    // plays sound 9 when it changes to a button, stores it in hoveredButton and returns it.
    /** Forwards mouse move to scroll bar, finds hovered button (-1 none), plays hover sound; returns it. */
    updateHoveredButton(x: number, y: number) {
      const my = uint16(y);
      let hovered = -1;
      const mx = uint16(x);
      this.scrollBar.dragThumb(mx, my, 0);
      let i = 0;
      let entryPtr = 0x491464;                                 // bottom of button entry 0
      do {
        // left <= x <= right, top <= y <= bottom (signed)
        if (!(ro_i32(entryPtr - 0xc) > mx) && !(uint16(x) > ro_i32(entryPtr - 4)) && !(my < ro_i32(entryPtr - 8)) &&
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
    // Detaches the palette from the primary surface, restores both surfaces (IDirectDrawSurface::Restore) and reloads
    // the bitmaps (result unused) when both restores succeeded. Returns the first non-zero Restore result, or 0.
    /** Detaches the palette, restores both surfaces and reloads the bitmaps on success. */
    restoreScenarioSurfaces() {
      let esi = G.data_477994.getPrimarySurface();
      if (esi !== 0) {
        esi.setPalette(0);
      }
      let surf = this.backgroundSurface;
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

