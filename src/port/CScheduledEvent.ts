// A scheduler event (extends CObjectRef, which holds the target object): when it fires (scheduledTime, a
// CGameTimeValue holding the time value) and a 16-bit event code.
// Original: vtable 0x4777f0, size 0x14.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CGameTimeValue, CObjectRef, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
// </imports>
import type { CGameObject } from "./classes.ts";

export class CScheduledEvent extends CObjectRef {
    declare target: CGameObject;   // scheduler targets are always game objects
    scheduledTime = new CGameTimeValue(); // +0x0c CGameTimeValue
    eventCode = 0;                // +0x10 int16
    // Original: sub_417620 at 0x417620
    /**
     * Constructor (CScheduledEvent).
     *
     * Only the low 16 bits of code are kept.
     */
    initScheduledEvent(targetObj: CGameObject, code: number, time: number): this {
        this.initObjectRef(targetObj);
        this.scheduledTime.value = time >>> 0;  // CGameTimeValue u32
        this.eventCode = int16(code);
        setClass(this, CScheduledEvent);
        return this;
    }

    // Original: sub_417680 at 0x417680
    /**
     * Deleting destructor (CScheduledEvent).
     *
     * The CObjectRef destructor is inlined, hence the two consecutive setClass calls.
     */
    destroy(flags: number) {
        setClass(this, CScheduledEvent);
        setClass(this, CObjectRef);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_4175e0 at 0x4175e0
    /**
     * Returns the event's scheduled time.
     *
     * (The original copies the time into a CGameTimeValue it is given and returns that.)
     */
    getEventTime(): number {
        return this.scheduledTime.value;
    }

    // Original: sub_417600 at 0x417600
    /**
     * Returns the event code.
     *
     * The original returns only a 16-bit value; callers never use the upper half.
     */
    getEventCode() {
        return this.eventCode;
    }
}
