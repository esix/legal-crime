// One bucket of the scheduler's day array: an embedded CList (items) of CScheduledEvent records, each holding
// a target object, an event code and a time. Methods take a CList cursor op (navigate) and act on the record
// it lands on.
// Original: vtable 0x477828, size 0x14.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { CScheduledEvent, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { LIST_INSERT, LIST_OP } from "./ids.ts";
// </imports>
import type { CGameObject, CList } from "./classes.ts";

// vtable 0x477828
export class CSchedulerBucket {
    declare items: CList<CScheduledEvent>;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_416825 at 0x416825
    // The second argument is never read. Returns the event's target or 0.
    /** Move cursor by CList op; return the event's target object or 0 */
    seek(op: number, unused: number) {
        const record = this.items.navigate(op);
        if (!record) {
            return 0;
        }
        return record.getWrappedObject();
    }

    // Original: sub_4168d4 at 0x4168d4
    // The second argument is never read.
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: number, unused: number) {
        return this.items.navigate(op);
    }

    // Original: sub_4168f0 at 0x4168f0
    // Only the low 16 bits of code are used. Appends the record (LIST_INSERT.BACK); returns the insertItem result.
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: CGameObject, code: number, time: number) {
        const record = new CScheduledEvent().initScheduledEvent(target, code, time >>> 0);
        return this.items.insertItem(LIST_INSERT.BACK, record);
    }

    // Original: sub_416940 at 0x416940
    // Walks the list with seek() and removes every event of the target with removeCurrent(). The count is a
    // 16-bit counter.
    /** Remove every event whose target is item; return removed count */
    removeAll(item: CGameObject) {
        let count = 0;
        let target = this.seek(LIST_OP.FIRST, 0);
        if (target) {
            do {
                if (target === item) {
                    this.removeCurrent();
                    count = (count + 1) & 0xffff;   // 16-bit counter
                }
                target = this.seek(LIST_OP.NEXT, 0);
            } while (target);
        }
        return count;
    }

    // Original: sub_416984 at 0x416984
    // Removes the cursor node and deletes its event record. Returns the result of the last call made (no caller reads it).
    /** Unlink the cursor event and delete its record */
    removeCurrent() {
        const record = this.seekRecord(LIST_OP.CURRENT, 0);
        // If the list is empty, CList.removeCurrent returns without setting a result (undefined here), so the original
        // still holds the cursor lookup's result (0): modelled by listEmpty. CCoarseSchedulerBucket, CSchedulerBucket
        // and CObList do the same.
        const listEmpty = this.items.itemCount === 0;
        let result: any = this.items.removeCurrent();   // any: removeCurrent's result, the cursor item or the destructor's result
        if (listEmpty) result = record;
        if (record) {
            result = record.destroy(1);
        }
        return result;                      // result of the last call
    }

    // Original: sub_417790 at 0x417790
    // Used as the vector-destructor callback for the day array.
    /** Deleting destructor: frees the embedded list and deletes this if flags bit 0 set. */
    destroy(flags: number) {
        setClass(this, CSchedulerBucket);
        this.items.destroyList();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_4177c0 at 0x4177c0
    // Used as the vector-constructor callback for the day array.
    /** Constructor (CSchedulerBucket). */
    initSchedulerBucket(): this {
        this.items.initList();
        setClass(this, CSchedulerBucket);
        return this;
    }

}

