// Reference-counted list item with a 16-bit tag; base of many list-held records.
// Original: vtable 0x477800, size 8.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { int16 } from "../runtime/mem.ts";
import { setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x477800
export class CRefItem {
    declare tag: number;        // int16
    declare refCount: number;   // int16
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_417590 at 0x417590
    // Shared by 26 vtables.
    /** Return the key used for ordered list insertion (always 0) */
    getSortKey() {
        return 0;
    }

    // Original: sub_417730 at 0x417730
    /** Scalar deleting destructor; frees memory when flags bit 0 set */
    destroy(flags: any) {
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_417710 at 0x417710
    /** Non-deleting destructor: resets vtable to CRefItem and clears the tag. */
    destructRefItem(): any {
        setClass(this, CRefItem);
        this.tag = 0;
        return this;
    }

    // Original: sub_41f7a0 at 0x41f7a0
    /** Increments the reference count (+0x6). */
    addRef() {
        this.refCount = ((this.refCount + 1) << 16) >> 16;
        return this;
    }

    // Original: sub_41f7f0 at 0x41f7f0
    // Nothing frees the object at 0.
    /** Decrements the reference count (+0x6) without freeing. */
    release() {
        this.refCount = ((this.refCount - 1) << 16) >> 16;
        return this;
    }

    // Original: sub_4176c0 at 0x4176c0
    // Only the low 16 bits of the tag are used.
    /** Constructor (CRefItem). */
    initRefItem(tagValue: number): any {
        setClass(this, CRefItem);
        this.tag = int16(tagValue);
        this.refCount = 0;
        return this;
    }

}

