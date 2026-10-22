// CObList_Block — vtable 0x47ca98, size 0x14 (docs/specs/structs/StaticBuildings.md "CObList_Block").
// Embedded at CBlockBase+0x4c; built inline by sub_420b30 (no ctor function). field_0x4 = embedded
// CList (nested object). Elements are CRefItem_47cf20 records (StaticBuildings.md, list elements note).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { sub_41f3c2, sub_41f3e0, sub_41f670 } from "./classes.ts";
// </imports>

// vtable 0x47ca98
export class CObList_Block {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_41f8b0 — PseudoC-result/sub_41f8b0.c; ghidra fcn.0041f8b0.c; disasm 0x41f8b0
    // Slot +0x0 (iterate). __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped
    // but never read. Returns the sub_41f3c2 result (item or 0).
    /** Move cursor by CList op (3 current, 4 first, 5 next); return item or 0 */
    seek(op: any, unused: any): any {
        // 0x41f8b7..0x41f8c0: push dword [ebp+8]; mov ecx, [ebp-4]; add ecx, 4; call sub_41f3c2
        return sub_41f3c2(this.field_0x4, op);   // 0x41f8c5..0x41f8c8: eax = result; ret 8
    }

    // Port of sub_41f8d0 — PseudoC-result/sub_41f8d0.c; ghidra fcn.0041f8d0.c; disasm 0x41f8d0
    // Slot +0x4 (insert). __thiscall (ecx = this), 2 stack slots (ret 8): s0 = mode, s1 = item.
    // Returns the sub_41f3e0 result.
    /** Insert item into the embedded list with the given mode */
    insert(mode: any, item: any): any {
        // 0x41f8d7..0x41f8e3: push dword [ebp+0xc]; push dword [ebp+8]; mov ecx, [ebp-4]; add ecx, 4; call sub_41f3e0
        return sub_41f3e0(this.field_0x4, mode, item); // 0x41f8e8..0x41f8eb: eax = result; ret 8
    }

    // Port of sub_41f8f0 — PseudoC-result/sub_41f8f0.c; ghidra fcn.0041f8f0.c; disasm 0x41f8f0
    // Slot +0x8 (remove cursor item). __thiscall (ecx = this), plain ret. Returns the sub_41f670 eax.
    /** Unlink and delete the list node at the cursor */
    removeCurrent(): any {
        // 0x41f8f7..0x41f8fd: mov ecx, [ebp-4]; add ecx, 4; call sub_41f670
        // UNVERIFIED: sub_41f670 leaves eax unset on its empty-list path (caller's stale eax, JS undefined);
        // that propagates here.
        return sub_41f670(this.field_0x4); // 0x41f902..0x41f905: eax = result; ret
    }

    // Port of sub_41f906 — PseudoC-result/sub_41f906.c; ghidra fcn.0041f906.c; disasm 0x41f906
    // Slot +0xc (contains key). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = key (low word read,
    // 0x41f90e: mov di, word [ebp+8]). Iterates with own slot 0 (ops 4 = first, 5 = next) and compares
    // the item's word +0x8 with the key (16-bit equality). Returns 1 if found, else 0.
    /** Return 1 if any element's 16-bit object id equals objectId, else 0 */
    containsObjectId(objectId: any): any {
        const di = objectId & 0xffff;           // 0x41f90e: mov di, word [ebp+8]
        // 0x41f912..0x41f91a: push 0; push 4; mov ecx, ebx; mov edx, [ebx]; call [edx]
        let esi: any = this.seek(4, 0);   // 0x41f91c: mov esi, eax
        if (esi === 0) {                    // 0x41f91e..0x41f920: test esi, esi; jne 0x41f92b
            return 0;                       // 0x41f922..0x41f928: xor eax, eax; ret 4
        }
        for (;;) {
            // 0x41f92b..0x41f932: mov cx, word [esi+8]; cmp cx, di; jne 0x41f940
            if ((esi.field_0x8 & 0xffff) === di) {
                return 1;                   // 0x41f934..0x41f93d: mov eax, 1; ret 4
            }
            // 0x41f940..0x41f948: push 0; push 5; mov ecx, ebx; mov edx, [ebx]; call [edx]
            esi = this.seek(5, 0);   // 0x41f94a: mov esi, eax
            if (esi === 0) {                // 0x41f94c..0x41f950: test esi, esi; jne 0x41f92b; jmp 0x41f922
                return 0;                   // 0x41f922: xor eax, eax; ret 4
            }
        }
    }

    vt0(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).insert(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).removeCurrent(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).containsObjectId(...args); }   // call sites not yet resolved
}
