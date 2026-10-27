// A control that does nothing (factory id 50). Extends CControl; no fields of its own.
// Original: vtable 0x4763c8, size 0x10.
// <imports>
import { CControl, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CGameInput, CGameOutput } from "./classes.ts";
// </imports>

// vtable 0x4763c8
export class CNoOpControl extends CControl {
    // Original: sub_404a56 at 0x404a56
    // Returns the factory type id.
    getFactoryId() {
      return FACTORY_ID.NO_OP;
    }

    // Original: sub_404a60 at 0x404a60
    onTimerEvent(eventCode: number) {
      return 1;
    }

    // Original: sub_404a70 at 0x404a70
    // Writes nothing.
    writeToStream(stream: CGameOutput) {
      return; // the original returns a stale value here
    }

    // Original: sub_404a77 at 0x404a77
    // Reads nothing.
    readFromStream(stream: CGameInput) {
      return; // the original returns a stale value here
    }

    // Original: sub_404a80 at 0x404a80
    /** Constructor (CNoOpControl). */
    initNoOpControl(): this {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);                // CControl, inlined
      setClass(this, CNoOpControl);
      return this;
    }
}

