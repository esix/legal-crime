// A business block's money-collector record: owner id, collector unit id, active flag, time the collector was lost.
// Base CRefItem; timeStamp is an embedded CGameTimeValue.
// Original: vtable 0x47cf20, size 0x18.
// <imports>
import { CGameTimeValue, CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
// </imports>

// vtable 0x47cf20
export class CCollectorRecord extends CRefItem {
    ownerId = 0;              // +0x08 int16
    collectorId = 0;          // +0x0a int16
    collectorActive = 0;      // +0x0c
    timeStamp = new CGameTimeValue(); // +0x10 CGameTimeValue
    unused14 = 0;             // +0x14 int16, written (0) when a collector is assigned, never read
    // Original: sub_420ae0 at 0x420ae0
    /** Deleting destructor (CCollectorRecord): vtable slot +0. */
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
