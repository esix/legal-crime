// CCollectorList — vtable 0x47ca98, size 0x14.
// Embedded at CBlockBase+0x4c; built inline by sub_420b30 (no ctor function). items (+0x4) = embedded
// CList (nested object). Elements are CCollectorRecord records (StaticBuildings.md, list elements note).
// <imports>
import { initLayout } from "../runtime/layouts.js";
// </imports>
import type { CCollectorRecord } from "./classes.ts";

// vtable 0x47ca98
export class CCollectorList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_41f8b0 at 0x41f8b0
    // Slot +0x0 (iterate). __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped
    // but never read. Returns the sub_41f3c2 result (item or 0).
    /** Move cursor by CList op (3 current, 4 first, 5 next); return item or 0 */
    seek(op: number, unused: number) {
        return this.items.navigate(op);
    }

    // Original: sub_41f8d0 at 0x41f8d0
    // Slot +0x4 (insert). __thiscall (ecx = this), 2 stack slots (ret 8): s0 = mode, s1 = item.
    // Returns the sub_41f3e0 result.
    /** Insert item into the embedded list with the given mode */
    insert(mode: number, item: CCollectorRecord) {
        return this.items.insertItem(mode, item);
    }

    // Original: sub_41f8f0 at 0x41f8f0
    // Slot +0x8 (remove cursor item). __thiscall (ecx = this), plain ret. Returns the sub_41f670 eax.
    /** Unlink and delete the list node at the cursor */
    removeCurrent() {
        // UNVERIFIED: sub_41f670 leaves eax unset on its empty-list path (caller's stale eax, JS undefined);
        // that propagates here.
        return this.items.removeCurrent();
    }

    // Original: sub_41f906 at 0x41f906
    // Slot +0xc (contains key). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = key (low word read,
    // mov di, word [ebp+8]). Iterates with own slot 0 (ops 4 = first, 5 = next) and compares
    // the item's word +0x8 with the key (16-bit equality). Returns 1 if found, else 0.
    /** Return 1 if any element's 16-bit object id equals objectId, else 0 */
    containsObjectId(objectId: number) {
        const key = objectId & 0xffff;
        let item = this.seek(4, 0);
        if (item === 0) {
            return 0;
        }
        for (;;) {
            if ((item.field_0x8 & 0xffff) === key) {
                return 1;
            }
            item = this.seek(5, 0);
            if (item === 0) {
                return 0;
            }
        }
    }



    vt8(...args: any[]): any { return (this as any).removeCurrent(...args); }   // call sites not yet resolved

}
