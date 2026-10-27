// A business block's money-collector record: owner id, collector unit id, active flag, time the collector was lost.
// Base CRefItem; timeStamp is an embedded CPtr.
// Original: vtable 0x47cf20, size 0x18.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import type { CPtr } from "./classes.ts";
// </imports>

// vtable 0x47cf20
export class CCollectorRecord extends CRefItem {
    declare ownerId: number;
    declare collectorId: number;
    declare collectorActive: number;
    declare timeStamp: CPtr;
    declare unknown14: number;
    // Original: sub_420ae0 at 0x420ae0
    // Deleting destructor (vtable slot +0).
    destroy(flags: any) {
            setClass(this, CCollectorRecord);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_420ab0 at 0x420ab0
    /** Constructor (CCollectorRecord). */
    initCollectorRecord(): any {
        this.initRefItem(0);
        this.timeStamp.clearValue();
        setClass(this, CCollectorRecord);
        return this;
    }
}
