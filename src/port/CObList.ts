// CObList — vtable 0x475910, size 0x14 (docs/specs/structs/WorldScheduler.md §F).
// items (+0x4) = embedded CList (nested object, §I). Elements are CRefItem_4777f8 wrappers (new 0xc)
// whose field_0x8 holds the user pointer. Only ever embedded (e.g. CWorld+0x1a ×16).
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { CRefItem_4777f8, setClass } from "./classes.ts";
import { crtOperatorDelete, strcmp } from "./crt.js";
// </imports>
import type { CMapObject, CPlayer } from "./classes.ts";

// vtable 0x475910
export class CObList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4169b0 at 0x4169b0
    // Slot +0x00. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read (callers push it, e.g. 0x416a2a push edi(0)). Returns the wrapped pointer (wrapper+8) or 0.
    /** Move cursor by CList op (3 current, 4 first, 5 next); return wrapped pointer or 0 */
    seek(op: number, unused: number) {
        const node = this.items.navigate(op);
        if (!node) {
            return 0;
        }
        return node.getWrappedObject();
    }

    // Original: sub_4169e4 at 0x4169e4
    // Slot +0x04. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = insert mode, s1 = pointer to wrap.
    // Returns the sub_41f3e0 result.
    /** Wrap pointer in a new list element and insert it with the given mode */
    insert(mode: number, item: any) {
        let refItem = new CRefItem_4777f8().initRefItem4777f8(item);  // ctor sub_417650 = CRefItem_4777f8
        return this.items.insertItem(mode, refItem);
    }

    // Original: sub_416a20 at 0x416a20
    // Slot +0x08. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = pointer to remove.
    // Iterates with slot +0 and removes every match with slot +0xc. Returns the count (16-bit counter di,
    // edi zeroed at 0x416a28, so the upper half of eax is 0).
    /** Remove every element equal to item; return removed count */
    removeAll(item: CMapObject) {
        let removedCount = 0;
        let entry = this.seek(4, removedCount);
        if (entry) {
            do {
                if (entry === item) {
                    this.removeCurrent();
                    removedCount = (removedCount + 1) & 0xffff;   // 16-bit; upper half of edi stays 0
                }
                entry = this.seek(5, 0);
            } while (entry);
        }
        return removedCount;
    }

    // Original: sub_416a62 at 0x416a62
    // Slot +0x0c. __thiscall (ecx = this), plain ret. Removes the cursor node and deletes its wrapper.
    // Returns eax as left by the last call (sub_41f670, or the wrapper's deleting dtor).
    /** Unlink the cursor element and delete its wrapper */
    removeCurrent() {
        const list = this.items;
        const current = list.navigate(3);
        let result = list.removeCurrent();
        // UNVERIFIED: if the CList is empty (word +0xc == 0) sub_41f670 never writes eax (0x41f679..0x41f67e -> 0x41f6f5;
        // JS: undefined); the original's eax is then still the sub_41f3c2 result (= ebx, 0x416a7c), so when ebx == 0 the
        // original returns 0 where the port returns undefined (§7a "none" representation). Callers using this result must be marked.
        if (current) {
            result = current.destroy(1);
        }
        return result;                         // eax from the last call
    }

    // Original: sub_414c40 at 0x414c40
    // Deleting dtor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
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
    // cdecl (plain ret): s0 = CObList* (CWorld+0x1a+k*0x14, from sub_43aef0), s1 = name (char*), s2 = value.
    // Iterates the list (slot 0 with mode 4 = first, 5 = next) and returns 1 if any element has slot +0x78 == s2
    // and slot +0x1c name equal to s1 (strcmp), else 0.
    /** Returns 1 if any element has the given owner and display name, else 0. */
    containsNamedObjectOfOwner(name_: number, owner: CPlayer | 0) {
        let found = 0;
        let entry = this.seek(4, found);
        while (entry) {
            const entryOwner = entry.getOwner();
            // owner pointer compare (§4: pointer equality is ===;
            // s2 is the owner object passed to sub_43b000 by sub_42a150 @0x42a276 / sub_420c90 @0x420cd1, or 0)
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
    // Ctor (fastcall, ecx = this), plain ret. Returns this.
    /** Constructor (CObList). */
    initObList(): any {
        this.items.initList();         // CList init
        setClass(this, CObList);
        return this;
    }

    // Original: sub_43af56 at 0x43af56
    // cdecl (plain ret): s0 = CObList* (CWorld+0x1a+k*0x14, from sub_43aef0 @0x43b16a), s1 = name (char*).
    // Iterates the list (slot 0 with mode 4 = first, 5 = next) and returns 1 if any element's slot +0x18 name
    // equals s1 (strcmp), else 0.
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



    vt8(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved

}
