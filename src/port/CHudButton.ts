// A command button in the HUD command panel: id, rectangle, command code, sprite, tooltip text and hotkeys.
// The game screen embeds an array of 18 of them.
// Original: size 0x78, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { localRef, ugt } from "../runtime/mem.js";
import { GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { crtOperatorDelete, strlen, strncpy, tolower, toupper } from "./crt.js";
import { emptyHudButtonBaseDtor } from "./trivial.js";
// </imports>
import type { CTileSet } from "./classes.ts";

export class CHudButton {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_402010 at 0x402010
    /** Ctor: zeroes id/command, sets 30x30 rect, sprite -1, empty text and hotkeys; returns this. */
    initHudButton(): any {
      const zero = 0;
      this.buttonId = zero;
      this.commandCode = zero;
      this.x = zero;
      this.y = zero;
      const size = 0x1e;
      this.width = size;
      this.height = size;
      this.spriteIndex = -1;
      this.isPressed = zero;
      this.tooltipText[0] = zero;
      this.hotkeyLower = zero;
      this.hotkeyUpper = zero;
      return this;
    }

    // Original: sub_402050 at 0x402050
    /** Clears the button: sprite -1, empty tooltip text, no hotkeys; returns 0. */
    clearCommand() {
      this.spriteIndex = -1;
      this.tooltipText[0] = 0;
      const zero = 0;
      this.hotkeyLower = zero;
      this.hotkeyUpper = zero;
      return zero;
    }

    // Original: sub_402070 at 0x402070
    /** Draws the command sprite (next frame if pressed) bottom-centered in the button rect. */
    drawIcon(spriteDrawer: CTileSet) {
      let sprite = this.spriteIndex;
      const baseSprite = sprite;
      if (baseSprite < 0) {
        return;                        // the original returns a stale value here
      }
      if (this.isPressed !== 0) {
        sprite = (sprite + 1) | 0;
      }
      const bottomY = (this.y + this.height) | 0;            // y + h
      // signed w/2, truncating
      let centerX = (this.width - (this.width >> 31)) >> 1;
      centerX = (centerX + this.x) | 0;
      return spriteDrawer.drawSprite(sprite, centerX, bottomY, -1);
    }

    // Original: sub_4020b2 at 0x4020b2
    /** Word-wraps the tooltip text into up to two lines and draws it shadowed on the HUD via GDI. */
    drawTooltipText() {
      let line2Len = 0;
      let firstPass = 1;
      const hdcRef = localRef(0);      // HDC out-param
      const backSurf = G.data_477994.getBackBuffer();
      let res = backSurf.getDC(hdcRef);
      if (res !== 0) {
        return res;
      }
      const oldColor = SetTextColor(hdcRef.get(), 0x2101010);
      const oldAlign = SetTextAlign(hdcRef.get(), 0);
      const oldBkMode = SetBkMode(hdcRef.get(), firstPass);                    // firstPass is 1 here
      res = G.data_477994.getFont(firstPass);
      const oldFont = SelectObject(hdcRef.get(), res);
      // Win32 SIZE for GetTextExtentPoint32A (cx at +0x0, cy at +0x4)
      const psizl = zeroInit({}, 'W32_SIZE');
      const text = this.tooltipText;
      let line1Len = strlen(text);
      let textWidth = 0x122;
      psizl.field_0x0 = textWidth;
      let textPtr;
      if (textWidth > 0xf8 && line1Len > 0xf) {
        textPtr = text;
        do {
          if (firstPass === 0) {
            let p = line1Len;
            do {
              p = (p - 1) | 0;
              line1Len = (line1Len - 1) | 0;
              if (line1Len <= 0xf) break;
            } while (textPtr[p] !== 0x20);
          }
          GetTextExtentPoint32A(hdcRef.get(), textPtr, line1Len, psizl);
          firstPass = 0;
          if (psizl.field_0x0 <= 0xf8) break;
        } while (line1Len > 0xf);
      }
      const lineText = this.tooltipText;
      res = strlen(lineText);
      if (ugt(res, line1Len)) {
        // second line starts after the break char
        line2Len = strlen(this.tooltipText.subarray(line1Len + 1));
        textWidth = 0x122;
        psizl.field_0x0 = textWidth;
        firstPass = 1;
        if (textWidth > 0xf8 && line1Len > 0xf) {
          textPtr = lineText;
          do {
            if (firstPass === 0) {
              line2Len = (line2Len - 1) | 0;
            }
            // The original measures the first line here, not the second line; ported literally.
            GetTextExtentPoint32A(hdcRef.get(), textPtr, line1Len, psizl);
            firstPass = 0;
            if (psizl.field_0x0 <= 0xf8) break;
          } while (line1Len > 0xf);
        }
      }
      // shadow, line 1
      TextOutA(hdcRef.get(), 0xea, 0x22d, this.tooltipText, line1Len);
      res = line2Len;
      if (res > 0) {
        // shadow, line 2
        TextOutA(hdcRef.get(), 0xea, 0x23c, this.tooltipText.subarray(line1Len + 1), res);
      }
      SetTextColor(hdcRef.get(), 0x200ffff);
      // line 1
      TextOutA(hdcRef.get(), 0xe8, 0x22b, this.tooltipText, line1Len);
      res = line2Len;
      if (res > 0) {
        // line 2
        TextOutA(hdcRef.get(), 0xe8, 0x23a, this.tooltipText.subarray(line1Len + 1), res);
      }
      SetTextColor(hdcRef.get(), oldColor);
      SetTextAlign(hdcRef.get(), oldAlign);
      SetBkMode(hdcRef.get(), oldBkMode);
      SelectObject(hdcRef.get(), oldFont);
      return backSurf.releaseDC(hdcRef.get());
    }

    // Original: sub_4022e0 at 0x4022e0
    /** Sets the button id and its screen rectangle; returns height. */
    setIdAndRect(id: number, x: number, y: number, width: number, height: number) {
      this.buttonId = id | 0;
      this.x = x | 0;
      this.y = y | 0;
      this.width = width | 0;
      this.height = height | 0;
      return height;
    }

    // Original: sub_402306 at 0x402306
    // The first argument is never read.
    /** Returns 1 if (x,y) is inside the rect and the button has a command (or ignoreEmpty set). */
    containsPoint(unused1: CTileSet, x: number, y: number, ignoreEmpty: number) {
      if (ignoreEmpty === 0) {
        if (this.spriteIndex < 0) {
          return 0;
        }
      }
      let edge = this.x;
      if (edge > x) return 0;
      edge = (edge + this.width) | 0;
      if (edge <= x) return 0;
      edge = this.y;
      if (edge > y) return 0;
      edge = (edge + this.height) | 0;
      if (edge <= y) return 0;
      return 1;
    }

    // Original: sub_402374 at 0x402374
    // Only the low 16 bits of the command code and the hotkey are used; text may be 0.
    /** Assigns command code, sprite, tooltip text and lower/upper-case hotkey. */
    setCommand(commandCode: number, spriteIndex: number, text: any, hotkey: number) {
      this.spriteIndex = spriteIndex | 0;
      this.commandCode = (commandCode << 16) >> 16;
      if (text !== 0) {
        strncpy(this.tooltipText, text, 0x50);
      } else {
        this.tooltipText[0] = 0;
      }
      const key = hotkey & 0xffff;
      let keyCase = tolower(key);
      this.hotkeyLower = (keyCase << 16) >> 16;
      keyCase = toupper(key);
      this.hotkeyUpper = (keyCase << 16) >> 16;
      return keyCase;
    }

    // Original: sub_414c70 at 0x414c70
    // Used by the array destructor of the game screen's button array.
    /** Element dtor: runs cleanup and frees the button when flag bit 0 is set; returns this. */
    destroyHudButton(deleteFlags: number) {
      // The base destructor is empty and does not read this.
      emptyHudButtonBaseDtor();
      if ((deleteFlags & 1) !== 0) {
        crtOperatorDelete(this);
      }
      return this;
    }

    // Original: sub_414d40 at 0x414d40
    /** Returns 1 if a command sprite is assigned (sprite index >= 0), else 0. */
    hasCommand() {
      const sprite = this.spriteIndex;
      const cf = sprite >>> 31;
      return (0 - cf) + 1;                       // 1 if spriteIndex >= 0, else 0
    }

    // Original: sub_414d60 at 0x414d60
    /** Sets the pressed-state flag; returns it. */
    setPressed(pressed: number) {
      this.isPressed = pressed | 0;
      return pressed;
    }

    // Original: sub_414dc0 at 0x414dc0
    /** Returns the 16-bit command code assigned to the button. */
    getCommandCode() {
      // The original returns only 16 bits; the upper half of the return register is stale.
      return this.commandCode;
    }

    // Original: sub_414e90 at 0x414e90
    /** Returns the button's icon sprite index. */
    getSpriteIndex() {
      return this.spriteIndex;
    }
}

