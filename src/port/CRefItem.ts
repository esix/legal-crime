// CRefItem — vtable 0x477800, size 8 (docs/specs/structs/WorldScheduler.md §K; _layouts.json "CRefItem").
// Fields: vtable (+0x0), field_0x4 int16 tag, field_0x6 int16 reference count.
// <imports>
import { lo16s } from "../runtime/mem.js";
import { setClass } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
// </imports>

// vtable 0x477800
export class CRefItem {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_417590 — PseudoC-result/sub_417590.c; ghidra (absent); disasm 0x417590
    // Vtable slot +0x4 shared by 26 vtables (WorldScheduler.md §K). Reads no register and no stack slot
    // (plain ret). As a vtable-slot target it still takes ecx first (_conventions.md §7a Q1; _abi.json
    // vslot_ecx_added); virtual callers pass the object, which is ignored.
    /** Return the key used for ordered list insertion (always 0) */
    getSortKey(): any {
        return 0;                           // 0x417593: xor eax, eax
    }

    // Port of sub_417730 — PseudoC-result/sub_417730.c; ghidra (absent); disasm 0x417730
    // CRefItem deleting dtor (vtable 0x477800 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Scalar deleting destructor; frees memory when flags bit 0 set */
    destroy(flags: any): any {
            this.destructRefItem();               // 0x41773a..0x41773c: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {       // 0x417741..0x417745: test byte [ebp+8], 1; je 0x417750
                // 0x417747..0x41774d: push ecx; call sub_46af0c (operator delete); add esp, 4.
                // ecx is still this here: sub_417710 does not modify ecx (it only spills it to [ebp-4]).
                sub_46af0c(this);
            }
        return this;                        // 0x417750: mov eax, ebx
    }

    // Port of sub_417710 — PseudoC-result/sub_417710.c; ghidra fcn.00417710.c; disasm 0x417710
    // CRefItem dtor. __thiscall (ecx = this), no stack slots (plain ret).
    /** Non-deleting destructor: resets vtable to CRefItem and clears the tag. */
    destructRefItem(): any {
        setClass(this, CRefItem);            // 0x41771a: mov dword [eax], 0x477800
        this.field_0x4 = 0;                 // 0x417720: mov word [eax+4], 0
        return this;                        // eax = this (0x417717: mov eax, [ebp-4]) at ret
    }

    // Port of sub_41f7a0 — PseudoC-result/sub_41f7a0.c; ghidra fcn.0041f7a0.c; disasm 0x41f7a0
    // AddRef. __thiscall (ecx = this), no stack slots (plain ret).
    /** Increments the reference count (+0x6). */
    addRef(): any {
        this.field_0x6 = ((this.field_0x6 + 1) << 16) >> 16;  // 0x41f7aa: inc word [eax+6]
        return this;                        // eax = this (0x41f7a7: mov eax, [ebp-4]) at ret
    }

    // Port of sub_41f7f0 — PseudoC-result/sub_41f7f0.c; ghidra fcn.0041f7f0.c; disasm 0x41f7f0
    // Release. __thiscall (ecx = this), no stack slots (plain ret). Nothing frees the object at 0.
    /** Decrements the reference count (+0x6) without freeing. */
    release(): any {
        this.field_0x6 = ((this.field_0x6 - 1) << 16) >> 16;  // 0x41f7fa: dec word [eax+6]
        return this;                        // eax = this (0x41f7f7: mov eax, [ebp-4]) at ret
    }

    // Port of sub_4176c0 — PseudoC-result/sub_4176c0.c; ghidra fcn.004176c0.c; disasm 0x4176c0
    // CRefItem ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = tag (callee reads only the low word).
    /** Constructor (CRefItem). */
    initRefItem(arg2: any): any {
        setClass(this, CRefItem);            // 0x4176c3..0x4176c5: mov edx, ecx; mov dword [edx], 0x477800
        this.field_0x4 = lo16s(arg2);       // 0x4176cb..0x4176cf: mov ax, word [ebp+8]; mov word [edx+4], ax
        this.field_0x6 = 0;                 // 0x4176d3: mov word [edx+6], 0
        return this;                        // 0x4176d9: mov eax, edx
    }

    vt0(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).getSortKey(...args); }   // call sites not yet resolved
}

