// One bucket of the scheduler's day array: an embedded CList (items) of CScheduledEvent records, each holding
// a target object, an event code and a time. Methods take a CList cursor op (navigate) and act on the record
// it lands on.
// Original: vtable 0x477828, size 0x14 (embedded only).
// <imports>
import { CList, CScheduledEvent, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { LIST_INSERT, LIST_OP } from "./ids.ts";
// </imports>
import type { CGameObject } from "./classes.ts";

// vtable 0x477828
export class CSchedulerBucket {
    items: CList<CScheduledEvent> = new CList();   // +0x04 CList

    // Original: sub_4177c0 at 0x4177c0
    /**
     * Constructor (CSchedulerBucket).
     *
     * Used as the vector-constructor callback for the day array.
     */
    initSchedulerBucket(): this {
        this.items.initList();
        setClass(this, CSchedulerBucket);
        return this;
    }

    // Original: sub_417790 at 0x417790
    /**
     * Deleting destructor (CSchedulerBucket): frees the embedded list and deletes this if flags bit 0 set.
     *
     * Used as the vector-destructor callback for the day array.
     */
    destroy(flags: number) {
        setClass(this, CSchedulerBucket);
        this.items.destroyList();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_416825 at 0x416825
    /**
     * Moves cursor by CList op; returns the event's target object or 0.
     *
     * The second argument is never read.
     */
    seek(op: number, unused: number) {
        const record = this.items.navigate(op);
        if (!record) {
            return 0;
        }
        return record.getWrappedObject();
    }

    // Original: sub_4168d4 at 0x4168d4
    /**
     * Moves cursor by CList op; returns the raw event record.
     *
     * The second argument is never read.
     */
    seekRecord(op: number, unused: number) {
        return this.items.navigate(op);
    }

    // Original: sub_4168f0 at 0x4168f0
    /**
     * Appends a new scheduled event record (target, code, time) to this bucket.
     *
     * Only the low 16 bits of code are used. Appends the record (LIST_INSERT.BACK).
     */
    addEvent(target: CGameObject, code: number, time: number) {
        const record = new CScheduledEvent().initScheduledEvent(target, code, time >>> 0);
        this.items.insertItem(LIST_INSERT.BACK, record);
    }

    // Original: sub_416940 at 0x416940
    /**
     * Removes every event whose target is item.
     *
     * Walks the list with seek() and removes with removeCurrent().
     */
    removeAll(item: CGameObject) {
        let target = this.seek(LIST_OP.FIRST, 0);
        while (target) {
            if (target === item) {
                this.removeCurrent();
            }
            target = this.seek(LIST_OP.NEXT, 0);
        }
    }

    // Original: sub_416984 at 0x416984
    /** Unlinks the cursor event and deletes its record. */
    removeCurrent() {
        const record = this.seekRecord(LIST_OP.CURRENT, 0);
        this.items.removeCurrent();
        if (record) {
            record.destroy(1);
        }
    }

}

