// Reference-counted list item with a 16-bit tag; base of many list-held records.
// Original: vtable 0x477800, size 0x8 (root; fields end at +0x7).
// <imports>
import { int16 } from "../runtime/mem.ts";
import { setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
// </imports>

// vtable 0x477800
export class CRefItem {
    tag = 0;        // +0x04 int16
    refCount = 0;   // +0x06 int16

    // Original: sub_4176c0 at 0x4176c0
    /**
     * Constructor (CRefItem).
     *
     * Only the low 16 bits of the tag are used.
     */
    initRefItem(tagValue: number): this {
        setClass(this, CRefItem);
        this.tag = int16(tagValue);
        this.refCount = 0;
        return this;
    }

    // Original: sub_417730 at 0x417730
    /** Scalar deleting destructor (CRefItem): frees memory when flags bit 0 set. */
    destroy(flags: number) {
        this.destructRefItem();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_417710 at 0x417710
    /** Destructor (CRefItem): resets vtable to CRefItem and clears the tag; does not free the object. */
    destructRefItem(): this {
        setClass(this, CRefItem);
        this.tag = 0;
        return this;
    }

    // Original: sub_417590 at 0x417590
    /**
     * Returns the key used for ordered list insertion (always 0).
     *
     * Shared by 26 vtables.
     */
    getSortKey() {
        return 0;
    }

    // Original: sub_41f7a0 at 0x41f7a0
    /** Increments the reference count. */
    addRef() {
        this.refCount = int16(this.refCount + 1);
    }

    // Original: sub_41f7f0 at 0x41f7f0
    /**
     * Decrements the reference count without freeing.
     *
     * Nothing frees the object at 0.
     */
    release() {
        this.refCount = int16(this.refCount - 1);
    }

}

