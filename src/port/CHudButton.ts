// CHudButton.js — embedded HUD command button (0x78 bytes; ctor sub_402010).
// Layout: docs/specs/structs/_layouts.json "CHudButton"; spec UIObjectsBig.md:228-262.
// Elements live at CGameScreen+0x20+0x78*i (i = 0..17).
//
// CHudButton ctor. PseudoC merged it into sub_402000 (decoding the zero padding 0x402000..0x40200f), so it was
// missing from _abi.json / _port_plan.json; the disassembly docs/disasm/capone_text.dis is the evidence.
// Called through __vec_ctor (sub_46b8e8) with ctorVA 0x402010 (CGameScreen sub_4094b0: 18 buttons, stride 0x78).
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { localRef, ugt } from "../runtime/mem.js";
import { GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { crtOperatorDelete, strlen, strncpy, tolower, toupper } from "./crt.js";
import { destructHudButtonBase } from "./free_402000.js";
// </imports>

// CHudButton has no vtable; its member functions are methods of this class (create one with new CHudButton()).
export class CHudButton {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_402010 at 0x402010
    // thiscall (this), plain ret (0x402046), returns this.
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
    // ABI: ecx = this (thiscall, plain `ret`, no stack params).
    /** Clears the button: sprite -1, empty tooltip text, no hotkeys; returns 0. */
    clearCommand(): any {
      this.spriteIndex = -1;
      this.tooltipText[0] = 0;
      const zero = 0;
      this.hotkeyLower = zero;
      this.hotkeyUpper = zero;
      return zero;
    }

    // Original: sub_402070 at 0x402070
    // ABI: ecx = this, s0 = sprite drawer object (passed as ecx to sub_437780); ret 0x4.
    /** Draws the command sprite (next frame if pressed) bottom-centered in the button rect. */
    drawIcon(spriteDrawer: any): any {
      let sprite: any = this.spriteIndex;
      const baseSprite = sprite;
      if (baseSprite < 0) {
        return;                        // eax not set: original returns caller's stale eax
      }
      if (this.isPressed !== 0) {
        sprite = (sprite + 1) | 0;
      }
      const bottomY = (this.y + this.height) | 0;            // y + h
      // signed w/2, truncating
      let centerX: any = (this.width - (this.width >> 31)) >> 1;
      centerX = (centerX + this.x) | 0;
      return spriteDrawer.drawSprite(sprite, centerX, bottomY, -1);
    }

    // Original: sub_4020b2 at 0x4020b2
    // ABI: ecx = this; plain `ret`, no stack params.
    // Draws the word-wrapped tooltip text (+0x10) into the HUD with GDI.
    /** Word-wraps the tooltip text into up to two lines and draws it shadowed on the HUD via GDI. */
    drawTooltipText(): any {
      let line2Len: any = 0;
      let firstPass: any = 1;
      const hdcRef = localRef(0);      // [ebp-0x28] HDC out-param; 0x4020ca: lea eax,[ebp-0x28]; push eax
      // plain ret: the pushed &hdc stays on the stack
      const backSurf = G.data_477994.getBackBuffer();
      // (stack-sharing, §7a: the &hdc pushed at 0x4020cd is the second argument of this call)
      let res: any = backSurf.getDC(hdcRef);
      if (res !== 0) {
        return res;
      }
      const oldColor = SetTextColor(hdcRef.get(), 0x2101010);
      const oldAlign = SetTextAlign(hdcRef.get(), 0);
      const oldBkMode = SetBkMode(hdcRef.get(), firstPass);                    // 0x402109..0x402113 (esi = 1)
      res = G.data_477994.getFont(firstPass);
      const oldFont = SelectObject(hdcRef.get(), res);
      // [ebp-0x10],[ebp-0xc]: Win32 SIZE local for GetTextExtentPoint32A (cx at +0x0, cy at +0x4)
      const psizl = zeroInit({}, 'W32_SIZE');
      const text = this.tooltipText;                                // this+0x10 -> [ebp-0x8]
      let line1Len: any = strlen(text);                                    // strlen(this+0x10)
      let textWidth: any = 0x122;
      psizl.field_0x0 = textWidth;
      let textPtr: any;
      if (textWidth > 0xf8 && line1Len > 0xf) {
        textPtr = text;
        do {
          if (firstPass === 0) {
            let p: any = line1Len;
            do {
              p = (p - 1) | 0;
              line1Len = (line1Len - 1) | 0;
              if (line1Len <= 0xf) break;
            } while (textPtr[p] !== 0x20);
          }
          // GetTextExtentPoint32A(hdc, edi, ebx, &size)
          GetTextExtentPoint32A(hdcRef.get(), textPtr, line1Len, psizl);
          firstPass = 0;
          if (psizl.field_0x0 <= 0xf8) break;
        } while (line1Len > 0xf);
      }
      const lineText = this.tooltipText;                                // this+0x10 -> [ebp-0x4]
      res = strlen(lineText);                                        // strlen(this+0x10)
      if (ugt(res, line1Len)) {
        // strlen(this + ebx + 0x11); second line starts after the break char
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
            // GetTextExtentPoint32A(hdc, edi, ebx, &size); original measures the
            // first line (edi = this+0x10, length ebx) here, not the second line; ported literally.
            GetTextExtentPoint32A(hdcRef.get(), textPtr, line1Len, psizl);
            firstPass = 0;
            if (psizl.field_0x0 <= 0xf8) break;
          } while (line1Len > 0xf);
        }
      }
      // TextOutA(hdc, 0xea, 0x22d, this+0x10, ebx); shadow, line 1
      TextOutA(hdcRef.get(), 0xea, 0x22d, this.tooltipText, line1Len);
      res = line2Len;
      if (res > 0) {
        // TextOutA(hdc, 0xea, 0x23c, this+ebx+0x11, var_14); shadow, line 2
        TextOutA(hdcRef.get(), 0xea, 0x23c, this.tooltipText.subarray(line1Len + 1), res);
      }
      SetTextColor(hdcRef.get(), 0x200ffff);
      // TextOutA(hdc, 0xe8, 0x22b, this+0x10, ebx); line 1
      TextOutA(hdcRef.get(), 0xe8, 0x22b, this.tooltipText, line1Len);
      res = line2Len;
      if (res > 0) {
        // TextOutA(hdc, 0xe8, 0x23a, this+ebx+0x11, var_14); line 2
        TextOutA(hdcRef.get(), 0xe8, 0x23a, this.tooltipText.subarray(line1Len + 1), res);
      }
      SetTextColor(hdcRef.get(), oldColor);
      SetTextAlign(hdcRef.get(), oldAlign);
      SetBkMode(hdcRef.get(), oldBkMode);
      SelectObject(hdcRef.get(), oldFont);
      // surface->vtable[0x68](surface, hdc)
      return backSurf.releaseDC(hdcRef.get());
    }

    // Original: sub_4022e0 at 0x4022e0
    // ABI: ecx = this, s0..s4 = id, x, y, w, h; ret 0x14.
    /** Sets the button id and its screen rectangle; returns height. */
    setIdAndRect(id: any, x: any, y: any, width: any, height: any): any {
      this.buttonId = id | 0;
      this.x = x | 0;
      this.y = y | 0;
      this.width = width | 0;
      this.height = height | 0;
      return height;
    }

    // Original: sub_402306 at 0x402306
    // ABI: ecx = this, s0 (unread), s1 = x, s2 = y, s3 = force flag; ret 0x10.
    /** Returns 1 if (x,y) is inside the rect and the button has a command (or ignoreEmpty set). */
    containsPoint(unused1: any, x: any, y: any, ignoreEmpty: any): any {
      // arg2 ([ebp+0x8]) is never read (ret 0x10 = 4 stack slots).
      if (ignoreEmpty === 0) {
        if (this.spriteIndex < 0) {
          return 0;
        }
      }
      let edge: any = this.x;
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
    // ABI: ecx = this, s0 = command code (low word used), s1 = sprite index, s2 = text ptr (or 0),
    // s3 = hotkey (low word used, movzx); ret 0x10.
    /** Assigns command code, sprite, tooltip text and lower/upper-case hotkey. */
    setCommand(commandCode: any, spriteIndex: any, text: any, hotkey: any): any {
      this.spriteIndex = spriteIndex | 0;
      this.commandCode = (commandCode << 16) >> 16;
      if (text !== 0) {
        // strncpy(this+0x10, text, 0x50)
        strncpy(this.tooltipText, text, 0x50);
      } else {
        this.tooltipText[0] = 0;
      }
      const key = hotkey & 0xffff;
      let keyCase: any = tolower(key);
      this.hotkeyLower = (keyCase << 16) >> 16;
      keyCase = toupper(key);
      this.hotkeyUpper = (keyCase << 16) >> 16;
      return keyCase;
    }

    // Original: sub_414c70 at 0x414c70
    // ABI: ecx = this, s0 = delete flags (byte test & 1); ret 0x4. Element dtor used by
    // __vec_dtor sub_46b7c4 (sub_414c00 / sub_414c20).
    /** Element dtor: runs cleanup and frees the button when flag bit 0 is set; returns this. */
    destroyHudButton(deleteFlags: any): any {
      // call 0x402047. sub_402047 never reads ecx (0x402047..0x40204b),
      // so _abi.json gives it no params; the ecx value is not passed.
      destructHudButtonBase();
      if ((deleteFlags & 0x1) !== 0) {
        crtOperatorDelete(this);                             // operator delete(ebx)
      }
      return this;
    }

    // Original: sub_414d40 at 0x414d40
    // ABI: ecx = this; plain `ret`.
    /** Returns 1 if a command sprite is assigned (sprite index >= 0), else 0. */
    hasCommand(): any {
      const sprite = this.spriteIndex;
      const cf = sprite >>> 31;                           // add eax,eax -> CF = bit 31
      return ((0 - cf) + 1) | 0;                       // 1 if +0x8 >= 0, else 0
    }

    // Original: sub_414d60 at 0x414d60
    // ABI: ecx = this, s0 = pressed state; ret 0x4.
    /** Sets the pressed-state flag; returns it. */
    setPressed(pressed: any): any {
      this.isPressed = pressed | 0;
      return pressed;
    }

    // Original: sub_414dc0 at 0x414dc0
    // ABI: ecx = this; plain `ret`; returns ax only.
    /** Returns the 16-bit command code assigned to the button. */
    getCommandCode(): any {
      // ax-only return: the upper 16 bits of eax are the upper half of `this` (stale).
      return this.commandCode;
    }

    // Original: sub_414e90 at 0x414e90
    // ABI: ecx = this; plain `ret`.
    /** Returns the button's icon sprite index (+0x8). */
    getSpriteIndex(): any {
      return this.spriteIndex;
    }
}

