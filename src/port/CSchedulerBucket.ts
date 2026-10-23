// One bucket of the scheduler's day array: an embedded CList (items) of CScheduledEvent records, each holding
// a target object, an event code and a time. Methods take a CList cursor op (navigate) and act on the record
// it lands on.
// Original: vtable 0x477828, size 0x14.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { CPtr, CScheduledEvent, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CGameObject } from "./classes.ts";

// vtable 0x477828
export class CSchedulerBucket {
    [key: string]: any;   // fields are not declared yet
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

    // Original: sub_416860 at 0x416860
    // outTime is a CPtr out-parameter; the third argument is never read. Returns outTime.
    /** Move cursor by CList op; write event time (or 0) to out param */
    seekEventTime(outTime: any, op: any, unused: any) {
        const record = this.items.navigate(op);
        if (!record) {
            return outTime.setValue(0);
        }
        return record.getEventTime(outTime);
    }

    // Original: sub_4168a0 at 0x4168a0
    // The second argument is never read. Returns the event code or 0.
    /** Move cursor by CList op; return the event's code or 0 */
    seekEventCode(op: any, unused: any) {
        const record = this.items.navigate(op);
        if (!record) {
            return 0;
        }
        // UNVERIFIED: in the original the code is only 16 bits and the upper 16 bits of the return value are the
        // high half of the event pointer; here only the 16-bit code is returned. Callers that use the upper bits
        // must be marked there.
        return record.getEventCode();
    }

    // Original: sub_4168d4 at 0x4168d4
    // The second argument is never read.
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: number, unused: number) {
        return this.items.navigate(op);
    }

    // Original: sub_4168f0 at 0x4168f0
    // Only the low 16 bits of code are used. Appends the record (insert mode 8); returns the insertItem result.
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: CGameObject, code: number, time: number) {
        const timePtr = new CPtr(); // stack temporary
        let record = new CScheduledEvent();
        const timeVal = timePtr.setValue(time);
        record = record.initScheduledEvent(target, code, timeVal.value);
        return this.items.insertItem(8, record);
    }

    // Original: sub_416940 at 0x416940
    // Walks the list with seek() and removes every event of the target with removeCurrent(). The count is a
    // 16-bit counter.
    /** Remove every event whose target is item; return removed count */
    removeAll(item: CGameObject) {
        let count = 0;
        let target = this.seek(4, count);
        if (target) {
            do {
                if (target === item) {
                    this.removeCurrent();
                    count = (count + 1) & 0xffff;   // 16-bit counter
                }
                target = this.seek(5, 0);
            } while (target);
        }
        return count;
    }

    // Original: sub_416984 at 0x416984
    // Removes the cursor node and deletes its event record. Returns the result of the last call made.
    /** Unlink the cursor event and delete its record */
    removeCurrent() {
        const record = this.seekRecord(3, 0);
        // UNVERIFIED: if the list is empty, CList.removeCurrent returns nothing (JS: undefined); the original then
        // returns a stale value, the seekRecord() result. Callers using this result must be marked.
        let res = this.items.removeCurrent();
        if (record) {
            res = record.destroy(1);
        }
        return res;                         // result of the last call
    }

    // Original: sub_417790 at 0x417790
    // Used as the vector-destructor callback for the day array.
    /** Deleting destructor: frees the embedded list and deletes this if flags bit 0 set. */
    destroySchedList(flags: number) {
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
    initSchedulerBucket(): any {
        this.items.initList();
        setClass(this, CSchedulerBucket);
        return this;
    }

    vt8(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).addEvent(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved

}

