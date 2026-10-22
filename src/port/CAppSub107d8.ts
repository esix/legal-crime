// CAppSub107d8 — embedded struct at CApp+0x107d8, size 0x30, no vtable (CApp.md §6).
// Holds a CList (pendingPackets (+0x0), composition per X5) of pending CRefItem_48e7f4 packet records, a sequence
// counter, a periodic-send timestamp/flag pair and a 16-byte opaque block (serverAddressBlock (+0x20)).
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { localRef } from "../runtime/mem.js";
import { CBuffer256, CRefItem_48e7f4 } from "./classes.ts";
import { memset } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// CAppSub107d8 has no vtable; its member functions are methods of this class (create one with new CAppSub107d8()).
export class CAppSub107d8 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_461180 at 0x461180
    // Ctor. __fastcall (ecx = this), plain ret. Returns this. replyTick (+0x1c) is not written (CApp.md §6).
    /** Constructor: inits the pending-packet list, sequence counter, timers and data block. */
    initPacketQueue(): any {
      this.pendingPackets.initList();            // CList ctor at +0
      this.sequenceNumber = 1;
      this.lastKeepaliveTick = 0;
      this.hasServerReply = 0;
      memset(this.serverAddressBlock, 0, 0x10);
      return this;
    }

    // Original: sub_4611b0 at 0x4611b0
    // Dtor. __fastcall (ecx = this), plain ret. Drains the list (delete each item), then CList destroy.
    /** Destructor: deletes every pending packet, then destroys the list. */
    destroyPacketQueue(): any {
      let entry: any = this.pendingPackets.navigate(0x4);
      if (entry !== 0) {
        do {
          this.pendingPackets.removeCurrent();
          if (entry !== 0) {
            entry.destroy(0x1);
          }
          entry = this.pendingPackets.navigate(0x4);
        } while (entry !== 0);
      }
      this.pendingPackets.destroyList();
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Original: sub_41ee70 at 0x41ee70
    // __fastcall (ecx = this), plain ret. Returns hasServerReply (+0x18).
    /** Returns the connected flag hasServerReply (+0x18). */
    isConnected(): any {
      return this.hasServerReply;
    }

    // Original: sub_41ee90 at 0x41ee90
    // __fastcall (ecx = this), plain ret. Returns this+0x20 (the 16-byte block serverAddressBlock (+0x20)).
    /** Returns the 16-byte server address block at +0x20. */
    getServerAddress(): any {
      return this.serverAddressBlock;
    }

    // Original: sub_41f090 at 0x41f090
    // __fastcall (ecx = this), plain ret. eax at return = this (0x41f097).
    /** Sets the connected flag and zeroes the keepalive timestamp so a ping is sent at once. */
    markConnected(): any {
      this.hasServerReply = 1;
      this.lastKeepaliveTick = 0;
      return this;
    }

    // Original: sub_4611f3 at 0x4611f3
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packet (CBuffer256).
    // Returns 1 (record allocation failed), 0 (queued) or 2 (insert failed; record deleted).
    /** Stamps a packet with the next sequence number and server address and queues it for resend. */
    enqueuePacket(packet: any): any {
      packet.patchPayloadDwordAt0a(this.sequenceNumber);
      this.sequenceNumber = (this.sequenceNumber + 1) | 0;
      if (this.sequenceNumber < 0) {
        this.sequenceNumber = 1;
      }
      let entry: any = new CRefItem_48e7f4().initRefItem48e7f4(packet); // decision X2 (ctor sub_461030 = CRefItem_48e7f4)
      if (entry === 0) {
        return 1;
      }
      packet.setPeerAddress(this.serverAddressBlock);
      const status = this.pendingPackets.insertItem(0x8, entry);
      if ((status & 0xffff) === 0x1) {
        return 0;
      }
      if (entry !== 0) {
        entry.destroy(0x1);
      }
      return 2;
    }

    // Original: sub_461288 at 0x461288
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = received packet (CBuffer256, deleted here).
    // Returns the eax left by the last call on the taken path (no constant return value).
    /** Handles ack 0x7e (drops matching queued packet) and 0x79 (sets connected state); frees packet. */
    handleServerReply(packet: any): any {
      const statusRef = localRef(0);
      // [ebp-4] is uninitialised in the original; its address goes to sub_43fbd4 (@0x4612f0) as an out-param and the
      // slot is never read in this function (the only [ebp-0x4] reference is that lea), so the 0 here is never observed.
      const valueRef = localRef(0);
      let result: any = packet.getMessageType();
      if (result === 0x7e) {
        let entry: any = this.pendingPackets.navigate(0x4);
        result = entry;
        while (entry !== 0) {
          result = entry.matchesPendingPacketSequence(packet);
          if (result !== 0) {
            if (packet !== 0) {
              result = packet.destroy(0x1);
            }
            result = this.pendingPackets.removeCurrent();
            if (entry !== 0) {
              result = entry.destroy(0x1);
            }
            return result;
          }
          entry = this.pendingPackets.navigate(0x5);
          result = entry;
        }
      } else if (result === 0x79) {
        result = packet.readMsg79(statusRef, valueRef);
        if (result !== 0) {
          if ((statusRef.get() & 0xffff) === 0x1) {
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
        result = packet.destroy(0x1);
      }
      return result;
    }

    // Original: sub_461350 at 0x461350
    // Periodic update. __fastcall (ecx = this), plain ret. Every return path has eax = 0 (the last
    // sub_41f3c2 result, tested zero before returning).
    /** Periodic tick: sends keepalives, resends queued packets and drops all after too many retries. */
    updateQueue(): any {
      let rc: any = G.data_477994.getListCommunication();
      let entry: any;
      if (rc === 0) {
        entry = this.pendingPackets.navigate(0x4);
        rc = entry;
        while (entry !== 0) {
          this.pendingPackets.removeCurrent();
          if (entry !== 0) {
            entry.destroy(0x1);
          }
          entry = this.pendingPackets.navigate(0x4);
          rc = entry;
        }
        return rc;
      }
      if (this.hasServerReply !== 0) {
        // GetTickCount is unsigned; cmp/jle is a signed 32-bit compare, so the result is read as int32
        if ((readTickCount() | 0) > ((this.lastKeepaliveTick + 0x7530) | 0)) {
          entry = new CBuffer256().initBuffer256(); // decision X2 (ctor sub_43e618 = CBuffer256)
          if (entry !== 0) {
            entry.buildMsg79(0x1);
            rc = this.enqueuePacket(entry);
            if (rc === 0) {
              this.lastKeepaliveTick = readTickCount() | 0;
            }
          }
        }
      }
      entry = this.pendingPackets.navigate(0x4);
      while (entry !== 0) {
        entry.resendPendingPacketIfDue();
        entry = this.pendingPackets.navigate(0x5);
      }
      entry = this.pendingPackets.navigate(0x4);
      rc = entry;
      if (entry === 0) {
        return rc;
      }
      for (;;) {
        if (entry.getPendingResendCount() > 0x5) {
          this.hasServerReply = 0;
          this.pendingPackets.removeCurrent();
          if (entry !== 0) {
            entry.destroy(0x1);
          }
          entry = this.pendingPackets.navigate(0x4);
          rc = entry;
          while (entry !== 0) {
            this.pendingPackets.removeCurrent();
            if (entry !== 0) {
              entry.destroy(0x1);
            }
            entry = this.pendingPackets.navigate(0x4);
            rc = entry;
          }
        } else {
          entry = this.pendingPackets.navigate(0x5);
          rc = entry;
        }

        if (entry === 0) {
          return rc;
        }
      }
    }
}

