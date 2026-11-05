// A 32-bit unsigned value member (mostly game times in minutes), held as a nested object (CWorld,
// CCollectorRecord, CScheduledEvent, ...). Time arithmetic on plain values is in gameTime.ts.
// Original: size 0x4, no vtable.
// <imports>
import { LayoutObject } from "../runtime/layouts.ts";
// </imports>

// CPtr has no vtable; its member functions are methods of this class (create one with new CPtr()).
export class CPtr extends LayoutObject {
    value = 0;   // +0x00 uint32

    // Original: sub_402cb0 at 0x402cb0
    /** Stores value as an unsigned 32-bit value; returns this. */
    setValue(value: number) {
        this.value = value >>> 0;
        return this;
    }

    // Original: sub_403430 at 0x403430
    /** Returns the stored 32-bit value. */
    getValue() {
        return this.value;
    }

    // Original: sub_4208f0 at 0x4208f0
    /** Sets the stored value to 0; returns this. */
    clearValue() {
        this.value = 0;
        return this;
    }
}
