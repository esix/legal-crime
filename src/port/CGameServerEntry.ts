// CGameServerEntry — vtable 0x48e48c, size 0xcc (docs/specs/structs/Network.md §CGameServerEntry).
// Base CRefItem (tag 0). nameText (+0x8) = char[0x26] (Int8Array), commentText (+0x59) = char[0x50] (Int8Array), int32 +0xac/+0xb0/
// +0xb4/+0xb8, address (+0xbc) = embedded SOCKADDR_IN: +0xbe = address (+0xbc).field_0x2 (sin_port),
// +0xc0 = address (+0xbc).tag (+0x4) (sin_addr).
// sub_436d30 / sub_436d50 / sub_436d70 are shared accessors (Network.md open question 6): typed callers pass a
// CGameServerEntry (0x45f00d.., in sub_45efb3); the untyped callers in sub_434720 are ported against the same layout.
// WSOCK32 imports are called by their import names (crt-library.md import table): thunk 0x472c68 = #52 gethostbyname,
// 0x472c50 = #10 inet_addr, 0x472c6e = #9 htons.
// <imports>
import { csbyte, fieldPtr, int16, localRef } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove, strcpy } from "./crt.js";
// </imports>

// vtable 0x48e48c
export class CGameServerEntry extends CRefItem {
    // Original: sub_45f290 at 0x45f290
    // Deleting dtor (vtable 0x48e48c slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any) {
            setClass(this, CGameServerEntry);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45ec80 at 0x45ec80
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CDatagram* (record type 0x7a). The buffer is
    // deleted only when sub_43f833 succeeds (the early-out at 0x45ecf2 keeps it).
    /** Constructor (CGameServerEntry). */
    initGameServerEntry(packet: any): any {
        this.initRefItem(0);                 // CRefItem tag 0
        setClass(this, CGameServerEntry);
        const portRef = localRef(0);         // int16 port, out-param
        // [ebp-0x20..-0xd]: host string buffer (0x14 bytes, frame layout; next slot is [ebp-0xc])
        // Uninitialised stack in the original, but always written before it is read: sub_43f8b0 fails (and writes
        // nothing) only if +0x108 < 0x4a, type != 0x7a or ntohs(+0xe) != 1 (0x43f8b6..0x43f8d9), exactly the checks
        // sub_43f833 already passed (0x43f839..0x43f85c) on the same unchanged buffer to reach 0x45ed02; on success it
        // copies 0x10 bytes and NUL-terminates at [0xf] (0x43f8e0..0x43f8f1), so bytes 0x10..0x13 are never reached.
        const hostBuf = new Int8Array(0x14);
        let hostEnt: any = 0;                        // edi: HOSTENT* (gethostbyname result); read only on the path that sets it
        this.flagB0 = 1;
        // "No name given"
        const nameBuf = this.nameText;
        strcpy(nameBuf, 0x48e47e);
        const commentBuf = this.commentText;
        strcpy(commentBuf, 0x48e474);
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
            // (h_addr_list[0]); lea ecx, [esi+0xc0]; push ecx; call sub_469380 (memmove); add esp, 0xc
            // UNVERIFIED: no W32_HOSTENT layout exists; as in free_433b20.js the gethostbyname host shim's HOSTENT is
            // assumed to be a struct with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
            // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
            // sub_469380 struct<->bytes rule.
            memmove(fieldPtr(this.address, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
        } else {
            this.address.field_0x4 = Ordinal_WSOCK32_10(hostBuf) >>> 0;
        }
        // htons; reads the low word
        // (the upper word of the pushed dword, [ebp-0x22], is never written: stack garbage, not read by htons)
        this.address.field_0x2 = Ordinal_WSOCK32_9(portRef.get()) & 0xffff;
        this.unknownB4 = 0;
        return this;
    }

    // Original: sub_436d30 at 0x436d30
    // Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0x8 (the char[0x26] array itself, §12b).
    /** Returns the entry's name text buffer at +0x8 (default "No name given"). */
    getEntryName() {
        return this.nameText;
    }

    // Original: sub_436d50 at 0x436d50
    // Getter. __thiscall (ecx = this), plain `ret`. Returns the int32 at +0xac.
    /** Returns the int16 value from the type-0x7a record stored at +0xac (shown as %ld). */
    getEntryNumber() {
        return this.entryNumber;
    }

    // Original: sub_436d70 at 0x436d70
    // Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0x59 (the char[0x50] array itself, §12b).
    /** Returns the entry's comment text buffer at +0x59 (default "Have fun!"). */
    getEntryComment() {
        return this.commentText;
    }

    // Original: sub_436d10 at 0x436d10
    // Returns the dword at +0xb4 (CGameServerEntry field_0xb4 for the list items read by sub_45f0b6 @0x43693e).
    /** Returns the selected flag (+0xb4) of a server address-book entry. */
    isSelected() {
        return this.unknownB4;
    }

    // Original: sub_436f20 at 0x436f20
    // Returns this+0xbc: the embedded SOCKADDR_IN of CGameServerEntry (caller 0x436980 copies 0x10 bytes from it;
    // 0x4350bf compares its +4 sin_addr). A pointer to an embedded struct is the nested object.
    /** Returns the embedded SOCKADDR_IN of a server address-book entry. */
    getSockAddr() {
        return this.address;
    }

    // Original: sub_436f40 at 0x436f40
    // __thiscall, ret 4: stores s0 to the dword at +0xb4 (CGameServerEntry field_0xb4).
    /** Sets the selected flag (+0xb4) of a server address-book entry. */
    setSelected(selected: any) {
        this.unknownB4 = selected | 0;
        return selected;
    }
}
