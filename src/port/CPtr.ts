// A 32-bit unsigned value member (mostly game times in minutes), held as a nested object and passed by reference
// (stack temporaries, CWorld, CCollectorRecord, CScheduledEvent).
// Original: size 0x4, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { udiv32 } from "../runtime/mem.js";
import { getBaseTimeIntervalIndirect, getWeekLengthMinutes } from "./gameTime.js";
// </imports>

// CPtr has no vtable; its member functions are methods of this class (create one with new CPtr()).
export class CPtr {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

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

    // Original: sub_420a90 at 0x420a90
    /** Stores value in this and in outPtr; returns outPtr. */
    setValueAndCopyTo(outPtr: CPtr, value: number) {
        this.value = value >>> 0;
        return outPtr.setValue(value);
    }

    // Original: sub_429870 at 0x429870
    // out = P * (this / P + 1), unsigned, with P = getBaseTimeIntervalIndirect() = 60.
    /** Writes to outPtr the next multiple of 60 strictly above this value; returns outPtr. */
    roundUpToNextPeriod(outPtr: CPtr) {
        const periodA = getBaseTimeIntervalIndirect();
        const curValue = this.value;
        const periodB = getBaseTimeIntervalIndirect();
        // unsigned 32-bit division
        const q = udiv32(curValue, periodB, 0x42988d);
        const count = (q + 1) | 0;
        // first period value; low 32 bits kept
        const rounded = Math.imul(periodA, count) >>> 0;
        return outPtr.setValue(rounded);
    }

    // Original: sub_402ce0 at 0x402ce0
    // out = (this / P) * P with P = getWeekLengthMinutes(), unsigned.
    /** Writes this time rounded down to a multiple of 10080 minutes into outPtr. */
    roundDownToWeek(outPtr: any) {
        const t0 = getWeekLengthMinutes();
        const v = this.value;
        const d = getWeekLengthMinutes();
        const q = udiv32(v, d, 0x402cfd);
        const prod = Math.imul(t0, q) >>> 0;
        return outPtr.setValue(prod);
    }

    // Original: sub_402d30 at 0x402d30
    // As roundDownToWeek but out = (this / P + 1) * P.
    /** Writes the next multiple of 10080 minutes strictly above this time into outPtr. */
    roundUpToNextWeek(outPtr: any) {
        const t0 = getWeekLengthMinutes();
        const v = this.value;
        const d = getWeekLengthMinutes();
        let q = udiv32(v, d, 0x402d4d);
        q = (q + 1) | 0;
        const prod = Math.imul(t0, q) >>> 0;
        return outPtr.setValue(prod);
    }
}

