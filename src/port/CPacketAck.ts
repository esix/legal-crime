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
import { hi16u, lo16u, localRef, wr16, wr32 } from "../runtime/mem.js";
import { CPacket, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove, memset, sprintf, sscanf, strlen } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// vtable 0x48df48
export class CPacketAck extends CPacket {
    // Original: sub_45b410 at 0x45b410
    // Deleting dtor (vtable 0x48df48 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    // The vtable stores are inside the non-deleting dtor sub_45a0b0.
    destroy(flags: any): any {
            this.destructPacketAck();                                      // CPacketAck dtor
            if ((flags & 0x1) !== 0) {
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
        dstAddr.field_0x0 = lo16u(familyPort);                               // movsd → +0x11c sin_family (low word of slot 0)
        dstAddr.field_0x2 = hi16u(familyPort);                               // movsd → +0x11e sin_port (high word of slot 0)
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
    buildPingRequest(playerId: any, sendTick: any): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        // "-1 %ld %d %ld\n"
        sprintf(body, 0x48d76a, 0xb, (playerId << 16) >> 16, sendTick);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_442e25 at 0x442e25
    // __thiscall, ret 8. Builds "-1 %ld %d %ld\n" (0x48d76a) with type 0xc, (short)s0, s1.
    /** Formats a "-1" type-12 ping reply echoing the received tick into the payload. */
    buildPingReply(playerId: any, echoedTick: any): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        // "-1 %ld %d %ld\n"
        sprintf(body, 0x48d76a, 0xc, (playerId << 16) >> 16, echoedTick);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a0d0 at 0x45a0d0
    // Refreshes +0x12c with the tick; sets +0x130 only while it is <= 0 (signed jg @0x45a0e8). Returns the last tick read.
    /** Records the current tick as last-send time and as first-send time if not yet set. */
    stampSendTimes(): any {
        let tick: any = readTickCount() | 0;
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
    getLastSendTick(): any {
        return this.lastSendTick;
    }

    // Original: sub_45a110 at 0x45a110
    // Validity test: length >= 6 (signed jl) and text starts with "-2".
    /** Returns 1 if the payload is at least 6 bytes and starts with the "-2" control prefix. */
    isAckControlMessage(): any {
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
    buildJoinRequest(): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de31, 0xa);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a180 at 0x45a180
    // __thiscall, ret 4. Builds "-2 %ld %u\n" (0x48de39) with type 0xb, (unsigned char)s0.
    /** Formats a "-2" type-11 join-accepted control message carrying the assigned player id. */
    buildJoinAccepted(assignedPlayerId: any): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de39, 0xb, assignedPlayerId & 0xff);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a1d0 at 0x45a1d0
    // __thiscall, ret 0xc. Builds "-2 %ld %u %u %d\n" (0x48de44) with type 0xe, (uchar)s0, (schar)s1, (short)s2.
    /** Formats a "-2" type-14 control message announcing a dropped player and the reason. */
    buildPlayerDroppedNotice(droppedPlayerId: any, turnSequence: any, reason: any): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        // "-2 %ld %u %u %d\n"
        sprintf(body, 0x48de44, 0xe, droppedPlayerId & 0xff, (turnSequence << 24) >> 24, (reason << 16) >> 16);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a280 at 0x45a280
    // __thiscall, ret 0xc. Builds "-2 %ld %u %u\n" (0x48de67) with type 0xf, (uchar)s0, (uchar)s1, then appends
    // after the text's NUL a length byte and the payload of packet s2 (sub_405230 = its +0x108, sub_405250 = &its+8).
    /** Formats a "-2" type-15 message and appends another packet's length and payload after it. */
    buildRelayedPacket(senderId: any, targetId: any, innerPacket: any): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        // "-2 %ld %u %u\n"
        sprintf(body, 0x48de67, 0xf, senderId & 0xff, targetId & 0xff);
        const headerLen = strlen(body);
        let value: any = innerPacket.getPayloadLength();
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
        let lenByte: any = (value + bodyLen) & 0xff;
        lenByte = (lenByte + 2) & 0xff;
        this.payload[0] = lenByte;
        value = (((lenByte << 24) >> 24) + 1) | 0;
        this.payloadLength = value;
        return value;
    }

    // Original: sub_45a3a4 at 0x45a3a4
    // __thiscall, plain ret. Builds "-2 %ld\n" (0x48de31) with type 0xd.
    /** Formats a "-2" type-13 reply telling a joining client the game is full. */
    buildGameFullReply(): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de31, 0xd);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a3f0 at 0x45a3f0
    // __thiscall, ret 4. Builds "%d 0 %d\n" (0x48de84) with 7, (short)s0.
    /** Formats a host "%d 0 %d" type-7 player-quit message for the given player id. */
    buildHostPlayerQuitMessage(playerId: any): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de84, 0x7, (playerId << 16) >> 16);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a490 at 0x45a490
    // __thiscall, ret 4. Builds "%d 0 %d\n" (0x48de84) with 0x13, (short)s0.
    /** Formats a host "%d 0 %d" type-19 message for the given player id. */
    buildHostType19Message(playerId: any): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de84, 0x13, (playerId << 16) >> 16);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a4e0 at 0x45a4e0
    // __thiscall, ret 8. s0 ([ebp+8]) is never read. Builds "%d %d\n" (0x48de97) with 5, (signed char)s1.
    /** Formats a type-5 "%d %d" message carrying the next turn sequence byte. */
    buildTurnSequenceMessage(unused1: any, nextSequence: any): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de97, 0x5, (nextSequence << 24) >> 24);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_45a600 at 0x45a600
    // __thiscall, ret 8. s0 ([ebp+8]) is never read; s1 is a CList of CNetPlayerSlot items (caller sub_458ce0 @0x458e2b).
    // Builds "-2 %ld\n" (0x48de31) with type 0xc, then after the text's NUL a word (sub_414d80(s1) = list word +0xc)
    // and for each list item (sub_41f3c2 op 4 = first, op 5 = next) its id byte (vt+0x44 = sub_45b250) and its
    // 16-byte SOCKADDR_IN (vt+0x3c = sub_45b218 returns &item+0x78).
    /** Formats a "-2" type-12 message followed by slot count and each slot's id and address. */
    buildPlayerTable(unused1: any, slotList: any): any {
        memset(this.payload, 0, 0x100);                     // memset(this+8, 0, 0x100)
        const body = this.payload.subarray(1);
        sprintf(body, 0x48de31, 0xc);
        let value: any = strlen(body);
        // only bx / bl of ebx are used from here on, so ebx is tracked as its low 16 bits
        let offset: any = (value + 2) & 0xffff;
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
        this.payloadLength = (((offset << 16) >> 16) + 1) | 0;
        return value;
    }

    // Original: sub_45a6b5 at 0x45a6b5
    // sscanf(this+9, "%*d %ld" (0x48deac), &local) and returns local (the second number of the text).
    /** Parses and returns the second number of the payload text (the control message type). */
    parseControlType(): any {
        // UNVERIFIED: [ebp-0x4] is stack-uninitialised in the original; it stays 0 here if sscanf assigns nothing
        const typeRef = localRef(0);
        sscanf(this.payload.subarray(1), 0x48deac, typeRef);
        return typeRef.get();
    }

    // Original: sub_45a8a1 at 0x45a8a1
    // __thiscall (ecx = this), plain ret. Returns byte +0x110 in al only (0x45a8a8: eax = this, then
    // the upper 24 bits of eax are the upper bits of `this`, never meaningful).
    /** Returns the player id byte stored at +0x110. */
    getPlayerId(): any {
        return this.playerId;
    }

    // Original: sub_45a8b5 at 0x45a8b5
    // __thiscall (ecx = this), plain ret. Returns dword +0x10c (sequence number).
    /** Returns the sequence number stored at +0x10c. */
    getSequence(): any {
        return this.sequence;
    }

    // Original: sub_45a8d0 at 0x45a8d0
    // __thiscall (ecx = this), plain ret. Returns dword +0x114 (ack number).
    /** Returns the acknowledgement number stored at +0x114. */
    getAckNumber(): any {
        return this.ackNumber;
    }

    // Original: sub_45a8e4 at 0x45a8e4
    // __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = sequence (dword), s1 = id (low byte read),
    // s2 = ack (dword). eax at return = s2 (last `mov eax, [ebp+0x10]`).
    /** Sets the sequence number, player id byte and ack number fields. */
    setHeader(sequence: any, playerId: any, ackNumber: any): any {
        this.sequence = sequence | 0;
        this.playerId = (playerId << 24) >> 24;
        this.ackNumber = ackNumber | 0;
        return ackNumber;
    }

    // Original: sub_45a932 at 0x45a932
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = destination SOCKADDR_IN (16 bytes). Copies the embedded
    // address +0x11c..+0x12b into *s0 and returns s0.
    /** Copies the embedded peer SOCKADDR_IN into outAddr and returns outAddr. */
    copyAddressTo(outAddr: any): any {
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
    assignFromPacketAck(source: any): any {
        const len = source.getPayloadLength();
        // stays on the stack as the 2nd argument of sub_443150
        const data = source.getPayloadBuffer();
        this.setPayloadBytes(data, len);
        let value: any = source.getPayloadLength();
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
    assignPayloadFrom(source: any): any {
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
    setAckNumber(ackNumber: any): any {
        this.ackNumber = ackNumber | 0;
        return ackNumber;
    }

    // Original: sub_45b3f0 at 0x45b3f0
    // __thiscall (ecx = this), plain ret. Increments the resend counter byte +0x118. eax at return = this.
    /** Increments the resend counter byte at +0x118. */
    incrementResendCount(): any {
        this.resendCount = ((this.resendCount + 1) << 24) >> 24;
        return this;
    }

    // Original: sub_45b6e0 at 0x45b6e0
    // __thiscall (ecx = this), plain ret. Returns the resend counter byte +0x118 in al only (0x45b6e7: eax = this,
    // then 0x45b6ea: mov al, byte [eax+0x118]; upper 24 bits of eax = upper bits of `this`, never meaningful).
    /** Returns the resend counter byte at +0x118. */
    getResendCount(): any {
        return this.resendCount;
    }
}

