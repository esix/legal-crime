// CRefItem_48e7f4 — vtable 0x48e7f4, size 0x14, base CRefItem (docs/specs/structs/Network.md "CRefItem_48e7f4").
// CRefItem tag 1. Fields (_layouts.json "CRefItem_48e7f4"): field_0x8 = int32 (init -5000), field_0xc = owned
// CBuffer256 packet (deleted by the dtor), field_0x10 = int32 (init 0).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48e7f4
export class CRefItem_48e7f4 extends CRefItem {
    // Port of sub_4614c0 — PseudoC-result/sub_4614c0.c; ghidra fcn.004614c0.c; disasm 0x4614c0
    // Deleting dtor (vtable 0x48e7f4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            this.destructRefItem48e7f4();                                // 0x4614ca..0x4614cc: mov ecx, ebx; call sub_461060
            if ((flags & 0x1) !== 0) {                         // 0x4614d1..0x4614d5: test byte [ebp+0x8], 0x1; je 0x4614e0
                crtOperatorDelete(this);                            // 0x4614d7..0x4614dd: push ebx; call sub_46af0c (operator delete); add esp, 0x4
            }
        return this;                                         // 0x4614e0: mov eax, ebx; 0x4614e4: ret 0x4
    }

    // Port of sub_461030 — PseudoC-result/sub_461030.c; ghidra fcn.00461030.c; disasm 0x461030
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 → +0xc. Returns this.
    /** Constructor (CRefItem_48e7f4). */
    initRefItem48e7f4(s0: any): any {
        this.initRefItem(0x1);                               // 0x461036..0x46103a: push 0x1; mov ecx, ebx; call sub_4176c0 (CRefItem tag 1)
        setClass(this, CRefItem_48e7f4);                             // 0x46103f: mov dword [ebx], 0x48e7f4
        this.field_0x8 = 0xffffec78 | 0;                     // 0x461045: mov dword [ebx+0x8], 0xffffec78 (-5000)
        this.field_0xc = s0;                                 // 0x46104c..0x46104f: mov eax, [ebp+0x8]; mov [ebx+0xc], eax
        this.field_0x10 = 0;                                 // 0x461052: mov dword [ebx+0x10], 0x0
        return this;                                         // 0x461059: mov eax, ebx; 0x46105d: ret 0x4
    }

    // Port of sub_461060 — PseudoC-result/sub_461060.c; ghidra fcn.00461060.c; disasm 0x461060
    // Dtor (non-deleting). __thiscall (ecx = this), plain ret. Deletes the object at +0xc, then the CRefItem base dtor.
    // Returns the base dtor's eax.
    /** Destructor (CRefItem_48e7f4); does not free the object. */
    destructRefItem48e7f4(): any {
        setClass(this, CRefItem_48e7f4);                             // 0x461066: mov dword [ebx], 0x48e7f4
        const eax = this.field_0xc;                          // 0x46106c: mov eax, [ebx+0xc]
        if (eax !== 0) {                                    // 0x46106f..0x461071: test eax, eax; je 0x46107b
            eax.destroy(0x1);                      // 0x461073..0x461079: push 0x1; mov ecx, eax; mov eax, [eax]; call [eax] (deleting dtor)
        }
        return this.destructRefItem();                             // 0x46107b..0x46107d: mov ecx, ebx; call sub_417710; 0x461084: ret
    }
}
