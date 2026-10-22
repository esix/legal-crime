// CRefItem — vtable 0x477800, size 8 (docs/specs/structs/WorldScheduler.md §K; _layouts.json "CRefItem").
// Fields: vtable (+0x0), tag (+0x4) int16 tag, refCount (+0x6) int16 reference count.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { csbyte, fieldPtr, i16, lo16s, localRef, ref } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CBuffer256, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { copyPacketPeerAddress } from "./free_41bf1c.js";
// </imports>

// vtable 0x477800
export class CRefItem {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_417590 at 0x417590
    // Vtable slot +0x4 shared by 26 vtables (WorldScheduler.md §K). Reads no register and no stack slot
    // (plain ret). As a vtable-slot target it still takes ecx first (_conventions.md §7a Q1; _abi.json
    // vslot_ecx_added); virtual callers pass the object, which is ignored.
    /** Return the key used for ordered list insertion (always 0) */
    getSortKey(): any {
        return 0;
    }

    // Original: sub_417730 at 0x417730
    // CRefItem deleting dtor (vtable 0x477800 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Scalar deleting destructor; frees memory when flags bit 0 set */
    destroy(flags: any): any {
            this.destructRefItem();
            if ((flags & 0x1) !== 0) {
                // add esp, 4.
                // ecx is still this here: sub_417710 does not modify ecx (it only spills it to [ebp-4]).
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_417710 at 0x417710
    // CRefItem dtor. __thiscall (ecx = this), no stack slots (plain ret).
    /** Non-deleting destructor: resets vtable to CRefItem and clears the tag. */
    destructRefItem(): any {
        setClass(this, CRefItem);
        this.tag = 0;
        return this;
    }

    // Original: sub_41f7a0 at 0x41f7a0
    // AddRef. __thiscall (ecx = this), no stack slots (plain ret).
    /** Increments the reference count (+0x6). */
    addRef(): any {
        this.refCount = ((this.refCount + 1) << 16) >> 16;
        return this;
    }

    // Original: sub_41f7f0 at 0x41f7f0
    // Release. __thiscall (ecx = this), no stack slots (plain ret). Nothing frees the object at 0.
    /** Decrements the reference count (+0x6) without freeing. */
    release(): any {
        this.refCount = ((this.refCount - 1) << 16) >> 16;
        return this;
    }

    // Original: sub_4176c0 at 0x4176c0
    // CRefItem ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = tag (callee reads only the low word).
    /** Constructor (CRefItem). */
    initRefItem(tagValue: any): any {
        setClass(this, CRefItem);
        this.tag = lo16s(tagValue);
        this.refCount = 0;
        return this;
    }

    // Original: sub_436ea0 at 0x436ea0
    // Returns the word at +0x24 (CRefItem_48d620 field_0x24; only caller 0x43589f, followed by cwde).
    /** Returns the 16-bit max player count (+0x24) of this game-session record. */
    getSessionMaxPlayers(): any {
        // Only ax is written: the upper 16 bits of eax are the high half of the `this` pointer.
        // UNVERIFIED: upper 16 bits of eax not representable; the only caller (0x4358a4: cwde) uses ax alone.
        return this.field_0x24;
    }

    // Original: sub_436ec0 at 0x436ec0
    // Returns the word at +0x22 (CRefItem_48d620 field_0x22; only caller 0x4358a8, followed by cwde).
    /** Returns the 16-bit current player count (+0x22) of this game-session record. */
    getSessionPlayerCount(): any {
        // Only ax is written: the upper 16 bits of eax are the high half of the `this` pointer.
        // UNVERIFIED: upper 16 bits of eax not representable; the only caller (0x4358ad: cwde) uses ax alone.
        return this.field_0x22;
    }

    // Original: sub_436f60 at 0x436f60
    // __thiscall, ret 4: stores s0 to the dword at +0xf0 (CRefItem_48d620 field_0xf0).
    /** Sets the chosen-session flag (+0xf0) of this game-session record; returns it. */
    setSessionChosen(chosen: any): any {
        this.field_0xf0 = chosen | 0;
        return chosen;
    }

    // Original: sub_43c770 at 0x43c770
    // __thiscall (ecx = this), plain ret. Returns dword +0x10c (both words).
    /** Returns the packed map location (+0x10c) stored with a message-log entry. */
    getMessageLocation(): any {
        return this.field_0x10c;
    }

    // Original: sub_43dff1 at 0x43dff1
    // __thiscall (ecx = CRefItem_48d620 this), 1 stack slot (ret 4): s0 = received packet (CBuffer256).
    // If the packet matches this item (sub_43e670), re-parse it into this item's fields (sub_43fc66), delete the
    // packet and return 1; otherwise return 0.
    /** If the packet matches this session, re-parses its fields from it, deletes it, returns 1. */
    refreshSessionFromPacket(packet: any): any {
      // int16 field; sub_43e670 reads this slot as a word (movsx word [ebp+0x10]
      // @0x43e6e4), so it is a narrow read.
      const hostName = this.field_0x108;          // &this->field_0x108 (char[0x10], pointer to offset 0 = the array)
      const matched = packet.matchesGameHostKey(this.field_0x8, hostName, this.field_0x118);
      if (matched === 0) {
        return 0;
      }
      // [ebp-4] (= &+0x108), &+0xc, &+0x8; mov ecx, esi; call sub_43fc66 (ret 0x34). Result ignored.
      packet.readMsg7aGameRecord(ref(this, 'field_0x8'),                // s0, int32 out
        ref(this, 'field_0xc'),                // s1, int16 out
        hostName,                                // s2, char[0x10] at +0x108
        ref(this, 'field_0x118'),              // s3, int16 out
        this.field_0x26,
        this.field_0xe,
        ref(this, 'field_0x22'),               // s6, int16 out
        ref(this, 'field_0x24'),               // s7, int16 out
        this.field_0x58,
        ref(this, 'field_0x62'),               // s9, int16 out
        this.field_0x4e,
        this.field_0x8c,
        this.field_0x64);
      if (packet !== 0) {
        packet.destroy(0x1);
      }
      return 0x1;
    }

    // Original: sub_43e080 at 0x43e080
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = destination object (ecx of sub_43e670).
    // Returns 1 if sub_43e670(s0, +0x8, &+0x108, +0x118) is nonzero, else 0.
    /** Returns 1 if the packet's session id, host name and port match this game-session record. */
    matchesSessionPacket(packet: any): any {
      // s2; dword push of the int16 field, callee uses the low 16 bits
      const matched = packet.matchesGameHostKey(this.field_0x8, this.field_0x108, this.field_0x118);
      // inc eax -> (eax !== 0) ? 1 : 0
      return matched !== 0 ? 1 : 0;
    }

    // Original: sub_45c2a0 at 0x45c2a0
    // __thiscall (ecx = this), plain ret. Returns +0x8.
    /** Returns the player object (+0x8) represented by this alliance-window icon. */
    getAllianceIconPlayer(): any {
      return this.field_0x8;
    }

    // Original: sub_45dd30 at 0x45dd30
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x8.
    /** Returns the player object (+0x8) of this dragged message-send recipient icon. */
    getDraggedRecipientPlayer(): any {
        return this.field_0x8;
    }

    // Original: sub_45edb6 at 0x45edb6
    // __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256* (record type 0x7b; not deleted here).
    // Returns 1 when the buffer's host/port resolves to this item's SOCKADDR_IN address and port, else 0.
    /** Returns 1 if the packet's host/port resolves to this host record's socket address. */
    isPacketFromHostAddress(packet: any): any {
        // UNVERIFIED: [ebp-0x1c], [ebp-0x18] and [ebp-0x14..-0x1] are uninitialised stack until sub_43fde0 writes them
        // (nothing is written when it fails); they start as 0 here.
        const keyRef = localRef(0);         // [ebp-0x1c] int32 (out-param s0 of sub_43fde0, never read here)
        const portRef = localRef(0);         // [ebp-0x18] int16 port (out-param s2 of sub_43fde0)
        const hostBuf = new Int8Array(0x14); // [ebp-0x14..-0x1] host string buffer (frame layout)
        const addr = zeroInit({}, 'SOCKADDR_IN'); // [ebp-0x2c..-0x1d] SOCKADDR_IN
        let hostEnt: any = 0;                        // ebx: HOSTENT* (gethostbyname result); read only on the path that sets it
        packet.readMsg7bHostKey(keyRef, hostBuf, portRef);
        let firstChar: any = csbyte(hostBuf, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            hostEnt = Ordinal_WSOCK32_52(hostBuf);
            if (hostEnt === 0) {
                return 0;
            }
        }
        addr.field_0x0 = 0x2;
        firstChar = csbyte(hostBuf, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            // (h_addr_list[0]); lea eax, [ebp-0x28]; push eax; call sub_469380 (memmove); add esp, 0xc
            // UNVERIFIED: no W32_HOSTENT layout exists; as in free_433b20.js the gethostbyname host shim's HOSTENT is
            // assumed to be a struct with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
            // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
            // sub_469380 struct<->bytes rule.
            memmove(fieldPtr(addr, 0x4), hostEnt.field_0xc[0], i16(hostEnt.field_0xa));
        } else {
            addr.field_0x4 = Ordinal_WSOCK32_10(hostBuf) >>> 0;
        }

        // htons; reads the low word
        const netPort = Ordinal_WSOCK32_9(portRef.get());
        addr.field_0x2 = netPort & 0xffff;
        if ((this.field_0xbc.field_0x4 >>> 0) !== (addr.field_0x4 >>> 0)) {
            return 0;
        }

        if ((this.field_0xbc.field_0x2 & 0xffff) !== (netPort & 0xffff)) {
            return 0;
        }
        return 1;
    }

    // Original: sub_45ee60 at 0x45ee60
    // Update a CRefItem_48e48c from a 0x7a packet if the packet's host/port matches the item's SOCKADDR_IN.
    // __thiscall (ecx = CRefItem_48e48c), 1 stack slot (ret 0x4): s0 = packet (CBuffer256).
    // Returns 0 when the host lookup fails or the address does not match (packet kept), else +0xb0 after
    // deleting the packet.
    /** If the packet comes from this host's address, re-parses host info, deletes packet. */
    refreshHostFromPacket(packet: any): any {
      // UNVERIFIED: [ebp-0x18] and [ebp-0x14..-0x1] are uninitialised stack slots until sub_43f8b0 writes them (it
      // writes nothing when it fails); they start as 0 here.
      const portRef = localRef(0);                         // [ebp-0x18] int16 port (out-param of sub_43f8b0 / sub_43f833)
      const hostBuf = new Int8Array(0x14);                 // [ebp-0x14..-0x1] host string buffer (frame layout)
      const addr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x28..-0x19] SOCKADDR_IN
      let hostEnt: any = 0;                                        // edi: HOSTENT* (gethostbyname result); read only on the path that sets it
      packet.readMsg7aHostPort(portRef, hostBuf);
      let firstChar: any = csbyte(hostBuf, 0);
      if (firstChar < 0x30 || firstChar > 0x39) {
        hostEnt = Ordinal_WSOCK32_52(hostBuf);
        if (hostEnt === 0) {
          return 0;
        }
      }
      addr.field_0x0 = 0x2;
      firstChar = csbyte(hostBuf, 0);
      if (firstChar < 0x30 || firstChar > 0x39) {
        // (h_addr_list[0]); lea ecx, [ebp-0x24]; push ecx; call sub_469380 (memmove); add esp, 0xc
        // UNVERIFIED: no W32_HOSTENT layout exists; as in free_433b20.js the gethostbyname host shim's HOSTENT is assumed
        // to be a struct with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
        // sub_469380 struct<->bytes rule.
        memmove(fieldPtr(addr, 0x4), hostEnt.field_0xc[0], i16(hostEnt.field_0xa));
      } else {
        addr.field_0x4 = Ordinal_WSOCK32_10(hostBuf) >>> 0;
      }
      // htons; reads the low word
      const netPort = Ordinal_WSOCK32_9(portRef.get());
      addr.field_0x2 = netPort & 0xffff;
      if ((this.field_0xbc.field_0x4 >>> 0) !== (addr.field_0x4 >>> 0)) {
        return 0;
      }
      if ((this.field_0xbc.field_0x2 & 0xffff) !== (netPort & 0xffff)) {
        return 0;
      }
      const r = packet.readMsg7aTexts(this.field_0x8, portRef, this.field_0x59);
      this.field_0xb0 = r | 0;
      if (r !== 0) {
        this.field_0xac = i16(portRef.get());
      }
      if (packet !== 0) {
        packet.destroy(0x1);
      }
      return this.field_0xb0;
    }

    // Original: sub_461085 at 0x461085
    // __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256 packet. Reads a dword from the packet at +0xc and
    // from s0 with sub_43fe40 (record types 0x78..0x7f); returns 1 if the second read succeeded and both dwords are
    // equal, else 0.
    /** Returns 1 if the packet carries the same sequence dword as this pending packet. */
    matchesPendingPacketSequence(packet: any): any {
        // [ebp-0x8] would be stack garbage only if the first sub_43fe40 failed, which cannot happen: +0xc is set only by
        // the ctor (0x46104f) from sub_4611f3 (0x46122c), whose six callers pass packets just built by sub_43f386 (type
        // 0x78, length 0x32; 0x419b6c), sub_43f328 (type 0x7b, length 0x22; 0x419dc9, 0x41e1d6), sub_43ee63 (type 0x7d,
        // length strlen + 0xa5; 0x42665f) and sub_43efd4 (type 0x79, length 8; 0x441e91, 0x461453): all length >= 6 and
        // type 0x78..0x7f, which is what sub_43fe40 checks (0x43fe46..0x43fe65). The 0 is never observed.
        const pendingSeq = localRef(0);
        // [ebp-0x4]: only compared after the second sub_43fe40 returned nonzero (it is then written)
        const packetSeq = localRef(0);
        this.field_0xc.readMsg78to7fDword(pendingSeq);
        if (packet.readMsg78to7fDword(packetSeq) !== 0) {
            if (pendingSeq.get() === packetSeq.get()) {
                return 0x1;
            }
        }
        return 0;
    }

    // Original: sub_4610c8 at 0x4610c8
    // __fastcall (ecx = CRefItem_48e7f4 pending-packet record: +0x8 last send tick, +0xc packet,
    // +0x10 send count). Resends the packet when >2000 ms have passed: builds a CBuffer256 copy and
    // submits it to the app's communication object (sub_419160). Plain ret.
    /** Resends a copy of the pending packet if over 2000 ms passed; bumps the send count. */
    resendPendingPacketIfDue(): any {
        let rc: any = G.data_477994.getListCommunication();
        const commList = rc;
        if (commList === 0) {
            return rc;
        }
        rc = readTickCount();
        const lim = (this.field_0x8 + 0x7d0) | 0;
        if ((rc | 0) <= lim) {
            return rc;
        }
        let outMsg: any = new CBuffer256();
        rc = outMsg;
        rc = outMsg.initBuffer256();
        outMsg = rc;
        if (outMsg === 0) {
            return rc;
        }
        // var_4 = &esi->field_0xc, only dereferenced
        const a = this.field_0xc.getPayloadLength();
        const b = this.field_0xc.getPayloadBytes();
        outMsg.loadRawPayload(b, a);
        const peerAddr = new Int8Array(0x10);                 // [ebp-0x14..ebp-0x5]: 16-byte stack buffer (memcpy'd by sub_41f0b0 from the packet's +0x10c)
        copyPacketPeerAddress(this.field_0xc, peerAddr);
        outMsg.setPeerAddress(peerAddr);
        rc = commList.queueOutgoingMessage(outMsg);
        if (rc === 0) {
            if (outMsg !== 0) {
                rc = outMsg.destroy(1);
            }
            return rc;                                     // 0x46116b -> 0x461178..0x46117e: ret
        }
        rc = readTickCount();
        this.field_0x8 = rc | 0;
        this.field_0x10 = (this.field_0x10 + 1) | 0;
        return rc;
    }

    // Original: sub_4614f0 at 0x4614f0
    // __fastcall getter: CRefItem_48e7f4 +0x10 (send count; caller sub_461350 0x46149c compares with 5).
    /** Returns how many times this pending packet has been resent (+0x10). */
    getPendingResendCount(): any {
        return this.field_0x10;
    }

    // Original: sub_463570 at 0x463570
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x8.
    /** Returns the recipient player object (+0x8) of this money-transfer list entry. */
    getRecipientPlayer(): any {
        return this.field_0x8;
    }

    // Original: sub_463590 at 0x463590
    // Setter. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 → +0xc. Returns s0 (eax = [ebp+0x8]).
    /** Sets the recipient's checked flag (+0xc) in the money-transfer window; returns it. */
    setRecipientChecked(checked: any): any {
        this.field_0xc = checked | 0;
        return checked | 0;
    }

    // Original: sub_4643a0 at 0x4643a0
    // __fastcall getter: CRefItem_48d620 +0x118 (16-bit).
    /** Returns the 16-bit port (+0x118) of this game-session record. */
    getSessionPort(): any {
        // UNVERIFIED: only ax is written; the upper 16 bits of eax are the high half of the `this` pointer
        // (not representable). _abi.json lists returns: eax; the caller sub_464213 (0x464236) pushes the full
        // eax to sub_464160. The stored 16-bit value is returned.
        return this.field_0x118;
    }

    // Original: sub_4643c0 at 0x4643c0
    // __fastcall: returns &this->field_0x108 (CRefItem_48d620 16-byte char array, Network.md:1229).
    /** Returns the host name buffer (+0x108) of this game-session record. */
    getSessionHostName(): any {
        return this.field_0x108;                             // pointer to the start of the embedded array
    }

    // Original: sub_4643e0 at 0x4643e0
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x8.
    /** Returns the session id (+0x8) stored in this message-history record. */
    getHistorySessionId(): any {
        return this.field_0x8;
    }

    // Original: sub_464400 at 0x464400
    // Getter. __thiscall (ecx = this), plain `ret`. Writes only ax (word +0x1c); the upper half of eax keeps the
    // high word of `this` (stale, 0x464407: mov eax, [ebp-0x4]). The 16-bit value is returned; the only caller
    // (sub_464280 0x4642bb) compares it as a word (_abi.json caller_use: ax).
    /** Returns the 16-bit port (+0x1c) stored in this message-history record. */
    getHistorySessionPort(): any {
        return this.field_0x1c;
    }

    // Original: sub_464420 at 0x464420
    // Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0xc (the embedded char[0x10]).
    /** Returns the host name buffer (+0xc) stored in this message-history record. */
    getHistoryHostName(): any {
        return this.field_0xc;
    }

    // Original: sub_464440 at 0x464440
    // __fastcall getter: CRefItem_491440 +0x20 (timestamp; caller sub_464307 0x464350 adds 0x927c0).
    /** Returns the GetTickCount time (+0x20) when this message-history record was made. */
    getHistoryTimestamp(): any {
        return this.field_0x20;
    }

    // Original: sub_419140 at 0x419140
    // __thiscall, plain ret. Getter of dword +0xf0.
    /** Returns the game-session record's chosen flag (+0xf0). */
    isSessionChosen(): any {
        return this.field_0xf0;
    }

    // Original: sub_426a70 at 0x426a70
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x64 (char[0x28]).
    /** Returns the game-session record's comment string buffer (+0x64). */
    getSessionComment(): any {
      return this.field_0x64;                            // pointer to the embedded char[0x28]
    }

    // Original: sub_436e40 at 0x436e40
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0xe (char[0x14]).
    /** Returns the game-session record's host player name buffer (+0xe). */
    getHostPlayerName(): any {
      return this.field_0xe;                             // pointer to the embedded char[0x14]
    }

    // Original: sub_436e60 at 0x436e60
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x58 (char[0xa]).
    /** Returns the game-session record's host location string buffer (+0x58). */
    getHostLocation(): any {
      return this.field_0x58;                            // pointer to the embedded char[0xa]
    }

    // Original: sub_436e80 at 0x436e80
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x8c (char[0x36]).
    /** Returns the game-session record's description string buffer (+0x8c). */
    getSessionDescription(): any {
      return this.field_0x8c;                            // pointer to the embedded char[0x36]
    }

    // Original: sub_436ee0 at 0x436ee0
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns the int16 at +0x62 in ax.
    /** Returns the game-session record's int16 game option index (+0x62). */
    getSessionGameOption(): any {
      // mov ax, word [eax+0x62]. Only ax is loaded; the upper 16 bits of eax are the high half of the object
      // pointer. UNVERIFIED: not modelled; every caller (0x435900.., 0x43e2a2, 0x43e2b1) uses ax only (_abi.json
      // caller_use "ax").
      return this.field_0x62;
    }

    // Original: sub_436f00 at 0x436f00
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x4e (char[0xa]).
    /** Returns the game-session record's short text (+0x4e) shown on version mismatch. */
    getSessionVersionText(): any {
      return this.field_0x4e;                            // pointer to the embedded char[0xa]
    }


}

