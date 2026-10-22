// CRefItem_48e7f4 — vtable 0x48e7f4, size 0x14, base CRefItem (docs/specs/structs/Network.md "CRefItem_48e7f4").
// CRefItem tag 1. Fields (_layouts.json "CRefItem_48e7f4"): field_0x8 = int32 (init -5000), field_0xc = owned
// CBuffer256 packet (deleted by the dtor), field_0x10 = int32 (init 0).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { localRef } from "../runtime/mem.js";
import { CRefItem, setClass, sub_43fe40 } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
// </imports>

// Port of sub_461085 — PseudoC-result/sub_461085.c; ghidra fcn.00461085.c; disasm 0x461085
// __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256 packet. Reads a dword from the packet at +0xc and
// from s0 with sub_43fe40 (record types 0x78..0x7f); returns 1 if the second read succeeded and both dwords are
// equal, else 0.
export function sub_461085(ecx: any, s0: any) {
    const var_c = ecx;                                  // 0x46108b: mov [ebp-0xc], ecx
    // [ebp-0x8] would be stack garbage only if the first sub_43fe40 failed, which cannot happen: +0xc is set only by
    // the ctor (0x46104f) from sub_4611f3 (0x46122c), whose six callers pass packets just built by sub_43f386 (type
    // 0x78, length 0x32; 0x419b6c), sub_43f328 (type 0x7b, length 0x22; 0x419dc9, 0x41e1d6), sub_43ee63 (type 0x7d,
    // length strlen + 0xa5; 0x42665f) and sub_43efd4 (type 0x79, length 8; 0x441e91, 0x461453): all length >= 6 and
    // type 0x78..0x7f, which is what sub_43fe40 checks (0x43fe46..0x43fe65). The 0 is never observed.
    const var_8 = localRef(0);
    // [ebp-0x4]: only compared after the second sub_43fe40 returned nonzero (it is then written)
    const var_4 = localRef(0);
    // 0x46108e..0x461098: lea eax, [ebp-0x8]; push eax; mov eax, [ebp-0xc]; mov ecx, [eax+0xc]; call sub_43fe40 (result unused)
    sub_43fe40(var_c.field_0xc, var_8);
    // 0x46109d..0x4610a4: lea eax, [ebp-0x4]; push eax; mov ecx, [ebp+0x8]; call sub_43fe40
    if (sub_43fe40(s0, var_4) !== 0) {                  // 0x4610a9..0x4610ab: test eax, eax; je 0x4610c0
        if (var_8.get() === var_4.get()) {              // 0x4610ad..0x4610b3: mov eax, [ebp-0x8]; cmp eax, [ebp-0x4]; jne 0x4610c0
            return 0x1;                                 // 0x4610b5: mov eax, 0x1; 0x4610bd: ret 0x4
        }
    }
    return 0;                                           // 0x4610c0: xor eax, eax; 0x4610c5: ret 0x4
}

// vtable 0x48e7f4
export class CRefItem_48e7f4 extends CRefItem {
    // Port of sub_4614c0 — PseudoC-result/sub_4614c0.c; ghidra fcn.004614c0.c; disasm 0x4614c0
    // Deleting dtor (vtable 0x48e7f4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            this.destructRefItem48e7f4();                                // 0x4614ca..0x4614cc: mov ecx, ebx; call sub_461060
            if ((flags & 0x1) !== 0) {                         // 0x4614d1..0x4614d5: test byte [ebp+0x8], 0x1; je 0x4614e0
                sub_46af0c(this);                            // 0x4614d7..0x4614dd: push ebx; call sub_46af0c (operator delete); add esp, 0x4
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
            eax.vt0(0x1);                      // 0x461073..0x461079: push 0x1; mov ecx, eax; mov eax, [eax]; call [eax] (deleting dtor)
        }
        return this.destructRefItem();                             // 0x46107b..0x46107d: mov ecx, ebx; call sub_417710; 0x461084: ret
    }
}
