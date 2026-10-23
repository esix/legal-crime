// One bucket of the coarse scheduler's day array: a list (items, an embedded CList) of CScheduledEvent
// records, each inserted directly as the list item.
// Original: vtable 0x477864, size 0x14.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { CScheduledEvent, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

export class CCoarseSchedulerBucket {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4173b8 at 0x4173b8
    // unused is never read. Returns the event's target or 0.
    /** Move cursor by CList op; return the event's target object or 0 */
    seek(op: any, unused: any) {
        const node = this.items.navigate(op);
        if (!node) {
            return 0;
        }
        return node.getWrappedObject();
    }

    // Original: sub_4173f0 at 0x4173f0
    // unused is never read. *outTime = event time or 0; returns outTime.
    /** Move cursor by CList op; write event time (or 0) to out param */
    seekEventTime(outTime: any, op: any, unused: any) {
        const node = this.items.navigate(op);
        if (!node) {
            return outTime.setValue(0);
        }
        return node.getEventTime(outTime);
    }

    // Original: sub_417430 at 0x417430
    // unused is never read. Returns the event code or 0.
    /** Move cursor by CList op; return the event's code or 0 */
    seekEventCode(op: any, unused: any) {
        const node = this.items.navigate(op);
        if (!node) {
            return 0;
        }
        // UNVERIFIED: in the original only the low 16 bits of the result are the code; the upper 16 bits are
        // left over from the event pointer. The port returns the 16-bit code only.
        return node.getEventCode();
    }

    // Original: sub_417464 at 0x417464
    // unused is never read. Returns the raw list item (the event record).
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: any, unused: any) {
        return this.items.navigate(op);
    }

    // Original: sub_417480 at 0x417480
    // Appends a new event record (insert mode 8); only the low 16 bits of code are used. Returns the
    // CList insertItem result.
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: any, code: any, time: any) {
        let refItem = new CScheduledEvent().initScheduledEvent(target, code, time);
        return this.items.insertItem(8, refItem);
    }

    // Original: sub_4174c0 at 0x4174c0
    // Returns the 16-bit count of removed events.
    /** Remove every event whose target is item; return removed count */
    removeAll(item: any) {
        let removedCount = 0;
        let entry = this.seek(4, removedCount);
        if (entry) {
            do {
                if (entry === item) {
                    this.removeCurrent();
                    removedCount = (removedCount + 1) & 0xffff;   // 16-bit counter
                }
                entry = this.seek(5, 0);
            } while (entry);
        }
        return removedCount;
    }

    // Original: sub_417504 at 0x417504
    // Returns the result of the last call made (CList removeCurrent, or the record's deleting destructor).
    /** Unlink the cursor event and delete its record */
    removeCurrent() {
        const current = this.seekRecord(3, 0);
        // If the list is empty, the original CList removeCurrent returns without setting a result, so the
        // function still holds the seekRecord result.
        const listEmpty = this.items.field_0xc === 0;
        let result = this.items.removeCurrent();
        if (listEmpty) result = current;
        if (current) {
            result = current.destroy(1);
        }
        return result;                         // result of the last call
    }

    // Original: sub_417810 at 0x417810
    // Deleting destructor (callback of the bucket array's vector destructor).
    /** Destructor (CCoarseSchedulerBucket); does not free the object. */
    destructCoarseSchedulerBucket(flags: any): any {
        setClass(this, CCoarseSchedulerBucket);
        this.items.destroyList();     // CList destroy
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_417840 at 0x417840
    // Callback of the bucket array's vector constructor. Returns this.
    /** Constructor (CCoarseSchedulerBucket). */
    initCoarseSchedulerBucket(): any {
        this.items.initList();         // CList init
        setClass(this, CCoarseSchedulerBucket);
        return this;
    }

    vt8(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).addEvent(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved

}

