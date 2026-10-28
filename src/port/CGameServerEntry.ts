// A game server in the network address book, built from a type-0x7a record; a CRefItem with tag 0.
// `address` is an embedded SOCKADDR_IN (sinPort, sinAddr).
// WSOCK32 ordinals used: #52 gethostbyname, #10 inet_addr, #9 htons.
// Original: vtable 0x48e48c, size 0xcc.
// <imports>
import { csbyte, fieldPtr, int16 } from "../runtime/mem.ts";
import { gethostbyname, htons, inet_addr } from "../runtime/win32.ts";
import { CRefItem, setClass, SockAddrIn } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.ts";
import type { CDatagram, HostEnt } from "./classes.ts";
// </imports>

// vtable 0x48e48c
export class CGameServerEntry extends CRefItem {
    declare nameText: string;
    declare commentText: string;
    declare entryNumber: number;
    declare lastParseOk: number;   // 1 when the last LIST_RECORD read into the entry parsed
    declare selectedFlag: number;
    declare isValid: number;
    declare address: SockAddrIn;
    // Original: sub_45f290 at 0x45f290
    // Deleting destructor.
    destroy(flags: number) {
            setClass(this, CGameServerEntry);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45ec80 at 0x45ec80
    // Constructor from a CDatagram holding a type-0x7a record. The packet is deleted only when readServerEntryTexts
    // succeeds (the early-out keeps it).
    /** Constructor (CGameServerEntry). */
    initGameServerEntry(packet: CDatagram): this {
        this.initRefItem(0);                 // CRefItem tag 0
        setClass(this, CGameServerEntry);
        let hostEnt: HostEnt | 0 = 0;                // gethostbyname result; read only on the path that sets it
        this.lastParseOk = 1;
        this.nameText = "No name given";
        this.commentText = "Have fun!";
        const texts = packet.readServerEntryTexts();
        this.isValid = texts !== null ? 1 : 0;
        if (texts === null) {
            return this;
        }
        this.nameText = texts.name;
        this.commentText = texts.comment;
        this.entryNumber = int16(texts.number);
        // readServerEntryHost cannot fail here: it makes the checks readServerEntryTexts already passed.
        const hostPort = packet.readServerEntryHost()!;
        this.isValid = 1;
        if ((packet as CDatagram | 0) !== 0) {
            packet.destroy(1);
        }
        const host = hostPort.hostName;
        let firstChar = csbyte(host, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            hostEnt = gethostbyname(host) as HostEnt | 0;
            if (hostEnt === 0) {
                this.isValid = 0;
                return this;
            }
        }
        this.address.sinFamily = 2;
        firstChar = csbyte(host, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            // memmove(&address.sin_addr, h_addr_list[0], h_length)
            // UNVERIFIED: no HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a struct
            // with h_length (int16) and h_addr_list (JS Array of byte buffers).
            // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
            // memmove's struct<->bytes rule.
            memmove(fieldPtr(this.address, 4), (hostEnt as HostEnt).h_addr_list[0], int16((hostEnt as HostEnt).h_length));
        } else {
            this.address.sinAddr = inet_addr(host) >>> 0;
        }
        // htons; reads the low word
        this.address.sinPort = htons(hostPort.port) & 0xffff;
        this.selectedFlag = 0;
        return this;
    }

    // Original: sub_436d30 at 0x436d30
    /** Returns the entry's name (default "No name given"). */
    getEntryName() {
        return this.nameText;
    }

    // Original: sub_436d50 at 0x436d50
    /** Returns the int16 value from the type-0x7a record stored at +0xac (shown as %ld). */
    getEntryNumber() {
        return this.entryNumber;
    }

    // Original: sub_436d70 at 0x436d70
    // Returns the char[0x50] array itself.
    /** Returns the entry's comment text buffer at +0x59 (default "Have fun!"). */
    getEntryComment() {
        return this.commentText;
    }

    // Original: sub_436d10 at 0x436d10
    /** Returns the selected flag (+0xb4) of a server address-book entry. */
    isSelected() {
        return this.selectedFlag;
    }

    // Original: sub_436f20 at 0x436f20
    // Returns the embedded struct object itself (callers copy its 0x10 bytes or compare sin_addr).
    /** Returns the embedded SOCKADDR_IN of a server address-book entry. */
    getSockAddr() {
        return this.address;
    }

    // Original: sub_436f40 at 0x436f40
    /** Sets the selected flag (+0xb4) of a server address-book entry. */
    setSelected(selected: number) {
        this.selectedFlag = selected | 0;
        return selected;
    }

    // Original: sub_45edb6 at 0x45edb6
    // Server-entry method. The packet is a record of type 0x7b and is not deleted here.
    /** Returns 1 if the packet's host/port resolves to this host record's socket address. */
    isPacketFromHostAddress(packet: CDatagram) {
        // UNVERIFIED: in the original the host and port are uninitialised locals when readListRemoveKey fails; ""
        // and 0 here.
        const addr = new SockAddrIn();
        let hostEnt: HostEnt | 0 = 0;                // gethostbyname result; read only on the path that sets it
        const hostKey = packet.readListRemoveKey() ?? { hostName: "", port: 0 };
        const host = hostKey.hostName;
        let firstChar = csbyte(host, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            hostEnt = gethostbyname(host) as HostEnt | 0;
            if (hostEnt === 0) {
                return 0;
            }
        }
        addr.sinFamily = 2;
        firstChar = csbyte(host, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            // copy h_addr_list[0] into sin_addr
            // UNVERIFIED: no HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a struct
            // with h_length (int16) and h_addr_list (JS Array of byte buffers).
            // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
            // memmove's struct<->bytes rule.
            memmove(fieldPtr(addr, 4), (hostEnt as HostEnt).h_addr_list[0], int16((hostEnt as HostEnt).h_length));
        } else {
            addr.sinAddr = inet_addr(host) >>> 0;
        }

        // htons
        const netPort = htons(hostKey.port);
        addr.sinPort = netPort & 0xffff;
        if ((this.address.sinAddr >>> 0) !== (addr.sinAddr >>> 0)) {
            return 0;
        }

        if ((this.address.sinPort & 0xffff) !== (netPort & 0xffff)) {
            return 0;
        }
        return 1;
    }

    // Original: sub_45ee60 at 0x45ee60
    // updates the entry from a 0x7a packet if the packet's host/port matches the entry's
    // address. Returns 0 when the host lookup fails or the address does not match (packet kept), else lastParseOk
    // after deleting the packet.
    /** If the packet comes from this host's address, re-parses host info, deletes packet. */
    refreshHostFromPacket(packet: CDatagram) {
      // UNVERIFIED: in the original the port and host are uninitialised locals when readServerEntryHost fails; 0 and
      // "" here.
      const addr = new SockAddrIn();
      let hostEnt: HostEnt | 0 = 0;                                // gethostbyname result; read only on the path that sets it
      const hostPort = packet.readServerEntryHost() ?? { port: 0, hostName: "" };
      const host = hostPort.hostName;
      let firstChar = csbyte(host, 0);
      if (firstChar < 0x30 || firstChar > 0x39) {
        hostEnt = gethostbyname(host) as HostEnt | 0;
        if (hostEnt === 0) {
          return 0;
        }
      }
      addr.sinFamily = 2;
      firstChar = csbyte(host, 0);
      if (firstChar < 0x30 || firstChar > 0x39) {
        // copy h_addr_list[0] into sin_addr
        // UNVERIFIED: no HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a struct
        // with h_length (int16) and h_addr_list (JS Array of byte buffers).
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
        // memmove's struct<->bytes rule.
        memmove(fieldPtr(addr, 4), (hostEnt as HostEnt).h_addr_list[0], int16((hostEnt as HostEnt).h_length));
      } else {
        addr.sinAddr = inet_addr(host) >>> 0;
      }
      // htons
      const netPort = htons(hostPort.port);
      addr.sinPort = netPort & 0xffff;
      if ((this.address.sinAddr >>> 0) !== (addr.sinAddr >>> 0)) {
        return 0;
      }
      if ((this.address.sinPort & 0xffff) !== (netPort & 0xffff)) {
        return 0;
      }
      // the fields are CGameServerEntry's
      const texts = packet.readServerEntryTexts();
      this.lastParseOk = texts !== null ? 1 : 0;
      if (texts !== null) {
        this.nameText = texts.name;
        this.commentText = texts.comment;
        this.entryNumber = int16(texts.number);
      }
      if ((packet as CDatagram | 0) !== 0) {
        packet.destroy(1);
      }
      return this.lastParseOk;
    }
}
