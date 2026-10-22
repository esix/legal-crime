// CTextWidget2 — vtable 0x476658, base CTextWidgetBase, size 0xa0 (embedded only).
// Scroll bar / slider widget (UIObjectsSmall.md §14; _layouts.json "CTextWidget2").
// Fields: +0x14 min, +0x18 max, +0x1c value, +0x20 step, +0x24 orientation, +0x28 track origin,
// +0x2c track length, +0x30..+0x3c bar rect, +0x40/+0x50/+0x60/+0x70/+0x80 embedded RECTs
// (nested objects, members field_0x0..field_0xc), +0x90 source surface, +0x94 tick, +0x98 pressed part,
// +0x9c step mode.
// Helper (not in the original): one iteration body of the ctor zeroing loop 0x406a15..0x406a26.
// `off` is the byte offset (relative to this) of the 16-byte group written by
// `mov [edx+0x30],0; mov [edx+0x34],0; mov [edx+0x38],0; mov [ebx],0` with edx = this + (ebx - edi).
// Group 0x30 is the four bar-rect scalars +0x30..+0x3c; groups 0x40..0x80 are the embedded RECTs.
// <imports>
import { G } from "../runtime/globals.js";
import { idiv32, ugt } from "../runtime/mem.js";
import { CTextWidgetBase, setClass } from "./classes.ts";
import { readTickCount } from "./free_407e51.js";
// </imports>

function ctorZeroGroup16(obj: any, off: any) {
  if (off === 0x30) {
    obj.field_0x30 = 0;
    obj.field_0x34 = 0;
    obj.field_0x38 = 0;
    obj.field_0x3c = 0;
    return;
  }
  const r = obj['field_0x' + off.toString(16)];   // embedded RECT at this+off (UIObjectsSmall.md §14)
  r.field_0x0 = 0;
  r.field_0x4 = 0;
  r.field_0x8 = 0;
  r.field_0xc = 0;
}

// vtable 0x476658
export class CTextWidget2 extends CTextWidgetBase {
    // Original: sub_406a95 at 0x406a95
    // vtable 0x476658 slot +0x0 (draw). __thiscall: ecx = this (mov edi, ecx @0x406a9b), plain `ret` (0x406bf8).
    // Blits the buttons, thumb and pressed-button rects from surface +0x90 onto the back surface
    // (APP+8, sub_41ab62) through the COM method vt+0x1c (BltFast(this, x, y, src, rect*, 0x10)).
    // Returns eax: the sub_41ab62 result on the early exits, otherwise the last BltFast result.
    draw(): any {
      let result: any = G.data_477994.getBackBuffer();
      const backBuffer = result;
      let ecx: any = (this.maxValue - this.minValue) | 0;
      if (ecx === 0) {
        return result;
      }
      ecx = this.sourceSurface;
      if (!ecx) {
        return result;
      }
      let edx: any = this.decButtonSrcRect.field_0x0;
      if (edx !== this.decButtonSrcRect.field_0x8 && this.pressedPart !== 2) {
        result = backBuffer.bltFast(this.barLeft, this.barTop, ecx, this.decButtonSrcRect, 0x10);
      } else {
        ecx = this.decButtonPressedSrcRect.field_0x0;
        if (ecx !== this.decButtonPressedSrcRect.field_0x8 && this.pressedPart === 2) {
          result = backBuffer.bltFast(this.barLeft, this.barTop, this.sourceSurface, this.decButtonPressedSrcRect, 0x10);
        }
      }
      let span: any;
      if (this.isVertical !== 0) {
        result = this.currentValue;
        ecx = this.minValue;
        result = (result - ecx) | 0;
        result = Math.imul(result, this.trackLength);
        span = this.maxValue;
        span = (span - ecx) | 0;
        result = idiv32(result, span, 0x406b37);
        result = (result + this.trackOrigin) | 0;
        result = backBuffer.bltFast(this.barLeft, result, this.sourceSurface, this.thumbSrcRect, 0x10);
      } else {
        // same thumb position formula
        result = this.currentValue;
        ecx = this.minValue;
        result = (result - ecx) | 0;
        result = Math.imul(result, this.trackLength);
        span = this.maxValue;
        span = (span - ecx) | 0;
        result = idiv32(result, span, 0x406b69);
        result = (result + this.trackOrigin) | 0;
        result = backBuffer.bltFast(result, this.barTop, this.sourceSurface, this.thumbSrcRect, 0x10);
      }
      ecx = this.incButtonSrcRect.field_0x0;
      edx = this.incButtonSrcRect.field_0x8;
      if (ecx !== edx && this.pressedPart !== 3) {
        result = this.barBottom;
        span = this.incButtonSrcRect.field_0xc;
        span = (span - this.incButtonSrcRect.field_0x4) | 0;
        result = (result - span) | 0;
        const y = result;
        result = this.barRight;
        edx = (edx - ecx) | 0;
        result = (result - edx) | 0;
        result = backBuffer.bltFast(result, y, this.sourceSurface, this.incButtonSrcRect, 0x10);
        return result;
      }
      ecx = this.incButtonPressedSrcRect.field_0x0;
      if (ecx === this.incButtonPressedSrcRect.field_0x8) {
        return result;
      }
      if (this.pressedPart !== 3) {
        return result;
      }
      ecx = this.barBottom;
      edx = this.incButtonSrcRect.field_0xc;
      edx = (edx - this.incButtonSrcRect.field_0x4) | 0;
      ecx = (ecx - edx) | 0;
      const y_1 = ecx;
      ecx = this.barRight;
      edx = this.incButtonSrcRect.field_0x8;
      edx = (edx - this.incButtonSrcRect.field_0x0) | 0;
      ecx = (ecx - edx) | 0;
      result = backBuffer.bltFast(ecx, y_1, this.sourceSurface, this.incButtonPressedSrcRect, 0x10);
      return result;
    }

    // Original: sub_406a34 at 0x406a34
    // Non-virtual dtor body. __thiscall: ecx = this (spilled @0x406a38), plain `ret` (0x406a47). Returns this (eax).
    // The `push eax` @0x406a37 only reserves the local [ebp-0x4]; eax is not a param.
    /** Non-virtual dtor body: restores the slider vtable and returns this. */
    destructSlider(): any {
      setClass(this, CTextWidget2);
      return this;
    }

    // Original: sub_406a48 at 0x406a48
    // Auto-repeat step up (pressed part 3). __thiscall: ecx = this (mov ebx, ecx @0x406a4d), plain `ret` (0x406a94).
    // Returns eax = the GetTickCount value (eax is not changed after the call @0x406a4f).
    /** Every 250 ms increments value by 1 or step, clamped to the maximum. */
    repeatStepUp(): any {
      const now = readTickCount();
      let value: any = this.lastRepeatTick;
      value = (value + 0xfa) | 0;
      if (value >= (now | 0)) {
        return now;
      }
      value = this.stepMode;
      if (value === 1) {
        this.currentValue = (this.currentValue + 1) | 0;
      } else {
        value = this.stepSize;
        this.currentValue = (this.currentValue + value) | 0;
      }
      value = this.currentValue;
      const limit = this.maxValue;
      if (value > limit) {
        this.currentValue = limit;
      }
      this.lastRepeatTick = now >>> 0;
      return now;
    }

    // Original: sub_406c00 at 0x406c00
    // Mouse move/drag on the thumb. __thiscall: ecx = this (mov esi, ecx @0x406c09), three stack slots
    // s0 = x ([ebp+0x8]), s1 = y ([ebp+0xc]), s2 = release flag ([ebp+0x10]); `ret 0xc` (0x406d0f).
    // Returns eax: 0 when +0x98 == 0, the old +0x98 when it is > 1, otherwise +0x1c as read @0x406cf9.
    /** Drags the grabbed thumb to the mouse position, clamps value; clears pressed state on release. */
    dragThumb(mouseX: any, mouseY: any, released: any): any {
      let value: any = this.pressedPart;
      if (value === 0) {
        return value;
      }
      if (value > 1) {
        if (released === 0) {
          return value;
        }
        this.pressedPart = 0;
        return value;
      }
      if (released !== 0) {
        this.pressedPart = 0;
      }
      let offset: any, base: any, halfStep: any, step: any;
      if (this.isVertical !== 0) {
        offset = (mouseY - this.trackOrigin) | 0;
        base = this.stepMode;
        if (base === 1) {
          value = this.maxValue;
          base = this.minValue;
          value = (value - base) | 0;
          value = Math.imul(value, offset);
          value = idiv32(value, this.trackLength, 0x406c57);
          value = (value + base) | 0;
          this.currentValue = value;
        } else {
          value = this.maxValue;
          base = this.minValue;
          value = (value - base) | 0;
          value = Math.imul(value, offset);
          value = idiv32(value, this.trackLength, 0x406c70);
          const pushed = value;
          value = this.stepSize;
          const stepY = value;
          value = (value - (value >> 31)) >> 1;
          halfStep = value;
          value = pushed;
          value = (value + halfStep) | 0;
          step = stepY;
          value = idiv32(value, step, 0x406c88);
          value = Math.imul(value, step);          // low 32 bits in eax
          value = (value + base) | 0;
          this.currentValue = value;
        }
      } else {
        offset = (mouseX - this.trackOrigin) | 0;
        base = this.stepMode;
        if (base === 1) {
          value = this.maxValue;
          base = this.minValue;
          value = (value - base) | 0;
          value = Math.imul(value, offset);
          value = idiv32(value, this.trackLength, 0x406cb2);
          value = (value + base) | 0;
          this.currentValue = value;
        } else {
          value = this.maxValue;
          base = this.minValue;
          value = (value - base) | 0;
          value = Math.imul(value, offset);
          value = idiv32(value, this.trackLength, 0x406cc8);
          const pushed = value;
          value = this.stepSize;
          const stepX = value;
          value = (value - (value >> 31)) >> 1;
          halfStep = value;
          value = pushed;
          value = (value + halfStep) | 0;
          step = stepX;
          value = idiv32(value, step, 0x406ce0);
          value = Math.imul(value, step);          // low 32 bits in eax
          value = (value + base) | 0;
          this.currentValue = value;
        }
      }
      value = this.currentValue;
      base = this.minValue;
      if (value < base) {
        this.currentValue = base;
      }
      value = this.currentValue;
      base = this.maxValue;
      if (value > base) {
        this.currentValue = base;
      }
      return value;
    }

    // Original: sub_406d24 at 0x406d24
    // Set bar rect + step mode. __thiscall: ecx = this (mov edx, ecx @0x406d27), five stack slots
    // s0..s3 = bar rect left/top/right/bottom, s4 = step mode; `ret 0x14` (0x406dac).
    // Returns eax: the last rect-60 extent computed (0x406d6c / 0x406d97).
    /** Sets the bar rect and step mode, then recomputes track origin and length. */
    setBarRect(left: any, top: any, right: any, bottom: any, stepMode: any): any {
      this.stepMode = stepMode;
      this.barLeft = left;
      this.barTop = top;
      this.barRight = right;
      this.barBottom = bottom;
      let value: any, trackLen: any;
      if (this.isVertical !== 0) {
        value = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;
        value = (value + this.barTop) | 0;
        this.trackOrigin = value;
        trackLen = (this.barBottom - value) | 0;
        value = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;
        trackLen = (trackLen - value) | 0;
        value = (this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0;
        trackLen = (trackLen - value) | 0;
        this.trackLength = trackLen;
      } else {
        value = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;
        value = (value + this.barLeft) | 0;
        this.trackOrigin = value;
        trackLen = (this.barRight - value) | 0;
        value = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;
        trackLen = (trackLen - value) | 0;
        value = (this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0;
        trackLen = (trackLen - value) | 0;
        this.trackLength = trackLen;
      }
      if (trackLen < 1) {
        this.trackLength = 1;
      }
      return value;
    }

    // Original: sub_406db0 at 0x406db0
    // Set thumb source rect (+0x60). __thiscall: ecx = this (mov edx, ecx @0x406db3), four stack slots
    // s0..s3 = left/top/right/bottom; `ret 0x10` (0x406e2f). Returns eax: the last rect-60 extent computed.
    /** Sets the thumb source rect (+0x60) and recomputes track origin and length. */
    setThumbSrcRect(left: any, top: any, right: any, bottom: any): any {
      this.thumbSrcRect.field_0x0 = left;
      this.thumbSrcRect.field_0x4 = top;
      this.thumbSrcRect.field_0x8 = right;
      this.thumbSrcRect.field_0xc = bottom;
      let value: any, trackLen: any;
      if (this.isVertical !== 0) {
        value = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;
        value = (value + this.barTop) | 0;
        this.trackOrigin = value;
        trackLen = (this.barBottom - value) | 0;
        value = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;
        trackLen = (trackLen - value) | 0;
        value = (this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0;
        trackLen = (trackLen - value) | 0;
        this.trackLength = trackLen;
      } else {
        value = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;
        value = (value + this.barLeft) | 0;
        this.trackOrigin = value;
        trackLen = (this.barRight - value) | 0;
        value = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;
        trackLen = (trackLen - value) | 0;
        value = (this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0;
        trackLen = (trackLen - value) | 0;
        this.trackLength = trackLen;
      }
      if (trackLen < 1) {
        this.trackLength = 1;
      }
      return value;
    }

    // Original: sub_406e32 at 0x406e32
    // Set button-1 source rects (+0x40 normal, +0x70 pressed = +0x40 shifted right by s4). __thiscall: ecx = this
    // (mov edi, ecx @0x406e37), five stack slots s0..s3 = left/top/right/bottom, s4 = pressed x shift;
    // `ret 0x14` (0x406ec7). Returns eax: the last rect-60 extent computed.
    /** Sets button-1 normal/pressed source rects and recomputes track origin and length. */
    setDecButtonSrcRects(left: any, top: any, right: any, bottom: any, pressedShiftX: any): any {
      let value: any = left;
      this.decButtonSrcRect.field_0x0 = value;
      let span: any = top;
      this.decButtonSrcRect.field_0x4 = span;
      let rightX: any = right;
      this.decButtonSrcRect.field_0x8 = rightX;
      this.decButtonSrcRect.field_0xc = bottom;
      value = (value + pressedShiftX) | 0;
      this.decButtonPressedSrcRect.field_0x0 = value;
      this.decButtonPressedSrcRect.field_0x4 = span;
      rightX = (rightX + pressedShiftX) | 0;
      this.decButtonPressedSrcRect.field_0x8 = rightX;
      this.decButtonPressedSrcRect.field_0xc = bottom;
      if (this.isVertical !== 0) {
        value = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;
        value = (value + this.barTop) | 0;
        this.trackOrigin = value;
        span = (this.barBottom - value) | 0;
        value = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;
        span = (span - value) | 0;
        value = (this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0;
        span = (span - value) | 0;
        this.trackLength = span;
      } else {
        value = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;
        value = (value + this.barLeft) | 0;
        this.trackOrigin = value;
        span = (this.barRight - value) | 0;
        value = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;
        span = (span - value) | 0;
        value = (this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0;
        span = (span - value) | 0;
        this.trackLength = span;
      }
      if (span < 1) {
        this.trackLength = 1;
      }
      return value;
    }

    // Original: sub_406ed0 at 0x406ed0
    // Set button-2 source rects (+0x50 normal, +0x80 pressed = +0x50 shifted right by s4). __thiscall: ecx = this
    // (mov edi, ecx @0x406ed5), five stack slots s0..s3 = left/top/right/bottom, s4 = pressed x shift;
    // `ret 0x14` (0x406f71). Returns eax: the last rect-60 extent computed.
    /** Sets button-2 normal/pressed source rects and recomputes track origin and length. */
    setIncButtonSrcRects(left: any, top: any, right: any, bottom: any, pressedShiftX: any): any {
      let value: any = left;
      this.incButtonSrcRect.field_0x0 = value;
      let span: any = top;
      this.incButtonSrcRect.field_0x4 = span;
      let rightX: any = right;
      this.incButtonSrcRect.field_0x8 = rightX;
      this.incButtonSrcRect.field_0xc = bottom;
      value = (value + pressedShiftX) | 0;
      this.incButtonPressedSrcRect.field_0x0 = value;
      this.incButtonPressedSrcRect.field_0x4 = span;
      rightX = (rightX + pressedShiftX) | 0;
      this.incButtonPressedSrcRect.field_0x8 = rightX;
      this.incButtonPressedSrcRect.field_0xc = bottom;
      if (this.isVertical !== 0) {
        value = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;
        value = (value + this.barTop) | 0;
        this.trackOrigin = value;
        span = (this.barBottom - value) | 0;
        value = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;
        span = (span - value) | 0;
        value = (this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0;
        span = (span - value) | 0;
        this.trackLength = span;
      } else {
        value = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;
        value = (value + this.barLeft) | 0;
        this.trackOrigin = value;
        span = (this.barRight - value) | 0;
        value = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;
        span = (span - value) | 0;
        value = (this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0;
        span = (span - value) | 0;
        this.trackLength = span;
      }
      if (span < 1) {
        this.trackLength = 1;
      }
      return value;
    }

    // Original: sub_406f74 at 0x406f74
    // Set source surface. __thiscall: ecx = this (spilled @0x406f78), one stack slot s0 = surface; `ret 4` (0x406f8a).
    // Returns eax = s0 (0x406f7b). The `push eax` @0x406f77 only reserves the local [ebp-0x4].
    /** Sets the surface the slider parts are blitted from (+0x90). */
    setSourceSurface(surface: any): any {
      this.sourceSurface = surface;
      return surface;
    }

    // Original: sub_406f90 at 0x406f90
    // Mouse button down. __thiscall: ecx = this (mov esi, ecx @0x406f99), two stack slots s0 = x ([ebp+0x8]),
    // s1 = y ([ebp+0xc]); `ret 8` (0x406fcc / 0x4070ff / 0x407138 / 0x407174).
    // Returns 0 when the point is outside the bar (or min == max), 2 = button 1, 3 = button 2,
    // otherwise +0x98 (1 = thumb grabbed, 0 = track click that paged the value).
    /** Mouse press: steps via buttons, grabs thumb or pages on track; returns pressed part. */
    handleMouseDown(mouseX: any, mouseY: any): any {
      let ecx: any = this.minValue;
      if (ecx === this.maxValue || this.barLeft >= mouseX || this.barRight <= mouseX ||
          this.barTop >= mouseY || !(this.barBottom > mouseY)) {
        return 0;
      }
      this.lastRepeatTick = readTickCount() >>> 0;
      ecx = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;
      let span: any = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;
      let edx: any = this.barLeft;
      if (edx < mouseX && ((edx + ecx) | 0) > mouseX && this.barTop < mouseY && ((this.barTop + span) | 0) > mouseY) {
        // button 1 (up/left)
        if (this.stepMode === 1) {
          this.currentValue = (this.currentValue - 1) | 0;
        } else {
          this.currentValue = (this.currentValue - this.stepSize) | 0;
        }
        if (this.currentValue < this.minValue) {
          this.currentValue = this.minValue;
        }
        this.pressedPart = 2;
        return 2;
      }
      span = (this.incButtonSrcRect.field_0xc - this.incButtonSrcRect.field_0x4) | 0;
      ecx = this.barRight;
      edx = (this.incButtonSrcRect.field_0x8 - this.incButtonSrcRect.field_0x0) | 0;
      const rightEdge = ecx;
      if (((ecx - edx) | 0) < mouseX && rightEdge > mouseX) {
        ecx = this.barBottom;
        const bottomEdge = ecx;
        if (((ecx - span) | 0) < mouseY && bottomEdge > mouseY) {
          // button 2 (down/right)
          if (this.stepMode === 1) {
            this.currentValue = (this.currentValue + 1) | 0;
          } else {
            this.currentValue = (this.currentValue + this.stepSize) | 0;
          }
          if (this.currentValue > this.maxValue) {
            this.currentValue = this.maxValue;
          }
          this.pressedPart = 3;
          return 3;
        }
      }
      this.pressedPart = 0;
      let value: any;
      // Shared tails of the original, selected by `target` (jump address):
      //   0x4070e9 thumb grabbed, 0x407092 page up-value, 0x407209 page down-value,
      //   0x4071ae clamp-low then 0x4071b4 clamp-high (drag-to-click formula paths).
      let target: any;
      if (this.isVertical !== 0) {
        value = this.stepMode;
        if (value === 1) {
          value = this.currentValue;
          value = Math.imul(value, this.trackLength);
          ecx = (this.maxValue - this.minValue) | 0;
          value = idiv32(value, ecx, 0x407070);
          span = value;
          span = (span + this.trackOrigin) | 0;
          if (span < mouseY && ((((this.thumbSrcRect.field_0xc - this.thumbSrcRect.field_0x4) | 0) + span) | 0) > mouseY) {
            target = 0x4070e9;
          } else if (mouseY < span) {
            target = 0x407209;
          } else {
            target = 0x407092;
          }
        } else {
          value = this.maxValue;
          ecx = this.minValue;
          value = (value - ecx) | 0;
          span = mouseY;
          span = (span - this.trackOrigin) | 0;
          value = Math.imul(value, span);          // low 32 bits; cdq follows
          value = idiv32(value, this.trackLength, 0x407188);
          const pushed = value;
          value = this.stepSize;
          const stepY = value;
          value = (value - (value >> 31)) >> 1;
          edx = value;
          value = pushed;
          value = (value + edx) | 0;
          span = stepY;
          value = idiv32(value, span, 0x4071a0);
          value = Math.imul(value, span);          // low 32 bits in eax
          value = (value + ecx) | 0;
          this.currentValue = value;
          target = (value >= this.minValue) ? 0x4071b4 : 0x4071ae;
        }
      } else {
        ecx = this.stepMode;
        if (ecx === 1) {
          value = this.currentValue;
          value = Math.imul(value, this.trackLength);
          ecx = (this.maxValue - this.minValue) | 0;
          value = idiv32(value, ecx, 0x4071e8);
          value = (value + this.trackOrigin) | 0;
          if (value < mouseX && ((((this.thumbSrcRect.field_0x8 - this.thumbSrcRect.field_0x0) | 0) + value) | 0) > mouseX) {
            target = 0x4070e9;
          } else if (mouseX >= value) {
            target = 0x407092;
          } else {
            target = 0x407209;
          }
        } else {
          // 0x4070a7 (0x4071d5: jmp 0x4070a7)
          value = this.maxValue;
          ecx = this.minValue;
          value = (value - ecx) | 0;
          span = mouseX;
          span = (span - this.trackOrigin) | 0;
          value = Math.imul(value, span);          // low 32 bits; cdq follows
          value = idiv32(value, this.trackLength, 0x4070b7);
          const pushed = value;
          value = this.stepSize;
          const stepX = value;
          value = (value - (value >> 31)) >> 1;
          edx = value;
          value = pushed;
          value = (value + edx) | 0;
          span = stepX;
          value = idiv32(value, span, 0x4070cf);
          value = Math.imul(value, span);          // low 32 bits in eax
          value = (value + ecx) | 0;
          this.currentValue = value;
          target = (value >= this.minValue) ? 0x4071b4 : 0x4071ae;
        }
      }
      if (target === 0x407092) {
        this.currentValue = (this.currentValue + this.stepSize) | 0;
        if (this.currentValue > this.maxValue) {
          this.currentValue = this.maxValue;
        }
        return this.pressedPart;
      }
      if (target === 0x407209) {
        this.currentValue = (this.currentValue - this.stepSize) | 0;
        if (this.currentValue < this.minValue) {
          this.currentValue = this.minValue;
        }
        return this.pressedPart;
      }
      if (target === 0x4071ae) {
        this.currentValue = this.minValue;
        target = 0x4071b4;
      }
      if (target === 0x4071b4) {
        value = this.currentValue;
        ecx = this.maxValue;
        if (value > ecx) {
          this.currentValue = ecx;
        }
      }
      this.pressedPart = 1;
      return this.pressedPart;
    }

    // Original: sub_407228 at 0x407228
    // Auto-repeat dispatcher. __thiscall: ecx = this (mov ebx, ecx @0x40722c), plain `ret` (0x407252).
    // Returns eax: the callee's result when +0x98 is 2 or 3, otherwise +0x98.
    /** While a button is held (part 2 or 3), runs its auto-repeat step. */
    autoRepeatPressedButton(): any {
      let result: any = this.pressedPart;
      if (result === 2) {
        result = this.repeatStepDown();
      } else if (result === 3) {
        result = this.repeatStepUp();
      }
      return result;
    }

    // Original: sub_407253 at 0x407253
    // Auto-repeat step down (pressed part 2). __thiscall: ecx = this (mov ebx, ecx @0x407258), plain `ret` (0x40729f).
    // Returns eax = the GetTickCount value (eax is not changed after the call @0x40725a).
    /** Every 250 ms decrements value by 1 or step, clamped to the minimum. */
    repeatStepDown(): any {
      const now = readTickCount();
      let value: any = this.lastRepeatTick;
      value = (value + 0xfa) | 0;
      if (value >= (now | 0)) {
        return now;
      }
      value = this.stepMode;
      if (value === 1) {
        this.currentValue = (this.currentValue - 1) | 0;
      } else {
        value = this.stepSize;
        this.currentValue = (this.currentValue - value) | 0;
      }
      value = this.currentValue;
      const limit = this.minValue;
      if (value < limit) {
        this.currentValue = limit;
      }
      this.lastRepeatTick = now >>> 0;
      return now;
    }

    // Original: sub_418f40 at 0x418f40
    // Set maximum (+0x18). __thiscall: ecx = this (spilled @0x418f44), one stack slot s0; `ret 4` (0x418f53).
    // Returns eax = s0 (0x418f47). The `push eax` @0x418f43 only reserves the local [ebp-0x4].
    /** Sets the slider maximum (+0x18). */
    setMaxValue(maxValue: any): any {
      this.maxValue = maxValue;
      return maxValue;
    }

    // Original: sub_418f60 at 0x418f60
    // Set current value (+0x1c). __thiscall: ecx = this (spilled @0x418f64), one stack slot s0; `ret 4` (0x418f73).
    // Returns eax = s0 (0x418f67).
    /** Sets the current slider value (+0x1c). */
    setValue(value: any): any {
      this.currentValue = value;
      return value;
    }

    // Original: sub_418f80 at 0x418f80
    // Set step (+0x20). __thiscall: ecx = this (spilled @0x418f84), one stack slot s0; `ret 4` (0x418f93).
    // Returns eax = s0 (0x418f87).
    /** Sets the slider step size (+0x20). */
    setStep(step: any): any {
      this.stepSize = step;
      return step;
    }

    // Original: sub_418fa0 at 0x418fa0
    // Set orientation (+0x24). __thiscall: ecx = this (spilled @0x418fa4), one stack slot s0; `ret 4` (0x418fb3).
    // Returns eax = s0 (0x418fa7).
    /** Sets the orientation flag (+0x24; nonzero = vertical). */
    setVertical(vertical: any): any {
      this.isVertical = vertical;
      return vertical;
    }

    // Original: sub_419060 at 0x419060
    // Get current value (+0x1c). __thiscall: ecx = this (spilled @0x419064), plain `ret` (0x419070).
    /** Returns the current slider value (+0x1c). */
    getValue(): any {
      return this.currentValue;
    }

    // Original: sub_406996 at 0x406996
    // ctor. __thiscall: ecx = this (mov esi, ecx @0x40699f), plain `ret` (0x406a14), no stack params. Returns this.
    /** Constructor (CTextWidget2). */
    initTextWidget2(): any {
      this.initTextWidgetBase(1);
      setClass(this, CTextWidget2);
      const zero = 0;
      this.minValue = zero;
      this.maxValue = 0xa;
      this.currentValue = zero;
      this.stepSize = 1;
      this.isVertical = zero;
      this.sourceSurface = zero;                   // NULL surface
      this.trackLength = 1;
      this.trackOrigin = zero;
      // Pointers below are byte offsets relative to esi.
      let offset: any = 0x3c;
      const startOffset = offset;
      const endOffset = 0x9c;
      // loop body runs first
      do {
        const rel = (offset - startOffset) | 0;
        ctorZeroGroup16(this, 0x30 + rel);   // 0x406a15..0x406a26 (ecx = 0)
        offset = (offset + 0x10) | 0;
      } while (ugt(endOffset, offset));
      this.lastRepeatTick = readTickCount() >>> 0;
      this.pressedPart = 0;
      this.stepMode = 0;
      return this;
    }

    // Original: sub_4268f0 at 0x4268f0
    // Set minimum (+0x14). __thiscall: ecx = this (spilled @0x4268f4), one stack slot s0; `ret 4` (0x426903).
    // Returns eax = s0 (0x4268f7).
    /** Sets the slider minimum value (+0x14). */
    setMinValue(minValue: any): any {
      this.minValue = minValue;
      return minValue;
    }

    // Original: sub_426970 at 0x426970
    // Get minimum (+0x14). __thiscall: ecx = this (spilled @0x426974), plain `ret` (0x426980).
    /** Returns the slider minimum value (+0x14). */
    getMinValue(): any {
      return this.minValue;
    }

    // Original: sub_4269f0 at 0x4269f0
    // Get maximum (+0x18). __thiscall: ecx = this (spilled @0x4269f4), plain `ret` (0x426a00).
    /** Returns the slider maximum value (+0x18). */
    getMaxValue(): any {
      return this.maxValue;
    }
}

