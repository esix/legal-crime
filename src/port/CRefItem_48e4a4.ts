// CRefItem_48e4a4 — vtable 0x48e4a4, size 0x14, base CRefItem.
// CRefItem tag 1. Fields: lastSendTick (+0x8) = timestamp (init -5000), packet (+0xc) = owned
// object (deleted by the dtor), ackId (+0x10) = int32 compared by sub_45f315.
// <imports>
import { G } from "../runtime/globals.js";
import { localRef } from "../runtime/mem.js";
import { CBuffer256, CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { copyPacketPeerAddress } from "./free_41bf1c.js";
// </imports>

// vtable 0x48e4a4
export class CRefItem_48e4a4 extends CRefItem {
    // Original: sub_45f570 at 0x45f570
    // Deleting dtor (vtable 0x48e4a4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            this.destructRefItem48e4a4();
            if ((flags & 0x1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f2c0 at 0x45f2c0
    // Ctor. __thiscall (ecx = this), 2 stack slots (ret 0x8): s0 → +0xc, s1 → +0x10. Returns this.
    /** Constructor (CRefItem_48e4a4). */
    initRefItem48e4a4(pkt: any, id: any): any {
        this.initRefItem(0x1);                               // CRefItem tag 1
        setClass(this, CRefItem_48e4a4);
        this.lastSendTick = 0xffffec78 | 0;
        this.packet = pkt;
        this.ackId = id | 0;
        return this;
    }

    // Original: sub_45f2f0 at 0x45f2f0
    // Dtor (non-deleting). __thiscall (ecx = this), plain ret. Deletes the object at +0xc, then the CRefItem base dtor.
    // Returns the base dtor's eax.
    /** Destructor (CRefItem_48e4a4); does not free the object. */
    destructRefItem48e4a4(): any {
        setClass(this, CRefItem_48e4a4);
        const pkt = this.packet;
        if (pkt !== 0) {
            pkt.destroy(0x1);
        }
        return this.destructRefItem();
    }

    // Original: sub_45f315 at 0x45f315
    // __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256 packet. Returns 1 if the packet is a type-0x40
    // record (sub_43f770) whose dword equals +0x10, else 0.
    /** Returns 1 if the packet is a type-0x40 record whose id equals this item's id. */
    matchesAckPacket(packet: any): any {
        // [ebp-0x4]: int32 out-param; only read below after sub_43f770 returned nonzero (it is then written)
        const ackRef = localRef(0);
        if (packet.readMsg40(ackRef) !== 0) {
            if (this.ackId === ackRef.get()) {
                return 0x1;
            }
        }
        return 0;
    }

    // Original: sub_45f350 at 0x45f350
    // __thiscall (ecx = this), plain ret. When more than 5000 ms (0x1388) have passed since +0x8, builds a CBuffer256 copy
    // of the packet at +0xc (payload and 16-byte address block) and hands it to the communication object returned by
    // sub_419160(app); on success +0x8 = current time.
    /** Resends a copy of the stored packet when 5000 ms have passed since the last send. */
    resendIfDue(): any {
        // [ebp-0x14..ebp-0x5]: 16-byte local copied from/to CBuffer256 +0x10c (sub_41f0b0 / sub_4191e0, memcpy 0x10).
        // Held as bytes because both copies are byte copies of the CBuffer256 Int8Array(16) field.
        const peerAddr = new Int8Array(0x10);
        const commList = G.data_477994.getListCommunication();
        let rc: any = readTickCount();
        const dueTick = (this.lastSendTick + 0x1388) | 0;
        if ((rc | 0) <= dueTick) {
            return rc;
        }
        let outMsg: any = new CBuffer256().initBuffer256();
        if (outMsg === 0) {
            return outMsg;
        }

        // var_4 = &this->packet (+0xc)
        const r_d0 = this.packet.getPayloadLength();
        const r_f0 = this.packet.getPayloadBytes();
        outMsg.loadRawPayload(r_f0, r_d0);
        copyPacketPeerAddress(this.packet, peerAddr);
        outMsg.setPeerAddress(peerAddr);
        rc = commList.queueOutgoingMessage(outMsg);
        if (rc === 0) {
            if (outMsg !== 0) {
                rc = outMsg.destroy(0x1);
            }
            return rc;
        }
        rc = readTickCount();
        this.lastSendTick = rc | 0;
        return rc;
    }
}
