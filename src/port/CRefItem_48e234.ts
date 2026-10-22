// CRefItem_48e234 — vtable 0x48e234, size 0x108 (docs/specs/structs/Network.md §CRefItem_48e234).
// Base CRefItem (tag 0); nameText (+0x8) = embedded char[0x100] (Int8Array(256) per _layouts.json), filled from a
// CBuffer256 record (type 0xb) by sub_43f5f0.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48e234
export class CRefItem_48e234 extends CRefItem {
    // Original: sub_45c590 at 0x45c590
    // Deleting dtor (vtable 0x48e234 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48e234);
            this.destructRefItem();
            if ((flags & 0x1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45c2c0 at 0x45c2c0
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256* (deleted here).
    /** Constructor (CRefItem_48e234). */
    initRefItem48e234(packet: any): any {
        this.initRefItem(0);                 // CRefItem tag 0
        setClass(this, CRefItem_48e234);
        // (&this+0x8 = the char[0x100] array itself, _conventions.md §12b)
        packet.readMsg0bText(this.nameText);
        if (packet !== 0) {
            packet.destroy(0x1);
        }
        return this;
    }

    // Original: sub_45c5c0 at 0x45c5c0
    // Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0x8 (the char[0x100] array itself, §12b).
    /** Returns the embedded name string at +0x8. */
    getName(): any {
        return this.nameText;
    }
}

