// CSchedulerBucket — vtable 0x477828, size 0x14 (docs/specs/structs/WorldScheduler.md §G).
// One bucket of a CScheduler day array (E.3a). items (+0x4) = embedded CList (nested object, §I).
// Elements are CScheduledEvent event records, inserted directly as the CList item.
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
    // Slot +0x08. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read (callers push it, e.g. 0x41694a push edi(0)). Returns the event target (event+8) or 0.
    /** Move cursor by CList op; return the event's target object or 0 */
    seek(op: number, unused: number) {
        const record = this.items.navigate(op);
        if (!record) {
            return 0;
        }
        return record.getWrappedObject();
    }

    // Original: sub_416860 at 0x416860
    // Slot +0x00. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = out CPtr, s1 = CList op; s2 is
    // popped but never read. *out = event time (sub_4175e0) or 0 (sub_402cb0); returns out.
    /** Move cursor by CList op; write event time (or 0) to out param */
    seekEventTime(outTime: any, op: any, unused: any) {
        const record = this.items.navigate(op);
        if (!record) {
            return outTime.setValue(0);
        }
        return record.getEventTime(outTime);
    }

    // Original: sub_4168a0 at 0x4168a0
    // Slot +0x04. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read. Returns the event code (sub_417600) or 0.
    /** Move cursor by CList op; return the event's code or 0 */
    seekEventCode(op: any, unused: any) {
        const record = this.items.navigate(op);
        if (!record) {
            return 0;
        }
        // ret 8. sub_417600 sets only ax (upper half =
        // high half of the event pointer). UNVERIFIED: this slot returns eax, so its upper 16 bits are that pointer
        // half in the original (JS: the int16 value only); callers of this slot that use the upper bits must be marked there.
        return record.getEventCode();
    }

    // Original: sub_4168d4 at 0x4168d4
    // Slot +0x0c. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read. Returns the raw CList item (the event record) of the op.
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: number, unused: number) {
        return this.items.navigate(op);
    }

    // Original: sub_4168f0 at 0x4168f0
    // Slot +0x10. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = target, s1 = code (low word read by
    // sub_417620), s2 = time. Appends a new event record (insert mode 8). Returns the sub_41f3e0 result.
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: CGameObject, code: number, time: number) {
        const timePtr = new CPtr(); // [ebp-0x4] stack CPtr temporary (decision X2 / X3)
        let record = new CScheduledEvent();  // ctor sub_417620 = CScheduledEvent
        const timeVal = timePtr.setValue(time);
        record = record.initScheduledEvent(target, code, timeVal.value);
        return this.items.insertItem(8, record);
    }

    // Original: sub_416940 at 0x416940
    // Slot +0x14. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = target.
    // Iterates with slot +0x8 and removes every event of target with slot +0x18. Returns the count
    // (16-bit counter di, edi zeroed at 0x416948, so the upper half of eax is 0).
    /** Remove every event whose target is item; return removed count */
    removeAll(item: CGameObject) {
        let count = 0;
        let target = this.seek(4, count);
        if (target) {
            do {
                if (target === item) {
                    this.removeCurrent();
                    count = (count + 1) & 0xffff;   // 16-bit; upper half of edi stays 0
                }
                target = this.seek(5, 0);
            } while (target);
        }
        return count;
    }

    // Original: sub_416984 at 0x416984
    // Slot +0x18. __thiscall (ecx = this), plain ret. Removes the cursor node and deletes its event record.
    // Returns eax as left by the last call (sub_41f670, or the record's deleting dtor).
    /** Unlink the cursor event and delete its record */
    removeCurrent() {
        const record = this.seekRecord(3, 0);
        // UNVERIFIED: if the CList is empty (word +0xc == 0) sub_41f670 never writes eax (JS: undefined); the original
        // then returns the stale eax = the vt[0xc] result still in eax (= ebx, 0x416996). Callers using this result must be marked.
        let res = this.items.removeCurrent();
        if (record) {
            res = record.destroy(1);
        }
        return res;                         // eax from the last call
    }

    // Original: sub_417790 at 0x417790
    // Deleting dtor (vector-dtor callback of sub_417760). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Deleting destructor: frees the embedded list and deletes this if flags bit 0 set. */
    destroySchedList(flags: number) {
        setClass(this, CSchedulerBucket);
        this.items.destroyList();     // CList destroy
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_4177c0 at 0x4177c0
    // Ctor (vector-ctor callback of sub_416e35). fastcall (ecx = this), plain ret. Returns this.
    /** Constructor (CSchedulerBucket). */
    initSchedulerBucket(): any {
        this.items.initList();         // CList init
        setClass(this, CSchedulerBucket);
        return this;
    }


    vt8(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved


    vt10(...args: any[]): any { return (this as any).addEvent(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved

}

