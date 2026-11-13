// List item wrapping a reference to another object (also used as an event target). Base CRefItem.
// Original: vtable 0x4777f8, size 0xc.
// <imports>
import { NULL } from "../runtime/mem.ts";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
// </imports>
import type { CGameObject, CVictoryCondition } from "./classes.ts";

// vtable 0x4777f8
export class CObjectRef extends CRefItem {
    // Set by the constructor and never cleared. WORLD_LIST.VICTORY_CONDITIONS wraps victory conditions, which are not
    // game objects.
    target: CGameObject | CVictoryCondition = NULL;   // +0x08
    // Original: sub_4176e0 at 0x4176e0
    /** Deleting destructor (CObjectRef). */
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
    initObjectRef(targetObj: CGameObject | CVictoryCondition): this {
        this.initRefItem(0);
        this.target = targetObj;
        setClass(this, CObjectRef);
        return this;
    }
}

