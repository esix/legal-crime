// Scroll bar / slider widget: two step buttons and a draggable thumb blitted from a source surface;
// extends CTextWidgetBase. Embedded in screens and windows (scenario, preferences, money window, ...).
// Pressed part: 0 none, 1 thumb, 2 decrement button, 3 increment button.
// Original: vtable 0x476658, size 0xa0 (embedded size).
// <imports>
import { G } from "../runtime/globals.ts";
import { CTextWidgetBase, setClass } from "./classes.ts";
import { readTickCount } from "./gameTime.ts";
import { WIDGET_KIND } from "./ids.ts";
// </imports>
import type { Surface } from "../host/display.ts";

// One of the five source rectangles (a RECT: no vtable, size 0x10). The same fields as the Rect class of structs.ts,
// kept separate: only these rectangles use it (nothing tests instanceof Rect), and merging the two would drop these
// rectangles from the replay digest, which skips Rect (test/replay.mjs stateDigest).
export class SourceRect {
    left = 0;     // +0x00
    top = 0;      // +0x04
    right = 0;    // +0x08
    bottom = 0;   // +0x0c
}

/** The value at offset pixels along the track: min + (max - min) * offset / trackLength (stepMode 1). */
function linearValueAtOffset(bar: CScrollBar, offset: number): number {
    const maxValue = bar.maxValue;
    const minValue = bar.minValue;
    return (((Math.imul((maxValue - minValue) | 0, offset) / bar.trackLength) | 0) + minValue) | 0;
}

/**
 * Returns the value at offset pixels along the track, rounded to the nearest multiple of stepSize above the minimum
 * (any other stepMode).
 *
 * Math.imul keeps the low 32 bits, as the original's imul.
 *
 * Split from: CScrollBar.dragThumb (sub_406c00) and handleMouseDown (sub_406f90), which each have a copy.
 */
function steppedValueAtOffset(bar: CScrollBar, offset: number): number {
    const maxValue = bar.maxValue;
    const minValue = bar.minValue;
    const raw = (Math.imul((maxValue - minValue) | 0, offset) / bar.trackLength) | 0;
    const step = bar.stepSize;
    const halfStep = (step / 2) | 0;
    const steps = (((raw + halfStep) | 0) / step) | 0;
    return (Math.imul(steps, step) + minValue) | 0;
}

// What a click on a scroll bar's track does (handleMouseDown): grab the thumb, step the value up or down by stepSize,
// or clamp the value moved to the click ('clampLow' when it is below the minimum).
type TrackClickOutcome = "grab" | "stepUp" | "stepDown" | "clampLow" | "clamp";

// vtable 0x476658
export class CScrollBar extends CTextWidgetBase {
    minValue = 0;                                 // +0x14
    maxValue = 0;                                 // +0x18
    currentValue = 0;                             // +0x1c
    stepSize = 0;                                 // +0x20
    isVertical = 0;                               // +0x24
    trackOrigin = 0;                              // +0x28
    trackLength = 0;                              // +0x2c
    barLeft = 0;                                  // +0x30
    barTop = 0;                                   // +0x34
    barRight = 0;                                 // +0x38
    barBottom = 0;                                // +0x3c
    decButtonSrcRect = new SourceRect();          // +0x40 RECT
    incButtonSrcRect = new SourceRect();          // +0x50 RECT
    thumbSrcRect = new SourceRect();              // +0x60 RECT
    decButtonPressedSrcRect = new SourceRect();   // +0x70 RECT
    incButtonPressedSrcRect = new SourceRect();   // +0x80 RECT
    sourceSurface: Surface | 0 = 0;               // +0x90
    lastRepeatTick = 0;                           // +0x94
    pressedPart = 0;                              // +0x98
    stepMode = 0;                                 // +0x9c
    // Original: sub_406996 at 0x406996
    /** Constructor (CScrollBar). */
    initScrollBar(): this {
        this.initTextWidgetBase(WIDGET_KIND.SCROLL_BAR);
        setClass(this, CScrollBar);
        this.minValue = 0;
        this.maxValue = 10;
        this.currentValue = 0;
        this.stepSize = 1;
        this.isVertical = 0;
        this.sourceSurface = 0;                   // NULL surface
        this.trackLength = 1;
        this.trackOrigin = 0;
        // the bar rectangle and the five embedded picture RECTs (the original zeroes them in a loop over byte offsets)
        this.barLeft = 0;
        this.barTop = 0;
        this.barRight = 0;
        this.barBottom = 0;
        for (const r of [this.decButtonSrcRect, this.incButtonSrcRect, this.thumbSrcRect, this.decButtonPressedSrcRect,
            this.incButtonPressedSrcRect]) {
            r.left = 0;
            r.top = 0;
            r.right = 0;
            r.bottom = 0;
        }
        this.lastRepeatTick = readTickCount() >>> 0;
        this.pressedPart = 0;
        this.stepMode = 0;
        return this;
    }

    // Original: sub_406a34 at 0x406a34
    /** Destructor (CScrollBar): the non-virtual body; restores the slider vtable and returns this. */
    destructSlider(): this {
        setClass(this, CScrollBar);
        return this;
    }

    // Original: sub_406a95 at 0x406a95
    /**
     * Draw.
     *
     * Blits the buttons, thumb and pressed-button rects from the source surface onto the back buffer.
     */
    draw() {
        const backBuffer = G.app.getBackBuffer() as Surface;
        if (((this.maxValue - this.minValue) | 0) === 0) {
            return;
        }
        const source = this.sourceSurface;
        if (source === 0) {
            return;
        }
        if (this.decButtonSrcRect.left !== this.decButtonSrcRect.right && this.pressedPart !== 2) {
            backBuffer.drawSurface(source, this.decButtonSrcRect, this.barLeft, this.barTop);
        } else if (this.decButtonPressedSrcRect.left !== this.decButtonPressedSrcRect.right && this.pressedPart === 2) {
            backBuffer.drawSurface(this.sourceSurface, this.decButtonPressedSrcRect, this.barLeft, this.barTop);
        }
        if (this.isVertical !== 0) {
            const minValue = this.minValue;
            const scaled = Math.imul((this.currentValue - minValue) | 0, this.trackLength);
            const thumbY = (((scaled / ((this.maxValue - minValue) | 0)) | 0) + this.trackOrigin) | 0;
            backBuffer.drawSurface(this.sourceSurface, this.thumbSrcRect, this.barLeft, thumbY);
        } else {
            // same thumb position formula
            const minValue = this.minValue;
            const scaled = Math.imul((this.currentValue - minValue) | 0, this.trackLength);
            const thumbX = (((scaled / ((this.maxValue - minValue) | 0)) | 0) + this.trackOrigin) | 0;
            backBuffer.drawSurface(this.sourceSurface, this.thumbSrcRect, thumbX, this.barTop);
        }
        const incLeft = this.incButtonSrcRect.left;
        const incRight = this.incButtonSrcRect.right;
        if (incLeft !== incRight && this.pressedPart !== 3) {
            const y = (this.barBottom - ((this.incButtonSrcRect.bottom - this.incButtonSrcRect.top) | 0)) | 0;
            const x = (this.barRight - ((incRight - incLeft) | 0)) | 0;
            backBuffer.drawSurface(this.sourceSurface, this.incButtonSrcRect, x, y);
            return;
        }
        if (this.incButtonPressedSrcRect.left === this.incButtonPressedSrcRect.right) {
            return;
        }
        if (this.pressedPart !== 3) {
            return;
        }
        // positioned by the unpressed increment button's size
        const y = (this.barBottom - ((this.incButtonSrcRect.bottom - this.incButtonSrcRect.top) | 0)) | 0;
        const x = (this.barRight - ((this.incButtonSrcRect.right - this.incButtonSrcRect.left) | 0)) | 0;
        backBuffer.drawSurface(this.sourceSurface, this.incButtonPressedSrcRect, x, y);
    }

    // Original: sub_406a48 at 0x406a48
    /**
     * Every 250 ms increments value by 1 or step, clamped to the maximum.
     *
     * Auto-repeat step up (pressed part 3).
     */
    repeatStepUp() {
        const now = readTickCount();
        let value = this.lastRepeatTick;
        value = (value + 250) | 0;
        if (value >= (now | 0)) {
            return;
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
    }

    // Original: sub_406c00 at 0x406c00
    /**
     * Drags the grabbed thumb to the mouse position, clamps value; clears pressed state on release.
     *
     * Mouse move/drag on the thumb.
     */
    dragThumb(mouseX: number, mouseY: number, released: number) {
        let value = this.pressedPart;
        if (value === 0) {
            return;
        }
        if (value > 1) {
            if (released === 0) {
                return;
            }
            this.pressedPart = 0;
            return;
        }
        if (released !== 0) {
            this.pressedPart = 0;
        }
        // the value at the mouse position along the track (the original has one copy per orientation)
        if (this.isVertical !== 0) {
            const offset = (mouseY - this.trackOrigin) | 0;
            this.currentValue = this.stepMode === 1 ? linearValueAtOffset(this, offset) : steppedValueAtOffset(this, offset);
        } else {
            const offset = (mouseX - this.trackOrigin) | 0;
            this.currentValue = this.stepMode === 1 ? linearValueAtOffset(this, offset) : steppedValueAtOffset(this, offset);
        }
        value = this.currentValue;
        const minValue = this.minValue;
        if (value < minValue) {
            this.currentValue = minValue;
        }
        value = this.currentValue;
        const maxValue = this.maxValue;
        if (value > maxValue) {
            this.currentValue = maxValue;
        }
    }

    // Original: sub_406d24 at 0x406d24
    /** Sets the bar rect and step mode, then recomputes track origin and length. */
    setBarRect(left: number, top: number, right: number, bottom: number, stepMode: number) {
        this.stepMode = stepMode;
        this.barLeft = left;
        this.barTop = top;
        this.barRight = right;
        this.barBottom = bottom;
        this.recomputeTrack();
    }

    // Original: sub_406db0 at 0x406db0
    /** Sets the thumb source rect and recomputes track origin and length. */
    setThumbSrcRect(left: number, top: number, right: number, bottom: number) {
        this.thumbSrcRect.left = left;
        this.thumbSrcRect.top = top;
        this.thumbSrcRect.right = right;
        this.thumbSrcRect.bottom = bottom;
        this.recomputeTrack();
    }

    // Original: sub_406e32 at 0x406e32
    /**
     * Sets button-1 normal/pressed source rects and recomputes track origin and length.
     *
     * The pressed rect is the normal rect shifted right by the given x shift.
     */
    setDecButtonSrcRects(left: number, top: number, right: number, bottom: number, pressedShiftX: number) {
        this.decButtonSrcRect.left = left;
        this.decButtonSrcRect.top = top;
        this.decButtonSrcRect.right = right;
        this.decButtonSrcRect.bottom = bottom;
        this.decButtonPressedSrcRect.left = (left + pressedShiftX) | 0;
        this.decButtonPressedSrcRect.top = top;
        this.decButtonPressedSrcRect.right = (right + pressedShiftX) | 0;
        this.decButtonPressedSrcRect.bottom = bottom;
        this.recomputeTrack();
    }

    // Original: sub_406ed0 at 0x406ed0
    /**
     * Sets button-2 normal/pressed source rects and recomputes track origin and length.
     *
     * The pressed rect is the normal rect shifted right by the given x shift.
     */
    setIncButtonSrcRects(left: number, top: number, right: number, bottom: number, pressedShiftX: number) {
        this.incButtonSrcRect.left = left;
        this.incButtonSrcRect.top = top;
        this.incButtonSrcRect.right = right;
        this.incButtonSrcRect.bottom = bottom;
        this.incButtonPressedSrcRect.left = (left + pressedShiftX) | 0;
        this.incButtonPressedSrcRect.top = top;
        this.incButtonPressedSrcRect.right = (right + pressedShiftX) | 0;
        this.incButtonPressedSrcRect.bottom = bottom;
        this.recomputeTrack();
    }

    /**
     * Recomputes trackOrigin (the bar start past the decrement button) and trackLength (the bar length minus both
     * buttons and the thumb, at least 1) along the bar's direction.
     *
     * Split from: CScrollBar.setBarRect (sub_406d24), setThumbSrcRect (sub_406db0), setDecButtonSrcRects (sub_406e32)
     * and setIncButtonSrcRects (sub_406ed0), which each have a copy.
     */
    private recomputeTrack() {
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
    }

    // Original: sub_406f74 at 0x406f74
    /** Sets the surface the slider parts are blitted from. */
    setSourceSurface(surface: Surface | 0) {
        this.sourceSurface = surface;
    }

    // Original: sub_406f90 at 0x406f90
    /**
     * Mouse press: steps via buttons, grabs thumb or pages on track; returns pressed part.
     *
     * Returns 0 when the point is outside the bar (or min == max), 2 = button 1, 3 = button 2,
     * otherwise the pressed part (1 = thumb grabbed, 0 = track click that paged the value). Tries the step buttons
     * first (pressStepButton), then works out (trackClickOutcome) and applies (applyTrackClickOutcome) a track click.
     */
    handleMouseDown(mouseX: number, mouseY: number) {
        if (this.minValue === this.maxValue || this.barLeft >= mouseX || this.barRight <= mouseX ||
            this.barTop >= mouseY || this.barBottom <= mouseY) {
            return 0;
        }
        this.lastRepeatTick = readTickCount() >>> 0;
        const button = this.pressStepButton(mouseX, mouseY);
        if (button !== 0) {
            return button;
        }
        this.pressedPart = 0;
        const outcome = this.trackClickOutcome(mouseX, mouseY);
        return this.applyTrackClickOutcome(outcome);
    }

    /**
     * Handles a press on step button 1 (up/left) or 2 (down/right): steps the value and returns the pressed part (2 or
     * 3); 0 when the point is on neither button.
     *
     * Split from: CScrollBar.handleMouseDown (sub_406f90).
     */
    private pressStepButton(mouseX: number, mouseY: number) {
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
        return 0;
    }

    /**
     * Returns what a click on the track does (see TrackClickOutcome); moving the value to the click (stepMode != 1)
     * already sets currentValue here.
     *
     * Split from: CScrollBar.handleMouseDown (sub_406f90).
     */
    private trackClickOutcome(mouseX: number, mouseY: number) {
        // The outcome of a click on the track: grab the thumb, step the value up or down by stepSize (beside the
        // thumb), or move the value to the click (stepMode != 1) and clamp it: 'clampLow' when below the minimum,
        // else 'clamp'. (The original jumps to shared tails at 0x4070e9, 0x407092, 0x407209, 0x4071ae and 0x4071b4.)
        let outcome: TrackClickOutcome;
        if (this.isVertical !== 0) {
            if (this.stepMode === 1) {
                const scaled = Math.imul(this.currentValue, this.trackLength);
                const thumbY = (((scaled / ((this.maxValue - this.minValue) | 0)) | 0) + this.trackOrigin) | 0;
                if (thumbY < mouseY &&
                    ((((this.thumbSrcRect.bottom - this.thumbSrcRect.top) | 0) + thumbY) | 0) > mouseY) {
                    outcome = "grab";
                } else if (mouseY < thumbY) {
                    outcome = "stepDown";
                } else {
                    outcome = "stepUp";
                }
            } else {
                const value = steppedValueAtOffset(this, (mouseY - this.trackOrigin) | 0);
                this.currentValue = value;
                outcome = (value >= this.minValue) ? "clamp" : "clampLow";
            }
        } else {
            if (this.stepMode === 1) {
                const scaled = Math.imul(this.currentValue, this.trackLength);
                const thumbX = (((scaled / ((this.maxValue - this.minValue) | 0)) | 0) + this.trackOrigin) | 0;
                if (thumbX < mouseX &&
                    ((((this.thumbSrcRect.right - this.thumbSrcRect.left) | 0) + thumbX) | 0) > mouseX) {
                    outcome = "grab";
                } else if (mouseX >= thumbX) {
                    outcome = "stepUp";
                } else {
                    outcome = "stepDown";
                }
            } else {
                const value = steppedValueAtOffset(this, (mouseX - this.trackOrigin) | 0);
                this.currentValue = value;
                outcome = (value >= this.minValue) ? "clamp" : "clampLow";
            }
        }
        return outcome;
    }

    /**
     * Applies a track click's outcome and returns the pressed part (0 after a step, 1 otherwise).
     *
     * Split from: CScrollBar.handleMouseDown (sub_406f90).
     */
    private applyTrackClickOutcome(outcome: TrackClickOutcome) {
        if (outcome === "stepUp") {
            this.currentValue = (this.currentValue + this.stepSize) | 0;
            if (this.currentValue > this.maxValue) {
                this.currentValue = this.maxValue;
            }
            return this.pressedPart;
        }
        if (outcome === "stepDown") {
            this.currentValue = (this.currentValue - this.stepSize) | 0;
            if (this.currentValue < this.minValue) {
                this.currentValue = this.minValue;
            }
            return this.pressedPart;
        }
        if (outcome === "clampLow") {
            this.currentValue = this.minValue;
        }
        if (outcome === "clampLow" || outcome === "clamp") {
            const maxValue = this.maxValue;
            if (this.currentValue > maxValue) {
                this.currentValue = maxValue;
            }
        }
        this.pressedPart = 1;
        return this.pressedPart;
    }

    // Original: sub_407228 at 0x407228
    /** While a button is held (part 2 or 3), runs its auto-repeat step. */
    autoRepeatPressedButton() {
        const part = this.pressedPart;
        if (part === 2) {
            this.repeatStepDown();
        } else if (part === 3) {
            this.repeatStepUp();
        }
    }

    // Original: sub_407253 at 0x407253
    /**
     * Every 250 ms decrements value by 1 or step, clamped to the minimum.
     *
     * Auto-repeat step down (pressed part 2).
     */
    repeatStepDown() {
        const now = readTickCount();
        let value = this.lastRepeatTick;
        value = (value + 250) | 0;
        if (value >= (now | 0)) {
            return;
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
    }

    // Original: sub_418f40 at 0x418f40
    /** Sets the slider maximum. */
    setMaxValue(maxValue: number) {
        this.maxValue = maxValue;
    }

    // Original: sub_418f60 at 0x418f60
    /** Sets the current slider value. */
    setValue(value: number) {
        this.currentValue = value;
    }

    // Original: sub_418f80 at 0x418f80
    /** Sets the slider step size. */
    setStep(step: number) {
        this.stepSize = step;
    }

    // Original: sub_418fa0 at 0x418fa0
    /** Sets the orientation flag (nonzero = vertical). */
    setVertical(vertical: number) {
        this.isVertical = vertical;
    }

    // Original: sub_419060 at 0x419060
    /** Returns the current slider value. */
    getValue() {
        return this.currentValue;
    }

    // Original: sub_4268f0 at 0x4268f0
    /** Sets the slider minimum value. */
    setMinValue(minValue: number) {
        this.minValue = minValue;
    }

    // Original: sub_426970 at 0x426970
    /** Returns the slider minimum value. */
    getMinValue() {
        return this.minValue;
    }

    // Original: sub_4269f0 at 0x4269f0
    /** Returns the slider maximum value. */
    getMaxValue() {
        return this.maxValue;
    }
}

