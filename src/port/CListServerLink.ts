// Reliable link to the list server, embedded in CApp: a queue of pending packets (CPendingServerPacket) that are
// stamped with a sequence number and resent until acknowledged, plus a keepalive timer, a connected flag and the
// 16-byte server address block.
// Original: size 0x30, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { localRef } from "../runtime/mem.js";
import { CDatagram, CPendingServerPacket } from "./classes.ts";
import { memset } from "./crt.js";
import { readTickCount } from "./gameTime.js";
// </imports>

// CListServerLink has no vtable; its member functions are methods of this class (create one with new CListServerLink()).
export class CListServerLink {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_461180 at 0x461180
    // replyTick is not written.
    /** Constructor: inits the pending-packet list, sequence counter, timers and data block. */
    initPacketQueue(): any {
      this.pendingPackets.initList();
      this.sequenceNumber = 1;
      this.lastKeepaliveTick = 0;
      this.hasServerReply = 0;
      memset(this.serverAddressBlock, 0, 0x10);
      return this;
    }

    // Original: sub_4611b0 at 0x4611b0
    /** Destructor: deletes every pending packet, then destroys the list. */
    destroyPacketQueue() {
      let entry = this.pendingPackets.navigate(4);
      if (entry !== 0) {
        do {
          this.pendingPackets.removeCurrent();
          if (entry !== 0) {
            entry.destroy(1);
          }
          entry = this.pendingPackets.navigate(4);
        } while (entry !== 0);
      }
      this.pendingPackets.destroyList();
      return; // the original returns a stale, unset value
    }

    // Original: sub_41ee70 at 0x41ee70
    /** Returns the connected flag hasServerReply. */
    isConnected() {
      return this.hasServerReply;
    }

    // Original: sub_41ee90 at 0x41ee90
    /** Returns the 16-byte server address block. */
    getServerAddress() {
      return this.serverAddressBlock;
    }

    // Original: sub_41f090 at 0x41f090
    // Returns this.
    /** Sets the connected flag and zeroes the keepalive timestamp so a ping is sent at once. */
    markConnected() {
      this.hasServerReply = 1;
      this.lastKeepaliveTick = 0;
      return this;
    }

    // Original: sub_4611f3 at 0x4611f3
    // Returns 1 (record allocation failed), 0 (queued) or 2 (insert failed; record deleted).
    /** Stamps a packet with the next sequence number and server address and queues it for resend. */
    enqueuePacket(packet: any) {
      packet.patchPayloadDwordAt0a(this.sequenceNumber);
      this.sequenceNumber = (this.sequenceNumber + 1) | 0;
      if (this.sequenceNumber < 0) {
        this.sequenceNumber = 1;
      }
      let entry = new CPendingServerPacket().initPendingServerPacket(packet);
      if (entry === 0) {
        return 1;
      }
      packet.setPeerAddress(this.serverAddressBlock);
      const status = this.pendingPackets.insertItem(8, entry);
      if ((status & 0xffff) === 1) {
        return 0;
      }
      if (entry !== 0) {
        entry.destroy(1);
      }
      return 2;
    }

    // Original: sub_461288 at 0x461288
    // The received packet is deleted here. Returns the result of the last call on the taken path (the original
    // has no constant return value).
    /** Handles ack 0x7e (drops matching queued packet) and 0x79 (sets connected state); frees packet. */
    handleServerReply(packet: any) {
      const statusRef = localRef(0);
      // Uninitialised in the original; only passed to readMsg79 as an out-param and never read here, so the 0 is
      // never observed.
      const valueRef = localRef(0);
      let result = packet.getMessageType();
      if (result === 0x7e) {
        let entry = this.pendingPackets.navigate(4);
        result = entry;
        while (entry !== 0) {
          result = entry.matchesPendingPacketSequence(packet);
          if (result !== 0) {
            if (packet !== 0) {
              result = packet.destroy(1);
            }
            result = this.pendingPackets.removeCurrent();
            if (entry !== 0) {
              result = entry.destroy(1);
            }
            return result;
          }
          entry = this.pendingPackets.navigate(5);
          result = entry;
        }
      } else if (result === 0x79) {
        result = packet.readMsg79(statusRef, valueRef);
        if (result !== 0) {
          if ((statusRef.get() & 0xffff) === 1) {
            this.hasServerReply = 1;
            result = readTickCount();
            this.replyTick = result | 0;
          } else {
            this.hasServerReply = 0;
          }
        }
      }
      // any other packet type
      if (packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_461350 at 0x461350
    // Every return path returns 0 (the last list navigation result, tested zero before returning).
    /** Periodic tick: sends keepalives, resends queued packets and drops all after too many retries. */
    updateQueue() {
      let rc = G.data_477994.getListCommunication();
      let entry;
      if (rc === 0) {
        entry = this.pendingPackets.navigate(4);
        rc = entry;
        while (entry !== 0) {
          this.pendingPackets.removeCurrent();
          if (entry !== 0) {
            entry.destroy(1);
          }
          entry = this.pendingPackets.navigate(4);
          rc = entry;
        }
        return rc;
      }
      if (this.hasServerReply !== 0) {
        // The tick count is unsigned but the original compares it as signed 32-bit
        if ((readTickCount() | 0) > ((this.lastKeepaliveTick + 0x7530) | 0)) {
          entry = new CDatagram().initDatagram();
          if (entry !== 0) {
            entry.buildMsg79(1);
            rc = this.enqueuePacket(entry);
            if (rc === 0) {
              this.lastKeepaliveTick = readTickCount() | 0;
            }
          }
        }
      }
      entry = this.pendingPackets.navigate(4);
      while (entry !== 0) {
        entry.resendPendingPacketIfDue();
        entry = this.pendingPackets.navigate(5);
      }
      entry = this.pendingPackets.navigate(4);
      rc = entry;
      if (entry === 0) {
        return rc;
      }
      for (;;) {
        if (entry.getPendingResendCount() > 5) {
          this.hasServerReply = 0;
          this.pendingPackets.removeCurrent();
          if (entry !== 0) {
            entry.destroy(1);
          }
          entry = this.pendingPackets.navigate(4);
          rc = entry;
          while (entry !== 0) {
            this.pendingPackets.removeCurrent();
            if (entry !== 0) {
              entry.destroy(1);
            }
            entry = this.pendingPackets.navigate(4);
            rc = entry;
          }
        } else {
          entry = this.pendingPackets.navigate(5);
          rc = entry;
        }

        if (entry === 0) {
          return rc;
        }
      }
    }
}

