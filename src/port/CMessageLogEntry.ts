// CMessageLogEntry — vtable 0x48d48c, size 0x114, base CRefItem.
// List item of the CApp-owned message lists managed by sub_43c505..sub_43c6e0 (CRefItem tag 1).
// Fields: text (+0x8) = char[0x100] (Int8Array), creationTick (+0x108) = GetTickCount at
// construction, location (+0x10c) = int32 written as two words by the ctor (setLo16/setHi16, overlap group
// +0x10c..+0x10f), messageKind (+0x110) = int32.
// <imports>
import { highInt16, int16, setHi16, setLo16 } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, strcpy } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// vtable 0x48d48c
export class CMessageLogEntry extends CRefItem {
    // Original: sub_43c740 at 0x43c740
    // Deleting dtor (vtable 0x48d48c slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: number) {
            setClass(this, CMessageLogEntry);
            this.destructRefItem();                                      // CRefItem dtor
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_43c790 at 0x43c790
    // __thiscall (ecx = this), plain ret. Returns dword +0x110.
    /** Returns the message kind/category (+0x110) used to pick its color. */
    getMessageKind() {
        return this.messageKind;
    }

    // Original: sub_43c7b0 at 0x43c7b0
    // __thiscall (ecx = this), plain ret. Returns &this+8 = the embedded char[0x100] (text (+0x8) byte array, §12b:
    // a pointer to the start of the array is the array itself).
    /** Returns the message text buffer (+0x8). */
    getMessageText() {
        return this.text;
    }

    // Original: sub_43c7d0 at 0x43c7d0
    // __thiscall (ecx = this), plain ret. Returns dword +0x108 (tick count stored by the ctor).
    /** Returns the GetTickCount value recorded when the message was created (+0x108). */
    getCreationTick() {
        return this.creationTick;
    }

    // Original: sub_43c4b0 at 0x43c4b0
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = source string (char*), s1 = packed dword
    // (low word → word +0x10c, high word → word +0x10e; _abi.json packed_slots [1]), s2 = int32 → +0x110.
    // Returns this.
    /** Constructor (CMessageLogEntry). */
    initMessageLogEntry(srcText: any, packedLoc: number, kind: number): any {
        this.initRefItem(1);                                       // CRefItem ctor, tag 1
        setClass(this, CMessageLogEntry);
        // strcpy; cleaned @0x43c4fb
        // UNVERIFIED: original can overflow text (+0x8) (char[0x100]) here (unbounded strcpy)
        strcpy(this.text, srcText);
        this.location = setLo16(this.location, int16(packedLoc));
        this.location = setHi16(this.location, highInt16(packedLoc));
        this.messageKind = kind | 0;
        this.creationTick = readTickCount() | 0;
        return this;
    }
}

