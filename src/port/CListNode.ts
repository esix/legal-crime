// Node of a doubly linked, sorted list (base CRefItem); holds a reference-counted item and a sort key.
// Original: vtable 0x478f70, size 0x18.
// <imports>
import { NULL } from "../runtime/mem.ts";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
// </imports>

// vtable 0x478f70
export class CListNode extends CRefItem {
    next: CListNode | 0 = 0;   // +0x08
    prev: CListNode | 0 = 0;   // +0x0c
    item: CRefItem = NULL;     // +0x10 set by the constructor and never cleared
    sortKey = 0;               // +0x14
    // Original: sub_41f7c0 at 0x41f7c0
    // Deleting destructor.
    destroy(flags: number) {
        this.destructNode();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_41f1e0 at 0x41f1e0
    /** Non-virtual dtor: releases the held item and runs the CRefItem dtor; returns this. */
    destructNode(): this {
        setClass(this, CListNode);
        this.item.release();
        return this.destructRefItem();             // CRefItem dtor
    }

    // Original: sub_41f810 at 0x41f810
    // Returns the value stored.
    /** Sets the previous-node link (+0xc). */
    setPrev(prevNode: CListNode | 0) {
        this.prev = prevNode;
        return prevNode;
    }

    // Original: sub_41f830 at 0x41f830
    // Returns the value stored.
    /** Sets the next-node link (+0x8). */
    setNext(nextNode: CListNode | 0) {
        this.next = nextNode;
        return nextNode;
    }

    // Original: sub_41f850 at 0x41f850
    /** Returns the next node (+0x8). */
    getNext() {
        return this.next;
    }

    // Original: sub_41f870 at 0x41f870
    /** Returns the held CRefItem (+0x10). */
    getItem() {
        return this.item;
    }

    // Original: sub_41f890 at 0x41f890
    /** Returns the previous node (+0xc). */
    getPrev() {
        return this.prev;
    }

    // Original: sub_41f1a0 at 0x41f1a0
    /** Constructor (CListNode). */
    initListNode(tag: number, refItem: CRefItem, key: number): this {
        this.initRefItem(tag);              // CRefItem ctor
        setClass(this, CListNode);
        this.next = 0;
        this.prev = 0;
        this.item = refItem;
        this.sortKey = key | 0;
        this.item.addRef();
        return this;
    }

}

