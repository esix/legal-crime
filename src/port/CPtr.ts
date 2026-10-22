// CPtr — 4-byte value member (docs/specs/structs/WorldScheduler.md §J; _layouts.json "CPtr").
// Layout: value (+0x0) = uint32 value. Per decision X3 a CPtr is a nested object { value (+0x0) }
// passed by reference (stack temporaries, CWorld+0x166, CRefItem_47cf20+0x10, CRefItem_4777f0+0xc).
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { udiv32 } from "../runtime/mem.js";
import { getWeekLengthMinutes } from "./free_402000.js";
import { getConst60Indirect } from "./free_427c28.js";
// </imports>

// CPtr has no vtable; its member functions are methods of this class (create one with new CPtr()).
export class CPtr {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_402cb0 at 0x402cb0
    // __thiscall (ecx = this), 1 stack slot (ret 4). *this = v; returns this.
    /** Stores value as an unsigned 32-bit value; returns this. */
    setValue(value: any): any {
        this.value = value >>> 0;
        return this;
    }

    // Original: sub_403430 at 0x403430
    // __thiscall (ecx = this), no stack slots (plain ret). Returns *this.
    /** Returns the stored 32-bit value. */
    getValue(): any {
        return this.value;
    }

    // Original: sub_4208f0 at 0x4208f0
    // __thiscall (ecx = this), no stack slots (plain ret). *this = 0.
    /** Sets the stored value to 0; returns this. */
    clearValue(): any {
        this.value = 0;
        return this;
    }

    // Original: sub_420a90 at 0x420a90
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = out CPtr ([ebp+8]), s1 = value ([ebp+0xc]).
    // *this = v; sub_402cb0(out, v); returns sub_402cb0's eax (= out).
    /** Stores value in this and in outPtr; returns outPtr. */
    setValueAndCopyTo(outPtr: any, value: any): any {
        this.value = value >>> 0;
        return outPtr.setValue(value);
    }

    // Original: sub_429870 at 0x429870
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = out CPtr.
    // *out = sub_4298d0() * ((uint32)*this / sub_4298d0() + 1)   (sub_4298d0 -> sub_416790 returns 0x3c)
    /** Writes to outPtr the next multiple of 60 strictly above this value; returns outPtr. */
    roundUpToNextPeriod(outPtr: any): any {
        const periodA = getConst60Indirect();         // does not read ecx
        const curValue = this.value;
        const periodB = getConst60Indirect();
        // unsigned 32-bit division
        const q = udiv32(curValue, periodB, 0x42988d);
        const count = (q + 1) | 0;
        // = first sub_4298d0 result; low 32 bits kept in eax
        const rounded = Math.imul(periodA, count) >>> 0;
        return outPtr.setValue(rounded);
    }

    // Original: sub_402ce0 at 0x402ce0
    // __thiscall, ret 4: arg1 = ecx (CPtr, value (+0x0) u32 game time), s0 = out CPtr ([ebp+8], becomes ecx of sub_402cb0).
    // out = (this / P) * P with P = sub_402ca0(), unsigned (div/mul).
    /** Writes this time rounded down to a multiple of 10080 minutes into outPtr. */
    roundDownToWeek(outPtr: any): any {
        const t0 = getWeekLengthMinutes();
        const v = this.value;
        const d = getWeekLengthMinutes();
        const q = udiv32(v, d, 0x402cfd);
        const prod = Math.imul(t0, q) >>> 0;
        return outPtr.setValue(prod);             // returns its eax
    }

    // Original: sub_402d30 at 0x402d30
    // __thiscall, ret 4: as sub_402ce0 but out = (this / P + 1) * P.
    /** Writes the next multiple of 10080 minutes strictly above this time into outPtr. */
    roundUpToNextWeek(outPtr: any): any {
        const t0 = getWeekLengthMinutes();
        const v = this.value;
        const d = getWeekLengthMinutes();
        let q: any = udiv32(v, d, 0x402d4d);
        q = (q + 1) | 0;
        const prod = Math.imul(t0, q) >>> 0;
        return outPtr.setValue(prod);
    }
}

