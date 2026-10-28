// Network packet: a 256-byte payload and its length; extends CRefItem. Pointers into the payload are
// payload.subarray(k). Control messages are text "-1 <type> ..." at payload[1], with payload[0] = text length
// and payloadLength = text length + 1 (setPayloadMessage). Strings in them are length-prefixed: "<length> <text>".
// Game packets are CGameOutput_Text streams: text whose first number is the FACTORY_ID of the control or command,
// followed by its fields ("5 <turn>" for a CTurnBeginControl). isTurnAck, isTurnBegin and isSetupControl below test
// that first number.
// Original: vtable 0x48d81c, size 0x10c.
// <imports>
import { cadd, cbyte, int16, uge } from "../runtime/mem.ts";
import { CRefItem, setClass } from "./classes.ts";
import { atoi, atol, cString, crtOperatorDelete, format, memmove, memset, scanText, strlen } from "./crt.ts";
import { FACTORY_ID } from "./ids.ts";
import { lengthPrefixed, storeMessage, storeText } from "./packets.ts";
// </imports>

// Control message types: the number after the "-1" of a text control message (getControlMessageType). They carry
// the lobby and session traffic between the host and the joining players; netSession.processCommPackets, the new
// game and join screens and the UDP communications dispatch on them.
export const CONTROL_MSG = {
    START_GAME: 0,                // the host starts the game; the joined players then build their world
    JOIN_REQUEST: 1,
    PLAYER_ID: 2,                 // the slot id the host gives a player
    GAME_SETTINGS: 3,             // game mode, max players, map, description, starting cash, option flag
    PLAYER_INFO: 4,               // a lobby player's slot, name, ready flag and client id
    CHAT: 5,                      // sender and text
    KICK_PLAYER: 6,               // the kicked player's slot id
    NOTICE: 7,                    // a player's leaving notice: name, text, slot id
    DROP_PLAYER: 8,               // a dropped player's id and the reason
    TARGETED_CHAT: 9,             // sender and text, then the recipients' ids
    GAME_FULL: 0xa,               // the game the player is joining has no free slot
    PING: 0xb,                    // player id and send tick ...
    PING_REPLY: 0xc,              // ... echoed back
} as const;

// vtable 0x48d81c
export class CPacket extends CRefItem {
    declare payload: Uint8Array;
    declare payloadLength: number;
    // Original: sub_444740 at 0x444740
    // Deleting destructor.
    destroy(flags: number) {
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
    destructPacket(): this {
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

    // Clears the payload and stores a message in it: its length byte, then the text (see storeMessage). Returns the
    // new payloadLength, the text length + 1. (Some of the original writers read the length back from the signed
    // length byte, which differs only for texts of 128 bytes or more; their messages are all shorter.)
    /** Sets the payload to a text message; returns the new payload length. */
    setPayloadMessage(text: string) {
        this.payload.fill(0);
        this.payloadLength = storeMessage(this.payload, text) + 1;
        return this.payloadLength;
    }

    // Original: sub_442bc0 at 0x442bc0
    // Only the low 16 bits of the recipient id are used.
    /** Appends " %d" recipient id to a type-9 chat message if it fits; returns 1 on success. */
    appendChatRecipientId(recipientId: number) {
        const msgType = this.getControlMessageType();
        if (msgType !== CONTROL_MSG.TARGETED_CHAT) {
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

        storeText(this.payload, len, format(" %d", int16(recipientId)));
        const textLength = strlen(this.payload.subarray(1));
        this.payload[0] = textLength & 0xff;
        this.payloadLength = textLength + 1;
        return 1;
    }

    // Original: sub_442c91 at 0x442c91
    /** Fills the payload with control message "-1 2 <id> \n"; returns the new length. */
    writePlayerIdMessage(playerId: number) {
        return this.setPayloadMessage(format("-1 %ld %d \n", CONTROL_MSG.PLAYER_ID, int16(playerId)));
    }

    // Original: sub_442ce0 at 0x442ce0
    // playerSlot and readyFlag are used as int16. Both callers pass 0 for unusedValue (readPlayerInfoMessage reads it
    // back, and CGameSetupPlayer stores it in a field nothing reads).
    /** Fills the payload with type-4 player-info control message; returns the new length. */
    writePlayerInfoMessage(playerSlot: number, playerName: string, unusedValue: number, infoText: string, readyFlag: number, clientId: number) {
        return this.setPayloadMessage(format("-1 %ld %d %d %s %ld %s %ld \n", CONTROL_MSG.PLAYER_INFO, int16(playerSlot), int16(readyFlag),
            lengthPrefixed(playerName), unusedValue, lengthPrefixed(infoText), clientId));
    }

    // Original: sub_442d60 at 0x442d60
    // value is used as int16.
    /** Fills the payload with type-7 control message (name, text, value); returns new length. */
    writeNoticeMessage(senderName: string, text: string, value: number) {
        return this.setPayloadMessage(format("-1 %ld %s %s %d\n", CONTROL_MSG.NOTICE, lengthPrefixed(senderName), lengthPrefixed(text), int16(value)));
    }

    // Original: sub_442e77 at 0x442e77
    /** Fills the payload with control message "-1 6 <id> \n"; returns the new length. */
    writeKickPlayerMessage(playerId: number) {
        return this.setPayloadMessage(format("-1 %ld %d \n", CONTROL_MSG.KICK_PLAYER, int16(playerId)));
    }

    // Original: sub_442ec6 at 0x442ec6
    /** Fills the payload with type-5 chat control message (sender, text); returns new length. */
    writeChatMessage(senderName: string, text: string) {
        return this.setPayloadMessage(format("-1 %ld %s %s \n", CONTROL_MSG.CHAT, lengthPrefixed(senderName), lengthPrefixed(text)));
    }

    // Original: sub_442f34 at 0x442f34
    /** Fills the payload with type-3 game-settings control message; returns the new length. */
    writeGameSettingsMessage(gameMode: number, maxPlayers: number, mapName: string, description: string, startingCash: number,
        alliedVictory: number) {
        return this.setPayloadMessage(format("-1 %ld %ld %ld %s %s %ld %ld\n", CONTROL_MSG.GAME_SETTINGS, gameMode, maxPlayers, lengthPrefixed(mapName),
            lengthPrefixed(description), startingCash, alliedVictory));
    }

    // Original: sub_442fb0 at 0x442fb0
    /** Fills the payload with type-9 chat header (sender, text) awaiting recipient ids. */
    writeTargetedChatMessage(senderName: string, text: string) {
        return this.setPayloadMessage(format("-1 %ld %s %s ", CONTROL_MSG.TARGETED_CHAT, lengthPrefixed(senderName), lengthPrefixed(text)));
    }

    // Original: sub_443020 at 0x443020
    /** Fills the payload with control message "-1 10 \n" (the game is full); returns new length. */
    writeGameFullMessage() {
        return this.setPayloadMessage(format("-1 %ld \n", CONTROL_MSG.GAME_FULL));
    }

    // Original: sub_443068 at 0x443068
    /** Fills the payload with control message "-1 1 \n" (join request); returns new length. */
    writeJoinRequestMessage() {
        return this.setPayloadMessage(format("-1 %ld \n", CONTROL_MSG.JOIN_REQUEST));
    }

    // Original: sub_4430b0 at 0x4430b0
    /** Fills the payload with control message "-1 0 \n" (the host starts the game); returns new length. */
    writeStartGameMessage() {
        return this.setPayloadMessage(format("-1 %ld \n", CONTROL_MSG.START_GAME));
    }

    // Original: sub_4430f8 at 0x4430f8
    // Both values are used as int16.
    /** Fills the payload with control message "-1 8 <a> <b>\n" (DROP_PLAYER: player id, reason); returns the new length. */
    writeValuePairMessage(firstValue: number, secondValue: number) {
        return this.setPayloadMessage(format("-1 %ld %d %d\n", CONTROL_MSG.DROP_PLAYER, int16(firstValue), int16(secondValue)));
    }

    // Original: sub_443150 at 0x443150
    // Returns memmove's result (the payload).
    /** Clears the payload, copies up to 256 bytes into it and sets the length. */
    setPayloadBytes(sourceBytes: Uint8Array, byteCount: number) {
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
    isForPlayer(playerNumber: number) {
      let pos = 1;
      let spaces = 0;
      if (this.payload[1] !== 0) {
        let scanIdx = 1;
        for (;;) {
          // UNVERIFIED: if the payload holds no NUL after [1] before the second space, the original reads past the
          // 256-byte array (into payloadLength and beyond) here.
          if (this.payload[scanIdx] === 0x20) {
            spaces = (spaces + 1) | 0;
          }
          scanIdx = scanIdx + 1;
          pos = (pos + 1) | 0;
          if (uge(spaces, 2)) break;
          if (this.payload[scanIdx] === 0) break;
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
    // For a type-2 message: skips past the second space of the text and returns atoi of the rest as an int16.
    // (The original stores it through a pointer and returns 1, or 0 for another message.)
    /** Parses a "-1 2 <id>" control packet: the int16 player id, or null. */
    readPlayerIdMessage(): number | null {
      let pos = 1;
      let spaceCount = 0;
      const msgType = this.getControlMessageType();
      if (msgType !== CONTROL_MSG.PLAYER_ID) {
        return null;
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
        return null;
      }
      const playerId = atoi(cadd(this.payload, pos));
      return int16(playerId);
    }

    // Original: sub_443230 at 0x443230
    // (The original stores the two values through out-pointers and returns 1, or 0 for another message type.)
    /** Parses a type-8 "-1 8 <a> <b>" control packet: its two numbers (undefined where missing), or null. */
    readValuePairMessage(): any[] | null {
      const msgType = this.getControlMessageType();
      if (msgType !== CONTROL_MSG.DROP_PLAYER) {
        return null;
      }
      return scanText(cadd(this.payload, 1), "%*d %*ld %d %d\n").values;
    }

    // Original: sub_443271 at 0x443271
    // Message layout: "<x> <x> <slot> <ready> <len> <name> <unused> <len> <info text> <client id>" (fields separated by
    // single spaces; the two strings are length-prefixed and copied byte by byte, then NUL-terminated). ok is 1 on
    // success, 0 on a malformed message; the fields parsed before a failure are still set.
    /** Parses a type-4 player-info control packet with its two length-prefixed strings. */
    readPlayerInfoMessage(): { ok: number; playerSlot?: number; readyFlag?: number; playerName?: string; unusedValue?: number;
        infoText?: string; clientId?: number } {
      let playerSlot: number | undefined;
      let readyFlag: number | undefined;
      let playerName: string | undefined;
      let unusedValue: number | undefined;
      let infoText: string | undefined;
      let clientId: number | undefined;
      let pos = 1;
      let count = 0;
      let value = this.getControlMessageType();
      if (value !== CONTROL_MSG.PLAYER_INFO) {
        return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };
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
      if (count !== 2) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };

      // ---- field 1: int16 -> *outPlayerSlot ----
      const slotPos = pos;
      value = atoi(cadd(buf, pos));
      playerSlot = (value << 16) >> 16;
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
      if (count !== 1) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };

      // ---- field 2: int16 -> *outReadyFlag ----
      const readyPos = pos;
      value = atoi(cadd(buf, pos));
      readyFlag = (value << 16) >> 16;
      count = 0;
      if (cbyte(buf, readyPos) !== count) {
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
      if (count !== 1) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };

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
      if (count !== 1) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };

      // ---- string 1 -> outPlayerName, NUL-terminated ----
      const playerNameBytes: number[] = [];
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        do {
          const ch = cbyte(buf, srcPos);
          playerNameBytes.push(ch);
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      playerName = cString(Uint8Array.from(playerNameBytes));
      pos = (pos + (strLen + 1)) | 0;

      // ---- field 4: int32 -> *outUnusedValue ----
      const unusedPos = pos;
      value = atol(cadd(buf, pos));
      unusedValue = value | 0;
      count = 0;
      if (cbyte(buf, unusedPos) !== count) {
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
      if (count !== 1) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };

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
      if (count !== 1) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };

      // ---- string 2 -> outInfoText, NUL-terminated ----
      const infoTextBytes: number[] = [];
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        do {
          const ch = cbyte(buf, srcPos);
          infoTextBytes.push(ch);
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      infoText = cString(Uint8Array.from(infoTextBytes));
      pos = (pos + (strLen + 1)) | 0;

      // ---- field 6: int32 -> *outClientId ----
      value = atol(cadd(buf, pos));
      clientId = value | 0;
      return { ok: 1, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId };
    }

    // Original: sub_443550 at 0x443550
    // Message layout: "<x> <x> <len> <sender> <len> <text> [<int>]". ok is 1 once both strings are copied, 0 on a
    // malformed message (the fields parsed before a failure are still set).
    // The original takes a third pointer for the trailing value, overwrites it with 0 and stores the value
    // through it, a word store to address 0; so the value is never returned.
    /** Parses a type-7 notice packet: sender name and text. */
    readNoticeMessage(): { ok: number; senderName?: string; text?: string } {
      let senderName: string | undefined;
      let text: string | undefined;
      let pos = 1;
      let count = 0;
      let value = this.getControlMessageType();
      if (value !== CONTROL_MSG.NOTICE) {
        return { ok: 0, senderName, text };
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
      if (count !== 2) return { ok: 0, senderName, text };
      if (cbyte(buf, pos) === 0) return { ok: 0, senderName, text };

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
      if (count !== 1) return { ok: 0, senderName, text };
      if (cbyte(buf, pos) === 0) return { ok: 0, senderName, text };

      // ---- string 1 -> outSenderName, NUL-terminated ----
      const senderNameBytes: number[] = [];
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        do {
          const ch = cbyte(buf, srcPos);
          senderNameBytes.push(ch);
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      senderName = cString(Uint8Array.from(senderNameBytes));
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
      if (count !== 1) return { ok: 0, senderName, text };
      if (cbyte(buf, pos) === 0) return { ok: 0, senderName, text };

      // ---- string 2 -> outText, NUL-terminated ----
      const textBytes: number[] = [];
      count = 0;
      if (strLen > count) {
        let srcPos = pos;
        do {
          const ch = cbyte(buf, srcPos);
          textBytes.push(ch);
          srcPos = srcPos + 1;
          count = count + 1;
        } while (count < strLen);
      }
      text = cString(Uint8Array.from(textBytes));
      pos = (pos + (strLen + 1)) | 0;

      // ---- optional trailing int ----
      count = 0;
      const valuePtr = 0;                               // the third argument is overwritten with 0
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
          throw new Error('sub_443550: word store through NULL at 0x4436ab (arg_10 = ' + valuePtr + ', ax = ' + (value & 0xffff) + ')');
        }
      }
      return { ok: 1, senderName, text };
    }

    // Original: sub_443752 at 0x443752
    // Message layout: "<x> <x> <int16> <int32>". ok is 1 on success, else 0; the fields parsed before a failure are
    // still set. (The original returns ok and stores the fields through pointers.)
    /** Parses a type-11 ping control packet: player id and send tick. */
    readPingMessage(): { ok: number; playerId?: number; sendTick?: number } {
      let playerId: number | undefined;
      let sendTick: number | undefined;
      let pos = 1;
      let spaceCount = 0;
      let value = this.getControlMessageType();
      if (value !== CONTROL_MSG.PING) {
        return { ok: 0, playerId, sendTick };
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
      if (spaceCount !== 2) return { ok: 0, playerId, sendTick };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerId, sendTick };

      const idPos = pos;
      value = atoi(cadd(buf, pos));
      playerId = (value << 16) >> 16;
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
      if (spaceCount !== 1) return { ok: 0, playerId, sendTick };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerId, sendTick };

      value = atol(cadd(buf, pos));
      sendTick = value | 0;
      return { ok: 1, playerId, sendTick };
    }

    // Original: sub_443814 at 0x443814
    // Same as readPingMessage for a type-12 message "<x> <x> <int16> <int32>".
    /** Parses a type-12 ping reply control packet: player id and echoed tick. */
    readPingReplyMessage(): { ok: number; playerId?: number; echoedTick?: number } {
      let playerId: number | undefined;
      let echoedTick: number | undefined;
      let pos = 1;
      let spaceCount = 0;
      let value = this.getControlMessageType();
      if (value !== CONTROL_MSG.PING_REPLY) {
        return { ok: 0, playerId, echoedTick };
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
      if (spaceCount !== 2) return { ok: 0, playerId, echoedTick };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerId, echoedTick };

      const idPos = pos;
      value = atoi(cadd(buf, pos));
      playerId = (value << 16) >> 16;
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
      if (spaceCount !== 1) return { ok: 0, playerId, echoedTick };
      if (cbyte(buf, pos) === 0) return { ok: 0, playerId, echoedTick };

      value = atol(cadd(buf, pos));
      echoedTick = value | 0;
      return { ok: 1, playerId, echoedTick };
    }

    // Original: sub_4438d6 at 0x4438d6
    // Same as readPlayerIdMessage for a type-6 message: skips past the second space and returns atoi of the rest.
    // (The original stores it through a pointer and returns 1, or 0 for another message.)
    /** Parses a "-1 6 <id>" kick-player control packet: the int16 player id, or null. */
    readKickPlayerMessage(): number | null {
      let pos = 1;
      let spaceCount = 0;
      const msgType = this.getControlMessageType();
      if (msgType !== CONTROL_MSG.KICK_PLAYER) {
        return null;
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
        return null;
      }
      return int16(atoi(cadd(this.payload, pos)));
    }

    // Original: sub_443946 at 0x443946
    // Message layout: "<x> <x> <len> <sender> <len> <text>" (both strings copied byte by byte and NUL-terminated).
    // ok is 1 on success, else 0; the fields parsed before a failure are still set.
    /** Parses a type-5 chat control packet: sender name and text. */
    readChatMessage(): { ok: number; senderName?: string; text?: string } {
      let senderName: string | undefined;
      let text: string | undefined;
      let pos = 1;
      let count = 0;
      const msgType = this.getControlMessageType();
      if (msgType !== CONTROL_MSG.CHAT) {
        return { ok: 0, senderName, text };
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
      if (count !== 2) return { ok: 0, senderName, text };
      if (cbyte(buf, pos) === 0) return { ok: 0, senderName, text };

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
      if (count !== 1) return { ok: 0, senderName, text };
      if (cbyte(buf, pos) === 0) return { ok: 0, senderName, text };

      // ---- string 1 -> outSenderName, NUL-terminated ----
      const senderNameBytes: number[] = [];
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        do {
          const ch = cbyte(buf, src);
          senderNameBytes.push(ch);
          src = src + 1;
          count = count + 1;
        } while (count < fieldLen);
      }
      senderName = cString(Uint8Array.from(senderNameBytes));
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
      if (count !== 1) return { ok: 0, senderName, text };
      if (cbyte(buf, pos) === 0) return { ok: 0, senderName, text };

      // ---- string 2 -> outText, NUL-terminated ----
      const textBytes: number[] = [];
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        do {
          const ch = cbyte(buf, src);
          textBytes.push(ch);
          src = src + 1;
          count = count + 1;
        } while (count < fieldLen);
      }
      text = cString(Uint8Array.from(textBytes));
      return { ok: 1, senderName, text };
    }

    // Original: sub_443ae4 at 0x443ae4
    // Message layout: "<x> <y> <num0> <num1> <n1> <name> <n2> <text> <value0> <value1>": skips two words, then
    // reads two atoi values, the n1-byte name and n2-byte text (each NUL-terminated) and two atol values. ok is 1
    // on success, 0 on a parse failure; the fields parsed before a failure are still set.
    // UNVERIFIED: indices are never bounded; the original can read past the payload into payloadLength here.
    // UNVERIFIED: the name/text copies are unbounded (the original can overflow the caller's buffers).
    /** Parses a type-3 game-settings packet: mode, max players, map name, description, starting cash, allied victory. */
    readGameSettingsMessage(): { ok: number; gameMode?: number; maxPlayers?: number; mapName?: string; description?: string;
        startingCash?: number; alliedVictory?: number } {
      let gameMode: number | undefined;
      let maxPlayers: number | undefined;
      let mapName: string | undefined;
      let description: string | undefined;
      let startingCash: number | undefined;
      let alliedVictory: number | undefined;
      let pos = 1;
      let count = 0;
      let tmp: number;
      let fieldLen: number;
      if (this.getControlMessageType() !== CONTROL_MSG.GAME_SETTINGS) {
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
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
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      if (this.payload[pos] === 0) {
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      // ---- gameMode = atoi ----
      const num0Str = this.payload.subarray(pos);
      tmp = atoi(num0Str);
      gameMode = tmp;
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
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      if (this.payload[pos] === 0) {
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      // ---- maxPlayers = atoi ----
      const num1Str = this.payload.subarray(pos);
      tmp = atoi(num1Str);
      maxPlayers = tmp;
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
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      if (this.payload[pos] === 0) {
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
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
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      if (this.payload[pos] === 0) {
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      // ---- mapName = n1 bytes ----
      const mapNameBytes: number[] = [];
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        do {
          const ch = this.payload[src];
          mapNameBytes.push(ch);
          src = (src + 1) | 0;
          count = (count + 1) | 0;
        } while (count < fieldLen);
      }
      mapName = cString(Uint8Array.from(mapNameBytes));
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
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      if (this.payload[pos] === 0) {
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      // ---- description = n2 bytes ----
      const descriptionBytes: number[] = [];
      count = 0;
      if (fieldLen > count) {
        let src = pos;
        do {
          const ch = this.payload[src];
          descriptionBytes.push(ch);
          src = (src + 1) | 0;
          count = (count + 1) | 0;
        } while (count < fieldLen);
      }
      description = cString(Uint8Array.from(descriptionBytes));
      pos = (pos + ((fieldLen + 1) | 0)) | 0;
      // A negative n2 can move the position before the start of the payload (into the CPacket header); a byte view cannot
      // represent that pointer.
      if (pos < 0) {
        throw new Error('sub_443ae4: pointer before the start of field_0x8 (UNVERIFIED)');
      }
      // ---- startingCash = atol ----
      const value0Str = this.payload.subarray(pos);
      tmp = atol(value0Str);
      startingCash = tmp;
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
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      if (this.payload[pos] === 0) {
        return { ok: 0, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
      }
      // ---- alliedVictory = atol ----
      tmp = atol(this.payload.subarray(pos));
      alliedVictory = tmp;
      return { ok: 1, gameMode, maxPlayers, mapName, description, startingCash, alliedVictory };
    }

    // Original: sub_443dc2 at 0x443dc2
    // Message layout: "<x> <y> <n1> <sender> <n2> <text> <id> <id> ...": skips two words, copies the sender and
    // text (each NUL-terminated), then scans the remaining words; ok is 1 if any word's low 16 bits equal playerId's,
    // else 0.
    // UNVERIFIED: indices are never bounded; the original can read past the payload into payloadLength here.
    // UNVERIFIED: the sender/text copies are unbounded (the original can overflow the caller's buffers).
    /** Parses a type-9 chat packet: sender and text; ok is 1 if playerId is a recipient. */
    readTargetedChatMessage(playerId: number): { ok: number; sender?: string; text?: string } {
      let sender: string | undefined;
      let text: string | undefined;
      let pos = 1;
      let count = 0;
      let tmp: number;
      let fieldLen: number;
      tmp = this.getControlMessageType();
      if (tmp !== CONTROL_MSG.TARGETED_CHAT) {
        return { ok: 0, sender, text };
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
        return { ok: 0, sender, text };
      }
      if (this.payload[pos] === 0) {
        return { ok: 0, sender, text };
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
        return { ok: 0, sender, text };
      }
      if (this.payload[pos] === 0) {
        return { ok: 0, sender, text };
      }
      // ---- outSender = n1 bytes ----
      const senderBytes: number[] = [];
      count = 0;
      if (fieldLen > count) {
        let senderSrc = pos;
        do {
          const ch = this.payload[senderSrc];
          senderBytes.push(ch);
          senderSrc = (senderSrc + 1) | 0;
          count = (count + 1) | 0;
        } while (count < fieldLen);
      }
      sender = cString(Uint8Array.from(senderBytes));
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
        return { ok: 0, sender, text };
      }
      if (this.payload[pos] === 0) {
        return { ok: 0, sender, text };
      }
      // ---- outText = n2 bytes ----
      const textBytes: number[] = [];
      count = 0;
      if (fieldLen > count) {
        let textSrc = pos;
        do {
          const ch = this.payload[textSrc];
          textBytes.push(ch);
          textSrc = (textSrc + 1) | 0;
          count = (count + 1) | 0;
        } while (count < fieldLen);
      }
      text = cString(Uint8Array.from(textBytes));
      pos = (pos + ((count + 1) | 0)) | 0;                    // advances by count, not n2
      if (this.payload[pos] === 0) {
        return { ok: 0, sender, text };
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
          return { ok: 0, sender, text };
        }
        tmp = atoi(this.payload.subarray(pos));
        if ((tmp & 0xffff) === (playerId & 0xffff)) {
          return { ok: 1, sender, text };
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
          return { ok: 0, sender, text };
        }
      }
    }

    // Original: sub_45a530 at 0x45a530
    // Of a TURN_ACK packet "4 <player number> <sync phase>", the sync phase: the turn sequence the sender finished.
    // (The original stores the low byte through a pointer and returns it merged into the sscanf count.)
    /** Returns the low byte of the third payload number ("%*d %*d %d"): a TURN_ACK's sync phase. */
    readTurnAckPhase(): number {
      // UNVERIFIED: in the original the value is an uninitialised local (garbage if sscanf does not assign it).
      return (scanText(this.payload.subarray(1), "%*d %*d %d").values[0] ?? 0) & 0xff;
    }

    // Original: sub_45a560 at 0x45a560
    // Compares the low 16 bits of the first number (the factory id).
    /** Returns 1 if the payload is a TURN_ACK control packet (factory id 4), else 0. */
    isTurnAck() {
      // UNVERIFIED: in the original the type is an uninitialised local (garbage if sscanf does not assign it).
      const type = scanText(this.payload.subarray(1), "%d").values[0] ?? 0;
      return (type & 0xffff) === FACTORY_ID.TURN_ACK ? 1 : 0;
    }

    // Original: sub_45a593 at 0x45a593
    // Compares the low 16 bits of the first number (the factory id). These controls set up the game (the map, the
    // players, the start) or do nothing; the comm queues them at once instead of with the turn they arrive in.
    /** Returns 1 if the payload is a setup control packet (map, players, start, no-op), else 0. */
    isSetupControl() {
      // UNVERIFIED: in the original the type is an uninitialised local (garbage if sscanf does not assign it).
      const type = (scanText(this.payload.subarray(1), "%d").values[0] ?? 0) & 0xffff;
      let result: number;
      if (type === FACTORY_ID.MAP_SETUP ||
          type === FACTORY_ID.MAP_BLOCK_CHUNK ||
          type === FACTORY_ID.MAP_START_POINT_CHUNK ||
          type === FACTORY_ID.ADD_PLAYER ||
          type === FACTORY_ID.START_GAME ||
          type === FACTORY_ID.ASSIGN_PLAYER_NUMBER ||
          type === FACTORY_ID.JOIN_CONFIRMED ||
          type === FACTORY_ID.NO_OP) {
        result = 1;
      } else {
        result = 0;
      }
      result = ((result < 1) ? -1 : 0) + 1;
      return result;
    }

    // Original: sub_4651b0 at 0x4651b0
    // Checks for payload length >= 3 with '5' at [1] and ' ' at [2]: the text starts with FACTORY_ID.TURN_BEGIN.
    /** Returns 1 if the payload is a TURN_BEGIN control packet (text "5 ..."), else 0. */
    isTurnBegin() {
      const payload = this.getPayloadBuffer();
      const len = this.getPayloadLength();
      if ((len | 0) >= 3 && cbyte(payload, 1) === 0x35 && cbyte(payload, 2) === 0x20) {
        return 1;
      }
      return 0;
    }
}
