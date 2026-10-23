// List of CCollectorRecord entries kept by each city block (wraps an embedded CList in items). It has no
// constructor of its own; the block constructor builds it inline.
// Original: vtable 0x47ca98, size 0x14.
// <imports>
import { initLayout } from "../runtime/layouts.js";
// </imports>
import type { CCollectorRecord } from "./classes.ts";

export class CCollectorList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_41f8b0 at 0x41f8b0
    // The second argument is never read.
    /** Move cursor by CList op (3 current, 4 first, 5 next); return item or 0 */
    seek(op: number, unused: number) {
        return this.items.navigate(op);
    }

    // Original: sub_41f8d0 at 0x41f8d0
    /** Insert item into the embedded list with the given mode */
    insert(mode: number, item: CCollectorRecord) {
        return this.items.insertItem(mode, item);
    }

    // Original: sub_41f8f0 at 0x41f8f0
    /** Unlink and delete the list node at the cursor */
    removeCurrent() {
        // UNVERIFIED: on an empty list the original returns a stale value (undefined here); that propagates.
        return this.items.removeCurrent();
    }

    // Original: sub_41f906 at 0x41f906
    /** Return 1 if any element's 16-bit object id equals objectId, else 0 */
    containsObjectId(objectId: number) {
        const key = objectId & 0xffff;
        let item = this.seek(4, 0);
        if (item === 0) {
            return 0;
        }
        for (;;) {
            if ((item.ownerId & 0xffff) === key) {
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
