// Network packet: a 256-byte payload and its length; extends CRefItem. Pointers into the payload are
// payload.subarray(k). Control messages are text "-1 <type> ..." at payload[1], with payload[0] = text length
// and payloadLength = text length + 1 (setPayloadMessage). Strings in them are length-prefixed: "<length> <text>".
// Game packets are CGameOutput_Text streams: text whose first number is the FACTORY_ID of the control or command,
// followed by its fields ("5 <turn>" for a CTurnBeginControl). isTurnAck, isTurnBegin and isSetupControl below test
// that first number.
// Original: vtable 0x48d81c, size 0x10c.
// <imports>
import { cadd, cbyte, int16 } from "../runtime/mem.ts";
import { CRefItem, setClass } from "./classes.ts";
import { atoi, atol, cString, crtOperatorDelete, format, memmove, memset, scanText, strlen } from "./crt.ts";
import { FACTORY_ID } from "./ids.ts";
import { lengthPrefixed, storeMessage, storeText } from "./packets.ts";
// </imports>

/**
 * Control message types: the number after the "-1" of a text control message (getControlMessageType).
 *
 * They carry the game setup and session traffic between the host and the joining players;
 * netSession.processCommPackets, the new game and join screens and the UDP communications dispatch on them.
 */
export const CONTROL_MSG = {
    /** The host starts the game; the joined players then build their world. */
    START_GAME: 0,
    /**
     * No reader on the peer-to-peer comm: queued, then deleted by the setup screens. The real join is
     * LINK_CONTROL_MSG.JOIN_REQUEST.
     */
    JOIN_REQUEST: 1,
    /** The slot id the host gives a player. */
    PLAYER_ID: 2,
    /** Game type, max players, map, description, starting cash, option flag. */
    GAME_SETTINGS: 3,
    /** A setup roster player's slot, name, ready flag and client id. */
    PLAYER_INFO: 4,
    /** Sender and text. */
    CHAT: 5,
    /** The kicked player's slot id. */
    KICK_PLAYER: 6,
    /** A player's leaving notice: name, text, slot id. */
    NOTICE: 7,
    /** A dropped player's id and the reason. */
    DROP_PLAYER: 8,
    /** Sender and text, then the recipients' ids. */
    TARGETED_CHAT: 9,
    /** The game the player is joining has no free slot. */
    GAME_FULL: 0xa,
    /** Player id and send tick, echoed back in a PING_REPLY. */
    PING: 0xb,
    /** A PING's player id and send tick, echoed back. */
    PING_REPLY: 0xc,
} as const;

// The readers' field scanners (the original repeats these loops inline). skipSpaces moves pos past the n-th space,
// stopping early before a NUL (nothing is skipped when the text at pos is empty); it returns the new position and the
// spaces passed. nextField is skipSpaces plus the readers' two checks: -1 unless exactly n spaces were passed and a
// field (not a NUL) follows. copyCounted copies a length-prefixed string's len bytes (none for len <= 0).
// They read with cbyte, which throws past the payload; the *Unchecked versions read the bytes directly (undefined past
// the payload), as the game-settings, targeted-chat and isForPlayer code does.

function skipSpaces(buf: Uint8Array, pos: number, n: number): { pos: number; spaces: number } {
    let spaces = 0;
    if (cbyte(buf, pos) !== 0) {
        let p = pos;
        for (;;) {
            if (cbyte(buf, p) === 0x20) {
                spaces = spaces + 1;
            }
            p = p + 1;
            pos = pos + 1;
            if (spaces >= n) break;
            if (cbyte(buf, p) === 0) break;
        }
    }
    return { pos, spaces };
}

function nextField(buf: Uint8Array, pos: number, n: number): number {
    const skip = skipSpaces(buf, pos, n);
    if (skip.spaces !== n) return -1;
    if (cbyte(buf, skip.pos) === 0) return -1;
    return skip.pos;
}

function copyCounted(buf: Uint8Array, pos: number, len: number): string {
    const bytes: number[] = [];
    let count = 0;
    if (len > count) {
        let src = pos;
        do {
            bytes.push(cbyte(buf, src));
            src = src + 1;
            count = count + 1;
        } while (count < len);
    }
    return cString(Uint8Array.from(bytes));
}

function skipSpacesUnchecked(buf: Uint8Array, pos: number, n: number): { pos: number; spaces: number } {
    let spaces = 0;
    if (buf[pos] !== 0) {
        let p = pos;
        do {
            if (buf[p] === 0x20) {
                spaces = (spaces + 1) | 0;
            }
            p = (p + 1) | 0;
            pos = (pos + 1) | 0;
            if (spaces >= n) break;
        } while (buf[p] !== 0);
    }
    return { pos, spaces };
}

function nextFieldUnchecked(buf: Uint8Array, pos: number, n: number): number {
    const skip = skipSpacesUnchecked(buf, pos, n);
    if (skip.spaces !== n) return -1;
    if (buf[skip.pos] === 0) return -1;
    return skip.pos;
}

function copyCountedUnchecked(buf: Uint8Array, pos: number, len: number): string {
    const bytes: number[] = [];
    let count = 0;
    if (len > count) {
        let src = pos;
        do {
            bytes.push(buf[src]);
            src = (src + 1) | 0;
            count = (count + 1) | 0;
        } while (count < len);
    }
    return cString(Uint8Array.from(bytes));
}

// vtable 0x48d81c
export class CPacket extends CRefItem {
    payload = new Uint8Array(256);   // +0x08 uint8[256]
    payloadLength = 0;               // +0x108
    // Original: sub_442b70 at 0x442b70
    /** Constructor (CPacket). */
    initPacket(): this {
        this.initRefItem(0);                                 // tag 0
        setClass(this, CPacket);
        this.payloadLength = 0;
        memset(this.payload, 0, 0x100);
        return this;
    }

    // Original: sub_444740 at 0x444740
    /** Deleting destructor (CPacket). */
    destroy(flags: number) {
        this.destructPacket();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_442ba4 at 0x442ba4
    /** Destructor (CPacket): does not free the object. */
    destructPacket(): void {
        setClass(this, CPacket);
        this.destructRefItem();
    }

    // Original: sub_405230 at 0x405230
    /** Returns the packet payload length. */
    getPayloadLength() {
        return this.payloadLength;
    }

    // Original: sub_405250 at 0x405250
    /** Returns the packet payload byte buffer. */
    getPayloadBuffer() {
        return this.payload;
    }

    /**
     * Sets the payload to a text message.
     *
     * The payload is cleared first; the message is its length byte, then the text (see storeMessage), and payloadLength
     * becomes the text length + 1.
     */
    protected setPayloadMessage(text: string) {
        this.payload.fill(0);
        this.payloadLength = storeMessage(this.payload, text) + 1;
    }

    // Original: sub_442bc0 at 0x442bc0
    /**
     * Appends " %d" recipient id to a TARGETED_CHAT message if it fits; returns 1 on success.
     *
     * Only the low 16 bits of the recipient id are used.
     */
    appendChatRecipientId(recipientId: number): 0 | 1 {
        const msgType = this.getControlMessageType();
        if (msgType !== CONTROL_MSG.TARGETED_CHAT) {
            return 0;
        }
        const len = this.payloadLength;
        if (len > 0xdc) {
            return 0;
        }

        if (len < 0) {
            // Original bug: a negative length makes the original write before the payload buffer. A pointer before
            // the start of a buffer cannot be represented, so the port throws.
            throw new Error("CPacket.appendChatRecipientId: negative payloadLength " + len);
        }

        storeText(this.payload, len, format(" %d", int16(recipientId)));
        const textLength = strlen(this.payload.subarray(1));
        this.payload[0] = textLength & 0xff;
        this.payloadLength = textLength + 1;
        return 1;
    }

    // Original: sub_442c91 at 0x442c91
    /** Fills the payload with control message "-1 2 <id> \n". */
    writePlayerIdMessage(playerId: number) {
        this.setPayloadMessage(format("-1 %ld %d \n", CONTROL_MSG.PLAYER_ID, int16(playerId)));
    }

    // Original: sub_442ce0 at 0x442ce0
    /**
     * Fills the payload with a PLAYER_INFO control message.
     *
     * playerSlot and readyFlag are used as int16. Both callers pass 0 for unusedValue (readPlayerInfoMessage reads it
     * back, and CGameSetupPlayer stores it in a field nothing reads).
     */
    writePlayerInfoMessage(playerSlot: number, playerName: string, unusedValue: number, infoText: string, readyFlag: number, clientId: number) {
        this.setPayloadMessage(format("-1 %ld %d %d %s %ld %s %ld \n", CONTROL_MSG.PLAYER_INFO, int16(playerSlot), int16(readyFlag),
            lengthPrefixed(playerName), unusedValue, lengthPrefixed(infoText), clientId));
    }

    // Original: sub_442d60 at 0x442d60
    /**
     * Fills the payload with a NOTICE control message (name, text, value).
     *
     * value is used as int16.
     */
    writeNoticeMessage(senderName: string, text: string, value: number) {
        this.setPayloadMessage(format("-1 %ld %s %s %d\n", CONTROL_MSG.NOTICE, lengthPrefixed(senderName), lengthPrefixed(text), int16(value)));
    }

    // Original: sub_442e77 at 0x442e77
    /** Fills the payload with control message "-1 6 <id> \n". */
    writeKickPlayerMessage(playerId: number) {
        this.setPayloadMessage(format("-1 %ld %d \n", CONTROL_MSG.KICK_PLAYER, int16(playerId)));
    }

    // Original: sub_442ec6 at 0x442ec6
    /** Fills the payload with a CHAT control message (sender, text). */
    writeChatMessage(senderName: string, text: string) {
        this.setPayloadMessage(format("-1 %ld %s %s \n", CONTROL_MSG.CHAT, lengthPrefixed(senderName), lengthPrefixed(text)));
    }

    // Original: sub_442f34 at 0x442f34
    /** Fills the payload with a GAME_SETTINGS control message. */
    writeGameSettingsMessage(gameType: number, maxPlayers: number, mapName: string, description: string, startingCash: number,
        alliedVictory: number) {
        this.setPayloadMessage(format("-1 %ld %ld %ld %s %s %ld %ld\n", CONTROL_MSG.GAME_SETTINGS, gameType, maxPlayers, lengthPrefixed(mapName),
            lengthPrefixed(description), startingCash, alliedVictory));
    }

    // Original: sub_442fb0 at 0x442fb0
    /** Fills the payload with a TARGETED_CHAT header (sender, text) awaiting recipient ids. */
    writeTargetedChatMessage(senderName: string, text: string) {
        this.setPayloadMessage(format("-1 %ld %s %s ", CONTROL_MSG.TARGETED_CHAT, lengthPrefixed(senderName), lengthPrefixed(text)));
    }

    // Original: sub_443020 at 0x443020
    /** Fills the payload with control message "-1 10 \n" (the game is full). */
    writeGameFullMessage() {
        this.setPayloadMessage(format("-1 %ld \n", CONTROL_MSG.GAME_FULL));
    }

    // Original: sub_443068 at 0x443068
    /** Fills the payload with control message "-1 1 \n" (join request). */
    writeJoinRequestMessage() {
        this.setPayloadMessage(format("-1 %ld \n", CONTROL_MSG.JOIN_REQUEST));
    }

    // Original: sub_4430b0 at 0x4430b0
    /** Fills the payload with control message "-1 0 \n" (the host starts the game). */
    writeStartGameMessage() {
        this.setPayloadMessage(format("-1 %ld \n", CONTROL_MSG.START_GAME));
    }

    // Original: sub_4430f8 at 0x4430f8
    /**
     * Fills the payload with a DROP_PLAYER message "-1 8 <player id> <reason>\n".
     *
     * Both values are used as int16.
     */
    writeDropPlayerMessage(playerId: number, reason: number) {
        this.setPayloadMessage(format("-1 %ld %d %d\n", CONTROL_MSG.DROP_PLAYER, int16(playerId), int16(reason)));
    }

    // Original: sub_443150 at 0x443150
    /** Clears the payload, copies up to 256 bytes into it and sets the length. */
    setPayloadBytes(sourceBytes: Uint8Array | Int8Array, byteCount: number) {
        const count = byteCount | 0;
        const dest = this.payload;
        memset(dest, 0, 0x100);
        let copyLen = 0x100;
        if (count <= copyLen) {
            copyLen = count;
        }

        // Original bug: a negative byteCount passes the signed clamp and memmove gets a huge size_t (the original
        // overruns the payload; the memmove shim throws on the first out-of-bounds write).
        memmove(dest, sourceBytes, copyLen);
        this.payloadLength = count;
    }

    // Original: sub_443197 at 0x443197
    /** Returns 1 if the payload is a "-1 ..." text control message of length >= 6. */
    isTextControlMessage(): 0 | 1 {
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
    /**
     * Returns 1 if the packet's third token parses to the given player number.
     *
     * Returns 1 if the packet text contains two spaces and the number after the second one equals the low word of
     * playerNumber; else 0.
     */
    isForPlayer(playerNumber: number): 0 | 1 {
        // Original bug: if the payload holds no NUL after [1] before the second space, the original reads past the
        // 256-byte array (into payloadLength and beyond) here.
        const { pos, spaces } = skipSpacesUnchecked(this.payload, 1, 2);
        if (spaces === 2 && this.payload[pos] !== 0) {
            const value = atoi(this.payload.subarray(pos));
            if ((value & 0xffff) === (playerNumber & 0xffff)) {
                return 1;
            }
        }
        return 0;
    }

    // Original: sub_4431c0 at 0x4431c0
    /**
     * Parses a PLAYER_ID ("-1 2 <id>") control packet: the int16 player id, or null.
     *
     * For a PLAYER_ID message: skips past the second space of the text and returns atoi of the rest as an int16.
     * (The original stores it through a pointer and returns 1, or 0 for another message.)
     */
    readPlayerIdMessage(): number | null {
        const msgType = this.getControlMessageType();
        if (msgType !== CONTROL_MSG.PLAYER_ID) {
            return null;
        }
        const { pos, spaces } = skipSpaces(this.payload, 1, 2);
        if (spaces !== 2) {
            return null;
        }
        const playerId = atoi(cadd(this.payload, pos));
        return int16(playerId);
    }

    // Original: sub_443230 at 0x443230
    /**
     * Parses a DROP_PLAYER ("-1 8 <player id> <reason>") control packet: the two numbers (undefined where missing),
     * or null.
     *
     * (The original stores the two values through out-pointers and returns 1, or 0 for another message type.)
     */
    readDropPlayerMessage(): (number | undefined)[] | null {
        const msgType = this.getControlMessageType();
        if (msgType !== CONTROL_MSG.DROP_PLAYER) {
            return null;
        }
        return scanText(cadd(this.payload, 1), "%*d %*ld %d %d\n").values;
    }

    // Original: sub_443271 at 0x443271
    /**
     * Parses a PLAYER_INFO control packet with its two length-prefixed strings.
     *
     * Message layout: "<x> <x> <slot> <ready> <len> <name> <unused> <len> <info text> <client id>" (fields separated by
     * single spaces; the two strings are length-prefixed and copied byte by byte, then NUL-terminated). ok is 1 on
     * success, 0 on a malformed message; the fields parsed before a failure are still set.
     */
    readPlayerInfoMessage(): { ok: number; playerSlot?: number; readyFlag?: number; playerName?: string; unusedValue?: number;
        infoText?: string; clientId?: number } {
        let playerSlot: number | undefined;
        let readyFlag: number | undefined;
        let playerName: string | undefined;
        let unusedValue: number | undefined;
        let infoText: string | undefined;
        let clientId: number | undefined;
        const result = (ok: number) => ({ ok, playerSlot, readyFlag, playerName, unusedValue, infoText, clientId });
        if (this.getControlMessageType() !== CONTROL_MSG.PLAYER_INFO) {
            return result(0);
        }
        const buf = this.payload;
        let pos = nextField(buf, 1, 2);
        if (pos < 0) return result(0);
        playerSlot = int16(atoi(cadd(buf, pos)));
        pos = nextField(buf, pos, 1);
        if (pos < 0) return result(0);
        readyFlag = int16(atoi(cadd(buf, pos)));
        pos = nextField(buf, pos, 1);
        if (pos < 0) return result(0);
        let strLen = atol(cadd(buf, pos));
        pos = nextField(buf, pos, 1);
        if (pos < 0) return result(0);
        playerName = copyCounted(buf, pos, strLen);
        pos = (pos + (strLen + 1)) | 0;
        unusedValue = atol(cadd(buf, pos)) | 0;
        pos = nextField(buf, pos, 1);
        if (pos < 0) return result(0);
        strLen = atol(cadd(buf, pos));
        pos = nextField(buf, pos, 1);
        if (pos < 0) return result(0);
        infoText = copyCounted(buf, pos, strLen);
        pos = (pos + (strLen + 1)) | 0;
        clientId = atol(cadd(buf, pos)) | 0;
        return result(1);
    }

    // Original: sub_443550 at 0x443550
    /**
     * Parses a NOTICE control packet: sender name and text.
     *
     * Message layout: "<x> <x> <len> <sender> <len> <text> [<int>]". ok is 1 once both strings are copied, 0 on a
     * malformed message (the fields parsed before a failure are still set).
     * The original takes a third pointer for the trailing value, overwrites it with 0 and stores the value
     * through it, a word store to address 0; so the value is never returned.
     */
    readNoticeMessage(): { ok: number; senderName?: string; text?: string } {
        let senderName: string | undefined;
        let text: string | undefined;
        const fail = () => ({ ok: 0, senderName, text });
        if (this.getControlMessageType() !== CONTROL_MSG.NOTICE) {
            return fail();
        }
        const buf = this.payload;
        let pos = nextField(buf, 1, 2);
        if (pos < 0) return fail();
        let strLen = atol(cadd(buf, pos));
        pos = nextField(buf, pos, 1);
        if (pos < 0) return fail();
        senderName = copyCounted(buf, pos, strLen);
        pos = (pos + (strLen + 1)) | 0;
        strLen = atol(cadd(buf, pos));
        pos = nextField(buf, pos, 1);
        if (pos < 0) return fail();
        text = copyCounted(buf, pos, strLen);
        pos = (pos + (strLen + 1)) | 0;

        // ---- optional trailing int ----
        const valuePtr = 0;                               // the third argument is overwritten with 0
        const trailing = skipSpaces(buf, pos, 1);
        if (trailing.spaces === 1 && cbyte(buf, trailing.pos) !== 0) {
            const value = atoi(cadd(buf, trailing.pos));
            // Original bug: the original stores a word to address 0 here (an access violation in Win32); a store
            // through NULL cannot be represented, so the port throws.
            throw new Error("CPacket.readNoticeMessage: word store of the trailing value through NULL at 0x4436ab (pointer = " + valuePtr + ", value = " + (value & 0xffff) + ")");
        }
        return { ok: 1, senderName, text };
    }

    /**
     * Parses a control packet of the given type "<x> <x> <int16> <int32>".
     *
     * ok is 1 on success, else 0; the fields parsed before a failure are still set.
     *
     * Split from: CPacket.readPingMessage (sub_443752) and readPingReplyMessage (sub_443814), which each have an
     * identical copy.
     */
    private readIdAndTick(type: number): { ok: number; playerId?: number; tick?: number } {
        let playerId: number | undefined;
        let tick: number | undefined;
        if (this.getControlMessageType() !== type) {
            return { ok: 0, playerId, tick };
        }
        const buf = this.payload;
        let pos = nextField(buf, 1, 2);
        if (pos < 0) return { ok: 0, playerId, tick };
        playerId = int16(atoi(cadd(buf, pos)));
        pos = nextField(buf, pos, 1);
        if (pos < 0) return { ok: 0, playerId, tick };
        tick = atol(cadd(buf, pos)) | 0;
        return { ok: 1, playerId, tick };
    }

    // Original: sub_443752 at 0x443752
    /**
     * Parses a PING control packet: player id and send tick.
     *
     * (The original returns ok and stores the fields through pointers.)
     */
    readPingMessage(): { ok: number; playerId?: number; sendTick?: number } {
        const ping = this.readIdAndTick(CONTROL_MSG.PING);
        return { ok: ping.ok, playerId: ping.playerId, sendTick: ping.tick };
    }

    // Original: sub_443814 at 0x443814
    /**
     * Parses a PING_REPLY control packet: player id and echoed tick.
     *
     * Same as readPingMessage for a PING_REPLY message.
     */
    readPingReplyMessage(): { ok: number; playerId?: number; echoedTick?: number } {
        const reply = this.readIdAndTick(CONTROL_MSG.PING_REPLY);
        return { ok: reply.ok, playerId: reply.playerId, echoedTick: reply.tick };
    }

    // Original: sub_4438d6 at 0x4438d6
    /**
     * Parses a "-1 6 <id>" kick-player control packet: the int16 player id, or null.
     *
     * Same as readPlayerIdMessage for a KICK_PLAYER message: skips past the second space and returns atoi of the rest.
     * (The original stores it through a pointer and returns 1, or 0 for another message.)
     */
    readKickPlayerMessage(): number | null {
        const msgType = this.getControlMessageType();
        if (msgType !== CONTROL_MSG.KICK_PLAYER) {
            return null;
        }
        const { pos, spaces } = skipSpaces(this.payload, 1, 2);
        if (spaces !== 2) {
            return null;
        }
        return int16(atoi(cadd(this.payload, pos)));
    }

    // Original: sub_443946 at 0x443946
    /**
     * Parses a CHAT control packet: sender name and text.
     *
     * Message layout: "<x> <x> <len> <sender> <len> <text>" (both strings copied byte by byte and NUL-terminated).
     * ok is 1 on success, else 0; the fields parsed before a failure are still set.
     */
    readChatMessage(): { ok: number; senderName?: string; text?: string } {
        let senderName: string | undefined;
        let text: string | undefined;
        const fail = () => ({ ok: 0, senderName, text });
        const msgType = this.getControlMessageType();
        if (msgType !== CONTROL_MSG.CHAT) {
            return fail();
        }
        const buf = this.payload;
        let pos = nextField(buf, 1, 2);
        if (pos < 0) return fail();
        let fieldLen = atol(cadd(buf, pos));
        pos = nextField(buf, pos, 1);
        if (pos < 0) return fail();
        senderName = copyCounted(buf, pos, fieldLen);
        pos = (pos + (fieldLen + 1)) | 0;
        fieldLen = atol(cadd(buf, pos));
        pos = nextField(buf, pos, 1);
        if (pos < 0) return fail();
        text = copyCounted(buf, pos, fieldLen);
        return { ok: 1, senderName, text };
    }

    // Original: sub_443ae4 at 0x443ae4
    /**
     * Parses a GAME_SETTINGS control packet: game type, max players, map name, description, starting cash, allied
     * victory.
     *
     * Message layout: "<x> <y> <num0> <num1> <n1> <name> <n2> <text> <value0> <value1>": skips two words, then
     * reads two atoi values, the n1-byte name and n2-byte text (each NUL-terminated) and two atol values. ok is 1
     * on success, 0 on a parse failure; the fields parsed before a failure are still set.
     * Original bug: indices are never bounded; the original can read past the payload into payloadLength here.
     * Original bug: the name/text copies are unbounded (the original can overflow the caller's buffers).
     */
    readGameSettingsMessage(): { ok: number; gameType?: number; maxPlayers?: number; mapName?: string; description?: string;
        startingCash?: number; alliedVictory?: number } {
        let gameType: number | undefined;
        let maxPlayers: number | undefined;
        let mapName: string | undefined;
        let description: string | undefined;
        let startingCash: number | undefined;
        let alliedVictory: number | undefined;
        const result = (ok: number) => ({ ok, gameType, maxPlayers, mapName,
            description, startingCash, alliedVictory });
        if (this.getControlMessageType() !== CONTROL_MSG.GAME_SETTINGS) {
            return result(0);
        }
        const buf = this.payload;
        let pos = nextFieldUnchecked(buf, 1, 2);
        if (pos < 0) return result(0);
        gameType = atoi(buf.subarray(pos));
        pos = nextFieldUnchecked(buf, pos, 1);
        if (pos < 0) return result(0);
        maxPlayers = atoi(buf.subarray(pos));
        pos = nextFieldUnchecked(buf, pos, 1);
        if (pos < 0) return result(0);
        let fieldLen = atoi(buf.subarray(pos));
        pos = nextFieldUnchecked(buf, pos, 1);
        if (pos < 0) return result(0);
        mapName = copyCountedUnchecked(buf, pos, fieldLen);
        pos = (pos + ((fieldLen + 1) | 0)) | 0;
        // A negative n1 can move the position before the start of the payload (into the CPacket header); a byte view
        // cannot represent that pointer.
        if (pos < 0) {
            throw new Error("CPacket.readGameSettingsMessage: position before the start of payload");
        }
        fieldLen = atoi(buf.subarray(pos));
        pos = nextFieldUnchecked(buf, pos, 1);
        if (pos < 0) return result(0);
        description = copyCountedUnchecked(buf, pos, fieldLen);
        pos = (pos + ((fieldLen + 1) | 0)) | 0;
        // A negative n2 can move the position before the start of the payload (into the CPacket header); a byte view
        // cannot represent that pointer.
        if (pos < 0) {
            throw new Error("CPacket.readGameSettingsMessage: position before the start of payload");
        }
        startingCash = atol(buf.subarray(pos));
        pos = nextFieldUnchecked(buf, pos, 1);
        if (pos < 0) return result(0);
        alliedVictory = atol(buf.subarray(pos));
        return result(1);
    }

    // Original: sub_443dc2 at 0x443dc2
    /**
     * Parses a TARGETED_CHAT control packet: sender and text; ok is 1 if playerId is a recipient.
     *
     * Message layout: "<x> <y> <n1> <sender> <n2> <text> <id> <id> ...": skips two words, copies the sender and
     * text (each NUL-terminated), then scans the remaining words; ok is 1 if any word's low 16 bits equal playerId's,
     * else 0.
     * Original bug: indices are never bounded; the original can read past the payload into payloadLength here.
     * Original bug: the sender/text copies are unbounded (the original can overflow the caller's buffers).
     */
    readTargetedChatMessage(playerId: number): { ok: number; sender?: string; text?: string } {
        let sender: string | undefined;
        let text: string | undefined;
        const fail = () => ({ ok: 0, sender, text });
        if (this.getControlMessageType() !== CONTROL_MSG.TARGETED_CHAT) {
            return fail();
        }
        const buf = this.payload;
        let pos = nextFieldUnchecked(buf, 1, 2);
        if (pos < 0) return fail();
        let fieldLen = atol(buf.subarray(pos));
        pos = nextFieldUnchecked(buf, pos, 1);
        if (pos < 0) return fail();
        sender = copyCountedUnchecked(buf, pos, fieldLen);
        pos = (pos + ((fieldLen + 1) | 0)) | 0;
        // A negative n1 can move the position before the start of the payload (into the CPacket header); a byte view
        // cannot represent that pointer.
        if (pos < 0) {
            throw new Error("CPacket.readTargetedChatMessage: position before the start of payload");
        }
        fieldLen = atol(buf.subarray(pos));
        pos = nextFieldUnchecked(buf, pos, 1);
        if (pos < 0) return fail();
        // ---- the text: copied here, since the position then advances by the number of bytes copied, not by n2 ----
        const textBytes: number[] = [];
        let count = 0;
        if (fieldLen > count) {
            let textSrc = pos;
            do {
                const ch = buf[textSrc];
                textBytes.push(ch);
                textSrc = (textSrc + 1) | 0;
                count = (count + 1) | 0;
            } while (count < fieldLen);
        }
        text = cString(Uint8Array.from(textBytes));
        pos = (pos + ((count + 1) | 0)) | 0;
        if (buf[pos] === 0) {
            return fail();
        }
        // ---- scan the remaining words for playerId ----
        for (;;) {
            if (buf[pos] === 0x20) {
                let idx = pos;
                do {
                    idx = (idx + 1) | 0;
                    pos = (pos + 1) | 0;
                } while (buf[idx] === 0x20);
            }
            if (buf[pos] === 0) {
                return fail();
            }
            const word = atoi(buf.subarray(pos));
            if ((word & 0xffff) === (playerId & 0xffff)) {
                return { ok: 1, sender, text };
            }
            const cur = buf[pos];
            if (cur !== 0 && cur !== 0x20) {
                let idx = pos;
                for (;;) {
                    idx = (idx + 1) | 0;
                    pos = (pos + 1) | 0;
                    const ch = buf[idx];
                    if (ch === 0) {
                        break;
                    }
                    if (ch === 0x20) {
                        break;
                    }
                }
            }
            if (buf[pos] === 0) {
                return fail();
            }
        }
    }

    // Original: sub_45a530 at 0x45a530
    /**
     * Returns the low byte of the third payload number ("%*d %*d %d"): a TURN_ACK's sync phase.
     *
     * Of a TURN_ACK packet "4 <player number> <sync phase>", the sync phase: the turn sequence the sender finished.
     * (The original stores the low byte through a pointer and returns it merged into the sscanf count.)
     */
    readTurnAckPhase(): number {
        // Original bug: the value is an uninitialised local (garbage if sscanf does not assign it); 0 here.
        return (scanText(this.payload.subarray(1), "%*d %*d %d").values[0] ?? 0) & 0xff;
    }

    // Original: sub_45a560 at 0x45a560
    /**
     * Returns 1 if the payload is a TURN_ACK control packet (factory id 4), else 0.
     *
     * Compares the low 16 bits of the first number (the factory id).
     */
    isTurnAck(): 0 | 1 {
        // Original bug: the type is an uninitialised local (garbage if sscanf does not assign it); 0 here.
        const type = scanText(this.payload.subarray(1), "%d").values[0] ?? 0;
        return (type & 0xffff) === FACTORY_ID.TURN_ACK ? 1 : 0;
    }

    // Original: sub_45a593 at 0x45a593
    /**
     * Returns 1 if the payload is a setup control packet (map, players, start, no-op), else 0.
     *
     * Compares the low 16 bits of the first number (the factory id). These controls set up the game (the map, the
     * players, the start) or do nothing; the comm queues them at once instead of with the turn they arrive in.
     */
    isSetupControl(): 0 | 1 {
        // Original bug: the type is an uninitialised local (garbage if sscanf does not assign it); 0 here.
        const type = (scanText(this.payload.subarray(1), "%d").values[0] ?? 0) & 0xffff;
        let result: 0 | 1;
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
        return result;
    }

    // Original: sub_4651b0 at 0x4651b0
    /**
     * Returns 1 if the payload is a TURN_BEGIN control packet (text "5 ..."), else 0.
     *
     * Checks for payload length >= 3 with '5' at [1] and ' ' at [2]: the text starts with FACTORY_ID.TURN_BEGIN.
     */
    isTurnBegin(): 0 | 1 {
        const payload = this.getPayloadBuffer();
        const len = this.getPayloadLength();
        if ((len | 0) >= 3 && cbyte(payload, 1) === 0x35 && cbyte(payload, 2) === 0x20) {
            return 1;
        }
        return 0;
    }
}
