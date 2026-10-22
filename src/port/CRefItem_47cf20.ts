// CRefItem_47cf20 — vtable 0x47cf20, size 0x18, CBlockBase occupant record (docs/specs/structs/WorldScheduler.md §P).
// Base CRefItem; field_0x10 = embedded CPtr (nested { field_0x0 }, decision X3).
// <imports>
import { sub_4208f0 } from "./CPtr.js";
import { CRefItem, setClass } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
// </imports>

// vtable 0x47cf20
export class CRefItem_47cf20 extends CRefItem {
    // Port of sub_420ae0 — PseudoC-result/sub_420ae0.c; ghidra (absent); disasm 0x420ae0
    // Deleting dtor (vtable 0x47cf20 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_47cf20);        // 0x420aea: mov dword [ebx], 0x47cf20
            this.destructRefItem();               // 0x420af0..0x420af2: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {       // 0x420af7..0x420afb: test byte [ebp+8], 1; je 0x420b06
                sub_46af0c(this);           // 0x420afd..0x420b03: push ebx; call sub_46af0c (operator delete)
            }
        return this;                        // 0x420b06: mov eax, ebx
    }

    // Port of sub_420ab0 — PseudoC-result/sub_420ab0.c; ghidra fcn.00420ab0.c; disasm 0x420ab0
    // Ctor. __thiscall (ecx = this), no stack slots (plain ret).
    /** Constructor (CRefItem_47cf20). */
    initRefItem47cf20(): any {
        this.initRefItem(0);                // 0x420ab6..0x420aba: push 0; mov ecx, ebx; call sub_4176c0
        sub_4208f0(this.field_0x10);        // 0x420abf..0x420ac2: lea ecx, [ebx+0x10]; call sub_4208f0
        setClass(this, CRefItem_47cf20);            // 0x420ac7: mov dword [ebx], 0x47cf20
        return this;                        // 0x420acd: mov eax, ebx
    }
}
