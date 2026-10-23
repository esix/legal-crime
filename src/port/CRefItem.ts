// Reference-counted list item with a 16-bit tag; base of many list-held records. Accessors of several of those
// records (game-session info, server entries, pending packets, message history, window icons) live here too.
// Original: vtable 0x477800, size 8.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { csbyte, fieldPtr, int16, localRef, ref } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CDatagram, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.js";
import { readTickCount } from "./gameTime.js";
// </imports>

// vtable 0x477800
export class CRefItem {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_417590 at 0x417590
    // Shared by 26 vtables.
    /** Return the key used for ordered list insertion (always 0) */
    getSortKey() {
        return 0;
    }

    // Original: sub_417730 at 0x417730
    /** Scalar deleting destructor; frees memory when flags bit 0 set */
    destroy(flags: any) {
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_417710 at 0x417710
    /** Non-deleting destructor: resets vtable to CRefItem and clears the tag. */
    destructRefItem(): any {
        setClass(this, CRefItem);
        this.tag = 0;
        return this;
    }

    // Original: sub_41f7a0 at 0x41f7a0
    /** Increments the reference count (+0x6). */
    addRef() {
        this.refCount = ((this.refCount + 1) << 16) >> 16;
        return this;
    }

    // Original: sub_41f7f0 at 0x41f7f0
    // Nothing frees the object at 0.
    /** Decrements the reference count (+0x6) without freeing. */
    release() {
        this.refCount = ((this.refCount - 1) << 16) >> 16;
        return this;
    }

    // Original: sub_4176c0 at 0x4176c0
    // Only the low 16 bits of the tag are used.
    /** Constructor (CRefItem). */
    initRefItem(tagValue: number): any {
        setClass(this, CRefItem);
        this.tag = int16(tagValue);
        this.refCount = 0;
        return this;
    }

    // Original: sub_436ea0 at 0x436ea0
    // CGameSessionInfo accessor.
    /** Returns the 16-bit max player count (+0x24) of this game-session record. */
    getSessionMaxPlayers() {
        // UNVERIFIED: the original leaves garbage in the upper 16 bits; the only caller uses the low 16 bits.
        return this.field_0x24;
    }

    // Original: sub_436ec0 at 0x436ec0
    // CGameSessionInfo accessor.
    /** Returns the 16-bit current player count (+0x22) of this game-session record. */
    getSessionPlayerCount() {
        // UNVERIFIED: the original leaves garbage in the upper 16 bits; the only caller uses the low 16 bits.
        return this.field_0x22;
    }

    // Original: sub_436f60 at 0x436f60
    // CGameSessionInfo accessor.
    /** Sets the chosen-session flag (+0xf0) of this game-session record; returns it. */
    setSessionChosen(chosen: any) {
        this.field_0xf0 = chosen | 0;
        return chosen;
    }

    // Original: sub_43c770 at 0x43c770
    /** Returns the packed map location (+0x10c) stored with a message-log entry. */
    getMessageLocation() {
        return this.field_0x10c;
    }

    // Original: sub_43dff1 at 0x43dff1
    // CGameSessionInfo method. Returns 0 if the packet does not match (the packet is kept).
    /** If the packet matches this session, re-parses its fields from it, deletes it, returns 1. */
    refreshSessionFromPacket(packet: any) {
      const hostName = this.field_0x108;          // the embedded char[0x10]
      const matched = packet.matchesGameHostKey(this.field_0x8, hostName, this.field_0x118);
      if (matched === 0) {
        return 0;
      }
      // result ignored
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
        packet.destroy(1);
      }
      return 1;
    }

    // Original: sub_43e080 at 0x43e080
    // CGameSessionInfo method.
    /** Returns 1 if the packet's session id, host name and port match this game-session record. */
    matchesSessionPacket(packet: any) {
      const matched = packet.matchesGameHostKey(this.field_0x8, this.field_0x108, this.field_0x118);
      return matched !== 0 ? 1 : 0;
    }

    // Original: sub_45c2a0 at 0x45c2a0
    /** Returns the player object (+0x8) represented by this alliance-window icon. */
    getAllianceIconPlayer() {
      return this.field_0x8;
    }

    // Original: sub_45dd30 at 0x45dd30
    /** Returns the player object (+0x8) of this dragged message-send recipient icon. */
    getDraggedRecipientPlayer() {
        return this.field_0x8;
    }

    // Original: sub_45edb6 at 0x45edb6
    // Server-entry method. The packet is a record of type 0x7b and is not deleted here.
    /** Returns 1 if the packet's host/port resolves to this host record's socket address. */
    isPacketFromHostAddress(packet: any) {
        // UNVERIFIED: in the original these locals are uninitialised until readMsg7bHostKey writes them
        // (nothing is written when it fails); they start as 0 here.
        const keyRef = localRef(0);         // never read here
        const portRef = localRef(0);
        const hostBuf = new Int8Array(0x14);
        const addr = zeroInit({}, 'SOCKADDR_IN');
        let hostEnt: any = 0;                        // gethostbyname result; read only on the path that sets it
        packet.readMsg7bHostKey(keyRef, hostBuf, portRef);
        let firstChar = csbyte(hostBuf, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            hostEnt = Ordinal_WSOCK32_52(hostBuf);
            if (hostEnt === 0) {
                return 0;
            }
        }
        addr.field_0x0 = 2;
        firstChar = csbyte(hostBuf, 0);
        if (firstChar < 0x30 || firstChar > 0x39) {
            // copy h_addr_list[0] into sin_addr
            // UNVERIFIED: no HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a struct
            // with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
            // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
            // memmove's struct<->bytes rule.
            memmove(fieldPtr(addr, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
        } else {
            addr.field_0x4 = Ordinal_WSOCK32_10(hostBuf) >>> 0;
        }

        // htons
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
    // CGameServerEntry method: updates the entry from a 0x7a packet if the packet's host/port matches the entry's
    // address. Returns 0 when the host lookup fails or the address does not match (packet kept), else +0xb0 after
    // deleting the packet.
    /** If the packet comes from this host's address, re-parses host info, deletes packet. */
    refreshHostFromPacket(packet: any) {
      // UNVERIFIED: in the original these locals are uninitialised until readMsg7aHostPort writes them (it
      // writes nothing when it fails); they start as 0 here.
      const portRef = localRef(0);
      const hostBuf = new Int8Array(0x14);
      const addr = zeroInit({}, 'SOCKADDR_IN');
      let hostEnt: any = 0;                                        // gethostbyname result; read only on the path that sets it
      packet.readMsg7aHostPort(portRef, hostBuf);
      let firstChar = csbyte(hostBuf, 0);
      if (firstChar < 0x30 || firstChar > 0x39) {
        hostEnt = Ordinal_WSOCK32_52(hostBuf);
        if (hostEnt === 0) {
          return 0;
        }
      }
      addr.field_0x0 = 2;
      firstChar = csbyte(hostBuf, 0);
      if (firstChar < 0x30 || firstChar > 0x39) {
        // copy h_addr_list[0] into sin_addr
        // UNVERIFIED: no HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a struct
        // with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
        // memmove's struct<->bytes rule.
        memmove(fieldPtr(addr, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
      } else {
        addr.field_0x4 = Ordinal_WSOCK32_10(hostBuf) >>> 0;
      }
      // htons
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
        this.field_0xac = int16(portRef.get());
      }
      if (packet !== 0) {
        packet.destroy(1);
      }
      return this.field_0xb0;
    }

    // Original: sub_461085 at 0x461085
    // CPendingServerPacket method. Reads a dword from the stored packet (+0xc) and from the given packet (record
    // types 0x78..0x7f); returns 1 if the second read succeeded and both dwords are equal, else 0.
    /** Returns 1 if the packet carries the same sequence dword as this pending packet. */
    matchesPendingPacketSequence(packet: any) {
        // This would be uninitialised in the original only if the first read failed, which cannot happen: the stored
        // packet is always one of types 0x78..0x7f with length >= 6. The 0 is never observed.
        const pendingSeq = localRef(0);
        // only compared after the second read returned nonzero (it is then written)
        const packetSeq = localRef(0);
        this.field_0xc.readMsg78to7fDword(pendingSeq);
        if (packet.readMsg78to7fDword(packetSeq) !== 0) {
            if (pendingSeq.get() === packetSeq.get()) {
                return 1;
            }
        }
        return 0;
    }

    // Original: sub_4610c8 at 0x4610c8
    // CPendingServerPacket method (+0x8 last send tick, +0xc packet, +0x10 send count). Resends the packet when
    // more than 2000 ms have passed: builds a CDatagram copy and queues it on the app's communication object.
    /** Resends a copy of the pending packet if over 2000 ms passed; bumps the send count. */
    resendPendingPacketIfDue() {
        let rc = G.data_477994.getListCommunication();
        const commList = rc;
        if (commList === 0) {
            return rc;
        }
        rc = readTickCount();
        const lim = (this.field_0x8 + 0x7d0) | 0;
        if ((rc | 0) <= lim) {
            return rc;
        }
        let outMsg: any = new CDatagram();
        rc = outMsg;
        rc = outMsg.initDatagram();
        outMsg = rc;
        if (outMsg === 0) {
            return rc;
        }
        const a = this.field_0xc.getPayloadLength();
        const b = this.field_0xc.getPayloadBytes();
        outMsg.loadRawPayload(b, a);
        const peerAddr = new Int8Array(0x10);
        this.field_0xc.copyPeerAddressTo(peerAddr);
        outMsg.setPeerAddress(peerAddr);
        rc = commList.queueOutgoingMessage(outMsg);
        if (rc === 0) {
            if (outMsg !== 0) {
                rc = outMsg.destroy(1);
            }
            return rc;
        }
        rc = readTickCount();
        this.field_0x8 = rc | 0;
        this.field_0x10 = (this.field_0x10 + 1) | 0;
        return rc;
    }

    // Original: sub_4614f0 at 0x4614f0
    // CPendingServerPacket accessor; the caller compares the count with 5.
    /** Returns how many times this pending packet has been resent (+0x10). */
    getPendingResendCount() {
        return this.field_0x10;
    }

    // Original: sub_463570 at 0x463570
    /** Returns the recipient player object (+0x8) of this money-transfer list entry. */
    getRecipientPlayer() {
        return this.field_0x8;
    }

    // Original: sub_463590 at 0x463590
    /** Sets the recipient's checked flag (+0xc) in the money-transfer window; returns it. */
    setRecipientChecked(checked: any) {
        this.field_0xc = checked | 0;
        return checked | 0;
    }

    // Original: sub_4643a0 at 0x4643a0
    // CGameSessionInfo accessor.
    /** Returns the 16-bit port (+0x118) of this game-session record. */
    getSessionPort() {
        // UNVERIFIED: the original leaves garbage in the upper 16 bits, and its caller passes on the full 32-bit
        // value. The stored 16-bit value is returned.
        return this.field_0x118;
    }

    // Original: sub_4643c0 at 0x4643c0
    // CGameSessionInfo accessor.
    /** Returns the host name buffer (+0x108) of this game-session record. */
    getSessionHostName() {
        return this.field_0x108;                             // the embedded char[0x10]
    }

    // Original: sub_4643e0 at 0x4643e0
    /** Returns the session id (+0x8) stored in this message-history record. */
    getHistorySessionId() {
        return this.field_0x8;
    }

    // Original: sub_464400 at 0x464400
    // The original leaves garbage in the upper 16 bits; the only caller compares the low 16 bits.
    /** Returns the 16-bit port (+0x1c) stored in this message-history record. */
    getHistorySessionPort() {
        return this.field_0x1c;
    }

    // Original: sub_464420 at 0x464420
    // Returns the embedded char[0x10].
    /** Returns the host name buffer (+0xc) stored in this message-history record. */
    getHistoryHostName() {
        return this.field_0xc;
    }

    // Original: sub_464440 at 0x464440
    // CKickedGameEntry accessor; the caller adds 0x927c0 (10 minutes).
    /** Returns the GetTickCount time (+0x20) when this message-history record was made. */
    getHistoryTimestamp() {
        return this.field_0x20;
    }

    // Original: sub_419140 at 0x419140
    /** Returns the game-session record's chosen flag (+0xf0). */
    isSessionChosen() {
        return this.field_0xf0;
    }

    // Original: sub_426a70 at 0x426a70
    /** Returns the game-session record's comment string buffer (+0x64). */
    getSessionComment() {
      return this.field_0x64;                            // pointer to the embedded char[0x28]
    }

    // Original: sub_436e40 at 0x436e40
    /** Returns the game-session record's host player name buffer (+0xe). */
    getHostPlayerName() {
      return this.field_0xe;                             // pointer to the embedded char[0x14]
    }

    // Original: sub_436e60 at 0x436e60
    /** Returns the game-session record's host location string buffer (+0x58). */
    getHostLocation() {
      return this.field_0x58;                            // pointer to the embedded char[0xa]
    }

    // Original: sub_436e80 at 0x436e80
    /** Returns the game-session record's description string buffer (+0x8c). */
    getSessionDescription() {
      return this.field_0x8c;                            // pointer to the embedded char[0x36]
    }

    // Original: sub_436ee0 at 0x436ee0
    /** Returns the game-session record's int16 game option index (+0x62). */
    getSessionGameOption() {
      // UNVERIFIED: the original leaves garbage in the upper 16 bits; every caller uses the low 16 bits only.
      return this.field_0x62;
    }

    // Original: sub_436f00 at 0x436f00
    /** Returns the game-session record's short text (+0x4e) shown on version mismatch. */
    getSessionVersionText() {
      return this.field_0x4e;                            // pointer to the embedded char[0xa]
    }

}

