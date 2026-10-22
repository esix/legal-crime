// CRefItem_4777f0 — vtable 0x4777f0, size 0x14, scheduler event record (docs/specs/structs/WorldScheduler.md §M).
// Base CRefItem_4777f8 (+0x8 = target). scheduledTime (+0xc) = embedded CPtr (nested { field_0x0 }, decision X3),
// eventCode (+0x10) = int16 event code.
// <imports>
import { int16 } from "../runtime/mem.js";
import { CRefItem_4777f8, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CGameObject, CPtr } from "./classes.ts";

// vtable 0x4777f0
export class CRefItem_4777f0 extends CRefItem_4777f8 {
    // Original: sub_417680 at 0x417680
    // Deleting dtor (vtable 0x4777f0 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    // The intermediate CRefItem_4777f8 dtor is inlined: two consecutive vtable stores.
    destroy(flags: number) {
            setClass(this, CRefItem_4777f0);
            setClass(this, CRefItem_4777f8);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_4175e0 at 0x4175e0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = out CPtr. *out = this->+0xc; returns out.
    /** Copies the event's scheduled time (+0xc) into outTime and returns it. */
    getEventTime(outTime: CPtr) {
        const time = this.scheduledTime.value;
        outTime.value = time;
        return outTime;
    }

    // Original: sub_417600 at 0x417600
    // __thiscall (ecx = this), no stack slots (plain ret). Returns word +0x10 in ax only
    // (0x41760a: mov ax, word [eax+0x10]; upper 16 bits of eax = high half of `this`, never meaningful).
    /** Returns the event code (+0x10). */
    getEventCode() {
        return this.eventCode;
    }

    // Original: sub_417620 at 0x417620
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = target, s1 = code (low word read), s2 = time.
    /** Constructor (CRefItem_4777f0). */
    initRefItem4777f0(targetObj: CGameObject, code: number, time: number): any {
        this.initRefItem4777f8(targetObj);
        this.scheduledTime.value = time >>> 0;  // CPtr u32
        this.eventCode = int16(code);
        setClass(this, CRefItem_4777f0);
        return this;
    }
}
