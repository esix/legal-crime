// Doubly linked list of CListNode items with a cursor and a 16-bit item count, usually embedded in another object.
// Cursor ops and insert modes are dispatched through tables in the read-only image (0x478f30, 0x478f5c).
//
// The cursor is the list's "current" node; it is 0 only while the list is empty.
// - moveFirst / moveLast put it on the head / tail. moveNext / movePrev step it only when there is a neighbour: at
//   either end they return 0 and leave it where it is. getCurrentItem reads it without moving it.
// - insertItem (modes 4..8, and the first item of an empty list) puts the cursor on the new node.
// - removeCurrent moves it to the removed node's previous node, or to the new head when the head is removed. A walk
//   "seek first, then seek next, removing matches" therefore continues correctly after a middle or tail node, but
//   skips the node that follows a removed head.
// Original: size 0x10, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { int16, ule } from "../runtime/mem.ts";
import { CListNode } from "./classes.ts";
import { strcmp } from "./crt.ts";
import { LIST_INSERT, LIST_OP } from "./ids.ts";
// </imports>
import type { CRefItem } from "./classes.ts";

// Jump table of insert's switch (code addresses of the case blocks), indexed by mode - 4 (0..4).
const INSERT_JUMP_TABLE = [0x41f446, 0x41f49b, 0x41f4f9, 0x41f55b, 0x41f46f];

// CList has no vtable; its member functions are methods of this class (create one with new CList()).
// T is the item class (a CRefItem subclass); it defaults to any for the lists whose items are not typed yet.
export class CList<T extends CRefItem = any> {
    declare head: CListNode | 0;
    declare tail: CListNode | 0;
    declare cursor: CListNode | 0;
    declare itemCount: number;   // int16
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_414d80 at 0x414d80
    /** Returns the 16-bit node count. */
    getCount() {
        // UNVERIFIED: the original leaves garbage in the upper 16 bits of the result; the observed callers use only
        // the low 16 bits, so the int16 count is returned.
        return this.itemCount;
    }

    // Original: sub_41f2b0 at 0x41f2b0
    /** Ctor: clears head, tail, cursor and count; returns this. */
    initList(): this {
        this.head = 0;
        this.tail = 0;
        this.cursor = 0;
        this.itemCount = 0;
        return this;
    }

    // Original: sub_41f2c7 at 0x41f2c7
    /** Unlinks and deletes every node starting from the head. */
    destroyList() {
        let node: CListNode | 0 = this.head;
        if (node !== 0) {
            do {
                const next: CListNode | 0 = node.getNext();
                this.head = next;
                if (next !== 0) {
                    next.setPrev(0);
                }
                if ((node as CListNode | 0) !== 0) {
                    node.destroy(1);
                }
                node = this.head;
            } while (node !== 0);
        }
        return;                             // the original returns a stale value
    }

    // Original: sub_41f300 at 0x41f300
    // Op 3 of the table 0x478f30.
    /** Returns the item at the cursor, or 0 if the list is empty. */
    getCurrentItem(): T | 0 {
        if (this.itemCount === 0) {
            return 0;
        }
        return (this.cursor as CListNode).getItem() as T;
    }

    // Original: sub_41f320 at 0x41f320
    // Op 4 of the table 0x478f30.
    /** Moves the cursor to the head and returns its item, or 0 if empty. */
    moveFirst(): T | 0 {
        if (this.itemCount === 0) {
            return 0;
        }
        this.cursor = this.head;
        return (this.head as CListNode).getItem() as T;
    }

    // Original: sub_41f340 at 0x41f340
    // Op 5 of the table 0x478f30.
    /** Advances the cursor and returns its item, or 0 at the end (cursor unchanged). */
    moveNext(): T | 0 {
        if (this.itemCount !== 0) {
            const node = (this.cursor as CListNode).getNext();
            if (node !== 0) {
                this.cursor = node;
                return node.getItem() as T;
            }
        }
        return 0;
    }

    // Original: sub_41f370 at 0x41f370
    // Op 8 of the table 0x478f30.
    /** Moves the cursor to the tail and returns its item, or 0 if empty. */
    moveLast(): T | 0 {
        if (this.itemCount === 0) {
            return 0;
        }
        this.cursor = this.tail;
        return (this.tail as CListNode).getItem() as T;
    }

    // Original: sub_41f391 at 0x41f391
    // Op 6 of the table 0x478f30.
    /** Steps the cursor back and returns its item, or 0 at the start (cursor unchanged). */
    movePrev(): T | 0 {
        if (this.itemCount !== 0) {
            const node = (this.cursor as CListNode).getPrev();
            if (node !== 0) {
                this.cursor = node;
                return node.getItem() as T;
            }
        }
        return 0;
    }

    // Original: sub_41f3c2 at 0x41f3c2
    // Only the low 16 bits of op are used. Callers pass 3..8; the original has no handler for 7 (or anything else)
    // and would call a null pointer.
    /** Cursor op (LIST_OP): 3 current item, 4 first, 5 next, 6 previous, 8 last. */
    navigate(op: number): T | 0 {
        switch (op & 0xffff) {
            case LIST_OP.CURRENT: return this.getCurrentItem();
            case LIST_OP.FIRST: return this.moveFirst();
            case LIST_OP.NEXT: return this.moveNext();
            case LIST_OP.PREV: return this.movePrev();
            case LIST_OP.LAST: return this.moveLast();
            default: throw new Error('CList.navigate: no handler for op ' + op);
        }
    }

    // Original: sub_41f3e0 at 0x41f3e0
    // Only the low 16 bits of mode are used. Returns 0xa if the node allocation fails, else 1.
    /** Wraps item in a new node and links it (LIST_INSERT: 4 front, 5 after, 6 before cursor, 7 sorted, 8 back). */
    insertItem(mode: number, item: T) {
        const newNode = new CListNode();
        const key = item.getSortKey();
        const node = newNode.initListNode(9, item, key);
        if ((node as CListNode | 0) === 0) {    // the original's allocation-failure test
            return 0xa;
        }
        if (this.itemCount === 0) {
            this.head = node;
            this.tail = node;
            this.cursor = node;
            this.itemCount = 1;
            return 1;
        }
        const caseIndex = (mode & 0xffff) - LIST_INSERT.FRONT;
        if (ule(caseIndex, 4)) {
            switch (INSERT_JUMP_TABLE[caseIndex]) {
                case 0x41f446: {            // mode 4: push front
                    this.cursor = node;
                    node.setNext(this.head);
                    (this.head as CListNode).setPrev(this.cursor);
                    this.head = this.cursor;
                    break;
                }
                case 0x41f49b: {            // mode 5: insert after cursor
                    node.setNext((this.cursor as CListNode).getNext());
                    if ((this.cursor as CListNode).getNext() !== 0) {
                        ((this.cursor as CListNode).getNext() as CListNode).setPrev(node);
                    }
                    node.setPrev(this.cursor);
                    (this.cursor as CListNode).setNext(node);
                    if (this.cursor === this.tail) {
                        this.tail = node;
                    }
                    this.cursor = node;
                    break;
                }
                case 0x41f4f9: {            // mode 6: insert before cursor
                    node.setPrev((this.cursor as CListNode).getPrev());
                    if ((this.cursor as CListNode).getPrev() !== 0) {
                        ((this.cursor as CListNode).getPrev() as CListNode).setNext(node);
                    }
                    node.setNext(this.cursor);
                    (this.cursor as CListNode).setPrev(node);
                    if (this.cursor === this.head) {
                        this.head = node;
                    }
                    this.cursor = node;
                    break;
                }
                case 0x41f55b: {            // mode 7: ordered insert (no caller passes mode 7)
                    this.cursor = node;
                    // scan stops at the first node whose key does not sort before the new node's (0: append)
                    let scan: CListNode | 0 = this.head;
                    if (scan !== 0) {
                        const newKey = node.getSortKey();
                        const headKey = scan.getSortKey();
                        // UNVERIFIED: the sort keys (0 for every CRefItem class here) are passed to strcmp as strings;
                        // strcmp(0, 0) reads address 0 in the original. Ported literally.
                        if (strcmp(headKey, newKey) < 0) {
                            let order;
                            do {
                                scan = (scan as CListNode).getNext();
                                if (scan === 0) {
                                    break;
                                }
                                const cursorNode = this.cursor as CListNode;
                                const cursorKey = cursorNode.getSortKey();
                                const scanKey = scan.getSortKey();
                                order = strcmp(scanKey, cursorKey);
                            } while (order < 0);
                        }
                    }
                    if (scan === 0) {
                        (this.tail as CListNode).setNext(this.cursor);
                        (this.cursor as CListNode).setPrev(this.tail);
                        (this.cursor as CListNode).setNext(0);
                        this.tail = this.cursor;
                        break;
                    }
                    (this.cursor as CListNode).setNext(scan);
                    if (scan.getPrev() !== 0) {
                        (scan.getPrev() as CListNode).setNext(this.cursor);
                        (this.cursor as CListNode).setPrev(scan.getPrev());
                    } else {
                        (this.cursor as CListNode).setPrev(0);
                        this.head = this.cursor;
                    }
                    scan.setPrev(this.cursor);
                    break;
                }
                case 0x41f46f: {            // mode 8: push back
                    this.cursor = node;
                    node.setPrev(this.tail);
                    (this.tail as CListNode).setNext(this.cursor);
                    this.tail = this.cursor;
                    break;
                }
                default:
                    throw new Error('sub_41f3e0: unexpected jump target in table 0x478f5c');
            }
        }
        // Quirk: a mode outside 4..8 skips linking but still increments count.
        this.itemCount = ((this.itemCount + 1) << 16) >> 16;
        return 1;
    }

    // Original: sub_41f670 at 0x41f670
    /** Unlinks and deletes the cursor node, moving the cursor to a neighbor. */
    removeCurrent() {
        if (this.itemCount === 0) {
            return;                         // the original returns a stale value
        }
        if (this.cursor === this.tail) {
            // tail case
            this.tail = (this.cursor as CListNode).getPrev();
            this.itemCount = ((this.itemCount - 1) << 16) >> 16;
            const oldTail = this.cursor;
            if (oldTail !== 0) {
                oldTail.destroy(1);
            }
            if (this.itemCount !== 0) {
                (this.tail as CListNode).setNext(0);
                const newCursor = this.tail;
                this.cursor = newCursor;
                return newCursor;
            }
        } else if (this.cursor !== this.head) {
            // middle case
            this.itemCount = ((this.itemCount - 1) << 16) >> 16;
            const next = (this.cursor as CListNode).getNext();
            ((this.cursor as CListNode).getPrev() as CListNode).setNext(next);
            const prev = (this.cursor as CListNode).getPrev();
            ((this.cursor as CListNode).getNext() as CListNode).setPrev(prev);
            const oldNode = this.cursor;
            const newCursor = (oldNode as CListNode).getPrev();
            this.cursor = newCursor;
            if (oldNode === 0) {
                return newCursor;
            }
            return oldNode.destroy(1);
        } else {
            // head case
            this.head = (this.cursor as CListNode).getNext();
            this.itemCount = ((this.itemCount - 1) << 16) >> 16;
            const oldHead = this.cursor;
            if (oldHead !== 0) {
                oldHead.destroy(1);
            }
            if (this.itemCount !== 0) {
                (this.head as CListNode).setPrev(0);
                const newCursor = this.head;
                this.cursor = newCursor;
                return newCursor;
            }
        }
        // zero head, tail, cursor
        this.head = 0;
        this.tail = 0;
        this.cursor = 0;
        return 0;
    }

    // Original: sub_436cd0 at 0x436cd0
    // Same body as sub_436c90. Called on the CList at the start of the server list.
    /** Returns the list item count sign-extended from 16 bits. */
    getCountSigned() {
        return int16(this.getCount());
    }

    // Original: sub_45c443 at 0x45c443
    // Called on the CList at the start of a CTickerTextList.
    /** Appends item at the tail (mode 8); deletes the item if insertion fails. */
    appendOrDeleteItem(item: T) {
        let result: any = this.insertItem(LIST_INSERT.BACK, item);
        if ((result & 0xffff) !== 1) {
            if ((item as T | 0) !== 0) {
                result = item.destroy(1);
            }
        }
        return result;
    }

    // Original: sub_45c5e0 at 0x45c5e0
    // Called on the CList at the start of a CTickerTextList.
    /** Returns the list item count as a sign-extended int (name-list wrapper). */
    countItems() {
        const count = this.getCount();
        return (count << 16) >> 16;
    }

    // Original: sub_45f8b8 at 0x45f8b8
    /** Repeatedly unlinks the head node and deletes its item until the list is empty. */
    deleteAllItems() {
        let first = this.moveFirst();
        if (first !== 0) {
            do {
                this.removeCurrent();
                if ((first as T | 0) !== 0) {
                    first.destroy(1);
                }
                first = this.moveFirst();
            } while (first !== 0);
        }
        return first;
    }

    // Original: sub_419040 at 0x419040
    // Called on the CList at the start of a CLobbyPlayerList.
    /** Returns the list's item count sign-extended from 16 bits. */
    getSignedCount() {
        const count = this.getCount();
        return (count << 16) >> 16;
    }
}

