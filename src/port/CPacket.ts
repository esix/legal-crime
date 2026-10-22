// CPacket — vtable 0x48d81c, base CRefItem 0x477800, size 0x10c (Network.md §CPacket; _layouts.json "CPacket").
// Fields: +0x8 u8[0x100] payload (byte +0x8 = text length, text from +0x9), +0x108 i32 payload length.
// The payload is a Uint8Array(256) (zeroInit); `this + 8 + k` is payload (+0x8).subarray(k).
// Text builders all follow one shape: memset(this+8, 0, 0x100); sprintf(this+9, fmt, ...);
// byte +0x8 = strlen(this+9); +0x108 = strlen + 1 (Network.md §CPacket notes).
//
// CPacket (part 2) — vtable 0x48d81c, base CRefItem 0x477800, size 0x10c (Network.md §CPacket; _layouts.json "CPacket").
// Payload +0x8 is a Uint8Array(256); `this + 0xc` is payload (+0x8).subarray(4).
// <imports>
import { lo16s } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { atol, crtOperatorDelete, memmove, memset, sprintf, strlen } from "./crt.js";
// </imports>

// vtable 0x48d81c
export class CPacket extends CRefItem {
    // Original: sub_444740 at 0x444740
    // CPacket deleting dtor (vtable 0x48d81c slot +0). __thiscall (ecx = this), ret 4: s0 = flags.
    destroy(flags: any): any {
            this.destructPacket();                                // CPacket dtor
            if ((flags & 0x1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_442b70 at 0x442b70
    // CPacket ctor. __thiscall (ecx = this), plain ret; returns this.
    /** Constructor (CPacket). */
    initPacket(): any {
        this.initRefItem(0);                                 // CRefItem ctor, tag 0
        setClass(this, CPacket);
        this.payloadLength = 0;
        memset(this.payload, 0, 0x100);
        return this;
    }

    // Original: sub_442ba4 at 0x442ba4
    // CPacket dtor (non-deleting). __thiscall (ecx = this), plain ret; eax = sub_417710's result.
    /** Destructor (CPacket); does not free the object. */
    destructPacket(): any {
        setClass(this, CPacket);
        return this.destructRefItem();                             // CRefItem dtor
    }

    // Original: sub_405230 at 0x405230
    // Getter of +0x108 (payload length). __thiscall (ecx = this), plain ret.
    /** Returns the packet payload length (+0x108). */
    getPayloadLength(): any {
        return this.payloadLength;
    }

    // Original: sub_405250 at 0x405250
    // Returns &this+8 (payload). __thiscall (ecx = this), plain ret.
    /** Returns the packet payload byte buffer (+0x8). */
    getPayloadBuffer(): any {
        return this.payload;
    }

    // Original: sub_442bc0 at 0x442bc0
    // Append " %d" to a type-9 text packet. __thiscall (ecx = this), ret 4: s0 (callee reads the low word, movsx).
    /** Appends " %d" recipient id to a type-9 chat message if it fits; returns 1 on success. */
    appendChatRecipientId(recipientId: any): any {
        const msgType = this.getControlMessageType();
        if (msgType !== 9) {
            return 0;
        }
        const len = this.payloadLength;
        if (!(len <= 0xdc)) {
            return 0;
        }

        if (len < 0) {
            // UNVERIFIED: +0x108 < 0 makes the original write before the payload buffer (this + 8 + len);
            // a pointer before the start of a buffer cannot be represented.
            throw new Error('UNVERIFIED sub_442bc0: negative packet length ' + len);
        }

        sprintf(this.payload.subarray(len), 0x48d71c, lo16s(recipientId));
        const body = this.payload.subarray(1);
        this.payload[0] = strlen(body) & 0xff;
        this.payloadLength = (strlen(body) + 1) | 0;
        return 1;
    }

    // Original: sub_442c91 at 0x442c91
    // Build "-1 2 <s0> \n". __thiscall (ecx = this), ret 4: s0 (low word, movsx). Returns the new +0x108.
    /** Fills the payload with control message "-1 2 <id> \n"; returns the new length. */
    writePlayerIdMessage(playerId: any): any {
        memset(this.payload, 0, 0x100);
        // "-1 %ld %d \n"
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d720, 2, lo16s(playerId));
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 4
    }

    // Original: sub_442ce0 at 0x442ce0
    // Build "-1 4 ..." (fmt 0x48d72c). __thiscall (ecx = this), ret 0x18: s0 (low word, movsx), s1 (char*), s2,
    // s3 (char*), s4 (low word, movsx), s5. Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-4 player-info control message; returns the new length. */
    writePlayerInfoMessage(playerSlot: any, playerName: any, reservedValue: any, extraText: any, shortValue: any, longValue: any): any {
        memset(this.payload, 0, 0x100);
        const len3 = strlen(extraText);
        const len1 = strlen(playerName);
        // "-1 %ld %d %d %lu %s %ld %lu %s %ld \n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, 0x48d72c, 4, lo16s(playerSlot), lo16s(shortValue), len1, playerName, reservedValue, len3, extraText, longValue);
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 0x18
    }

    // Original: sub_442d60 at 0x442d60
    // Build "-1 7 ..." (fmt 0x48d751). __thiscall (ecx = this), ret 0xc: s0 (char*), s1 (char*), s2 (low word, movsx).
    // Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-7 control message (name, text, value); returns new length. */
    writeNoticeMessage(senderName: any, text: any, value: any): any {
        memset(this.payload, 0, 0x100);
        const len1 = strlen(text);
        const len0 = strlen(senderName);
        // "-1 %ld %lu %s %lu %s %d\n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, 0x48d751, 7, len0, senderName, len1, text, lo16s(value));
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 0xc
    }

    // Original: sub_442e77 at 0x442e77
    // Build "-1 6 <s0> \n". __thiscall (ecx = this), ret 4: s0 (low word, movsx). Returns the new +0x108.
    /** Fills the payload with control message "-1 6 <id> \n"; returns the new length. */
    writeKickPlayerMessage(playerId: any): any {
        memset(this.payload, 0, 0x100);
        // "-1 %ld %d \n"
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d720, 6, lo16s(playerId));
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 4
    }

    // Original: sub_442ec6 at 0x442ec6
    // Build "-1 5 ..." (fmt 0x48d779). __thiscall (ecx = this), ret 8: s0 (char*), s1 (char*).
    // Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-5 chat control message (sender, text); returns new length. */
    writeChatMessage(senderName: any, text: any): any {
        memset(this.payload, 0, 0x100);
        const len1 = strlen(text);
        const len0 = strlen(senderName);
        // "-1 %ld %lu %s %lu %s \n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, 0x48d779, 5, len0, senderName, len1, text);
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 8
    }

    // Original: sub_442f34 at 0x442f34
    // Build "-1 3 ..." (fmt 0x48d790). __thiscall (ecx = this), ret 0x18: s0, s1, s2 (char*), s3 (char*), s4, s5
    // (all pushed as full dwords). Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-3 game-settings control message; returns the new length. */
    writeGameSettingsMessage(settingsMode: any, firstValue: any, firstText: any, secondText: any, cashAmount: any, lastValue: any): any {
        memset(this.payload, 0, 0x100);
        const len3 = strlen(secondText);
        const len2 = strlen(firstText);
        // "-1 %ld %ld %ld %lu %s %lu %s %ld %ld\n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, 0x48d790, 3, settingsMode, firstValue, len2, firstText, len3, secondText, cashAmount, lastValue);
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 0x18
    }

    // Original: sub_442fb0 at 0x442fb0
    // Build "-1 9 ..." (fmt 0x48d7b6). __thiscall (ecx = this), ret 8: s0 (char*), s1 (char*).
    // Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-9 chat header (sender, text) awaiting recipient ids. */
    writeTargetedChatMessage(senderName: any, text: any): any {
        memset(this.payload, 0, 0x100);
        const len1 = strlen(text);
        const len0 = strlen(senderName);
        // "-1 %ld %lu %s %lu %s "
        const body = this.payload.subarray(1);
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, 0x48d7b6, 9, len0, senderName, len1, text);
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 8
    }

    // Original: sub_443020 at 0x443020
    // Build "-1 10 \n". __thiscall (ecx = this), plain ret. Returns the new +0x108.
    /** Fills the payload with argument-less control message "-1 10 \n"; returns new length. */
    writeControlMessage10(): any {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d7cc, 0xa);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret
    }

    // Original: sub_443068 at 0x443068
    // Build "-1 1 \n". __thiscall (ecx = this), plain ret. Returns the new +0x108.
    /** Fills the payload with control message "-1 1 \n" (join request); returns new length. */
    writeJoinRequestMessage(): any {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d7cc, 1);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret
    }

    // Original: sub_4430b0 at 0x4430b0
    // Build "-1 0 \n". __thiscall (ecx = this), plain ret. Returns the new +0x108.
    /** Fills the payload with control message "-1 0 \n" (leave game); returns new length. */
    writeQuitMessage(): any {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d7cc, 0);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret
    }

    // Original: sub_4430f8 at 0x4430f8
    // Build "-1 8 <s0> <s1>\n". __thiscall (ecx = this), ret 8: s0, s1 (low words, movsx). Returns the new +0x108.
    /** Fills the payload with control message "-1 8 <a> <b>\n"; returns the new length. */
    writeValuePairMessage(firstValue: any, secondValue: any): any {
        memset(this.payload, 0, 0x100);
        // "-1 %ld %d %d\n"
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d7d5, 8, lo16s(firstValue), lo16s(secondValue));
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = (((bodyLen << 24) >> 24) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 8
    }

    // Original: sub_443150 at 0x443150
    // Raw payload copy. __thiscall (ecx = this), ret 8: s0 = src bytes, s1 = length (int32).
    // Returns memcpy's result (eax = this+8).
    /** Clears the payload, copies up to 256 bytes into it and sets the length. */
    setPayloadBytes(sourceBytes: any, byteCount: any): any {
        const count = byteCount | 0;
        const dest = this.payload;
        memset(dest, 0, 0x100);
        let copyLen: any = 0x100;
        if (!(count > copyLen)) {
            copyLen = count;
        }

        // UNVERIFIED: a negative s1 passes the signed clamp and memmove gets a huge size_t (original overruns
        // the payload; the crt.js shim throws on the first out-of-bounds write).
        const result = memmove(dest, sourceBytes, copyLen);
        this.payloadLength = count;
        return result;
    }

    // Original: sub_443197 at 0x443197
    // Validity test of a "-1 ..." text packet. __thiscall (ecx = this), plain ret.
    /** Returns 1 if the payload is a "-1 ..." text control message of length >= 6. */
    isTextControlMessage(): any {
        if (this.payloadLength < 6) {
            return 0;
        }
        if (this.payload[1] !== 0x2d) {
            return 0;
        }
        if (this.payload[2] !== 0x31) {
            return 0;
        }
        return 1;
    }

    // Original: sub_443fd0 at 0x443fd0
    // Message type = atoi(this+0xc) (the number after "-1 "). __thiscall (ecx = this), plain ret.
    /** Returns the control message type parsed (atoi) after the "-1 " prefix. */
    getControlMessageType(): any {
        const msgType = atol(this.payload.subarray(4));
        return msgType;
    }
}
