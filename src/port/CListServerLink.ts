// Reliable link to the list server, embedded in CApp: a queue of pending packets (CPendingServerPacket) that are
// stamped with a sequence number and resent until acknowledged, plus a keepalive timer, a connected flag and the
// 16-byte server address block.
// See also: CCListCommunication (the socket and queues), application/listServer.ts (dispatch), the network map in
// CGameCommunication.ts.
// Original: size 0x30, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { CDatagram, CPendingServerPacket, DATAGRAM_TYPE } from "./classes.ts";
import { memset } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import type { CList } from "./classes.ts";
// </imports>

// While connected, a SERVER_PRESENCE keep-alive is queued every KEEPALIVE_PERIOD_MS; a pending packet sent more
// than MAX_RESENDS times drops the connection and the whole queue.
const KEEPALIVE_PERIOD_MS = 30000;
const MAX_RESENDS = 5;

// CListServerLink has no vtable; its member functions are methods of this class (create one with new CListServerLink()).
export class CListServerLink {
    declare pendingPackets: CList<CPendingServerPacket>;
    declare sequenceNumber: number;
    declare lastKeepaliveTick: number;
    declare connected: number;
    declare replyTick: number;
    declare serverAddressBlock: Uint8Array;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_461180 at 0x461180
    // replyTick is not written.
    /** Constructor: inits the pending-packet list, sequence counter, timers and data block. */
    initListServerLink(): this {
      this.pendingPackets.initList();
      this.sequenceNumber = 1;
      this.lastKeepaliveTick = 0;
      this.connected = 0;
      memset(this.serverAddressBlock, 0, 0x10);
      return this;
    }

    // Original: sub_4611b0 at 0x4611b0
    /** Destructor: deletes every pending packet, then destroys the list. */
    destroyListServerLink() {
      let entry = this.pendingPackets.moveFirst();
      if (entry !== 0) {
        do {
          this.pendingPackets.removeCurrent();
          if ((entry as CPendingServerPacket | 0) !== 0) {
            entry.destroy(1);
          }
          entry = this.pendingPackets.moveFirst();
        } while (entry !== 0);
      }
      this.pendingPackets.destroyList();
      return; // the original returns a stale, unset value
    }

    // Original: sub_41ee70 at 0x41ee70
    /** Returns the connected flag. */
    isConnected() {
      return this.connected;
    }

    // Original: sub_41ee90 at 0x41ee90
    /** Returns the 16-byte server address block. */
    // The bytes are a SOCKADDR_IN, copied in by memmove.
    getServerAddress(): Uint8Array {
      return this.serverAddressBlock;
    }

    // Original: sub_41f090 at 0x41f090
    // Returns this.
    /** Sets the connected flag and zeroes the keepalive timestamp so a ping is sent at once. */
    markConnected() {
      this.connected = 1;
      this.lastKeepaliveTick = 0;
      return this;
    }

    // Original: sub_4611f3 at 0x4611f3
    // Returns 1 (record allocation failed), 0 (queued) or 2 (insert failed; record deleted).
    /** Stamps a packet with the next sequence number and server address and queues it for resend. */
    enqueuePacket(packet: CDatagram) {
      packet.stampServerSequence(this.sequenceNumber);
      this.sequenceNumber = (this.sequenceNumber + 1) | 0;
      if (this.sequenceNumber < 0) {
        this.sequenceNumber = 1;
      }
      let entry = new CPendingServerPacket().initPendingServerPacket(packet);
      if ((entry as CPendingServerPacket | 0) === 0) {
        return 1;
      }
      packet.setPeerAddress(this.serverAddressBlock);
      const status = this.pendingPackets.insertItem(LIST_INSERT.BACK, entry);
      if ((status & 0xffff) === 1) {
        return 0;
      }
      if ((entry as CPendingServerPacket | 0) !== 0) {
        entry.destroy(1);
      }
      return 2;
    }

    // Original: sub_461288 at 0x461288
    // The received packet is deleted here. Returns the result of the last call on the taken path (the original
    // has no constant return value).
    /** Handles ack 0x7e (drops matching queued packet) and 0x79 (sets connected state); frees packet. */
    handleServerReply(packet: CDatagram) {
      let result: any = packet.getMessageType();
      if (result === DATAGRAM_TYPE.SERVER_ACK) {
        let entry = this.pendingPackets.moveFirst();
        result = entry;
        while (entry !== 0) {
          result = entry.matchesPendingPacketSequence(packet);
          if (result !== 0) {
            if ((packet as CDatagram | 0) !== 0) {
              result = packet.destroy(1);
            }
            result = this.pendingPackets.removeCurrent();
            if ((entry as CPendingServerPacket | 0) !== 0) {
              result = entry.destroy(1);
            }
            return result;
          }
          entry = this.pendingPackets.moveNext();
          result = entry;
        }
      } else if (result === DATAGRAM_TYPE.SERVER_PRESENCE) {
        const reply = packet.readServerPresence();
        result = reply !== null ? 1 : 0;
        if (reply !== null) {
          if ((reply.status & 0xffff) === 1) {
            this.connected = 1;
            result = readTickCount();
            this.replyTick = result | 0;
          } else {
            this.connected = 0;
          }
        }
      }
      // any other packet type
      if ((packet as CDatagram | 0) !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_461350 at 0x461350
    // Every return path returns 0 (the last list navigation result, tested zero before returning).
    /** Periodic tick: sends keepalives, resends queued packets and drops all after too many retries. */
    updateQueue() {
      let rc: any = G.app.getListCommunication();
      let entry;
      if (rc === 0) {
        entry = this.pendingPackets.moveFirst();
        rc = entry;
        while (entry !== 0) {
          this.pendingPackets.removeCurrent();
          if ((entry as CPendingServerPacket | 0) !== 0) {
            entry.destroy(1);
          }
          entry = this.pendingPackets.moveFirst();
          rc = entry;
        }
        return rc;
      }
      if (this.connected !== 0) {
        // The tick count is unsigned but the original compares it as signed 32-bit
        if ((readTickCount() | 0) > ((this.lastKeepaliveTick + KEEPALIVE_PERIOD_MS) | 0)) {
          const keepalive = new CDatagram().initDatagram();
          if (keepalive !== 0) {
            keepalive.buildServerPresence(1);
            rc = this.enqueuePacket(keepalive);
            if (rc === 0) {
              this.lastKeepaliveTick = readTickCount() | 0;
            }
          }
        }
      }
      entry = this.pendingPackets.moveFirst();
      while (entry !== 0) {
        entry.resendPendingPacketIfDue();
        entry = this.pendingPackets.moveNext();
      }
      entry = this.pendingPackets.moveFirst();
      rc = entry;
      if (entry === 0) {
        return rc;
      }
      for (;;) {
        if (entry.getPendingResendCount() > MAX_RESENDS) {
          this.connected = 0;
          this.pendingPackets.removeCurrent();
          if ((entry as CPendingServerPacket | 0) !== 0) {
            entry.destroy(1);
          }
          entry = this.pendingPackets.moveFirst();
          rc = entry;
          while (entry !== 0) {
            this.pendingPackets.removeCurrent();
            if ((entry as CPendingServerPacket | 0) !== 0) {
              entry.destroy(1);
            }
            entry = this.pendingPackets.moveFirst();
            rc = entry;
          }
        } else {
          entry = this.pendingPackets.moveNext();
          rc = entry;
        }

        if (entry === 0) {
          return rc;
        }
      }
    }
}

