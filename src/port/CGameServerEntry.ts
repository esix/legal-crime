// A game server in the network address book, built from a type-0x7a record; a CRefItem with tag 0.
// `address` is an embedded SOCKADDR_IN (field_0x2 = sin_port, field_0x4 = sin_addr).
// WSOCK32 ordinals used: #52 gethostbyname, #10 inet_addr, #9 htons.
// Original: vtable 0x48e48c, size 0xcc.
// <imports>
import { csbyte, fieldPtr, int16, localRef, ref } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.js";
// </imports>

// vtable 0x48e48c
export class CGameServerEntry extends CRefItem {
    declare commentText: string;
    declare nameText: string;
    // Original: sub_45f290 at 0x45f290
    // Deleting destructor.
    destroy(flags: any) {
            setClass(this, CGameServerEntry);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45ec80 at 0x45ec80
    // Constructor from a CDatagram holding a type-0x7a record. The packet is deleted only when readMsg7aTexts
    // succeeds (the early-out keeps it).
    /** Constructor (CGameServerEntry). */
    initGameServerEntry(packet: any): any {
        this.initRefItem(0);                 // CRefItem tag 0
        setClass(this, CGameServerEntry);
        const portRef = localRef(0);         // int16 port, out-param
        // The host name (char[0x14] in the original). Uninitialised in the original, but always set before it is
        // read: readMsg7aHostPort fails only on the checks readMsg7aTexts already passed.
        const hostRef = localRef("");
        let hostEnt: any = 0;                        // gethostbyname result; read only on the path that sets it
        this.flagB0 = 1;
        this.nameText = "No name given";
        this.commentText = "Have fun!";
        const readOk = packet.readMsg7aTexts(ref(this, 'nameText'), portRef, ref(this, 'commentText'));
        this.isValid = readOk | 0;
        if (readOk === 0) {
            return this;
        }
        this.entryNumber = int16(portRef.get());
        const eax2 = packet.readMsg7aHostPort(portRef, hostRef);
        this.isValid = eax2 | 0;
        if (packet !== 0) {
            packet.destroy(1);
        }
        const host = hostRef.get();
        let firstChar = csbyte(host, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            hostEnt = Ordinal_WSOCK32_52(host);
            if (hostEnt === 0) {
                this.isValid = 0;
                return this;
            }
        }
        this.address.field_0x0 = 2;
        firstChar = csbyte(host, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            // memmove(&address.sin_addr, h_addr_list[0], h_length)
            // UNVERIFIED: no HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a struct
            // with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
            // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
            // memmove's struct<->bytes rule.
            memmove(fieldPtr(this.address, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
        } else {
            this.address.field_0x4 = Ordinal_WSOCK32_10(host) >>> 0;
        }
        // htons; reads the low word
        this.address.field_0x2 = Ordinal_WSOCK32_9(portRef.get()) & 0xffff;
        this.unknownB4 = 0;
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
        return this.unknownB4;
    }

    // Original: sub_436f20 at 0x436f20
    // Returns the embedded struct object itself (callers copy its 0x10 bytes or compare sin_addr).
    /** Returns the embedded SOCKADDR_IN of a server address-book entry. */
    getSockAddr() {
        return this.address;
    }

    // Original: sub_436f40 at 0x436f40
    /** Sets the selected flag (+0xb4) of a server address-book entry. */
    setSelected(selected: any) {
        this.unknownB4 = selected | 0;
        return selected;
    }
}
