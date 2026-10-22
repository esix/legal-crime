// CRefItem_48e234 — vtable 0x48e234, size 0x108 (docs/specs/structs/Network.md §CRefItem_48e234).
// Base CRefItem (tag 0); field_0x8 = embedded char[0x100] (Int8Array(256) per _layouts.json), filled from a
// CBuffer256 record (type 0xb) by sub_43f5f0.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CRefItem, setClass, sub_4176c0, sub_417710, sub_43f5f0 } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
// </imports>

// Port of sub_45c2c0 — PseudoC-result/sub_45c2c0.c; ghidra fcn.0045c2c0.c; disasm 0x45c2c0
// Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256* (deleted here).
export function sub_45c2c0(ecx: any, s0: any) {
    const ebx = ecx;                    // 0x45c2c5: mov ebx, ecx
    const esi = s0;                     // 0x45c2c7: mov esi, [ebp+0x8]
    sub_4176c0(ebx, 0);                 // 0x45c2ca..0x45c2ce: push 0; mov ecx, ebx; call sub_4176c0 (CRefItem tag 0)
    setClass(ebx, CRefItem_48e234);             // 0x45c2d3: mov dword [ebx], 0x48e234
    // 0x45c2d9..0x45c2df: lea ecx, [ebx+0x8]; push ecx; mov ecx, esi; call sub_43f5f0
    // (&this+0x8 = the char[0x100] array itself, _conventions.md §12b)
    sub_43f5f0(esi, ebx.field_0x8);
    if (esi !== 0) {                    // 0x45c2e4..0x45c2e6: test esi, esi; je 0x45c2f0
        esi.vt0(0x1);      // 0x45c2e8..0x45c2ee: push 0x1; mov ecx, esi; mov edx, [esi]; call [edx] (deleting dtor)
    }
    return ebx;                         // 0x45c2f0: mov eax, ebx; 0x45c2f5: ret 0x4
}

// vtable 0x48e234
export class CRefItem_48e234 extends CRefItem {
    // Port of sub_45c590 — PseudoC-result/sub_45c590.c; ghidra fcn.0045c590.c; disasm 0x45c590
    // Deleting dtor (vtable 0x48e234 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48e234);         // 0x45c59a: mov dword [ebx], 0x48e234
            sub_417710(this);                // 0x45c5a0..0x45c5a2: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {         // 0x45c5a7..0x45c5ab: test byte [ebp+0x8], 0x1; je 0x45c5b6
                sub_46af0c(this);            // 0x45c5ad..0x45c5b3: push ebx; call sub_46af0c (operator delete); add esp, 0x4
            }
        return this;                         // 0x45c5b6: mov eax, ebx; 0x45c5ba: ret 0x4
    }
}

// Port of sub_45c5c0 — PseudoC-result/sub_45c5c0.c; ghidra fcn.0045c5c0.c; disasm 0x45c5c0
// Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0x8 (the char[0x100] array itself, §12b).
export function sub_45c5c0(ecx: any) {
    const var_4 = ecx;                  // 0x45c5c4: mov [ebp-0x4], ecx
    return var_4.field_0x8;             // 0x45c5c7..0x45c5ca: mov eax, [ebp-0x4]; add eax, 0x8
}
