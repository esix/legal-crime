// CRefItem_4777f8 — vtable 0x4777f8, size 0xc (docs/specs/structs/WorldScheduler.md §L).
// Base CRefItem; target (+0x8) = wrapped pointer / event target.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x4777f8
export class CRefItem_4777f8 extends CRefItem {
    // Original: sub_4176e0 at 0x4176e0
    // Deleting dtor (vtable 0x4777f8 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_4777f8);
            this.destructRefItem();
            if ((flags & 0x1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_4175c0 at 0x4175c0
    // __thiscall (ecx = this), no stack slots (plain ret). Returns target (+0x8).
    /** Returns the wrapped object pointer (+0x8). */
    getWrappedObject(): any {
        return this.target;
    }

    // Original: sub_43c320 at 0x43c320
    // __thiscall (ecx = this), no stack slots (plain ret). Returns target (+0x8) (same body as sub_4175c0).
    /** Returns the wrapped object (+0x8) as the event target (same as getWrappedObject). */
    getEventTarget(): any {
        return this.target;
    }

    // Original: sub_417650 at 0x417650
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = wrapped pointer.
    /** Constructor (CRefItem_4777f8). */
    initRefItem4777f8(targetObj: any): any {
        this.initRefItem(0);
        this.target = targetObj;
        setClass(this, CRefItem_4777f8);
        return this;
    }
}

