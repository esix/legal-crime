// CCoarseSchedulerBucket — vtable 0x477864, size 0x14 (docs/specs/structs/WorldScheduler.md §H).
// One bucket of a CCoarseScheduler day array (E.3b). items (+0x4) = embedded CList (nested object, §I).
// Elements are CScheduledEvent event records, inserted directly as the CList item.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { CScheduledEvent, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x477864
export class CCoarseSchedulerBucket {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4173b8 at 0x4173b8
    // Slot +0x08. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read (callers push it, e.g. 0x4174ca push edi(0)). Returns the event target (event+8) or 0.
    /** Move cursor by CList op; return the event's target object or 0 */
    seek(op: any, unused: any) {
        const node = this.items.navigate(op);
        if (!node) {
            return 0;
        }
        return node.getWrappedObject();
    }

    // Original: sub_4173f0 at 0x4173f0
    // Slot +0x00. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = out CPtr, s1 = CList op; s2 is
    // popped but never read. *out = event time (sub_4175e0) or 0 (sub_402cb0); returns out.
    /** Move cursor by CList op; write event time (or 0) to out param */
    seekEventTime(outTime: any, op: any, unused: any) {
        const node = this.items.navigate(op);
        if (!node) {
            return outTime.setValue(0);
        }
        return node.getEventTime(outTime);
    }

    // Original: sub_417430 at 0x417430
    // Slot +0x04. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read. Returns the event code (sub_417600) or 0.
    /** Move cursor by CList op; return the event's code or 0 */
    seekEventCode(op: any, unused: any) {
        const node = this.items.navigate(op);
        if (!node) {
            return 0;
        }
        // ret 8. sub_417600 sets only ax (upper half =
        // high half of the event pointer). UNVERIFIED: this slot returns eax, so its upper 16 bits are that pointer
        // half in the original (JS: the int16 value only); callers of this slot that use the upper bits must be marked there.
        return node.getEventCode();
    }

    // Original: sub_417464 at 0x417464
    // Slot +0x0c. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read. Returns the raw CList item (the event record) of the op.
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: any, unused: any) {
        return this.items.navigate(op);
    }

    // Original: sub_417480 at 0x417480
    // Slot +0x10. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = target, s1 = code (low word read by
    // sub_417620), s2 = time (passed directly, no CPtr temporary). Appends a new event record (insert mode 8).
    // Returns the sub_41f3e0 result.
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: any, code: any, time: any) {
        let refItem = new CScheduledEvent().initScheduledEvent(target, code, time);  // ctor sub_417620 = CScheduledEvent
        return this.items.insertItem(8, refItem);
    }

    // Original: sub_4174c0 at 0x4174c0
    // Slot +0x14. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = target.
    // Iterates with slot +0x8 and removes every event of target with slot +0x18. Returns the count
    // (16-bit counter di, edi zeroed at 0x4174c8, so the upper half of eax is 0).
    /** Remove every event whose target is item; return removed count */
    removeAll(item: any) {
        let removedCount = 0;
        let entry = this.seek(4, removedCount);
        if (entry) {
            do {
                if (entry === item) {
                    this.removeCurrent();
                    removedCount = (removedCount + 1) & 0xffff;   // 16-bit; upper half of edi stays 0
                }
                entry = this.seek(5, 0);
            } while (entry);
        }
        return removedCount;
    }

    // Original: sub_417504 at 0x417504
    // Slot +0x18. __thiscall (ecx = this), plain ret. Removes the cursor node and deletes its event record.
    // Returns eax as left by the last call (sub_41f670, or the record's deleting dtor).
    /** Unlink the cursor event and delete its record */
    removeCurrent() {
        const current = this.seekRecord(3, 0);
        // If the CList is empty, sub_41f670 takes 0x41f679..0x41f67e (cmp word [esi+0xc], 0; je 0x41f6f5) and returns at
        // 0x41f6f9 without writing eax (JS: undefined), so eax is still the vt[0xc] result (0x417516: mov ebx, eax;
        // lea ecx, [esi+4] leaves eax).
        const listEmpty = this.items.field_0xc === 0;
        let result = this.items.removeCurrent();
        if (listEmpty) result = current;
        if (current) {
            result = current.destroy(1);
        }
        return result;                         // eax from the last call
    }

    // Original: sub_417810 at 0x417810
    // Deleting dtor (vector-dtor callback of sub_4177e0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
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
    // Ctor (vector-ctor callback of sub_4172d7). fastcall (ecx = this), plain ret. Returns this.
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

