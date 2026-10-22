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
        this.value = value >>> 0;        // 0x402cb7..0x402cbd: eax = [ebp+8]; mov [ecx], eax (u32 field)
        return this;                        // 0x402cbf: mov eax, ecx
    }

    // Original: sub_403430 at 0x403430
    // __thiscall (ecx = this), no stack slots (plain ret). Returns *this.
    /** Returns the stored 32-bit value. */
    getValue(): any {
        return this.value;              // 0x403437..0x40343a: mov eax, [this]
    }

    // Original: sub_4208f0 at 0x4208f0
    // __thiscall (ecx = this), no stack slots (plain ret). *this = 0.
    /** Sets the stored value to 0; returns this. */
    clearValue(): any {
        this.value = 0;                 // 0x4208fa: mov dword [eax], 0
        return this;                        // eax = this (0x4208f7: mov eax, [ebp-4]) at ret
    }

    // Original: sub_420a90 at 0x420a90
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = out CPtr ([ebp+8]), s1 = value ([ebp+0xc]).
    // *this = v; sub_402cb0(out, v); returns sub_402cb0's eax (= out).
    /** Stores value in this and in outPtr; returns outPtr. */
    setValueAndCopyTo(outPtr: any, value: any): any {
        this.value = value >>> 0;        // 0x420a97..0x420a9d: eax = [ebp+0xc]; mov [this], eax
        // 0x420a9f..0x420aa3: push eax; mov ecx, [ebp+8]; call sub_402cb0
        return outPtr.setValue(value);      // 0x420aa8: eax = sub_402cb0 result
    }

    // Original: sub_429870 at 0x429870
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = out CPtr.
    // *out = sub_4298d0() * ((uint32)*this / sub_4298d0() + 1)   (sub_4298d0 -> sub_416790 returns 0x3c)
    /** Writes to outPtr the next multiple of 60 strictly above this value; returns outPtr. */
    roundUpToNextPeriod(outPtr: any): any {
        const periodA = getConst60Indirect();         // 0x429877: call sub_4298d0 (does not read ecx); 0x42987c: push eax
        const curValue = this.value;       // 0x42987d..0x429880: eax = [this]; 0x429882: push eax
        const periodB = getConst60Indirect();         // 0x429883..0x429888: call sub_4298d0; mov ecx, eax
        // 0x42988a..0x42988d: pop eax (= *this); xor edx, edx; div ecx  (unsigned 32-bit division)
        const q = udiv32(curValue, periodB, 0x42988d);
        const count = (q + 1) | 0;          // 0x42988f..0x429891: mov ecx, eax; inc ecx
        // 0x429892..0x429893: pop eax (= first sub_4298d0 result); mul ecx (low 32 bits kept in eax)
        const rounded = Math.imul(periodA, count) >>> 0;
        // 0x429895..0x429899: push eax; mov ecx, [ebp+8]; call sub_402cb0
        return outPtr.setValue(rounded);     // 0x42989e: eax = sub_402cb0 result (= out)
    }

    // Original: sub_402ce0 at 0x402ce0
    // __thiscall, ret 4: arg1 = ecx (CPtr, value (+0x0) u32 game time), s0 = out CPtr ([ebp+8], becomes ecx of sub_402cb0).
    // out = (this / P) * P with P = sub_402ca0(), unsigned (div/mul).
    /** Writes this time rounded down to a multiple of 10080 minutes into outPtr. */
    roundDownToWeek(outPtr: any): any {
        const t0 = getWeekLengthMinutes();                 // 0x402ce7: call 0x402ca0; 0x402cec: push eax
        const v = this.value;                // 0x402cf0: mov eax, [ecx]; 0x402cf2: push eax
        const d = getWeekLengthMinutes();                  // 0x402cf3: call 0x402ca0; 0x402cf8: mov ecx, eax
        const q = udiv32(v, d, 0x402cfd);       // 0x402cfa..0x402cfd: pop eax; xor edx,edx; div ecx (unsigned)
        const prod = Math.imul(t0, q) >>> 0;     // 0x402cff..0x402d02: mov ecx,eax; pop eax; mul ecx (low 32 bits)
        return outPtr.setValue(prod);             // 0x402d04..0x402d08: push eax; mov ecx,[ebp+8]; call 0x402cb0 (returns its eax)
    }

    // Original: sub_402d30 at 0x402d30
    // __thiscall, ret 4: as sub_402ce0 but out = (this / P + 1) * P.
    /** Writes the next multiple of 10080 minutes strictly above this time into outPtr. */
    roundUpToNextWeek(outPtr: any): any {
        const t0 = getWeekLengthMinutes();                 // 0x402d37: call 0x402ca0; 0x402d3c: push eax
        const v = this.value;                // 0x402d40: mov eax, [ecx]; 0x402d42: push eax
        const d = getWeekLengthMinutes();                  // 0x402d43: call 0x402ca0; 0x402d48: mov ecx, eax
        let q: any = udiv32(v, d, 0x402d4d);         // 0x402d4a..0x402d4d: pop eax; xor edx,edx; div ecx (unsigned)
        q = (q + 1) | 0;                         // 0x402d4f..0x402d51: mov ecx,eax; inc ecx
        const prod = Math.imul(t0, q) >>> 0;     // 0x402d52..0x402d53: pop eax; mul ecx (low 32 bits)
        return outPtr.setValue(prod);             // 0x402d55..0x402d59: push eax; mov ecx,[ebp+8]; call 0x402cb0
    }
}

