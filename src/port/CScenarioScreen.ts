// The scenario (episode) selection screen: background and button bitmaps, map list, scroll bar, and the story and
// objective texts of the 21 episodes.
// The texts live in the global table G.data_4e3a2c: 21 records { name, 14 story lines, 3 objective lines, map name },
// filled from the episode files by the first constructor (guard G.data_49169c).
// SCEN_BUTTONS holds the 2 buttons as { left, top, right, bottom }; SCEN_INDEX_UP / SCEN_INDEX_DOWN are the
// index-up and index-down click areas.
// Original: size 0xc8, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.js";
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, uint16, ult } from "../runtime/mem.js";
import { Sleep } from "../runtime/win32.js";
import { crtChkstk, crtOperatorDelete, strcpy, strlen } from "./crt.js";
import { readEpisodeMapName, readEpisodeSection } from "./episode.js";
import { copyTextLine, drawShadowedTextAligned } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>

// The settings file.
const CONFIG_FILE_PATH = "Capone.config";

// The 21 episode files (pointer table at 0x491638).
const EPISODE_FILE_NAMES = [
    "episode\\ep1.epi", "episode\\ep2.epi", "episode\\ep3.epi", "episode\\ep4.epi", "episode\\ep5.epi", "episode\\ep6.epi", "episode\\ep7.epi", "episode\\ep8.epi", "episode\\ep9.epi", "episode\\ep10.epi", "episode\\ep11.epi",
    "episode\\ep12.epi", "episode\\ep13.epi", "episode\\ep14.epi", "episode\\ep15.epi", "episode\\ep16.epi", "episode\\ep17.epi", "episode\\ep18.epi", "episode\\ep19.epi", "episode\\ep20.epi", "episode\\ep21.epi",
];

// Scenario screen layout (RECT table at 0x491458; inclusive bounds). The buttons' pictures are blitted at
// (left, top).
const SCEN_BUTTONS = [
    { left: 152, top: 523, right: 352, bottom: 565 },
    { left: 500, top: 523, right: 700, bottom: 565 },
];
const SCEN_INDEX_UP = { left: 729, top: 99, right: 776, bottom: 124 };
const SCEN_INDEX_DOWN = { left: 729, top: 426, right: 776, bottom: 451 };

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
        let episode = 0;                                     // index into EPISODE_FILE_NAMES
        let recOff = 0;                                      // byte offset of the record, stride 0x4c
        do {
          const rec = G.data_4e3a2c[(recOff / 0x4c) | 0];
          buf[0] = 0;
          readEpisodeSection("SCENARIONAME", EPISODE_FILE_NAMES[episode], buf, 0x1000);
          if (buf[0] !== 0) {
            const nameBuf = new Uint8Array((strlen(buf) + 1) | 0);  // operator new(strlen+1)
            rec.field_0x0 = nameBuf;
            strcpy(nameBuf, buf);
          } else {
            rec.field_0x0 = "";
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
          readEpisodeSection("STORYTEXT", EPISODE_FILE_NAMES[episode], buf, 0x1000);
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
          readEpisodeSection("OBJECTIVETEXT", EPISODE_FILE_NAMES[episode], buf, 0x1000);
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
          readEpisodeMapName(EPISODE_FILE_NAMES[episode], buf, 0x1000);
          const mapName = new Uint8Array((strlen(buf) + 1) | 0);  // operator new(strlen+1)
          rec.field_0x48 = mapName;
          strcpy(mapName, buf);
          // next record
          episode = episode + 1;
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
    // Clears the app's focused widget and both surface fields, then destroys the embedded scroll bar and map list.
    /** Clears the surface fields, then destroys the scroll bar and map list. */
    destroyScenarioScreen() {
      G.data_477994.setFocusedWidget(0);
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.scrollBar.destructSlider();
      this.mapList.clearMaps();
      return; // the original returns a stale value here
    }

    // Original: sub_4648c5 at 0x4648c5
    // The argument is never read.
    // Fills the map list from Maps\*.map, hands the buttons surface to the scroll bar and loads the surfaces.
    // Returns 1 on success, 0 on failure.
    /** Fills the map list, attaches the button surface to the scroll bar, loads bitmaps; returns 1/0. */
    openScenarioScreen() {
      let res = this.mapList.scanMapFiles();
      if (res === 0) {
        // "Scenarion map list loading failed!"
        appendErrorLog("Scenarion map list loading failed!", 0x1e0);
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
        return "Panic";
      }
      if (wantDisplayText !== 0) {
        return item.getDisplayText();
      }
      return item.getMapName();
    }

    // Original: sub_464996 at 0x464996
    // Loads Pics\ScenDisp.bmp into backgroundSurface and Pics\ScenDiBu.bmp into buttonSurface. Returns 1, or 0 on
    // failure.
    /** Applies the palette and loads ScenDisp/ScenDiBu bitmaps into surfaces; returns 1 or 0. */
    loadScenarioSurfaces() {
      let surf = loadPictureSurface("Pics\\ScenDisp.bmp");
      this.backgroundSurface = surf;
      if (surf !== 0) {
        surf = loadPictureSurface("Pics\\ScenDiBu.bmp");
        this.buttonSurface = surf;
        if (surf !== 0) {
          return 1;
        }
      }
      // "Couldn't load surface"
      appendErrorLog("Couldn't load surface", 0);
      return 0;
    }

    // Original: sub_464ae0 at 0x464ae0
    // Sets the scroll bar's range from the map count (max = count - 13 when count > 13, clamping the value), runs the
    // scroll bar's auto-repeat, blits ScenDisp.bmp, the static button strip and the hovered button from ScenDiBu.bmp,
    // a column of 7-pixel steps for the selected index, then draws the selected ScenarioText record's name, story
    // and objective lines, and finally its map name. Returns 0.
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
      blitRect.left = 0;
      blitRect.top = 0;
      blitRect.right = 0x320;
      blitRect.bottom = 0x258;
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
      ebx = backBuffer.drawSurface(this.backgroundSurface, blitRect, 0, 0);
      blitRect.left = 0;
      blitRect.top = 0xa8;
      blitRect.right = 0xc8;
      blitRect.bottom = 0xd2;
      ebx = this;
      backBuffer.drawSurface(ebx.buttonSurface, blitRect, SCEN_BUTTONS[0].left, SCEN_BUTTONS[0].top);
      eax = ebx.hoveredButton;
      if (eax === 0) {
        blitRect.left = 0;
        blitRect.top = 0;
        blitRect.right = 0xc8;
        blitRect.bottom = 0x2a;
        backBuffer.drawSurface(this.buttonSurface, blitRect, SCEN_BUTTONS[this.hoveredButton].left, SCEN_BUTTONS[this.hoveredButton].top);
      } else if (eax === 1) {
        blitRect.left = 0;
        blitRect.top = 0x54;
        blitRect.right = 0xc8;
        blitRect.bottom = 0x7e;
        backBuffer.drawSurface(ebx.buttonSurface, blitRect, SCEN_BUTTONS[ebx.hoveredButton].left, SCEN_BUTTONS[ebx.hoveredButton].top);
      }
      blitRect.left = 0x2de;
      blitRect.top = 0x19c;
      blitRect.right = 0x303;
      blitRect.bottom = 0x1a3;
      eax = this;
      if ((eax.selectedScenario | 0) > 0) {
        let stepY = 0;
        let stepEnd: any;
        do {
          backBuffer.drawSurface(this.backgroundSurface, blitRect, 0x2de, (0x195 - stepY) | 0);
          stepY = (stepY + 7) | 0;
          stepEnd = Math.imul(eax.selectedScenario, 7);
        } while (stepEnd > stepY);
      }
      drawShadowedTextAligned(backBuffer, G.data_4e3a2c[this.selectedScenario].field_0x0, 0x19a, 0x46, 0x2bc, 0x68, 2);
      let lineOff = 0;                                    // byte offset into the story lines
      let textY = 0x6d;
      do {
        const storyLine = G.data_4e3a2c[this.selectedScenario].field_0x4[lineOff >> 2];
        if (storyLine !== 0) {
          drawShadowedTextAligned(backBuffer, storyLine, 0xb7, textY, 0x20d, 3, 0);
        }
        lineOff = (lineOff + 4) | 0;
        textY = (textY + 0xf) | 0;
      } while (ult(lineOff, 0x38));
      lineOff = 0;                                        // byte offset into the objective lines
      textY = 0x165;
      do {
        const objLine = G.data_4e3a2c[this.selectedScenario].field_0x3c[lineOff >> 2];
        if (objLine !== 0) {
          drawShadowedTextAligned(backBuffer, objLine, 0xb7, textY, 0x20d, 3, 0);
        }
        lineOff = (lineOff + 4) | 0;
        textY = (textY + 0xf) | 0;
      } while (ult(lineOff, 0xc));
      drawShadowedTextAligned(backBuffer, G.data_4e3a2c[this.selectedScenario].field_0x48, 0xb3, 0x1a5, 0x20d, 2, 0);
      return 0;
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
      if (!(eax < SCEN_INDEX_UP.left) && !(eax > SCEN_INDEX_UP.right)) {
        eax = my;
        if (!(eax < SCEN_INDEX_UP.top) && !(eax > SCEN_INDEX_UP.bottom)) {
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
      if (!(eax < SCEN_INDEX_DOWN.left) && !(eax > SCEN_INDEX_DOWN.right)) {
        if (!(my < SCEN_INDEX_DOWN.top) && my <= SCEN_INDEX_DOWN.bottom) {
          if ((this.selectedScenario | 0) > 0) {
            this.selectedScenario = (this.selectedScenario - 1) | 0;
            G.data_477994.playSound(0, 0);
          }
          return 0;
        }
      }
      const px = eax;
      let btnIndex = 0;
      for (;;) {
        // left <= x <= right, top <= y <= bottom (signed)
        const r = SCEN_BUTTONS[btnIndex];
        if (!(r.left > px) && !(mx > r.right) && !(my < r.top) && !(my > r.bottom)) {
          G.data_477994.playSound(0, 0);
          // RECT: field_0x0 left, field_0x4 top, field_0x8 right, field_0xc bottom
          const blitRect = zeroInit({}, 'W32_RECT');        // stack-local SDK struct
          blitRect.left = 0;
          blitRect.top = (Math.imul(btnIndex, 0x54) + 0x2a) | 0;
          blitRect.right = 0xc8;
          blitRect.bottom = (blitRect.top + 0x2a) | 0;
          primarySurf.drawSurface(this.buttonSurface, blitRect, SCEN_BUTTONS[btnIndex].left, SCEN_BUTTONS[btnIndex].top);
          if (btnIndex === 0) {
            G.data_477994.getConfig().setCurrentEpisode(this.selectedScenario);
            G.data_477994.getConfig().saveConfigFile(CONFIG_FILE_PATH);
          }
          Sleep(0xfa);
          return btnIndex + 1;
        }
        btnIndex = btnIndex + 1;
        if (btnIndex >= 2) {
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
      do {
        // left <= x <= right, top <= y <= bottom (signed)
        const r = SCEN_BUTTONS[i];
        if (!(r.left > mx) && !(uint16(x) > r.right) && !(my < r.top) && !(my > r.bottom)) {
          hovered = i;
        }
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

}

