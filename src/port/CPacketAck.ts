// CPacketAck — vtable 0x48df48, base CPacket 0x48d81c, size 0x134 (Network.md "CPacketAck"; _layouts.json
// "CPacketAck"), plus two CPacket message builders owned by CPacketAck callers (sub_442dd3, sub_442e25).
// Fields used here: CPacket +0x8 u8[0x100] payload ([0] = length byte, text from +0x9), +0x108 int32 length;
// CPacketAck +0x10c/+0x110/+0x114/+0x118, +0x11c nested SOCKADDR_IN, +0x12c tick, +0x130 tick.
// `&this+0x9` → `this.payload (+0x8).subarray(1)` (§12b interior pointer into the byte buffer).
//
// CPacketAck (part 2) — vtable 0x48df48, size 0x134, base CPacket.
// Fields: inherited CPacket payload (+0x8) (u8[0x100] payload), payloadLength (+0x108) (int32 length);
// own sequence (+0x10c) (int32 sequence), playerId (+0x110) (int8 player id), ackNumber (+0x114) (int32 ack), resendCount (+0x118) (int8 resend
// counter), peerAddress (+0x11c) (embedded SOCKADDR_IN, nested struct per field_0x0 u16 family, field_0x2 u16 port,
// tag (+0x4) u32 address, payload (+0x8) u8[8]), lastSendTick (+0x12c), firstSendTick (+0x130).
// The original copies the 16-byte SOCKADDR_IN with four inline `movsd` (dword 0 = family+port words, dword 1 =
// address, dwords 2..3 = the 8 zero bytes); here that is a field-by-field copy of the nested struct.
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
    // Deleting dtor (vtable 0x48df48 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    // The vtable stores are inside the non-deleting dtor sub_45a0b0.
    destroy(flags: any) {
            this.destructPacketAck();                                      // CPacketAck dtor
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45a000 at 0x45a000
    // CPacketAck ctor (no args, plain ret). +0x11c..+0x12b is left as it is (Network.md: uninitialised).
    /** Constructor (CPacketAck). */
    initPacketAck(): any {
        this.initPacket();                                         // CPacket ctor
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
    // CPacketAck ctor taking a SOCKADDR_IN by value (ret 0x10): s0..s3 are its four dwords [ebp+8..ebp+0x14]
    // (s0 = sin_family | sin_port << 16, s1 = sin_addr, s2/s3 = sin_zero[0..3]/[4..7]).
    /** Constructor (CPacketAck). */
    initPacketAckFromAddr(familyPort: any, ipAddr: any, sinZeroLo: any, sinZeroHi: any): any {
        this.initPacket();                                         // CPacket ctor
        setClass(this, CPacketAck);
        const zero = 0;
        this.sequence = zero;
        this.playerId = zero;
        this.ackNumber = zero;
        // 4 x movsd (16-byte copy into the nested SOCKADDR_IN)
        const dstAddr = this.peerAddress;
        dstAddr.field_0x0 = uint16(familyPort);                               // movsd → +0x11c sin_family (low word of slot 0)
        dstAddr.field_0x2 = highUint16(familyPort);                               // movsd → +0x11e sin_port (high word of slot 0)
        dstAddr.field_0x4 = ipAddr >>> 0;                                // movsd → +0x120 sin_addr
        wr32(dstAddr.field_0x8, 0, sinZeroLo);                              // movsd → +0x124 sin_zero[0..3]
        wr32(dstAddr.field_0x8, 4, sinZeroHi);                              // movsd → +0x128 sin_zero[4..7]
        this.lastSendTick = readTickCount() | 0;
        this.resendCount = 0;
        this.firstSendTick = 0;
        return this;
    }

    // Original: sub_45a0b0 at 0x45a0b0
    // CPacketAck dtor (non-deleting): vtable store, then the CPacket dtor. Returns sub_442ba4's eax.
    /** Destructor (CPacketAck); does not free the object. */
    destructPacketAck(): any {
        setClass(this, CPacketAck);
        return this.destructPacket();
    }

    // Original: sub_442dd3 at 0x442dd3
    // __thiscall, ret 8. Builds "-1 %ld %d %ld\n" (0x48d76a) with type 0xb, (short)s0, s1.
    /** Formats a "-1" type-11 ping message with player id and send tick into the payload. */
    buildPingRequest(playerId: any, sendTick: any) {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        // "-1 %ld %d %ld\n"
        sprintf(body, 0x48d76a, 0xb, (playerId << 16) >> 16, sendTick);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_442e25 at 0x442e25
    // __thiscall, ret 8. Builds "-1 %ld %d %ld\n" (0x48d76a) with type 0xc, (short)s0, s1.
    /** Formats a "-1" type-12 ping reply echoing the received tick into the payload. */
    buildPingReply(playerId: any, echoedTick: any) {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        // "-1 %ld %d %ld\n"
        sprintf(body, 0x48d76a, 0xc, (playerId << 16) >> 16, echoedTick);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a0d0 at 0x45a0d0
    // Refreshes +0x12c with the tick; sets +0x130 only while it is <= 0 (signed jg @0x45a0e8). Returns the last tick read.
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
    // Getter of +0x12c.
    /** Returns the last-send tick stored at +0x12c. */
    getLastSendTick() {
        return this.lastSendTick;
    }

    // Original: sub_45a110 at 0x45a110
    // Validity test: length >= 6 (signed jl) and text starts with "-2".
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
    // __thiscall, plain ret. Builds "-2 %ld\n" (0x48de31) with type 0xa.
    /** Formats a "-2" type-10 join request control message into the payload. */
    buildJoinRequest() {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de31, 0xa);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a180 at 0x45a180
    // __thiscall, ret 4. Builds "-2 %ld %u\n" (0x48de39) with type 0xb, (unsigned char)s0.
    /** Formats a "-2" type-11 join-accepted control message carrying the assigned player id. */
    buildJoinAccepted(assignedPlayerId: any) {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de39, 0xb, assignedPlayerId & 0xff);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a1d0 at 0x45a1d0
    // __thiscall, ret 0xc. Builds "-2 %ld %u %u %d\n" (0x48de44) with type 0xe, (uchar)s0, (schar)s1, (short)s2.
    /** Formats a "-2" type-14 control message announcing a dropped player and the reason. */
    buildPlayerDroppedNotice(droppedPlayerId: any, turnSequence: any, reason: any) {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        // "-2 %ld %u %u %d\n"
        sprintf(body, 0x48de44, 0xe, droppedPlayerId & 0xff, (turnSequence << 24) >> 24, (reason << 16) >> 16);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a280 at 0x45a280
    // __thiscall, ret 0xc. Builds "-2 %ld %u %u\n" (0x48de67) with type 0xf, (uchar)s0, (uchar)s1, then appends
    // after the text's NUL a length byte and the payload of packet s2 (sub_405230 = its +0x108, sub_405250 = &its+8).
    /** Formats a "-2" type-15 message and appends another packet's length and payload after it. */
    buildRelayedPacket(senderId: any, targetId: any, innerPacket: any) {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        // "-2 %ld %u %u\n"
        sprintf(body, 0x48de67, 0xf, senderId & 0xff, targetId & 0xff);
        const headerLen = strlen(body);
        let value = innerPacket.getPayloadLength();
        const headerOff = (headerLen << 16) >> 16;                           // offset from this
        this.payload[headerOff + 2] = value & 0xff;                     // this+8 index edx+2
        value = innerPacket.getPayloadLength();
        const innerLen = value;
        value = innerPacket.getPayloadBuffer();                                   // call sub_405250 (ecx = esi) → &esi+8
        // dst = this+8 index edx+3
        // UNVERIFIED: original can overflow payload (+0x8) here (n = s2's +0x108 is not checked against the space left; X8)
        memmove(this.payload.subarray(headerOff + 3), value, innerLen);
        value = innerPacket.getPayloadLength();
        const bodyLen = strlen(body);
        // = the sub_405230 result pushed at 0x45a2f1
        let lenByte = (value + bodyLen) & 0xff;
        lenByte = (lenByte + 2) & 0xff;
        this.payload[0] = lenByte;
        value = ((lenByte << 24) >> 24) + 1;
        this.payloadLength = value;
        return value;
    }

    // Original: sub_45a3a4 at 0x45a3a4
    // __thiscall, plain ret. Builds "-2 %ld\n" (0x48de31) with type 0xd.
    /** Formats a "-2" type-13 reply telling a joining client the game is full. */
    buildGameFullReply() {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de31, 0xd);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a3f0 at 0x45a3f0
    // __thiscall, ret 4. Builds "%d 0 %d\n" (0x48de84) with 7, (short)s0.
    /** Formats a host "%d 0 %d" type-7 player-quit message for the given player id. */
    buildHostPlayerQuitMessage(playerId: any) {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de84, 7, (playerId << 16) >> 16);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a490 at 0x45a490
    // __thiscall, ret 4. Builds "%d 0 %d\n" (0x48de84) with 0x13, (short)s0.
    /** Formats a host "%d 0 %d" type-19 message for the given player id. */
    buildHostType19Message(playerId: any) {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de84, 0x13, (playerId << 16) >> 16);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a4e0 at 0x45a4e0
    // __thiscall, ret 8. s0 ([ebp+8]) is never read. Builds "%d %d\n" (0x48de97) with 5, (signed char)s1.
    /** Formats a type-5 "%d %d" message carrying the next turn sequence byte. */
    buildTurnSequenceMessage(unused1: any, nextSequence: any) {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de97, 5, (nextSequence << 24) >> 24);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a600 at 0x45a600
    // __thiscall, ret 8. s0 ([ebp+8]) is never read; s1 is a CList of CNetPlayerSlot items (caller sub_458ce0 @0x458e2b).
    // Builds "-2 %ld\n" (0x48de31) with type 0xc, then after the text's NUL a word (sub_414d80(s1) = list word +0xc)
    // and for each list item (sub_41f3c2 op 4 = first, op 5 = next) its id byte (vt+0x44 = sub_45b250) and its
    // 16-byte SOCKADDR_IN (vt+0x3c = sub_45b218 returns &item+0x78).
    /** Formats a "-2" type-12 message followed by slot count and each slot's id and address. */
    buildPlayerTable(unused1: any, slotList: any) {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de31, 0xc);
        let value: any = strlen(body);
        // only bx / bl of ebx are used from here on, so ebx is tracked as its low 16 bits
        let offset = (value + 2) & 0xffff;
        value = slotList.getCount();
        wr16(this.payload, (offset << 16) >> 16, value & 0xffff);
        offset = (offset + 2) & 0xffff;
        value = slotList.navigate(4);
        let slot: any = value;
        while (slot !== 0) {
            value = slot.getPlayerId();
            // UNVERIFIED: original can overflow payload (+0x8) here (this byte store at 0x45a67e and the 0x10-byte memcpy at
            // 0x45a697): bx grows by 1 + 0x10 per list item (0x45a682 / 0x45a69c) with no bound against 0x100, so writes
            // past +0x107 would hit payloadLength (+0x108) and the rest of the CPacketAck object (X8). Ported literally, no bounds check.
            this.payload[(offset << 16) >> 16] = value & 0xff;
            offset = (offset + 1) & 0xffff;
            // memcpy n, pushed before the virtual call, which takes no stack argument
            value = slot.getAddress();
            // src is the item's nested SOCKADDR_IN struct object (&item+0x78) and dst a byte view: the sub_469380
            // struct<->bytes rule serializes its 16 bytes little-endian.
            memmove(this.payload.subarray((offset << 16) >> 16), value, 0x10);
            offset = (offset + 0x10) & 0xffff;
            value = slotList.navigate(5);
            slot = value;
        }

        this.payload[0] = offset & 0xff;
        this.payloadLength = ((offset << 16) >> 16) + 1;
        return value;
    }

    // Original: sub_45a6b5 at 0x45a6b5
    // sscanf(this+9, "%*d %ld" (0x48deac), &local) and returns local (the second number of the text).
    /** Parses and returns the second number of the payload text (the control message type). */
    parseControlType() {
        // UNVERIFIED: [ebp-0x4] is stack-uninitialised in the original; it stays 0 here if sscanf assigns nothing
        const typeRef = localRef(0);
        sscanf(this.payload.subarray(1), 0x48deac, typeRef);
        return typeRef.get();
    }

    // Original: sub_45a8a1 at 0x45a8a1
    // __thiscall (ecx = this), plain ret. Returns byte +0x110 in al only (0x45a8a8: eax = this, then
    // the upper 24 bits of eax are the upper bits of `this`, never meaningful).
    /** Returns the player id byte stored at +0x110. */
    getPlayerId() {
        return this.playerId;
    }

    // Original: sub_45a8b5 at 0x45a8b5
    // __thiscall (ecx = this), plain ret. Returns dword +0x10c (sequence number).
    /** Returns the sequence number stored at +0x10c. */
    getSequence() {
        return this.sequence;
    }

    // Original: sub_45a8d0 at 0x45a8d0
    // __thiscall (ecx = this), plain ret. Returns dword +0x114 (ack number).
    /** Returns the acknowledgement number stored at +0x114. */
    getAckNumber() {
        return this.ackNumber;
    }

    // Original: sub_45a8e4 at 0x45a8e4
    // __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = sequence (dword), s1 = id (low byte read),
    // s2 = ack (dword). eax at return = s2 (last `mov eax, [ebp+0x10]`).
    /** Sets the sequence number, player id byte and ack number fields. */
    setHeader(sequence: any, playerId: any, ackNumber: any) {
        this.sequence = sequence | 0;
        this.playerId = (playerId << 24) >> 24;
        this.ackNumber = ackNumber | 0;
        return ackNumber;
    }

    // Original: sub_45a932 at 0x45a932
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = destination SOCKADDR_IN (16 bytes). Copies the embedded
    // address +0x11c..+0x12b into *s0 and returns s0.
    /** Copies the embedded peer SOCKADDR_IN into outAddr and returns outAddr. */
    copyAddressTo(outAddr: any) {
        const srcAddr = this.peerAddress;
        outAddr.field_0x0 = srcAddr.field_0x0;                            // movsd (dword 0: family word +0x0 ...
        outAddr.field_0x2 = srcAddr.field_0x2;                            //            ... and port word +0x2)
        outAddr.field_0x4 = srcAddr.field_0x4;                            // dword 1: address +0x4
        outAddr.field_0x8.set(srcAddr.field_0x8);                         // dwords 2..3: bytes +0x8..+0xf
        return outAddr;
    }

    // Original: sub_45a956 at 0x45a956
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = source CPacketAck. Copy-assigns the payload (sub_443150),
    // length +0x108, +0x10c, byte +0x110, +0x114 and the SOCKADDR_IN +0x11c from s0. Returns eax = the address of the
    // stack local [ebp-0x10] (result of sub_45a932).
    // Register flow: ecx = ebx (= s0) is set at 0x45a965 / 0x45a97b and not written by sub_405230/sub_405250 (they only
    // write eax and their own frame), so the getters at 0x45a98b/0x45a996/0x45a9a1/0x45a9b0 run with ecx = s0;
    /** Copies payload, length, header fields and peer address from another CPacketAck. */
    assignFromPacketAck(source: any) {
        const len = source.getPayloadLength();
        // stays on the stack as the 2nd argument of sub_443150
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
        const addrBuf = zeroInit({}, 'SOCKADDR_IN');               // [ebp-0x10..ebp-0x1]: local SOCKADDR_IN, filled by sub_45a932
        value = source.copyAddressTo(addrBuf);
        const srcAddr = value;
        const dstAddr = this.peerAddress;
        dstAddr.field_0x0 = srcAddr.field_0x0;                            // movsd (dword 0: family word +0x0 ...
        dstAddr.field_0x2 = srcAddr.field_0x2;                            //            ... and port word +0x2)
        dstAddr.field_0x4 = srcAddr.field_0x4;                            // dword 1: address +0x4
        dstAddr.field_0x8.set(srcAddr.field_0x8);                         // dwords 2..3: bytes +0x8..+0xf
        return value;
    }

    // Original: sub_45a9d0 at 0x45a9d0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = source packet. Copies the payload (sub_443150) and the
    // length +0x108 from s0. Returns eax = the length (last sub_405230 result).
    /** Copies only the payload bytes and length from another packet. */
    assignPayloadFrom(source: any) {
        const len = source.getPayloadLength();
        // stays on the stack as the 2nd argument of sub_443150
        const data = source.getPayloadBuffer();
        this.setPayloadBytes(data, len);
        const newLen = source.getPayloadLength();
        this.payloadLength = newLen | 0;
        return newLen;
    }

    // Original: sub_45b3d0 at 0x45b3d0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = ack number → +0x114. eax at return = s0.
    /** Stores the acknowledgement number at +0x114. */
    setAckNumber(ackNumber: any) {
        this.ackNumber = ackNumber | 0;
        return ackNumber;
    }

    // Original: sub_45b3f0 at 0x45b3f0
    // __thiscall (ecx = this), plain ret. Increments the resend counter byte +0x118. eax at return = this.
    /** Increments the resend counter byte at +0x118. */
    incrementResendCount() {
        this.resendCount = ((this.resendCount + 1) << 24) >> 24;
        return this;
    }

    // Original: sub_45b6e0 at 0x45b6e0
    // __thiscall (ecx = this), plain ret. Returns the resend counter byte +0x118 in al only (0x45b6e7: eax = this,
    // then 0x45b6ea: mov al, byte [eax+0x118]; upper 24 bits of eax = upper bits of `this`, never meaningful).
    /** Returns the resend counter byte at +0x118. */
    getResendCount() {
        return this.resendCount;
    }

    // Original: sub_45a230 at 0x45a230
    // __thiscall (ecx = CPacket, spilled @0x45a236), 3 stack slots (ret 0xc): s0 = byte out-ref, s1 = byte out-ref,
    // s2 = word out-ref. Only caller: sub_458ce0 @0x458f43 (lea of its locals [ebp-0x28], [ebp-0x27], [ebp-0x26]).
    // Parses the payload text with "%*d %*ld %u %u %d" (0x48de55, _globals.md) into three dword locals and stores
    // their low byte / byte / word.
    /** Parses a type-14 drop notice payload into slot id, drop turn and reason out-refs. */
    readPlayerDroppedNotice(outSlotId: any, outDropTurn: any, outReason: any) {
      // UNVERIFIED: [ebp-0xc], [ebp-0x8], [ebp-0x4] are uninitialised stack dwords; when sscanf assigns fewer than three
      // fields the original stores stack garbage. The cells start at 0 here.
      const slotRef = localRef(0);
      const turnRef = localRef(0);
      const reasonRef = localRef(0);
      let retVal = sscanf(this.payload.subarray(1), 0x48de55, slotRef, turnRef, reasonRef);
      retVal = (retVal & ~0xff) | (slotRef.get() & 0xff);
      outSlotId.set(slotRef.get() & 0xff);
      retVal = (retVal & ~0xff) | (turnRef.get() & 0xff);
      outDropTurn.set(turnRef.get() & 0xff);
      retVal = (retVal & ~0xffff) | (reasonRef.get() & 0xffff);
      outReason.set(reasonRef.get() & 0xffff);
      // ret 0xc. eax = upper half of the sscanf result | the word; the only caller
      // (0x458f48) does not read it.
      return retVal | 0;
    }

    // Original: sub_45a320 at 0x45a320
    // __thiscall (ecx = CPacket), 2 stack slots (ret 8): s0 = byte out-ref, s1 = byte out-ref. Only caller:
    // sub_458ce0 @0x459077 (lea of its locals [ebp-0x1c], [ebp-0x1b]). Parses "%*d %*ld %u %u" (0x48de75), then builds
    // a CPacketAck (new 0x134 + sub_45a000) and loads it (sub_443150) from the bytes that follow the text's NUL:
    // length byte at this+0xa+len, data at this+0xb+len. Returns the new packet.
    /** Parses a type-15 relay header and returns a new CPacketAck built from the embedded bytes. */
    unwrapRelayedPacket(outRecoveryPeerId: any, outSlotId: any) {
      // UNVERIFIED: [ebp-0x10], [ebp-0xc] are uninitialised stack dwords (garbage if sscanf does not assign them).
      const peerRef = localRef(0);
      const slotRef = localRef(0);
      const text = this.payload.subarray(1);
      sscanf(text, 0x48de75, peerRef, slotRef);
      outRecoveryPeerId.set(peerRef.get() & 0xff);
      outSlotId.set(slotRef.get() & 0xff);
      const textLen = strlen(text);
      let ack = new CPacketAck().initPacketAck();
      const textOff = (textLen << 16) >> 16;
      // C this+0xa+di = field_0x8[2+di]
      const len = (this.payload[2 + textOff] << 24) >> 24;
      // C this+0xb+di = field_0x8 + 3+di
      // (called even when ebx is NULL, as in the original)
      ack.setPayloadBytes(this.payload.subarray(3 + textOff), len);
      // sscanf 4 slots + strlen 1 slot
      return ack;
    }

    // Original: sub_45a6e0 at 0x45a6e0
    // __thiscall (ecx = CPacket), 1 stack slot (ret 4): s0 = byte out-ref. Callers: sub_458ce0 @0x458e56 (lea [ebp-0x3c]),
    // sub_465a60 @0x465a8c. Parses "%*d %*ld %u" (0x48deb4) and stores the low byte of the value.
    /** Parses the third payload field ("%*d %*ld %u") into a player id byte out-ref. */
    readControlPlayerId(outPlayerId: any) {
      // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
      const idRef = localRef(0);
      let result = sscanf(this.payload.subarray(1), 0x48deb4, idRef);
      result = (result & ~0xff) | (idRef.get() & 0xff);
      outPlayerId.set(idRef.get() & 0xff);
      return result | 0;
    }

    // Original: sub_45a710 at 0x45a710
    // __thiscall (ecx = CPacket, spilled @0x45a719), 2 stack slots (ret 8): s0 = the CCUDPGameCommunication (esi),
    // s1 = its byte +0x2a8 pushed as a dword (only caller: sub_458ce0 @0x458ec8..0x458ed2).
    // Rebuilds the player-slot list (s0 vt+0x54 → CList +0x188, items CNetPlayerSlot) from a player-table packet:
    // marks every slot (slot vt+0xa0(0)), then for each of the word count of records after the text (each record =
    // id byte + 16-byte SOCKADDR_IN) marks the slot found by id (s0 vt+0x50) or creates one, then deletes the slots
    // that stayed unmarked (slot vt+0x9c == 0).
    // Words [ebp-0xc] (read offset), [ebp-0xa] (record count), [ebp-0x8] (index); bytes [ebp-0x4] (record id),
    // [ebp-0x3] (search id).
    /** Rebuilds the comm's player-slot list from a type-12 player table packet. */
    applyPlayerTable(comm: any, ownPlayerId: any) {
      // call [vt+0x54] (sub_458cc8 for CCUDPGameCommunication: no stack args,
      // returns &this+0x188). The `push 4` is left on the stack and is the s0 of the following sub_41f3c2 call
      // (_abi.md §8: stack-sharing 0x45a71f → 0x45a72d).
      let retVal = comm.getSlotList();
      const slotList = retVal;
      retVal = slotList.navigate(4);                       // s0 = 4 pushed @0x45a71f
      let slotItem = retVal;
      // ---- 0x45a734: test ebx, ebx; jne 0x45a7c5 — first pass: mark every slot
      while (slotItem !== 0) {
        slotItem.setListed(0);
        retVal = slotList.navigate(5);
        slotItem = retVal;
      }
      retVal = strlen(this.payload.subarray(1));
      retVal = (retVal + 2) | 0;
      let readPos = retVal & 0xffff;
      retVal = (retVal << 16) >> 16;
      // C this+8+eax = field_0x8[eax]
      const recordCount = rd16s(this.payload, retVal);
      readPos = (readPos + 2) & 0xffff;
      let recordIndex = 0;
      let slotId = 0;                                     // byte [ebp-0x4]
      let searchId = 0;                                     // byte [ebp-0x3]
      if (recordCount > 0) {
        for (;;) {
          // ---- 0x45a7e6: record loop
          const recId = this.payload[(readPos << 16) >> 16];
          slotId = recId;
          readPos = (readPos + 1) & 0xffff;
          // call [vt+0x50] (sub_458c70: find slot by id). The pushed dword is
          // ecx = (sign-extended offset with cl in its low byte); the callee reads only that byte (0x458ca8
          // `cmp al, byte [ebp+8]`), so the byte is passed.
          retVal = comm.findSlotById(recId);
          slotItem = retVal;
          if (slotItem !== 0) {
            slotItem.setListed(1);
          } else {
            searchId = (slotId - 1) & 0xff;
            if (slotItem === 0) {
              // ---- 0x45a88c: search downward for an id that has a slot
              do {
                // call [vt+0x50]. The dword's upper three bytes
                // are [ebp-0x2], [ebp-0x1] and the low byte of the saved ebp (_abi.json unverified ebp read 0x45a893);
                // the callee reads only the low byte (0x458ca8), so the byte is passed.
                retVal = comm.findSlotById(searchId);
                slotItem = retVal;
                searchId = (searchId - 1) & 0xff;
              } while (slotItem === 0);
            }
            let newSlot = new CNetPlayerSlot();
            const off = (readPos << 16) >> 16;
            // push dword [ebp-0x4]; ecx = edi; call sub_45ab40 (ret 0x18). The 16 payload bytes are the by-value
            // SOCKADDR_IN (4 dword slots s1..s4). The s0 dword is [ebp-0x4..-0x1] = id byte, search byte and two
            // uninitialised bytes; sub_45ab40 reads only its low byte (0x45ab93 `mov cl, byte [ebp+8]`), so the id
            // byte is passed. s5 = s1 of this function (sub_45ab40 reads its byte @0x45ab9c).
            newSlot = newSlot.initNetPlayerSlot(slotId, rd32(this.payload, off), rd32(this.payload, off + 4),
              rd32(this.payload, off + 8), rd32(this.payload, off + 0xc), ownPlayerId);
            slotList.insertItem(5, newSlot);
            // edi NULL if operator new failed: literal, X9
            newSlot.setListed(1);
          }
          readPos = (readPos + 0x10) & 0xffff;
          recordIndex = (recordIndex + 1) & 0xffff;
          if (!(((recordIndex << 16) >> 16) < recordCount)) break;
        }
      }
      // ---- 0x45a76f: second pass: delete the slots that stayed unmarked
      retVal = slotList.navigate(4);
      slotItem = retVal;
      if (slotItem !== 0) {
        do {
          retVal = slotItem.isListed();
          if ((retVal & 0xffff) === 0) {
            retVal = slotList.removeCurrent();
            if (slotItem !== 0) {
              retVal = slotItem.destroy(1);
            }
            retVal = slotList.navigate(4);
          }
          retVal = slotList.navigate(5);
          slotItem = retVal;
        } while (slotItem !== 0);
      }
      // ---- 0x45a7bc..0x45a7c2: ret 0x8; eax = the last sub_41f3c2 result (0)
      return retVal;
    }

    // Original: sub_45a908 at 0x45a908
    // __thiscall (ecx = CPacketAck), 3 stack slots (ret 0xc): s0 = dword out-ref, s1 = byte out-ref, s2 = dword
    // out-ref. Callers: sub_45ae60 @0x45ae82, sub_465ff0 @0x466046. Copies +0x10c, +0x110 (byte), +0x114.
    /** Copies a CPacketAck's sequence, player id byte and ack sequence into out-refs. */
    readHeader(outSequence: any, outPlayerId: any, outAckSequence: any) {
      outSequence.set(this.sequence);
      outPlayerId.set(this.playerId);
      const ackSeq = this.ackNumber;
      outAckSequence.set(ackSeq);
      return ackSeq;
    }

    // Original: sub_45aa08 at 0x45aa08
    // __fastcall (ecx = CPacketAck; _abi.json Q10: no direct call site), plain `ret`. Returns the ticks elapsed since
    // +0x130 (sub_408b87() - +0x130) when +0x130 > 0 (signed), else 0.
    /** Returns ticks elapsed since the packet's first-send tick, or 0 if never sent. */
    getTicksSinceFirstSend() {
      if (!(this.firstSendTick > 0)) {
        return 0;
      }
      const now = readTickCount();
      return (now - this.firstSendTick) | 0;
    }
}

