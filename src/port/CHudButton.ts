// A command button in the HUD command panel: id, rectangle, command code, sprite, tooltip text and hotkeys.
// The game screen embeds an array of 18 of them.
// Original: size 0x78, no vtable.
// <imports>
import { drawText, textWidth } from "../host/draw.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { int16, ugt } from "../runtime/mem.ts";
import { cString, crtOperatorDelete, tolower, toupper } from "./crt.ts";
import { FONT } from "./textStyle.ts";
import { emptyHudButtonBaseDtor } from "./trivial.ts";
import type { Surface } from "../host/display.ts";
import type { CText } from "../runtime/mem.ts";
// </imports>
import type { CTileSet } from "./classes.ts";

export class CHudButton {
    // Fields in layout order (runtime/layouts.ts "CHudButton").
    declare buttonId: number;
    declare commandCode: number;
    declare spriteIndex: number;
    declare isPressed: number;
    declare tooltipText: string;
    // Stored, never read (the original's only reader, sub_402346, has no caller); the keys are KEY_ACTIONS in
    // gameScreen/keyboard.ts.
    declare hotkeyLower: number;
    declare hotkeyUpper: number;
    declare x: number;
    declare y: number;
    declare width: number;
    declare height: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_402010 at 0x402010
    /** Ctor: zeroes id/command, sets 30x30 rect, sprite -1, empty text and hotkeys; returns this. */
    initHudButton(): this {
      this.buttonId = 0;
      this.commandCode = 0;
      this.x = 0;
      this.y = 0;
      this.width = 0x1e;
      this.height = 0x1e;
      this.spriteIndex = -1;
      this.isPressed = 0;
      this.tooltipText = "";
      this.hotkeyLower = 0;
      this.hotkeyUpper = 0;
      return this;
    }

    // Original: sub_402050 at 0x402050
    /** Clears the button: sprite -1, empty tooltip text, no hotkeys; returns 0. */
    clearCommand() {
      this.spriteIndex = -1;
      this.tooltipText = "";
      this.hotkeyLower = 0;
      this.hotkeyUpper = 0;
      return 0;
    }

    // Original: sub_402070 at 0x402070
    /** Draws the command sprite (next frame if pressed) bottom-centered in the button rect. */
    drawIcon(spriteDrawer: CTileSet) {
      let sprite = this.spriteIndex;
      const baseSprite = sprite;
      if (baseSprite < 0) {
        return;
      }
      if (this.isPressed !== 0) {
        sprite = (sprite + 1) | 0;
      }
      const bottomY = (this.y + this.height) | 0;            // y + h
      // signed w/2, truncating (width is an int32)
      let centerX = (this.width / 2) | 0;
      centerX = (centerX + this.x) | 0;
      return spriteDrawer.drawSprite(sprite, centerX, bottomY, -1);
    }

    // Original: sub_4020b2 at 0x4020b2
    /** Word-wraps the tooltip text into up to two lines and draws it shadowed on the HUD. */
    drawTooltipText() {
      let line2Len = 0;
      let firstPass = 1;
      const backSurf = G.app.getBackBuffer() as Surface;
      const font = G.app.getFont(FONT.ARIAL16);
      const text = this.tooltipText;
      let line1Len = text.length;
      let lineWidth = 0x122;
      let textPtr;
      if (lineWidth > 0xf8 && line1Len > 0xf) {
        textPtr = text;
        do {
          if (firstPass === 0) {
            let p = line1Len;
            do {
              p = (p - 1) | 0;
              line1Len = (line1Len - 1) | 0;
              if (line1Len <= 0xf) break;
            } while (textPtr[p] !== " ");
          }
          lineWidth = textWidth(font, textPtr, line1Len);
          firstPass = 0;
          if (lineWidth <= 0xf8) break;
        } while (line1Len > 0xf);
      }
      const lineText = this.tooltipText;
      let res = lineText.length;
      if (ugt(res, line1Len)) {
        // second line starts after the break char
        line2Len = this.tooltipText.slice(line1Len + 1).length;
        // This second wrap loop always ends after one pass: it measures the first line again, which the loop above
        // left fitting (or at most 0xf characters long), so line2Len is never shortened. (The `lineWidth > 0xf8`
        // tests here and above are always true: lineWidth was just set to 0x122.)
        lineWidth = 0x122;
        firstPass = 1;
        if (lineWidth > 0xf8 && line1Len > 0xf) {
          textPtr = lineText;
          do {
            if (firstPass === 0) {
              line2Len = (line2Len - 1) | 0;
            }
            // The original measures the first line here, not the second line; ported literally.
            lineWidth = textWidth(font, textPtr, line1Len);
            firstPass = 0;
            if (lineWidth <= 0xf8) break;
          } while (line1Len > 0xf);
        }
      }
      const shadowColor = 0x101010;
      const textColor = 0x00ffff;
      // shadow, line 1
      drawText(backSurf, this.tooltipText, line1Len, 0xea, 0x22d, font, shadowColor);
      if (line2Len > 0) {
        // shadow, line 2
        drawText(backSurf, this.tooltipText.slice(line1Len + 1), line2Len, 0xea, 0x23c, font, shadowColor);
      }
      // line 1
      drawText(backSurf, this.tooltipText, line1Len, 0xe8, 0x22b, font, textColor);
      if (line2Len > 0) {
        // line 2
        drawText(backSurf, this.tooltipText.slice(line1Len + 1), line2Len, 0xe8, 0x23a, font, textColor);
      }
      return 0;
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
    setCommand(commandCode: number, spriteIndex: number, text: CText | 0, hotkey: number) {
      this.spriteIndex = spriteIndex | 0;
      this.commandCode = int16(commandCode);
      if (text !== 0) {
        this.tooltipText = cString(text).slice(0, 0x50);     // strncpy into char[0x50]
      } else {
        this.tooltipText = "";
      }
      const key = hotkey & 0xffff;
      let keyCase = tolower(key);
      this.hotkeyLower = int16(keyCase);
      keyCase = toupper(key);
      this.hotkeyUpper = int16(keyCase);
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
      return (this.spriteIndex >>> 31) === 0 ? 1 : 0;   // the sign bit clear: spriteIndex >= 0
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

