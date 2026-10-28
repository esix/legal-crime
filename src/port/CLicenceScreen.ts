// The licence-number screen: seven numeric input fields in a focus ring; when the numbers pass the checksum the
// OK button writes them to LCData.bin; Cancel sets the low word of G.versionAndUnlicensedFlag instead.
// Original: size 0x228, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cbyte, setLo16, uint16, ult } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { atol, crtVecCtor, crtVecDtor, format, strcmp } from "./crt.ts";
import { writeTextFile } from "./gameFiles.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { drawShadowedTextAligned } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { ALIGNED_TEXT_COLOR, ALIGN_CENTER, FONT } from "./textStyle.ts";
import { Rect } from "./classes.ts";
import type { Surface } from "../host/display.ts";
import type { CTextWidget } from "./classes.ts";
// </imports>

// Original: sub_45d060 at 0x45d060
// The vector destructor of the screen's array of 7 CTextWidgets (a JS Array); only destroyLicenceScreen calls it.
/** Destroys CLicenceScreen's array of 7 embedded CTextWidgets. */
function destroyLicenceTextWidgets(widgets: CTextWidget[]): void {
  // element destructor: sub_45d080
  crtVecDtor(widgets, 0x48, 7, (widget: CTextWidget, flags: number) => widget.destroyArrayElement(flags));
}

// CLicenceScreen has no vtable; its member functions are methods of this class (create one with new CLicenceScreen()).
export class CLicenceScreen {
    // Fields in layout order (runtime/layouts.ts "CLicenceScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;
    declare isLicenceValid: number;
    declare licenceNumbers: Int32Array;
    declare numberInputs: CTextWidget[];
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45c600 at 0x45c600
    // Builds the 7 CTextWidget input fields (vector ctor), clears the surfaces/hover/valid flag and the 7 licence
    // numbers, places each field at x 0x194 with y 0xb6 + 0x2c*i, links them into a ring 0→1→…→6→0, focuses element
    // 0. Returns this.
    /** Constructor: builds the 7 licence input fields in a focus ring and clears state. */
    initLicenceScreen(): this {
      // CTextWidget ctor on each of the 7 fields
      crtVecCtor(this.numberInputs, 0x48, 7, (widget: CTextWidget) => widget.initTextWidget(), 0);
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.isLicenceValid = 0;
      let i = 0;
      do {
        this.licenceNumbers[i] = 0;
        i = i + 1;
      } while (i < 7);
      // char buffer, 0x14 bytes
      const emptyText = format("0");
      // Element 0
      const input0 = this.numberInputs[0];
      input0.configureTextBox(0xb, 0x194, 0xb6, 0xb4, FONT.ARIAL24_BOLD, 0x18);
      input0.setText(emptyText);
      input0.setFocused(1);
      const input1 = this.numberInputs[1];
      input0.setNextWidget(input1);
      const input6 = this.numberInputs[6];
      input0.setPrevWidget(input6);
      // Element 1
      input1.configureTextBox(0xb, 0x194, 0xe2, 0xb4, FONT.ARIAL24_BOLD, 0x18);
      input1.setText(emptyText);
      input1.setFocused(0);
      const input2 = this.numberInputs[2];
      input1.setNextWidget(input2);
      input1.setPrevWidget(input0);
      // Element 2
      input2.configureTextBox(0xb, 0x194, 0x10e, 0xb4, FONT.ARIAL24_BOLD, 0x18);
      input2.setText(emptyText);
      input2.setFocused(0);
      const input3 = this.numberInputs[3];
      input2.setNextWidget(input3);
      input2.setPrevWidget(input1);
      // Element 3
      input3.configureTextBox(0xb, 0x194, 0x13a, 0xb4, FONT.ARIAL24_BOLD, 0x18);
      input3.setText(emptyText);
      input3.setFocused(0);
      const input4 = this.numberInputs[4];
      input3.setNextWidget(input4);
      input3.setPrevWidget(input2);
      // Element 4
      input4.configureTextBox(0xb, 0x194, 0x166, 0xb4, FONT.ARIAL24_BOLD, 0x18);
      input4.setText(emptyText);
      input4.setFocused(0);
      const input5 = this.numberInputs[5];
      input4.setNextWidget(input5);
      input4.setPrevWidget(input3);
      // Element 5
      input5.configureTextBox(0xb, 0x194, 0x192, 0xb4, FONT.ARIAL24_BOLD, 0x18);
      input5.setText(emptyText);
      input5.setFocused(0);
      input5.setNextWidget(input6);
      input5.setPrevWidget(input4);
      // Element 6
      input6.configureTextBox(0xb, 0x194, 0x1be, 0xb4, FONT.ARIAL24_BOLD, 0x18);
      input6.setText(emptyText);
      input6.setFocused(0);
      input6.setNextWidget(input0);
      input6.setPrevWidget(input5);
      G.app.setFocusedWidget(input0);
      return this;
    }

    // Original: sub_45c920 at 0x45c920
    /** Loads the licence screen surfaces; returns 1 on success, 0 on failure. */
    openScreen() {
      const loaded = this.loadSurfaces();
      return loaded !== 0 ? 1 : 0;   // (the loader returns 0 or 1)
    }

    // Original: sub_45c946 at 0x45c946
    // Loads Pics\Licence.bmp into backgroundSurface and Pics\LicencB.bmp into buttonSurface. Returns 1, or 0 on
    // failure.
    /** Loads Licence.bmp and LicencB.bmp surfaces (and palette); returns 1 or 0. */
    loadSurfaces() {
      let surf = loadPictureSurface("Pics\\Licence.bmp");
      this.backgroundSurface = surf;
      if (surf === 0) {
        appendErrorLog("Couldn't load surface Pics\\Licence.bmp", 0);
        return 0;
      }
      surf = loadPictureSurface("Pics\\LicencB.bmp");
      this.buttonSurface = surf;
      if (surf === 0) {
        appendErrorLog("Couldn't load surface Pics\\LicencB.bmp", 0);
        return 0;
      }
      return 1;
    }

    // Original: sub_45cab2 at 0x45cab2
    // Blits the background; for each of the 7 fields parses its text with atol into licenceNumbers[i], re-formats it
    // with "%ld" and writes the result back into the field when it differs (unless both the number is 0 and the text
    // is empty), and draws the field. Then recomputes isLicenceValid from the checksum, blits the accept button (if
    // valid) and the hovered button, and draws string-table text 0xa/0. Returns 0 (no back buffer), this (a surface
    // missing) or 0 once drawn; the only caller ignores it.
    /** Draws background and fields, parses licence numbers and updates the valid flag. */
    drawScreen() {
      const backBuffer = G.app.getBackBuffer();
      let res: any = 0;
      const srcRect = new Rect();
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x320;
      srcRect.bottom = 0x258;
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
      backBuffer.drawSurface(this.backgroundSurface, srcRect, 0, 0);
      // char buffer, 0x14 bytes
      let numText = "";
      let i = 0;
      do {
        const input = this.numberInputs[i];
        const n = atol(input.getText());
        this.licenceNumbers[i] = n | 0;
        numText = format("%ld", n);
        const r = strcmp(numText, this.numberInputs[i].getText());
        if (r !== 0) {
          if (this.licenceNumbers[i] !== 0 || cbyte(this.numberInputs[i].getText(), 0) !== 0) {
            input.setText(numText);
          }
        }
        const w = this.numberInputs[i];
        w.draw();
        i = i + 1;
      } while (i < 7);
      res = this;
      const first = this.licenceNumbers[0];
      let valid = false;
      if (first > 0x3e7 && !(first < 0x9c4)) {
        let checksum = 0;
        let k = 1;
        // byte offset of licenceNumbers[1]
        let off = 4;
        do {
          const sgn = k >> 31;
          const odd = sgn + ((k ^ sgn) & 1);
          const v = this.licenceNumbers[off >> 2];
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
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 0xc6;
        srcRect.bottom = 0x2a;
        res = backBuffer.drawSurface(res.buttonSurface, srcRect, 0x66, 0x217);
      }
      res = this;
      const hovered = res.hoveredButton;
      if (hovered === 0) {
        srcRect.left = 0;
        srcRect.top = 0x2a;
        srcRect.right = 0xc6;
        srcRect.bottom = 0x54;
        res = backBuffer.drawSurface(this.buttonSurface, srcRect, 0x66, 0x217);
      } else if (hovered === 1) {
        srcRect.left = 0;
        srcRect.top = 0x54;
        srcRect.right = 0xc6;
        srcRect.bottom = 0x7e;
        res = backBuffer.drawSurface(res.buttonSurface, srcRect, 0x1f6, 0x217);
      }
      const str = G.stringTable.getString(TEXT_GROUP.LICENCE, 0);   // "For a license number contact http://www.byteench..."
      drawShadowedTextAligned(backBuffer, str, 0x190, 0x244, 0x30c, FONT.ARIAL16_BOLD + ALIGN_CENTER, ALIGNED_TEXT_COLOR.YELLOW);
      return 0;
    }

    // Original: sub_45c8b1 at 0x45c8b1
    // Clears both surface fields, then destroys the 7 embedded widgets.
    /** Clears both surface fields, then destroys the seven input widgets. */
    destroyLicenceScreen() {
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      destroyLicenceTextWidgets(this.numberInputs);
      return;
    }

    // Original: sub_45cd91 at 0x45cd91
    // x and y are used as unsigned 16-bit values.
    // A click on one of the 7 fields moves the focus to it (returns 0). Otherwise, inside y∈(0x217,0x241): button 0
    // (x∈(0x66,0x12c), only when isLicenceValid is set) writes the 7 numbers to "LCData.bin" and returns 1 (0 if the
    // file cannot be written); button 1 (x∈(0x1f6,0x2bc)) sets the low word of G.versionAndUnlicensedFlag to 1 and returns 2. Anything else returns 0.
    /** Focuses a clicked field, or handles OK (writes LCData.bin, returns 1) and Cancel (returns 2). */
    handleMouseDown(x: number, y: number) {
      const primary = G.app.getPrimarySurface();
      const my = uint16(y);
      const mx = uint16(x);
      let i = 0;
      do {
        if (this.numberInputs[i].containsPoint(mx, my) !== 0) {
          const focused = G.app.getFocusedWidget();
          if (focused !== 0) {
            focused.setFocused(0);
          }
          const input = this.numberInputs[i];
          G.app.setFocusedWidget(input);
          input.setFocused(1);
          G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
          return 0;
        }

        i = i + 1;
      } while (i < 7);
      let coord = uint16(y);
      if (coord <= 0x217) {
        return 0;
      }
      if (coord >= 0x241) {
        return 0;
      }
      if (this.isLicenceValid !== 0) {
        coord = uint16(x);
        if (coord > 0x66 && coord < 0x12c) {
          G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
          const srcRect = new Rect();
          srcRect.left = 0;
          srcRect.top = 0x7e;
          srcRect.right = 0xc6;
          srcRect.bottom = 0xa8;
          primary.drawSurface(this.buttonSurface, srcRect, 0x66, 0x217);
          const text = format("%ld %ld %ld %ld %ld %ld %ld\n", this.licenceNumbers[0], this.licenceNumbers[1], this.licenceNumbers[2],
            this.licenceNumbers[3], this.licenceNumbers[4], this.licenceNumbers[5], this.licenceNumbers[6]);
          if (!writeTextFile("LCData.bin", text)) {
            return 0;
          }
          Sleep(0xfa);
          return 1;
        }
      }
      coord = uint16(x);
      if (coord <= 0x1f6) {
        return 0;
      }
      if (coord >= 0x2bc) {
        return 0;
      }
      G.versionAndUnlicensedFlag = setLo16(G.versionAndUnlicensedFlag, 1);
      G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
      const srcRect = new Rect();
      srcRect.left = 0;
      srcRect.top = 0xa8;
      srcRect.right = 0xc6;
      srcRect.bottom = 0xd2;
      primary.drawSurface(this.buttonSurface, srcRect, 0x1f6, 0x217);
      Sleep(0xfa);
      return 2;
    }

    // Original: sub_45cfb0 at 0x45cfb0
    // x and y are used as unsigned 16-bit values. Hit-tests the two buttons inside y∈(0x217,0x241): button 0
    // x∈(0x66,0x12c) only when isLicenceValid is set, button 1 x∈(0x1f6,0x2bc) (tested after button 0, so it wins).
    // Plays OverButton.wav when the hovered button changes to another button and stores the result (-1 none) in
    // hoveredButton.
    /** Tracks the hovered button and plays a sound when it changes. */
    handleMouseMove(x: number, y: number) {
      const mx = uint16(x);
      let hover = -1;
      const my = uint16(y);
      if (my > 0x217 && my < 0x241) {
        if (this.isLicenceValid !== 0 && mx > 0x66 && mx < 0x12c) {
          hover = 0;
        }

        if (mx > 0x1f6 && mx < 0x2bc) {
          hover = 1;
        }
      }
      if (hover !== -1 && this.hoveredButton !== hover) {
        G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
      }
      this.hoveredButton = hover;
      return;
    }

}

