// A lobby chat server, built from a LIST_RECORD record; a CRefItem with tag 0. Not a "game server"
// (CCUDPGameServerComm): the start-net screen talks to `address` (an embedded SOCKADDR_IN) with the port
// NET_PORT.LOBBY.
// Original: vtable 0x48e48c, size 0xcc.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { htons } from "../runtime/win32.ts";
import { CRefItem, setClass, SockAddrIn } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { resolveHostInto } from "./sockets.ts";
import type { CDatagram } from "./classes.ts";
// </imports>

// vtable 0x48e48c
export class CGameServerEntry extends CRefItem {
    nameText = "";                // +0x08 int8[38]
    commentText = "";             // +0x59 int8[80]
    entryNumber = 0;              // +0xac
    lastParseOk = 0;              // +0xb0 1 when the last LIST_RECORD read into the entry parsed
    selectedFlag = 0;             // +0xb4
    isValid = 0;                  // +0xb8
    address = new SockAddrIn();   // +0xbc SOCKADDR_IN
    // Original: sub_45ec80 at 0x45ec80
    /**
     * Constructor (CGameServerEntry).
     *
     * From a CDatagram holding a LIST_RECORD record. The packet is deleted only when readServerEntryTexts succeeds (the
     * early-out keeps it).
     */
    initGameServerEntry(packet: CDatagram): this {
        this.initRefItem(0);                 // CRefItem tag 0
        setClass(this, CGameServerEntry);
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
        packet.destroy(1);
        const host = hostPort.hostName;
        if (!resolveHostInto(this.address, host)) {
            this.isValid = 0;
            return this;
        }
        // htons; reads the low word
        this.address.sinPort = htons(hostPort.port) & 0xffff;
        this.selectedFlag = 0;
        return this;
    }

    // Original: sub_45f290 at 0x45f290
    /** Deleting destructor (CGameServerEntry). */
    destroy(flags: number) {
        setClass(this, CGameServerEntry);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_436d30 at 0x436d30
    /** Returns the entry's name (default "No name given"). */
    getEntryName() {
        return this.nameText;
    }

    // Original: sub_436d50 at 0x436d50
    /** Returns the int16 value from the LIST_RECORD record (shown as %ld). */
    getEntryNumber() {
        return this.entryNumber;
    }

    // Original: sub_436d70 at 0x436d70
    /**
     * Returns the entry's comment text buffer (default "Have fun!").
     *
     * Returns the char[0x50] array itself.
     */
    getEntryComment() {
        return this.commentText;
    }

    // Original: sub_436d10 at 0x436d10
    /** Returns the selected flag of a server address-book entry. */
    isSelected() {
        return this.selectedFlag;
    }

    // Original: sub_436f20 at 0x436f20
    /**
     * Returns the embedded SOCKADDR_IN of a server address-book entry.
     *
     * The object itself (callers copy its 0x10 bytes or compare sin_addr).
     */
    getSockAddr() {
        return this.address;
    }

    // Original: sub_436f40 at 0x436f40
    /** Sets the selected flag of a server address-book entry. */
    setSelected(selected: number) {
        this.selectedFlag = selected | 0;
    }

    // Original: sub_45edb6 at 0x45edb6
    /**
     * Returns 1 if the packet's host/port resolves to this host record's socket address.
     *
     * The packet is a LIST_REMOVE record and is not deleted here.
     */
    isPacketFromHostAddress(packet: CDatagram): 0 | 1 {
        // Original bug: in the original the host and port are uninitialised locals when readListRemoveKey fails; ""
        // and 0 here.
        const addr = new SockAddrIn();
        const hostKey = packet.readListRemoveKey() ?? { hostName: "", port: 0 };
        return this.resolvesToOwnAddress(addr, hostKey.hostName, hostKey.port);
    }

    /**
     * Returns 1 if host:port resolves to this entry's address, else 0.
     *
     * Resolves host into addr (with htons(port)) and compares the address and the port with this entry's address.
     *
     * Split from: CGameServerEntry.isPacketFromHostAddress (sub_45edb6) and refreshHostFromPacket (sub_45ee60), which
     * each write the check inline.
     */
    private resolvesToOwnAddress(addr: SockAddrIn, host: string, port: number): 0 | 1 {
        if (!resolveHostInto(addr, host)) {
            return 0;
        }
        // htons
        const netPort = htons(port);
        addr.sinPort = netPort & 0xffff;
        if ((this.address.sinAddr >>> 0) !== (addr.sinAddr >>> 0)) {
            return 0;
        }
        if (this.address.sinPort !== netPort) {
            return 0;
        }
        return 1;
    }

    // Original: sub_45ee60 at 0x45ee60
    /**
     * If the packet comes from this host's address, re-parses host info, deletes packet.
     *
     * updates the entry from a LIST_RECORD packet if the packet's host/port matches the entry's
     * address. Returns 0 when the host lookup fails or the address does not match (packet kept), else lastParseOk
     * after deleting the packet.
     */
    refreshHostFromPacket(packet: CDatagram) {
        // Original bug: in the original the port and host are uninitialised locals when readServerEntryHost fails; 0 and
        // "" here.
        const addr = new SockAddrIn();
        const hostPort = packet.readServerEntryHost() ?? { port: 0, hostName: "" };
        if (!this.resolvesToOwnAddress(addr, hostPort.hostName, hostPort.port)) {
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
        packet.destroy(1);
        return this.lastParseOk;
    }
}
