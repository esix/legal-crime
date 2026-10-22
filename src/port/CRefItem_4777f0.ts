// CRefItem_4777f0 — vtable 0x4777f0, size 0x14, scheduler event record (docs/specs/structs/WorldScheduler.md §M).
// Base CRefItem_4777f8 (+0x8 = target). field_0xc = embedded CPtr (nested { field_0x0 }, decision X3),
// field_0x10 = int16 event code.
// <imports>
import { lo16s } from "../runtime/mem.js";
import { CRefItem_4777f8, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x4777f0
export class CRefItem_4777f0 extends CRefItem_4777f8 {
    // Port of sub_417680 — PseudoC-result/sub_417680.c; ghidra (absent); disasm 0x417680
    // Deleting dtor (vtable 0x4777f0 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    // The intermediate CRefItem_4777f8 dtor is inlined: two consecutive vtable stores.
    destroy(flags: any): any {
            setClass(this, CRefItem_4777f0);        // 0x41768a: mov dword [ebx], 0x4777f0
            setClass(this, CRefItem_4777f8);        // 0x417690: mov dword [ebx], 0x4777f8
            this.destructRefItem();               // 0x417696..0x417698: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {       // 0x41769d..0x4176a1: test byte [ebp+8], 1; je 0x4176ac
                crtOperatorDelete(this);           // 0x4176a3..0x4176a9: push ebx; call sub_46af0c (operator delete)
            }
        return this;                        // 0x4176ac: mov eax, ebx
    }

    // Port of sub_4175e0 — PseudoC-result/sub_4175e0.c; ghidra fcn.004175e0.c; disasm 0x4175e0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = out CPtr. *out = this->+0xc; returns out.
    /** Copies the event's scheduled time (+0xc) into outTime and returns it. */
    getEventTime(outTime: any): any {
        const eax = this.scheduledTime.field_0x0;  // 0x4175e7..0x4175ea: mov eax, [eax+0xc]
        outTime.field_0x0 = eax;               // 0x4175ed..0x4175f0: ecx = [ebp+8]; mov [ecx], eax
        return outTime;                        // 0x4175f2: mov eax, ecx
    }

    // Port of sub_417600 — PseudoC-result/sub_417600.c; ghidra fcn.00417600.c; disasm 0x417600
    // __thiscall (ecx = this), no stack slots (plain ret). Returns word +0x10 in ax only
    // (0x41760a: mov ax, word [eax+0x10]; upper 16 bits of eax = high half of `this`, never meaningful).
    /** Returns the event code (+0x10). */
    getEventCode(): any {
        return this.eventCode;             // 0x41760a: mov ax, word [eax+0x10] (ax-only return)
    }

    // Port of sub_417620 — PseudoC-result/sub_417620.c; ghidra fcn.00417620.c; disasm 0x417620
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = target, s1 = code (low word read), s2 = time.
    /** Constructor (CRefItem_4777f0). */
    initRefItem4777f0(arg2: any, arg3: any, arg4: any): any {
        this.initRefItem4777f8(arg2);             // 0x417626..0x41762b: push [ebp+8]; mov ecx, ebx; call sub_417650
        this.scheduledTime.field_0x0 = arg4 >>> 0;  // 0x417630..0x417633: eax = [ebp+0x10]; mov [ebx+0xc], eax (CPtr u32)
        this.eventCode = lo16s(arg3);      // 0x417636..0x41763a: mov ax, word [ebp+0xc]; mov word [ebx+0x10], ax
        setClass(this, CRefItem_4777f0);            // 0x41763e: mov dword [ebx], 0x4777f0
        return this;                        // 0x417644: mov eax, ebx
    }
}
