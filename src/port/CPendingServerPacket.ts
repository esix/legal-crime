// A server packet waiting to be (re)sent: the owned CDatagram, the tick of its last send and the send count.
// Extends CRefItem (tag 1). The destructor deletes the packet.
// Original: vtable 0x48e7f4, size 0x14.
// <imports>
import { G } from "../runtime/globals.ts";
import { CDatagram, CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
// </imports>

// A pending packet is resent when more than RESEND_AFTER_MS have passed since its last send.
const RESEND_AFTER_MS = 2000;

// vtable 0x48e7f4
export class CPendingServerPacket extends CRefItem {
    declare lastSendTick: number;
    declare packet: CDatagram | 0;
    declare sendCount: number;
    // Original: sub_4614c0 at 0x4614c0
    // Deleting destructor.
    destroy(flags: number) {
            this.destructPendingServerPacket();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_461030 at 0x461030
    // Returns this.
    /** Constructor (CPendingServerPacket). */
    initPendingServerPacket(pkt: CDatagram): this {
        this.initRefItem(1);                               // CRefItem tag 1
        setClass(this, CPendingServerPacket);
        this.lastSendTick = -5000;                         // long ago: the first send is due at once
        this.packet = pkt;
        this.sendCount = 0;
        return this;
    }

    // Original: sub_461060 at 0x461060
    // Deletes the packet, then runs the CRefItem destructor and returns its result.
    /** Destructor (CPendingServerPacket); does not free the object. */
    destructPendingServerPacket(): this {
        setClass(this, CPendingServerPacket);
        const pkt = this.packet;
        if (pkt !== 0) {
            pkt.destroy(1);
        }
        return this.destructRefItem();
    }

    // Original: sub_461085 at 0x461085
    // Reads a dword from the stored packet (+0xc) and from the given packet (record types
    // SERVER_LOGIN..GAME_ANNOUNCE_WITH_HOST); returns 1 if the second read succeeded and both dwords are equal, else 0.
    /** Returns 1 if the packet carries the same sequence dword as this pending packet. */
    matchesPendingPacketSequence(packet: CDatagram) {
        // This would be uninitialised in the original only if the first read failed, which cannot happen: the stored
        // packet is always one of types SERVER_LOGIN..GAME_ANNOUNCE_WITH_HOST with length >= 6. The 0 is never observed.
        const pendingSeq = (this.packet as CDatagram).readServerSequence() ?? 0;
        const packetSeq = packet.readServerSequence();
        if (packetSeq !== null) {
            if (pendingSeq === packetSeq) {
                return 1;
            }
        }
        return 0;
    }

    // Original: sub_4610c8 at 0x4610c8
    // CPendingServerPacket method (+0x8 last send tick, +0xc packet, +0x10 send count). Resends the packet when
    // more than RESEND_AFTER_MS have passed: builds a CDatagram copy and queues it on the app's list communication.
    // (The original returns the result of its last call; the only caller ignores it.)
    // Near-twin of CPendingLobbyMessage.resendIfDue.
    /** Resends a copy of the pending packet if over RESEND_AFTER_MS passed; bumps the send count. */
    resendPendingPacketIfDue(): void {
        const commList = G.app.getListCommunication();
        if (commList === 0) {
            return;
        }
        const now = readTickCount();
        const dueTick = (this.lastSendTick + RESEND_AFTER_MS) | 0;
        if ((now | 0) <= dueTick) {
            return;
        }
        const outMsg = new CDatagram().initDatagram();
        if (outMsg === 0) {
            return;
        }
        const payloadLength = (this.packet as CDatagram).getPayloadLength();
        const payloadBytes = (this.packet as CDatagram).getPayloadBytes();
        outMsg.loadRawPayload(payloadBytes, payloadLength);
        const peerAddr = new Int8Array(0x10);
        (this.packet as CDatagram).copyPeerAddressTo(peerAddr);
        outMsg.setPeerAddress(peerAddr);
        if (commList.queueOutgoingMessage(outMsg) === 0) {
            if (outMsg !== 0) {
                outMsg.destroy(1);
            }
            return;
        }
        this.lastSendTick = readTickCount() | 0;
        this.sendCount = (this.sendCount + 1) | 0;
    }

    // Original: sub_4614f0 at 0x4614f0
    // CPendingServerPacket accessor; the caller (CListServerLink.updateQueue) compares the count with its MAX_RESENDS.
    /** Returns how many times this pending packet has been resent (+0x10). */
    getPendingResendCount() {
        return this.sendCount;
    }
}
