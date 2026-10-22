// CRefItem_48e7f4 — vtable 0x48e7f4, size 0x14, base CRefItem.
// CRefItem tag 1. Fields: lastSendTick (+0x8) = int32 (init -5000), packet (+0xc) = owned
// CBuffer256 packet (deleted by the dtor), sendCount (+0x10) = int32 (init 0).
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48e7f4
export class CRefItem_48e7f4 extends CRefItem {
    // Original: sub_4614c0 at 0x4614c0
    // Deleting dtor (vtable 0x48e7f4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            this.destructRefItem48e7f4();
            if ((flags & 0x1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_461030 at 0x461030
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 → +0xc. Returns this.
    /** Constructor (CRefItem_48e7f4). */
    initRefItem48e7f4(pkt: any): any {
        this.initRefItem(0x1);                               // CRefItem tag 1
        setClass(this, CRefItem_48e7f4);
        this.lastSendTick = 0xffffec78 | 0;
        this.packet = pkt;
        this.sendCount = 0;
        return this;
    }

    // Original: sub_461060 at 0x461060
    // Dtor (non-deleting). __thiscall (ecx = this), plain ret. Deletes the object at +0xc, then the CRefItem base dtor.
    // Returns the base dtor's eax.
    /** Destructor (CRefItem_48e7f4); does not free the object. */
    destructRefItem48e7f4(): any {
        setClass(this, CRefItem_48e7f4);
        const pkt = this.packet;
        if (pkt !== 0) {
            pkt.destroy(0x1);
        }
        return this.destructRefItem();
    }
}
