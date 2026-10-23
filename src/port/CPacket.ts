// CPacket — vtable 0x48d81c, base CRefItem 0x477800, size 0x10c (Network.md §CPacket; _layouts.json "CPacket").
// Fields: +0x8 u8[0x100] payload (byte +0x8 = text length, text from +0x9), +0x108 i32 payload length.
// The payload is a Uint8Array(256) (zeroInit); `this + 8 + k` is payload (+0x8).subarray(k).
// Text builders all follow one shape: memset(this+8, 0, 0x100); sprintf(this+9, fmt, ...);
// byte +0x8 = strlen(this+9); +0x108 = strlen + 1 (Network.md §CPacket notes).
//
// CPacket (part 2) — vtable 0x48d81c, base CRefItem 0x477800, size 0x10c (Network.md §CPacket; _layouts.json "CPacket").
// Payload +0x8 is a Uint8Array(256); `this + 0xc` is payload (+0x8).subarray(4).
// <imports>
import { cadd, cbyte, int16, localRef, uge } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { atoi, atol, crtOperatorDelete, memmove, memset, sprintf, sscanf, strlen } from "./crt.js";
// </imports>

// vtable 0x48d81c
export class CPacket extends CRefItem {
    // Original: sub_444740 at 0x444740
    // CPacket deleting dtor (vtable 0x48d81c slot +0). __thiscall (ecx = this), ret 4: s0 = flags.
    destroy(flags: any) {
            this.destructPacket();                                // CPacket dtor
            if ((flags & 1) !== 0) {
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
    getPayloadLength() {
        return this.payloadLength;
    }

    // Original: sub_405250 at 0x405250
    // Returns &this+8 (payload). __thiscall (ecx = this), plain ret.
    /** Returns the packet payload byte buffer (+0x8). */
    getPayloadBuffer() {
        return this.payload;
    }

    // Original: sub_442bc0 at 0x442bc0
    // Append " %d" to a type-9 text packet. __thiscall (ecx = this), ret 4: s0 (callee reads the low word, movsx).
    /** Appends " %d" recipient id to a type-9 chat message if it fits; returns 1 on success. */
    appendChatRecipientId(recipientId: any) {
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

        sprintf(this.payload.subarray(len), 0x48d71c, int16(recipientId));
        const body = this.payload.subarray(1);
        this.payload[0] = strlen(body) & 0xff;
        this.payloadLength = (strlen(body) + 1) | 0;
        return 1;
    }

    // Original: sub_442c91 at 0x442c91
    // Build "-1 2 <s0> \n". __thiscall (ecx = this), ret 4: s0 (low word, movsx). Returns the new +0x108.
    /** Fills the payload with control message "-1 2 <id> \n"; returns the new length. */
    writePlayerIdMessage(playerId: any) {
        memset(this.payload, 0, 0x100);
        // "-1 %ld %d \n"
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d720, 2, int16(playerId));
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 4
    }

    // Original: sub_442ce0 at 0x442ce0
    // Build "-1 4 ..." (fmt 0x48d72c). __thiscall (ecx = this), ret 0x18: s0 (low word, movsx), s1 (char*), s2,
    // s3 (char*), s4 (low word, movsx), s5. Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-4 player-info control message; returns the new length. */
    writePlayerInfoMessage(playerSlot: any, playerName: any, reservedValue: any, extraText: any, shortValue: any, longValue: any) {
        memset(this.payload, 0, 0x100);
        const len3 = strlen(extraText);
        const len1 = strlen(playerName);
        // "-1 %ld %d %d %lu %s %ld %lu %s %ld \n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, 0x48d72c, 4, int16(playerSlot), int16(shortValue), len1, playerName, reservedValue, len3, extraText, longValue);
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 0x18
    }

    // Original: sub_442d60 at 0x442d60
    // Build "-1 7 ..." (fmt 0x48d751). __thiscall (ecx = this), ret 0xc: s0 (char*), s1 (char*), s2 (low word, movsx).
    // Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-7 control message (name, text, value); returns new length. */
    writeNoticeMessage(senderName: any, text: any, value: any) {
        memset(this.payload, 0, 0x100);
        const len1 = strlen(text);
        const len0 = strlen(senderName);
        // "-1 %ld %lu %s %lu %s %d\n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, 0x48d751, 7, len0, senderName, len1, text, int16(value));
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 0xc
    }

    // Original: sub_442e77 at 0x442e77
    // Build "-1 6 <s0> \n". __thiscall (ecx = this), ret 4: s0 (low word, movsx). Returns the new +0x108.
    /** Fills the payload with control message "-1 6 <id> \n"; returns the new length. */
    writeKickPlayerMessage(playerId: any) {
        memset(this.payload, 0, 0x100);
        // "-1 %ld %d \n"
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d720, 6, int16(playerId));
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 4
    }

    // Original: sub_442ec6 at 0x442ec6
    // Build "-1 5 ..." (fmt 0x48d779). __thiscall (ecx = this), ret 8: s0 (char*), s1 (char*).
    // Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-5 chat control message (sender, text); returns new length. */
    writeChatMessage(senderName: any, text: any) {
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
    writeGameSettingsMessage(settingsMode: any, firstValue: any, firstText: any, secondText: any, cashAmount: any, lastValue: any) {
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
    writeTargetedChatMessage(senderName: any, text: any) {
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
    writeControlMessage10() {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d7cc, 0xa);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret
    }

    // Original: sub_443068 at 0x443068
    // Build "-1 1 \n". __thiscall (ecx = this), plain ret. Returns the new +0x108.
    /** Fills the payload with control message "-1 1 \n" (join request); returns new length. */
    writeJoinRequestMessage() {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d7cc, 1);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret
    }

    // Original: sub_4430b0 at 0x4430b0
    // Build "-1 0 \n". __thiscall (ecx = this), plain ret. Returns the new +0x108.
    /** Fills the payload with control message "-1 0 \n" (leave game); returns new length. */
    writeQuitMessage() {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d7cc, 0);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret
    }

    // Original: sub_4430f8 at 0x4430f8
    // Build "-1 8 <s0> <s1>\n". __thiscall (ecx = this), ret 8: s0, s1 (low words, movsx). Returns the new +0x108.
    /** Fills the payload with control message "-1 8 <a> <b>\n"; returns the new length. */
    writeValuePairMessage(firstValue: any, secondValue: any) {
        memset(this.payload, 0, 0x100);
        // "-1 %ld %d %d\n"
        const body = this.payload.subarray(1);
        sprintf(body, 0x48d7d5, 8, int16(firstValue), int16(secondValue));
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;                                         // eax at ret 8
    }

    // Original: sub_443150 at 0x443150
    // Raw payload copy. __thiscall (ecx = this), ret 8: s0 = src bytes, s1 = length (int32).
    // Returns memcpy's result (eax = this+8).
    /** Clears the payload, copies up to 256 bytes into it and sets the length. */
    setPayloadBytes(sourceBytes: any, byteCount: any) {
        const count = byteCount | 0;
        const dest = this.payload;
        memset(dest, 0, 0x100);
        let copyLen = 0x100;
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
    isTextControlMessage() {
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
    getControlMessageType() {
        const msgType = atol(this.payload.subarray(4));
        return msgType;
    }

    // Original: sub_442c32 at 0x442c32
    // thiscall on CPacket, ret 4: returns 1 if the packet text (field_0x8 from [1]) contains two spaces and the
    // number after the second one (atoi) equals the low word of s0; else 0.
    /** True if the packet's third token parses to the given player number. */
    isForPlayer(playerNumber: any) {
      let pos = 1;
      let spaces = 0;
      if (this.payload[1] !== 0) {
        let ecxIdx = 1;
        for (;;) {
          // UNVERIFIED: if field_0x8 holds no NUL after [1] before the second space, the original reads past the
          // 256-byte array (into +0x108 and beyond) here.
          if (this.payload[ecxIdx] === 0x20) {
            spaces = (spaces + 1) | 0;
          }
          ecxIdx = ecxIdx + 1;
          pos = (pos + 1) | 0;
          if (uge(spaces, 2)) break;
          if (this.payload[ecxIdx] === 0) break;
        }
      }
      if (spaces === 2) {
        if (this.payload[pos] !== 0) {
          const value = atoi(this.payload.subarray(pos));
          if ((value & 0xffff) === (playerNumber & 0xffff)) {
            return 1;
          }
        }
      }
      return 0;
    }

    // Original: sub_4431c0 at 0x4431c0
    // __thiscall (ecx = CPacket, s0 = int16 out-param). For a type-2 message: skip past the second space of the
    // text at field_0x8[1..] and store atoi of the rest into *s0; returns 1, else 0.
    /** Parses a "-1 2 <id>" control packet into an int16 player id; returns 1 on success. */
    readPlayerIdMessage(outPlayerId: any) {
      let pos = 1;
      let spaceCount = 0;
      const msgType = this.getControlMessageType();
      if (msgType !== 2) {
        return 0;
      }
      if (cbyte(this.payload, 1) !== spaceCount) {
        let p = 1;
        for (;;) {
          if (cbyte(this.payload, p) === 0x20) {
            spaceCount = spaceCount + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(spaceCount, 2)) break;
          if (cbyte(this.payload, p) === 0) break;
        }
      }
      if (spaceCount !== 2) {
        return 0;
      }
      // the pointer this+esi+8 is
      // tested against NULL (it never is one).
      const ptr = cadd(this.payload, pos);
      if (ptr !== 0) {
        // add esp, 0x4 @0x443221
        const playerId = atoi(cadd(this.payload, pos));
        outPlayerId.set((playerId << 16) >> 16);
        return 1;
      }
      return 0;
    }

    // Original: sub_443230 at 0x443230
    // __thiscall (ecx = CPacket, s0/s1 = int out-params). For a type-8 message:
    // sscanf(this+9, "%*d %*ld %d %d\n", s0, s1); returns 1, else 0.
    /** Parses a type-8 "-1 8 <a> <b>" control packet into two ints; returns 1 on success. */
    readValuePairMessage(outFirstValue: any, outSecondValue: any) {
      const msgType = this.getControlMessageType();
      if (msgType !== 8) {
        return 0;
      }
      // "%*d %*ld %d %d\n", PseudoC line 13
      // eax = [ebp-0x4] + 0x9; push eax; call sub_46a404 (sscanf); add esp, 0x10 @0x443263 (4 slots pushed).
      // The sscanf result is discarded.
      sscanf(cadd(this.payload, 1), 0x48d7e3, outFirstValue, outSecondValue);
      return 1;
    }

    // Original: sub_443271 at 0x443271
    // __thiscall (ecx = CPacket; s0, s1 = int16 out-params; s2 = char* out-buffer; s3 = int32 out-param;
    // s4 = char* out-buffer; s5 = int32 out-param). Parses a type-4 message "<x> <x> <s0> <s1> <len> <s2 bytes>
    // <s3> <len> <s4 bytes> <s5>" (fields after the second space, separated by single spaces; the two strings are
    // length-prefixed and copied byte by byte, then NUL-terminated). Returns 1 on success, 0 on a malformed message.
    // Network.md: sub_444860 calls it with (this+8, this+0xa, this+0xc, this+0x20, this+0x24, this+0x60).
    /** Parses a type-4 player-info control packet with its two length-prefixed strings. */
    readPlayerInfoMessage(outPlayerSlot: any, outShortValue: any, outPlayerName: any, outReservedValue: any, outExtraText: any, outLongValue: any) {
      let pos = 1;
      let count = 0;
      let value = this.getControlMessageType();
      if (value !== 4) {
        return 0;
      }
      const buf = this.payload;                     // this + 8 (payload base)
      if (cbyte(buf, 1) !== count) {
        let p = 1;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 2)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 2) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- field 1: int16 -> *s0 ----
      const slotPos = pos;
      value = atoi(cadd(buf, pos));
      outPlayerSlot.set((value << 16) >> 16);
      count = 0;                                          // add esp, 0x4 @0x4432d1
      if (cbyte(buf, slotPos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- field 2: int16 -> *s1 ----
      const shortPos = pos;
      value = atoi(cadd(buf, pos));
      outShortValue.set((value << 16) >> 16);
      count = 0;                                          // add esp, 0x4 @0x44330f
      if (cbyte(buf, shortPos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- field 3: length of string 1 ----
      const len1Pos = pos;
      let strLen = atol(cadd(buf, pos));
      count = 0;                                          // add esp, 0x4 @0x44334a
      if (cbyte(buf, len1Pos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- string 1: var_20 bytes -> s2, NUL-terminated ----
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        const str1Start = pos;
        do {
          const ch = cbyte(buf, srcPos);
          const dstIdx = srcPos - str1Start;
          // UNVERIFIED: original can overflow s2 here (length comes from the packet, no capacity check; X8)
          outPlayerName[dstIdx] = ch;
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      outPlayerName[count] = 0;
      pos = (pos + (strLen + 1)) | 0;

      // ---- field 4: int32 -> *s3 ----
      const reservedPos = pos;
      value = atol(cadd(buf, pos));
      outReservedValue.set(value | 0);
      count = 0;                                          // add esp, 0x4 @0x4433bf
      if (cbyte(buf, reservedPos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- field 5: length of string 2 ----
      const len2Pos = pos;
      strLen = atol(cadd(buf, pos));
      count = 0;                                          // add esp, 0x4 @0x4433fa
      if (cbyte(buf, len2Pos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- string 2: var_20 bytes -> s4, NUL-terminated ----
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        const str2Start = pos;
        do {
          const ch = cbyte(buf, srcPos);
          const dstIdx = srcPos - str2Start;
          // UNVERIFIED: original can overflow s4 here (length comes from the packet, no capacity check; X8)
          outExtraText[dstIdx] = ch;
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      outExtraText[count] = 0;
      pos = (pos + (strLen + 1)) | 0;

      // ---- field 6: int32 -> *s5 ----
      value = atol(cadd(buf, pos));
      outLongValue.set(value | 0);
      return 1;
    }

    // Original: sub_443550 at 0x443550
    // __thiscall (ecx = CPacket; s0, s1 = char* out-buffers; s2 = the third stack slot, see below). Parses a
    // type-7 message "<x> <x> <len> <s0 bytes> <len> <s1 bytes> [<int>]". Returns 1 once both strings are copied,
    // 0 on a malformed message.
    // The original overwrites its own third argument slot with 0 (`mov [ebp+0x10], ebx` @0x44367b) and later
    // stores the trailing atoi result through that slot (@0x4436ab) — a word store to address 0. The caller's
    // s2 (sub_444aa0 pushes `lea ecx,[ebp-0x2]` @0x444aba) is therefore never written.
    /** Parses a type-7 notice packet (sender, text, value); the value is never stored. */
    readNoticeMessage(outSenderName: any, outText: any, unusedValueSlot: any) {
      let pos = 1;
      let count = 0;
      let value = this.getControlMessageType();
      if (value !== 7) {
        return 0;
      }
      const buf = this.payload;                     // this + 8 (payload base)
      if (cbyte(buf, 1) !== count) {
        let p = 1;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 2)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 2) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- length of string 1 ----
      const len1Pos = pos;
      let strLen = atol(cadd(buf, pos));
      count = 0;                                          // add esp, 0x4 @0x4435ad
      if (cbyte(buf, len1Pos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- string 1: var_14 bytes -> s0, NUL-terminated ----
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        const str1Start = pos;
        do {
          const ch = cbyte(buf, srcPos);
          const dstIdx = srcPos - str1Start;
          // UNVERIFIED: original can overflow s0 here (length comes from the packet, no capacity check; X8)
          outSenderName[dstIdx] = ch;
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      outSenderName[count] = 0;
      pos = (pos + (strLen + 1)) | 0;

      // ---- length of string 2 ----
      const len2Pos = pos;
      strLen = atol(cadd(buf, pos));
      count = 0;                                          // add esp, 0x4 @0x443620
      if (cbyte(buf, len2Pos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- string 2: var_14 bytes -> s1, NUL-terminated ----
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        const str2Start = pos;
        do {
          const ch = cbyte(buf, srcPos);
          const dstIdx = srcPos - str2Start;
          // UNVERIFIED: original can overflow s1 here (length comes from the packet, no capacity check; X8)
          outText[dstIdx] = ch;
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      outText[count] = 0;
      pos = (pos + (strLen + 1)) | 0;

      // ---- optional trailing int ----
      count = 0;
      const arg_10 = 0;                                 // s2's slot is overwritten with 0
      if (cbyte(buf, pos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count === 1) {
        if (cbyte(buf, pos) !== 0) {
          value = atoi(cadd(buf, pos));
          // ecx is arg_10 = 0 (PseudoC: `*0 = ...`).
          // UNVERIFIED: the original stores a word to address 0 here (access violation in Win32); a store
          // through NULL cannot be represented, so the port throws.
          throw new Error('sub_443550: word store through NULL at 0x4436ab (arg_10 = ' + arg_10 + ', ax = ' + (value & 0xffff) + ')');
        }
      }
      return 1;
    }

    // Original: sub_443752 at 0x443752
    // __thiscall (ecx = CPacket, s0 = int16 out-param, s1 = int32 out-param). Parses a type-11 message
    // "<x> <x> <int16> <int32>". Returns 1 on success, else 0.
    /** Parses a type-11 ping control packet into player id and send tick. */
    readPingMessage(outPlayerId: any, outSendTick: any) {
      let pos = 1;
      let spaceCount = 0;
      let value = this.getControlMessageType();
      if (value !== 0xb) {
        return 0;
      }
      const buf = this.payload;                        // this + 8 (payload base)
      if (cbyte(buf, 1) !== spaceCount) {
        let p = 1;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            spaceCount = spaceCount + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(spaceCount, 2)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (spaceCount !== 2) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      const idPos = pos;
      value = atoi(cadd(buf, pos));
      outPlayerId.set((value << 16) >> 16);
      spaceCount = 0;                                          // add esp, 0x4 @0x443797
      if (cbyte(buf, idPos) !== spaceCount) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            spaceCount = spaceCount + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(spaceCount, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (spaceCount !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      value = atol(cadd(buf, pos));
      outSendTick.set(value | 0);
      return 1;
    }

    // Original: sub_443814 at 0x443814
    // __thiscall (ecx = CPacket, s0 = int16 out-param, s1 = int32 out-param). Same as sub_443752 for a type-12
    // message "<x> <x> <int16> <int32>". Returns 1 on success, else 0.
    /** Parses a type-12 ping reply control packet into player id and echoed tick. */
    readPingReplyMessage(outPlayerId: any, outEchoedTick: any) {
      let pos = 1;
      let spaceCount = 0;
      let value = this.getControlMessageType();
      if (value !== 0xc) {
        return 0;
      }
      const buf = this.payload;                        // this + 8 (payload base)
      if (cbyte(buf, 1) !== spaceCount) {
        let p = 1;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            spaceCount = spaceCount + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(spaceCount, 2)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (spaceCount !== 2) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      const idPos = pos;
      value = atoi(cadd(buf, pos));
      outPlayerId.set((value << 16) >> 16);
      spaceCount = 0;                                          // add esp, 0x4 @0x443859
      if (cbyte(buf, idPos) !== spaceCount) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            spaceCount = spaceCount + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(spaceCount, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (spaceCount !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      value = atol(cadd(buf, pos));
      outEchoedTick.set(value | 0);
      return 1;
    }

    // Original: sub_4438d6 at 0x4438d6
    // __thiscall (ecx = CPacket, s0 = int16 out-param). Same as sub_4431c0 for a type-6 message: skip past the
    // second space and store atoi of the rest into *s0; returns 1, else 0.
    /** Parses a "-1 6 <id>" kick-player control packet into an int16 player id. */
    readKickPlayerMessage(outPlayerId: any) {
      let pos = 1;
      let spaceCount = 0;
      const msgType = this.getControlMessageType();
      if (msgType !== 6) {
        return 0;
      }
      if (cbyte(this.payload, 1) !== spaceCount) {
        let p = 1;
        for (;;) {
          if (cbyte(this.payload, p) === 0x20) {
            spaceCount = spaceCount + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(spaceCount, 2)) break;
          if (cbyte(this.payload, p) === 0) break;
        }
      }
      if (spaceCount !== 2) {
        return 0;
      }
      // the pointer this+esi+8 is
      // tested against NULL (it never is one).
      const ptr = cadd(this.payload, pos);
      if (ptr !== 0) {
        // add esp, 0x4 @0x443937
        const playerId = atoi(cadd(this.payload, pos));
        outPlayerId.set((playerId << 16) >> 16);
        return 1;
      }
      return 0;
    }

    // Original: sub_443946 at 0x443946
    // __thiscall (ecx = CPacket; s0, s1 = char* out-buffers). Parses a type-5 message
    // "<x> <x> <len> <s0 bytes> <len> <s1 bytes>" (both strings copied byte by byte and NUL-terminated).
    // Returns 1 on success, else 0.
    /** Parses a type-5 chat control packet into sender name and text strings. */
    readChatMessage(outSenderName: any, outText: any) {
      let pos = 1;
      let count = 0;
      const msgType = this.getControlMessageType();
      if (msgType !== 5) {
        return 0;
      }
      const buf = this.payload;                     // this + 8 (payload base)
      if (cbyte(buf, 1) !== count) {
        let p = 1;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 2)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 2) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- length of string 1 ----
      const nameLenPos = pos;
      let fieldLen = atol(cadd(buf, pos));
      count = 0;                                          // add esp, 0x4 @0x4439a3
      if (cbyte(buf, nameLenPos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- string 1: var_14 bytes -> s0, NUL-terminated ----
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        const nameStart = pos;
        do {
          const ch = cbyte(buf, src);
          const dst = src - nameStart;
          // UNVERIFIED: original can overflow s0 here (length comes from the packet, no capacity check; X8)
          outSenderName[dst] = ch;
          src = src + 1;
          count = count + 1;
        } while (count < fieldLen);
      }
      outSenderName[count] = 0;
      pos = (pos + (fieldLen + 1)) | 0;

      // ---- length of string 2 ----
      const textLenPos = pos;
      fieldLen = atol(cadd(buf, pos));
      count = 0;                                          // add esp, 0x4 @0x443a16
      if (cbyte(buf, textLenPos) !== count) {
        let p = pos;
        for (;;) {
          if (cbyte(buf, p) === 0x20) {
            count = count + 1;
          }
          p = p + 1;
          pos = pos + 1;
          if (uge(count, 1)) break;
          if (cbyte(buf, p) === 0) break;
        }
      }
      if (count !== 1) return 0;
      if (cbyte(buf, pos) === 0) return 0;

      // ---- string 2: var_14 bytes -> s1, NUL-terminated ----
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        const textStart = pos;
        do {
          const ch = cbyte(buf, src);
          const dst = src - textStart;
          // UNVERIFIED: original can overflow s1 here (length comes from the packet, no capacity check; X8)
          outText[dst] = ch;
          src = src + 1;
          count = count + 1;
        } while (count < fieldLen);
      }
      outText[count] = 0;
      return 1;
    }

    // Original: sub_443ae4 at 0x443ae4
    // __thiscall (ecx = CPacket), 6 stack slots (ret 0x18). Parses a type-3 packet body
    // "<x> <y> <n1> <str1> <n2> <str2> <a> <b>": skips two space-separated words, then
    // s0 = atoi, s1 = atoi, s2 = n1 bytes copied + NUL, s3 = n2 bytes copied + NUL, s4 = atol, s5 = atol.
    // Returns 1 on success, 0 on any parse failure.
    // UNVERIFIED: indices are never bounded; the original can read past field_0x8[255] into +0x108 here.
    // UNVERIFIED: s2/s3 copies are unbounded (original can overflow the caller's buffers).
    /** Parses a type-3 text packet into two ints, two strings and two longs; returns 1 or 0. */
    readGameSettingsMessage(outNum0: any, outNum1: any, outName: any, outText: any, outValue0: any, outValue1: any) {
      let pos = 1;
      let count = 0;
      let tmp;
      let fieldLen;
      if (this.getControlMessageType() !== 3) {
        return 0;
      }
      if (this.payload[1] !== 0) {
        tmp = 1;                                            // index 1 of field_0x8
        do {
          if (this.payload[tmp] === 0x20) {
            count = (count + 1) | 0;
          }
          tmp = (tmp + 1) | 0;
          pos = (pos + 1) | 0;
          if (uge(count, 2)) {
            break;
          }
        } while (this.payload[tmp] !== 0);
      }
      if (count !== 2) {
        return 0;
      }
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- s0 = atoi ----
      const num0Str = this.payload.subarray(pos);
      tmp = atoi(num0Str);                             // add esp, 4 @0x443b43
      outNum0.set(tmp);
      count = 0;
      if (num0Str[0] !== 0) {
        tmp = pos;
        do {
          if (this.payload[tmp] === 0x20) {
            count = (count + 1) | 0;
          }
          tmp = (tmp + 1) | 0;
          pos = (pos + 1) | 0;
          if (uge(count, 1)) {
            break;
          }
        } while (this.payload[tmp] !== 0);
      }
      if (count !== 1) {
        return 0;
      }
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- s1 = atoi ----
      const num1Str = this.payload.subarray(pos);
      tmp = atoi(num1Str);                             // add esp, 4 @0x443b80
      outNum1.set(tmp);
      count = 0;
      if (num1Str[0] !== 0) {
        tmp = pos;
        do {
          if (this.payload[tmp] === 0x20) {
            count = (count + 1) | 0;
          }
          tmp = (tmp + 1) | 0;
          pos = (pos + 1) | 0;
          if (uge(count, 1)) {
            break;
          }
        } while (this.payload[tmp] !== 0);
      }
      if (count !== 1) {
        return 0;
      }
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- n1 = atoi ----
      const nameLenStr = this.payload.subarray(pos);
      fieldLen = atoi(nameLenStr);
      count = 0;
      if (nameLenStr[0] !== 0) {
        tmp = pos;
        do {
          if (this.payload[tmp] === 0x20) {
            count = (count + 1) | 0;
          }
          tmp = (tmp + 1) | 0;
          pos = (pos + 1) | 0;
          if (uge(count, 1)) {
            break;
          }
        } while (this.payload[tmp] !== 0);
      }
      if (count !== 1) {
        return 0;
      }
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- s2 = n1 bytes ----
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        const nameStart = pos;
        do {
          const ch = this.payload[src];
          const dst = (src - nameStart) | 0;
          outName[dst] = ch;
          src = (src + 1) | 0;
          count = (count + 1) | 0;
        } while (count < fieldLen);
      }
      outName[count] = 0;
      pos = (pos + ((fieldLen + 1) | 0)) | 0;
      // A negative n1 can move esi before the start of field_0x8 (into the CPacket header); a byte view cannot
      // represent that pointer.
      if (pos < 0) {
        throw new Error('sub_443ae4: pointer before the start of field_0x8 (UNVERIFIED, §12b)');
      }
      // ---- n2 = atoi ----
      const textLenStr = this.payload.subarray(pos);
      fieldLen = atoi(textLenStr);
      count = 0;
      if (textLenStr[0] !== 0) {
        tmp = pos;
        do {
          if (this.payload[tmp] === 0x20) {
            count = (count + 1) | 0;
          }
          tmp = (tmp + 1) | 0;
          pos = (pos + 1) | 0;
          if (uge(count, 1)) {
            break;
          }
        } while (this.payload[tmp] !== 0);
      }
      if (count !== 1) {
        return 0;
      }
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- s3 = n2 bytes ----
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        const textStart = pos;
        do {
          const ch = this.payload[src];
          const dst = (src - textStart) | 0;
          outText[dst] = ch;
          src = (src + 1) | 0;
          count = (count + 1) | 0;
        } while (count < fieldLen);
      }
      outText[count] = 0;
      pos = (pos + ((fieldLen + 1) | 0)) | 0;
      // A negative n2 can move esi before the start of field_0x8 (into the CPacket header); a byte view cannot
      // represent that pointer.
      if (pos < 0) {
        throw new Error('sub_443ae4: pointer before the start of field_0x8 (UNVERIFIED, §12b)');
      }
      // ---- s4 = atol ----
      const value0Str = this.payload.subarray(pos);
      tmp = atol(value0Str);                              // add esp, 4 @0x443ca3
      outValue0.set(tmp);
      count = 0;
      if (value0Str[0] !== 0) {
        tmp = pos;
        do {
          if (this.payload[tmp] === 0x20) {
            count = (count + 1) | 0;
          }
          tmp = (tmp + 1) | 0;
          pos = (pos + 1) | 0;
          if (uge(count, 1)) {
            break;
          }
        } while (this.payload[tmp] !== 0);
      }
      if (count !== 1) {
        return 0;
      }
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- s5 = atol ----
      // add esp, 4 @0x443cd7
      tmp = atol(this.payload.subarray(pos));
      outValue1.set(tmp);
      return 1;
    }

    // Original: sub_443dc2 at 0x443dc2
    // __thiscall (ecx = CPacket), 3 stack slots (ret 0xc): s0 = id (only the low word is compared), s1/s2 = char*.
    // Parses a type-9 packet body "<x> <y> <n1> <str1> <n2> <str2> <id> <id> ...": skips two words, copies
    // n1 bytes to s1 and n2 bytes to s2 (each NUL-terminated), then scans the remaining words and returns 1 if
    // any word's atoi low word equals s0's low word, else 0.
    // UNVERIFIED: indices are never bounded; the original can read past field_0x8[255] into +0x108 here.
    // UNVERIFIED: s1/s2 copies are unbounded (original can overflow the caller's buffers).
    /** Parses a type-9 chat packet into sender and text; returns 1 if playerId is a recipient. */
    readTargetedChatMessage(playerId: any, outSender: any, outText: any) {
      let pos = 1;
      let count = 0;
      let tmp;
      let fieldLen;
      tmp = this.getControlMessageType();
      if (tmp !== 9) {
        return 0;
      }
      if (this.payload[1] !== 0) {
        tmp = 1;                                            // index 1 of field_0x8
        do {
          if (this.payload[tmp] === 0x20) {
            count = (count + 1) | 0;
          }
          tmp = (tmp + 1) | 0;
          pos = (pos + 1) | 0;
          if (uge(count, 2)) {
            break;
          }
        } while (this.payload[tmp] !== 0);
      }
      if (count !== 2) {
        return 0;
      }
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- n1 = atol ----
      const senderLenStr = this.payload.subarray(pos);
      fieldLen = atol(senderLenStr);
      count = 0;
      if (senderLenStr[0] !== 0) {
        tmp = pos;
        do {
          if (this.payload[tmp] === 0x20) {
            count = (count + 1) | 0;
          }
          tmp = (tmp + 1) | 0;
          pos = (pos + 1) | 0;
          if (uge(count, 1)) {
            break;
          }
        } while (this.payload[tmp] !== 0);
      }
      if (count !== 1) {
        return 0;
      }
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- s1 = n1 bytes ----
      count = 0;
      if (fieldLen > count) {
        let senderSrc = pos;
        const senderStart = pos;
        do {
          const ch = this.payload[senderSrc];
          const idx = (senderSrc - senderStart) | 0;
          outSender[idx] = ch;
          senderSrc = (senderSrc + 1) | 0;
          count = (count + 1) | 0;
        } while (count < fieldLen);
      }
      outSender[count] = 0;
      pos = (pos + ((fieldLen + 1) | 0)) | 0;
      // A negative n1 can move ebx before the start of field_0x8 (into the CPacket header); a byte view cannot
      // represent that pointer.
      if (pos < 0) {
        throw new Error('sub_443dc2: pointer before the start of field_0x8 (UNVERIFIED, §12b)');
      }
      // ---- n2 = atol ----
      const textLenStr = this.payload.subarray(pos);
      fieldLen = atol(textLenStr);
      count = 0;
      if (textLenStr[0] !== 0) {
        tmp = pos;
        do {
          if (this.payload[tmp] === 0x20) {
            count = (count + 1) | 0;
          }
          tmp = (tmp + 1) | 0;
          pos = (pos + 1) | 0;
          if (uge(count, 1)) {
            break;
          }
        } while (this.payload[tmp] !== 0);
      }
      if (count !== 1) {
        return 0;
      }
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- s2 = n2 bytes ----
      count = 0;
      if (fieldLen > count) {
        let textSrc = pos;
        const textStart = pos;
        do {
          const ch = this.payload[textSrc];
          const idx = (textSrc - textStart) | 0;
          outText[idx] = ch;
          textSrc = (textSrc + 1) | 0;
          count = (count + 1) | 0;
        } while (count < fieldLen);
      }
      outText[count] = 0;
      pos = (pos + ((count + 1) | 0)) | 0;                    // esi, not n2
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- scan the remaining words for s0 ----
      for (;;) {
        if (this.payload[pos] === 0x20) {
          let idx = pos;
          do {
            idx = (idx + 1) | 0;
            pos = (pos + 1) | 0;
          } while (this.payload[idx] === 0x20);
        }
        if (this.payload[pos] === 0) {
          return 0;
        }
        tmp = atoi(this.payload.subarray(pos));
        if ((tmp & 0xffff) === (playerId & 0xffff)) {
          return 1;
        }
        const cur = this.payload[pos];
        if (cur !== 0) {
          if (cur !== 0x20) {
            let idx = pos;
            for (;;) {
              idx = (idx + 1) | 0;
              pos = (pos + 1) | 0;
              const ch = this.payload[idx];
              if (ch === 0) {
                break;
              }
              if (ch === 0x20) {
                break;
              }
            }
          }
        }
        if (this.payload[pos] === 0) {
          return 0;
        }
      }
    }

    // Original: sub_45a440 at 0x45a440
    // __thiscall (ecx = CPacket; _abi.json Q10: no direct call site), 1 stack slot (ret 4): s0 read as a word.
    // Clears the payload and formats message type 2: sprintf(this+9, "%d %d 0 \n" (0x48de8d), 2, (int16)s0); stores the
    // text length at +0x8 and length+1 at +0x108.
    /** Clears the payload and formats a type-2 "%d %d 0" message with the given word value. */
    writeType2Message(value: any) {
      memset(this.payload, 0, 0x100);
      const text = this.payload.subarray(1);
      sprintf(text, 0x48de8d, 2, int16(value));
      let len = strlen(text);
      this.payload[0] = len & 0xff;
      len = ((len << 24) >> 24) + 1;
      this.payloadLength = len;
      return len;
    }

    // Original: sub_45a530 at 0x45a530
    // __thiscall (ecx = CPacket), 1 stack slot (ret 4): s0 = byte out-ref. Only caller: sub_4593e5 @0x459580.
    // Parses "%*d %*d %d" (0x48de9e) and stores the low byte of the value.
    /** Parses the third payload number ("%*d %*d %d") into a sequence byte out-ref. */
    readTurnEndSequence(outSequence: any) {
      // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
      const seqRef = localRef(0);
      let result = sscanf(this.payload.subarray(1), 0x48de9e, seqRef);
      result = (result & ~0xff) | (seqRef.get() & 0xff);
      outSequence.set(seqRef.get() & 0xff);
      return result | 0;
    }

    // Original: sub_45a560 at 0x45a560
    // __fastcall (ecx = CPacket), plain `ret`. Parses the message type ("%d", 0x48dea9); returns 1 if its low word is 4
    // (acknowledge), else 0.
    /** Returns 1 if the payload's message type is 4, else 0. */
    isTurnEndMessage() {
      // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
      const typeRef = localRef(0);
      sscanf(this.payload.subarray(1), 0x48dea9, typeRef);
      let result = 1;
      if ((typeRef.get() & 0xffff) !== 4) {
        result = 0;
      }
      return result;
    }

    // Original: sub_45a593 at 0x45a593
    // __fastcall (ecx = CPacket), plain `ret`. Parses the message type ("%d", 0x48dea9); returns 1 if its low word is one
    // of 1, 0x1f, 0x20, 2, 3, 7, 0x13, 0x32, else 0.
    /** Returns 1 if the payload's message type is one of 1,2,3,7,0x13,0x1f,0x20,0x32, else 0. */
    isImmediateType() {
      // UNVERIFIED: [ebp-0x4] is an uninitialised stack dword (garbage if sscanf does not assign it).
      const typeRef = localRef(0);
      sscanf(this.payload.subarray(1), 0x48dea9, typeRef);
      const type = typeRef.get() & 0xffff;
      let result;
      if (type === 1 ||
          type === 0x1f ||
          type === 0x20 ||
          type === 2 ||
          type === 3 ||
          type === 7 ||
          type === 0x13 ||
          type === 0x32) {
        result = 1;
      } else {
        result = 0;
      }
      // inc eax → 0 if eax == 0, else 1
      result = ((result < 1) ? -1 : 0) + 1;
      return result;
    }

    // Original: sub_4651b0 at 0x4651b0
    // cdecl (s0 = string object). Returns 1 when its length (sub_405230) is >= 3 and its buffer (sub_405250) has
    // '5' (0x35) at [1] and ' ' (0x20) at [2], else 0.
    /** Returns 1 if the packet's payload text starts with message type "5 ", else 0. */
    isTurnSequenceMessage() {
      const payload = this.getPayloadBuffer();
      const len = this.getPayloadLength();
      if ((len | 0) >= 3 && cbyte(payload, 1) === 0x35 && cbyte(payload, 2) === 0x20) {
        return 1;
      }
      return 0;
    }
}
