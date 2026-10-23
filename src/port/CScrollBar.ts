// Scroll bar / slider widget: two step buttons and a draggable thumb blitted from a source surface;
// extends CTextWidgetBase. Only ever embedded in other widgets.
// Pressed part: 0 none, 1 thumb, 2 decrement button, 3 increment button.
// Original: vtable 0x476658, size 0xa0.
// <imports>
import { G } from "../runtime/globals.js";
import { idiv32, ugt } from "../runtime/mem.js";
import { CTextWidgetBase, setClass } from "./classes.ts";
import { readTickCount } from "./gameTime.js";
// </imports>
import type { IDirectDrawSurface } from "../host/comtypes.ts";

// Helper (not in the original): one iteration of the constructor's zeroing loop. `off` is the byte offset of a
// 16-byte group: 0x30 is the four bar-rect scalars, 0x40..0x80 are the embedded RECTs.
function ctorZeroGroup16(obj: CScrollBar, off: number) {
  if (off === 0x30) {
    obj.field_0x30 = 0;
    obj.field_0x34 = 0;
    obj.field_0x38 = 0;
    obj.field_0x3c = 0;
    return;
  }
  const r = obj['field_0x' + off.toString(16)];   // embedded RECT at this+off
  r.field_0x0 = 0;
  r.field_0x4 = 0;
  r.field_0x8 = 0;
  r.field_0xc = 0;
}

// vtable 0x476658
export class CScrollBar extends CTextWidgetBase {
    // Original: sub_406a95 at 0x406a95
    // Draw. Blits the buttons, thumb and pressed-button rects from the source surface onto the back buffer.
    // Returns the back buffer on the early exits, otherwise the last BltFast result.
    draw() {
      let result = G.data_477994.getBackBuffer();
      const backBuffer = result;
      let ecx = (this.maxValue - this.minValue) | 0;
      if (ecx === 0) {
        return result;
      }
      ecx = this.sourceSurface;
      if (!ecx) {
        return result;
      }
      let edx = this.decButtonSrcRect.field_0x0;
      if (edx !== this.decButtonSrcRect.field_0x8 && this.pressedPart !== 2) {
        result = backBuffer.bltFast(this.barLeft, this.barTop, ecx, this.decButtonSrcRect, 0x10);
      } else {
        ecx = this.decButtonPressedSrcRect.field_0x0;
        if (ecx !== this.decButtonPressedSrcRect.field_0x8 && this.pressedPart === 2) {
          result = backBuffer.bltFast(this.barLeft, this.barTop, this.sourceSurface, this.decButtonPressedSrcRect, 0x10);
        }
      }
      let span;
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
    /** Non-virtual dtor body: restores the slider vtable and returns this. */
    destructSlider(): any {
      setClass(this, CScrollBar);
      return this;
    }

    // Original: sub_406a48 at 0x406a48
    // Auto-repeat step up (pressed part 3). Returns the tick count.
    /** Every 250 ms increments value by 1 or step, clamped to the maximum. */
    repeatStepUp() {
      const now = readTickCount();
      let value = this.lastRepeatTick;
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
    // Mouse move/drag on the thumb. Returns 0 when nothing is pressed, the pressed part when it is > 1,
    // otherwise the current value.
    /** Drags the grabbed thumb to the mouse position, clamps value; clears pressed state on release. */
    dragThumb(mouseX: number, mouseY: number, released: number) {
      let value = this.pressedPart;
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
      let offset, base, halfStep, step;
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
          value = Math.imul(value, step);          // low 32 bits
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
          value = Math.imul(value, step);          // low 32 bits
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
    // Returns the thumb extent along the bar.
    /** Sets the bar rect and step mode, then recomputes track origin and length. */
    setBarRect(left: number, top: number, right: number, bottom: number, stepMode: number) {
      this.stepMode = stepMode;
      this.barLeft = left;
      this.barTop = top;
      this.barRight = right;
      this.barBottom = bottom;
      let value, trackLen;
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
    // Returns the thumb extent along the bar.
    /** Sets the thumb source rect (+0x60) and recomputes track origin and length. */
    setThumbSrcRect(left: number, top: number, right: number, bottom: number) {
      this.thumbSrcRect.field_0x0 = left;
      this.thumbSrcRect.field_0x4 = top;
      this.thumbSrcRect.field_0x8 = right;
      this.thumbSrcRect.field_0xc = bottom;
      let value, trackLen;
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
    // The pressed rect is the normal rect shifted right by the given x shift. Returns the thumb extent along the bar.
    /** Sets button-1 normal/pressed source rects and recomputes track origin and length. */
    setDecButtonSrcRects(left: number, top: number, right: number, bottom: number, pressedShiftX: number) {
      let value = left;
      this.decButtonSrcRect.field_0x0 = value;
      let span = top;
      this.decButtonSrcRect.field_0x4 = span;
      let rightX = right;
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
    // The pressed rect is the normal rect shifted right by the given x shift. Returns the thumb extent along the bar.
    /** Sets button-2 normal/pressed source rects and recomputes track origin and length. */
    setIncButtonSrcRects(left: number, top: number, right: number, bottom: number, pressedShiftX: number) {
      let value = left;
      this.incButtonSrcRect.field_0x0 = value;
      let span = top;
      this.incButtonSrcRect.field_0x4 = span;
      let rightX = right;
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
    // Returns the surface.
    /** Sets the surface the slider parts are blitted from (+0x90). */
    setSourceSurface(surface: IDirectDrawSurface | 0) {
      this.sourceSurface = surface;
      return surface;
    }

    // Original: sub_406f90 at 0x406f90
    // Returns 0 when the point is outside the bar (or min == max), 2 = button 1, 3 = button 2,
    // otherwise the pressed part (1 = thumb grabbed, 0 = track click that paged the value).
    /** Mouse press: steps via buttons, grabs thumb or pages on track; returns pressed part. */
    handleMouseDown(mouseX: number, mouseY: number) {
      let ecx = this.minValue;
      if (ecx === this.maxValue || this.barLeft >= mouseX || this.barRight <= mouseX ||
          this.barTop >= mouseY || !(this.barBottom > mouseY)) {
        return 0;
      }
      this.lastRepeatTick = readTickCount() >>> 0;
      ecx = (this.decButtonSrcRect.field_0x8 - this.decButtonSrcRect.field_0x0) | 0;
      let span = (this.decButtonSrcRect.field_0xc - this.decButtonSrcRect.field_0x4) | 0;
      let edx = this.barLeft;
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
      let value;
      // Shared tails of the original, selected by `target` (jump address):
      //   0x4070e9 thumb grabbed, 0x407092 page up-value, 0x407209 page down-value,
      //   0x4071ae clamp-low then 0x4071b4 clamp-high (drag-to-click formula paths).
      let target;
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
          value = Math.imul(value, span);          // low 32 bits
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
          value = Math.imul(value, span);          // low 32 bits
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
          value = this.maxValue;
          ecx = this.minValue;
          value = (value - ecx) | 0;
          span = mouseX;
          span = (span - this.trackOrigin) | 0;
          value = Math.imul(value, span);          // low 32 bits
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
          value = Math.imul(value, span);          // low 32 bits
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
    // Returns the step's result when the pressed part is 2 or 3, otherwise the pressed part.
    /** While a button is held (part 2 or 3), runs its auto-repeat step. */
    autoRepeatPressedButton() {
      let result = this.pressedPart;
      if (result === 2) {
        result = this.repeatStepDown();
      } else if (result === 3) {
        result = this.repeatStepUp();
      }
      return result;
    }

    // Original: sub_407253 at 0x407253
    // Auto-repeat step down (pressed part 2). Returns the tick count.
    /** Every 250 ms decrements value by 1 or step, clamped to the minimum. */
    repeatStepDown() {
      const now = readTickCount();
      let value = this.lastRepeatTick;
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
    // Returns the new value.
    /** Sets the slider maximum (+0x18). */
    setMaxValue(maxValue: number) {
      this.maxValue = maxValue;
      return maxValue;
    }

    // Original: sub_418f60 at 0x418f60
    // Returns the new value.
    /** Sets the current slider value (+0x1c). */
    setValue(value: number) {
      this.currentValue = value;
      return value;
    }

    // Original: sub_418f80 at 0x418f80
    // Returns the new value.
    /** Sets the slider step size (+0x20). */
    setStep(step: number) {
      this.stepSize = step;
      return step;
    }

    // Original: sub_418fa0 at 0x418fa0
    // Returns the new value.
    /** Sets the orientation flag (+0x24; nonzero = vertical). */
    setVertical(vertical: number) {
      this.isVertical = vertical;
      return vertical;
    }

    // Original: sub_419060 at 0x419060
    /** Returns the current slider value (+0x1c). */
    getValue() {
      return this.currentValue;
    }

    // Original: sub_406996 at 0x406996
    // Returns this.
    /** Constructor (CScrollBar). */
    initScrollBar(): any {
      this.initTextWidgetBase(1);
      setClass(this, CScrollBar);
      const zero = 0;
      this.minValue = zero;
      this.maxValue = 0xa;
      this.currentValue = zero;
      this.stepSize = 1;
      this.isVertical = zero;
      this.sourceSurface = zero;                   // NULL surface
      this.trackLength = 1;
      this.trackOrigin = zero;
      // Offsets below are byte offsets relative to this.
      let offset = 0x3c;
      const startOffset = offset;
      const endOffset = 0x9c;
      // loop body runs first
      do {
        const rel = (offset - startOffset) | 0;
        ctorZeroGroup16(this, 0x30 + rel);
        offset = (offset + 0x10) | 0;
      } while (ugt(endOffset, offset));
      this.lastRepeatTick = readTickCount() >>> 0;
      this.pressedPart = 0;
      this.stepMode = 0;
      return this;
    }

    // Original: sub_4268f0 at 0x4268f0
    // Returns the new value.
    /** Sets the slider minimum value (+0x14). */
    setMinValue(minValue: any) {
      this.minValue = minValue;
      return minValue;
    }

    // Original: sub_426970 at 0x426970
    /** Returns the slider minimum value (+0x14). */
    getMinValue() {
      return this.minValue;
    }

    // Original: sub_4269f0 at 0x4269f0
    /** Returns the slider maximum value (+0x18). */
    getMaxValue() {
      return this.maxValue;
    }
}

