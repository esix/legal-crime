// Doubly linked list of CListNode items with a cursor and a 16-bit item count, usually embedded in another object.
//
// The cursor is the list's "current" node; it is 0 only while the list is empty.
// - moveFirst / moveLast put it on the head / tail. moveNext / movePrev step it only when there is a neighbour: at
//   either end they return 0 and leave it where it is. getCurrentItem reads it without moving it.
// - insertItem (modes 4..8, and the first item of an empty list) puts the cursor on the new node.
// - removeCurrent moves it to the removed node's previous node, or to the new head when the head is removed. A walk
//   "seek first, then seek next, removing matches" therefore continues correctly after a middle or tail node, but
//   skips the node that follows a removed head.
// - There is one cursor per list, shared by every function that steps, searches or inserts into it; a full walk leaves
//   it on the tail, where the next moveNext returns 0. Code depends on that in two ways:
//   on purpose, a search leaves the cursor on what it found and its caller works there: CBlockBase.removeCollectorEntry
//   (containsObjectId, then removeCurrent), CPacketAck.applyPlayerTable (findSlotById, then insertItem AFTER the slot
//   found);
//   by sharing it mid-walk, in network code only: CCUDPGameCommunication.dispatchReceivedPackets and applyDropRule walk
//   playerSlots and call, between two steps, functions that search or walk the same list (see their Original quirk
//   notes), so the walk goes on from wherever those left the cursor.
//   An instrumented run of the 18 replay scenarios found no other walk whose cursor another function moved between
//   two of its steps; the network code is not in the replays.
// Original: size 0x10, no vtable.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CListNode } from "./classes.ts";
import { strcmp } from "./crt.ts";
import { LIST_INSERT, LIST_OP } from "./ids.ts";
// </imports>
import type { CRefItem } from "./classes.ts";

// CList has no vtable; its member functions are methods of this class (create one with new CList()).
// T is the item class (a CRefItem subclass).
export class CList<T extends CRefItem = CRefItem> {
    head: CListNode | 0 = 0;     // +0x00
    tail: CListNode | 0 = 0;     // +0x04
    cursor: CListNode | 0 = 0;   // +0x08
    itemCount = 0;               // +0x0c int16

    // Original: sub_414d80 at 0x414d80
    /** Returns the 16-bit node count. */
    getCount() {
        // Divergence: the original leaves garbage in the upper 16 bits of the result; the original's callers use only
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
                node.destroy(1);
                node = this.head;
            } while (node !== 0);
        }
        return;
    }

    // Original: sub_41f300 at 0x41f300
    /**
     * Returns the item at the cursor, or 0 if the list is empty.
     *
     * Op 3 of the table 0x478f30.
     */
    getCurrentItem(): T | 0 {
        if (this.itemCount === 0) {
            return 0;
        }
        return (this.cursor as CListNode).getItem() as T;
    }

    // Original: sub_41f320 at 0x41f320
    /**
     * Moves the cursor to the head and returns its item, or 0 if empty.
     *
     * Op 4 of the table 0x478f30.
     */
    moveFirst(): T | 0 {
        if (this.itemCount === 0) {
            return 0;
        }
        this.cursor = this.head;
        return (this.head as CListNode).getItem() as T;
    }

    // Original: sub_41f340 at 0x41f340
    /**
     * Advances the cursor and returns its item, or 0 at the end (cursor unchanged).
     *
     * Op 5 of the table 0x478f30.
     */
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
    /**
     * Moves the cursor to the tail and returns its item, or 0 if empty.
     *
     * Op 8 of the table 0x478f30.
     */
    moveLast(): T | 0 {
        if (this.itemCount === 0) {
            return 0;
        }
        this.cursor = this.tail;
        return (this.tail as CListNode).getItem() as T;
    }

    // Original: sub_41f391 at 0x41f391
    /**
     * Steps the cursor back and returns its item, or 0 at the start (cursor unchanged).
     *
     * Op 6 of the table 0x478f30.
     */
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
    /**
     * Cursor op (LIST_OP): 3 current item, 4 first, 5 next, 6 previous, 8 last.
     *
     * Only the low 16 bits of op are used. Callers pass 3..8; the original has no handler for 7 (or anything else)
     * and would call a null pointer.
     */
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
    /**
     * Wraps item in a new node and links it (LIST_INSERT: 4 front, 5 after, 6 before cursor, 7 sorted, 8 back).
     *
     * Only the low 16 bits of mode are used.
     * Divergence: the original returns 1, or 10 if allocating the node fails, which some callers test; the port's new
     * cannot fail, so it returns nothing.
     */
    insertItem(mode: number, item: T) {
        const newNode = new CListNode();
        const key = item.getSortKey();
        const node = newNode.initListNode(9, item, key);
        if (this.itemCount === 0) {
            this.head = node;
            this.tail = node;
            this.cursor = node;
            this.itemCount = 1;
            return;
        }
        switch (mode & 0xffff) {
            case LIST_INSERT.FRONT: {
                this.cursor = node;
                node.setNext(this.head);
                (this.head as CListNode).setPrev(this.cursor);
                this.head = this.cursor;
                break;
            }
            case LIST_INSERT.AFTER: {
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
            case LIST_INSERT.BEFORE: {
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
            case LIST_INSERT.ORDERED: {             // no caller passes it
                this.cursor = node;
                // scan stops at the first node whose key does not sort before the new node's (0: append)
                let scan: CListNode | 0 = this.head;
                if (scan !== 0) {
                    const newKey = node.getSortKey();
                    const headKey = scan.getSortKey();
                    // Original bug: the sort keys (0 for every CRefItem class here) are passed to strcmp as strings;
                    // strcmp(0, 0) reads address 0 in the original. Ported literally.
                    if (strcmp(headKey as 0, newKey as 0) < 0) {
                        let order;
                        do {
                            scan = (scan as CListNode).getNext();
                            if (scan === 0) {
                                break;
                            }
                            const cursorNode = this.cursor as CListNode;
                            const cursorKey = cursorNode.getSortKey();
                            const scanKey = scan.getSortKey();
                            order = strcmp(scanKey as 0, cursorKey as 0);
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
            case LIST_INSERT.BACK: {
                this.cursor = node;
                node.setPrev(this.tail);
                (this.tail as CListNode).setNext(this.cursor);
                this.tail = this.cursor;
                break;
            }
        }
        // Original quirk: a mode outside 4..8 skips linking but still increments count.
        this.itemCount = int16(this.itemCount + 1);
    }

    // Original: sub_41f670 at 0x41f670
    /** Unlinks and deletes the cursor node, moving the cursor to a neighbor. */
    removeCurrent() {
        if (this.itemCount === 0) {
            return;
        }
        if (this.cursor === this.tail) {
            // tail case
            this.tail = (this.cursor as CListNode).getPrev();
            this.itemCount = int16(this.itemCount - 1);
            const oldTail = this.cursor;
            if (oldTail !== 0) {
                oldTail.destroy(1);
            }
            if (this.itemCount !== 0) {
                (this.tail as CListNode).setNext(0);
                const newCursor = this.tail;
                this.cursor = newCursor;
                return;
            }
        } else if (this.cursor !== this.head) {
            // middle case
            this.itemCount = int16(this.itemCount - 1);
            const next = (this.cursor as CListNode).getNext();
            ((this.cursor as CListNode).getPrev() as CListNode).setNext(next);
            const prev = (this.cursor as CListNode).getPrev();
            ((this.cursor as CListNode).getNext() as CListNode).setPrev(prev);
            const oldNode = this.cursor;
            const newCursor = (oldNode as CListNode).getPrev();
            this.cursor = newCursor;
            if (oldNode === 0) {
                return;
            }
            oldNode.destroy(1);
            return;
        } else {
            // head case
            this.head = (this.cursor as CListNode).getNext();
            this.itemCount = int16(this.itemCount - 1);
            const oldHead = this.cursor;
            if (oldHead !== 0) {
                oldHead.destroy(1);
            }
            if (this.itemCount !== 0) {
                (this.head as CListNode).setPrev(0);
                const newCursor = this.head;
                this.cursor = newCursor;
                return;
            }
        }
        // zero head, tail, cursor
        this.head = 0;
        this.tail = 0;
        this.cursor = 0;
    }

    // Original: sub_436cd0 at 0x436cd0
    /**
     * Returns the list item count sign-extended from 16 bits.
     *
     * Same body as countPendingPackets (lobby.ts). Called on the CList at the start of the server list. One of three
     * separate copies of getCount plus sign extension in the original (getCountSigned, countItems, getSignedCount:
     * server, ticker and lobby lists).
     */
    getCountSigned() {
        return int16(this.getCount());
    }

    // Original: sub_45c443 at 0x45c443
    /**
     * Appends item at the tail (LIST_INSERT.BACK).
     *
     * Called on the CList at the start of a CTickerTextList.
     */
    appendItem(item: T) {
        this.insertItem(LIST_INSERT.BACK, item);
    }

    // Original: sub_45c5e0 at 0x45c5e0
    /**
     * Returns the list item count as a sign-extended int.
     *
     * Called on the CList at the start of a CTickerTextList. A separate copy of getCount plus sign extension in the
     * original (see getCountSigned).
     */
    countItems() {
        const count = this.getCount();
        return int16(count);
    }

    // Original: sub_45f8b8 at 0x45f8b8
    /** Repeatedly unlinks the head node and deletes its item until the list is empty. */
    deleteAllItems() {
        let first = this.moveFirst();
        if (first !== 0) {
            do {
                this.removeCurrent();
                first.destroy(1);
                first = this.moveFirst();
            } while (first !== 0);
        }
        return first;
    }

    // Original: sub_419040 at 0x419040
    /**
     * Returns the list's item count sign-extended from 16 bits.
     *
     * Called on the CList at the start of a CGameSetupPlayerList. A separate copy of getCount plus sign extension in
     * the original (see getCountSigned).
     */
    getSignedCount() {
        const count = this.getCount();
        return int16(count);
    }
}

