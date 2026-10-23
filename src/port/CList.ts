// CList — 16-byte embedded struct, no vtable (docs/specs/structs/WorldScheduler.md §I; _layouts.json "CList").
// Fields: head (+0x0) head (CListNode), tail (+0x4) tail, cursor (+0x8) cursor, itemCount (+0xc) int16 count.
// Op dispatch table 0x478f30 (11 dwords, reko Capone_CRT_XIA_0000.asm l.1507-1509):
//   0, 0, 0, 0x41f300, 0x41f320, 0x41f340, 0x41f391, 0, 0x41f370, 0, 0.
// Insert jump table 0x478f5c (reko l.1510-1514): 0x41f446, 0x41f49b, 0x41f4f9, 0x41f55b, 0x41f46f.
// <imports>
import { callAddr } from "../runtime/fnreg.js";
import { ro_u32 } from "../runtime/image.js";
import { initLayout } from "../runtime/layouts.js";
import { int16, ule } from "../runtime/mem.js";
import { CListNode } from "./classes.ts";
import { strcmp } from "./crt.js";
// </imports>

// CList has no vtable; its member functions are methods of this class (create one with new CList()).
export class CList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_414d80 at 0x414d80
    // Count getter. __thiscall (ecx = this), plain ret.
    /** Returns the 16-bit node count. */
    getCount() {
        // Only ax is written: the upper 16 bits of eax are the high half of the `this` pointer.
        // UNVERIFIED: upper 16 bits of eax not representable; the observed callers use only ax
        // (cwde / cmp ax / test ax / mov word), so the int16 count is returned.
        return this.itemCount;
    }

    // Original: sub_41f2b0 at 0x41f2b0
    // CList init. __fastcall (ecx = this), plain ret. Returns this.
    /** Ctor: clears head, tail, cursor and count; returns this. */
    initList(): any {
        this.head = 0;
        this.tail = 0;
        this.cursor = 0;
        this.itemCount = 0;
        return this;
    }

    // Original: sub_41f2c7 at 0x41f2c7
    // CList destroy: walk from head, unlink and delete each node. __fastcall (ecx = this), plain ret.
    /** Unlinks and deletes every node starting from the head. */
    destroyList() {
        let node = this.head;
        if (node !== 0) {
            do {
                const next = node.getNext();
                this.head = next;
                if (next !== 0) {
                    next.setPrev(0);
                }
                if (node !== 0) {
                    node.destroy(1);
                }
                node = this.head;
            } while (node !== 0);
        }
        return;                             // eax not set: original returns caller's stale eax
    }

    // Original: sub_41f300 at 0x41f300
    // Table 0x478f30 op 3: item at cursor. cdecl, s0 = list.
    /** Returns the item at the cursor, or 0 if the list is empty. */
    getCurrentItem() {
        if (this.itemCount === 0) {
            return 0;
        }
        return this.cursor.getItem();
    }

    // Original: sub_41f320 at 0x41f320
    // Table 0x478f30 op 4: cursor = head; item. cdecl, s0 = list.
    /** Moves the cursor to the head and returns its item, or 0 if empty. */
    moveFirst() {
        if (this.itemCount === 0) {
            return 0;
        }
        this.cursor = this.head;
        return this.head.getItem();
    }

    // Original: sub_41f340 at 0x41f340
    // Table 0x478f30 op 5: cursor = cursor.next; item, or 0 at the end (cursor unchanged). cdecl, s0 = list.
    /** Advances the cursor and returns its item, or 0 at the end (cursor unchanged). */
    moveNext() {
        if (this.itemCount !== 0) {
            const node = this.cursor.getNext();
            if (node !== 0) {
                this.cursor = node;       // sub_41f850 does not modify edx
                return node.getItem();
            }
        }
        return 0;
    }

    // Original: sub_41f370 at 0x41f370
    // Table 0x478f30 op 8: cursor = tail; item. cdecl, s0 = list.
    /** Moves the cursor to the tail and returns its item, or 0 if empty. */
    moveLast() {
        if (this.itemCount === 0) {
            return 0;
        }
        this.cursor = this.tail;
        return this.tail.getItem();
    }

    // Original: sub_41f391 at 0x41f391
    // Table 0x478f30 op 6: cursor = cursor.prev; item, or 0 at the start (cursor unchanged). cdecl, s0 = list.
    /** Steps the cursor back and returns its item, or 0 at the start (cursor unchanged). */
    movePrev() {
        if (this.itemCount !== 0) {
            const node = this.cursor.getPrev();
            if (node !== 0) {
                this.cursor = node;
                return node.getItem();
            }
        }
        return 0;
    }

    // Original: sub_41f3c2 at 0x41f3c2
    // Op dispatch. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = op (callee reads the low word, movzx).
    // No bounds check; a 0 table entry is a call to NULL (callAddr throws for it).
    /** Dispatches a cursor op (3 current, 4 first, 5 next, 6 prev, 8 last) via table 0x478f30. */
    navigate(op: number) {
        // cdecl arg = list
        const opIdx = op & 0xffff;
        return callAddr(ro_u32(0x478f30 + opIdx * 4), this);
    }

    // Original: sub_41f3e0 at 0x41f3e0
    // Insert. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = mode (low word, movzx), s1 = item (CRefItem).
    // Returns 0xa if the node allocation fails, else 1.
    /** Wraps item in a new node and links it (4 front, 5 after, 6 before cursor, 7 sorted, 8 back). */
    insertItem(mode: any, item: any) {
        let cur = item;
        let node: any = new CListNode();
        const key = cur.getSortKey();
        node = node.initListNode(9, cur, key);
        if (node === 0) {
            return 0xa;
        }
        if (this.itemCount === 0) {
            this.head = node;
            this.tail = node;
            this.cursor = node;
            this.itemCount = 1;
            return 1;
        }
        cur = (mode & 0xffff) - 4;
        if (ule(cur, 4)) {
            // jump table read from the image
            switch (ro_u32(0x478f5c + cur * 4)) {
                case 0x41f446: {            // mode 4: push front
                    this.cursor = node;
                    node.setNext(this.head);
                    this.head.setPrev(this.cursor);
                    this.head = this.cursor;
                    break;
                }
                case 0x41f49b: {            // mode 5: insert after cursor
                    node.setNext(this.cursor.getNext());
                    if (this.cursor.getNext() !== 0) {
                        this.cursor.getNext().setPrev(node);
                    }
                    node.setPrev(this.cursor);
                    this.cursor.setNext(node);
                    if (this.cursor === this.tail) {
                        this.tail = node;
                    }
                    this.cursor = node;
                    break;
                }
                case 0x41f4f9: {            // mode 6: insert before cursor
                    node.setPrev(this.cursor.getPrev());
                    if (this.cursor.getPrev() !== 0) {
                        this.cursor.getPrev().setNext(node);
                    }
                    node.setNext(this.cursor);
                    this.cursor.setPrev(node);
                    if (this.cursor === this.head) {
                        this.head = node;
                    }
                    this.cursor = node;
                    break;
                }
                case 0x41f55b: {            // mode 7: ordered insert (WorldScheduler.md §I: no caller passes mode 7)
                    this.cursor = node;
                    cur = this.head;
                    if (cur !== 0) {
                        const k1 = node.getSortKey();
                        const k0 = cur.getSortKey();
                        // UNVERIFIED: the keys (vt[4] results, 0 for every CRefItem vtable here) are passed to strcmp
                        // as char*; strcmp(0, 0) reads address 0 in the original. Ported literally.
                        if (strcmp(k0, k1) < 0) {
                            let r;
                            do {
                                cur = cur.getNext();
                                if (cur === 0) {
                                    break;
                                }
                                const c = this.cursor;
                                const k3 = c.getSortKey();
                                const k2 = cur.getSortKey();
                                r = strcmp(k2, k3);
                            } while (r < 0);
                        }
                    }
                    if (cur === 0) {
                        this.tail.setNext(this.cursor);
                        this.cursor.setPrev(this.tail);
                        this.cursor.setNext(0);
                        this.tail = this.cursor;
                        break;
                    }
                    this.cursor.setNext(cur);
                    if (cur.getPrev() !== 0) {
                        // call sub_41f890 (ecx still ebx: the callees
                        // do not modify ecx); mov ecx, eax; call sub_41f830 (setNext)
                        cur.getPrev().setNext(this.cursor);
                        this.cursor.setPrev(cur.getPrev());
                    } else {
                        this.cursor.setPrev(0);
                        this.head = this.cursor;
                    }
                    cur.setPrev(this.cursor);
                    break;
                }
                case 0x41f46f: {            // mode 8: push back
                    this.cursor = node;
                    node.setPrev(this.tail);
                    this.tail.setNext(this.cursor);
                    this.tail = this.cursor;
                    break;
                }
                default:
                    throw new Error('sub_41f3e0: unexpected jump target in table 0x478f5c');
            }
        }
        // Quirk (WorldScheduler.md §I): a mode outside 4..8 skips linking but still increments count.
        this.itemCount = ((this.itemCount + 1) << 16) >> 16;
        return 1;
    }

    // Original: sub_41f670 at 0x41f670
    // Remove cursor node and delete it. __fastcall (ecx = this), plain ret.
    /** Unlinks and deletes the cursor node, moving the cursor to a neighbor. */
    removeCurrent() {
        if (this.itemCount === 0) {
            return;                         // eax not set: original returns caller's stale eax
        }
        if (this.cursor === this.tail) {
            // tail case (0x41f6fa)
            this.tail = this.cursor.getPrev();
            this.itemCount = ((this.itemCount - 1) << 16) >> 16;
            const oldTail = this.cursor;
            if (oldTail !== 0) {
                oldTail.destroy(1);
            }
            if (this.itemCount !== 0) {
                this.tail.setNext(0);
                const newCursor = this.tail;
                this.cursor = newCursor;
                return newCursor;
            }
        } else if (this.cursor !== this.head) {
            // middle case (0x41f695)
            this.itemCount = ((this.itemCount - 1) << 16) >> 16;
            const n1 = this.cursor.getNext();
            this.cursor.getPrev().setNext(n1);
            const p2 = this.cursor.getPrev();
            this.cursor.getNext().setPrev(p2);
            const oldNode = this.cursor;
            const newCursor = oldNode.getPrev();
            this.cursor = newCursor;
            if (oldNode === 0) {
                return newCursor;
            }
            return oldNode.destroy(1);
        } else {
            // head case (0x41f746)
            this.head = this.cursor.getNext();
            this.itemCount = ((this.itemCount - 1) << 16) >> 16;
            const oldHead = this.cursor;
            if (oldHead !== 0) {
                oldHead.destroy(1);
            }
            if (this.itemCount !== 0) {
                this.head.setPrev(0);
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
    // Same body as sub_436c90 (ecx = CList; callers 0x4347ca/0x4347da/0x436037 pass [CStartNetScreen+0xe4] = &CApp+0x10810).
    // X5 choice: CList-typed (ecx goes unchanged to sub_414d80). The pointee is a CServerList whose CList sits at +0 and
    // is held as head (+0x0), so every JS caller passes `field_0xe4.head (+0x0)`.
    /** Returns the list item count sign-extended from 16 bits. */
    getCountSigned() {
        return int16(this.getCount());
    }

    // Original: sub_45c443 at 0x45c443
    // __thiscall, 1 stack slot (ret 4). ecx is handed unchanged to the CList routine sub_41f3e0, so it is the CList at
    // CTickerTextList +0 (`head (+0x0)`); the only caller sub_45c4e4 @0x45c552 passes `edi.head (+0x0)`.
    // Appends item s0 (sub_41f3e0 mode 8); if that does not return 1, deletes the item (vt+0(1)).
    /** Appends item at the tail (mode 8); deletes the item if insertion fails. */
    appendOrDeleteItem(item: any) {
      let res = this.insertItem(8, item);
      if ((res & 0xffff) !== 1) {
        if (item !== 0) {
          res = item.destroy(1);
        }
      }
      return res;
    }

    // Original: sub_45c5e0 at 0x45c5e0
    // __fastcall, plain `ret`. ecx goes straight to the CList count getter sub_414d80, so it is the CList at
    // CTickerTextList +0 (decision X5; the only caller sub_45c563 @0x45c574 passes `ebx.head (+0x0)`).
    // Returns the sign-extended word count.
    /** Returns the list item count as a sign-extended int (name-list wrapper). */
    countItems() {
      const count = this.getCount();
      return (count << 16) >> 16;
    }

    // Original: sub_45f8b8 at 0x45f8b8
    // __fastcall (ecx = CList, +0x288 list): unlink and delete every head node. Plain ret.
    /** Repeatedly unlinks the head node and deletes its item until the list is empty. */
    deleteAllItems() {
        let res = this.navigate(4);
        let first = res;
        if (first !== 0) {
            do {
                this.removeCurrent();
                if (first !== 0) {
                    first.destroy(1);
                }
                res = this.navigate(4);
                first = res;
            } while (first !== 0);
        }
        return res;
    }

    // Original: sub_419040 at 0x419040
    // __thiscall (ecx = a CList), plain ret. Returns the sign-extended count.
    // X5 choice: CList-typed. ecx goes unchanged to the CList count getter sub_414d80. Every caller passes the address of a
    // CLobbyPlayerList (CJoinGameScreen+0xfc @0x417cc3; CNewGameScreen+0x480 @0x424a7d/0x424a89/0x424cba/0x424d5a/0x425dc0;
    // sub_41f0e0 result = CNewGameScreen+0x480 @0x41e222), whose CList shares that address, so every JS caller passes
    // `wrapper.field_0x0`.
    /** Returns the list's item count sign-extended from 16 bits. */
    getSignedCount() {
        // CList count getter, ax
        const cnt = this.getCount();
        return (cnt << 16) >> 16;
    }
}

