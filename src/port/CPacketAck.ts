// A UDP game packet with reliable-delivery header (sequence, player id, ack number, resend count, send ticks)
// and the peer's SOCKADDR_IN; also builds and parses the text control messages ("-1 ...", "-2 ...") of the
// network protocol. Base CPacket.
// The payload is u8[0x100]: [0] is the length byte, the text starts at [1] (payload.subarray(1)).
// peerAddress is a nested SOCKADDR_IN (field_0x0 family, field_0x2 port, field_0x4 address, field_0x8 u8[8]
// zero bytes); the original's four-dword copies of it are field-by-field copies here.
// Original: vtable 0x48df48, size 0x134.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { highUint16, localRef, rd16s, rd32, uint16, wr16, wr32 } from "../runtime/mem.js";
import { CNetPlayerSlot, CPacket, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove, memset, sprintf, sscanf, strlen } from "./crt.js";
import { readTickCount } from "./gameTime.js";
// </imports>

// vtable 0x48df48
export class CPacketAck extends CPacket {
    // Original: sub_45b410 at 0x45b410
    // Deleting destructor.
    destroy(flags: any) {
            this.destructPacketAck();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45a000 at 0x45a000
    // peerAddress is left uninitialised.
    /** Constructor (CPacketAck). */
    initPacketAck(): any {
        this.initPacket();
        setClass(this, CPacketAck);
        const zero = 0;
        this.sequence = zero;
        this.playerId = zero;
        this.ackNumber = zero;
        this.lastSendTick = readTickCount() | 0;
        this.resendCount = 0;
        this.firstSendTick = 0;
        return this;
    }

    // Original: sub_45a050 at 0x45a050
    // Takes a SOCKADDR_IN by value as its four dwords (sin_family | sin_port << 16, sin_addr, sin_zero[0..3],
    // sin_zero[4..7]).
    /** Constructor (CPacketAck). */
    initPacketAckFromAddr(familyPort: any, ipAddr: any, sinZeroLo: any, sinZeroHi: any): any {
        this.initPacket();
        setClass(this, CPacketAck);
        const zero = 0;
        this.sequence = zero;
        this.playerId = zero;
        this.ackNumber = zero;
        // 16-byte copy into the nested SOCKADDR_IN
        const dstAddr = this.peerAddress;
        dstAddr.field_0x0 = uint16(familyPort);                               // sin_family
        dstAddr.field_0x2 = highUint16(familyPort);                               // sin_port
        dstAddr.field_0x4 = ipAddr >>> 0;                                // sin_addr
        wr32(dstAddr.field_0x8, 0, sinZeroLo);                              // sin_zero[0..3]
        wr32(dstAddr.field_0x8, 4, sinZeroHi);                              // sin_zero[4..7]
        this.lastSendTick = readTickCount() | 0;
        this.resendCount = 0;
        this.firstSendTick = 0;
        return this;
    }

    // Original: sub_45a0b0 at 0x45a0b0
    // Returns the CPacket destructor's result.
    /** Destructor (CPacketAck); does not free the object. */
    destructPacketAck(): any {
        setClass(this, CPacketAck);
        return this.destructPacket();
    }

    // Original: sub_442dd3 at 0x442dd3
    // Builds "-1 %ld %d %ld\n" with type 0xb, (short)playerId, sendTick. A CPacket builder.
    /** Formats a "-1" type-11 ping message with player id and send tick into the payload. */
    buildPingRequest(playerId: any, sendTick: any) {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        // "-1 %ld %d %ld\n"
        sprintf(body, "-1 %ld %d %ld\n", 0xb, (playerId << 16) >> 16, sendTick);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_442e25 at 0x442e25
    // Builds "-1 %ld %d %ld\n" with type 0xc, (short)playerId, echoedTick. A CPacket builder.
    /** Formats a "-1" type-12 ping reply echoing the received tick into the payload. */
    buildPingReply(playerId: any, echoedTick: any) {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        // "-1 %ld %d %ld\n"
        sprintf(body, "-1 %ld %d %ld\n", 0xc, (playerId << 16) >> 16, echoedTick);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a0d0 at 0x45a0d0
    // Refreshes lastSendTick; sets firstSendTick only while it is <= 0 (signed). Returns the last tick read.
    /** Records the current tick as last-send time and as first-send time if not yet set. */
    stampSendTimes() {
        let tick = readTickCount() | 0;
        this.lastSendTick = tick;
        if (!((this.firstSendTick | 0) > 0)) {
            tick = readTickCount() | 0;
            this.firstSendTick = tick;
        }
        return tick;
    }

    // Original: sub_45a0f8 at 0x45a0f8
    /** Returns the last-send tick. */
    getLastSendTick() {
        return this.lastSendTick;
    }

    // Original: sub_45a110 at 0x45a110
    // Length >= 6 (signed) and the text starts with "-2".
    /** Returns 1 if the payload is at least 6 bytes and starts with the "-2" control prefix. */
    isAckControlMessage() {
        if ((this.payloadLength | 0) >= 6) {
            if (this.payload[1] === 0x2d) {
                if (this.payload[2] === 0x32) {
                    return 1;
                }
            }
        }
        return 0;
    }

    // Original: sub_45a133 at 0x45a133
    // Builds "-2 %ld\n" with type 0xa.
    /** Formats a "-2" type-10 join request control message into the payload. */
    buildJoinRequest() {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "-2 %ld\n", 0xa);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a180 at 0x45a180
    // Builds "-2 %ld %u\n" with type 0xb, (unsigned char)assignedPlayerId.
    /** Formats a "-2" type-11 join-accepted control message carrying the assigned player id. */
    buildJoinAccepted(assignedPlayerId: any) {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "-2 %ld %u\n", 0xb, assignedPlayerId & 0xff);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a1d0 at 0x45a1d0
    // Builds "-2 %ld %u %u %d\n" with type 0xe, (uchar)droppedPlayerId, (schar)turnSequence, (short)reason.
    /** Formats a "-2" type-14 control message announcing a dropped player and the reason. */
    buildPlayerDroppedNotice(droppedPlayerId: any, turnSequence: any, reason: any) {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        // "-2 %ld %u %u %d\n"
        sprintf(body, "-2 %ld %u %u %d\n", 0xe, droppedPlayerId & 0xff, (turnSequence << 24) >> 24, (reason << 16) >> 16);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a280 at 0x45a280
    // Builds "-2 %ld %u %u\n" with type 0xf, (uchar)senderId, (uchar)targetId, then appends after the text's NUL
    // a length byte and the payload of innerPacket.
    /** Formats a "-2" type-15 message and appends another packet's length and payload after it. */
    buildRelayedPacket(senderId: any, targetId: any, innerPacket: any) {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        // "-2 %ld %u %u\n"
        sprintf(body, "-2 %ld %u %u\n", 0xf, senderId & 0xff, targetId & 0xff);
        const headerLen = strlen(body);
        let value = innerPacket.getPayloadLength();
        const headerOff = (headerLen << 16) >> 16;
        this.payload[headerOff + 2] = value & 0xff;
        value = innerPacket.getPayloadLength();
        const innerLen = value;
        value = innerPacket.getPayloadBuffer();
        // UNVERIFIED: the original can overflow payload here (the inner length is not checked against the space left)
        memmove(this.payload.subarray(headerOff + 3), value, innerLen);
        value = innerPacket.getPayloadLength();
        const bodyLen = strlen(body);
        let lenByte = (value + bodyLen) & 0xff;
        lenByte = (lenByte + 2) & 0xff;
        this.payload[0] = lenByte;
        value = ((lenByte << 24) >> 24) + 1;
        this.payloadLength = value;
        return value;
    }

    // Original: sub_45a3a4 at 0x45a3a4
    // Builds "-2 %ld\n" with type 0xd.
    /** Formats a "-2" type-13 reply telling a joining client the game is full. */
    buildGameFullReply() {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "-2 %ld\n", 0xd);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a3f0 at 0x45a3f0
    // Builds "%d 0 %d\n" with 7, (short)playerId.
    /** Formats a host "%d 0 %d" type-7 player-quit message for the given player id. */
    buildHostPlayerQuitMessage(playerId: any) {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "%d 0 %d\n", 7, (playerId << 16) >> 16);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a490 at 0x45a490
    // Builds "%d 0 %d\n" with 0x13, (short)playerId.
    /** Formats a host "%d 0 %d" type-19 message for the given player id. */
    buildHostType19Message(playerId: any) {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "%d 0 %d\n", 0x13, (playerId << 16) >> 16);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a4e0 at 0x45a4e0
    // The first argument is never read. Builds "%d %d\n" with 5, (signed char)nextSequence.
    /** Formats a type-5 "%d %d" message carrying the next turn sequence byte. */
    buildTurnSequenceMessage(unused1: any, nextSequence: any) {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "%d %d\n", 5, (nextSequence << 24) >> 24);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a600 at 0x45a600
    // The first argument is never read; slotList is a CList of CNetPlayerSlot items. Builds "-2 %ld\n" with type
    // 0xc, then after the text's NUL the item count (word) and for each item its id byte and its 16-byte SOCKADDR_IN.
    /** Formats a "-2" type-12 message followed by slot count and each slot's id and address. */
    buildPlayerTable(unused1: any, slotList: any) {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "-2 %ld\n", 0xc);
        let value: any = strlen(body);
        // the original keeps the offset in a 16-bit register
        let offset = (value + 2) & 0xffff;
        value = slotList.getCount();
        wr16(this.payload, (offset << 16) >> 16, value & 0xffff);
        offset = (offset + 2) & 0xffff;
        value = slotList.moveFirst();
        let slot: any = value;
        while (slot !== 0) {
            value = slot.getPlayerId();
            // UNVERIFIED: the original can overflow payload here (this byte store and the 0x10-byte copy): the offset
            // grows by 1 + 0x10 per item with no bound against 0x100, so writes past the payload would hit payloadLength
            // and the rest of the object. Ported literally, no bounds check.
            this.payload[(offset << 16) >> 16] = value & 0xff;
            offset = (offset + 1) & 0xffff;
            value = slot.getAddress();
            // src is the item's nested SOCKADDR_IN struct object and dst a byte view: memmove serializes its 16 bytes
            // little-endian.
            memmove(this.payload.subarray((offset << 16) >> 16), value, 0x10);
            offset = (offset + 0x10) & 0xffff;
            value = slotList.moveNext();
            slot = value;
        }

        this.payload[0] = offset & 0xff;
        this.payloadLength = ((offset << 16) >> 16) + 1;
        return value;
    }

    // Original: sub_45a6b5 at 0x45a6b5
    // sscanf(text, "%*d %ld") and returns the second number of the text.
    /** Parses and returns the second number of the payload text (the control message type). */
    parseControlType() {
        // UNVERIFIED: the local is stack-uninitialised in the original; it stays 0 here if sscanf assigns nothing
        const typeRef = localRef(0);
        sscanf(this.payload.subarray(1), "%*d %ld", typeRef);
        return typeRef.get();
    }

    // Original: sub_45a8a1 at 0x45a8a1
    // Only the low byte of the original's result is meaningful.
    /** Returns the player id byte. */
    getPlayerId() {
        return this.playerId;
    }

    // Original: sub_45a8b5 at 0x45a8b5
    /** Returns the sequence number. */
    getSequence() {
        return this.sequence;
    }

    // Original: sub_45a8d0 at 0x45a8d0
    /** Returns the acknowledgement number. */
    getAckNumber() {
        return this.ackNumber;
    }

    // Original: sub_45a8e4 at 0x45a8e4
    // Only the low byte of playerId is read. Returns ackNumber.
    /** Sets the sequence number, player id byte and ack number fields. */
    setHeader(sequence: any, playerId: any, ackNumber: any) {
        this.sequence = sequence | 0;
        this.playerId = (playerId << 24) >> 24;
        this.ackNumber = ackNumber | 0;
        return ackNumber;
    }

    // Original: sub_45a932 at 0x45a932
    /** Copies the embedded peer SOCKADDR_IN into outAddr and returns outAddr. */
    copyAddressTo(outAddr: any) {
        const srcAddr = this.peerAddress;
        outAddr.field_0x0 = srcAddr.field_0x0;                            // family
        outAddr.field_0x2 = srcAddr.field_0x2;                            // port
        outAddr.field_0x4 = srcAddr.field_0x4;                            // address
        outAddr.field_0x8.set(srcAddr.field_0x8);                         // zero bytes
        return outAddr;
    }

    // Original: sub_45a956 at 0x45a956
    // Returns the temporary SOCKADDR_IN filled by copyAddressTo (a stack local in the original).
    /** Copies payload, length, header fields and peer address from another CPacketAck. */
    assignFromPacketAck(source: any) {
        const len = source.getPayloadLength();
        const data = source.getPayloadBuffer();
        this.setPayloadBytes(data, len);
        let value = source.getPayloadLength();
        this.payloadLength = value | 0;
        value = source.getSequence();
        this.sequence = value | 0;
        value = source.getPlayerId();
        this.playerId = (value << 24) >> 24;
        value = source.getAckNumber();
        this.ackNumber = value | 0;
        const addrBuf = zeroInit({}, 'SOCKADDR_IN');               // local SOCKADDR_IN, filled by copyAddressTo
        value = source.copyAddressTo(addrBuf);
        const srcAddr = value;
        const dstAddr = this.peerAddress;
        dstAddr.field_0x0 = srcAddr.field_0x0;                            // family
        dstAddr.field_0x2 = srcAddr.field_0x2;                            // port
        dstAddr.field_0x4 = srcAddr.field_0x4;                            // address
        dstAddr.field_0x8.set(srcAddr.field_0x8);                         // zero bytes
        return value;
    }

    // Original: sub_45a9d0 at 0x45a9d0
    // Returns the length.
    /** Copies only the payload bytes and length from another packet. */
    assignPayloadFrom(source: any) {
        const len = source.getPayloadLength();
        const data = source.getPayloadBuffer();
        this.setPayloadBytes(data, len);
        const newLen = source.getPayloadLength();
        this.payloadLength = newLen | 0;
        return newLen;
    }

    // Original: sub_45b3d0 at 0x45b3d0
    // Returns ackNumber.
    /** Stores the acknowledgement number. */
    setAckNumber(ackNumber: any) {
        this.ackNumber = ackNumber | 0;
        return ackNumber;
    }

    // Original: sub_45b3f0 at 0x45b3f0
    // Returns this.
    /** Increments the resend counter byte. */
    incrementResendCount() {
        this.resendCount = ((this.resendCount + 1) << 24) >> 24;
        return this;
    }

    // Original: sub_45b6e0 at 0x45b6e0
    // Only the low byte of the original's result is meaningful.
    /** Returns the resend counter byte. */
    getResendCount() {
        return this.resendCount;
    }

    // Original: sub_45a230 at 0x45a230
    // A CPacket method. Parses the payload text with "%*d %*ld %u %u %d" into three dword locals and stores their
    // low byte / byte / word in the out-refs.
    /** Parses a type-14 drop notice payload into slot id, drop turn and reason out-refs. */
    readPlayerDroppedNotice(outSlotId: any, outDropTurn: any, outReason: any) {
      // UNVERIFIED: the three locals are uninitialised stack dwords; when sscanf assigns fewer than three
      // fields the original stores stack garbage. The cells start at 0 here.
      const slotRef = localRef(0);
      const turnRef = localRef(0);
      const reasonRef = localRef(0);
      let retVal = sscanf(this.payload.subarray(1), "%*d %*ld %u %u %d", slotRef, turnRef, reasonRef);
      retVal = (retVal & ~0xff) | (slotRef.get() & 0xff);
      outSlotId.set(slotRef.get() & 0xff);
      retVal = (retVal & ~0xff) | (turnRef.get() & 0xff);
      outDropTurn.set(turnRef.get() & 0xff);
      retVal = (retVal & ~0xffff) | (reasonRef.get() & 0xffff);
      outReason.set(reasonRef.get() & 0xffff);
      // upper half of the sscanf result | the word; the only caller does not read it
      return retVal | 0;
    }

    // Original: sub_45a320 at 0x45a320
    // A CPacket method. Parses "%*d %*ld %u %u", then builds a CPacketAck and loads it from the bytes that follow
    // the text's NUL: length byte at payload[2 + len], data from payload[3 + len]. Returns the new packet.
    /** Parses a type-15 relay header and returns a new CPacketAck built from the embedded bytes. */
    unwrapRelayedPacket(outRecoveryPeerId: any, outSlotId: any) {
      // UNVERIFIED: the two locals are uninitialised stack dwords (garbage if sscanf does not assign them).
      const peerRef = localRef(0);
      const slotRef = localRef(0);
      const text = this.payload.subarray(1);
      sscanf(text, "%*d %*ld %u %u", peerRef, slotRef);
      outRecoveryPeerId.set(peerRef.get() & 0xff);
      outSlotId.set(slotRef.get() & 0xff);
      const textLen = strlen(text);
      let ack = new CPacketAck().initPacketAck();
      const textOff = (textLen << 16) >> 16;
      const len = (this.payload[2 + textOff] << 24) >> 24;
      // (called even when the new packet is NULL, as in the original)
      ack.setPayloadBytes(this.payload.subarray(3 + textOff), len);
      return ack;
    }

    // Original: sub_45a6e0 at 0x45a6e0
    // A CPacket method. Parses "%*d %*ld %u" and stores the low byte of the value.
    /** Parses the third payload field ("%*d %*ld %u") into a player id byte out-ref. */
    readControlPlayerId(outPlayerId: any) {
      // UNVERIFIED: the local is an uninitialised stack dword (garbage if sscanf does not assign it).
      const idRef = localRef(0);
      let result = sscanf(this.payload.subarray(1), "%*d %*ld %u", idRef);
      result = (result & ~0xff) | (idRef.get() & 0xff);
      outPlayerId.set(idRef.get() & 0xff);
      return result | 0;
    }

    // Original: sub_45a710 at 0x45a710
    // A CPacket method; comm is the CCUDPGameCommunication. Rebuilds its player-slot list (CNetPlayerSlot items)
    // from a player-table packet: clears every slot's listed flag, then for each of the records after the text
    // (word count; each record = id byte + 16-byte SOCKADDR_IN) marks the slot found by id or creates one, then
    // deletes the slots that stayed unmarked.
    /** Rebuilds the comm's player-slot list from a type-12 player table packet. */
    applyPlayerTable(comm: any, ownPlayerId: any) {
      let retVal = comm.getSlotList();
      const slotList = retVal;
      retVal = slotList.moveFirst();
      let slotItem = retVal;
      // first pass: unmark every slot
      while (slotItem !== 0) {
        slotItem.setListed(0);
        retVal = slotList.moveNext();
        slotItem = retVal;
      }
      retVal = strlen(this.payload.subarray(1));
      retVal = (retVal + 2) | 0;
      let readPos = retVal & 0xffff;
      retVal = (retVal << 16) >> 16;
      const recordCount = rd16s(this.payload, retVal);
      readPos = (readPos + 2) & 0xffff;
      let recordIndex = 0;
      let slotId = 0;
      let searchId = 0;
      if (recordCount > 0) {
        for (;;) {
          const recId = this.payload[(readPos << 16) >> 16];
          slotId = recId;
          readPos = (readPos + 1) & 0xffff;
          retVal = comm.findSlotById(recId);
          slotItem = retVal;
          if (slotItem !== 0) {
            slotItem.setListed(1);
          } else {
            searchId = (slotId - 1) & 0xff;
            if (slotItem === 0) {
              // search downward for an id that has a slot
              do {
                retVal = comm.findSlotById(searchId);
                slotItem = retVal;
                searchId = (searchId - 1) & 0xff;
              } while (slotItem === 0);
            }
            let newSlot = new CNetPlayerSlot();
            const off = (readPos << 16) >> 16;
            // the 16 payload bytes are the by-value SOCKADDR_IN, passed as four dwords
            newSlot = newSlot.initNetPlayerSlot(slotId, rd32(this.payload, off), rd32(this.payload, off + 4),
              rd32(this.payload, off + 8), rd32(this.payload, off + 0xc), ownPlayerId);
            slotList.insertItem(5, newSlot);
            newSlot.setListed(1);
          }
          readPos = (readPos + 0x10) & 0xffff;
          recordIndex = (recordIndex + 1) & 0xffff;
          if (!(((recordIndex << 16) >> 16) < recordCount)) break;
        }
      }
      // second pass: delete the slots that stayed unmarked
      retVal = slotList.moveFirst();
      slotItem = retVal;
      if (slotItem !== 0) {
        do {
          retVal = slotItem.isListed();
          if ((retVal & 0xffff) === 0) {
            retVal = slotList.removeCurrent();
            if (slotItem !== 0) {
              retVal = slotItem.destroy(1);
            }
            retVal = slotList.moveFirst();
          }
          retVal = slotList.moveNext();
          slotItem = retVal;
        } while (slotItem !== 0);
      }
      // the last navigate result (0)
      return retVal;
    }

    // Original: sub_45a908 at 0x45a908
    /** Copies a CPacketAck's sequence, player id byte and ack sequence into out-refs. */
    readHeader(outSequence: any, outPlayerId: any, outAckSequence: any) {
      outSequence.set(this.sequence);
      outPlayerId.set(this.playerId);
      const ackSeq = this.ackNumber;
      outAckSequence.set(ackSeq);
      return ackSeq;
    }

    // Original: sub_45aa08 at 0x45aa08
    // No direct call site. firstSendTick counts as set when > 0 (signed).
    /** Returns ticks elapsed since the packet's first-send tick, or 0 if never sent. */
    getTicksSinceFirstSend() {
      if (!(this.firstSendTick > 0)) {
        return 0;
      }
      const now = readTickCount();
      return (now - this.firstSendTick) | 0;
    }
}

