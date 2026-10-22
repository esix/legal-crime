// CObList — vtable 0x475910, size 0x14 (docs/specs/structs/WorldScheduler.md §F).
// field_0x4 = embedded CList (nested object, §I). Elements are CRefItem_4777f8 wrappers (new 0xc)
// whose field_0x8 holds the user pointer. Only ever embedded (e.g. CWorld+0x1a ×16).
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670 } from "./CList.js";
import { setClass, sub_4175c0, sub_417650 } from "./classes.ts";
import { sub_46a378, sub_46af0c } from "./crt.js";
// </imports>

// Port of sub_414bc0 — PseudoC-result/sub_414bc0.c; ghidra (absent); disasm 0x414bc0
// Ctor (fastcall, ecx = this), plain ret. Returns this.
export function sub_414bc0(arg1: any) {
    sub_41f2b0(arg1.field_0x4);         // 0x414bc6..0x414bc9: lea ecx, [ebx+4]; call sub_41f2b0 (CList init)
    setClass(arg1, CObList);            // 0x414bce: mov dword [ebx], 0x475910
    return arg1;                        // 0x414bd4: mov eax, ebx
}

// Port of sub_414c40 — PseudoC-result/sub_414c40.c; ghidra (absent); disasm 0x414c40
// Deleting dtor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
export function sub_414c40(arg1: any, arg2: any) {
    if (arg1 !== 0) {                   // 0x414c46..0x414c48: test ebx, ebx; je 0x414c67
        setClass(arg1, CObList);        // 0x414c4a: mov dword [ebx], 0x475910
        sub_41f2c7(arg1.field_0x4);     // 0x414c50..0x414c53: lea ecx, [ebx+4]; call sub_41f2c7 (CList destroy)
        if ((arg2 & 0x1) !== 0) {       // 0x414c58..0x414c5c: test byte [ebp+8], 1; je 0x414c67
            sub_46af0c(arg1);           // 0x414c5e..0x414c64: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
    }
    return arg1;                        // 0x414c67: mov eax, ebx
}

// vtable 0x475910
export class CObList {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_4169b0 — PseudoC-result/sub_4169b0.c; ghidra (absent); disasm 0x4169b0
    // Slot +0x00. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read (callers push it, e.g. 0x416a2a push edi(0)). Returns the wrapped pointer (wrapper+8) or 0.
    /** Move cursor by CList op (3 current, 4 first, 5 next); return wrapped pointer or 0 */
    seek(op: any, unused: any): any {
        // 0x4169b9..0x4169c2: push dword [ebp+8]; ecx = this + 4; call sub_41f3c2
        const eax = sub_41f3c2(this.field_0x4, op);
        const var_4 = eax;                  // 0x4169c9: mov [ebp-4], eax
        if (!eax) {                         // 0x4169c7 / 0x4169cc: test eax, eax; jne 0x4169d6
            return 0;                       // 0x4169ce: xor eax, eax; ret 8
        }
        return sub_4175c0(var_4);           // 0x4169d6..0x4169d9: mov ecx, [ebp-4]; call sub_4175c0; ret 8
    }

    // Port of sub_4169e4 — PseudoC-result/sub_4169e4.c; ghidra (absent); disasm 0x4169e4
    // Slot +0x04. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = insert mode, s1 = pointer to wrap.
    // Returns the sub_41f3e0 result.
    /** Wrap pointer in a new list element and insert it with the given mode */
    insert(mode: any, item: any): any {
        let ebx: any = zeroInit(sub_46a378(0xc), 'CRefItem_4777f8');  // 0x4169ec..0x4169f6: push 0xc; call operator new; add esp, 4; mov ebx, eax; decision X2 (ctor sub_417650 = CRefItem_4777f8)
        if (ebx) {                          // 0x4169f8..0x4169fa: test ebx, ebx; je 0x416a08
            ebx = sub_417650(ebx, item);    // 0x4169fc..0x416a06: push dword [ebp+0xc]; mov ecx, ebx; call sub_417650; mov ebx, eax
        }
        // 0x416a08..0x416a12: push ebx; push dword [ebp+8]; ecx = [ebp-4] + 4; call sub_41f3e0
        return sub_41f3e0(this.field_0x4, mode, ebx);
    }

    // Port of sub_416a20 — PseudoC-result/sub_416a20.c; ghidra (absent); disasm 0x416a20
    // Slot +0x08. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = pointer to remove.
    // Iterates with slot +0 and removes every match with slot +0xc. Returns the count (16-bit counter di,
    // edi zeroed at 0x416a28, so the upper half of eax is 0).
    /** Remove every element equal to item; return removed count */
    removeAll(item: any): any {
        let edi: any = 0;                        // 0x416a28: xor edi, edi
        // 0x416a2a..0x416a31: push edi(0); push 4; mov ecx, ebx; call [vt+0]
        let esi: any = this.seek(4, edi);
        if (esi) {                          // 0x416a35..0x416a37: test esi, esi; jne 0x416a42
            do {
                if (esi === item) {         // 0x416a42..0x416a45: cmp esi, [ebp+8]; jne 0x416a50
                    this.removeCurrent();   // 0x416a47..0x416a4b: mov ecx, ebx; call [vt+0xc]
                    edi = (edi + 1) & 0xffff;   // 0x416a4e: inc di (16-bit; upper half of edi stays 0)
                }
                esi = this.seek(5, 0);  // 0x416a50..0x416a5a: push 0; push 5; mov ecx, ebx; call [vt+0]; mov esi, eax
            } while (esi);                  // 0x416a5c..0x416a5e: test esi, esi; jne 0x416a42
        }
        return edi;                         // 0x416a39: mov eax, edi; ret 4
    }

    // Port of sub_416a62 — PseudoC-result/sub_416a62.c; ghidra (absent); disasm 0x416a62
    // Slot +0x0c. __thiscall (ecx = this), plain ret. Removes the cursor node and deletes its wrapper.
    // Returns eax as left by the last call (sub_41f670, or the wrapper's deleting dtor).
    /** Unlink the cursor element and delete its wrapper */
    removeCurrent(): any {
        const var_4 = this.field_0x4;       // 0x416a6e..0x416a74: ecx = [ebp-8] + 4; mov [ebp-4], ecx
        const ebx = sub_41f3c2(var_4, 3);   // 0x416a6c / 0x416a77..0x416a7c: push 3; call sub_41f3c2; mov ebx, eax
        let eax: any = sub_41f670(var_4);        // 0x416a7e..0x416a81: mov ecx, [ebp-4]; call sub_41f670 (remove cursor)
        // UNVERIFIED: if the CList is empty (word +0xc == 0) sub_41f670 never writes eax (0x41f679..0x41f67e -> 0x41f6f5;
        // JS: undefined); the original's eax is then still the sub_41f3c2 result (= ebx, 0x416a7c), so when ebx == 0 the
        // original returns 0 where the port returns undefined (§7a "none" representation). Callers using this result must be marked.
        if (ebx) {                          // 0x416a86..0x416a88: test ebx, ebx; je 0x416a92
            eax = ebx.destroy(1);  // 0x416a8a..0x416a90: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
        }
        return eax;                         // 0x416a96: ret (eax from the last call)
    }

    vt0(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).insert(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).removeCurrent(...args); }   // call sites not yet resolved
}
