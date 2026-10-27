// A business block's money-collector record: owner id, collector unit id, active flag, time the collector was lost.
// Base CRefItem; timeStamp is an embedded CPtr.
// Original: vtable 0x47cf20, size 0x18.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import type { CPtr } from "./classes.ts";
// </imports>

// vtable 0x47cf20
export class CCollectorRecord extends CRefItem {
    declare ownerId: number;
    declare collectorId: number;
    declare collectorActive: number;
    declare timeStamp: CPtr;
    declare unknown14: number;   // written (0) when a collector is assigned, never read
    // Original: sub_420ae0 at 0x420ae0
    // Deleting destructor (vtable slot +0).
    destroy(flags: number) {
        setClass(this, CCollectorRecord);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_420ab0 at 0x420ab0
    /** Constructor (CCollectorRecord). */
    initCollectorRecord(): this {
        this.initRefItem(0);
        this.timeStamp.clearValue();
        setClass(this, CCollectorRecord);
        return this;
    }
}
