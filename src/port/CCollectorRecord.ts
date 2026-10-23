// CCollectorRecord — vtable 0x47cf20, size 0x18, a business block's money-collector record: owner id, collector unit id, active flag, time the collector was lost.
// Base CRefItem; timeStamp (+0x10) = embedded CPtr (nested { field_0x0 }, decision X3).
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x47cf20
export class CCollectorRecord extends CRefItem {
    // Original: sub_420ae0 at 0x420ae0
    // Deleting dtor (vtable 0x47cf20 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any) {
            setClass(this, CCollectorRecord);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_420ab0 at 0x420ab0
    // Ctor. __thiscall (ecx = this), no stack slots (plain ret).
    /** Constructor (CCollectorRecord). */
    initCollectorRecord(): any {
        this.initRefItem(0);
        this.timeStamp.clearValue();
        setClass(this, CCollectorRecord);
        return this;
    }
}
