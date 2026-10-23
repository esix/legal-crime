// A server packet waiting to be (re)sent: the owned CDatagram, the tick of its last send and the send count.
// Extends CRefItem (tag 1). The destructor deletes the packet.
// Original: vtable 0x48e7f4, size 0x14.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48e7f4
export class CPendingServerPacket extends CRefItem {
    // Original: sub_4614c0 at 0x4614c0
    // Deleting destructor.
    destroy(flags: any) {
            this.destructPendingServerPacket();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_461030 at 0x461030
    // Returns this.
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
    // Deletes the packet, then runs the CRefItem destructor and returns its result.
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
