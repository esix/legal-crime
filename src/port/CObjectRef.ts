// List item wrapping a reference to another object (also used as an event target). Base CRefItem.
// Original: vtable 0x4777f8, size 0xc.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CGameObject } from "./classes.ts";

// vtable 0x4777f8
export class CObjectRef extends CRefItem {
    declare target: CGameObject;   // set by the constructor and never cleared
    // Original: sub_4176e0 at 0x4176e0
    // Deleting destructor.
    destroy(flags: number) {
            setClass(this, CObjectRef);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_4175c0 at 0x4175c0
    /** Returns the wrapped object. */
    getWrappedObject() {
        return this.target;
    }

    // Original: sub_43c320 at 0x43c320
    /** Returns the wrapped object as the event target (same as getWrappedObject). */
    getEventTarget() {
        return this.target;
    }

    // Original: sub_417650 at 0x417650
    /** Constructor (CObjectRef). */
    initObjectRef(targetObj: CGameObject): any {
        this.initRefItem(0);
        this.target = targetObj;
        setClass(this, CObjectRef);
        return this;
    }
}

