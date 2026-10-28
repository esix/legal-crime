// A UDP game packet with reliable-delivery header (sequence, player id, ack number, resend count, send ticks)
// and the peer's SOCKADDR_IN; also builds and parses the text control messages ("-1 ...", "-2 ...") of the
// network protocol. Base CPacket.
// Game packets (CGameOutput_Text streams) are text too: their first number is the FACTORY_ID of the control or
// command they carry, followed by its fields (see isTurnAck / isTurnBegin / isSetupControl in CPacket).
// The payload is u8[0x100]: [0] is the length byte, the text starts at [1] (payload.subarray(1)).
// peerAddress is a nested SOCKADDR_IN (sinFamily, sinPort, sinAddr, sinZero u8[8]
// zero bytes); the original's four-dword copies of it are field-by-field copies here.
// Original: vtable 0x48df48, size 0x134.
// <imports>
import { highUint16, int16, int8, rd16s, rd32, uint16, wr16, wr32 } from "../runtime/mem.ts";
import { CNetPlayerSlot, CONTROL_MSG, CPacket, setClass, SockAddrIn } from "./classes.ts";
import { crtOperatorDelete, format, memmove, scanText, strlen } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { FACTORY_ID, LIST_INSERT } from "./ids.ts";
import { storeText } from "./packets.ts";
import type { CCUDPGameCommunication, CList } from "./classes.ts";
// </imports>

// Link control message types: the number after the "-2" of a link control message (isLinkControlMessage,
// parseControlType). They manage the connections of the UDP game communication (CCUDPGameCommunication
// .dispatchControlPacket on the host and the joining side, CCUDPGameServerComm.applyControlPacket).
export const LINK_CONTROL_MSG = {
    JOIN_REQUEST: 0xa,
    JOIN_ACCEPTED: 0xb,           // the player id the host assigned
    PLAYER_TABLE: 0xc,            // the slot count, then each slot's id and address
    GAME_FULL: 0xd,
    PLAYER_DROPPED: 0xe,          // the dropped player's id, the drop turn and the reason
    RELAY: 0xf,                   // a turn packet relayed for a dropped player
} as const;

// vtable 0x48df48
export class CPacketAck extends CPacket {
    declare sequence: number;
    declare playerId: number;
    declare ackNumber: number;
    declare resendCount: number;
    declare peerAddress: SockAddrIn;
    declare lastSendTick: number;
    declare firstSendTick: number;
    // Original: sub_45b410 at 0x45b410
    // Deleting destructor.
    destroy(flags: number) {
            this.destructPacketAck();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45a000 at 0x45a000
    // peerAddress is left uninitialised.
    /** Constructor (CPacketAck). */
    initPacketAck(): this {
        this.initPacket();
        setClass(this, CPacketAck);
        this.sequence = 0;
        this.playerId = 0;
        this.ackNumber = 0;
        this.lastSendTick = readTickCount() | 0;
        this.resendCount = 0;
        this.firstSendTick = 0;
        return this;
    }

    // Original: sub_45a050 at 0x45a050
    // Takes a SOCKADDR_IN by value as its four dwords (sin_family | sin_port << 16, sin_addr, sin_zero[0..3],
    // sin_zero[4..7]).
    /** Constructor (CPacketAck). */
    initPacketAckFromAddr(familyPort: number, ipAddr: number, sinZeroLo: number, sinZeroHi: number): this {
        this.initPacket();
        setClass(this, CPacketAck);
        this.sequence = 0;
        this.playerId = 0;
        this.ackNumber = 0;
        // 16-byte copy into the nested SOCKADDR_IN
        const dstAddr = this.peerAddress;
        dstAddr.sinFamily = uint16(familyPort);                               // sin_family
        dstAddr.sinPort = highUint16(familyPort);                               // sin_port
        dstAddr.sinAddr = ipAddr >>> 0;                                // sin_addr
        wr32(dstAddr.sinZero, 0, sinZeroLo);                              // sin_zero[0..3]
        wr32(dstAddr.sinZero, 4, sinZeroHi);                              // sin_zero[4..7]
        this.lastSendTick = readTickCount() | 0;
        this.resendCount = 0;
        this.firstSendTick = 0;
        return this;
    }

    // Original: sub_45a0b0 at 0x45a0b0
    // Returns the CPacket destructor's result.
    /** Destructor (CPacketAck); does not free the object. */
    destructPacketAck(): this {
        setClass(this, CPacketAck);
        return this.destructPacket();
    }

    // Original: sub_442dd3 at 0x442dd3
    // Builds "-1 %ld %d %ld\n" with CONTROL_MSG.PING, (short)playerId, sendTick. A CPacket builder.
    /** Formats a PING control message with player id and send tick into the payload. */
    buildPingRequest(playerId: number, sendTick: number) {
        return this.setPayloadMessage(format("-1 %ld %d %ld\n", CONTROL_MSG.PING, int16(playerId), sendTick));
    }

    // Original: sub_442e25 at 0x442e25
    // Builds "-1 %ld %d %ld\n" with CONTROL_MSG.PING_REPLY, (short)playerId, echoedTick. A CPacket builder.
    /** Formats a PING_REPLY control message echoing the received tick into the payload. */
    buildPingReply(playerId: number, echoedTick: number) {
        return this.setPayloadMessage(format("-1 %ld %d %ld\n", CONTROL_MSG.PING_REPLY, int16(playerId), echoedTick));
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
    isLinkControlMessage() {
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
    // Builds "-2 %ld\n" with LINK_CONTROL_MSG.JOIN_REQUEST.
    /** Formats a JOIN_REQUEST link control message into the payload. */
    buildJoinRequest() {
        return this.setPayloadMessage(format("-2 %ld\n", LINK_CONTROL_MSG.JOIN_REQUEST));
    }

    // Original: sub_45a180 at 0x45a180
    // Builds "-2 %ld %u\n" with LINK_CONTROL_MSG.JOIN_ACCEPTED, (unsigned char)assignedPlayerId.
    /** Formats a JOIN_ACCEPTED link control message carrying the assigned player id. */
    buildJoinAccepted(assignedPlayerId: number) {
        return this.setPayloadMessage(format("-2 %ld %u\n", LINK_CONTROL_MSG.JOIN_ACCEPTED, assignedPlayerId & 0xff));
    }

    // Original: sub_45a1d0 at 0x45a1d0
    // Builds "-2 %ld %u %u %d\n" with LINK_CONTROL_MSG.PLAYER_DROPPED, (uchar)droppedPlayerId, (schar)turnSequence,
    // (short)reason.
    /** Formats a PLAYER_DROPPED link control message announcing a dropped player and the reason. */
    buildPlayerDroppedNotice(droppedPlayerId: number, turnSequence: number, reason: number) {
        return this.setPayloadMessage(format("-2 %ld %u %u %d\n", LINK_CONTROL_MSG.PLAYER_DROPPED, droppedPlayerId & 0xff, int8(turnSequence), int16(reason)));
    }

    // Original: sub_45a280 at 0x45a280
    // Builds "-2 %ld %u %u\n" with LINK_CONTROL_MSG.RELAY, (uchar)senderId, (uchar)targetId, then appends after the text's NUL
    // a length byte and the payload of innerPacket.
    /** Formats a RELAY link control message and appends another packet's length and payload after it. */
    buildRelayedPacket(senderId: number, targetId: number, innerPacket: CPacket) {
        this.payload.fill(0);
        const headerLength = storeText(this.payload, 1, format("-2 %ld %u %u\n", LINK_CONTROL_MSG.RELAY, senderId & 0xff, targetId & 0xff));
        const innerLength = innerPacket.getPayloadLength();
        this.payload[headerLength + 2] = innerLength & 0xff;
        // Original bug: the original can overflow payload here (the inner length is not checked against the space
        // left); here memmove throws at the end of the payload.
        memmove(this.payload.subarray(headerLength + 3), innerPacket.getPayloadBuffer(), innerLength);
        // The length byte counts the header text, its NUL, the inner length byte and the inner payload; the payload
        // length is read back from it as a signed byte.
        const lengthByte = (innerLength + headerLength + 2) & 0xff;
        this.payload[0] = lengthByte;
        this.payloadLength = int8(lengthByte) + 1;
        return this.payloadLength;
    }

    // Original: sub_45a3a4 at 0x45a3a4
    // Builds "-2 %ld\n" with LINK_CONTROL_MSG.GAME_FULL.
    /** Formats a GAME_FULL link control reply telling a joining client the game is full. */
    buildGameFullReply() {
        return this.setPayloadMessage(format("-2 %ld\n", LINK_CONTROL_MSG.GAME_FULL));
    }

    // Original: sub_45a3f0 at 0x45a3f0
    // Builds "%d 0 %d\n" with FACTORY_ID.ASSIGN_PLAYER_NUMBER and (short)playerNumber: the game packet of a
    // CAssignPlayerNumberControl (session id 0, the player number), written by hand instead of through the
    // control's writeToStream.
    /** Formats the ASSIGN_PLAYER_NUMBER control packet that gives a player its number. */
    buildAssignPlayerNumberControl(playerNumber: number) {
        return this.setPayloadMessage(format("%d 0 %d\n", FACTORY_ID.ASSIGN_PLAYER_NUMBER, int16(playerNumber)));
    }

    // Original: sub_45a490 at 0x45a490
    // Builds "%d 0 %d\n" with FACTORY_ID.JOIN_CONFIRMED and (short)playerNumber: the game packet of a
    // CJoinConfirmedControl (session id 0, the player number), written by hand.
    /** Formats the JOIN_CONFIRMED control packet for a player number. */
    buildJoinConfirmedControl(playerNumber: number) {
        return this.setPayloadMessage(format("%d 0 %d\n", FACTORY_ID.JOIN_CONFIRMED, int16(playerNumber)));
    }

    // Original: sub_45a4e0 at 0x45a4e0
    // The first argument is never read. Builds "%d %d\n" with FACTORY_ID.TURN_BEGIN and (signed char)nextSequence:
    // the game packet of a CTurnBeginControl for the next turn.
    /** Formats the TURN_BEGIN control packet carrying the next turn sequence byte. */
    buildTurnBeginControl(unused1: number, nextSequence: number) {
        return this.setPayloadMessage(format("%d %d\n", FACTORY_ID.TURN_BEGIN, int8(nextSequence)));
    }

    // Original: sub_45a600 at 0x45a600
    // The first argument is never read; slotList is a CList of CNetPlayerSlot items. Builds "-2 %ld\n" with
    // LINK_CONTROL_MSG.PLAYER_TABLE, then after the text's NUL the item count (word) and for each item its id byte and its 16-byte SOCKADDR_IN.
    /** Formats a PLAYER_TABLE link control message followed by slot count and each slot's id and address. */
    buildPlayerTable(unused1: number, slotList: CList<CNetPlayerSlot>) {
        this.payload.fill(0);
        let value: any = storeText(this.payload, 1, format("-2 %ld\n", LINK_CONTROL_MSG.PLAYER_TABLE));   // any: an offset, then the slot count, slots, player ids and addresses
        // the original keeps the offset in a 16-bit register
        let offset = (value + 2) & 0xffff;
        value = slotList.getCount();
        wr16(this.payload, int16(offset), value & 0xffff);
        offset = (offset + 2) & 0xffff;
        value = slotList.moveFirst();
        let slot: CNetPlayerSlot | 0 = value;
        while (slot !== 0) {
            value = slot.getPlayerId();
            // Original bug: the original can overflow payload here (this byte store and the 0x10-byte copy): the offset
            // grows by 1 + 0x10 per item with no bound against 0x100, so writes past the payload would hit payloadLength
            // and the rest of the object. Ported literally, no bounds check: here a byte store past the payload is
            // dropped and the memmove throws there.
            this.payload[int16(offset)] = value & 0xff;
            offset = (offset + 1) & 0xffff;
            value = slot.getAddress();
            // src is the item's nested SOCKADDR_IN struct object and dst a byte view: memmove serializes its 16 bytes
            // little-endian.
            memmove(this.payload.subarray(int16(offset)), value, 0x10);
            offset = (offset + 0x10) & 0xffff;
            value = slotList.moveNext();
            slot = value;
        }

        this.payload[0] = offset & 0xff;
        this.payloadLength = int16(offset) + 1;
        return value;
    }

    // Original: sub_45a6b5 at 0x45a6b5
    // sscanf(text, "%*d %ld") and returns the second number of the text.
    /** Parses and returns the second number of the payload text (the control message type). */
    parseControlType() {
        // Original bug: the type is an uninitialised local in the original; 0 here if sscanf assigns nothing.
        return scanText(this.payload.subarray(1), "%*d %ld").values[0] ?? 0;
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
    setHeader(sequence: number, playerId: number, ackNumber: number) {
        this.sequence = sequence | 0;
        this.playerId = int8(playerId);
        this.ackNumber = ackNumber | 0;
        return ackNumber;
    }

    // Original: sub_45a932 at 0x45a932
    /** Copies the embedded peer SOCKADDR_IN into outAddr and returns outAddr. */
    copyAddressTo(outAddr: SockAddrIn) {
        const srcAddr = this.peerAddress;
        outAddr.sinFamily = srcAddr.sinFamily;                            // family
        outAddr.sinPort = srcAddr.sinPort;                            // port
        outAddr.sinAddr = srcAddr.sinAddr;                            // address
        outAddr.sinZero.set(srcAddr.sinZero);                         // zero bytes
        return outAddr;
    }

    // Original: sub_45a956 at 0x45a956
    // Returns the temporary SOCKADDR_IN filled by copyAddressTo (a stack local in the original).
    /** Copies payload, length, header fields and peer address from another CPacketAck. */
    assignFromPacketAck(source: CPacketAck) {
        const len = source.getPayloadLength();
        const data = source.getPayloadBuffer();
        this.setPayloadBytes(data, len);
        let value = source.getPayloadLength();
        this.payloadLength = value | 0;
        value = source.getSequence();
        this.sequence = value | 0;
        value = source.getPlayerId();
        this.playerId = int8(value);
        value = source.getAckNumber();
        this.ackNumber = value | 0;
        const addrBuf = new SockAddrIn();                          // local SOCKADDR_IN, filled by copyAddressTo
        const srcAddr = source.copyAddressTo(addrBuf);
        const dstAddr = this.peerAddress;
        dstAddr.sinFamily = srcAddr.sinFamily;                            // family
        dstAddr.sinPort = srcAddr.sinPort;                            // port
        dstAddr.sinAddr = srcAddr.sinAddr;                            // address
        dstAddr.sinZero.set(srcAddr.sinZero);                         // zero bytes
        return srcAddr;
    }

    // Original: sub_45a9d0 at 0x45a9d0
    // Returns the length.
    /** Copies only the payload bytes and length from another packet. */
    assignPayloadFrom(source: CPacket) {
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
    setAckNumber(ackNumber: number) {
        this.ackNumber = ackNumber | 0;
        return ackNumber;
    }

    // Original: sub_45b3f0 at 0x45b3f0
    // Returns this.
    /** Increments the resend counter byte. */
    incrementResendCount() {
        this.resendCount = int8(this.resendCount + 1);
        return this;
    }

    // Original: sub_45b6e0 at 0x45b6e0
    // Only the low byte of the original's result is meaningful.
    /** Returns the resend counter byte. */
    getResendCount() {
        return this.resendCount;
    }

    // Original: sub_45a230 at 0x45a230
    // A CPacket method. Parses the payload text with "%*d %*ld %u %u %d" and keeps the low byte / byte / word.
    // (The original stores them through pointers; its return value is not used.)
    /** Parses a PLAYER_DROPPED notice: slot id, drop turn and reason. */
    readPlayerDroppedNotice(): { slotId: number; dropTurn: number; reason: number } {
      // Original bug: the three values are uninitialised locals in the original (stack garbage where sscanf assigns
      // nothing); 0 here.
      const [slotId = 0, dropTurn = 0, reason = 0] = scanText(this.payload.subarray(1), "%*d %*ld %u %u %d").values;
      return { slotId: slotId & 0xff, dropTurn: dropTurn & 0xff, reason: reason & 0xffff };
    }

    // Original: sub_45a320 at 0x45a320
    // A CPacket method. Parses "%*d %*ld %u %u", then builds a CPacketAck and loads it from the bytes that follow
    // the text's NUL: length byte at payload[2 + len], data from payload[3 + len]. Returns the new packet and the
    // low bytes of the two numbers (which the original stores through pointers).
    /** Parses a RELAY header: the recovery peer and slot ids, and a new CPacketAck of the embedded bytes. */
    unwrapRelayedPacket(): { packet: CPacketAck | 0; recoveryPeerId: number; slotId: number } {
      // Original bug: the two values are uninitialised locals in the original (garbage if sscanf does not assign
      // them); 0 here.
      const text = this.payload.subarray(1);
      const [peerId = 0, slotId = 0] = scanText(text, "%*d %*ld %u %u").values;
      const textLen = strlen(text);
      let ack = new CPacketAck().initPacketAck();
      const textOff = int16(textLen);
      const len = int8(this.payload[2 + textOff]);
      // (called even when the new packet is NULL, as in the original)
      ack.setPayloadBytes(this.payload.subarray(3 + textOff), len);
      return { packet: ack, recoveryPeerId: peerId & 0xff, slotId: slotId & 0xff };
    }

    // Original: sub_45a6e0 at 0x45a6e0
    // A CPacket method. (The original stores the byte through a pointer and returns it merged into the sscanf
    // count; no caller reads that.)
    /** Returns the low byte of the third payload field ("%*d %*ld %u"): a player id. */
    readControlPlayerId(): number {
      // Original bug: the id is an uninitialised local in the original (garbage if sscanf does not assign it); 0 here.
      return (scanText(this.payload.subarray(1), "%*d %*ld %u").values[0] ?? 0) & 0xff;
    }

    // Original: sub_45a710 at 0x45a710
    // A CPacket method; comm is the CCUDPGameCommunication. Rebuilds its player-slot list (CNetPlayerSlot items)
    // from a player-table packet: clears every slot's listed flag, then for each of the records after the text
    // (word count; each record = id byte + 16-byte SOCKADDR_IN) marks the slot found by id or creates one, then
    // deletes the slots that stayed unmarked.
    /** Rebuilds the comm's player-slot list from a PLAYER_TABLE packet. */
    applyPlayerTable(comm: CCUDPGameCommunication, ownPlayerId: number) {
      let retVal: any = comm.getSlotList();   // any: the slot list, then slots and numbers
      const slotList: CList<CNetPlayerSlot> = retVal;
      retVal = slotList.moveFirst();
      let slotItem: CNetPlayerSlot | 0 = retVal;
      // first pass: unmark every slot
      while (slotItem !== 0) {
        slotItem.setListed(0);
        retVal = slotList.moveNext();
        slotItem = retVal;
      }
      retVal = strlen(this.payload.subarray(1));
      retVal = (retVal + 2) | 0;
      let readPos = retVal & 0xffff;
      retVal = int16(retVal);
      const recordCount = rd16s(this.payload, retVal);
      readPos = (readPos + 2) & 0xffff;
      let recordIndex = 0;
      let slotId = 0;
      let searchId = 0;
      if (recordCount > 0) {
        for (;;) {
          const recId = this.payload[int16(readPos)];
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
            const off = int16(readPos);
            // the 16 payload bytes are the by-value SOCKADDR_IN, passed as four dwords
            newSlot = newSlot.initNetPlayerSlot(slotId, rd32(this.payload, off), rd32(this.payload, off + 4),
              rd32(this.payload, off + 8), rd32(this.payload, off + 0xc), ownPlayerId);
            slotList.insertItem(LIST_INSERT.AFTER, newSlot);
            newSlot.setListed(1);
          }
          readPos = (readPos + 0x10) & 0xffff;
          recordIndex = (recordIndex + 1) & 0xffff;
          if (!(int16(recordIndex) < recordCount)) break;
        }
      }
      // second pass: delete the slots that stayed unmarked
      // Original bug: after a deletion the pass restarts at the head and then steps to the next slot at once, so the
      // new head is never tested; an unlisted slot there survives this rebuild.
      retVal = slotList.moveFirst();
      slotItem = retVal;
      if (slotItem !== 0) {
        do {
          retVal = slotItem.isListed();
          if ((retVal & 0xffff) === 0) {
            retVal = slotList.removeCurrent();
            if ((slotItem as CNetPlayerSlot | 0) !== 0) {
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
    // (The original stores them through pointers and returns the ack sequence.)
    /** Returns a CPacketAck's sequence, player id byte and ack sequence. */
    readHeader(): { sequence: number; playerId: number; ackSequence: number } {
      return { sequence: this.sequence, playerId: this.playerId, ackSequence: this.ackNumber };
    }

}

