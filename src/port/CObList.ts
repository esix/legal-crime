// A list of object pointers with a cursor: items is an embedded CList whose elements are CObjectRef
// wrappers around the stored objects. Only ever embedded in another object (e.g. the world's 16
// category lists).
// T is the element type: CObList<CPlayer> holds only players. The default any is for lists whose contents are not
// typed yet.
// Original: vtable 0x475910, size 0x14.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { CObjectRef, setClass } from "./classes.ts";
import { crtOperatorDelete, strcmp } from "./crt.ts";
import { LIST_OP } from "./ids.ts";
// </imports>
import type { CGameObject, CList, CMapObject, CPlayer, CVictoryCondition } from "./classes.ts";

// T is the item class. It defaults to any for the lists declared without one (the game screen's selection and unit
// group lists): their ~100 uses in gameScreen/* read members of the subclasses without a cast.
export class CObList<T extends CGameObject | CVictoryCondition = any> {
    declare items: CList<CObjectRef>;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4169b0 at 0x4169b0
    // unused is never read.
    /** Move cursor by a LIST_OP (3 current, 4 first, 5 next, ...); return wrapped pointer or 0 */
    seek(op: number, unused: number): T | 0 {
        const node = this.items.navigate(op);
        if (!node) {
            return 0;
        }
        return node.getWrappedObject() as T;
    }

    // Original: sub_4169e4 at 0x4169e4
    // Returns the CList insertItem result.
    /** Wrap pointer in a new list element and insert it with the given LIST_INSERT mode */
    insert(mode: number, item: T) {
        const refItem = new CObjectRef().initObjectRef(item);
        return this.items.insertItem(mode, refItem);
    }

    // Original: sub_416a20 at 0x416a20
    // The count is a 16-bit value.
    /** Remove every element equal to item; return removed count */
    removeAll(item: T) {
        let removedCount = 0;
        let entry = this.seek(LIST_OP.FIRST, 0);
        if (entry) {
            do {
                if (entry === item) {
                    this.removeCurrent();
                    removedCount = (removedCount + 1) & 0xffff;   // 16-bit counter
                }
                entry = this.seek(LIST_OP.NEXT, 0);
            } while (entry);
        }
        return removedCount;
    }

    // Original: sub_416a62 at 0x416a62
    // Returns the result of the last call made (CList removeCurrent, or the wrapper's deleting destructor); no caller
    // reads it.
    /** Unlink the cursor element and delete its wrapper */
    removeCurrent() {
        const list = this.items;
        const current = list.getCurrentItem();
        // If the list is empty, CList.removeCurrent returns without setting a result (undefined here), so the original
        // still holds the cursor lookup's result (0): modelled by listEmpty. CCoarseSchedulerBucket, CSchedulerBucket
        // and CObList do the same.
        const listEmpty = list.itemCount === 0;
        let result: any = list.removeCurrent();   // any: removeCurrent's result, the cursor item or the destructor's result
        if (listEmpty) result = current;
        if (current) {
            result = current.destroy(1);
        }
        return result;                         // result of the last call
    }

    // Original: sub_414c40 at 0x414c40
    /** Deleting destructor: frees the embedded list and deletes this if flags bit 0 set. */
    destroyList(flags: number) {
        setClass(this, CObList);
        this.items.destroyList();     // CList destroy
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_43afa5 at 0x43afa5
    // A free function in the original, called on one of the world's category lists. owner may be 0.
    /** Returns 1 if any element has the given owner and display name, else 0. */
    containsNamedObjectOfOwner(this: CObList<CMapObject>, name: string | 0, owner: CPlayer | 0) {
        let found = 0;
        let entry = this.seek(LIST_OP.FIRST, 0);
        while (entry) {
            const entryOwner = entry.getOwner();
            if (entryOwner === owner) {
                const entryName = entry.getDisplayName();
                if (strcmp(name, entryName) === 0) {
                    found = 1;
                }
            }
            entry = this.seek(LIST_OP.NEXT, 0);
        }
        return found;
    }

    // Original: sub_414bc0 at 0x414bc0
    /** Constructor (CObList). */
    initObList(): this {
        this.items.initList();         // CList init
        setClass(this, CObList);
        return this;
    }

    // Original: sub_43af56 at 0x43af56
    // A free function in the original, called on one of the world's category lists.
    /** Returns 1 if any list element's type name equals typeName, else 0. */
    containsTypeName(this: CObList<CGameObject>, typeName: string | 0) {
        let found = 0;
        let entry = this.seek(LIST_OP.FIRST, 0);
        while (entry) {
            const entryTypeName = entry.getTypeName();
            if (strcmp(typeName, entryTypeName) === 0) {
                found = 1;
            }
            entry = this.seek(LIST_OP.NEXT, 0);
        }
        return found;
    }

}
