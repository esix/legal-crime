// CPendingServerPacket — vtable 0x48e7f4, size 0x14, base CRefItem.
// CRefItem tag 1. Fields: lastSendTick (+0x8) = int32 (init -5000), packet (+0xc) = owned
// CDatagram packet (deleted by the dtor), sendCount (+0x10) = int32 (init 0).
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48e7f4
export class CPendingServerPacket extends CRefItem {
    // Original: sub_4614c0 at 0x4614c0
    // Deleting dtor (vtable 0x48e7f4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any) {
            this.destructPendingServerPacket();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_461030 at 0x461030
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 → +0xc. Returns this.
    /** Constructor (CPendingServerPacket). */
    initPendingServerPacket(pkt: any): any {
        this.initRefItem(1);                               // CRefItem tag 1
        setClass(this, CPendingServerPacket);
        this.lastSendTick = 0xffffec78 | 0;
        this.packet = pkt;
        this.sendCount = 0;
        return this;
    }

    // Original: sub_461060 at 0x461060
    // Dtor (non-deleting). __thiscall (ecx = this), plain ret. Deletes the object at +0xc, then the CRefItem base dtor.
    // Returns the base dtor's eax.
    /** Destructor (CPendingServerPacket); does not free the object. */
    destructPendingServerPacket(): any {
        setClass(this, CPendingServerPacket);
        const pkt = this.packet;
        if (pkt !== 0) {
            pkt.destroy(1);
        }
        return this.destructRefItem();
    }
}
