// A network game listing: the session id, version, host name and socket address, title and descriptions,
// built from a received CDatagram record. Extends CRefItem (tag 0).
// Original: vtable 0x48d620, size 0x11c.
// <imports>
import { csbyte, fieldPtr, int16 } from "../runtime/mem.ts";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.ts";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.ts";
import type { CDatagram, SockAddrIn } from "./classes.ts";
// </imports>

// vtable 0x48d620
export class CGameSessionInfo extends CRefItem {
    declare sessionId: number;
    declare versionCode: number;
    declare hostPlayerName: string;
    declare playerCount: number;
    declare maxPlayers: number;
    declare gameTitle: string;
    declare versionText: string;
    declare hostLocation: string;
    declare gameOption: number;
    declare comment: string;
    declare description: string;
    declare chosenFlag: number;
    declare isValid: number;
    declare address: SockAddrIn;
    declare hostName: string;
    declare port: number;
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
    // deletes the datagram.
    /** Constructor (CGameSessionInfo). */
    initGameSessionInfo(packet: CDatagram): this {
      this.initRefItem(0);
      setClass(this, CGameSessionInfo);
      const record = packet.readMsg7aGameRecord();
      this.isValid = record !== null ? 1 : 0;
      if (record !== null) {
        Object.assign(this, record);                      // the record's fields are named after this class's
      }
      // hostEnt is set only by the gethostbyname path and read only when the host name again starts with a
      // non-digit, i.e. after that path ran.
      let hostEnt: any = 0;
      const firstChar = csbyte(this.hostName, 0);
      if (firstChar < 0x30 || firstChar > 0x39) {
        hostEnt = Ordinal_WSOCK32_52(this.hostName);
        if (hostEnt === 0) {
          this.isValid = 0;
          return this;
        }
      }
      this.address.sinFamily = 2;
      const firstChar2 = csbyte(this.hostName, 0);
      if (firstChar2 < 0x30 || firstChar2 > 0x39) {
        // Copies h_addr_list[0] into sin_addr. UNVERIFIED: the hostent shape comes from the WSOCK32 host stub.
        memmove(fieldPtr(this.address, 4), hostEnt.h_addr_list[0], int16(hostEnt.h_length));
      } else {
        this.address.sinAddr = Ordinal_WSOCK32_10(this.hostName) >>> 0;
      }
      // htons reads only the low 16 bits of the port dword.
      this.address.sinPort = Ordinal_WSOCK32_9(this.port) & 0xffff;
      if ((packet as CDatagram | 0) !== 0) {
        packet.destroy(1);
      }
      this.chosenFlag = 0;
      return this;
    }

    // Original: sub_4191a0 at 0x4191a0
    /** Returns the game id of a network game record. */
    getSessionId() {
        return this.sessionId;
    }

    // Original: sub_4191c0 at 0x4191c0
    // The address is an embedded SOCKADDR_IN.
    /** Returns the host socket address embedded in a network game record. */
    getHostAddress() {
        return this.address;
    }

    // Original: sub_41eff0 at 0x41eff0
    // The original loads only the low 16 bits of the return register; the upper half holds pointer bits.
    // All callers use the low 16 bits only.
    /** Returns the 16-bit game version word of a network game record. */
    getVersionCode() {
        // UNVERIFIED: returns the 16-bit value only; the upper half (pointer bits) cannot be represented.
        return this.versionCode;
    }

    // Original: sub_436ea0 at 0x436ea0
    // CGameSessionInfo accessor.
    /** Returns the 16-bit max player count (+0x24) of this game-session record. */
    getSessionMaxPlayers() {
        // UNVERIFIED: the original leaves garbage in the upper 16 bits; the only caller uses the low 16 bits.
        return this.maxPlayers;
    }

    // Original: sub_436ec0 at 0x436ec0
    // CGameSessionInfo accessor.
    /** Returns the 16-bit current player count (+0x22) of this game-session record. */
    getSessionPlayerCount() {
        // UNVERIFIED: the original leaves garbage in the upper 16 bits; the only caller uses the low 16 bits.
        return this.playerCount;
    }

    // Original: sub_436f60 at 0x436f60
    // CGameSessionInfo accessor.
    /** Sets the chosen-session flag (+0xf0) of this game-session record; returns it. */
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
      const record = packet.readMsg7aGameRecord();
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
    /** Returns the 16-bit port (+0x118) of this game-session record. */
    getSessionPort() {
        // UNVERIFIED: the original leaves garbage in the upper 16 bits, and its caller passes on the full 32-bit
        // value. The stored 16-bit value is returned.
        return this.port;
    }

    // Original: sub_4643c0 at 0x4643c0
    // CGameSessionInfo accessor.
    /** Returns the host name buffer (+0x108) of this game-session record. */
    getSessionHostName() {
        return this.hostName;                             // the embedded char[0x10]
    }

    // Original: sub_419140 at 0x419140
    /** Returns the game-session record's chosen flag (+0xf0). */
    isSessionChosen() {
        return this.chosenFlag;
    }

    // Original: sub_426a70 at 0x426a70
    /** Returns the game-session record's comment string buffer (+0x64). */
    getSessionComment() {
      return this.comment;                            // pointer to the embedded char[0x28]
    }

    // Original: sub_436e40 at 0x436e40
    /** Returns the game-session record's host player name buffer (+0xe). */
    getHostPlayerName() {
      return this.hostPlayerName;                             // pointer to the embedded char[0x14]
    }

    // Original: sub_436e60 at 0x436e60
    /** Returns the game-session record's host location string buffer (+0x58). */
    getHostLocation() {
      return this.hostLocation;                            // pointer to the embedded char[0xa]
    }

    // Original: sub_436e80 at 0x436e80
    /** Returns the game-session record's description string buffer (+0x8c). */
    getSessionDescription() {
      return this.description;                            // pointer to the embedded char[0x36]
    }

    // Original: sub_436ee0 at 0x436ee0
    /** Returns the game-session record's int16 game option index (+0x62). */
    getSessionGameOption() {
      // UNVERIFIED: the original leaves garbage in the upper 16 bits; every caller uses the low 16 bits only.
      return this.gameOption;
    }

    // Original: sub_436f00 at 0x436f00
    /** Returns the game-session record's short text (+0x4e) shown on version mismatch. */
    getSessionVersionText() {
      return this.versionText;                            // pointer to the embedded char[0xa]
    }
}
