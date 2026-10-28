// Scroll bar / slider widget: two step buttons and a draggable thumb blitted from a source surface;
// extends CTextWidgetBase. Embedded in screens and windows (scenario, preferences, money window, ...).
// Pressed part: 0 none, 1 thumb, 2 decrement button, 3 increment button.
// Original: vtable 0x476658, size 0xa0.
// <imports>
import { G } from "../runtime/globals.ts";
import { idiv32, ugt } from "../runtime/mem.ts";
import { CTextWidgetBase, setClass } from "./classes.ts";
import { readTickCount } from "./gameTime.ts";
// </imports>
import type { Surface } from "../host/display.ts";
import type { Rect } from "./classes.ts";

// Helper (not in the original): one iteration of the constructor's zeroing loop. `off` is the byte offset of a
// 16-byte group: 0x30 is the four bar-rect scalars, 0x40..0x80 are the embedded RECTs.
function ctorZeroGroup16(bar: CScrollBar, off: number) {
  if (off === 0x30) {
    bar.barLeft = 0;
    bar.barTop = 0;
    bar.barRight = 0;
    bar.barBottom = 0;
    return;
  }
  // embedded RECT at this+off
  const r = [bar.decButtonSrcRect, bar.incButtonSrcRect, bar.thumbSrcRect, bar.decButtonPressedSrcRect,
    bar.incButtonPressedSrcRect][(off - 0x40) >> 4];
  r.left = 0;
  r.top = 0;
  r.right = 0;
  r.bottom = 0;
}

// vtable 0x476658
export class CScrollBar extends CTextWidgetBase {
    // Fields in layout order (runtime/layouts.ts "CScrollBar").
    declare minValue: number;
    declare maxValue: number;
    declare currentValue: number;
    declare stepSize: number;
    declare isVertical: number;
    declare trackOrigin: number;
    declare trackLength: number;
    declare barLeft: number;
    declare barTop: number;
    declare barRight: number;
    declare barBottom: number;
    declare decButtonSrcRect: Rect;
    declare incButtonSrcRect: Rect;
    declare thumbSrcRect: Rect;
    declare decButtonPressedSrcRect: Rect;
    declare incButtonPressedSrcRect: Rect;
    declare sourceSurface: Surface | 0;
    declare lastRepeatTick: number;
    declare pressedPart: number;
    declare stepMode: number;
    // Original: sub_406a95 at 0x406a95
    // Draw. Blits the buttons, thumb and pressed-button rects from the source surface onto the back buffer.
    // Returns the back buffer on the early exits, otherwise the last drawSurface result.
    draw() {
      const backBuffer = G.app.getBackBuffer() as Surface;
      let result: Surface | number = backBuffer;
      if (((this.maxValue - this.minValue) | 0) === 0) {
        return result;
      }
      const source = this.sourceSurface;
      if (!source) {
        return result;
      }
      if (this.decButtonSrcRect.left !== this.decButtonSrcRect.right && this.pressedPart !== 2) {
        result = backBuffer.drawSurface(source, this.decButtonSrcRect, this.barLeft, this.barTop);
      } else if (this.decButtonPressedSrcRect.left !== this.decButtonPressedSrcRect.right && this.pressedPart === 2) {
        result = backBuffer.drawSurface(this.sourceSurface, this.decButtonPressedSrcRect, this.barLeft, this.barTop);
      }
      if (this.isVertical !== 0) {
        const minValue = this.minValue;
        const scaled = Math.imul((this.currentValue - minValue) | 0, this.trackLength);
        const thumbY = (idiv32(scaled, (this.maxValue - minValue) | 0, 0x406b37) + this.trackOrigin) | 0;
        result = backBuffer.drawSurface(this.sourceSurface, this.thumbSrcRect, this.barLeft, thumbY);
      } else {
        // same thumb position formula
        const minValue = this.minValue;
        const scaled = Math.imul((this.currentValue - minValue) | 0, this.trackLength);
        const thumbX = (idiv32(scaled, (this.maxValue - minValue) | 0, 0x406b69) + this.trackOrigin) | 0;
        result = backBuffer.drawSurface(this.sourceSurface, this.thumbSrcRect, thumbX, this.barTop);
      }
      const incLeft = this.incButtonSrcRect.left;
      const incRight = this.incButtonSrcRect.right;
      if (incLeft !== incRight && this.pressedPart !== 3) {
        const y = (this.barBottom - ((this.incButtonSrcRect.bottom - this.incButtonSrcRect.top) | 0)) | 0;
        const x = (this.barRight - ((incRight - incLeft) | 0)) | 0;
        return backBuffer.drawSurface(this.sourceSurface, this.incButtonSrcRect, x, y);
      }
      if (this.incButtonPressedSrcRect.left === this.incButtonPressedSrcRect.right) {
        return result;
      }
      if (this.pressedPart !== 3) {
        return result;
      }
      // positioned by the unpressed increment button's size
      const y = (this.barBottom - ((this.incButtonSrcRect.bottom - this.incButtonSrcRect.top) | 0)) | 0;
      const x = (this.barRight - ((this.incButtonSrcRect.right - this.incButtonSrcRect.left) | 0)) | 0;
      return backBuffer.drawSurface(this.sourceSurface, this.incButtonPressedSrcRect, x, y);
    }

    // Original: sub_406a34 at 0x406a34
    /** Non-virtual dtor body: restores the slider vtable and returns this. */
    destructSlider(): this {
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
        value = (this.decButtonSrcRect.bottom - this.decButtonSrcRect.top) | 0;
        value = (value + this.barTop) | 0;
        this.trackOrigin = value;
        trackLen = (this.barBottom - value) | 0;
        value = (this.incButtonSrcRect.bottom - this.incButtonSrcRect.top) | 0;
        trackLen = (trackLen - value) | 0;
        value = (this.thumbSrcRect.bottom - this.thumbSrcRect.top) | 0;
        trackLen = (trackLen - value) | 0;
        this.trackLength = trackLen;
      } else {
        value = (this.decButtonSrcRect.right - this.decButtonSrcRect.left) | 0;
        value = (value + this.barLeft) | 0;
        this.trackOrigin = value;
        trackLen = (this.barRight - value) | 0;
        value = (this.incButtonSrcRect.right - this.incButtonSrcRect.left) | 0;
        trackLen = (trackLen - value) | 0;
        value = (this.thumbSrcRect.right - this.thumbSrcRect.left) | 0;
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
      this.thumbSrcRect.left = left;
      this.thumbSrcRect.top = top;
      this.thumbSrcRect.right = right;
      this.thumbSrcRect.bottom = bottom;
      let value, trackLen;
      if (this.isVertical !== 0) {
        value = (this.decButtonSrcRect.bottom - this.decButtonSrcRect.top) | 0;
        value = (value + this.barTop) | 0;
        this.trackOrigin = value;
        trackLen = (this.barBottom - value) | 0;
        value = (this.incButtonSrcRect.bottom - this.incButtonSrcRect.top) | 0;
        trackLen = (trackLen - value) | 0;
        value = (this.thumbSrcRect.bottom - this.thumbSrcRect.top) | 0;
        trackLen = (trackLen - value) | 0;
        this.trackLength = trackLen;
      } else {
        value = (this.decButtonSrcRect.right - this.decButtonSrcRect.left) | 0;
        value = (value + this.barLeft) | 0;
        this.trackOrigin = value;
        trackLen = (this.barRight - value) | 0;
        value = (this.incButtonSrcRect.right - this.incButtonSrcRect.left) | 0;
        trackLen = (trackLen - value) | 0;
        value = (this.thumbSrcRect.right - this.thumbSrcRect.left) | 0;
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
      this.decButtonSrcRect.left = value;
      let span = top;
      this.decButtonSrcRect.top = span;
      let rightX = right;
      this.decButtonSrcRect.right = rightX;
      this.decButtonSrcRect.bottom = bottom;
      value = (value + pressedShiftX) | 0;
      this.decButtonPressedSrcRect.left = value;
      this.decButtonPressedSrcRect.top = span;
      rightX = (rightX + pressedShiftX) | 0;
      this.decButtonPressedSrcRect.right = rightX;
      this.decButtonPressedSrcRect.bottom = bottom;
      if (this.isVertical !== 0) {
        value = (this.decButtonSrcRect.bottom - this.decButtonSrcRect.top) | 0;
        value = (value + this.barTop) | 0;
        this.trackOrigin = value;
        span = (this.barBottom - value) | 0;
        value = (this.incButtonSrcRect.bottom - this.incButtonSrcRect.top) | 0;
        span = (span - value) | 0;
        value = (this.thumbSrcRect.bottom - this.thumbSrcRect.top) | 0;
        span = (span - value) | 0;
        this.trackLength = span;
      } else {
        value = (this.decButtonSrcRect.right - this.decButtonSrcRect.left) | 0;
        value = (value + this.barLeft) | 0;
        this.trackOrigin = value;
        span = (this.barRight - value) | 0;
        value = (this.incButtonSrcRect.right - this.incButtonSrcRect.left) | 0;
        span = (span - value) | 0;
        value = (this.thumbSrcRect.right - this.thumbSrcRect.left) | 0;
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
      this.incButtonSrcRect.left = value;
      let span = top;
      this.incButtonSrcRect.top = span;
      let rightX = right;
      this.incButtonSrcRect.right = rightX;
      this.incButtonSrcRect.bottom = bottom;
      value = (value + pressedShiftX) | 0;
      this.incButtonPressedSrcRect.left = value;
      this.incButtonPressedSrcRect.top = span;
      rightX = (rightX + pressedShiftX) | 0;
      this.incButtonPressedSrcRect.right = rightX;
      this.incButtonPressedSrcRect.bottom = bottom;
      if (this.isVertical !== 0) {
        value = (this.decButtonSrcRect.bottom - this.decButtonSrcRect.top) | 0;
        value = (value + this.barTop) | 0;
        this.trackOrigin = value;
        span = (this.barBottom - value) | 0;
        value = (this.incButtonSrcRect.bottom - this.incButtonSrcRect.top) | 0;
        span = (span - value) | 0;
        value = (this.thumbSrcRect.bottom - this.thumbSrcRect.top) | 0;
        span = (span - value) | 0;
        this.trackLength = span;
      } else {
        value = (this.decButtonSrcRect.right - this.decButtonSrcRect.left) | 0;
        value = (value + this.barLeft) | 0;
        this.trackOrigin = value;
        span = (this.barRight - value) | 0;
        value = (this.incButtonSrcRect.right - this.incButtonSrcRect.left) | 0;
        span = (span - value) | 0;
        value = (this.thumbSrcRect.right - this.thumbSrcRect.left) | 0;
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
    setSourceSurface(surface: Surface | 0) {
      this.sourceSurface = surface;
      return surface;
    }

    // Original: sub_406f90 at 0x406f90
    // Returns 0 when the point is outside the bar (or min == max), 2 = button 1, 3 = button 2,
    // otherwise the pressed part (1 = thumb grabbed, 0 = track click that paged the value).
    /** Mouse press: steps via buttons, grabs thumb or pages on track; returns pressed part. */
    handleMouseDown(mouseX: number, mouseY: number) {
      if (this.minValue === this.maxValue || this.barLeft >= mouseX || this.barRight <= mouseX ||
          this.barTop >= mouseY || !(this.barBottom > mouseY)) {
        return 0;
      }
      this.lastRepeatTick = readTickCount() >>> 0;
      const decWidth = (this.decButtonSrcRect.right - this.decButtonSrcRect.left) | 0;
      const decHeight = (this.decButtonSrcRect.bottom - this.decButtonSrcRect.top) | 0;
      const barLeft = this.barLeft;
      if (barLeft < mouseX && ((barLeft + decWidth) | 0) > mouseX && this.barTop < mouseY && ((this.barTop + decHeight) | 0) > mouseY) {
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
      const incHeight = (this.incButtonSrcRect.bottom - this.incButtonSrcRect.top) | 0;
      const rightEdge = this.barRight;
      const incWidth = (this.incButtonSrcRect.right - this.incButtonSrcRect.left) | 0;
      if (((rightEdge - incWidth) | 0) < mouseX && rightEdge > mouseX) {
        const bottomEdge = this.barBottom;
        if (((bottomEdge - incHeight) | 0) < mouseY && bottomEdge > mouseY) {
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
      // The outcome of a click on the track: grab the thumb, step the value up or down by stepSize (beside the
      // thumb), or move the value to the click (stepMode != 1) and clamp it: 'clampLow' when below the minimum,
      // else 'clamp'. (The original jumps to shared tails at 0x4070e9, 0x407092, 0x407209, 0x4071ae and 0x4071b4.)
      let outcome: 'grab' | 'stepUp' | 'stepDown' | 'clampLow' | 'clamp';
      if (this.isVertical !== 0) {
        if (this.stepMode === 1) {
          const scaled = Math.imul(this.currentValue, this.trackLength);
          const thumbY = (idiv32(scaled, (this.maxValue - this.minValue) | 0, 0x407070) + this.trackOrigin) | 0;
          if (thumbY < mouseY && ((((this.thumbSrcRect.bottom - this.thumbSrcRect.top) | 0) + thumbY) | 0) > mouseY) {
            outcome = 'grab';
          } else if (mouseY < thumbY) {
            outcome = 'stepDown';
          } else {
            outcome = 'stepUp';
          }
        } else {
          const minValue = this.minValue;
          const range = (this.maxValue - minValue) | 0;
          const offset = (mouseY - this.trackOrigin) | 0;
          const raw = idiv32(Math.imul(range, offset), this.trackLength, 0x407188);   // Math.imul: low 32 bits
          const step = this.stepSize;
          const halfStep = (step - (step >> 31)) >> 1;
          const steps = idiv32((raw + halfStep) | 0, step, 0x4071a0);
          const value = (Math.imul(steps, step) + minValue) | 0;     // Math.imul: low 32 bits
          this.currentValue = value;
          outcome = (value >= this.minValue) ? 'clamp' : 'clampLow';
        }
      } else {
        if (this.stepMode === 1) {
          const scaled = Math.imul(this.currentValue, this.trackLength);
          const thumbX = (idiv32(scaled, (this.maxValue - this.minValue) | 0, 0x4071e8) + this.trackOrigin) | 0;
          if (thumbX < mouseX && ((((this.thumbSrcRect.right - this.thumbSrcRect.left) | 0) + thumbX) | 0) > mouseX) {
            outcome = 'grab';
          } else if (mouseX >= thumbX) {
            outcome = 'stepUp';
          } else {
            outcome = 'stepDown';
          }
        } else {
          const minValue = this.minValue;
          const range = (this.maxValue - minValue) | 0;
          const offset = (mouseX - this.trackOrigin) | 0;
          const raw = idiv32(Math.imul(range, offset), this.trackLength, 0x4070b7);   // Math.imul: low 32 bits
          const step = this.stepSize;
          const halfStep = (step - (step >> 31)) >> 1;
          const steps = idiv32((raw + halfStep) | 0, step, 0x4070cf);
          const value = (Math.imul(steps, step) + minValue) | 0;     // Math.imul: low 32 bits
          this.currentValue = value;
          outcome = (value >= this.minValue) ? 'clamp' : 'clampLow';
        }
      }
      if (outcome === 'stepUp') {
        this.currentValue = (this.currentValue + this.stepSize) | 0;
        if (this.currentValue > this.maxValue) {
          this.currentValue = this.maxValue;
        }
        return this.pressedPart;
      }
      if (outcome === 'stepDown') {
        this.currentValue = (this.currentValue - this.stepSize) | 0;
        if (this.currentValue < this.minValue) {
          this.currentValue = this.minValue;
        }
        return this.pressedPart;
      }
      if (outcome === 'clampLow') {
        this.currentValue = this.minValue;
      }
      if (outcome === 'clampLow' || outcome === 'clamp') {
        const maxValue = this.maxValue;
        if (this.currentValue > maxValue) {
          this.currentValue = maxValue;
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
    initScrollBar(): this {
      this.initTextWidgetBase(1);
      setClass(this, CScrollBar);
      this.minValue = 0;
      this.maxValue = 0xa;
      this.currentValue = 0;
      this.stepSize = 1;
      this.isVertical = 0;
      this.sourceSurface = 0;                   // NULL surface
      this.trackLength = 1;
      this.trackOrigin = 0;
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
    setMinValue(minValue: number) {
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

