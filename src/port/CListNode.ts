// CListNode — vtable 0x478f70, size 0x18 (docs/specs/structs/WorldScheduler.md §N; _layouts.json "CListNode").
// Base CRefItem (vtable, tag (+0x4) tag, refCount (+0x6) refcount). Fields: next (+0x8) next, prev (+0xc) prev,
// item (+0x10) item (CRefItem), sortKey (+0x14) key.
// Vtable 0x478f70 (reko Capone_CRT_XIA_0000.asm l.1515): +0 sub_41f7c0, +4 sub_417590.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x478f70
export class CListNode extends CRefItem {
    // Original: sub_41f7c0 at 0x41f7c0
    // Deleting dtor (vtable 0x478f70 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
            this.destructNode();
            if ((flags & 0x1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_41f1e0 at 0x41f1e0
    // Dtor. __thiscall (ecx = this), plain ret. Returns sub_417710's eax (= this).
    /** Non-virtual dtor: releases the held item and runs the CRefItem dtor. */
    destructNode(): any {
        setClass(this, CListNode);
        this.item.release();
        return this.destructRefItem();             // CRefItem dtor
    }

    // Original: sub_41f810 at 0x41f810
    // setPrev. __thiscall (ecx = this), 1 stack slot (ret 4). Returns the value stored (eax = [ebp+8]).
    /** Sets the previous-node link (+0xc). */
    setPrev(prevNode: any): any {
        this.prev = prevNode;
        return prevNode;
    }

    // Original: sub_41f830 at 0x41f830
    // setNext. __thiscall (ecx = this), 1 stack slot (ret 4). Returns the value stored (eax = [ebp+8]).
    /** Sets the next-node link (+0x8). */
    setNext(nextNode: any): any {
        this.next = nextNode;
        return nextNode;
    }

    // Original: sub_41f850 at 0x41f850
    // getNext. __thiscall (ecx = this), plain ret.
    /** Returns the next node (+0x8). */
    getNext(): any {
        return this.next;
    }

    // Original: sub_41f870 at 0x41f870
    // getItem. __thiscall (ecx = this), plain ret.
    /** Returns the held CRefItem (+0x10). */
    getItem(): any {
        return this.item;
    }

    // Original: sub_41f890 at 0x41f890
    // getPrev. __thiscall (ecx = this), plain ret.
    /** Returns the previous node (+0xc). */
    getPrev(): any {
        return this.prev;
    }

    // Original: sub_41f1a0 at 0x41f1a0
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = tag, s1 = item, s2 = key. Returns this.
    /** Constructor (CListNode). */
    initListNode(tag: any, refItem: any, key: any): any {
        this.initRefItem(tag);              // CRefItem ctor
        setClass(this, CListNode);
        this.next = 0;
        this.prev = 0;
        this.item = refItem;
        this.sortKey = key | 0;
        this.item.addRef();
        return this;
    }

    // Original: sub_41f200 at 0x41f200
    // insertAfter (no callers or address references; WorldScheduler.md §N "Dead code"). __thiscall per
    // _abi.json Q10 (ecx = this), 1 stack slot (ret 4): s0 = node. Returns 0 or 1.
    /** Links node directly after this one; returns 0 if this was the tail, else 1. */
    insertAfter(node: any): any {
        if (this.next === 0) {
            this.next = node;
            node.setPrev(this);
            node.setNext(0);
            return 0;
        }
        const oldNext = this.next;
        this.next = node;
        node.setPrev(this);
        oldNext.setPrev(node);
        node.setNext(oldNext);
        return 1;
    }

    // Original: sub_41f258 at 0x41f258
    // insertBefore (no callers or address references; WorldScheduler.md §N "Dead code"). __thiscall per
    // _abi.json Q10 (ecx = this), 1 stack slot (ret 4): s0 = node. Returns 2 or 1.
    /** Links node directly before this one; returns 2 if this was the head, else 1. */
    insertBefore(node: any): any {
        if (this.prev === 0) {
            this.prev = node;
            node.setNext(this);
            node.setPrev(0);
            return 2;
        }
        const oldPrev = this.prev;
        this.prev = node;
        node.setNext(this);
        oldPrev.setNext(node);
        node.setPrev(oldPrev);
        return 1;
    }
}

