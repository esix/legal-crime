// CNetPlayerSlot (part 1) — vtable 0x48df50, base CRefItem 0x477800, size 0xe0 (docs/specs/structs/Network.md
// §CNetPlayerSlot; _layouts.json "CNetPlayerSlot"). One slot per remote player (CCUDPGameCommunication +0x188).
// Fields: CList +0x8/+0x18/+0x28/+0x38/+0x48 (nested, X5/§4), +0x58 out seq, +0x5c last acked seq, +0x60/+0x64 ticks,
// i16 +0x68..+0x6e, i8 +0x70/+0x71, SOCKADDR_IN +0x78 (nested, X4), i8 +0x88 id, i8 +0x89, i32[10] +0x8c / +0xb4,
// +0xdc ring index.
//
// CNetPlayerSlot (part 2) — vtable 0x48df50, base CRefItem, size 0xe0 (docs/specs/structs/Network.md §CNetPlayerSlot;
// _layouts.json "CNetPlayerSlot"). Virtual getters/setters and list helpers 0x45b218..0x45b5a0.
//
// CNetPlayerSlot_part3.js — CNetPlayerSlot (vtable 0x48df50, size 0xe0, Network.md §CNetPlayerSlot), batch N_45b5c0.
// Strict port of: sub_45b5c0, sub_45b5e0, sub_45b600, sub_45b620, sub_45b640, sub_45b660, sub_45b680, sub_45b6a0,
// sub_45b6c0. All are vtable 0x48df50 slot targets (ecx = this, _abi.md Q1).
//
// Fields (per _layouts.json CNetPlayerSlot): +0x64 i32, +0x6e i16, +0x71 i8, +0x72 i16, +0x74 i16 (all sign
// "undetermined"; stored in the canonical signed form, §2).
// <imports>
import { G } from "../runtime/globals.js";
import { hi16u, lo16s, lo16u, localRef, ugt, ule, ult, wr32 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CPacketAck, CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memset, sprintf } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { parsePingMessage, parsePingReplyMessage } from "./free_4431c0.js";
import { isTurnEndPacket, readPacketAckHeader } from "./free_457d79.js";
// </imports>

// vtable 0x48df50
export class CNetPlayerSlot extends CRefItem {
    // Original: sub_45ac41 at 0x45ac41
    // vt+0x4c. __thiscall (ecx = this), 1 stack slot (ret 4). Sets +0x5c (last acknowledged sequence); returns s0.
    /** Set last in-order received sequence (+0x5c). */
    setAckSequence(seq: any): any {
      this.lastInOrderSeq = seq | 0;
      return seq;
    }

    // Original: sub_45ac57 at 0x45ac57
    // vt+0x08 (send). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = CPacketAck to send. Stamps it with
    // (+0x58 seq, +0x89 byte, +0x5c ack), queues it in the unacknowledged list +0x8, advances +0x58 modulo 0xffffffff, and
    // for message types 0xb / 0xc forwards it to the comm object data_4e3a04 (sub_459c60).
    /** Stamp seq/sender/ack, queue in outgoing list; send types 0xb/0xc immediately. */
    sendPacket(packet: any): any {
      // push dword [esi+0x89] (s1). The dword push covers +0x89..+0x8c; sub_45a8e4 reads only the low byte
      // (mov al, byte [ebp+0xc]) — decision X1, _layouts.json 0x89:i32-arg8.
      packet.setHeader(this.nextSendSeq, this.localPlayerId, this.lastInOrderSeq);
      // ecx is still edi (sub_45a8e4 uses edx and leaves ecx unchanged, disasm 0x45a8e4..0x45a905)
      this.outgoingQueue.insertItem(8, packet);
      const t = (this.nextSendSeq + 1) >>> 0;
      this.nextSendSeq = (t % 0xffffffff) | 0;
      let msgType: any = packet.getControlMessageType();
      if (msgType !== 0xb) {
        msgType = packet.getControlMessageType();
        if (msgType !== 0xc) {
          return msgType;
        }
      }
      return G.data_4e3a04.transmitPacketToSlot(packet, this);
    }

    // Original: sub_45acc6 at 0x45acc6
    // vt+0x10. __thiscall (ecx = this), plain ret. Returns op 4 (first item) of the unacknowledged list +0x8.
    /** Return first packet of the outgoing queue (+0x8). */
    peekOutgoingPacket(): any {
      return this.outgoingQueue.navigate(4);
    }

    // Original: sub_45ace0 at 0x45ace0
    // vt+0x28. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = object whose vt+0x58 (1 slot: byte) gives a
    // timeout and vt+0x5c (no slot) a count. Walks list +0x18 while sub_408b87() <= item+0x12c + s0->vt58(item+0x118);
    // returns the last item reached if s0->vt5c() > number of items walked, else 0.
    /** Return an awaiting-ack packet whose retry timeout expired within the send window. */
    findPacketToResend(comm: any): any {
      let walked: any = 0;
      const list = this.unackedList;
      let packet: any = list.navigate(4);
      L8d: {
        if (packet === 0) break L8d;
        {
          const tick = readTickCount();
          const v = packet.getLastSendTick();
          // ecx is still esi (sub_45a0f8 leaves ecx unchanged, disasm 0x45a0f8..0x45a10b)
          const resends = packet.getResendCount() & 0xff;
          const r = comm.vt58(resends);
          const deadline = (v + r) | 0;
          if ((tick | 0) > deadline) break L8d;              // signed; GetTickCount is u32
        }
        {
          const window = comm.getSendWindow();
          const prevWalked = walked;
          walked = (walked + 1) | 0;
          if ((window | 0) <= prevWalked) break L8d;
        }
        for (;;) {
          packet = list.navigate(5);
          if (packet === 0) break L8d;
          const tick = readTickCount();
          const v = packet.getLastSendTick();
          const resends = packet.getResendCount() & 0xff;
          const r = comm.vt58(resends);
          const deadline = (v + r) | 0;
          if ((tick | 0) > deadline) break L8d;              // signed; GetTickCount is u32
          const window = comm.getSendWindow();
          const prevWalked = walked;
          walked = (walked + 1) | 0;
          if (!((window | 0) > prevWalked)) break L8d;
        }
      }
      const window = comm.getSendWindow();
      if ((window | 0) <= walked) {
        return 0;
      }
      return packet;
    }

    // Original: sub_45ada7 at 0x45ada7
    // vt+0x2c. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = acknowledged sequence number. Pops and deletes every
    // item at the head of list +0x18 whose id (+0x10c) satisfies this->vt90(id, s0) (sub_45b170: id <= s0 unsigned),
    // formatting the debug text "Msg %ld (player %d) acknowledged." (0x48dec0) into a stack buffer for each.
    /** Delete awaiting-ack packets with sequence <= ackSeq. */
    acknowledgeUpTo(ackSeq: any): any {
      const unacked = this.unackedList;
      let packet: any = unacked.navigate(4);
      if (packet === 0) {
        return packet;
      }
      let value: any = this.isSeqAtOrBefore(packet.getSequence(), ackSeq);
      if ((value & 0xffff) === 0) {
        return value;
      }
      const msgBuffer = new Uint8Array(0x208);            // [ebp-0x208] char[0x208] stack buffer (sprintf destination)
      for (;;) {
        // movsx ecx, cx (byte zero-extended,
        // since ch = 0)
        const playerByte = this.playerId & 0xff;
        // "Msg %ld (player %d) acknowledged."
        sprintf(msgBuffer, 0x48dec0, packet.getSequence(), playerByte); // sprintf; 4 slots, popped @0x45ae29
        unacked.removeCurrent();
        if (packet !== 0) {
          packet.destroy(1);
        }
        packet = unacked.navigate(4);
        if (packet === 0) {
          return packet;
        }
        value = this.isSeqAtOrBefore(packet.getSequence(), ackSeq);
        if ((value & 0xffff) === 0) {
          return value;
        }
      }
    }

    // Original: sub_45ae60 at 0x45ae60
    // vt+0x0c (receive). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = received CPacketAck. Records the receive
    // tick, acknowledges up to its ack field (vt+0x2c), and if it is not already delivered (vt+0x90 against +0x5c)
    // inserts it in order into list +0x28, then advances +0x5c over the in-order run (vt+0x98). Message type 0xb is
    // answered with a type-0xc CPacketAck (sub_442e25) sent through vt+0x08; type 0xc is passed to vt+0xa8.
    /** Record receive, process ack, insert in order, answer pings. */
    receivePacket(packet: any): any {
      this.lastReceiveTick = readTickCount() | 0;
      const seqRef = localRef(0);                       // [ebp-0x28] dword (sequence +0x10c)
      const senderRef = localRef(0);                       // [ebp-0x24] byte (+0x110)
      const ackRef = localRef(0);                       // [ebp-0x20] dword (ack +0x114)
      readPacketAckHeader(packet, seqRef, senderRef, ackRef);
      this.acknowledgeUpTo(ackRef.get());
      let result: any = this.isSeqAtOrBefore(seqRef.get(), this.lastInOrderSeq);
      L86: {
        if ((result & 0xffff) !== 0) break L86;
        const scanList = this.receivedList;
        let item: any = scanList.navigate(4);
        L03: {
          if (item === 0) break L03;
          let seqCmp: any = this.isSeqBefore(item.getSequence(), seqRef.get());
          if ((seqCmp & 0xffff) === 0) break L03;
          for (;;) {
            item = scanList.navigate(5);
            if (item === 0) break L03;
            seqCmp = this.isSeqBefore(item.getSequence(), seqRef.get());
            if ((seqCmp & 0xffff) === 0) break L03;
          }
        }
        if (item === 0) {
          this.receivedList.insertItem(8, packet);
        } else {                                        // skips this branch
          result = item.getSequence();
          if (result === seqRef.get()) break L86;
          this.receivedList.insertItem(6, packet);
        }
        const runList = this.receivedList;
        item = runList.navigate(4);
        if (item !== 0) {
          do {
            const seqCmp = this.isNextSeq(item.getSequence(), this.lastInOrderSeq);
            if ((seqCmp & 0xffff) !== 0) {
              const t = (this.lastInOrderSeq + 1) >>> 0;
              this.lastInOrderSeq = (t % 0xffffffff) | 0;
            }
            item = runList.navigate(5);
          } while (item !== 0);
        }
        result = packet.getControlMessageType();
        if (result === 0xb) {
          const pingWordRef = localRef(0);                   // [ebp-0x18] int16 out-param of sub_443752
          const pingStampRef = localRef(0);                   // [ebp-0x1c] int32 out-param of sub_443752
          // UNVERIFIED: when sub_443752 fails to parse it returns 0 without writing [ebp-0x1c]; the original then pushes
          // stack garbage at 0x45b010. The port keeps the zero.
          parsePingMessage(packet, pingWordRef, pingStampRef);
          let reply: any = new CPacketAck().initPacketAck();
          reply.buildPingReply(this.localPlayerId & 0xff, pingStampRef.get());
          return this.sendPacket(reply);
        }
        result = packet.getControlMessageType();
        if (result !== 0xc) {
          return result;
        }
        const replyWordRef = localRef(0);                     // [ebp-0x10] int16 out-param of sub_443814
        const replyStampRef = localRef(0);                     // [ebp-0x14] int32 out-param of sub_443814
        // UNVERIFIED: when sub_443814 fails to parse it returns 0 without writing [ebp-0x14]; the original then pushes
        // stack garbage at 0x45af70. The port keeps the zero.
        parsePingReplyMessage(packet, replyWordRef, replyStampRef);
        return this.recordPingReply(replyStampRef.get());
      }
      if (packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_45b030 at 0x45b030
    // vt+0x1c. __thiscall (ecx = this), plain ret. Pops the head of list +0x28 if this->vt90(head id, +0x5c) holds
    // (sub_45b170: id <= +0x5c unsigned) and returns it; else 0.
    /** Pop head of received list if in sequence, else 0. */
    popReceivedPacket(): any {
      const list = this.receivedList;
      const packet = list.navigate(4);
      if (packet === 0) {
        return 0;
      }
      const inSeq = this.isSeqAtOrBefore(packet.getSequence(), this.lastInOrderSeq);
      if ((inSeq & 0xffff) === 0) {
        return 0;
      }
      list.removeCurrent();
      return packet;
    }

    // Original: sub_45b080 at 0x45b080
    // vt+0x20. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packet. Inserts it in list +0x38 and counts it in
    // +0x68 when sub_45a560 (payload type field == 4) is true.
    /** Append to turn packet list, counting end-of-turn packets. */
    queueTurnPacket(packet: any): any {
      this.turnPacketList.insertItem(8, packet);
      const turnEnd = isTurnEndPacket(packet);
      if (turnEnd === 0) {
        return turnEnd;
      }
      this.turnEndCount = ((this.turnEndCount + 1) << 16) >> 16;
      return this;
    }

    // Original: sub_45b0b0 at 0x45b0b0
    // vt+0x34. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = argument of sub_45a956. Builds a new CPacketAck
    // (sub_45a000), fills it with sub_45a956(s0) and inserts it in list +0x48.
    /** Store a copy of the packet in the archived turn list (+0x48). */
    archiveTurnPacket(packet: any): any {
      let copy: any = new CPacketAck().initPacketAck();
      copy.assignFromPacketAck(packet);
      return this.archivedTurnList.insertItem(8, copy);
    }

    // Original: sub_45b0f3 at 0x45b0f3
    // vt+0x24. __thiscall (ecx = this), plain ret. Pops the head of list +0x38 (uncounting it from +0x68 when
    // sub_45a560 is true) and returns it; 0 if the list is empty.
    /** Pop head of turn packet list, uncounting end-of-turn packets. */
    popTurnPacket(): any {
      const packet = this.turnPacketList.navigate(4);
      if (packet === 0) {
        return 0;
      }
      const turnEnd = isTurnEndPacket(packet);
      if (turnEnd !== 0) {
        this.turnEndCount = ((this.turnEndCount - 1) << 16) >> 16;
      }
      this.turnPacketList.removeCurrent();
      return packet;
    }

    // Original: sub_45b130 at 0x45b130
    // vt+0x7c. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flag (word compare). Returns op 4 (first) of list
    // +0x48 if the low word of s0 is nonzero, else op 5 (next); 0 if none.
    /** Iterate archived turn list: first if restart nonzero, else next. */
    nextArchivedPacket(restart: any): any {
      let packet: any;
      if ((restart & 0xffff) !== 0) {
        packet = this.archivedTurnList.navigate(4);
      } else {                                          // skips this branch
        packet = this.archivedTurnList.navigate(5);
      }
      if (packet === 0) {
        return 0;
      }
      return packet;
    }

    // Original: sub_45b170 at 0x45b170
    // vt+0x90. 2 stack slots (ret 8); ecx unread (Q1: vtable-slot target takes ecx). Returns 1 if s0 <= s1 (unsigned).
    /** Returns 1 if seq <= ref (unsigned). */
    isSeqAtOrBefore(seq: any, ref: any): any {
      if (ule(seq, ref)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_45b186 at 0x45b186
    // vt+0x94. 2 stack slots (ret 8); ecx unread. Returns 1 if s0 < s1 (unsigned), else 0.
    /** Returns 1 if seq < ref (unsigned). */
    isSeqBefore(seq: any, ref: any): any {
      return ult(seq, ref) ? 1 : 0;
    }

    // Original: sub_45b1a0 at 0x45b1a0
    // vt+0x98. 2 stack slots (ret 8); ecx unread. Returns 1 if s0 is the successor of s1 (s0 == s1 + 1, or the
    // wrap case s0 == 0 && s1 == -2), else 0.
    /** Returns 1 if seq is the successor of ref (with wrap). */
    isNextSeq(seq: any, ref: any): any {
      if (!((seq | 0) !== 0) && (ref | 0) === -2) {
        return 1;
      }
      const refNext = (ref + 1) | 0;
      if (refNext === (seq | 0)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_45b1c7 at 0x45b1c7
    // vt+0x18. __thiscall (ecx = this), plain ret. Stores sub_408b87() at +0x64 and returns it.
    /** Store current tick as last send time (+0x64). */
    touchSendTime(): any {
      const tick = readTickCount();
      this.lastSendTick = tick | 0;
      return tick;
    }

    // Original: sub_45b1e0 at 0x45b1e0
    // vt+0x14. __thiscall (ecx = this), plain ret. Moves the head of list +0x8 to list +0x18 (no NULL check on the
    // popped item, as in the original) and stores sub_408b87() at +0x64; returns it.
    /** Move head of outgoing queue to awaiting-ack list and stamp send time. */
    markHeadSent(): any {
      const queue = this.outgoingQueue;
      const packet = queue.navigate(4);
      queue.removeCurrent();
      this.unackedList.insertItem(8, packet);
      const tick = readTickCount();
      this.lastSendTick = tick | 0;
      return tick;
    }

    // Original: sub_45b218 at 0x45b218
    // Vtable slot +0x3c (0x48df50). __fastcall (ecx = this), plain ret. Returns &this->peerAddress (+0x78) (embedded SOCKADDR_IN).
    /** Return pointer to the slot's SOCKADDR_IN (+0x78). */
    getAddress(): any {
      return this.peerAddress;
    }

    // Original: sub_45b230 at 0x45b230
    // Vtable slot +0x40 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = byte stored to +0x89.
    // al-only return (al = byte s0; the upper 24 bits of eax are the caller's stale eax).
    /** Set own player id byte stamped into packets sent to this slot. */
    setSenderId(id: any): any {
      const idByte = id & 0xff;
      this.localPlayerId = (idByte << 24) >> 24;
      return idByte;                                        // al-only result
    }

    // Original: sub_45b250 at 0x45b250
    // Vtable slot +0x44 (0x48df50). __fastcall (ecx = this), plain ret. Getter of byte +0x88 (player id).
    // _abi.json says returns eax, but only al is written: bits 8..31 of eax are the upper bytes of the `this` pointer
    // (mov eax, [ebp-0x4] @0x45b257). JS returns the byte only.
    // UNVERIFIED: a caller that uses bits 8..31 of the result would see the pointer's upper bytes in the original.
    /** Return the remote player's id byte (+0x88). */
    getPlayerId(): any {
      return this.playerId & 0xff;
    }

    // Original: sub_45b264 at 0x45b264
    // Vtable slot +0x88 (0x48df50). __fastcall (ecx = this), plain ret. Getter of dword +0x60 (tick of last receive).
    /** Return tick of the last received packet (+0x60). */
    getLastReceiveTime(): any {
      return this.lastReceiveTick;
    }

    // Original: sub_45b275 at 0x45b275
    // Vtable slot +0xac (0x48df50). __fastcall (ecx = this), plain ret.
    // Sums the 10 dwords of the array +0x8c (+0x8c..+0xb3) and returns sum / 10 (signed idiv).
    /** Average of the 10 round-trip time samples. */
    getAverageRoundTrip(): any {
      let sum: any = 0;
      let i: any = 0;                                        // &roundTripSamples (+0x8c)[0]
      const end = 10;                                   // &roundTripSamples (+0x8c)[10]
      do {
        sum = (sum + this.roundTripSamples[i]) | 0;
        i = i + 1;
      } while (end > i);                                // unsigned pointer compare
      // signed, truncates toward zero
      return (sum / 0xa) | 0;
    }

    // Original: sub_45b2b0 at 0x45b2b0
    // Vtable slot +0xa4 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value.
    // Stores s0 into the ring +0xb4 at index +0xdc, then +0xdc = (+0xdc + 1) % 10.
    // Returns eax = the idiv quotient ((+0xdc + 1) / 10).
    /** Store ping timestamp into the 10-entry ring and advance index. */
    recordPingSent(timestamp: any): any {
      const idx = this.pingRingIndex;
      // No bounds check in the original (index taken from +0xdc as is).
      this.pingSendTimes[idx] = timestamp | 0;
      this.pingRingIndex = (this.pingRingIndex + 1) | 0;
      const ringSize = 0xa;
      const next = this.pingRingIndex;
      const quot = (next / ringSize) | 0;
      const rem = (next % ringSize) | 0;
      this.pingRingIndex = rem;
      return quot;
    }

    // Original: sub_45b2e0 at 0x45b2e0
    // Vtable slot +0xa8 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value to match.
    // Finds the first slot of +0xb4 equal to s0; stores (sub_408b87() - slot) into the same index of +0x8c and resets
    // the slot to -1000. Returns that difference; if nothing matches, eax = the last slot read (pingSendTimes (+0xb4)[9]).
    /** Match echoed ping timestamp, store round-trip time sample. */
    recordPingReply(timestamp: any): any {
      const stamp = timestamp | 0;                               // 32-bit register; cmp eax, edx is a 32-bit equality
      let i: any = 0;                                      // index into pingSendTimes (+0xb4)
      const end = 10;                                   // &pingSendTimes (+0xb4)[10]
      let value: any;
      do {
        value = this.pingSendTimes[i];
        if ((value | 0) === stamp) {
          const t = readTickCount();
          const idx = i;
          value = (t - this.pingSendTimes[idx]) | 0;
          this.roundTripSamples[idx] = value;
          this.pingSendTimes[idx] = -1000;
          return value;
        }
        i = i + 1;
      } while (end > i);                              // unsigned pointer compare
      return value;
    }

    // Original: sub_45b350 at 0x45b350
    // Vtable slot +0x30 (0x48df50). __fastcall (ecx = this), plain ret.
    // Drains the CList +0x48: repeatedly takes op 4 (sub_41f3c2), removes the cursor node (sub_41f670) and deletes the
    // item through its vtable slot +0x0 (deleting dtor, flag 1). Returns eax = 0 (the final sub_41f3c2 result).
    /** Delete every packet in the archived turn list (+0x48). */
    clearTurnHistory(): any {
      const archive = this.archivedTurnList;
      let packet: any = archive.navigate(0x4);
      if (packet !== 0) {
        do {
          archive.removeCurrent();
          if (packet !== 0) {
            packet.destroy(0x1);
          }
          packet = archive.navigate(0x4);
        } while (packet !== 0);
      }
      return packet;
    }

    // Original: sub_45b440 at 0x45b440
    // Vtable slot +0x0 (0x48df50): deleting destructor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    // Destroys the five embedded CLists (+0x48, +0x38, +0x28, +0x18, +0x8), then the CRefItem base (sub_417710);
    // operator delete if (flags & 1). Returns this.
    destroy(flags: any): any {
        setClass(this, CNetPlayerSlot);
        this.archivedTurnList.destroyList();                     // CList dtor
        this.turnPacketList.destroyList();
        this.receivedList.destroyList();
        this.unackedList.destroyList();
        this.outgoingQueue.destroyList();
        this.destructRefItem();                                // CRefItem dtor
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_45b4a0 at 0x45b4a0
    // Vtable slot +0x38 (0x48df50). __fastcall (ecx = this), plain ret. Forwards to sub_414d80 on the CList +0x18;
    /** Return number of packets awaiting acknowledgement. */
    getUnackedCount(): any {
      return this.unackedList.getCount();
    }

    // Original: sub_45b4c0 at 0x45b4c0
    // Vtable slot +0x48 (0x48df50). __fastcall (ecx = this), plain ret. Getter of dword +0x5c (last acknowledged sequence).
    /** Return last in-order received sequence (+0x5c), sent as ack. */
    getAckSequence(): any {
      return this.lastInOrderSeq;
    }

    // Original: sub_45b4e0 at 0x45b4e0
    // Vtable slot +0x50 (0x48df50). __fastcall (ecx = this), plain ret.
    // If word +0x6a != 0 returns word +0x68 (ax only), else eax = 1.
    /** If in game, return count of queued end-of-turn packets; else 1. */
    isTurnReady(): any {
      if ((this.inGameFlag & 0xffff) !== 0) {
        // UNVERIFIED: only ax is written on this path; bits 16..31 of eax are the upper half of the `this` pointer in the
        // original (JS returns the int16 value only). A caller using the upper bits would differ.
        return this.turnEndCount;
      }
      return 0x1;
    }

    // Original: sub_45b500 at 0x45b500
    // Vtable slot +0x54 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = word stored to +0x6a.
    // ax-only return (ax = word s0; the upper 16 bits of eax are the caller's stale eax).
    /** Set the in-game flag word (+0x6a). */
    setInGame(value: any): any {
      const flag = lo16s(value);
      this.inGameFlag = flag;
      return flag;                                        // ax-only result
    }

    // Original: sub_45b520 at 0x45b520
    // Vtable slot +0x58 (0x48df50). __fastcall (ecx = this), plain ret. Getter of word +0x6a.
    // _abi.json says returns eax, but only ax is written: bits 16..31 of eax are the upper half of the `this` pointer.
    // UNVERIFIED: JS returns the int16 value only; a caller using the upper bits would differ.
    /** Return the in-game flag word (+0x6a). */
    isInGame(): any {
      return this.inGameFlag;
    }

    // Original: sub_45b540 at 0x45b540
    // Vtable slot +0x5c (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = word stored to +0x6c.
    // ax-only return (ax = word s0; the upper 16 bits of eax are the caller's stale eax).
    /** Set the connected flag word (+0x6c); cleared on drop. */
    setConnected(value: any): any {
      const flag = lo16s(value);
      this.connectedFlag = flag;
      return flag;                                        // ax-only result
    }

    // Original: sub_45b560 at 0x45b560
    // Vtable slot +0x60 (0x48df50). __fastcall (ecx = this), plain ret. Getter of word +0x6c.
    // _abi.json says returns eax, but only ax is written: bits 16..31 of eax are the upper half of the `this` pointer.
    // UNVERIFIED: JS returns the int16 value only; a caller using the upper bits would differ.
    /** Return the connected flag word (+0x6c). */
    isConnected(): any {
      return this.connectedFlag;
    }

    // Original: sub_45b580 at 0x45b580
    // Vtable slot +0x64 (0x48df50). __fastcall (ecx = this), plain ret. Returns byte +0x70 zero-extended.
    /** Return turn sequence byte recorded when the player dropped (+0x70). */
    getDropTurn(): any {
      return this.dropTurn & 0xff;
    }

    // Original: sub_45b5a0 at 0x45b5a0
    // Vtable slot +0x68 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = byte stored to +0x70.
    // al-only return (al = byte s0; the upper 24 bits of eax are the caller's stale eax).
    /** Record turn sequence byte at which the player dropped (+0x70). */
    setDropTurn(turn: any): any {
      const turnByte = turn & 0xff;
      this.dropTurn = (turnByte << 24) >> 24;
      return turnByte;                                        // al-only result
    }

    // Original: sub_45b5c0 at 0x45b5c0
    // Slot 0x48df50+0x6c. thiscall: returns the word at +0x6e.
    /** Return number of drop notices received for this player (+0x6e). */
    getDropNoticeCount(): any {
      // mov ax, word [eax+0x6e]. _abi.json returns "eax": the upper 16 bits of eax are the high half of the
      // object pointer. UNVERIFIED: that pointer half is not modelled (JS returns the int16 only); a caller that uses
      // the upper bits must be marked there.
      return this.dropNoticeCount;
    }

    // Original: sub_45b5e0 at 0x45b5e0
    // Slot 0x48df50+0x70. thiscall: ++(int16)+0x6e. eax still holds `this` on return (PseudoC: return arg1).
    /** Increment drop notice counter word (+0x6e). */
    incrementDropNoticeCount(): any {
      this.dropNoticeCount = ((this.dropNoticeCount + 1) << 16) >> 16;
      return this;
    }

    // Original: sub_45b600 at 0x45b600
    // Slot 0x48df50+0x74. thiscall, ret 4: (int8)+0x71 = low byte of s0. Returns al-only (the stored byte); the
    // upper 24 bits of eax are the caller's stale eax (0x45b603 push eax does not change it).
    /** Set id of peer chosen to resupply this dropped player's turns (+0x71). */
    setRecoveryPeerId(id: any): any {
      const idByte = (id << 24) >> 24;
      this.recoveryPeerId = idByte;
      return idByte;
    }

    // Original: sub_45b620 at 0x45b620
    // Slot 0x48df50+0x78. thiscall: returns the byte at +0x71.
    /** Return id of peer resupplying this dropped player's turns (+0x71). */
    getRecoveryPeerId(): any {
      // mov al, byte [eax+0x71]. _abi.json returns "eax": the upper 24 bits of eax are the object pointer's.
      // UNVERIFIED: that pointer part is not modelled (JS returns the int8 only); a caller that uses the upper bits
      // must be marked there.
      return this.recoveryPeerId;
    }

    // Original: sub_45b640 at 0x45b640
    // Slot 0x48df50+0x80. thiscall: returns the word at +0x72.
    /** Return drop reason word (+0x72). */
    getDropReason(): any {
      // mov ax, word [eax+0x72]. _abi.json returns "eax": the upper 16 bits of eax are the high half of the
      // object pointer. UNVERIFIED: not modelled (JS returns the int16 only); a caller that uses them must be marked.
      return this.dropReason;
    }

    // Original: sub_45b660 at 0x45b660
    // Slot 0x48df50+0x84. thiscall, ret 4: (int16)+0x72 = low word of s0. Returns ax-only (the stored word); the
    // upper 16 bits of eax are the caller's stale eax.
    /** Store drop reason word (+0x72). */
    setDropReason(reason: any): any {
      const reasonWord = lo16s(reason);
      this.dropReason = reasonWord;
      return reasonWord;
    }

    // Original: sub_45b680 at 0x45b680
    // Slot 0x48df50+0x8c. thiscall: returns the dword at +0x64.
    /** Return tick of the last send (+0x64). */
    getLastSendTime(): any {
      return this.lastSendTick | 0;
    }

    // Original: sub_45b6a0 at 0x45b6a0
    // Slot 0x48df50+0x9c. thiscall: returns the word at +0x74.
    /** Return mark word set while rebuilding from the player table (+0x74). */
    isListed(): any {
      // mov ax, word [eax+0x74]. _abi.json returns "eax": the upper 16 bits of eax are the high half of the
      // object pointer. UNVERIFIED: not modelled (JS returns the int16 only); a caller that uses them must be marked.
      return this.listedMark;
    }

    // Original: sub_45b6c0 at 0x45b6c0
    // Slot 0x48df50+0xa0. thiscall, ret 4: (int16)+0x74 = low word of s0. Returns ax-only (the stored word); the
    // upper 16 bits of eax are the caller's stale eax.
    /** Set player-table mark word (+0x74); unmarked slots get deleted. */
    setListed(value: any): any {
      const flag = lo16s(value);
      this.listedMark = flag;
      return flag;
    }

    // Original: sub_45aa34 at 0x45aa34
    // Ctor. __thiscall (ecx = this), 4 stack slots (ret 0x10): s0 = id (byte), s1 = host string (char*, inet_addr),
    // s2 = port (dword push, htons reads the low word), s3 = byte stored at +0x89.
    /** Constructor (CNetPlayerSlot). */
    initNetPlayerSlotFromHost(id: any, host: any, port: any, senderId: any): any {
      this.initRefItem(0);                               // CRefItem ctor
      this.outgoingQueue.initList();                        // CList ctor
      this.unackedList.initList();
      this.receivedList.initList();
      this.turnPacketList.initList();
      this.archivedTurnList.initList();
      setClass(this, CNetPlayerSlot);
      this.playerId = (id << 24) >> 24;
      this.localPlayerId = (senderId << 24) >> 24;
      this.nextSendSeq = 1;
      this.lastInOrderSeq = 0;
      this.lastReceiveTick = readTickCount() | 0;
      this.turnEndCount = 0;
      memset(this.peerAddress, 0, 0x10);
      this.peerAddress.field_0x0 = 2;
      this.peerAddress.field_0x2 = Ordinal_WSOCK32_9(port) & 0xffff;
      this.peerAddress.field_0x4 = Ordinal_WSOCK32_10(host) >>> 0;
      let flag: any = 1;
      this.inGameFlag = flag;
      this.connectedFlag = flag;
      this.dropNoticeCount = 0;
      flag = (flag >> 8) & 0xff;
      this.dropTurn = (flag << 24) >> 24;
      this.recoveryPeerId = (flag << 24) >> 24;
      // jmp 0x45ab18 (loop body first). k = (ebx - edi) / 4.
      let k: any = 0;
      do {
        this.roundTripSamples[k] = 0x3e8;
        this.pingSendTimes[k] = -1000;
        k = k + 1;
      } while (ugt(0x28, Math.imul(k, 4)));             // &+0xdc > ebx, unsigned
      this.pingRingIndex = 0;
      return this;
    }

    // Original: sub_45ab40 at 0x45ab40
    // Ctor. __thiscall (ecx = this), 6 stack slots (ret 0x18): s0 = id (byte), s1..s4 = SOCKADDR_IN by value (4 dwords:
    // s1 = sin_family | sin_port << 16, s2 = sin_addr, s3/s4 = sin_zero[0..3]/[4..7]), s5 = byte stored at +0x89.
    /** Constructor (CNetPlayerSlot). */
    initNetPlayerSlot(id: any, familyPort: any, addr: any, zero0: any, zero1: any, senderId: any): any {
      this.initRefItem(0);                            // CRefItem ctor
      // ecx after sub_4176c0 is still this: sub_4176c0 uses edx only, disasm 0x4176c0..0x4176dc
      this.outgoingQueue.initList();                     // CList ctor
      this.unackedList.initList();
      this.receivedList.initList();
      this.turnPacketList.initList();
      this.archivedTurnList.initList();
      setClass(this, CNetPlayerSlot);
      this.playerId = (id << 24) >> 24;
      this.localPlayerId = (senderId << 24) >> 24;
      this.nextSendSeq = 1;
      this.lastInOrderSeq = 0;
      const tick = readTickCount();
      this.lastReceiveTick = tick | 0;
      this.turnEndCount = 0;
      // 4 x movsd (16-byte copy into the nested
      // SOCKADDR_IN at +0x78)
      const sockAddr = this.peerAddress;
      sockAddr.field_0x0 = lo16u(familyPort);                        // movsd -> +0x78 sin_family (low word of slot 1)
      sockAddr.field_0x2 = hi16u(familyPort);                        // movsd -> +0x7a sin_port (high word of slot 1)
      sockAddr.field_0x4 = addr >>> 0;                         // movsd -> +0x7c sin_addr
      wr32(sockAddr.field_0x8, 0, zero0);                       // movsd -> +0x80 sin_zero[0..3]
      wr32(sockAddr.field_0x8, 4, zero1);                       // movsd -> +0x84 sin_zero[4..7]
      let flag: any = 1;
      this.inGameFlag = flag;
      this.connectedFlag = flag;
      this.dropNoticeCount = 0;
      flag = (flag >> 8) & 0xff;
      this.dropTurn = (flag << 24) >> 24;
      this.recoveryPeerId = (flag << 24) >> 24;
      // k = (ebx - [ebp-0xc]) / 4.
      let k: any = 0;
      do {
        this.roundTripSamples[k] = 0x3e8;
        this.pingSendTimes[k] = -1000;
        k = k + 1;
      } while (ugt(0x28, Math.imul(k, 4)));
      this.pingRingIndex = 0;
      return this;
    }

    vt8(...args: any[]): any { return (this as any).sendPacket(...args); }   // call sites not yet resolved


    vt10(...args: any[]): any { return (this as any).peekOutgoingPacket(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).markHeadSent(...args); }   // call sites not yet resolved







    vt30(...args: any[]): any { return (this as any).clearTurnHistory(...args); }   // call sites not yet resolved

    vt34(...args: any[]): any { return (this as any).archiveTurnPacket(...args); }   // call sites not yet resolved

    vt38(...args: any[]): any { return (this as any).getUnackedCount(...args); }   // call sites not yet resolved

    vt3c(...args: any[]): any { return (this as any).getAddress(...args); }   // call sites not yet resolved

    vt40(...args: any[]): any { return (this as any).setSenderId(...args); }   // call sites not yet resolved

    vt44(...args: any[]): any { return (this as any).getPlayerId(...args); }   // call sites not yet resolved




    vt58(...args: any[]): any { return (this as any).isInGame(...args); }   // call sites not yet resolved
















}
