// CListNode — vtable 0x478f70, size 0x18 (docs/specs/structs/WorldScheduler.md §N; _layouts.json "CListNode").
// Base CRefItem (vtable, field_0x4 tag, field_0x6 refcount). Fields: field_0x8 next, field_0xc prev,
// field_0x10 item (CRefItem), field_0x14 key.
// Vtable 0x478f70 (reko Capone_CRT_XIA_0000.asm l.1515): +0 sub_41f7c0, +4 sub_417590.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x478f70
export class CListNode extends CRefItem {
    // Port of sub_41f7c0 — PseudoC-result/sub_41f7c0.c; ghidra (absent); disasm 0x41f7c0
    // Deleting dtor (vtable 0x478f70 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
            this.destructNode();                // 0x41f7ca..0x41f7cc: mov ecx, ebx; call sub_41f1e0
            if ((flags & 0x1) !== 0) {       // 0x41f7d1..0x41f7d5: test byte [ebp+8], 1; je 0x41f7e0
                crtOperatorDelete(this);            // 0x41f7d7..0x41f7dd: push ebx; call sub_46af0c (operator delete); add esp, 4
            }
        return this;                         // 0x41f7e0: mov eax, ebx
    }

    // Port of sub_41f1e0 — PseudoC-result/sub_41f1e0.c; ghidra fcn.0041f1e0.c; disasm 0x41f1e0
    // Dtor. __thiscall (ecx = this), plain ret. Returns sub_417710's eax (= this).
    /** Non-virtual dtor: releases the held item and runs the CRefItem dtor. */
    destructNode(): any {
        setClass(this, CListNode);             // 0x41f1e6: mov dword [ebx], 0x478f70
        this.field_0x10.release();         // 0x41f1ec..0x41f1ef: mov ecx, [ebx+0x10]; call sub_41f7f0 (Release)
        return this.destructRefItem();             // 0x41f1f4..0x41f1f6: mov ecx, ebx; call sub_417710 (CRefItem dtor)
    }

    // Port of sub_41f810 — PseudoC-result/sub_41f810.c; ghidra fcn.0041f810.c; disasm 0x41f810
    // setPrev. __thiscall (ecx = this), 1 stack slot (ret 4). Returns the value stored (eax = [ebp+8]).
    /** Sets the previous-node link (+0xc). */
    setPrev(prevNode: any): any {
        // 0x41f814..0x41f81d: mov [ebp-4], ecx; eax = [ebp+8]; ecx = [ebp-4]; mov [ecx+0xc], eax
        this.field_0xc = prevNode;
        return prevNode;
    }

    // Port of sub_41f830 — PseudoC-result/sub_41f830.c; ghidra fcn.0041f830.c; disasm 0x41f830
    // setNext. __thiscall (ecx = this), 1 stack slot (ret 4). Returns the value stored (eax = [ebp+8]).
    /** Sets the next-node link (+0x8). */
    setNext(nextNode: any): any {
        // 0x41f834..0x41f83d: mov [ebp-4], ecx; eax = [ebp+8]; ecx = [ebp-4]; mov [ecx+8], eax
        this.field_0x8 = nextNode;
        return nextNode;
    }

    // Port of sub_41f850 — PseudoC-result/sub_41f850.c; ghidra fcn.0041f850.c; disasm 0x41f850
    // getNext. __thiscall (ecx = this), plain ret.
    /** Returns the next node (+0x8). */
    getNext(): any {
        return this.field_0x8;              // 0x41f857..0x41f85a: eax = [ebp-4]; mov eax, [eax+8]
    }

    // Port of sub_41f870 — PseudoC-result/sub_41f870.c; ghidra fcn.0041f870.c; disasm 0x41f870
    // getItem. __thiscall (ecx = this), plain ret.
    /** Returns the held CRefItem (+0x10). */
    getItem(): any {
        return this.field_0x10;             // 0x41f877..0x41f87a: eax = [ebp-4]; mov eax, [eax+0x10]
    }

    // Port of sub_41f890 — PseudoC-result/sub_41f890.c; ghidra fcn.0041f890.c; disasm 0x41f890
    // getPrev. __thiscall (ecx = this), plain ret.
    /** Returns the previous node (+0xc). */
    getPrev(): any {
        return this.field_0xc;              // 0x41f897..0x41f89a: eax = [ebp-4]; mov eax, [eax+0xc]
    }

    // Port of sub_41f1a0 — PseudoC-result/sub_41f1a0.c; ghidra fcn.0041f1a0.c; disasm 0x41f1a0
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = tag, s1 = item, s2 = key. Returns this.
    /** Constructor (CListNode). */
    initListNode(arg2: any, arg3: any, arg4: any): any {
        this.initRefItem(arg2);              // 0x41f1a6..0x41f1ab: push dword [ebp+8]; mov ecx, ebx; call sub_4176c0 (CRefItem ctor)
        setClass(this, CListNode);             // 0x41f1b0: mov dword [ebx], 0x478f70
        this.field_0x8 = 0;                  // 0x41f1b6..0x41f1b8: xor eax, eax; mov [ebx+8], eax
        this.field_0xc = 0;                  // 0x41f1bb: mov [ebx+0xc], eax
        this.field_0x10 = arg3;              // 0x41f1be..0x41f1c1: eax = [ebp+0xc]; mov [ebx+0x10], eax
        this.field_0x14 = arg4 | 0;          // 0x41f1c4..0x41f1c7: eax = [ebp+0x10]; mov [ebx+0x14], eax
        this.field_0x10.addRef();         // 0x41f1ca..0x41f1cd: mov ecx, [ebx+0x10]; call sub_41f7a0 (AddRef)
        return this;                         // 0x41f1d2: mov eax, ebx
    }

    // Port of sub_41f200 — PseudoC-result/sub_41f200.c; ghidra (absent); disasm 0x41f200
    // insertAfter (no callers or address references; WorldScheduler.md §N "Dead code"). __thiscall per
    // _abi.json Q10 (ecx = this), 1 stack slot (ret 4): s0 = node. Returns 0 or 1.
    /** Links node directly after this one; returns 0 if this was the tail, else 1. */
    insertAfter(node: any): any {
        if (this.field_0x8 === 0) {          // 0x41f20b..0x41f20f: cmp dword [esi+8], 0; jne 0x41f22e
            this.field_0x8 = node;            // 0x41f211: mov [esi+8], ebx
            node.setPrev(this);           // 0x41f214..0x41f217: push esi; mov ecx, ebx; call sub_41f810 (setPrev)
            node.setNext(0);             // 0x41f21c..0x41f220: push 0; mov ecx, ebx; call sub_41f830 (setNext)
            return 0;                       // 0x41f225: xor eax, eax
        }
        const edi = this.field_0x8;          // 0x41f22e: mov edi, [esi+8]
        this.field_0x8 = node;                // 0x41f231: mov [esi+8], ebx
        node.setPrev(this);               // 0x41f234..0x41f237: push esi; mov ecx, ebx; call sub_41f810 (setPrev)
        edi.setPrev(node);               // 0x41f23c..0x41f23f: push ebx; mov ecx, edi; call sub_41f810 (setPrev)
        node.setNext(edi);               // 0x41f244..0x41f247: push edi; mov ecx, ebx; call sub_41f830 (setNext)
        return 1;                           // 0x41f24c: mov eax, 1
    }

    // Port of sub_41f258 — PseudoC-result/sub_41f258.c; ghidra (absent); disasm 0x41f258
    // insertBefore (no callers or address references; WorldScheduler.md §N "Dead code"). __thiscall per
    // _abi.json Q10 (ecx = this), 1 stack slot (ret 4): s0 = node. Returns 2 or 1.
    /** Links node directly before this one; returns 2 if this was the head, else 1. */
    insertBefore(node: any): any {
        if (this.field_0xc === 0) {          // 0x41f262..0x41f266: cmp dword [edx+0xc], 0; jne 0x41f287
            this.field_0xc = node;            // 0x41f268: mov [edx+0xc], ebx
            node.setNext(this);           // 0x41f26b..0x41f26e: push edx; mov ecx, ebx; call sub_41f830 (setNext)
            node.setPrev(0);             // 0x41f273..0x41f277: push 0; mov ecx, ebx; call sub_41f810 (setPrev)
            return 2;                       // 0x41f27c: mov eax, 2
        }
        const esi = this.field_0xc;          // 0x41f287: mov esi, [edx+0xc]
        this.field_0xc = node;                // 0x41f28a: mov [edx+0xc], ebx
        node.setNext(this);               // 0x41f28d..0x41f290: push edx; mov ecx, ebx; call sub_41f830 (setNext)
        esi.setNext(node);               // 0x41f295..0x41f298: push ebx; mov ecx, esi; call sub_41f830 (setNext)
        node.setPrev(esi);               // 0x41f29d..0x41f2a0: push esi; mov ecx, ebx; call sub_41f810 (setPrev)
        return 1;                           // 0x41f2a5: mov eax, 1
    }
}

