// A list of object pointers with a cursor: items is an embedded CList whose elements are CObjectRef
// wrappers around the stored objects. Only ever embedded in another object (e.g. the world's 16
// category lists).
// Original: vtable 0x475910, size 0x14.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { CObjectRef, setClass } from "./classes.ts";
import { crtOperatorDelete, strcmp } from "./crt.js";
// </imports>
import type { CGameObject, CList, CMapObject, CPlayer, CVictoryCondition } from "./classes.ts";

export class CObList {
    declare items: CList<CObjectRef>;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4169b0 at 0x4169b0
    // unused is never read.
    /** Move cursor by CList op (3 current, 4 first, 5 next); return wrapped pointer or 0 */
    // Returns any: callers use the result as whichever map object class the list holds.
    seek(op: number, unused: number): any {
        const node = this.items.navigate(op);
        if (!node) {
            return 0;
        }
        return node.getWrappedObject();
    }

    // Original: sub_4169e4 at 0x4169e4
    // Returns the CList insertItem result.
    /** Wrap pointer in a new list element and insert it with the given mode */
    insert(mode: number, item: CGameObject | CVictoryCondition) {
        let refItem = new CObjectRef().initObjectRef(item);
        return this.items.insertItem(mode, refItem);
    }

    // Original: sub_416a20 at 0x416a20
    // The count is a 16-bit value.
    /** Remove every element equal to item; return removed count */
    removeAll(item: CMapObject) {
        let removedCount = 0;
        let entry = this.seek(4, removedCount);
        if (entry) {
            do {
                if (entry === item) {
                    this.removeCurrent();
                    removedCount = (removedCount + 1) & 0xffff;   // 16-bit counter
                }
                entry = this.seek(5, 0);
            } while (entry);
        }
        return removedCount;
    }

    // Original: sub_416a62 at 0x416a62
    // Returns the result of the last call made (CList removeCurrent, or the wrapper's deleting destructor).
    /** Unlink the cursor element and delete its wrapper */
    removeCurrent() {
        const list = this.items;
        const current = list.getCurrentItem();
        let result: any = list.removeCurrent();
        // UNVERIFIED: if the list is empty, the original CList removeCurrent returns without setting a result,
        // so the original returns 0 (the navigate result) where the port returns undefined.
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
    containsNamedObjectOfOwner(name_: string | 0, owner: CPlayer | 0) {
        let found = 0;
        let entry = this.seek(4, found);
        while (entry) {
            const entryOwner = entry.getOwner();
            if (entryOwner === owner) {
                const name = entry.getDisplayName();
                if (strcmp(name_, name) === 0) {
                    found = 1;
                }
            }
            entry = this.seek(5, 0);
        }
        return found;
    }

    // Original: sub_414bc0 at 0x414bc0
    // Returns this.
    /** Constructor (CObList). */
    initObList(): any {
        this.items.initList();         // CList init
        setClass(this, CObList);
        return this;
    }

    // Original: sub_43af56 at 0x43af56
    // A free function in the original, called on one of the world's category lists.
    /** Returns 1 if any list element's type name equals typeName, else 0. */
    containsTypeName(typeName: any) {
        let found = 0;
        let entry = this.seek(4, found);
        while (entry) {
            const entryTypeName = entry.getTypeName();
            if (strcmp(typeName, entryTypeName) === 0) {
                found = 1;
            }
            entry = this.seek(5, 0);
        }
        return found;
    }

}
