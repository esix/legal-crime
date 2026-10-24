// A game server in the network address book, built from a type-0x7a record; a CRefItem with tag 0.
// `address` is an embedded SOCKADDR_IN (field_0x2 = sin_port, field_0x4 = sin_addr).
// WSOCK32 ordinals used: #52 gethostbyname, #10 inet_addr, #9 htons.
// Original: vtable 0x48e48c, size 0xcc.
// <imports>
import { csbyte, fieldPtr, int16, localRef } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove, strcpy } from "./crt.js";
// </imports>

// vtable 0x48e48c
export class CGameServerEntry extends CRefItem {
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
        // Host string buffer (0x14 bytes). Uninitialised in the original, but always written before it is read:
        // readMsg7aHostPort fails (and writes nothing) only on the same checks readMsg7aTexts already passed on the
        // unchanged buffer; on success it copies 0x10 bytes and NUL-terminates at [0xf], so bytes 0x10..0x13 are
        // never reached.
        const hostBuf = new Int8Array(0x14);
        let hostEnt: any = 0;                        // gethostbyname result; read only on the path that sets it
        this.flagB0 = 1;
        // "No name given"
        const nameBuf = this.nameText;
        strcpy(nameBuf, "No name given");
        const commentBuf = this.commentText;
        strcpy(commentBuf, "Have fun!");
        const readOk = packet.readMsg7aTexts(nameBuf, portRef, commentBuf);
        this.isValid = readOk | 0;
        if (readOk === 0) {
            return this;
        }
        this.entryNumber = int16(portRef.get());
        const eax2 = packet.readMsg7aHostPort(portRef, hostBuf);
        this.isValid = eax2 | 0;
        if (packet !== 0) {
            packet.destroy(1);
        }
        let firstChar = csbyte(hostBuf, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            hostEnt = Ordinal_WSOCK32_52(hostBuf);
            if (hostEnt === 0) {
                this.isValid = 0;
                return this;
            }
        }
        this.address.field_0x0 = 2;
        firstChar = csbyte(hostBuf, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            // memmove(&address.sin_addr, h_addr_list[0], h_length)
            // UNVERIFIED: no HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a struct
            // with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
            // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
            // memmove's struct<->bytes rule.
            memmove(fieldPtr(this.address, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
        } else {
            this.address.field_0x4 = Ordinal_WSOCK32_10(hostBuf) >>> 0;
        }
        // htons; reads the low word
        this.address.field_0x2 = Ordinal_WSOCK32_9(portRef.get()) & 0xffff;
        this.unknownB4 = 0;
        return this;
    }

    // Original: sub_436d30 at 0x436d30
    // Returns the char[0x26] array itself.
    /** Returns the entry's name text buffer at +0x8 (default "No name given"). */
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
