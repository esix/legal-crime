// Abstract base of the text widgets (text box, scroll bar). Widgets are linked in a circular list.
// Original: vtable 0x476648.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { setClass } from "./classes.ts";
// </imports>

// vtable 0x476648
export class CTextWidgetBase {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4072a0 at 0x4072a0
    /** Draws the widget (text box with caret, or scroll bar). */
    draw() {
      // empty body
      return; // the original returns no value here
    }

    // Original: sub_4072b0 at 0x4072b0
    /** Handles a keyboard key (edit/caret movement); returns 1 after an extended key. */
    handleKey(keyCode: any, keyFlags: any) {
      return 0;
    }

    // Original: sub_406080 at 0x406080
    /** Constructor (CTextWidgetBase). */
    initTextWidgetBase(kind: number): any {
      setClass(this, CTextWidgetBase);
      this.isFocused = 0;
      this.widgetKind = kind | 0;
      this.nextWidget = this;
      this.prevWidget = this;
      return this;
    }

}
