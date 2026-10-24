// A network game listing: the session id, version, host name and socket address, title and descriptions,
// built from a received CDatagram record. Extends CRefItem (tag 0).
// Original: vtable 0x48d620, size 0x11c.
// <imports>
import { csbyte, fieldPtr, int16, ref } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.js";
// </imports>

// vtable 0x48d620
export class CGameSessionInfo extends CRefItem {
    declare hostName: string;
    declare description: string;
    declare comment: string;
    declare hostLocation: string;
    declare versionText: string;
    declare gameTitle: string;
    declare hostPlayerName: string;
    // Original: sub_43e510 at 0x43e510
    // Deleting destructor.
    destroy(flags: any) {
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
    initGameSessionInfo(packet: any): any {
      this.initRefItem(0);
      setClass(this, CGameSessionInfo);
      const readOk = packet.readMsg7aGameRecord(ref(this, 'sessionId'), ref(this, 'versionCode'), ref(this, 'hostName'),
        ref(this, 'port'), ref(this, 'gameTitle'), ref(this, 'hostPlayerName'), ref(this, 'playerCount'), ref(this, 'maxPlayers'),
        ref(this, 'hostLocation'), ref(this, 'gameOption'), ref(this, 'versionText'), ref(this, 'description'), ref(this, 'comment'));
      this.isValid = readOk | 0;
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
      this.address.field_0x0 = 2;
      const firstChar2 = csbyte(this.hostName, 0);
      if (firstChar2 < 0x30 || firstChar2 > 0x39) {
        // Copies h_addr_list[0] into sin_addr. UNVERIFIED: the hostent shape comes from the WSOCK32 host stub.
        memmove(fieldPtr(this.address, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
      } else {
        this.address.field_0x4 = Ordinal_WSOCK32_10(this.hostName) >>> 0;
      }
      // htons reads only the low 16 bits of the port dword.
      this.address.field_0x2 = Ordinal_WSOCK32_9(this.port) & 0xffff;
      if (packet !== 0) {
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
}
