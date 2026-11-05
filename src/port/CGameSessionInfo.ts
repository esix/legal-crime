// A network game listing: the session id, version, the address to ask for the game's host, title and descriptions,
// built from a received CDatagram record. Extends CRefItem (tag 0).
// Original: vtable 0x48d620, size 0x11c.
// <imports>
import { htons } from "../runtime/win32.ts";
import { CRefItem, SockAddrIn, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { resolveHostInto } from "./sockets.ts";
import type { CDatagram } from "./classes.ts";
// </imports>

// vtable 0x48d620
export class CGameSessionInfo extends CRefItem {
    sessionId = 0;                // +0x08
    versionCode = 0;              // +0x0c int16
    hostPlayerName = "";          // +0x0e int8[20]
    playerCount = 0;              // +0x22 int16
    maxPlayers = 0;               // +0x24 int16
    gameTitle = "";               // +0x26 int8[40]
    versionText = "";             // +0x4e int8[10]
    hostLocation = "";            // +0x58 int8[10]
    gameType = 0;                 // +0x62 int16, an index into G.gameTypeNames
    // Assumption: mapName and description are the announced game's, if the list server (not part of Capone.EXE) copies
    // the fields. The record (CDatagram.readGameRecord) has the layout of a GAME_ANNOUNCE_WITH_HOST
    // (buildGameAnnounceWithHost) 8 bytes earlier for every field from the version word on, and that of a GAME_ANNOUNCE
    // 0xa bytes later from the title on. The start-net screen shows them under "Карта" (map) and "Описание"
    // (description). An empty description falls back to the title (readGameRecord).
    description = "";             // +0x64 int8[40]
    mapName = "";                 // +0x8c int8[54]
    chosenFlag = 0;               // +0xf0
    isValid = 0;                  // +0xf4
    address = new SockAddrIn();   // +0xf8 SOCKADDR_IN
    hostName = "";                // +0x108 int8[16]
    port = 0;                     // +0x118 int16
    // Original: sub_43e510 at 0x43e510
    // Deleting destructor.
    destroy(flags: number) {
        setClass(this, CGameSessionInfo);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_43dee0 at 0x43dee0
    // Parses the received CDatagram record into the fields, resolves the host name into the socket address and
    // deletes the datagram. When the host name does not resolve, it marks the record invalid and returns at once:
    // the datagram is not deleted (nor chosenFlag set).
    /** Constructor (CGameSessionInfo). */
    initGameSessionInfo(packet: CDatagram): this {
      this.initRefItem(0);
      setClass(this, CGameSessionInfo);
      const record = packet.readGameRecord();
      this.isValid = record !== null ? 1 : 0;
      if (record !== null) {
        Object.assign(this, record);                      // the record's fields are named after this class's
      }
      if (resolveHostInto(this.address, this.hostName) === 0) {
        this.isValid = 0;
        return this;
      }
      // htons reads only the low 16 bits of the port dword.
      this.address.sinPort = htons(this.port) & 0xffff;
      packet.destroy(1);
      this.chosenFlag = 0;
      return this;
    }

    // Original: sub_4191a0 at 0x4191a0
    /** Returns the session id of a network game record. */
    getSessionId() {
        return this.sessionId;
    }

    // Original: sub_4191c0 at 0x4191c0
    // The address is an embedded SOCKADDR_IN, resolved from the record's hostName.
    // Assumption: it is the list server's, not the game host's. A JOIN_REQUEST datagram goes there and HOST_ADDRESS, the
    // game's address, comes back; no game client handles a JOIN_REQUEST; and the failure text is "Problem with list
    // server! Can't get game's ip address!".
    /** Returns the socket address of a network game record, where its JOIN_REQUEST goes. */
    getHostAddress() {
        return this.address;
    }

    // Original: sub_41eff0 at 0x41eff0
    // The original loads only the low 16 bits of the return register; the upper half holds pointer bits.
    // All callers use the low 16 bits only.
    /** Returns the 16-bit game version word of a network game record. */
    getVersionCode() {
        // Divergence: returns the 16-bit value only; the upper half (pointer bits) cannot be represented.
        return this.versionCode;
    }

    // Original: sub_436ea0 at 0x436ea0
    // CGameSessionInfo accessor.
    /** Returns the 16-bit max player count of this game-session record. */
    getSessionMaxPlayers() {
        // Divergence: the original leaves garbage in the upper 16 bits; the only caller uses the low 16 bits.
        return this.maxPlayers;
    }

    // Original: sub_436ec0 at 0x436ec0
    // CGameSessionInfo accessor.
    /** Returns the 16-bit current player count of this game-session record. */
    getSessionPlayerCount() {
        // Divergence: the original leaves garbage in the upper 16 bits; the only caller uses the low 16 bits.
        return this.playerCount;
    }

    // Original: sub_436f60 at 0x436f60
    // CGameSessionInfo accessor.
    /** Sets the chosen-session flag of this game-session record; returns it. */
    setSessionChosen(chosen: number) {
        this.chosenFlag = chosen | 0;
        return chosen;
    }

    // Original: sub_43dff1 at 0x43dff1
    // Returns 0 if the packet does not match (the packet is kept).
    /** If the packet matches this session, re-parses its fields from it, deletes it, returns 1. */
    refreshSessionFromPacket(packet: CDatagram) {
      const matched = packet.matchesGameHostKey(this.sessionId, this.hostName, this.port);
      if (matched === 0) {
        return 0;
      }
      // the record's fields are named after CGameSessionInfo's (see initGameSessionInfo)
      const record = packet.readGameRecord();
      if (record !== null) {
        Object.assign(this, record);
      }
      if ((packet as CDatagram | 0) !== 0) {
        packet.destroy(1);
      }
      return 1;
    }

    // Original: sub_43e080 at 0x43e080
    /** Returns 1 if the packet's session id, host name and port match this game-session record. */
    matchesSessionPacket(packet: CDatagram) {
      const matched = packet.matchesGameHostKey(this.sessionId, this.hostName, this.port);
      return matched !== 0 ? 1 : 0;
    }

    // Original: sub_4643a0 at 0x4643a0
    // CGameSessionInfo accessor.
    /** Returns the 16-bit port of this game-session record. */
    getSessionPort() {
        // Divergence: the original leaves garbage in the upper 16 bits, and its caller passes on the full 32-bit
        // value. The stored 16-bit value is returned.
        return this.port;
    }

    // Original: sub_4643c0 at 0x4643c0
    // CGameSessionInfo accessor.
    /** Returns the host name buffer of this game-session record. */
    getSessionHostName() {
        return this.hostName;                             // the embedded char[0x10]
    }

    // Original: sub_419140 at 0x419140
    /** Returns the game-session record's chosen flag. */
    isSessionChosen() {
        return this.chosenFlag;
    }

    // Original: sub_426a70 at 0x426a70
    /** Returns the game-session record's description string buffer (see the field). */
    getSessionDescription() {
      return this.description;                            // pointer to the embedded char[0x28]
    }

    // Original: sub_436e40 at 0x436e40
    /** Returns the game-session record's host player name buffer. */
    getHostPlayerName() {
      return this.hostPlayerName;                             // pointer to the embedded char[0x14]
    }

    // Original: sub_436e60 at 0x436e60
    /** Returns the game-session record's host location string buffer. */
    getHostLocation() {
      return this.hostLocation;                            // pointer to the embedded char[0xa]
    }

    // Original: sub_436e80 at 0x436e80
    /** Returns the game-session record's map name string buffer (see the field). */
    getSessionMapName() {
      return this.mapName;                            // pointer to the embedded char[0x36]
    }

    // Original: sub_436ee0 at 0x436ee0
    /** Returns the game-session record's int16 game option index. */
    getSessionGameOption() {
      // Divergence: the original leaves garbage in the upper 16 bits; every caller uses the low 16 bits only.
      return this.gameType;
    }

    // Original: sub_436f00 at 0x436f00
    /** Returns the game-session record's short text shown on version mismatch. */
    getSessionVersionText() {
      return this.versionText;                            // pointer to the embedded char[0xa]
    }
}
