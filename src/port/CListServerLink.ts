// Reliable link to the list server, embedded in CApp: a queue of pending packets (CPendingServerPacket) that are
// stamped with a sequence number and resent until acknowledged, plus a keepalive timer, a connected flag and the
// 16-byte server address block.
// See also: CCListCommunication (the socket and queues), application/listServer.ts (dispatch), the network map in
// CGameCommunication.ts.
// Original: size 0x30, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { CDatagram, CList, CPendingServerPacket, DATAGRAM_TYPE } from "./classes.ts";
import { memset } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
// </imports>

// While connected, a SERVER_PRESENCE keep-alive is queued every KEEPALIVE_PERIOD_MS; a pending packet sent more
// than MAX_RESENDS times drops the connection and the whole queue.
const KEEPALIVE_PERIOD_MS = 30000;
const MAX_RESENDS = 5;

// CListServerLink has no vtable; its member functions are methods of this class (create one with new
// CListServerLink()).
export class CListServerLink {
    pendingPackets: CList<CPendingServerPacket> = new CList();   // +0x00 CList
    sequenceNumber = 0;                                          // +0x10
    lastKeepaliveTick = 0;                                       // +0x14
    connected: 0 | 1 = 0;                                        // +0x18
    replyTick = 0;                                               // +0x1c
    serverAddressBlock = new Uint8Array(16);                     // +0x20 uint8[16]

    // Original: sub_461180 at 0x461180
    /**
     * Constructor (CListServerLink): inits the pending-packet list, sequence counter, timers and data block.
     *
     * replyTick is not written.
     */
    initListServerLink(): this {
        this.pendingPackets.initList();
        this.sequenceNumber = 1;
        this.lastKeepaliveTick = 0;
        this.connected = 0;
        memset(this.serverAddressBlock, 0, 0x10);
        return this;
    }

    // Original: sub_4611b0 at 0x4611b0
    /** Destructor (CListServerLink): deletes every pending packet, then destroys the list. */
    destroyListServerLink() {
        // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
        this.pendingPackets.deleteAllItems();
        this.pendingPackets.destroyList();
        return;
    }

    // Original: sub_41ee70 at 0x41ee70
    /** Returns 1 if the link is connected (the connected flag). */
    isConnected(): 0 | 1 {
        return this.connected;
    }

    // Original: sub_41ee90 at 0x41ee90
    /**
     * Returns the 16-byte server address block.
     *
     * The bytes are a SOCKADDR_IN, copied in by writeSockAddr or CDatagram.copyPeerAddressTo.
     */
    getServerAddress(): Uint8Array {
        return this.serverAddressBlock;
    }

    // Original: sub_41f090 at 0x41f090
    /** Sets the connected flag and zeroes the keepalive timestamp so a ping is sent at once. */
    markConnected() {
        this.connected = 1;
        this.lastKeepaliveTick = 0;
    }

    // Original: sub_4611f3 at 0x4611f3
    /** Stamps a packet with the next sequence number and server address and queues it for resend. */
    enqueuePacket(packet: CDatagram) {
        packet.stampServerSequence(this.sequenceNumber);
        this.sequenceNumber = (this.sequenceNumber + 1) | 0;
        if (this.sequenceNumber < 0) {
            this.sequenceNumber = 1;
        }
        const entry = new CPendingServerPacket().initPendingServerPacket(packet);
        packet.setPeerAddress(this.serverAddressBlock);
        this.pendingPackets.insertItem(LIST_INSERT.BACK, entry);
    }

    // Original: sub_461288 at 0x461288
    /**
     * Handles ack 0x7e (drops matching queued packet) and 0x79 (sets connected state); frees packet.
     *
     * The received packet is deleted here.
     */
    handleServerReply(packet: CDatagram): void {
        const type = packet.getMessageType();
        if (type === DATAGRAM_TYPE.SERVER_ACK) {
            let entry = this.pendingPackets.moveFirst();
            while (entry !== 0) {
                if (entry.matchesPendingPacketSequence(packet)) {
                    packet.destroy(1);
                    this.pendingPackets.removeCurrent();
                    entry.destroy(1);
                    return;
                }
                entry = this.pendingPackets.moveNext();
            }
        } else if (type === DATAGRAM_TYPE.SERVER_PRESENCE) {
            const reply = packet.readServerPresence();
            if (reply !== null) {
                if (reply.status === 1) {
                    this.connected = 1;
                    this.replyTick = readTickCount() | 0;
                } else {
                    this.connected = 0;
                }
            }
        }
        // any other packet type
        packet.destroy(1);
    }

    // Original: sub_461350 at 0x461350
    /** Periodic tick: sends keepalives, resends queued packets and drops all after too many retries. */
    updateQueue(): void {
        if (G.app.getListCommunication() === 0) {
            // (the original's inline loops here and below make the calls of CList.deleteAllItems)
            this.pendingPackets.deleteAllItems();
            return;
        }
        // The tick count is unsigned but the original compares it as signed 32-bit
        if (this.connected !== 0 && (readTickCount() | 0) > ((this.lastKeepaliveTick + KEEPALIVE_PERIOD_MS) | 0)) {
            const keepalive = new CDatagram().initDatagram();
            keepalive.buildServerPresence(1);
            this.enqueuePacket(keepalive);
            this.lastKeepaliveTick = readTickCount() | 0;
        }
        let entry = this.pendingPackets.moveFirst();
        while (entry !== 0) {
            entry.resendPendingPacketIfDue();
            entry = this.pendingPackets.moveNext();
        }
        entry = this.pendingPackets.moveFirst();
        while (entry !== 0) {
            if (entry.getPendingResendCount() > MAX_RESENDS) {
                // too many resends: the connection is lost and the whole queue dropped
                this.connected = 0;
                this.pendingPackets.removeCurrent();
                entry.destroy(1);
                entry = this.pendingPackets.deleteAllItems();
            } else {
                entry = this.pendingPackets.moveNext();
            }
        }
    }
}

