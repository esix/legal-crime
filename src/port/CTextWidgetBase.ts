// Abstract base of the text widgets (text box, scroll bar). Widgets are linked in a circular list.
// Original: vtable 0x476648.
// <imports>
import { LayoutObject } from "../runtime/layouts.ts";
import { NULL } from "../runtime/mem.ts";
import { setClass } from "./classes.ts";
// </imports>

// vtable 0x476648
export class CTextWidgetBase extends LayoutObject {
    widgetKind = 0;
    nextWidget: CTextWidgetBase = NULL;   // set by the constructor (a lone widget links to itself)
    prevWidget: CTextWidgetBase = NULL;
    isFocused = 0;

    // Original: sub_4072a0 at 0x4072a0
    /** Draws the widget (text box with caret, or scroll bar). */
    draw() {
      // empty body
      return;
    }

    // Original: sub_4072b0 at 0x4072b0
    /** Handles a keyboard key (edit/caret movement); returns 1 after an extended key. */
    handleKey(keyCode: number, keyFlags: number) {
      return 0;
    }

    // Original: sub_406080 at 0x406080
    /** Constructor (CTextWidgetBase). */
    initTextWidgetBase(kind: number): this {
      setClass(this, CTextWidgetBase);
      this.isFocused = 0;
      this.widgetKind = kind | 0;
      this.nextWidget = this;
      this.prevWidget = this;
      return this;
    }

}
