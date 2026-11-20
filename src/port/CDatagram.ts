// A network datagram: a 256-byte message payload in network byte order (a union per message type, kept as raw
// bytes), the payload length and a 16-byte peer address. A CRefItem with tag 0.
// The first payload word is the message type; build* methods fill in a message, read* methods check the length and
// type and copy the fields out through refs and byte buffers.
// The ..._LAYOUT constants below name the payload fields of each message type (DATAGRAM_HEADER the type word). Their
// offsets are payload offsets (the original's object offsets are 8 higher).
// htons/ntohs read only the low 16 bits of their argument, so a dword argument is passed as its 16-bit read.
// The version word is the high half of the int32 global G.versionAndUnlicensedFlag.
// Byte order: the original calls the WSOCK32 swaps everywhere. Here most methods call the working ones
// (runtime/win32.ts); eleven builders (buildConnectStatus, buildDiscoveryRequest, buildGameAnnounce*,
// buildKeepalive, buildLicenceUnverified, buildListJoinRequest, buildListRemove, buildLobbyLeave, buildServerLogin,
// buildServerPresence) and five readers (readLicenceChallenge, readLicenceReply, readLobbyAck, readLobbyChat,
// readLobbyPlayer) call the throwing stand-ins of winsock.ts. Nothing about these messages explains the split;
// making a stand-in call work changes behaviour (see winsock.ts).
// strcpy into the payload or into the caller's buffers is unbounded in the original; an overflow past the end of a
// JS byte array cannot reproduce the corruption of neighbouring memory.
// Original: vtable 0x48d6b8, size 0x11c.
// <imports>
import { G } from "../runtime/globals.ts";
import { highUint16, int16, rd16u, rd32, wr16, wr32 } from "../runtime/mem.ts";
import { htonl, htons, ntohl, ntohs } from "../runtime/win32.ts";
import { CRefItem, setClass } from "./classes.ts";
import type { SockAddrIn } from "./classes.ts";
import { cString, crtOperatorDelete, memmove, memset, strcpy, strlen, strncpy } from "./crt.ts";
import { NET_PORT, readSockAddr, writeSockAddr } from "./sockets.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { unportedHtonl, unportedHtons, unportedNtohl, unportedNtohs } from "./winsock.ts";
// </imports>

/**
 * Message types: the first payload word.
 *
 * The game talks to the discovery, licence, list and lobby chat servers ("Who is who" in CGameCommunication.ts), never
 * to a game host; the names say what the messages carry, as the senders and readers use them.
 */
export const DATAGRAM_TYPE = {
    /** Never built or read; the senders only route it. */
    UNUSED_0: 0,
    /**
     * The session id and the client id, to the chosen record's address; no game client handles it, and HOST_ADDRESS
     * answers (see CGameSessionInfo.getHostAddress).
     */
    JOIN_REQUEST: 1,
    /** Never built or read; the senders only route it. */
    UNUSED_2: 2,
    /** Never built or read; the senders only route it. */
    UNUSED_3: 3,
    /** The chosen game's host name and port, the answer to a JOIN_REQUEST. */
    HOST_ADDRESS: 6,
    VERSION_TOO_OLD: 9,
    /** The game the player is joining was removed. */
    GAME_DELETED: 0xa,
    /** A message for the net screen's ticker. */
    TICKER_MESSAGE: 0xb,
    /** The licence server's verdict: status word, client id, session id. */
    LICENCE_REPLY: 0x15,
    /** A check word from the licence server, answered by a LICENCE_CHECK_REPLY. */
    LICENCE_CHECK: 0x16,
    /** The answer to a LICENCE_CHECK: the word and the licence id. */
    LICENCE_CHECK_REPLY: 0x17,
    /** Licence id and session id, resent until LOGOUT_ACK arrives. */
    LOGOUT: 0x18,
    LOGOUT_ACK: 0x19,
    /** Version and usage counters: asks the discovery server for addresses. */
    DISCOVERY_REQUEST: 0x28,
    /** How many list and licence server addresses follow. */
    DISCOVERY_COUNTS: 0x29,
    /** One list server (name, host, port). */
    DISCOVERY_LIST_SERVER: 0x2a,
    /** One licence server (host, port). */
    DISCOVERY_LICENCE_SERVER: 0x2b,
    // Lobby messages carry a sequence number first; the lobby answers each with a LOBBY_ACK.
    LOBBY_JOIN: 0x3c,
    LOBBY_LEAVE: 0x3d,
    /** A lobby member's slot, name and location (also the keepalive). */
    LOBBY_PLAYER: 0x3e,
    /** A chat line. */
    LOBBY_CHAT: 0x3f,
    LOBBY_ACK: 0x40,
    /** To the list servers or the local list server every 120 s. */
    KEEPALIVE: 0x64,
    /** A list server's active flag and version. */
    LIST_SERVER_STATUS: 0x65,
    /** The player count of a game that starts, to the licence server. */
    GAME_STARTED: 0x66,
    /** Licence id, client id, player name, location; resent until SERVER_PRESENCE. */
    SERVER_LOGIN: 0x78,
    /** Status word (1 online, 0 leaving); the server's reply adds the online count. */
    SERVER_PRESENCE: 0x79,
    /** A game list record (its sub-word: 0 a game session, 1 a lobby chat server entry). */
    LIST_RECORD: 0x7a,
    /** Removes a game list record. */
    LIST_REMOVE: 0x7b,
    /** The session id and game key the server gave the game being hosted. */
    GAME_REGISTERED: 0x7c,
    /** The game being hosted, for the game list. */
    GAME_ANNOUNCE: 0x7d,
    /** Acknowledges a message typed 0x78..0x7f by its sequence number. */
    SERVER_ACK: 0x7e,
    /** GAME_ANNOUNCE plus the host address and port. */
    GAME_ANNOUNCE_WITH_HOST: 0x7f,
    /** Licence id, challenge and response. */
    LICENCE_RESPONSE: 0x80,
    /** Licence id. */
    LICENCE_REQUEST: 0x85,
    /** Status word and challenge. */
    LICENCE_CHALLENGE: 0x86,
    // Posted by the list communication's network thread to its own incoming queue, for the screens:
    /** Progress word of the discovery and the licence check. */
    CONNECT_STATUS: 0x100,
    /** No server answered. */
    LICENCE_UNVERIFIED: 0x101,
    LICENCE_INVALID: 0x102,
    /** CApp handles it, but its builder (sub_43f2c0) has no callers. */
    LICENCE_NOT_FOUND: 0x103,
    /** Another game with the same licence is running. */
    LICENCE_IN_USE: 0x104,
} as const;

/** The progress word of a CONNECT_STATUS message (the start-net screen shows it while it has no server reply). */
export const CONNECT_STATUS = {
    /** Looking for servers (discovery). */
    SEARCHING: 0,
    /** The licence check is running. */
    AUTHENTICATING: 1,
    /** The licence server did not answer; the next address is tried. */
    TRYING_ANOTHER_SERVER: 2,
    /** The licence check is over; logging in to the list server. */
    REGISTERING: 3,
} as const;

/** The status word of a LICENCE_REPLY (a LICENCE_CHALLENGE's status is 0 or an error). */
export const LICENCE_STATUS = {
    OK: 0,
    /** Another game with the same licence is running. */
    IN_USE: 2,
    /** Wait: the final reply follows. */
    PENDING: 3,
} as const;

/** The sub-word of a LIST_RECORD / LIST_REMOVE message (readListRecordKind): which list the record belongs to. */
export const LIST_RECORD_KIND = {
    /** The game list (CGameList). */
    GAME_SESSION: 0,
    /** The lobby chat server list (CServerList). */
    SERVER_ENTRY: 1,
} as const;

// Payload layouts: the payload offset of each field, by message type. Numbers are in network byte order; a word is
// 16 bits, a dword 32. A text field holds a NUL-terminated string: `...End` is where a builder forces the NUL,
// `...Max` the most characters copied (a reader terminates its copy there, a builder cuts a longer string). A word the
// game only writes, always as the same constant, and whose meaning is unknown is named for its value (zero, one). Where
// the game only builds or only reads a type, or builds and reads it differently, the layout's comment says which.

// Every message.
export const DATAGRAM_HEADER = Object.freeze({
    type: 0,                // word, the message type (DATAGRAM_TYPE)
});

// JOIN_REQUEST (1), as built.
export const JOIN_REQUEST_LAYOUT = Object.freeze({
    sessionId: 2,           // dword
    clientId: 6,            // dword
});

// HOST_ADDRESS (6), as read.
export const HOST_ADDRESS_LAYOUT = Object.freeze({
    host: 2,                // text
    port: 0x13,             // word; read only when the message is longer than 0x14 bytes
});

// TICKER_MESSAGE (0xb), as read.
export const TICKER_MESSAGE_LAYOUT = Object.freeze({
    text: 2,                // text, to the end of the message
});

// LICENCE_REPLY (0x15), as read.
export const LICENCE_REPLY_LAYOUT = Object.freeze({
    status: 2,              // word, LICENCE_STATUS
    clientId: 4,            // dword
    sessionId: 8,           // dword
});

// LICENCE_CHECK (0x16) as read, and LICENCE_CHECK_REPLY (0x17) as built.
export const LICENCE_CHECK_LAYOUT = Object.freeze({
    checkWord: 2,           // word; the reply sends back the last one read
    licenceId: 4,           // dword, LICENCE_CHECK_REPLY only
});

// LOGOUT (0x18), as built.
export const LOGOUT_LAYOUT = Object.freeze({
    licenceId: 2,           // dword
    sessionId: 6,           // dword
});

// DISCOVERY_REQUEST (0x28), as built.
export const DISCOVERY_REQUEST_LAYOUT = Object.freeze({
    zero: 2,                // word, 0
    version: 4,             // word, the version word
    usageCounter0: 6,       // word, the config's usage counter 0
    usageCounter1: 8,       // word, usage counter 1
    usageCounter2: 0xa,     // word, usage counter 2
    usageCounter3: 0xc,     // word, usage counter 3
    unlicensed: 0xe,        // word, the low word of G.versionAndUnlicensedFlag (1 without a licence)
});

// DISCOVERY_COUNTS (0x29), as read.
export const DISCOVERY_COUNTS_LAYOUT = Object.freeze({
    listServerCount: 2,     // dword
    licenceServerCount: 6,  // dword
});

// DISCOVERY_LIST_SERVER (0x2a), as read.
export const DISCOVERY_LIST_SERVER_LAYOUT = Object.freeze({
    name: 2,                // text
    nameMax: 0x31,
    host: 0x34,             // text
    hostMax: 0x10,
    port: 0x45,             // word
});

// DISCOVERY_LICENCE_SERVER (0x2b), as read.
export const DISCOVERY_LICENCE_SERVER_LAYOUT = Object.freeze({
    host: 2,                // text
    hostMax: 0x10,
    port: 0x13,             // word
});

// Lobby messages LOBBY_JOIN..LOBBY_ACK (0x3c..0x40); a LOBBY_ACK has the sequence number only.
export const LOBBY_LAYOUT = Object.freeze({
    sequence: 2,            // dword, the sequence number; a LOBBY_ACK carries the one it acknowledges
    playerKey: 6,           // dword, the lobby's key for the player; the game sends 0
});

// LOBBY_JOIN as built, and LOBBY_PLAYER and LOBBY_CHAT as read: the fields after LOBBY_LAYOUT.playerKey.
export const LOBBY_MEMBER_LAYOUT = Object.freeze({
    name: 0xa,              // text
    nameMax: 0x13,
    nameEnd: 0x1d,
    location: 0x1e,         // text; readLobbyPlayer copies from here to the end of the message
    locationMax: 9,
    locationEnd: 0x27,
    text: 0x28,             // text, LOBBY_CHAT only
    textMax: 0x4f,
});

// LOBBY_PLAYER, LOBBY_CHAT and LOBBY_LEAVE as built: a slot dword after LOBBY_LAYOUT.playerKey, which puts the
// LOBBY_MEMBER_LAYOUT fields 4 bytes later. The game reads LOBBY_PLAYER and LOBBY_CHAT without the slot, as the
// original does (sub_43e9e6 / sub_43eae0 build, sub_43f643 / sub_43f7b0 read); what the lobby server relays is not
// known.
export const LOBBY_SLOT_LAYOUT = Object.freeze({
    slot: 0xa,              // dword, the lobby slot
    name: 0xe,              // text
    nameEnd: 0x21,
    location: 0x22,         // text
    locationEnd: 0x2b,
    text: 0x2c,             // text, LOBBY_CHAT only
    textEnd: 0x7b,
});

// KEEPALIVE (0x64), as built.
export const KEEPALIVE_LAYOUT = Object.freeze({
    one: 2,                 // word, 1
});

// LIST_SERVER_STATUS (0x65), as read.
export const LIST_SERVER_STATUS_LAYOUT = Object.freeze({
    flag: 2,                // word, the active flag
    version: 4,             // word
});

// GAME_STARTED (0x66), as built.
export const GAME_STARTED_LAYOUT = Object.freeze({
    zero: 2,                // word, 0
    playerCount: 4,         // word
});

// The list server messages SERVER_LOGIN..GAME_ANNOUNCE_WITH_HOST (0x78..0x7f), SERVER_ACK included.
export const SERVER_MESSAGE_LAYOUT = Object.freeze({
    sequence: 2,            // dword, the sequence number: the builders write 0 and CListServerLink.enqueuePacket
                            // stamps it; a SERVER_ACK carries the one it acknowledges
});

// SERVER_LOGIN (0x78), as built.
export const SERVER_LOGIN_LAYOUT = Object.freeze({
    version: 6,             // word, the version word
    licenceId: 8,           // dword
    clientId: 0xc,          // dword
    zero: 0x10,             // word, 0
    playerName: 0x12,       // text
    playerNameEnd: 0x25,
    location: 0x26,         // text
    locationEnd: 0x2f,
    one: 0x30,              // word, 1
});

// SERVER_PRESENCE (0x79): the game sends the status word; the server's reply adds the count.
export const SERVER_PRESENCE_LAYOUT = Object.freeze({
    status: 6,              // word, 1 online / 0 leaving
    count: 8,               // dword, the online player count (reply only)
});

// LIST_RECORD (0x7a), as read; the fields after kind are those of a game record (kind GAME_SESSION). A server entry
// (kind SERVER_ENTRY) shares kind, hostName and port; LIST_SERVER_ENTRY_LAYOUT has the rest.
export const LIST_RECORD_LAYOUT = Object.freeze({
    kind: 6,                // word, LIST_RECORD_KIND
    sessionId: 8,           // dword
    versionCode: 0xc,       // word
    hostName: 0xe,          // text, 16 bytes
    hostNameBytes: 0x10,    // matchesGameHostKey compares all 16
    hostNameMax: 0xf,
    port: 0x1e,             // word
    gameTitle: 0x20,        // text
    gameTitleMax: 0x27,
    hostPlayerName: 0x48,   // text
    hostPlayerNameMax: 0x13,
    playerCount: 0x5c,      // word
    maxPlayers: 0x5e,       // word
    hostLocation: 0x60,     // text
    hostLocationMax: 9,
    gameType: 0x6a,         // word
    versionText: 0x6c,      // text
    versionTextMax: 9,
    mapName: 0x76,          // text
    mapNameMax: 0x35,
    description: 0xad,      // text
    descriptionMax: 0x27,
});

// A LIST_RECORD server entry (kind SERVER_ENTRY), as read: the fields after LIST_RECORD_LAYOUT.port.
export const LIST_SERVER_ENTRY_LAYOUT = Object.freeze({
    name: 0x20,             // text
    nameMax: 0x25,
    number: 0x48,           // word, shown right of the name (readServerEntryTexts)
    comment: 0x4a,          // text
    commentMax: 0x4f,
});

// LIST_REMOVE (0x7b). The game builds kind, sessionId and gameKey; it reads kind, sessionId, hostName and port.
export const LIST_REMOVE_LAYOUT = Object.freeze({
    kind: 6,                // word, LIST_RECORD_KIND; the game sends 0
    sessionId: 8,           // dword
    gameKey: 0xc,           // dword
    hostName: 0x10,         // text, 16 bytes
    hostNameBytes: 0x10,    // matchesGameHostKey compares all 16
    hostNameMax: 0xf,
    port: 0x20,             // word
});

// GAME_REGISTERED (0x7c), as read.
export const GAME_REGISTERED_LAYOUT = Object.freeze({
    sessionId: 8,           // dword
    gameKey: 0xc,           // dword
});

// GAME_ANNOUNCE (0x7d), as built.
export const GAME_ANNOUNCE_LAYOUT = Object.freeze({
    kind: 6,                // word, 0 (where LIST_RECORD and LIST_REMOVE have their kind word)
    clientId: 8,            // dword
    sessionId: 0xc,         // dword
    gameKey: 0x10,          // dword
    version: 0x14,          // word, the version word
    title: 0x16,            // text, the string-table title
    playerName: 0x3e,       // text
    playerNameEnd: 0x51,
    playerCount: 0x52,      // word
    maxPlayers: 0x54,       // word
    location: 0x56,         // text
    locationEnd: 0x5f,
    gameType: 0x60,         // word
    versionText: 0x62,      // text, VERSION_STRING
    versionTextEnd: 0x6b,
    mapName: 0x6c,          // text
    mapNameMax: 0x36,       // a longer map name is cut to this many characters
    mapNameEnd: 0xa2,
    description: 0xa3,      // text
    descriptionMax: 0x26,   // a longer description is cut to this many characters
    descriptionEnd: 0xc9,
});

// GAME_ANNOUNCE_WITH_HOST (0x7f), as built: GAME_ANNOUNCE with a host string and port after the version word.
export const GAME_ANNOUNCE_WITH_HOST_LAYOUT = Object.freeze({
    kind: 6,                // word, 0 (where LIST_RECORD and LIST_REMOVE have their kind word)
    clientId: 8,            // dword
    sessionId: 0xc,         // dword
    gameKey: 0x10,          // dword
    version: 0x14,          // word, the version word + 1
    hostAddress: 0x16,      // text
    port: 0x26,             // word
    title: 0x28,            // text, the string-table title
    playerName: 0x50,       // text
    playerNameEnd: 0x63,
    playerCount: 0x64,      // word
    maxPlayers: 0x66,       // word
    location: 0x68,         // text
    locationEnd: 0x71,
    gameType: 0x72,         // word
    versionText: 0x74,      // text, VERSION_STRING
    versionTextEnd: 0x7d,
    mapName: 0x7e,          // text
    mapNameMax: 0x36,       // a longer map name is cut to this many characters
    mapNameEnd: 0xb4,
    description: 0xb5,      // text
    descriptionMax: 0x26,   // a longer description is cut to this many characters
    descriptionEnd: 0xdb,
});

// LICENCE_RESPONSE (0x80), as built.
export const LICENCE_RESPONSE_LAYOUT = Object.freeze({
    zero: 2,                // word, 0
    version: 4,             // word, the version word
    licenceId: 6,           // dword
    challenge: 0xa,         // dword
    response: 0xe,          // dword
});

// LICENCE_REQUEST (0x85), as built.
export const LICENCE_REQUEST_LAYOUT = Object.freeze({
    zero: 2,                // word, 0
    version: 4,             // word, the version word
    licenceId: 6,           // dword
});

// LICENCE_CHALLENGE (0x86), as read.
export const LICENCE_CHALLENGE_LAYOUT = Object.freeze({
    status: 2,              // word, 0 or an error
    challenge: 4,           // dword
});

// CONNECT_STATUS (0x100), built and read by the game.
export const CONNECT_STATUS_LAYOUT = Object.freeze({
    status: 2,              // word, CONNECT_STATUS
});

// The fields of a LIST_RECORD game record, named after the CGameSessionInfo fields they are stored in.
export interface GameRecord {
    sessionId: number;
    versionCode: number;
    hostName: string;
    port: number;
    gameTitle: string;
    hostPlayerName: string;
    playerCount: number;
    maxPlayers: number;
    hostLocation: string;
    gameType: number;
    versionText: string;
    mapName: string;
    description: string;
}

// The version string (char* at 0x47696c): the tail of the game title. Also shown by the list server's
// VERSION_TOO_OLD info window (application/listServer.ts).
export const VERSION_STRING = ": Дон Капоне»";

// vtable 0x48d6b8
export class CDatagram extends CRefItem {
    payload = new Uint8Array(256);     // +0x08 uint8[256]
    payloadLength = 0;                 // +0x108
    peerAddress = new Int8Array(16);   // +0x10c int8[16], the 16 bytes of a SOCKADDR_IN
    // Original: sub_43e618 at 0x43e618
    /**
     * Constructor (CDatagram).
     *
     * Length 0, payload zeroed.
     */
    initDatagram(): this {
        this.initRefItem(0);
        setClass(this, CDatagram);
        this.payloadLength = 0;
        memset(this.payload, 0, 0x100);
        return this;
    }

    // Original: sub_442140 at 0x442140
    /** Deleting destructor (CDatagram). */
    destroy(flags: number) {
        this.destructDatagram();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_43e650 at 0x43e650
    /** Destructor (CDatagram): does not free the object. */
    destructDatagram(): void {
        setClass(this, CDatagram);
        this.destructRefItem();
    }

    // Original: sub_4191e0 at 0x4191e0
    /** Copies a 16-byte peer address (SOCKADDR_IN) into peerAddress. */
    setPeerAddress(sockAddr: SockAddrIn | Uint8Array | Int8Array) {
        if (ArrayBuffer.isView(sockAddr)) memmove(this.peerAddress, sockAddr, 0x10);
        else writeSockAddr(this.peerAddress, sockAddr);
    }

    // Original: sub_41f040 at 0x41f040
    /** Returns ntohs of the payload type word, or -1 when the payload is empty. */
    getMessageType() {
        if (this.payloadLength === 0) {
            return -1;
        }
        const r = ntohs(rd16u(this.payload, DATAGRAM_HEADER.type));
        return r & 0xffff;
    }

    // Original: sub_43e670 at 0x43e670
    /**
     * Returns 1 if a LIST_RECORD / LIST_REMOVE message carries the given session id, 16-byte host name and port.
     *
     * The message must also be at least 0x1e bytes long; the 16 host name bytes are compared with hostName, and the
     * port is the signed low word.
     */
    matchesGameHostKey(sessionId: number, hostName: string, port: number): 0 | 1 {
        if (this.payloadLength < 0x1e) {
            return 0;
        }
        if (this.getMessageType() !== DATAGRAM_TYPE.LIST_RECORD &&
            this.getMessageType() !== DATAGRAM_TYPE.LIST_REMOVE) {
            return 0;
        }
        if (this.getMessageType() === DATAGRAM_TYPE.LIST_RECORD) {
            if ((ntohl(rd32(this.payload, LIST_RECORD_LAYOUT.sessionId)) | 0) !== (sessionId | 0)) {
                return 0;
            }

            // Original bug: the 16-byte name may lack a NUL; the original's strcmp then reads past its copy.
            if (this.payloadText(LIST_RECORD_LAYOUT.hostName, LIST_RECORD_LAYOUT.hostNameBytes) !== cString(hostName)) {
                return 0;
            }
            const expectedPort = int16(port);
            const msgPort = ntohs(rd16u(this.payload, LIST_RECORD_LAYOUT.port)) & 0xffff;
            if (expectedPort !== msgPort) {
                return 0;
            }
            return 1;
        }
        if ((ntohl(rd32(this.payload, LIST_REMOVE_LAYOUT.sessionId)) | 0) !== (sessionId | 0)) {
            return 0;
        }
        if (this.payloadText(LIST_REMOVE_LAYOUT.hostName, LIST_REMOVE_LAYOUT.hostNameBytes) !== cString(hostName)) {
            return 0;
        }
        const expectedPort = int16(port);
        const msgPort = ntohs(rd16u(this.payload, LIST_REMOVE_LAYOUT.port)) & 0xffff;
        if (expectedPort === msgPort) {
            return 1;
        }
        return 0;
    }

    // Original: sub_43e7a0 at 0x43e7a0
    /** Builds a SERVER_ACK (0x7e): the acknowledged sequence number; length 6. */
    buildServerAck(sequence: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.SERVER_ACK));
        wr32(this.payload, SERVER_MESSAGE_LAYOUT.sequence, htonl(sequence));
        this.payloadLength = 6;
        return;
    }

    // Original: sub_43e7e0 at 0x43e7e0
    /** Builds a LICENCE_RESPONSE (0x80): the version word, licence id, challenge and response; length 0x12. */
    buildLicenceResponse(licenceId: number, challenge: number, response: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LICENCE_RESPONSE));
        wr16(this.payload, LICENCE_RESPONSE_LAYOUT.zero, htons(0));
        wr16(this.payload, LICENCE_RESPONSE_LAYOUT.version, htons(highUint16(G.versionAndUnlicensedFlag)));
        wr32(this.payload, LICENCE_RESPONSE_LAYOUT.licenceId, htonl(licenceId));
        wr32(this.payload, LICENCE_RESPONSE_LAYOUT.challenge, htonl(challenge));
        wr32(this.payload, LICENCE_RESPONSE_LAYOUT.response, htonl(response));
        this.payloadLength = 0x12;
        return;
    }

    // Original: sub_43e9e6 at 0x43e9e6
    /** Builds a LOBBY_PLAYER (0x3e): sequence number, lobby slot, player name and location. */
    buildLobbyPlayer(sequence: number, slot: number, playerName: string, locationName: string) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LOBBY_PLAYER));
        wr32(this.payload, LOBBY_LAYOUT.sequence, htonl(sequence));
        wr32(this.payload, LOBBY_LAYOUT.playerKey, htonl(0));
        wr32(this.payload, LOBBY_SLOT_LAYOUT.slot, htonl(slot));
        // Original bug: unbounded strcpy; the original can overflow the payload (into payloadLength and beyond) here.
        strcpy(this.payload.subarray(LOBBY_SLOT_LAYOUT.name), playerName);
        this.payload[LOBBY_SLOT_LAYOUT.nameEnd] = 0;
        const locationDst = this.payload.subarray(LOBBY_SLOT_LAYOUT.location);
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(locationDst, locationName);
        this.payload[LOBBY_SLOT_LAYOUT.locationEnd] = 0;
        const msgLength = (strlen(locationDst) + LOBBY_SLOT_LAYOUT.location) | 0;
        this.payloadLength = msgLength;
    }

    // Original: sub_43ea68 at 0x43ea68
    /** Builds an empty LICENCE_INVALID (0x102); length 2. */
    buildLicenceInvalid() {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LICENCE_INVALID));
        this.payloadLength = 2;
        return;
    }

    // Original: sub_43eaa0 at 0x43eaa0
    /** Builds a LOBBY_ACK (0x40): the acknowledged sequence number; length 6. */
    buildLobbyAck(sequence: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LOBBY_ACK));
        wr32(this.payload, LOBBY_LAYOUT.sequence, htonl(sequence));
        this.payloadLength = 6;
        return;
    }

    // Original: sub_43eae0 at 0x43eae0
    /** Builds a LOBBY_CHAT (0x3f): sequence number, lobby slot, player name, location and text. */
    buildLobbyChat(sequence: number, slot: number, playerName: string, locationName: string, text: string) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LOBBY_CHAT));
        wr32(this.payload, LOBBY_LAYOUT.sequence, htonl(sequence));
        wr32(this.payload, LOBBY_LAYOUT.playerKey, htonl(0));
        wr32(this.payload, LOBBY_SLOT_LAYOUT.slot, htonl(slot));
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(LOBBY_SLOT_LAYOUT.name), playerName);
        this.payload[LOBBY_SLOT_LAYOUT.nameEnd] = 0;
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(LOBBY_SLOT_LAYOUT.location), locationName);
        this.payload[LOBBY_SLOT_LAYOUT.locationEnd] = 0;
        const textDst = this.payload.subarray(LOBBY_SLOT_LAYOUT.text);
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(textDst, text);
        this.payload[LOBBY_SLOT_LAYOUT.textEnd] = 0;
        const msgLength = (strlen(textDst) + LOBBY_SLOT_LAYOUT.text) | 0;
        this.payloadLength = msgLength;
    }

    // Original: sub_43eb75 at 0x43eb75
    /** Builds an empty LICENCE_IN_USE (0x104); length 2. */
    buildLicenceInUse() {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LICENCE_IN_USE));
        this.payloadLength = 2;
        return;
    }

    // Original: sub_43ebb0 at 0x43ebb0
    /** Builds a LOGOUT (0x18): licence id and session id; length 0xa. */
    buildLogout(licenceId: number, sessionId: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LOGOUT));
        wr32(this.payload, LOGOUT_LAYOUT.licenceId, htonl(licenceId));
        wr32(this.payload, LOGOUT_LAYOUT.sessionId, htonl(sessionId));
        this.payloadLength = 0xa;
        return;
    }

    // Original: sub_43ec00 at 0x43ec00
    /** Builds a LICENCE_REQUEST (0x85): the version word and the licence id; length 0xa. */
    buildLicenceRequest(licenceId: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LICENCE_REQUEST));
        wr16(this.payload, LICENCE_REQUEST_LAYOUT.zero, htons(0));
        wr16(this.payload, LICENCE_REQUEST_LAYOUT.version, htons(highUint16(G.versionAndUnlicensedFlag)));
        wr32(this.payload, LICENCE_REQUEST_LAYOUT.licenceId, htonl(licenceId));
        this.payloadLength = 0xa;
        return;
    }

    // Original: sub_43ec60 at 0x43ec60
    /** Builds a GAME_STARTED (0x66) holding the player count; length 6. */
    buildGameStarted(playerCount: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.GAME_STARTED));
        wr16(this.payload, GAME_STARTED_LAYOUT.zero, htons(0));
        wr16(this.payload, GAME_STARTED_LAYOUT.playerCount, htons(playerCount));
        this.payloadLength = 6;
        return;
    }

    // Original: sub_43ed00 at 0x43ed00
    /** Builds a LICENCE_CHECK_REPLY (0x17): the check word and the licence id; length 8. */
    buildLicenceCheckReply(checkWord: number, licenceId: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LICENCE_CHECK_REPLY));
        wr16(this.payload, LICENCE_CHECK_LAYOUT.checkWord, htons(checkWord));
        wr32(this.payload, LICENCE_CHECK_LAYOUT.licenceId, htonl(licenceId));
        this.payloadLength = 8;
        return;
    }

    // Original: sub_43ed50 at 0x43ed50
    /** Builds a LOBBY_JOIN (0x3c): sequence number, player name and location. */
    buildLobbyJoin(sequence: number, playerName: string, locationName: string) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, htons(DATAGRAM_TYPE.LOBBY_JOIN));
        wr32(this.payload, LOBBY_LAYOUT.sequence, htonl(sequence));
        wr32(this.payload, LOBBY_LAYOUT.playerKey, htonl(0));
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(LOBBY_MEMBER_LAYOUT.name), playerName);
        this.payload[LOBBY_MEMBER_LAYOUT.nameEnd] = 0;
        const locationDst = this.payload.subarray(LOBBY_MEMBER_LAYOUT.location);
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(locationDst, locationName);
        this.payload[LOBBY_MEMBER_LAYOUT.locationEnd] = 0;
        const msgLength = (strlen(locationDst) + LOBBY_MEMBER_LAYOUT.location) | 0;
        this.payloadLength = msgLength;
    }

    // Original: sub_43edc7 at 0x43edc7
    /** Builds a JOIN_REQUEST (1): session id and client id; length 0xa. */
    buildListJoinRequest(sessionId: number, clientId: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.JOIN_REQUEST));
        wr32(this.payload, JOIN_REQUEST_LAYOUT.sessionId, unportedHtonl(sessionId));
        wr32(this.payload, JOIN_REQUEST_LAYOUT.clientId, unportedHtonl(clientId));
        this.payloadLength = 0xa;
        return;
    }

    // Original: sub_43ee10 at 0x43ee10
    /** Builds a LOBBY_LEAVE (0x3d): dwords (sequence number, 0, lobby slot); length 0xe. */
    buildLobbyLeave(sequence: number, slot: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.LOBBY_LEAVE));
        wr32(this.payload, LOBBY_LAYOUT.sequence, unportedHtonl(sequence));
        wr32(this.payload, LOBBY_LAYOUT.playerKey, unportedHtonl(0));
        wr32(this.payload, LOBBY_SLOT_LAYOUT.slot, unportedHtonl(slot));
        this.payloadLength = 0xe;
        return;
    }

    // Original: sub_43ee63 at 0x43ee63
    /**
     * Builds a GAME_ANNOUNCE (0x7d) of the hosted game (ids, names, version, texts).
     *
     * Length = strlen(copied description) + 0xa5, which counts the description's NUL and one more byte.
     * sessionId and gameKey are the values of the server's GAME_REGISTERED reply (-1 until it arrives).
     */
    buildGameAnnounce(clientId: number, sessionId: number, gameKey: number, playerName: string, playerCount: number, maxPlayers: number,
        locationName: string, gameType: number, mapName: string, description: string) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.GAME_ANNOUNCE));
        wr32(this.payload, SERVER_MESSAGE_LAYOUT.sequence, unportedHtonl(0));
        wr16(this.payload, GAME_ANNOUNCE_LAYOUT.kind, unportedHtons(0));
        wr32(this.payload, GAME_ANNOUNCE_LAYOUT.clientId, unportedHtonl(clientId));
        wr32(this.payload, GAME_ANNOUNCE_LAYOUT.sessionId, unportedHtonl(sessionId));
        wr32(this.payload, GAME_ANNOUNCE_LAYOUT.gameKey, unportedHtonl(gameKey));
        wr16(this.payload, GAME_ANNOUNCE_LAYOUT.version, unportedHtons(highUint16(G.versionAndUnlicensedFlag)));
        const title = G.stringTable.getString(TEXT_GROUP.DATAGRAM, 0);   // "Welcome to Legal Crime!"
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(GAME_ANNOUNCE_LAYOUT.title), title);
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(GAME_ANNOUNCE_LAYOUT.playerName), playerName);
        this.payload[GAME_ANNOUNCE_LAYOUT.playerNameEnd] = 0;
        wr16(this.payload, GAME_ANNOUNCE_LAYOUT.playerCount, unportedHtons(playerCount));
        wr16(this.payload, GAME_ANNOUNCE_LAYOUT.maxPlayers, unportedHtons(maxPlayers));
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(GAME_ANNOUNCE_LAYOUT.location), locationName);
        this.payload[GAME_ANNOUNCE_LAYOUT.locationEnd] = 0;
        wr16(this.payload, GAME_ANNOUNCE_LAYOUT.gameType, unportedHtons(gameType));
        strcpy(this.payload.subarray(GAME_ANNOUNCE_LAYOUT.versionText), VERSION_STRING);
        this.payload[GAME_ANNOUNCE_LAYOUT.versionTextEnd] = 0;
        let len = strlen(mapName);
        const maxMapNameLength = GAME_ANNOUNCE_LAYOUT.mapNameMax;
        if ((len >>> 0) > (maxMapNameLength)) {
            strncpy(this.payload.subarray(GAME_ANNOUNCE_LAYOUT.mapName), mapName, maxMapNameLength);
            this.payload[GAME_ANNOUNCE_LAYOUT.mapNameEnd] = 0;
        } else {
            strcpy(this.payload.subarray(GAME_ANNOUNCE_LAYOUT.mapName), mapName);
        }
        len = strlen(description);
        if ((len >>> 0) > GAME_ANNOUNCE_LAYOUT.descriptionMax) {
            strncpy(this.payload.subarray(GAME_ANNOUNCE_LAYOUT.description), description, GAME_ANNOUNCE_LAYOUT.descriptionMax);
            this.payload[GAME_ANNOUNCE_LAYOUT.descriptionEnd] = 0;
        } else {
            strcpy(this.payload.subarray(GAME_ANNOUNCE_LAYOUT.description), description);
        }
        len = (strlen(this.payload.subarray(GAME_ANNOUNCE_LAYOUT.description)) + 0xa5) | 0;
        this.payloadLength = len;
    }

    // Original: sub_43efd4 at 0x43efd4
    /** Builds a SERVER_PRESENCE (0x79): sequence number 0 and the status word (1 online, 0 leaving); length 8. */
    buildServerPresence(status: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.SERVER_PRESENCE));
        wr32(this.payload, SERVER_MESSAGE_LAYOUT.sequence, unportedHtonl(0));
        wr16(this.payload, SERVER_PRESENCE_LAYOUT.status, unportedHtons(status));
        this.payloadLength = 8;
        return;
    }

    // Original: sub_43f020 at 0x43f020
    /**
     * Builds a GAME_ANNOUNCE_WITH_HOST (0x7f): the GAME_ANNOUNCE fields plus a host string and port.
     *
     * Length = strlen(copied description) + 0xb7, which counts the description's NUL and one more byte.
     */
    buildGameAnnounceWithHost(clientId: number, sessionId: number, gameKey: number, playerName: string, playerCount: number, maxPlayers: number,
        locationName: string, gameType: number, mapName: string, description: string, hostAddress: string, serverPort: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.GAME_ANNOUNCE_WITH_HOST));
        wr32(this.payload, SERVER_MESSAGE_LAYOUT.sequence, unportedHtonl(0));
        wr16(this.payload, GAME_ANNOUNCE_WITH_HOST_LAYOUT.kind, unportedHtons(0));
        wr32(this.payload, GAME_ANNOUNCE_WITH_HOST_LAYOUT.clientId, unportedHtonl(clientId));
        wr32(this.payload, GAME_ANNOUNCE_WITH_HOST_LAYOUT.sessionId, unportedHtonl(sessionId));
        wr32(this.payload, GAME_ANNOUNCE_WITH_HOST_LAYOUT.gameKey, unportedHtonl(gameKey));
        // The original computes only the low 16 bits of this argument; the upper bits are whatever the htonl import
        // left in the register. htons reads only the low 16 bits, so the 16-bit value is passed.
        // Divergence: the stale upper bits are not reproduced.
        const versionWord = (highUint16(G.versionAndUnlicensedFlag) + 1) & 0xffff;
        wr16(this.payload, GAME_ANNOUNCE_WITH_HOST_LAYOUT.version, unportedHtons(versionWord));
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.hostAddress), hostAddress);
        wr16(this.payload, GAME_ANNOUNCE_WITH_HOST_LAYOUT.port, unportedHtons(serverPort));
        const title = G.stringTable.getString(TEXT_GROUP.DATAGRAM, 0);   // "Welcome to Legal Crime!"
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.title), title);
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.playerName), playerName);
        this.payload[GAME_ANNOUNCE_WITH_HOST_LAYOUT.playerNameEnd] = 0;
        wr16(this.payload, GAME_ANNOUNCE_WITH_HOST_LAYOUT.playerCount, unportedHtons(playerCount));
        wr16(this.payload, GAME_ANNOUNCE_WITH_HOST_LAYOUT.maxPlayers, unportedHtons(maxPlayers));
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.location), locationName);
        this.payload[GAME_ANNOUNCE_WITH_HOST_LAYOUT.locationEnd] = 0;
        wr16(this.payload, GAME_ANNOUNCE_WITH_HOST_LAYOUT.gameType, unportedHtons(gameType));
        strcpy(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.versionText), VERSION_STRING);
        this.payload[GAME_ANNOUNCE_WITH_HOST_LAYOUT.versionTextEnd] = 0;
        let len = strlen(mapName);
        const maxMapNameLength = GAME_ANNOUNCE_WITH_HOST_LAYOUT.mapNameMax;
        if ((len >>> 0) > (maxMapNameLength)) {
            strncpy(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.mapName), mapName, maxMapNameLength);
            this.payload[GAME_ANNOUNCE_WITH_HOST_LAYOUT.mapNameEnd] = 0;
        } else {
            strcpy(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.mapName), mapName);
        }
        len = strlen(description);
        if ((len >>> 0) > GAME_ANNOUNCE_WITH_HOST_LAYOUT.descriptionMax) {
            strncpy(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.description), description, GAME_ANNOUNCE_WITH_HOST_LAYOUT.descriptionMax);
            this.payload[GAME_ANNOUNCE_WITH_HOST_LAYOUT.descriptionEnd] = 0;
        } else {
            strcpy(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.description), description);
        }
        len = (strlen(this.payload.subarray(GAME_ANNOUNCE_WITH_HOST_LAYOUT.description)) + 0xb7) | 0;
        this.payloadLength = len;
    }

    // Original: sub_43f2f4 at 0x43f2f4
    /** Builds an empty LICENCE_UNVERIFIED (0x101); length 2. */
    buildLicenceUnverified() {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.LICENCE_UNVERIFIED));
        this.payloadLength = 2;
        return;
    }

    // Original: sub_43f328 at 0x43f328
    /** Builds a LIST_REMOVE (0x7b): the session id and game key of the hosted game; length 0x22. */
    buildListRemove(sessionId: number, gameKey: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.LIST_REMOVE));
        wr32(this.payload, SERVER_MESSAGE_LAYOUT.sequence, unportedHtonl(0));
        wr16(this.payload, LIST_REMOVE_LAYOUT.kind, unportedHtons(0));
        wr32(this.payload, LIST_REMOVE_LAYOUT.sessionId, unportedHtonl(sessionId));
        wr32(this.payload, LIST_REMOVE_LAYOUT.gameKey, unportedHtonl(gameKey));
        this.payloadLength = 0x22;
        return;
    }

    // Original: sub_43f386 at 0x43f386
    /** Builds a SERVER_LOGIN (0x78): version, licence id, client id, player name and location; length 0x32. */
    buildServerLogin(licenceId: number, clientId: number, playerName: string, locationName: string) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.SERVER_LOGIN));
        wr32(this.payload, SERVER_MESSAGE_LAYOUT.sequence, unportedHtonl(0));
        wr16(this.payload, SERVER_LOGIN_LAYOUT.version, unportedHtons(highUint16(G.versionAndUnlicensedFlag)));
        wr32(this.payload, SERVER_LOGIN_LAYOUT.licenceId, unportedHtonl(licenceId));
        wr32(this.payload, SERVER_LOGIN_LAYOUT.clientId, unportedHtonl(clientId));
        wr16(this.payload, SERVER_LOGIN_LAYOUT.zero, unportedHtons(0));
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(SERVER_LOGIN_LAYOUT.playerName), playerName);
        this.payload[SERVER_LOGIN_LAYOUT.playerNameEnd] = 0;
        // Original bug: unbounded strcpy; the original can overflow the payload here.
        strcpy(this.payload.subarray(SERVER_LOGIN_LAYOUT.location), locationName);
        this.payload[SERVER_LOGIN_LAYOUT.locationEnd] = 0;
        wr16(this.payload, SERVER_LOGIN_LAYOUT.one, unportedHtons(1));
        this.payloadLength = 0x32;
        return;
    }

    // Original: sub_43f420 at 0x43f420
    /** Builds a KEEPALIVE (0x64) holding the word 1; length 4. */
    buildKeepalive() {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.KEEPALIVE));
        wr16(this.payload, KEEPALIVE_LAYOUT.one, unportedHtons(1));
        this.payloadLength = 4;
        return;
    }

    // Original: sub_43f460 at 0x43f460
    /** Builds a CONNECT_STATUS (0x100) holding the progress word; length 4. */
    buildConnectStatus(status: number) {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.CONNECT_STATUS));
        wr16(this.payload, CONNECT_STATUS_LAYOUT.status, unportedHtons(status));
        this.payloadLength = 4;
        return;
    }

    // Original: sub_43f4f0 at 0x43f4f0
    /** Builds a DISCOVERY_REQUEST (0x28): the version word and the config's four usage counters; length 0x10. */
    buildDiscoveryRequest() {
        memset(this.payload, 0, 0x100);
        wr16(this.payload, DATAGRAM_HEADER.type, unportedHtons(DATAGRAM_TYPE.DISCOVERY_REQUEST));
        wr16(this.payload, DISCOVERY_REQUEST_LAYOUT.zero, unportedHtons(0));
        wr16(this.payload, DISCOVERY_REQUEST_LAYOUT.version, unportedHtons(highUint16(G.versionAndUnlicensedFlag)));
        const config = G.app.getConfig();
        wr16(this.payload, DISCOVERY_REQUEST_LAYOUT.usageCounter0, unportedHtons(config.getUsageCounter(0)));
        wr16(this.payload, DISCOVERY_REQUEST_LAYOUT.usageCounter1, unportedHtons(config.getUsageCounter(1)));
        wr16(this.payload, DISCOVERY_REQUEST_LAYOUT.usageCounter2, unportedHtons(config.getUsageCounter(2)));
        wr16(this.payload, DISCOVERY_REQUEST_LAYOUT.usageCounter3, unportedHtons(config.getUsageCounter(3)));
        // the whole int32 is passed; htons uses its low 16 bits.
        wr16(this.payload, DISCOVERY_REQUEST_LAYOUT.unlicensed, unportedHtons(G.versionAndUnlicensedFlag));
        this.payloadLength = 0x10;
        return;
    }

    // Original: sub_43f5a5 at 0x43f5a5
    /**
     * Clears the payload, copies up to 0x100 source bytes and stores the length.
     *
     * The 0x100 limit is a signed compare; the stored length is not clamped.
     */
    loadRawPayload(srcBytes: Uint8Array, length: number) {
        const dst = this.payload;
        memset(dst, 0, 0x100);
        let copyLen = 0x100;
        if ((length | 0) <= copyLen) {
            copyLen = length;
        }
        memmove(dst, srcBytes, copyLen);
        this.payloadLength = length | 0;
    }

    /**
     * The text of the payload field that starts at byte `start` and holds at most `maxLength` characters (up to its
     * NUL).
     *
     * The readers below read their text fields this way (memmove or strcpy, then a NUL at the field end).
     */
    private payloadText(start: number, maxLength = 0x100) {
        return cString(this.payload.subarray(start, start + Math.max(maxLength, 0)));
    }

    // Original: sub_43f5f0 at 0x43f5f0
    /**
     * Returns a TICKER_MESSAGE (0xb) message's text (the bytes after the type word), or null.
     *
     * Requires length >= 5; copies length-2 bytes and terminates them.
     */
    readTickerMessage(): string | null {
        if (this.payloadLength < 5 || this.getMessageType() !== DATAGRAM_TYPE.TICKER_MESSAGE) {
            return null;
        }
        const text = this.payloadText(TICKER_MESSAGE_LAYOUT.text, this.payloadLength - TICKER_MESSAGE_LAYOUT.text);
        return text;
    }

    // Original: sub_43f643 at 0x43f643
    /**
     * Reads a LOBBY_PLAYER (0x3e): sequence number, player key, a 20-byte name and trailing text, or null.
     *
     * Requires length >= 0xa. The text is the rest of the message from the location on, terminated.
     */
    readLobbyPlayer(): { sequence: number; playerKey: number; name: string; text: string } | null {
        if (this.payloadLength < 0xa || this.getMessageType() !== DATAGRAM_TYPE.LOBBY_PLAYER) {
            return null;
        }
        const sequence = unportedNtohl(rd32(this.payload, LOBBY_LAYOUT.sequence));
        const playerKey = unportedNtohl(rd32(this.payload, LOBBY_LAYOUT.playerKey));
        const name = this.payloadText(LOBBY_MEMBER_LAYOUT.name, LOBBY_MEMBER_LAYOUT.nameMax);
        // Original bug: a length in 0xa..0x1d makes the original copy a huge count; here the text is empty.
        const text = this.payloadText(LOBBY_MEMBER_LAYOUT.location, this.payloadLength - LOBBY_MEMBER_LAYOUT.location);
        return { sequence, playerKey, name, text };
    }

    // Original: sub_43f6c6 at 0x43f6c6
    /**
     * Reads a LICENCE_REPLY (0x15): status word, client id and session id, or null.
     *
     * Requires length >= 0xb. Original bug: the session id ends at 0xc, one byte past the length checked; that byte of
     * a short message reads 0 (loadRawPayload zero-fills the payload).
     */
    readLicenceReply(): { status: number; clientId: number; sessionId: number } | null {
        if (this.payloadLength < 0xb || this.getMessageType() !== DATAGRAM_TYPE.LICENCE_REPLY) {
            return null;
        }
        // ntohs reads only the low 16 bits, so the status word is read.
        const word = unportedNtohs(rd16u(this.payload, LICENCE_REPLY_LAYOUT.status)) & 0xffff;
        const value0 = unportedNtohl(rd32(this.payload, LICENCE_REPLY_LAYOUT.clientId));
        const value1 = unportedNtohl(rd32(this.payload, LICENCE_REPLY_LAYOUT.sessionId));
        return { status: word, clientId: value0, sessionId: value1 };
    }

    // Original: sub_43f720 at 0x43f720
    /**
     * Reads a LICENCE_CHALLENGE (0x86): status word and challenge, or null.
     *
     * Requires length >= 8.
     */
    readLicenceChallenge(): { status: number; challenge: number } | null {
        if (this.payloadLength < 8 || this.getMessageType() !== DATAGRAM_TYPE.LICENCE_CHALLENGE) {
            return null;
        }
        // ntohs reads only the low 16 bits, so the status word is read.
        const word = unportedNtohs(rd16u(this.payload, LICENCE_CHALLENGE_LAYOUT.status)) & 0xffff;
        const value = unportedNtohl(rd32(this.payload, LICENCE_CHALLENGE_LAYOUT.challenge));
        return { status: word, challenge: value };
    }

    // Original: sub_43f770 at 0x43f770
    /**
     * Reads a LOBBY_ACK (0x40): the acknowledged sequence number, or null.
     *
     * Requires length >= 6.
     */
    readLobbyAck(): number | null {
        if (this.payloadLength < 6 || this.getMessageType() !== DATAGRAM_TYPE.LOBBY_ACK) {
            return null;
        }
        const sequence = unportedNtohl(rd32(this.payload, LOBBY_LAYOUT.sequence));
        return sequence;
    }

    // Original: sub_43f7b0 at 0x43f7b0
    /**
     * Reads a LOBBY_CHAT (0x3f): sequence number, player key and three strings, or null.
     *
     * Requires length >= 0x1e. The player key is the sender's.
     */
    readLobbyChat(): { sequence: number; playerKey: number; name: string; location: string; text: string } | null {
        if (this.payloadLength < 0x1e || this.getMessageType() !== DATAGRAM_TYPE.LOBBY_CHAT) {
            return null;
        }
        const sequence = unportedNtohl(rd32(this.payload, LOBBY_LAYOUT.sequence));
        const playerKey = unportedNtohl(rd32(this.payload, LOBBY_LAYOUT.playerKey));
        const name = this.payloadText(LOBBY_MEMBER_LAYOUT.name, LOBBY_MEMBER_LAYOUT.nameMax);
        const location = this.payloadText(LOBBY_MEMBER_LAYOUT.location, LOBBY_MEMBER_LAYOUT.locationMax);
        const text = this.payloadText(LOBBY_MEMBER_LAYOUT.text, LOBBY_MEMBER_LAYOUT.textMax);
        return { sequence, playerKey, name, location, text };
    }

    // Original: sub_43f833 at 0x43f833
    /**
     * Reads the name, number and comment of a LIST_RECORD (0x7a) server entry (sub-word 1), or null.
     *
     * The number is shown right of the name in the server list, which can sort on it (largest first); what
     * it counts is not known.
     */
    readServerEntryTexts(): { name: string; number: number; comment: string } | null {
        const buf = this.payload;
        if (this.payloadLength < 0x4a) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.LIST_RECORD) return null;
        if (ntohs(rd16u(buf, LIST_RECORD_LAYOUT.kind)) !== 1) return null;
        const name = this.payloadText(LIST_SERVER_ENTRY_LAYOUT.name, LIST_SERVER_ENTRY_LAYOUT.nameMax);
        const number = int16(ntohs(rd16u(buf, LIST_SERVER_ENTRY_LAYOUT.number)));
        const comment = this.payloadText(LIST_SERVER_ENTRY_LAYOUT.comment, LIST_SERVER_ENTRY_LAYOUT.commentMax);
        return { name, number, comment };
    }

    // Original: sub_43f8b0 at 0x43f8b0
    /** Reads the port and 16-byte host name of a LIST_RECORD (0x7a) server entry (sub-word 1), or null. */
    readServerEntryHost(): { port: number; hostName: string } | null {
        const buf = this.payload;
        if (this.payloadLength < 0x4a) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.LIST_RECORD) return null;
        if (ntohs(rd16u(buf, LIST_RECORD_LAYOUT.kind)) !== 1) return null;
        const hostName = this.payloadText(LIST_RECORD_LAYOUT.hostName, LIST_RECORD_LAYOUT.hostNameMax);
        const port = int16(ntohs(rd16u(buf, LIST_RECORD_LAYOUT.port)));
        return { port, hostName };
    }

    // Original: sub_43fa70 at 0x43fa70
    /** Reads the check word of a LICENCE_CHECK (0x16), or null. */
    readLicenceCheck(): number | null {
        const buf = this.payload;
        if (this.payloadLength < 4) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.LICENCE_CHECK) return null;
        const word = int16(ntohs(rd16u(buf, LICENCE_CHECK_LAYOUT.checkWord)));
        return word;
    }

    // Original: sub_43fab0 at 0x43fab0
    /** Reads a HOST_ADDRESS (6): the host string and optional port (default NET_PORT.GAME), or null. */
    readHostAddress(): { host: string; port: number } | null {
        let port: number;
        const buf = this.payload;
        if (this.payloadLength < 6) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.HOST_ADDRESS) return null;
        const host = this.payloadText(HOST_ADDRESS_LAYOUT.host);
        port = NET_PORT.GAME;
        if (this.payloadLength > 0x14) {
            port = int16(ntohs(rd16u(buf, HOST_ADDRESS_LAYOUT.port)));
        }
        return { host, port };
    }

    // Original: sub_43fb12 at 0x43fb12
    /**
     * Reads a DISCOVERY_LICENCE_SERVER (0x2b): 16-char host and port, or null.
     *
     * Original bug: the port word ends at 0x15, one byte past the length checked; that byte of a short message reads 0
     * (loadRawPayload zero-fills the payload).
     */
    readDiscoveryLicenceServer(): { host: string; port: number } | null {
        const buf = this.payload;
        if (this.payloadLength < 0x14) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.DISCOVERY_LICENCE_SERVER) return null;
        const host = this.payloadText(DISCOVERY_LICENCE_SERVER_LAYOUT.host, DISCOVERY_LICENCE_SERVER_LAYOUT.hostMax);
        const port = ntohs(rd16u(buf, DISCOVERY_LICENCE_SERVER_LAYOUT.port)) & 0xffff;
        return { host, port };
    }

    // Original: sub_43fb68 at 0x43fb68
    /**
     * Reads a DISCOVERY_LIST_SERVER (0x2a): name (49 chars), host (16 chars) and port, or null.
     *
     * Original bug: the port word ends at 0x47, one byte past the length checked; that byte of a short message reads 0
     * (loadRawPayload zero-fills the payload).
     */
    readDiscoveryListServer(): { name: string; host: string; port: number } | null {
        const buf = this.payload;
        if (this.payloadLength < 0x46) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.DISCOVERY_LIST_SERVER) return null;
        const name = this.payloadText(DISCOVERY_LIST_SERVER_LAYOUT.name, DISCOVERY_LIST_SERVER_LAYOUT.nameMax);
        const host = this.payloadText(DISCOVERY_LIST_SERVER_LAYOUT.host, DISCOVERY_LIST_SERVER_LAYOUT.hostMax);
        const port = ntohs(rd16u(buf, DISCOVERY_LIST_SERVER_LAYOUT.port)) & 0xffff;
        return { name, host, port };
    }

    // Original: sub_43fbd4 at 0x43fbd4
    /** Reads a SERVER_PRESENCE (0x79): the status word and the online player count, or null. */
    readServerPresence(): { status: number; count: number } | null {
        const buf = this.payload;
        if (this.payloadLength < 0xc) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.SERVER_PRESENCE) return null;
        const status = int16(ntohs(rd16u(buf, SERVER_PRESENCE_LAYOUT.status)));
        const count = ntohl(rd32(buf, SERVER_PRESENCE_LAYOUT.count)) | 0;
        return { status, count };
    }

    // Original: sub_43fc66 at 0x43fc66
    /** Reads a full LIST_RECORD (0x7a) game record, or null. */
    readGameRecord(): GameRecord | null {
        const buf = this.payload;
        if (this.payloadLength < 0x79) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.LIST_RECORD) return null;
        const sessionId = ntohl(rd32(buf, LIST_RECORD_LAYOUT.sessionId)) | 0;
        const versionCode = int16(ntohs(rd16u(buf, LIST_RECORD_LAYOUT.versionCode)));
        const hostName = this.payloadText(LIST_RECORD_LAYOUT.hostName, LIST_RECORD_LAYOUT.hostNameMax);
        const port = int16(ntohs(rd16u(buf, LIST_RECORD_LAYOUT.port)));
        const gameTitle = this.payloadText(LIST_RECORD_LAYOUT.gameTitle, LIST_RECORD_LAYOUT.gameTitleMax);
        const hostPlayerName = this.payloadText(LIST_RECORD_LAYOUT.hostPlayerName,
            LIST_RECORD_LAYOUT.hostPlayerNameMax);
        const playerCount = int16(ntohs(rd16u(buf, LIST_RECORD_LAYOUT.playerCount)));
        const maxPlayers = int16(ntohs(rd16u(buf, LIST_RECORD_LAYOUT.maxPlayers)));
        const hostLocation = this.payloadText(LIST_RECORD_LAYOUT.hostLocation, LIST_RECORD_LAYOUT.hostLocationMax);
        const gameType = int16(ntohs(rd16u(buf, LIST_RECORD_LAYOUT.gameType)));
        const versionText = this.payloadText(LIST_RECORD_LAYOUT.versionText, LIST_RECORD_LAYOUT.versionTextMax);
        const mapName = this.payloadText(LIST_RECORD_LAYOUT.mapName, LIST_RECORD_LAYOUT.mapNameMax);
        let description = this.payloadText(LIST_RECORD_LAYOUT.description, LIST_RECORD_LAYOUT.descriptionMax);
        if (description === "") {
            description = gameTitle;
        }
        return { sessionId, versionCode, hostName, port, gameTitle, hostPlayerName, playerCount, maxPlayers, hostLocation, gameType,
            versionText, mapName, description };
    }

    // Original: sub_43fd95 at 0x43fd95
    /** Reads the sub-word (0 game session, 1 server entry) of a LIST_RECORD / LIST_REMOVE, or null. */
    readListRecordKind(): number | null {
        const buf = this.payload;
        if (this.payloadLength < 8) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.LIST_RECORD &&
            (this.getMessageType() | 0) !== DATAGRAM_TYPE.LIST_REMOVE) return null;
        const word = int16(ntohs(rd16u(buf, LIST_RECORD_LAYOUT.kind)));
        return word;
    }

    // Original: sub_43fde0 at 0x43fde0
    /** Reads the session id, 16-byte host name and port of a LIST_REMOVE (0x7b), or null. */
    readListRemoveKey(): { sessionId: number; hostName: string; port: number } | null {
        const buf = this.payload;
        if (this.payloadLength < 0x22) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.LIST_REMOVE) return null;
        const sessionId = ntohl(rd32(buf, LIST_REMOVE_LAYOUT.sessionId)) | 0;
        const hostName = this.payloadText(LIST_REMOVE_LAYOUT.hostName, LIST_REMOVE_LAYOUT.hostNameMax);
        const port = int16(ntohs(rd16u(buf, LIST_REMOVE_LAYOUT.port)));
        return { sessionId, hostName, port };
    }

    // Original: sub_43fe40 at 0x43fe40
    /** Reads the sequence number of a message typed 0x78..0x7f, or null. */
    readServerSequence(): number | null {
        const buf = this.payload;
        if (this.payloadLength < 6) return null;
        if ((this.getMessageType() | 0) < DATAGRAM_TYPE.SERVER_LOGIN) return null;
        if ((this.getMessageType() | 0) > DATAGRAM_TYPE.GAME_ANNOUNCE_WITH_HOST) return null;
        const value = ntohl(rd32(buf, SERVER_MESSAGE_LAYOUT.sequence)) | 0;
        return value;
    }

    // Original: sub_43fe85 at 0x43fe85
    /** Reads a GAME_REGISTERED (0x7c): session id and game key, or null. */
    readGameRegistered(): { sessionId: number; gameKey: number } | null {
        const buf = this.payload;
        if (this.payloadLength < 0x10) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.GAME_REGISTERED) return null;
        const sessionId = ntohl(rd32(buf, GAME_REGISTERED_LAYOUT.sessionId)) | 0;
        const gameKey = ntohl(rd32(buf, GAME_REGISTERED_LAYOUT.gameKey)) | 0;
        return { sessionId, gameKey };
    }

    // Original: sub_43fed0 at 0x43fed0
    /** Reads a LIST_SERVER_STATUS (0x65): the active flag and version words, or null. */
    readListServerStatus(): { flag: number; version: number } | null {
        const buf = this.payload;
        if (this.payloadLength < 6) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.LIST_SERVER_STATUS) return null;
        const flag = int16(ntohs(rd16u(buf, LIST_SERVER_STATUS_LAYOUT.flag)));
        const version = int16(ntohs(rd16u(buf, LIST_SERVER_STATUS_LAYOUT.version)));
        return { flag, version };
    }

    // Original: sub_43ff18 at 0x43ff18
    /** Reads the progress word of a CONNECT_STATUS (0x100), or null. */
    readConnectStatus(): number | null {
        const buf = this.payload;
        if (this.payloadLength < 4) return null;
        if ((this.getMessageType() | 0) !== DATAGRAM_TYPE.CONNECT_STATUS) return null;
        const word = int16(ntohs(rd16u(buf, CONNECT_STATUS_LAYOUT.status)));
        return word;
    }

    // Original: sub_43ff54 at 0x43ff54
    /**
     * Reads the sequence number of a lobby message (0x3c..0x40), or null.
     *
     * Requires length >= 4. Original bug: the sequence dword ends at 6, two bytes past the length checked; those bytes
     * of a short message read 0 (loadRawPayload zero-fills the payload).
     */
    readLobbySequence(): number | null {
        if (this.payloadLength < 4) {
            return null;
        }
        if (this.getMessageType() < DATAGRAM_TYPE.LOBBY_JOIN) {
            return null;
        }
        if (this.getMessageType() > DATAGRAM_TYPE.LOBBY_ACK) {
            return null;
        }
        return ntohl(rd32(this.payload, LOBBY_LAYOUT.sequence));
    }

    // Original: sub_43ffa0 at 0x43ffa0
    /**
     * Reads a DISCOVERY_COUNTS (0x29): the list and licence server counts, or null.
     *
     * Requires length >= 0xa.
     */
    readDiscoveryCounts(): { listServerCount: number; licenceServerCount: number } | null {
        if (this.payloadLength < 0xa) {
            return null;
        }
        if (this.getMessageType() !== DATAGRAM_TYPE.DISCOVERY_COUNTS) {
            return null;
        }
        const listServerCount = ntohl(rd32(this.payload, DISCOVERY_COUNTS_LAYOUT.listServerCount));
        const licenceServerCount = ntohl(rd32(this.payload, DISCOVERY_COUNTS_LAYOUT.licenceServerCount));
        return { listServerCount, licenceServerCount };
    }

    // Original: sub_43ffe6 at 0x43ffe6
    /** Overwrites the sequence number of a message typed 0x78..0x7f with htonl(sequence). */
    stampServerSequence(sequence: number) {
        const netValue = htonl(sequence);
        wr32(this.payload, SERVER_MESSAGE_LAYOUT.sequence, netValue);
        return;
    }

    // Original: sub_4421d0 at 0x4421d0
    /** Returns the payload length. */
    getPayloadLength() {
        return this.payloadLength;
    }

    // Original: sub_4421f0 at 0x4421f0
    /**
     * Returns the payload byte buffer.
     *
     * A pointer to the start of a byte buffer is the Uint8Array itself.
     */
    getPayloadBytes() {
        return this.payload;
    }

    // Original: sub_41f0b0 at 0x41f0b0
    /** Copies the packet's 16-byte peer socket address into the given buffer. */
    copyPeerAddressTo(outAddress: SockAddrIn | Uint8Array | Int8Array) {
        if (ArrayBuffer.isView(outAddress)) return memmove(outAddress, this.peerAddress, 0x10);
        readSockAddr(outAddress, this.peerAddress);
        return outAddress;
    }

}

