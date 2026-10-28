// A single-line text edit box with a blinking caret, horizontal scrolling and a tab focus chain (base
// CTextWidgetBase). text is 0 until configureTextBox gives the box its capacity (a char buffer of capacity + 1 bytes in
// the original).
// Original: vtable 0x476650, size 0x48.
// <imports>
import { drawText, fillRect, textWidth } from "../host/draw.ts";
import { decodeCp1251 } from "../runtime/cp1251.ts";
import { G } from "../runtime/globals.ts";
import { CTextWidgetBase, setClass } from "./classes.ts";
import { cString, crtOperatorDelete, ctypeFlags } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { TEXT_BOX_ALT_COLOR } from "./textStyle.ts";
import type { CApp } from "./classes.ts";
import type { Surface } from "../host/display.ts";
import type { CText, Font } from "../host/draw.ts";
// </imports>

// Key codes handleKey tests (winuser.h virtual keys). TODO(r13): move the VK_* names and KEY_EXTENDED_FLAG to
// keyState.ts. KEY_PREV_FIELD moves the focus back; winuser.h reserves virtual key 0x0b and the WM_CHAR path filters
// control characters out, so no key produces it.
const VK_BACK = 0x08;
const VK_TAB = 0x09;
const KEY_PREV_FIELD = 0x0b;
const VK_LEFT = 0x25;
const VK_RIGHT = 0x27;
// keyFlags bit 24: an extended key (the arrows).
const KEY_EXTENDED_FLAG = 0x1000000;
// The ctype bits of printable characters: UPPER | LOWER | DIGIT | PUNCT. TODO(r13): use crt.ts CTYPE.
const CTYPE_PRINTABLE = 0x57;

export class CTextWidget extends CTextWidgetBase {
    // Fields in layout order (runtime/layouts.ts "CTextWidget").
    declare text: string | 0;
    declare capacity: number;
    declare x: number;
    declare y: number;
    declare width: number;
    declare height: number;
    declare fontIndex: number;
    declare caretPos: number;
    declare scrollOffset: number;
    declare isAltColor: number;
    declare isScrollWhenFull: number;
    declare lastBlinkTick: number;
    declare isCaretVisible: number;
    // The focus chain of a text box links text boxes only (or the box itself).
    declare nextWidget: CTextWidget;
    declare prevWidget: CTextWidget;
    // Original: sub_406133 at 0x406133
    // Draws the text (shadow + coloured) and the blinking caret rectangle on the back buffer.
    draw() {
        if (this.text === 0) {
            if (this.isFocused === 0) {
                return;                                     // the original returns a stale value here
            }
        }
        if ((G.app as CApp | 0) === 0) {   // (always set: the app exists before any widget)
            return;                                         // the original returns a stale value here
        }
        const backBuffer = G.app.getBackBuffer() as Surface;
        const font = G.app.getFont(this.fontIndex);
        const caretColor = 0x808080;
        // text vertically centred in the box
        let offsetY = (this.height - font.cellH) | 0;
        offsetY = (offsetY - (offsetY >> 31)) >> 1;
        if (offsetY < 0) {
            offsetY = 0;
        }
        const text = this.text || "";
        if (text !== "") {
            if (this.isFocused === 1) {
                let caretX = 0;
                if (this.caretPos !== 0) {
                    const start = this.scrollOffset;
                    caretX = textWidth(font, text.slice(start), (this.caretPos - start) | 0);
                }
                // caret: the width of the character under it, or 0xa at the end of the text
                const left = (this.x + caretX) | 0;
                const top = (this.y + offsetY) | 0;
                const bottom = (top + font.cellH) | 0;
                let right;
                if (text.length === this.caretPos) {
                    right = (left + 0xa) | 0;
                } else {
                    right = (left + textWidth(font, text.slice(this.caretPos), 1)) | 0;
                }
                if (this.isCaretVisible !== 0) {
                    fillRect(backBuffer, left, top, right, bottom, caretColor);
                }
            }
            const visibleText = text.slice(this.scrollOffset);
            let charCount = visibleText.length;
            let visibleWidth = textWidth(font, visibleText, charCount);
            if (this.width < visibleWidth && charCount > 1) {
                do {
                    charCount = (charCount - 1) | 0;
                    visibleWidth = textWidth(font, visibleText, charCount);
                    if (this.width >= visibleWidth) {
                        break;
                    }
                } while (charCount > 1);
            }
            // shadow
            drawText(backBuffer, visibleText, charCount, (this.x + 2) | 0, (((this.y + offsetY) | 0) + 2) | 0, font, 0x101010);
            const textColor = this.isAltColor !== 0 ? 0x0000ff : 0x00ffff;
            drawText(backBuffer, visibleText, charCount, this.x, (this.y + offsetY) | 0, font, textColor);
        } else {
            if (this.isFocused === 1) {
                // empty text: a 0xa-wide caret at the left edge
                const left = this.x;
                const top = (this.y + offsetY) | 0;
                if (this.isCaretVisible !== 0) {
                    fillRect(backBuffer, left, top, (left + 0xa) | 0, (top + font.cellH) | 0, caretColor);
                }
            }
        }
        let result = readTickCount();
        if ((result | 0) <= ((this.lastBlinkTick + 0x1f4) | 0)) {
            return result;
        }
        this.lastBlinkTick = readTickCount() >>> 0;
        result = (1 - this.isCaretVisible) | 0;
        this.isCaretVisible = result;
        return result;
    }

    // Original: sub_406470 at 0x406470
    // Key input. keyFlags bit KEY_EXTENDED_FLAG marks an extended key (left/right arrow). Tab moves the focus to
    // nextWidget, KEY_PREV_FIELD to prevWidget. Returns 1 after an extended key, else 0.
    handleKey(keyCode: number, keyFlags: number) {
        if ((G.app as CApp | 0) === 0) {   // (always set: the app exists before any widget)
            return 0;
        }
        const font = G.app.getFont(this.fontIndex);
        let text = this.text || "";
        if ((keyFlags & KEY_EXTENDED_FLAG) !== 0) {
            const key = keyCode & 0xffff;
            if (key === VK_LEFT) {
                if (this.caretPos > 0) {
                    this.caretPos = (this.caretPos - 1) | 0;
                    if (this.caretPos <= this.scrollOffset) {
                        this.scrollOffset = Math.max(this.scrollOffset - 5, 0);
                    }
                }
            } else if (key === VK_RIGHT) {
                this.caretPos = Math.min(this.caretPos + 1, text.length);
            }
            this.scrollToCaret(font);
            return 1;
        }
        const key = keyCode & 0xffff;
        // Printable (CTYPE_PRINTABLE) or >= 0x20. The host only produces codes up to 0xff.
        if ((ctypeFlags(key) & CTYPE_PRINTABLE) !== 0 || key >= 0x20) {
            if (this.isScrollWhenFull === 1 && this.caretPos > 0 && this.capacity === text.length) {
                text = text.slice(1);                       // full: drop the first character
                this.caretPos = (this.caretPos - 1) | 0;
            }
            if (this.capacity > text.length) {
                const ch = decodeCp1251(Uint8Array.of(keyCode & 0xff));
                text = text.slice(0, this.caretPos) + ch + text.slice(this.caretPos);
                this.caretPos = (this.caretPos + 1) | 0;
            }
            this.text = text;
            this.scrollToCaret(font);
        } else if (key === VK_BACK) {
            if (this.caretPos > 0) {
                // UNVERIFIED: with an empty text the original writes buf[-1] here.
                this.text = text.slice(0, this.caretPos - 1) + text.slice(this.caretPos);
                this.caretPos = (this.caretPos - 1) | 0;
                if (this.caretPos <= this.scrollOffset) {
                    this.scrollOffset = Math.max(this.scrollOffset - 5, 0);
                }
            }
            this.scrollToCaret(font);
        } else if (key === VK_TAB) {
            G.app.setFocusedWidget(this.nextWidget);
            this.setFocused(0);
            this.nextWidget.setFocused(1);
        } else if (key === KEY_PREV_FIELD) {
            G.app.setFocusedWidget(this.prevWidget);
            this.setFocused(0);
            this.prevWidget.setFocused(1);
        }
        return 0;
    }

    // Scrolls right until the caret and the character under it (or a 0xa-wide caret at the end) fit the box.
    // (Inlined three times in the original's handleKey.)
    scrollToCaret(font: Font) {
        const text = this.text || "";
        let pos = textWidth(font, text.slice(this.scrollOffset), (this.caretPos - this.scrollOffset) | 0);
        for (;;) {
            if (text.length !== this.caretPos) {
                pos = (pos + textWidth(font, text.slice(this.caretPos), 1)) | 0;
            } else {
                pos = (pos + 0xa) | 0;
            }
            if (!(this.width < pos && this.scrollOffset < this.caretPos)) {
                break;
            }
            this.scrollOffset = (this.scrollOffset + 1) | 0;
            const start = this.scrollOffset;
            pos = textWidth(font, text.slice(start), (this.caretPos - start) | 0);
        }
    }

    // Original: sub_406114 at 0x406114
    /** Non-virtual dtor: restores the vtable and frees the text. */
    destructTextBox() {
        setClass(this, CTextWidget);
        // UNVERIFIED: the original returns a heap pointer left over from operator delete (or 0 without a text).
        return 0;
    }

    // Original: sub_4068a6 at 0x4068a6
    // fontIndex is a FONT; + TEXT_BOX_ALT_COLOR (100) selects the alternate colour. The original returns 1 when
    // the buffer allocation fails.
    /** Sets position/size/font and the capacity, and empties the text; returns 0. */
    configureTextBox(capacity: number, x: number, y: number, width: number, fontIndex: number, height: number) {
        const font = fontIndex | 0;
        this.x = x | 0;
        this.y = y | 0;
        this.width = width | 0;
        this.height = height | 0;
        if (font > 0x63) {                                  // font >= TEXT_BOX_ALT_COLOR
            this.isAltColor = 1;
            this.fontIndex = (font - TEXT_BOX_ALT_COLOR) | 0;
        } else {
            this.fontIndex = font;
        }
        this.capacity = capacity | 0;
        // UNVERIFIED: an allocation failure (for a negative or huge capacity) is not reproduced.
        this.text = "";
        return 0;
    }

    // Original: sub_406928 at 0x406928
    // Signed compares.
    /** Returns 1 if (x, y) lies within the widget rect, else 0. */
    containsPoint(x: number, y: number) {
        let inside;
        if (this.x > (x | 0)
            || ((this.x + this.width) | 0) < (x | 0)
            || this.y > (y | 0)
            || ((this.y + this.height) | 0) < (y | 0)) {
            inside = 0;
        } else {
            inside = 1;
        }
        inside = (inside) < 1 ? 0 : 1;
        return inside;
    }

    // Original: sub_406960 at 0x406960
    // Returns 0 when the box has no text yet, the text when text is 0, else the length of the new text.
    // UNVERIFIED: a text longer than the capacity overflows the buffer in the original (strcpy).
    /** Sets the text, puts the caret at its end and scrolls to the start; returns the new length. */
    setText(text: CText | 0) {
        if (this.text === 0) {
            return 0;
        }
        if (text === 0) {
            return this.text;
        }
        this.text = cString(text);
        this.caretPos = this.text.length;
        this.scrollOffset = 0;
        return this.text.length;
    }

    // Original: sub_4072e0 at 0x4072e0
    // No caller uses the result.
    /** Sets the focus byte. */
    setFocused(focused: number) {
        const flag = focused & 0xff;
        this.isFocused = flag;
        return flag;
    }

    // Original: sub_414e00 at 0x414e00
    /** Returns the text. */
    getText() {
        return this.text;
    }

    // Original: sub_418fe0 at 0x418fe0
    // Returns nextWidget.
    /** Sets the next widget in the focus chain. */
    setNextWidget(nextWidget: CTextWidget) {
        this.nextWidget = nextWidget;
        return nextWidget;
    }

    // Original: sub_419000 at 0x419000
    // Returns prevWidget.
    /** Sets the previous widget in the focus chain. */
    setPrevWidget(prevWidget: CTextWidget) {
        this.prevWidget = prevWidget;
        return prevWidget;
    }

    // Original: sub_41ef90 at 0x41ef90
    // Called on the app's focused widget.
    /** Returns the widget kind tag. */
    getWidgetKind() {
        return this.widgetKind;
    }

    // Original: sub_4060a1 at 0x4060a1
    /** Constructor (CTextWidget). */
    initTextWidget(): this {
        this.initTextWidgetBase(0);
        setClass(this, CTextWidget);
        this.text = 0;
        this.capacity = 0;
        this.x = 0;
        this.y = 0;
        this.width = 0x64;
        this.height = 0xa;
        this.fontIndex = 1;
        this.caretPos = 0;
        this.scrollOffset = 0;
        this.isAltColor = 0;
        this.isScrollWhenFull = 0;
        this.isCaretVisible = 1;
        this.lastBlinkTick = readTickCount() >>> 0;
        return this;
    }

    // Original: sub_418fc0 at 0x418fc0
    // Returns the flag.
    /** Sets isScrollWhenFull: when 1, typing into a full buffer drops the first character. */
    setScrollWhenFull(enabled: number) {
        const flag = enabled | 0;
        this.isScrollWhenFull = flag;
        return flag;
    }

    // Original: sub_45d080 at 0x45d080
    // Element destructor of a CTextWidget array (called by the vector destructor with flags 2). Returns this.
    /** Runs the CTextWidget dtor and frees the object when bit 0 of the flags is set. */
    destroyArrayElement(deleteFlags: number) {
      this.destructTextBox();
      if ((deleteFlags & 1) !== 0) {
        crtOperatorDelete(this);
      }
      return this;
    }
}

