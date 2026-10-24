// Network packet: a 256-byte payload and its length; extends CRefItem. Pointers into the payload are
// payload.subarray(k). Control messages are text "-1 <type> ..." written with sprintf at payload[1], with
// payload[0] = text length and payloadLength = text length + 1.
// Original: vtable 0x48d81c, size 0x10c.
// <imports>
import { cadd, cbyte, int16, localRef, uge } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { atoi, atol, crtOperatorDelete, memmove, memset, sprintf, sscanf, strlen } from "./crt.js";
// </imports>

// vtable 0x48d81c
export class CPacket extends CRefItem {
    // Original: sub_444740 at 0x444740
    // Deleting destructor.
    destroy(flags: any) {
            this.destructPacket();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_442b70 at 0x442b70
    /** Constructor (CPacket). */
    initPacket(): any {
        this.initRefItem(0);                                 // tag 0
        setClass(this, CPacket);
        this.payloadLength = 0;
        memset(this.payload, 0, 0x100);
        return this;
    }

    // Original: sub_442ba4 at 0x442ba4
    /** Destructor (CPacket); does not free the object. */
    destructPacket(): any {
        setClass(this, CPacket);
        return this.destructRefItem();
    }

    // Original: sub_405230 at 0x405230
    /** Returns the packet payload length (+0x108). */
    getPayloadLength() {
        return this.payloadLength;
    }

    // Original: sub_405250 at 0x405250
    /** Returns the packet payload byte buffer (+0x8). */
    getPayloadBuffer() {
        return this.payload;
    }

    // Original: sub_442bc0 at 0x442bc0
    // Only the low 16 bits of the recipient id are used.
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
            // UNVERIFIED: a negative length makes the original write before the payload buffer;
            // a pointer before the start of a buffer cannot be represented.
            throw new Error('UNVERIFIED sub_442bc0: negative packet length ' + len);
        }

        sprintf(this.payload.subarray(len), " %d", int16(recipientId));
        const body = this.payload.subarray(1);
        this.payload[0] = strlen(body) & 0xff;
        this.payloadLength = (strlen(body) + 1) | 0;
        return 1;
    }

    // Original: sub_442c91 at 0x442c91
    /** Fills the payload with control message "-1 2 <id> \n"; returns the new length. */
    writePlayerIdMessage(playerId: any) {
        memset(this.payload, 0, 0x100);
        // "-1 %ld %d \n"
        const body = this.payload.subarray(1);
        sprintf(body, "-1 %ld %d \n", 2, int16(playerId));
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_442ce0 at 0x442ce0
    // playerSlot and shortValue are used as int16.
    /** Fills the payload with type-4 player-info control message; returns the new length. */
    writePlayerInfoMessage(playerSlot: any, playerName: any, reservedValue: any, extraText: any, shortValue: any, longValue: any) {
        memset(this.payload, 0, 0x100);
        const len3 = strlen(extraText);
        const len1 = strlen(playerName);
        // "-1 %ld %d %d %lu %s %ld %lu %s %ld \n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, "-1 %ld %d %d %lu %s %ld %lu %s %ld \n", 4, int16(playerSlot), int16(shortValue), len1, playerName, reservedValue, len3, extraText, longValue);
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_442d60 at 0x442d60
    // value is used as int16.
    /** Fills the payload with type-7 control message (name, text, value); returns new length. */
    writeNoticeMessage(senderName: any, text: any, value: any) {
        memset(this.payload, 0, 0x100);
        const len1 = strlen(text);
        const len0 = strlen(senderName);
        // "-1 %ld %lu %s %lu %s %d\n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, "-1 %ld %lu %s %lu %s %d\n", 7, len0, senderName, len1, text, int16(value));
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_442e77 at 0x442e77
    /** Fills the payload with control message "-1 6 <id> \n"; returns the new length. */
    writeKickPlayerMessage(playerId: any) {
        memset(this.payload, 0, 0x100);
        // "-1 %ld %d \n"
        const body = this.payload.subarray(1);
        sprintf(body, "-1 %ld %d \n", 6, int16(playerId));
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_442ec6 at 0x442ec6
    /** Fills the payload with type-5 chat control message (sender, text); returns new length. */
    writeChatMessage(senderName: any, text: any) {
        memset(this.payload, 0, 0x100);
        const len1 = strlen(text);
        const len0 = strlen(senderName);
        // "-1 %ld %lu %s %lu %s \n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, "-1 %ld %lu %s %lu %s \n", 5, len0, senderName, len1, text);
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_442f34 at 0x442f34
    /** Fills the payload with type-3 game-settings control message; returns the new length. */
    writeGameSettingsMessage(settingsMode: any, firstValue: any, firstText: any, secondText: any, cashAmount: any, lastValue: any) {
        memset(this.payload, 0, 0x100);
        const len3 = strlen(secondText);
        const len2 = strlen(firstText);
        // "-1 %ld %ld %ld %lu %s %lu %s %ld %ld\n"
        const body = this.payload.subarray(1);
        // UNVERIFIED: the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, "-1 %ld %ld %ld %lu %s %lu %s %ld %ld\n", 3, settingsMode, firstValue, len2, firstText, len3, secondText, cashAmount, lastValue);
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_442fb0 at 0x442fb0
    /** Fills the payload with type-9 chat header (sender, text) awaiting recipient ids. */
    writeTargetedChatMessage(senderName: any, text: any) {
        memset(this.payload, 0, 0x100);
        const len1 = strlen(text);
        const len0 = strlen(senderName);
        // "-1 %ld %lu %s %lu %s "
        const body = this.payload.subarray(1);
        // UNVERIFIED: the original sprintf has no capacity check; long strings can overflow the payload.
        sprintf(body, "-1 %ld %lu %s %lu %s ", 9, len0, senderName, len1, text);
        this.payload[0] = strlen(body) & 0xff;
        const totalLen = (strlen(body) + 1) | 0;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_443020 at 0x443020
    /** Fills the payload with argument-less control message "-1 10 \n"; returns new length. */
    writeControlMessage10() {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "-1 %ld \n", 0xa);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_443068 at 0x443068
    /** Fills the payload with control message "-1 1 \n" (join request); returns new length. */
    writeJoinRequestMessage() {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "-1 %ld \n", 1);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_4430b0 at 0x4430b0
    /** Fills the payload with control message "-1 0 \n" (leave game); returns new length. */
    writeQuitMessage() {
        memset(this.payload, 0, 0x100);
        const body = this.payload.subarray(1);
        sprintf(body, "-1 %ld \n", 0);
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_4430f8 at 0x4430f8
    // Both values are used as int16.
    /** Fills the payload with control message "-1 8 <a> <b>\n"; returns the new length. */
    writeValuePairMessage(firstValue: any, secondValue: any) {
        memset(this.payload, 0, 0x100);
        // "-1 %ld %d %d\n"
        const body = this.payload.subarray(1);
        sprintf(body, "-1 %ld %d %d\n", 8, int16(firstValue), int16(secondValue));
        const bodyLen = strlen(body) & 0xff;
        this.payload[0] = bodyLen;
        const totalLen = ((bodyLen << 24) >> 24) + 1;
        this.payloadLength = totalLen;
        return totalLen;
    }

    // Original: sub_443150 at 0x443150
    // Returns memmove's result (the payload).
    /** Clears the payload, copies up to 256 bytes into it and sets the length. */
    setPayloadBytes(sourceBytes: any, byteCount: any) {
        const count = byteCount | 0;
        const dest = this.payload;
        memset(dest, 0, 0x100);
        let copyLen = 0x100;
        if (!(count > copyLen)) {
            copyLen = count;
        }

        // UNVERIFIED: a negative byteCount passes the signed clamp and memmove gets a huge size_t (the original
        // overruns the payload; the memmove shim throws on the first out-of-bounds write).
        const result = memmove(dest, sourceBytes, copyLen);
        this.payloadLength = count;
        return result;
    }

    // Original: sub_443197 at 0x443197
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
    /** Returns the control message type parsed (atoi) after the "-1 " prefix. */
    getControlMessageType() {
        const msgType = atol(this.payload.subarray(4));
        return msgType;
    }

    // Original: sub_442c32 at 0x442c32
    // Returns 1 if the packet text contains two spaces and the number after the second one equals the low word of
    // playerNumber; else 0.
    /** True if the packet's third token parses to the given player number. */
    isForPlayer(playerNumber: any) {
      let pos = 1;
      let spaces = 0;
      if (this.payload[1] !== 0) {
        let ecxIdx = 1;
        for (;;) {
          // UNVERIFIED: if the payload holds no NUL after [1] before the second space, the original reads past the
          // 256-byte array (into payloadLength and beyond) here.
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
    // For a type-2 message: skips past the second space of the text and stores atoi of the rest into
    // outPlayerId (int16); returns 1, else 0.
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
      // the pointer is tested against NULL (it never is one)
      const ptr = cadd(this.payload, pos);
      if (ptr !== 0) {
        const playerId = atoi(cadd(this.payload, pos));
        outPlayerId.set((playerId << 16) >> 16);
        return 1;
      }
      return 0;
    }

    // Original: sub_443230 at 0x443230
    /** Parses a type-8 "-1 8 <a> <b>" control packet into two ints; returns 1 on success. */
    readValuePairMessage(outFirstValue: any, outSecondValue: any) {
      const msgType = this.getControlMessageType();
      if (msgType !== 8) {
        return 0;
      }
      // "%*d %*ld %d %d\n"; the sscanf result is discarded.
      sscanf(cadd(this.payload, 1), "%*d %*ld %d %d\n", outFirstValue, outSecondValue);
      return 1;
    }

    // Original: sub_443271 at 0x443271
    // Message layout: "<x> <x> <slot> <short> <len> <name> <reserved> <len> <extra> <long>" (fields separated by
    // single spaces; the two strings are length-prefixed and copied byte by byte, then NUL-terminated).
    // Returns 1 on success, 0 on a malformed message.
    /** Parses a type-4 player-info control packet with its two length-prefixed strings. */
    readPlayerInfoMessage(outPlayerSlot: any, outShortValue: any, outPlayerName: any, outReservedValue: any, outExtraText: any, outLongValue: any) {
      let pos = 1;
      let count = 0;
      let value = this.getControlMessageType();
      if (value !== 4) {
        return 0;
      }
      const buf = this.payload;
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

      // ---- field 1: int16 -> *outPlayerSlot ----
      const slotPos = pos;
      value = atoi(cadd(buf, pos));
      outPlayerSlot.set((value << 16) >> 16);
      count = 0;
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

      // ---- field 2: int16 -> *outShortValue ----
      const shortPos = pos;
      value = atoi(cadd(buf, pos));
      outShortValue.set((value << 16) >> 16);
      count = 0;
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
      count = 0;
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

      // ---- string 1 -> outPlayerName, NUL-terminated ----
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        const str1Start = pos;
        do {
          const ch = cbyte(buf, srcPos);
          const dstIdx = srcPos - str1Start;
          // UNVERIFIED: the original can overflow outPlayerName here (length comes from the packet, no capacity check)
          outPlayerName[dstIdx] = ch;
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      outPlayerName[count] = 0;
      pos = (pos + (strLen + 1)) | 0;

      // ---- field 4: int32 -> *outReservedValue ----
      const reservedPos = pos;
      value = atol(cadd(buf, pos));
      outReservedValue.set(value | 0);
      count = 0;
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
      count = 0;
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

      // ---- string 2 -> outExtraText, NUL-terminated ----
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        const str2Start = pos;
        do {
          const ch = cbyte(buf, srcPos);
          const dstIdx = srcPos - str2Start;
          // UNVERIFIED: the original can overflow outExtraText here (length comes from the packet, no capacity check)
          outExtraText[dstIdx] = ch;
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      outExtraText[count] = 0;
      pos = (pos + (strLen + 1)) | 0;

      // ---- field 6: int32 -> *outLongValue ----
      value = atol(cadd(buf, pos));
      outLongValue.set(value | 0);
      return 1;
    }

    // Original: sub_443550 at 0x443550
    // Message layout: "<x> <x> <len> <sender> <len> <text> [<int>]". Returns 1 once both strings are copied,
    // 0 on a malformed message.
    // The original overwrites its own third argument with 0 and later stores the trailing atoi result through
    // it, a word store to address 0. The caller's value slot is therefore never written.
    /** Parses a type-7 notice packet (sender, text, value); the value is never stored. */
    readNoticeMessage(outSenderName: any, outText: any, unusedValueSlot: any) {
      let pos = 1;
      let count = 0;
      let value = this.getControlMessageType();
      if (value !== 7) {
        return 0;
      }
      const buf = this.payload;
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
      count = 0;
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

      // ---- string 1 -> outSenderName, NUL-terminated ----
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        const str1Start = pos;
        do {
          const ch = cbyte(buf, srcPos);
          const dstIdx = srcPos - str1Start;
          // UNVERIFIED: the original can overflow outSenderName here (length comes from the packet, no capacity check)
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
      count = 0;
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

      // ---- string 2 -> outText, NUL-terminated ----
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        const str2Start = pos;
        do {
          const ch = cbyte(buf, srcPos);
          const dstIdx = srcPos - str2Start;
          // UNVERIFIED: the original can overflow outText here (length comes from the packet, no capacity check)
          outText[dstIdx] = ch;
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      outText[count] = 0;
      pos = (pos + (strLen + 1)) | 0;

      // ---- optional trailing int ----
      count = 0;
      const arg_10 = 0;                                 // the third argument is overwritten with 0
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
          // UNVERIFIED: the original stores a word to address 0 here (access violation in Win32); a store
          // through NULL cannot be represented, so the port throws.
          throw new Error('sub_443550: word store through NULL at 0x4436ab (arg_10 = ' + arg_10 + ', ax = ' + (value & 0xffff) + ')');
        }
      }
      return 1;
    }

    // Original: sub_443752 at 0x443752
    // Message layout: "<x> <x> <int16> <int32>". Returns 1 on success, else 0.
    /** Parses a type-11 ping control packet into player id and send tick. */
    readPingMessage(outPlayerId: any, outSendTick: any) {
      let pos = 1;
      let spaceCount = 0;
      let value = this.getControlMessageType();
      if (value !== 0xb) {
        return 0;
      }
      const buf = this.payload;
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
      spaceCount = 0;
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
    // Same as readPingMessage for a type-12 message "<x> <x> <int16> <int32>". Returns 1 on success, else 0.
    /** Parses a type-12 ping reply control packet into player id and echoed tick. */
    readPingReplyMessage(outPlayerId: any, outEchoedTick: any) {
      let pos = 1;
      let spaceCount = 0;
      let value = this.getControlMessageType();
      if (value !== 0xc) {
        return 0;
      }
      const buf = this.payload;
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
      spaceCount = 0;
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
    // Same as readPlayerIdMessage for a type-6 message: skips past the second space and stores atoi of the rest
    // into outPlayerId; returns 1, else 0.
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
      // the pointer is tested against NULL (it never is one)
      const ptr = cadd(this.payload, pos);
      if (ptr !== 0) {
        const playerId = atoi(cadd(this.payload, pos));
        outPlayerId.set((playerId << 16) >> 16);
        return 1;
      }
      return 0;
    }

    // Original: sub_443946 at 0x443946
    // Message layout: "<x> <x> <len> <sender> <len> <text>" (both strings copied byte by byte and NUL-terminated).
    // Returns 1 on success, else 0.
    /** Parses a type-5 chat control packet into sender name and text strings. */
    readChatMessage(outSenderName: any, outText: any) {
      let pos = 1;
      let count = 0;
      const msgType = this.getControlMessageType();
      if (msgType !== 5) {
        return 0;
      }
      const buf = this.payload;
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
      count = 0;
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

      // ---- string 1 -> outSenderName, NUL-terminated ----
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        const nameStart = pos;
        do {
          const ch = cbyte(buf, src);
          const dst = src - nameStart;
          // UNVERIFIED: the original can overflow outSenderName here (length comes from the packet, no capacity check)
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
      count = 0;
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

      // ---- string 2 -> outText, NUL-terminated ----
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        const textStart = pos;
        do {
          const ch = cbyte(buf, src);
          const dst = src - textStart;
          // UNVERIFIED: the original can overflow outText here (length comes from the packet, no capacity check)
          outText[dst] = ch;
          src = src + 1;
          count = count + 1;
        } while (count < fieldLen);
      }
      outText[count] = 0;
      return 1;
    }

    // Original: sub_443ae4 at 0x443ae4
    // Message layout: "<x> <y> <num0> <num1> <n1> <name> <n2> <text> <value0> <value1>": skips two words, then
    // reads two atoi values, the n1-byte name and n2-byte text (each NUL-terminated) and two atol values.
    // Returns 1 on success, 0 on any parse failure.
    // UNVERIFIED: indices are never bounded; the original can read past the payload into payloadLength here.
    // UNVERIFIED: the name/text copies are unbounded (the original can overflow the caller's buffers).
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
        tmp = 1;                                            // index 1 of the payload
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
      // ---- outNum0 = atoi ----
      const num0Str = this.payload.subarray(pos);
      tmp = atoi(num0Str);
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
      // ---- outNum1 = atoi ----
      const num1Str = this.payload.subarray(pos);
      tmp = atoi(num1Str);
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
      // ---- outName = n1 bytes ----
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
      // A negative n1 can move the position before the start of the payload (into the CPacket header); a byte view cannot
      // represent that pointer.
      if (pos < 0) {
        throw new Error('sub_443ae4: pointer before the start of field_0x8 (UNVERIFIED)');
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
      // ---- outText = n2 bytes ----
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
      // A negative n2 can move the position before the start of the payload (into the CPacket header); a byte view cannot
      // represent that pointer.
      if (pos < 0) {
        throw new Error('sub_443ae4: pointer before the start of field_0x8 (UNVERIFIED)');
      }
      // ---- outValue0 = atol ----
      const value0Str = this.payload.subarray(pos);
      tmp = atol(value0Str);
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
      // ---- outValue1 = atol ----
      tmp = atol(this.payload.subarray(pos));
      outValue1.set(tmp);
      return 1;
    }

    // Original: sub_443dc2 at 0x443dc2
    // Message layout: "<x> <y> <n1> <sender> <n2> <text> <id> <id> ...": skips two words, copies the sender and
    // text (each NUL-terminated), then scans the remaining words and returns 1 if any word's low 16 bits equal
    // playerId's, else 0.
    // UNVERIFIED: indices are never bounded; the original can read past the payload into payloadLength here.
    // UNVERIFIED: the sender/text copies are unbounded (the original can overflow the caller's buffers).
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
        tmp = 1;                                            // index 1 of the payload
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
      // ---- outSender = n1 bytes ----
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
      // A negative n1 can move the position before the start of the payload (into the CPacket header); a byte view cannot
      // represent that pointer.
      if (pos < 0) {
        throw new Error('sub_443dc2: pointer before the start of field_0x8 (UNVERIFIED)');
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
      // ---- outText = n2 bytes ----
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
      pos = (pos + ((count + 1) | 0)) | 0;                    // advances by count, not n2
      if (this.payload[pos] === 0) {
        return 0;
      }
      // ---- scan the remaining words for playerId ----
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
    // No direct call site. Format "%d %d 0 \n" with type 2 and value as int16.
    /** Clears the payload and formats a type-2 "%d %d 0" message with the given word value. */
    writeType2Message(value: any) {
      memset(this.payload, 0, 0x100);
      const text = this.payload.subarray(1);
      sprintf(text, "%d %d 0 \n", 2, int16(value));
      let len = strlen(text);
      this.payload[0] = len & 0xff;
      len = ((len << 24) >> 24) + 1;
      this.payloadLength = len;
      return len;
    }

    // Original: sub_45a530 at 0x45a530
    // Stores the low byte of the value.
    /** Parses the third payload number ("%*d %*d %d") into a sequence byte out-ref. */
    readTurnEndSequence(outSequence: any) {
      // UNVERIFIED: in the original this local is uninitialised (garbage if sscanf does not assign it).
      const seqRef = localRef(0);
      let result = sscanf(this.payload.subarray(1), "%*d %*d %d", seqRef);
      result = (result & ~0xff) | (seqRef.get() & 0xff);
      outSequence.set(seqRef.get() & 0xff);
      return result | 0;
    }

    // Original: sub_45a560 at 0x45a560
    // Type 4 is the acknowledge message.
    /** Returns 1 if the payload's message type is 4, else 0. */
    isTurnEndMessage() {
      // UNVERIFIED: in the original this local is uninitialised (garbage if sscanf does not assign it).
      const typeRef = localRef(0);
      sscanf(this.payload.subarray(1), "%d", typeRef);
      let result = 1;
      if ((typeRef.get() & 0xffff) !== 4) {
        result = 0;
      }
      return result;
    }

    // Original: sub_45a593 at 0x45a593
    // Compares the low 16 bits of the message type.
    /** Returns 1 if the payload's message type is one of 1,2,3,7,0x13,0x1f,0x20,0x32, else 0. */
    isImmediateType() {
      // UNVERIFIED: in the original this local is uninitialised (garbage if sscanf does not assign it).
      const typeRef = localRef(0);
      sscanf(this.payload.subarray(1), "%d", typeRef);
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
      result = ((result < 1) ? -1 : 0) + 1;
      return result;
    }

    // Original: sub_4651b0 at 0x4651b0
    // Checks for payload length >= 3 with '5' at [1] and ' ' at [2].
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
