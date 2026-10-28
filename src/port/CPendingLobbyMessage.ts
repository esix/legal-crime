// A lobby packet waiting for its acknowledgement; resent every 5 seconds until acked. A CRefItem with tag 1.
// The packet is owned and deleted by the destructor.
// Original: vtable 0x48e4a4, size 0x14.
// <imports>
import { G } from "../runtime/globals.ts";
import { CDatagram, CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import type { CCListCommunication } from "./classes.ts";
// </imports>

// A lobby message is resent when more than RESEND_AFTER_MS have passed since its last send.
const RESEND_AFTER_MS = 5000;

// vtable 0x48e4a4
export class CPendingLobbyMessage extends CRefItem {
    declare lastSendTick: number;
    declare packet: CDatagram | 0;
    declare ackId: number;
    // Original: sub_45f570 at 0x45f570
    // Deleting destructor.
    destroy(flags: number) {
            this.destructPendingLobbyMessage();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f2c0 at 0x45f2c0
    // Constructor. lastSendTick starts at -5000 so the first resend is due at once. Returns this.
    /** Constructor (CPendingLobbyMessage). */
    initPendingLobbyMessage(pkt: CDatagram, id: number): this {
        this.initRefItem(1);                               // CRefItem tag 1
        setClass(this, CPendingLobbyMessage);
        this.lastSendTick = -RESEND_AFTER_MS;
        this.packet = pkt;
        this.ackId = id | 0;
        return this;
    }

    // Original: sub_45f2f0 at 0x45f2f0
    // Non-deleting destructor. Deletes the packet, then runs the CRefItem destructor and returns its result.
    /** Destructor (CPendingLobbyMessage); does not free the object. */
    destructPendingLobbyMessage(): this {
        setClass(this, CPendingLobbyMessage);
        const pkt = this.packet;
        if (pkt !== 0) {
            pkt.destroy(1);
        }
        return this.destructRefItem();
    }

    // Original: sub_45f315 at 0x45f315
    /** Returns 1 if the packet is a LOBBY_ACK record whose id equals this item's id. */
    matchesAckPacket(packet: CDatagram) {
        const ackId = packet.readLobbyAck();
        if (ackId !== null) {
            if (this.ackId === ackId) {
                return 1;
            }
        }
        return 0;
    }

    // Original: sub_45f350 at 0x45f350
    // When more than RESEND_AFTER_MS have passed since lastSendTick, builds a CDatagram copy of the packet (payload and
    // 16-byte address block) and queues it on the app's list communication; on success lastSendTick = now.
    // (The original returns the result of its last call; the only caller ignores it.)
    // Near-twin of CPendingServerPacket.resendPendingPacketIfDue (which also tests the list communication for NULL
    // and counts the sends).
    /** Resends a copy of the stored packet when RESEND_AFTER_MS have passed since the last send. */
    resendIfDue(): void {
        // Held as bytes because both copies are byte copies of the CDatagram's 16-byte peer address field.
        const peerAddr = new Int8Array(0x10);
        const commList = G.app.getListCommunication();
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
        (this.packet as CDatagram).copyPeerAddressTo(peerAddr);
        outMsg.setPeerAddress(peerAddr);
        if ((commList as CCListCommunication).queueOutgoingMessage(outMsg) === 0) {
            if (outMsg !== 0) {
                outMsg.destroy(1);
            }
            return;
        }
        this.lastSendTick = readTickCount() | 0;
    }
}
