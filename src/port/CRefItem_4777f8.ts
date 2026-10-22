// CRefItem_4777f8 — vtable 0x4777f8, size 0xc (docs/specs/structs/WorldScheduler.md §L).
// Base CRefItem; field_0x8 = wrapped pointer / event target.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x4777f8
export class CRefItem_4777f8 extends CRefItem {
    // Port of sub_4176e0 — PseudoC-result/sub_4176e0.c; ghidra (absent); disasm 0x4176e0
    // Deleting dtor (vtable 0x4777f8 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_4777f8);        // 0x4176ea: mov dword [ebx], 0x4777f8
            this.destructRefItem();               // 0x4176f0..0x4176f2: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {       // 0x4176f7..0x4176fb: test byte [ebp+8], 1; je 0x417706
                crtOperatorDelete(this);           // 0x4176fd..0x417703: push ebx; call sub_46af0c (operator delete)
            }
        return this;                        // 0x417706: mov eax, ebx
    }

    // Port of sub_4175c0 — PseudoC-result/sub_4175c0.c; ghidra fcn.004175c0.c; disasm 0x4175c0
    // __thiscall (ecx = this), no stack slots (plain ret). Returns field_0x8.
    /** Returns the wrapped object pointer (+0x8). */
    getWrappedObject(): any {
        return this.field_0x8;              // 0x4175c7..0x4175ca: mov eax, [eax+8]
    }

    // Port of sub_43c320 — PseudoC-result/sub_43c320.c; ghidra fcn.0043c320.c; disasm 0x43c320
    // __thiscall (ecx = this), no stack slots (plain ret). Returns field_0x8 (same body as sub_4175c0).
    /** Returns the wrapped object (+0x8) as the event target (same as getWrappedObject). */
    getEventTarget(): any {
        return this.field_0x8;              // 0x43c327..0x43c32a: mov eax, [eax+8]
    }

    // Port of sub_417650 — PseudoC-result/sub_417650.c; ghidra fcn.00417650.c; disasm 0x417650
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = wrapped pointer.
    /** Constructor (CRefItem_4777f8). */
    initRefItem4777f8(arg2: any): any {
        this.initRefItem(0);                // 0x417656..0x41765a: push 0; mov ecx, ebx; call sub_4176c0
        this.field_0x8 = arg2;              // 0x41765f..0x417662: eax = [ebp+8]; mov [ebx+8], eax
        setClass(this, CRefItem_4777f8);            // 0x417665: mov dword [ebx], 0x4777f8
        return this;                        // 0x41766b: mov eax, ebx
    }
}

