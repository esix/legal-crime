// CRefItem_48e390 — vtable 0x48e390, size 0x18 (docs/specs/structs/Network.md §CRefItem_48e390).
// Base CRefItem (tag 0); int32 fields +0x8, +0xc, +0x10, +0x14 (_layouts.json).
// sub_45d0e6: [this+0xc] is passed as ecx to sub_43aef0 (CWorld_part2.js: returns this->field_0x1a[k], a CObList),
// whose vtable slot +0 is the CObList iterator called with two stack slots (mode, 0), as in CWorld_part2.js.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
// </imports>

// vtable 0x48e390
export class CRefItem_48e390 extends CRefItem {
    // Port of sub_45dca0 — PseudoC-result/sub_45dca0.c; ghidra fcn.0045dca0.c; disasm 0x45dca0
    // Deleting dtor (vtable 0x48e390 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48e390);         // 0x45dcaa: mov dword [ebx], 0x48e390
            this.destructRefItem();                // 0x45dcb0..0x45dcb2: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {         // 0x45dcb7..0x45dcbb: test byte [ebp+0x8], 0x1; je 0x45dcc6
                sub_46af0c(this);            // 0x45dcbd..0x45dcc3: push ebx; call sub_46af0c (operator delete); add esp, 0x4
            }
        return this;                         // 0x45dcc6: mov eax, ebx; 0x45dcca: ret 0x4
    }

    // Port of sub_45d0e6 — PseudoC-result/sub_45d0e6.c; ghidra fcn.0045d0e6.c; disasm 0x45d0e6
    // __thiscall (ecx = this), plain `ret`. If +0x8 is non-null and is found in list 2 of the object at +0xc,
    // returns +0x8's virtual +0x74 result; else 0.
    /** Returns the player's name if the player is still in the world's player list, else 0. */
    getPlayerNameIfPresent(): any {
        if (this.field_0x8 === 0) {          // 0x45d0ee..0x45d0f2: cmp dword [edi+0x8], 0x0; je 0x45d13f
            return 0;                       // 0x45d13f: xor eax, eax; 0x45d145: ret
        }
        // 0x45d0f4..0x45d0fd: push 0x0; push 0x4; push 0x2; mov ecx, [edi+0xc]; call sub_43aef0
        // Stack sharing (§7a): sub_43aef0 pops only the `push 0x2` slot (ret 4); the slots pushed at 0x45d0f6 (4)
        // and 0x45d0f4 (0) are the arguments of the following virtual call.
        const esi = this.field_0xc.getCategoryList(0x2);
        // 0x45d102..0x45d108: mov esi, eax; mov ecx, esi; mov edx, [esi]; call [edx] (args 4, 0 from 0x45d0f6/0x45d0f4)
        let ebx: any = esi.seek(0x4, 0x0);
        // 0x45d10a..0x45d115: mov ebx, eax; test ebx, ebx; je 0x45d12e; mov ecx, [edi+0x8]; cmp ecx, ebx; je 0x45d12e
        if (ebx !== 0 && this.field_0x8 !== ebx) {
            do {
                // 0x45d117..0x45d11f: push 0x0; push 0x5; mov ecx, esi; mov edx, [esi]; call [edx]
                ebx = esi.seek(0x5, 0x0);
                if (ebx === 0) {            // 0x45d121..0x45d125: mov ebx, eax; test ebx, ebx; je 0x45d12e
                    break;
                }
                // 0x45d127..0x45d12c: mov ecx, [edi+0x8]; cmp ecx, ebx; jne 0x45d117
            } while (this.field_0x8 !== ebx);
        }
        const ecx2 = this.field_0x8;         // 0x45d12e: mov ecx, [edi+0x8]
        if (ecx2 === ebx) {                 // 0x45d131..0x45d133: cmp ecx, ebx; jne 0x45d13f
            return ecx2.getName(); // 0x45d135..0x45d137: mov eax, [ecx]; call [eax+0x74]; 0x45d13e: ret
        }
        return 0;                           // 0x45d13f: xor eax, eax; 0x45d145: ret
    }

    // Port of sub_45dcd0 — PseudoC-result/sub_45dcd0.c; ghidra fcn.0045dcd0.c; disasm 0x45dcd0
    // Setter. __thiscall (ecx = this), 2 stack slots (ret 0x8): s0 → +0x10, s1 → +0x14. Returns s1 (last eax).
    /** Sets the message-window icon position (+0x10 x, +0x14 y); returns y. */
    setIconPosition(x: any, y: any): any {
        this.field_0x10 = x | 0;          // 0x45dcd7..0x45dcdd: mov eax, [ebp+0x8]; mov ecx, [ebp-0x4]; mov [ecx+0x10], eax
        this.field_0x14 = y | 0;          // 0x45dce0..0x45dce3: mov eax, [ebp+0xc]; mov [ecx+0x14], eax
        return y | 0;                      // eax = [ebp+0xc] (0x45dce0); 0x45dce9: ret 0x8
    }

    // Port of sub_45dcf0 — PseudoC-result/sub_45dcf0.c; ghidra fcn.0045dcf0.c; disasm 0x45dcf0
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x14.
    /** Returns the icon's y position (+0x14). */
    getIconY(): any {
        return this.field_0x14;            // 0x45dcf7..0x45dcfa: mov eax, [ebp-0x4]; mov eax, [eax+0x14]
    }

    // Port of sub_45dd10 — PseudoC-result/sub_45dd10.c; ghidra fcn.0045dd10.c; disasm 0x45dd10
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x10.
    /** Returns the icon's x position (+0x10). */
    getIconX(): any {
        return this.field_0x10;            // 0x45dd17..0x45dd1a: mov eax, [ebp-0x4]; mov eax, [eax+0x10]
    }

    // Port of sub_45d0b0 — PseudoC-result/sub_45d0b0.c; ghidra fcn.0045d0b0.c; disasm 0x45d0b0
    // Ctor. __thiscall (ecx = this), 2 stack slots (ret 0x8): s0 → +0x8, s1 → +0xc.
    /** Constructor (CRefItem_48e390). */
    initRefItem48e390(s0: any, s1: any): any {
        this.initRefItem(0);                 // 0x45d0b6..0x45d0ba: push 0x0; mov ecx, ebx; call sub_4176c0 (CRefItem tag 0)
        setClass(this, CRefItem_48e390);             // 0x45d0bf: mov dword [ebx], 0x48e390
        // +0x8/+0xc hold object pointers (the only caller, sub_45d146 0x45d1dd..0x45d1e0, pushes ebx = a list item whose
        // vtable +0x54 it calls, and [this+0x8]); _layouts.json types them i32, but `| 0` would turn the reference into 0,
        // so the pointer is stored as-is (§2 pointer row).
        this.field_0x8 = s0;                 // 0x45d0c5..0x45d0c8: mov eax, [ebp+0x8]; mov [ebx+0x8], eax
        this.field_0xc = s1;                 // 0x45d0cb..0x45d0ce: mov eax, [ebp+0xc]; mov [ebx+0xc], eax
        this.field_0x10 = 0x190;             // 0x45d0d1: mov dword [ebx+0x10], 0x190
        this.field_0x14 = 0x12c;             // 0x45d0d8: mov dword [ebx+0x14], 0x12c
        return this;                         // 0x45d0df: mov eax, ebx; 0x45d0e3: ret 0x8
    }
}

// Port of sub_45dd30 — PseudoC-result/sub_45dd30.c; ghidra fcn.0045dd30.c; disasm 0x45dd30
// Getter. __thiscall (ecx = this), plain `ret`. Returns +0x8.
export function sub_45dd30(ecx: any) {
    const var_4 = ecx;                  // 0x45dd34: mov [ebp-0x4], ecx
    return var_4.field_0x8;             // 0x45dd37..0x45dd3a: mov eax, [ebp-0x4]; mov eax, [eax+0x8]
}
