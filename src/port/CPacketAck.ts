// CPacketAck — vtable 0x48df48, base CPacket 0x48d81c, size 0x134 (Network.md "CPacketAck"; _layouts.json
// "CPacketAck"), plus two CPacket message builders owned by CPacketAck callers (sub_442dd3, sub_442e25).
// Fields used here: CPacket +0x8 u8[0x100] payload ([0] = length byte, text from +0x9), +0x108 int32 length;
// CPacketAck +0x10c/+0x110/+0x114/+0x118, +0x11c nested SOCKADDR_IN (decision X4), +0x12c tick, +0x130 tick.
// `&this+0x9` → `this.field_0x8.subarray(1)` (§12b interior pointer into the byte buffer).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CPacketAck (part 2) — vtable 0x48df48, size 0x134, base CPacket (docs/specs/structs/Network.md "CPacketAck").
// Fields (_layouts.json "CPacketAck"): inherited CPacket field_0x8 (u8[0x100] payload), field_0x108 (int32 length);
// own field_0x10c (int32 sequence), field_0x110 (int8 player id), field_0x114 (int32 ack), field_0x118 (int8 resend
// counter), field_0x11c (embedded SOCKADDR_IN, nested struct per decision X4: field_0x0 u16 family, field_0x2 u16 port,
// field_0x4 u32 address, field_0x8 u8[8]), field_0x12c, field_0x130.
// The original copies the 16-byte SOCKADDR_IN with four inline `movsd` (dword 0 = family+port words, dword 1 =
// address, dwords 2..3 = the 8 zero bytes); here that is a field-by-field copy of the nested struct.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { hi16u, lo16u, localRef, wr16, wr32 } from "../runtime/mem.js";
import { CPacket, setClass } from "./classes.ts";
import { sub_469274, sub_469380, sub_46956c, sub_46a404, sub_46af0c, sub_46b37c } from "./crt.js";
import { sub_408b87 } from "./free_407e51.js";
// </imports>

// vtable 0x48df48
export class CPacketAck extends CPacket {
    // Port of sub_45b410 — PseudoC-result/sub_45b410.c; ghidra fcn.0045b410.c; disasm 0x45b410
    // Deleting dtor (vtable 0x48df48 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    // The vtable stores are inside the non-deleting dtor sub_45a0b0.
    destroy(flags: any): any {
            this.destructPacketAck();                                      // 0x45b41a..0x45b41c: mov ecx, ebx; call sub_45a0b0 (CPacketAck dtor)
            if ((flags & 0x1) !== 0) {                               // 0x45b421..0x45b425: test byte [ebp+0x8], 1; je 0x45b430
                sub_46af0c(this);                                  // 0x45b427..0x45b42d: push ebx; call sub_46af0c (operator delete); add esp, 4
            }
        return this;                                               // 0x45b430: mov eax, ebx
    }

    // Port of sub_45a000 — PseudoC-result/sub_45a000.c; ghidra fcn.0045a000.c; disasm 0x45a000
    // CPacketAck ctor (no args, plain ret). +0x11c..+0x12b is left as it is (Network.md: uninitialised).
    /** Constructor (CPacketAck). */
    initPacketAck(): any {
        this.initPacket();                                         // 0x45a006..0x45a008: mov ecx, ebx; call sub_442b70 (CPacket ctor)
        setClass(this, CPacketAck);                                  // 0x45a00d: mov dword [ebx], 0x48df48
        const eax = 0;                                           // 0x45a013: xor eax, eax
        this.field_0x10c = eax;                                   // 0x45a015: mov [ebx+0x10c], eax
        this.field_0x110 = eax;                                   // 0x45a01b..0x45a01d: mov cl, al; mov byte [ebx+0x110], cl
        this.field_0x114 = eax;                                   // 0x45a023: mov [ebx+0x114], eax
        this.field_0x12c = sub_408b87() | 0;                      // 0x45a029..0x45a02e: call sub_408b87; mov [ebx+0x12c], eax
        this.field_0x118 = 0;                                     // 0x45a034: mov byte [ebx+0x118], 0x0
        this.field_0x130 = 0;                                     // 0x45a03b: mov dword [ebx+0x130], 0x0
        return this;                                              // 0x45a045: mov eax, ebx
    }

    // Port of sub_45a050 — PseudoC-result/sub_45a050.c; ghidra fcn.0045a050.c; disasm 0x45a050
    // CPacketAck ctor taking a SOCKADDR_IN by value (ret 0x10): s0..s3 are its four dwords [ebp+8..ebp+0x14]
    // (s0 = sin_family | sin_port << 16, s1 = sin_addr, s2/s3 = sin_zero[0..3]/[4..7]).
    /** Constructor (CPacketAck). */
    initPacketAckFromAddr(s0: any, s1: any, s2: any, s3: any): any {
        this.initPacket();                                         // 0x45a058..0x45a05a: mov ecx, ebx; call sub_442b70 (CPacket ctor)
        setClass(this, CPacketAck);                                  // 0x45a05f: mov dword [ebx], 0x48df48
        const eax = 0;                                           // 0x45a065: xor eax, eax
        this.field_0x10c = eax;                                   // 0x45a067: mov [ebx+0x10c], eax
        this.field_0x110 = eax;                                   // 0x45a06d..0x45a06f: mov cl, al; mov byte [ebx+0x110], cl
        this.field_0x114 = eax;                                   // 0x45a075: mov [ebx+0x114], eax
        // 0x45a07b..0x45a087: lea esi,[ebp+8]; lea edi,[ebx+0x11c]; 4 x movsd (16-byte copy into the nested SOCKADDR_IN)
        const edi = this.field_0x11c;
        edi.field_0x0 = lo16u(s0);                               // 0x45a084: movsd → +0x11c sin_family (low word of slot 0)
        edi.field_0x2 = hi16u(s0);                               // 0x45a084: movsd → +0x11e sin_port (high word of slot 0)
        edi.field_0x4 = s1 >>> 0;                                // 0x45a085: movsd → +0x120 sin_addr
        wr32(edi.field_0x8, 0, s2);                              // 0x45a086: movsd → +0x124 sin_zero[0..3]
        wr32(edi.field_0x8, 4, s3);                              // 0x45a087: movsd → +0x128 sin_zero[4..7]
        this.field_0x12c = sub_408b87() | 0;                      // 0x45a088..0x45a08d: call sub_408b87; mov [ebx+0x12c], eax
        this.field_0x118 = 0;                                     // 0x45a093: mov byte [ebx+0x118], 0x0
        this.field_0x130 = 0;                                     // 0x45a09a: mov dword [ebx+0x130], 0x0
        return this;                                              // 0x45a0a4: mov eax, ebx
    }

    // Port of sub_45a0b0 — PseudoC-result/sub_45a0b0.c; ghidra fcn.0045a0b0.c; disasm 0x45a0b0
    // CPacketAck dtor (non-deleting): vtable store, then the CPacket dtor. Returns sub_442ba4's eax.
    /** Destructor (CPacketAck); does not free the object. */
    destructPacketAck(): any {
        setClass(this, CPacketAck);                                  // 0x45a0ba: mov dword [eax], 0x48df48
        return this.destructPacket();                                  // 0x45a0c0..0x45a0c2: mov ecx, eax; call sub_442ba4
    }

    // Port of sub_442dd3 — PseudoC-result/sub_442dd3.c; ghidra fcn.00442dd3.c; disasm 0x442dd3
    // __thiscall, ret 8. Builds "-1 %ld %d %ld\n" (0x48d76a) with type 0xb, (short)s0, s1.
    /** Formats a "-1" type-11 ping message with player id and send tick into the payload. */
    buildPingRequest(playerId: any, sendTick: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x442dda..0x442de5: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x442df9/0x442dfd: lea eax,[ebx+9]; mov [ebp-4], eax
        // 0x442dea: push [ebp+0xc]; 0x442ded..0x442df1: movsx eax, word [ebp+8]; push eax; 0x442df2: push 0xb;
        // 0x442df4: push 0x48d76a ("-1 %ld %d %ld\n"); 0x442dfc: push this+9
        sub_46956c(var_4, 0x48d76a, 0xb, (playerId << 16) >> 16, sendTick);  // 0x442e00: call sub_46956c (sprintf)
        const al = sub_469274(var_4) & 0xff;                     // 0x442e05..0x442e09: push [ebp-4]; call sub_469274 (strlen)
        this.field_0x8[0] = al;                                   // 0x442e0e: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;                // 0x442e11..0x442e14: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x442e15: mov [ebx+0x108], eax
        // 0x442e1b: add esp, 0x24
        return eax;
    }

    // Port of sub_442e25 — PseudoC-result/sub_442e25.c; ghidra fcn.00442e25.c; disasm 0x442e25
    // __thiscall, ret 8. Builds "-1 %ld %d %ld\n" (0x48d76a) with type 0xc, (short)s0, s1.
    /** Formats a "-1" type-12 ping reply echoing the received tick into the payload. */
    buildPingReply(playerId: any, echoedTick: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x442e2c..0x442e37: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x442e4b/0x442e4f: lea eax,[ebx+9]; mov [ebp-4], eax
        // 0x442e3c: push [ebp+0xc]; 0x442e3f..0x442e43: movsx eax, word [ebp+8]; push eax; 0x442e44: push 0xc;
        // 0x442e46: push 0x48d76a ("-1 %ld %d %ld\n"); 0x442e4e: push this+9
        sub_46956c(var_4, 0x48d76a, 0xc, (playerId << 16) >> 16, echoedTick);  // 0x442e52: call sub_46956c (sprintf)
        const al = sub_469274(var_4) & 0xff;                     // 0x442e57..0x442e5b: push [ebp-4]; call sub_469274 (strlen)
        this.field_0x8[0] = al;                                   // 0x442e60: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;                // 0x442e63..0x442e66: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x442e67: mov [ebx+0x108], eax
        // 0x442e6d: add esp, 0x24
        return eax;
    }

    // Port of sub_45a0d0 — PseudoC-result/sub_45a0d0.c; ghidra fcn.0045a0d0.c; disasm 0x45a0d0
    // Refreshes +0x12c with the tick; sets +0x130 only while it is <= 0 (signed jg @0x45a0e8). Returns the last tick read.
    /** Records the current tick as last-send time and as first-send time if not yet set. */
    stampSendTimes(): any {
        let eax: any = sub_408b87() | 0;                              // 0x45a0d6: call sub_408b87
        this.field_0x12c = eax;                                   // 0x45a0db: mov [ebx+0x12c], eax
        if (!((this.field_0x130 | 0) > 0)) {                      // 0x45a0e1..0x45a0e8: cmp dword [ebx+0x130], 0; jg 0x45a0f5
            eax = sub_408b87() | 0;                              // 0x45a0ea: call sub_408b87
            this.field_0x130 = eax;                               // 0x45a0ef: mov [ebx+0x130], eax
        }
        return eax;                                              // 0x45a0f5..0x45a0f7: pop ebx; pop ebp; ret
    }

    // Port of sub_45a0f8 — PseudoC-result/sub_45a0f8.c; ghidra fcn.0045a0f8.c; disasm 0x45a0f8
    // Getter of +0x12c.
    /** Returns the last-send tick stored at +0x12c. */
    getLastSendTick(): any {
        return this.field_0x12c;                                  // 0x45a102: mov eax, [eax+0x12c]
    }

    // Port of sub_45a110 — PseudoC-result/sub_45a110.c; ghidra fcn.0045a110.c; disasm 0x45a110
    // Validity test: length >= 6 (signed jl) and text starts with "-2".
    /** Returns 1 if the payload is at least 6 bytes and starts with the "-2" control prefix. */
    isAckControlMessage(): any {
        if ((this.field_0x108 | 0) >= 6) {                        // 0x45a113..0x45a11a: cmp dword [ecx+0x108], 6; jl 0x45a12f
            if (this.field_0x8[1] === 0x2d) {                     // 0x45a11c..0x45a120: cmp byte [ecx+9], 0x2d ('-'); jne
                if (this.field_0x8[2] === 0x32) {                 // 0x45a122..0x45a126: cmp byte [ecx+0xa], 0x32 ('2'); jne
                    return 1;                                    // 0x45a128: mov eax, 1
                }
            }
        }
        return 0;                                                // 0x45a12f: xor eax, eax
    }

    // Port of sub_45a133 — PseudoC-result/sub_45a133.c; ghidra fcn.0045a133.c; disasm 0x45a133
    // __thiscall, plain ret. Builds "-2 %ld\n" (0x48de31) with type 0xa.
    /** Formats a "-2" type-10 join request control message into the payload. */
    buildJoinRequest(): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x45a13a..0x45a145: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x45a151/0x45a155: lea eax,[ebx+9]; mov [ebp-4], eax
        // 0x45a14a: push 0xa; 0x45a14c: push 0x48de31 ("-2 %ld\n"); 0x45a154: push this+9
        sub_46956c(var_4, 0x48de31, 0xa);                        // 0x45a158: call sub_46956c (sprintf)
        const al = sub_469274(var_4) & 0xff;                     // 0x45a15d..0x45a161: push [ebp-4]; call sub_469274 (strlen)
        this.field_0x8[0] = al;                                   // 0x45a166: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;                // 0x45a169..0x45a16c: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x45a16d: mov [ebx+0x108], eax
        // 0x45a173: add esp, 0x1c
        return eax;
    }

    // Port of sub_45a180 — PseudoC-result/sub_45a180.c; ghidra fcn.0045a180.c; disasm 0x45a180
    // __thiscall, ret 4. Builds "-2 %ld %u\n" (0x48de39) with type 0xb, (unsigned char)s0.
    /** Formats a "-2" type-11 join-accepted control message carrying the assigned player id. */
    buildJoinAccepted(assignedPlayerId: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x45a187..0x45a192: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x45a1a4/0x45a1a8: lea eax,[ebx+9]; mov [ebp-4], eax
        // 0x45a197..0x45a19c: xor eax,eax; mov al, byte [ebp+8]; push eax; 0x45a19d: push 0xb;
        // 0x45a19f: push 0x48de39 ("-2 %ld %u\n"); 0x45a1a7: push this+9
        sub_46956c(var_4, 0x48de39, 0xb, assignedPlayerId & 0xff);             // 0x45a1ab: call sub_46956c (sprintf)
        const al = sub_469274(var_4) & 0xff;                     // 0x45a1b0..0x45a1b4: push [ebp-4]; call sub_469274 (strlen)
        this.field_0x8[0] = al;                                   // 0x45a1b9: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;                // 0x45a1bc..0x45a1bf: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x45a1c0: mov [ebx+0x108], eax
        // 0x45a1c6: add esp, 0x20
        return eax;
    }

    // Port of sub_45a1d0 — PseudoC-result/sub_45a1d0.c; ghidra fcn.0045a1d0.c; disasm 0x45a1d0
    // __thiscall, ret 0xc. Builds "-2 %ld %u %u %d\n" (0x48de44) with type 0xe, (uchar)s0, (schar)s1, (short)s2.
    /** Formats a "-2" type-14 control message announcing a dropped player and the reason. */
    buildPlayerDroppedNotice(droppedPlayerId: any, turnSequence: any, reason: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x45a1d7..0x45a1e2: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x45a1fe/0x45a202: lea eax,[ebx+9]; mov [ebp-4], eax
        // 0x45a1e7..0x45a1eb: movsx eax, word [ebp+0x10]; push; 0x45a1ec..0x45a1f0: movsx eax, byte [ebp+0xc]; push;
        // 0x45a1f1..0x45a1f6: xor eax,eax; mov al, byte [ebp+8]; push; 0x45a1f7: push 0xe;
        // 0x45a1f9: push 0x48de44 ("-2 %ld %u %u %d\n"); 0x45a201: push this+9
        sub_46956c(var_4, 0x48de44, 0xe, droppedPlayerId & 0xff, (turnSequence << 24) >> 24, (reason << 16) >> 16); // 0x45a205: call sub_46956c (sprintf)
        const al = sub_469274(var_4) & 0xff;                     // 0x45a20a..0x45a20e: push [ebp-4]; call sub_469274 (strlen)
        this.field_0x8[0] = al;                                   // 0x45a213: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;                // 0x45a216..0x45a219: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x45a21a: mov [ebx+0x108], eax
        // 0x45a220: add esp, 0x28
        return eax;
    }

    // Port of sub_45a280 — PseudoC-result/sub_45a280.c; ghidra fcn.0045a280.c; disasm 0x45a280
    // __thiscall, ret 0xc. Builds "-2 %ld %u %u\n" (0x48de67) with type 0xf, (uchar)s0, (uchar)s1, then appends
    // after the text's NUL a length byte and the payload of packet s2 (sub_405230 = its +0x108, sub_405250 = &its+8).
    /** Formats a "-2" type-15 message and appends another packet's length and payload after it. */
    buildRelayedPacket(senderId: any, targetId: any, innerPacket: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x45a28c..0x45a297: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x45a2af/0x45a2b3: lea ecx,[ebx+9]; mov [ebp-4], ecx
        // 0x45a29c..0x45a2a1: xor ecx,ecx; mov cl, byte [ebp+0xc]; push; 0x45a2a2..0x45a2a7: xor ecx,ecx;
        // mov cl, byte [ebp+8]; push; 0x45a2a8: push 0xf; 0x45a2aa: push 0x48de67 ("-2 %ld %u %u\n"); 0x45a2b2: push this+9
        sub_46956c(var_4, 0x48de67, 0xf, senderId & 0xff, targetId & 0xff);  // 0x45a2b6: call sub_46956c (sprintf)
        const edi = sub_469274(var_4);                           // 0x45a2bb..0x45a2c4: push [ebp-4]; call sub_469274; mov edi, eax
        let eax: any = innerPacket.getPayloadLength();                               // 0x45a2c6..0x45a2c8: mov ecx, esi; call sub_405230
        const edx = (edi << 16) >> 16;                           // 0x45a2cd..0x45a2d0: movsx edx, di; add edx, ebx (offset from this)
        this.field_0x8[edx + 2] = eax & 0xff;                     // 0x45a2d2: mov byte [edx+0xa], al (this+8 index edx+2)
        eax = innerPacket.getPayloadLength();                                   // 0x45a2d5: call sub_405230 (ecx = esi: sub_405230 preserves ecx/edx)
        const eax_1 = eax;                                       // 0x45a2da: push eax (n)
        eax = innerPacket.getPayloadBuffer();                                   // 0x45a2db: call sub_405250 (ecx = esi) → &esi+8
        // 0x45a2e0: push eax (src); 0x45a2e1..0x45a2e4: add edx, 0xb; push edx (dst = this+8 index edx+3)
        // UNVERIFIED: original can overflow field_0x8 here (n = s2's +0x108 is not checked against the space left; X8)
        sub_469380(this.field_0x8.subarray(edx + 3), eax, eax_1); // 0x45a2e5: call sub_469380 (memcpy)
        eax = innerPacket.getPayloadLength();                                   // 0x45a2ea..0x45a2ec: mov ecx, esi; call sub_405230
        // 0x45a2f1: push eax; 0x45a2f2..0x45a2f5: mov ecx, [ebp-4]; push ecx
        const ecx_2 = sub_469274(var_4);                         // 0x45a2f6..0x45a2fb: call sub_469274; mov ecx, eax
        // 0x45a2fd: add esp, 4; 0x45a300: pop eax (= the sub_405230 result pushed at 0x45a2f1)
        let al: any = (eax + ecx_2) & 0xff;                           // 0x45a301: add al, cl
        al = (al + 2) & 0xff;                                    // 0x45a303: add al, 0x2
        this.field_0x8[0] = al;                                   // 0x45a305: mov byte [ebx+8], al
        eax = (((al << 24) >> 24) + 1) | 0;                      // 0x45a308..0x45a30b: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x45a30c: mov [ebx+0x108], eax
        // 0x45a312: add esp, 0x30
        return eax;
    }

    // Port of sub_45a3a4 — PseudoC-result/sub_45a3a4.c; ghidra fcn.0045a3a4.c; disasm 0x45a3a4
    // __thiscall, plain ret. Builds "-2 %ld\n" (0x48de31) with type 0xd.
    /** Formats a "-2" type-13 reply telling a joining client the game is full. */
    buildGameFullReply(): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x45a3ab..0x45a3b6: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x45a3c2/0x45a3c6: lea eax,[ebx+9]; mov [ebp-4], eax
        // 0x45a3bb: push 0xd; 0x45a3bd: push 0x48de31 ("-2 %ld\n"); 0x45a3c5: push this+9
        sub_46956c(var_4, 0x48de31, 0xd);                        // 0x45a3c9: call sub_46956c (sprintf)
        const al = sub_469274(var_4) & 0xff;                     // 0x45a3ce..0x45a3d2: push [ebp-4]; call sub_469274 (strlen)
        this.field_0x8[0] = al;                                   // 0x45a3d7: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;                // 0x45a3da..0x45a3dd: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x45a3de: mov [ebx+0x108], eax
        // 0x45a3e4: add esp, 0x1c
        return eax;
    }

    // Port of sub_45a3f0 — PseudoC-result/sub_45a3f0.c; ghidra fcn.0045a3f0.c; disasm 0x45a3f0
    // __thiscall, ret 4. Builds "%d 0 %d\n" (0x48de84) with 7, (short)s0.
    /** Formats a host "%d 0 %d" type-7 player-quit message for the given player id. */
    buildHostPlayerQuitMessage(playerId: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x45a3f7..0x45a402: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x45a413/0x45a417: lea eax,[ebx+9]; mov [ebp-4], eax
        // 0x45a407..0x45a40b: movsx eax, word [ebp+8]; push; 0x45a40c: push 0x7; 0x45a40e: push 0x48de84 ("%d 0 %d\n");
        // 0x45a416: push this+9
        sub_46956c(var_4, 0x48de84, 0x7, (playerId << 16) >> 16);      // 0x45a41a: call sub_46956c (sprintf)
        const al = sub_469274(var_4) & 0xff;                     // 0x45a41f..0x45a423: push [ebp-4]; call sub_469274 (strlen)
        this.field_0x8[0] = al;                                   // 0x45a428: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;                // 0x45a42b..0x45a42e: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x45a42f: mov [ebx+0x108], eax
        // 0x45a435: add esp, 0x20
        return eax;
    }

    // Port of sub_45a490 — PseudoC-result/sub_45a490.c; ghidra fcn.0045a490.c; disasm 0x45a490
    // __thiscall, ret 4. Builds "%d 0 %d\n" (0x48de84) with 0x13, (short)s0.
    /** Formats a host "%d 0 %d" type-19 message for the given player id. */
    buildHostType19Message(playerId: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x45a497..0x45a4a2: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x45a4b3/0x45a4b7: lea eax,[ebx+9]; mov [ebp-4], eax
        // 0x45a4a7..0x45a4ab: movsx eax, word [ebp+8]; push; 0x45a4ac: push 0x13; 0x45a4ae: push 0x48de84 ("%d 0 %d\n");
        // 0x45a4b6: push this+9
        sub_46956c(var_4, 0x48de84, 0x13, (playerId << 16) >> 16);     // 0x45a4ba: call sub_46956c (sprintf)
        const al = sub_469274(var_4) & 0xff;                     // 0x45a4bf..0x45a4c3: push [ebp-4]; call sub_469274 (strlen)
        this.field_0x8[0] = al;                                   // 0x45a4c8: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;                // 0x45a4cb..0x45a4ce: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x45a4cf: mov [ebx+0x108], eax
        // 0x45a4d5: add esp, 0x20
        return eax;
    }

    // Port of sub_45a4e0 — PseudoC-result/sub_45a4e0.c; ghidra fcn.0045a4e0.c; disasm 0x45a4e0
    // __thiscall, ret 8. s0 ([ebp+8]) is never read. Builds "%d %d\n" (0x48de97) with 5, (signed char)s1.
    /** Formats a type-5 "%d %d" message carrying the next turn sequence byte. */
    buildTurnSequenceMessage(unused1: any, nextSequence: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x45a4e7..0x45a4f2: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x45a504/0x45a508: lea eax,[ebx+9]; mov [ebp-4], eax
        // 0x45a4f7..0x45a4fc: movsx eax, byte [ebp+0xc]; cwde (no change); push; 0x45a4fd: push 0x5;
        // 0x45a4ff: push 0x48de97 ("%d %d\n"); 0x45a507: push this+9
        sub_46956c(var_4, 0x48de97, 0x5, (nextSequence << 24) >> 24);      // 0x45a50b: call sub_46956c (sprintf)
        const al = sub_469274(var_4) & 0xff;                     // 0x45a510..0x45a514: push [ebp-4]; call sub_469274 (strlen)
        this.field_0x8[0] = al;                                   // 0x45a519: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;                // 0x45a51c..0x45a51f: movsx eax, al; inc eax
        this.field_0x108 = eax;                                   // 0x45a520: mov [ebx+0x108], eax
        // 0x45a526: add esp, 0x20
        return eax;
    }

    // Port of sub_45a600 — PseudoC-result/sub_45a600.c; ghidra fcn.0045a600.c; disasm 0x45a600
    // __thiscall, ret 8. s0 ([ebp+8]) is never read; s1 is a CList of CNetPlayerSlot items (caller sub_458ce0 @0x458e2b).
    // Builds "-2 %ld\n" (0x48de31) with type 0xc, then after the text's NUL a word (sub_414d80(s1) = list word +0xc)
    // and for each list item (sub_41f3c2 op 4 = first, op 5 = next) its id byte (vt+0x44 = sub_45b250) and its
    // 16-byte SOCKADDR_IN (vt+0x3c = sub_45b218 returns &item+0x78).
    /** Formats a "-2" type-12 message followed by slot count and each slot's id and address. */
    buildPlayerTable(unused1: any, slotList: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                     // 0x45a609..0x45a614: memset(this+8, 0, 0x100)
        const var_4 = this.field_0x8.subarray(1);                 // 0x45a620/0x45a624: lea ecx,[edi+9]; mov [ebp-4], ecx
        // 0x45a619: push 0xc; 0x45a61b: push 0x48de31 ("-2 %ld\n"); 0x45a623: push this+9
        sub_46956c(var_4, 0x48de31, 0xc);                        // 0x45a627: call sub_46956c (sprintf)
        let eax: any = sub_469274(var_4);                             // 0x45a62c..0x45a630: push [ebp-4]; call sub_469274 (strlen)
        // only bx / bl of ebx are used from here on, so ebx is tracked as its low 16 bits
        let bx: any = (eax + 2) & 0xffff;                             // 0x45a635..0x45a637: mov ebx, eax; add ebx, 0x2
        eax = slotList.getCount();                                    // 0x45a63a..0x45a63d: mov ecx, [ebp+0xc]; call sub_414d80
        wr16(this.field_0x8, (bx << 16) >> 16, eax & 0xffff);     // 0x45a642..0x45a645: movsx edx, bx; mov word [edx+edi+8], ax
        bx = (bx + 2) & 0xffff;                                  // 0x45a64a: add bx, 0x2
        // 0x45a64e: add esp, 0x1c
        // 0x45a651..0x45a653: push 4; call sub_41f3c2 (ecx = [ebp+0xc] still: sub_414d80 does not change ecx)
        eax = slotList.navigate(4);
        let esi: any = eax;                                           // 0x45a658: mov esi, eax
        while (esi !== 0) {                                      // 0x45a65a..0x45a65c / 0x45a6af..0x45a6b1: test esi, esi; jne 0x45a674
            // ---- 0x45a674
            eax = esi.vt44();                         // 0x45a674..0x45a678: mov ecx, esi; mov edx, [esi]; call [edx+0x44]
            // UNVERIFIED: original can overflow field_0x8 here (this byte store at 0x45a67e and the 0x10-byte memcpy at
            // 0x45a697): bx grows by 1 + 0x10 per list item (0x45a682 / 0x45a69c) with no bound against 0x100, so writes
            // past +0x107 would hit field_0x108 and the rest of the CPacketAck object (X8). Ported literally, no bounds check.
            this.field_0x8[(bx << 16) >> 16] = eax & 0xff;        // 0x45a67b..0x45a67e: movsx ecx, bx; mov byte [ecx+edi+8], al
            bx = (bx + 1) & 0xffff;                              // 0x45a682: inc bx
            // 0x45a684: push 0x10 (memcpy n, pushed before the virtual call, which takes no stack argument)
            eax = esi.getAddress();                         // 0x45a686..0x45a68a: mov ecx, esi; mov edx, [esi]; call [edx+0x3c]
            // 0x45a68d: push eax (src); 0x45a68e..0x45a696: movsx ecx, bx; add ecx, edi; add ecx, 8; push ecx (dst)
            // src is the item's nested SOCKADDR_IN struct object (&item+0x78) and dst a byte view: the sub_469380
            // struct<->bytes rule serializes its 16 bytes little-endian (_conventions.md §12b).
            sub_469380(this.field_0x8.subarray((bx << 16) >> 16), eax, 0x10); // 0x45a697: call sub_469380 (memcpy)
            bx = (bx + 0x10) & 0xffff;                           // 0x45a69c: add bx, 0x10
            // 0x45a6a0: add esp, 0xc
            eax = slotList.navigate(5);                             // 0x45a6a3..0x45a6a8: push 5; mov ecx, [ebp+0xc]; call sub_41f3c2
            esi = eax;                                           // 0x45a6ad: mov esi, eax
        }                                                        // 0x45a6b3: jmp 0x45a65e

        // ---- 0x45a65e
        this.field_0x8[0] = bx & 0xff;                            // 0x45a65e: mov byte [edi+8], bl
        this.field_0x108 = (((bx << 16) >> 16) + 1) | 0;          // 0x45a661..0x45a665: movsx ecx, bx; inc ecx; mov [edi+0x108], ecx
        return eax;                                              // 0x45a66b..0x45a671: eax = last sub_41f3c2 result (0)
    }

    // Port of sub_45a6b5 — PseudoC-result/sub_45a6b5.c; ghidra fcn.0045a6b5.c; disasm 0x45a6b5
    // sscanf(this+9, "%*d %ld" (0x48deac), &local) and returns local (the second number of the text).
    /** Parses and returns the second number of the payload text (the control message type). */
    parseControlType(): any {
        // UNVERIFIED: [ebp-0x4] is stack-uninitialised in the original; it stays 0 here if sscanf assigns nothing
        const var_4 = localRef(0);
        // 0x45a6be..0x45a6c1: lea eax,[ebp-4]; push; 0x45a6c2: push 0x48deac; 0x45a6c7..0x45a6cd: eax = [ebp-8] + 9; push
        sub_46a404(this.field_0x8.subarray(1), 0x48deac, var_4); // 0x45a6ce: call sub_46a404 (sscanf)
        // 0x45a6d3: add esp, 0xc
        return var_4.get();                                      // 0x45a6d6: mov eax, [ebp-4]
    }

    // Port of sub_45a8a1 — PseudoC-result/sub_45a8a1.c; ghidra fcn.0045a8a1.c; disasm 0x45a8a1
    // __thiscall (ecx = this), plain ret. Returns byte +0x110 in al only (0x45a8a8: eax = this, then
    // 0x45a8ab: mov al, byte [eax+0x110]; the upper 24 bits of eax are the upper bits of `this`, never meaningful).
    /** Returns the player id byte stored at +0x110. */
    getPlayerId(): any {
        return this.field_0x110;                                 // 0x45a8a8..0x45a8ab: mov eax, [ebp-4]; mov al, byte [eax+0x110] (al-only)
    }

    // Port of sub_45a8b5 — PseudoC-result/sub_45a8b5.c; ghidra fcn.0045a8b5.c; disasm 0x45a8b5
    // __thiscall (ecx = this), plain ret. Returns dword +0x10c (sequence number).
    /** Returns the sequence number stored at +0x10c. */
    getSequence(): any {
        return this.field_0x10c;                                 // 0x45a8bc..0x45a8bf: mov eax, [ebp-4]; mov eax, dword [eax+0x10c]
    }

    // Port of sub_45a8d0 — PseudoC-result/sub_45a8d0.c; ghidra fcn.0045a8d0.c; disasm 0x45a8d0
    // __thiscall (ecx = this), plain ret. Returns dword +0x114 (ack number).
    /** Returns the acknowledgement number stored at +0x114. */
    getAckNumber(): any {
        return this.field_0x114;                                 // 0x45a8d7..0x45a8da: mov eax, [ebp-4]; mov eax, dword [eax+0x114]
    }

    // Port of sub_45a8e4 — PseudoC-result/sub_45a8e4.c; ghidra fcn.0045a8e4.c; disasm 0x45a8e4
    // __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = sequence (dword), s1 = id (low byte read),
    // s2 = ack (dword). eax at return = s2 (last `mov eax, [ebp+0x10]`).
    /** Sets the sequence number, player id byte and ack number fields. */
    setHeader(sequence: any, playerId: any, ackNumber: any): any {
        this.field_0x10c = sequence | 0;                                 // 0x45a8e9..0x45a8ec: mov eax, [ebp+0x8]; mov [edx+0x10c], eax
        this.field_0x110 = (playerId << 24) >> 24;                       // 0x45a8f2..0x45a8f5: mov al, byte [ebp+0xc]; mov byte [edx+0x110], al
        this.field_0x114 = ackNumber | 0;                                 // 0x45a8fb..0x45a8fe: mov eax, [ebp+0x10]; mov [edx+0x114], eax
        return ackNumber;                                                // 0x45a904..0x45a905: pop ebp; ret 0xc (eax = [ebp+0x10])
    }

    // Port of sub_45a932 — PseudoC-result/sub_45a932.c; ghidra fcn.0045a932.c; disasm 0x45a932
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = destination SOCKADDR_IN (16 bytes). Copies the embedded
    // address +0x11c..+0x12b into *s0 and returns s0.
    /** Copies the embedded peer SOCKADDR_IN into outAddr and returns outAddr. */
    copyAddressTo(outAddr: any): any {
        const esi = this.field_0x11c;                            // 0x45a93b..0x45a93e: mov esi, [ebp-4]; add esi, 0x11c
        outAddr.field_0x0 = esi.field_0x0;                            // 0x45a947: movsd (dword 0: family word +0x0 ...
        outAddr.field_0x2 = esi.field_0x2;                            //            ... and port word +0x2)
        outAddr.field_0x4 = esi.field_0x4;                            // 0x45a948: movsd (dword 1: address +0x4)
        outAddr.field_0x8.set(esi.field_0x8);                         // 0x45a949..0x45a94a: movsd; movsd (dwords 2..3: bytes +0x8..+0xf)
        return outAddr;                                                // 0x45a94b: mov eax, [ebp+0x8]
    }

    // Port of sub_45a956 — PseudoC-result/sub_45a956.c; ghidra fcn.0045a956.c; disasm 0x45a956
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = source CPacketAck. Copy-assigns the payload (sub_443150),
    // length +0x108, +0x10c, byte +0x110, +0x114 and the SOCKADDR_IN +0x11c from s0. Returns eax = the address of the
    // stack local [ebp-0x10] (result of sub_45a932).
    // Register flow: ecx = ebx (= s0) is set at 0x45a965 / 0x45a97b and not written by sub_405230/sub_405250 (they only
    // write eax and their own frame), so the getters at 0x45a98b/0x45a996/0x45a9a1/0x45a9b0 run with ecx = s0;
    // edx = this (loaded at 0x45a982) is not written by those leaf getters.
    /** Copies payload, length, header fields and peer address from another CPacketAck. */
    assignFromPacketAck(source: any): any {
        const len = source.getPayloadLength();                              // 0x45a965..0x45a967: mov ecx, ebx; call sub_405230 (+0x108 length)
        // 0x45a96c: push eax (len) — stays on the stack as the 2nd argument of sub_443150
        const data = source.getPayloadBuffer();                             // 0x45a96d: call sub_405250 (ecx = ebx; returns &s0+8)
        // 0x45a972..0x45a976: push eax; mov ecx, [ebp-0x14]; call sub_443150 (ret 8: pops both pushes)
        this.setPayloadBytes(data, len);
        let eax: any = source.getPayloadLength();                                // 0x45a97b..0x45a97d: mov ecx, ebx; call sub_405230
        this.field_0x108 = eax | 0;                                // 0x45a985: mov [edx+0x108], eax
        eax = source.getSequence();                                    // 0x45a98b: call sub_45a8b5 (ecx = ebx)
        this.field_0x10c = eax | 0;                                // 0x45a990: mov [edx+0x10c], eax
        eax = source.getPlayerId();                                    // 0x45a996: call sub_45a8a1 (ecx = ebx)
        this.field_0x110 = (eax << 24) >> 24;                      // 0x45a99b: mov byte [edx+0x110], al
        eax = source.getAckNumber();                                    // 0x45a9a1: call sub_45a8d0 (ecx = ebx)
        this.field_0x114 = eax | 0;                                // 0x45a9a6: mov [edx+0x114], eax
        const var_10 = zeroInit({}, 'SOCKADDR_IN');               // [ebp-0x10..ebp-0x1]: local SOCKADDR_IN (decision X4), filled by sub_45a932
        eax = source.copyAddressTo(var_10);                            // 0x45a9ac..0x45a9b0: lea eax, [ebp-0x10]; push eax; call sub_45a932 (ecx = ebx)
        const esi = eax;                                          // 0x45a9b5: mov esi, eax
        const edi = this.field_0x11c;                              // 0x45a9b7..0x45a9b9: mov edi, edx; add edi, 0x11c
        edi.field_0x0 = esi.field_0x0;                            // 0x45a9bf: movsd (dword 0: family word +0x0 ...
        edi.field_0x2 = esi.field_0x2;                            //            ... and port word +0x2)
        edi.field_0x4 = esi.field_0x4;                            // 0x45a9c0: movsd (dword 1: address +0x4)
        edi.field_0x8.set(esi.field_0x8);                         // 0x45a9c1..0x45a9c2: movsd; movsd (dwords 2..3: bytes +0x8..+0xf)
        return eax;                                               // 0x45a9c3..0x45a9c9: ret 4 (eax = &[ebp-0x10], a dead stack address)
    }

    // Port of sub_45a9d0 — PseudoC-result/sub_45a9d0.c; ghidra fcn.0045a9d0.c; disasm 0x45a9d0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = source packet. Copies the payload (sub_443150) and the
    // length +0x108 from s0. Returns eax = the length (last sub_405230 result).
    /** Copies only the payload bytes and length from another packet. */
    assignPayloadFrom(source: any): any {
        const len = source.getPayloadLength();                              // 0x45a9db..0x45a9dd: mov ecx, ebx; call sub_405230 (+0x108 length)
        // 0x45a9e2: push eax (len) — stays on the stack as the 2nd argument of sub_443150
        const data = source.getPayloadBuffer();                             // 0x45a9e3: call sub_405250 (ecx = ebx; returns &s0+8)
        // 0x45a9e8..0x45a9ec: push eax; mov ecx, [ebp-0x4]; call sub_443150 (ret 8: pops both pushes)
        this.setPayloadBytes(data, len);
        const eax = source.getPayloadLength();                              // 0x45a9f1..0x45a9f3: mov ecx, ebx; call sub_405230
        this.field_0x108 = eax | 0;                              // 0x45a9f8..0x45a9fb: mov ecx, [ebp-4]; mov [ecx+0x108], eax
        return eax;                                               // 0x45aa01..0x45aa05: ret 4
    }

    // Port of sub_45b3d0 — PseudoC-result/sub_45b3d0.c; ghidra fcn.0045b3d0.c; disasm 0x45b3d0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = ack number → +0x114. eax at return = s0.
    /** Stores the acknowledgement number at +0x114. */
    setAckNumber(ackNumber: any): any {
        this.field_0x114 = ackNumber | 0;                              // 0x45b3da..0x45b3dd: mov ecx, [ebp-4]; mov [ecx+0x114], eax
        return ackNumber;                                               // 0x45b3e3..0x45b3e6: ret 4
    }

    // Port of sub_45b3f0 — PseudoC-result/sub_45b3f0.c; ghidra fcn.0045b3f0.c; disasm 0x45b3f0
    // __thiscall (ecx = this), plain ret. Increments the resend counter byte +0x118. eax at return = this.
    /** Increments the resend counter byte at +0x118. */
    incrementResendCount(): any {
        this.field_0x118 = ((this.field_0x118 + 1) << 24) >> 24;    // 0x45b3fa: inc byte [eax+0x118]
        return this;                                               // 0x45b400..0x45b403: ret (eax = this)
    }

    // Port of sub_45b6e0 — PseudoC-result/sub_45b6e0.c; ghidra fcn.0045b6e0.c; disasm 0x45b6e0
    // __thiscall (ecx = this), plain ret. Returns the resend counter byte +0x118 in al only (0x45b6e7: eax = this,
    // then 0x45b6ea: mov al, byte [eax+0x118]; upper 24 bits of eax = upper bits of `this`, never meaningful).
    /** Returns the resend counter byte at +0x118. */
    getResendCount(): any {
        return this.field_0x118;                                 // 0x45b6e7..0x45b6ea: mov eax, [ebp-4]; mov al, byte [eax+0x118] (al-only)
    }
}

