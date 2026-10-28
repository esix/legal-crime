// One bucket of the coarse scheduler's day array: a list (items, an embedded CList) of CScheduledEvent
// records, each inserted directly as the list item.
// Original: vtable 0x477864, size 0x14.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { CScheduledEvent, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { LIST_INSERT, LIST_OP } from "./ids.ts";
// </imports>
import type { CGameObject, CList } from "./classes.ts";

export class CCoarseSchedulerBucket {
    declare items: CList<CScheduledEvent>;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4173b8 at 0x4173b8
    // unused is never read. Returns the event's target or 0.
    /** Move cursor by CList op; return the event's target object or 0 */
    seek(op: number, unused: number) {
        const node = this.items.navigate(op);
        if (!node) {
            return 0;
        }
        return node.getWrappedObject();
    }

    // Original: sub_417464 at 0x417464
    // unused is never read. Returns the raw list item (the event record).
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: number, unused: number) {
        return this.items.navigate(op);
    }

    // Original: sub_417480 at 0x417480
    // Appends a new event record (LIST_INSERT.BACK); only the low 16 bits of code are used. Returns the
    // CList insertItem result.
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: CGameObject, code: number, time: number) {
        const record = new CScheduledEvent().initScheduledEvent(target, code, time);
        return this.items.insertItem(LIST_INSERT.BACK, record);
    }

    // Original: sub_4174c0 at 0x4174c0
    // Returns the 16-bit count of removed events.
    /** Remove every event whose target is item; return removed count */
    removeAll(item: CGameObject) {
        let removedCount = 0;
        let entry = this.seek(LIST_OP.FIRST, 0);
        if (entry) {
            do {
                if (entry === item) {
                    this.removeCurrent();
                    removedCount = (removedCount + 1) & 0xffff;   // 16-bit counter
                }
                entry = this.seek(LIST_OP.NEXT, 0);
            } while (entry);
        }
        return removedCount;
    }

    // Original: sub_417504 at 0x417504
    // Returns the result of the last call made (CList removeCurrent, or the record's deleting destructor).
    /** Unlink the cursor event and delete its record */
    removeCurrent() {
        const current = this.seekRecord(LIST_OP.CURRENT, 0);
        // If the list is empty, CList.removeCurrent returns without setting a result (undefined here), so the original
        // still holds the cursor lookup's result (0): modelled by listEmpty. CCoarseSchedulerBucket, CSchedulerBucket
        // and CObList do the same.
        const listEmpty = this.items.itemCount === 0;
        let result: any = this.items.removeCurrent();   // any: removeCurrent's result, the cursor item or the destructor's result
        if (listEmpty) result = current;
        if (current) {
            result = current.destroy(1);
        }
        return result;                         // result of the last call
    }

    // Original: sub_417810 at 0x417810
    // Callback of the bucket array's vector destructor.
    /** Deleting destructor: frees the embedded list and deletes this if flags bit 0 set. */
    destroy(flags: number): this {
        setClass(this, CCoarseSchedulerBucket);
        this.items.destroyList();     // CList destroy
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_417840 at 0x417840
    // Callback of the bucket array's vector constructor.
    /** Constructor (CCoarseSchedulerBucket). */
    initCoarseSchedulerBucket(): this {
        this.items.initList();         // CList init
        setClass(this, CCoarseSchedulerBucket);
        return this;
    }

}

