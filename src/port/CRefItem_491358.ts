// CRefItem_491358 — vtable 0x491358, size 0x10, base CRefItem (docs/specs/structs/Network.md "CRefItem_491358").
// List item built by sub_4629a6 (operator new(0x10) at 0x462acd + ctor sub_462960) for each player found in
// world list 2; field_0x8 = that player object (its vtable +0x74 is called by sub_462990), field_0xc = int32 flag.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
// </imports>

// vtable 0x491358
export class CRefItem_491358 extends CRefItem {
    // Port of sub_463520 — PseudoC-result/sub_463520.c; ghidra: no fcn.00463520.c; disasm 0x463520
    // Deleting dtor (vtable 0x491358 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_491358);         // 0x46352a: mov dword [ebx], 0x491358
            this.destructRefItem();                // 0x463530..0x463532: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {         // 0x463537..0x46353b: test byte [ebp+0x8], 0x1; je 0x463546
                sub_46af0c(this);            // 0x46353d..0x463543: push ebx; call sub_46af0c (operator delete); add esp, 0x4
            }
        return this;                         // 0x463546: mov eax, ebx; 0x46354a: ret 0x4
    }

    // Port of sub_462990 — PseudoC-result/sub_462990.c; ghidra fcn.00462990.c; disasm 0x462990
    // __thiscall (ecx = this), plain `ret`. Returns the virtual +0x74 result of the object at +0x8.
    /** Returns the name of the recipient player (+0x8). */
    getPlayerName(): any {
        const ecx2 = this.field_0x8;       // 0x462997..0x46299a: mov eax, [ebp-0x4]; mov ecx, [eax+0x8]
        // 0x46299d..0x46299f: mov eax, [ecx]; call [eax+0x74] (no stack arguments pushed)
        return ecx2.getName();     // 0x4629a2..0x4629a5: ret (eax = callee result)
    }

    // Port of sub_463550 — PseudoC-result/sub_463550.c; ghidra fcn.00463550.c; disasm 0x463550
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0xc.
    /** Returns the recipient's checked flag (+0xc) in the money-transfer window. */
    isRecipientChecked(): any {
        return this.field_0xc;             // 0x463557..0x46355a: mov eax, [ebp-0x4]; mov eax, [eax+0xc]; 0x463560: ret
    }

    // Port of sub_462960 — PseudoC-result/sub_462960.c; ghidra fcn.00462960.c; disasm 0x462960
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 → +0x8; +0xc = 0. Returns this.
    /** Constructor (CRefItem_491358). */
    initRefItem491358(s0: any): any {
        this.initRefItem(0x0);               // 0x462966..0x46296a: push 0x0; mov ecx, ebx; call sub_4176c0 (CRefItem tag 0)
        setClass(this, CRefItem_491358);             // 0x46296f: mov dword [ebx], 0x491358
        // 0x462975..0x462978: mov eax, [ebp+0x8]; mov [ebx+0x8], eax
        // The value is an object pointer (sub_4629a6 0x462adb pushes the player esi; sub_462990 0x46299d loads its
        // vtable), so it is stored as the reference itself (layout lists the dword as i32; see spec_gaps).
        this.field_0x8 = s0;
        this.field_0xc = 0x0;                // 0x46297b: mov dword [ebx+0xc], 0x0
        return this;                         // 0x462982: mov eax, ebx; 0x462986: ret 0x4
    }
}

// Port of sub_463570 — PseudoC-result/sub_463570.c; ghidra fcn.00463570.c; disasm 0x463570
// Getter. __thiscall (ecx = this), plain `ret`. Returns +0x8.
export function sub_463570(ecx: any) {
    const var_4 = ecx;                  // 0x463574: mov [ebp-0x4], ecx
    return var_4.field_0x8;             // 0x463577..0x46357a: mov eax, [ebp-0x4]; mov eax, [eax+0x8]; 0x463580: ret
}

// Port of sub_463590 — PseudoC-result/sub_463590.c; ghidra fcn.00463590.c; disasm 0x463590
// Setter. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 → +0xc. Returns s0 (eax = [ebp+0x8]).
export function sub_463590(ecx: any, s0: any) {
    const var_4 = ecx;                  // 0x463594: mov [ebp-0x4], ecx
    // 0x463597..0x46359d: mov eax, [ebp+0x8]; mov ecx, [ebp-0x4]; mov [ecx+0xc], eax
    var_4.field_0xc = s0 | 0;
    return s0 | 0;                      // eax = [ebp+0x8] (0x463597); 0x4635a3: ret 0x4
}
