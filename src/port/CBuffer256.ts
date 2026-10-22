// CBuffer256 (part 1) — vtable 0x48d6b8, base CRefItem (0x477800), size 0x11c (Network.md "CBuffer256";
// _layouts.json "CBuffer256"). Fields: +0x8 u8[0x100] message payload (network byte order, union per message
// type, Network.md open question 1 → byte array), +0x108 i32 payload length, +0x10c i8[0x10] address copy.
// Payload accesses go through rd16u/rd32/wr16/wr32 on payload (+0x8) at (original offset - 8).
// WSOCK32 import thunks are called by import name (_abi.json notes on the thunks, as CCListCommunication_part3.js):
// sub_472c98 = WSOCK32 #15 ntohs, sub_472c26 = #14 ntohl, sub_472c6e = #9 htons, sub_472c2c = #8 htonl.
// A `push dword` whose low 16 bits are the only part ntohs/htons uses is ported as the 16-bit read.
// The word at 0x476972 is the high half of the int32 property G.data_476970 (_globals.md 0x476970).
//
// CBuffer256_part2.js — CBuffer256 (vtable 0x48d6b8) message builders / readers, batch N_43edc7.
// Strict port of: sub_43edc7, sub_43ee10, sub_43ee63, sub_43efd4, sub_43f020, sub_43f2f4, sub_43f328, sub_43f386,
// sub_43f420, sub_43f460, sub_43f4f0, sub_43f5a5, sub_43f5f0, sub_43f643, sub_43f6c6, sub_43f720, sub_43f770,
// sub_43f7b0.
//
// Representations used in this file (Network.md §CBuffer256; _layouts.json CBuffer256):
//  - `this` (ecx) is a CBuffer256: payload (+0x8) = u8[0x100] payload block (Uint8Array), payloadLength (+0x108) = int32 payload
//    length. Every access at this+N with 8 <= N < 0x108 is the byte offset N-8 of payload (+0x8); word/dword stores and
//    loads go through wr16/wr32/rd32. `lea r, [this+N]` passed as a char* is payload (+0x8).subarray(N-8).
//  - sub_472c6e = WSOCK32 ordinal 9 (htons), sub_472c2c = ordinal 8 (htonl), sub_472c26 = ordinal 14 (ntohl),
//    sub_472c98 = ordinal 15 (ntohs): import thunks (_abi.json notes), stdcall, 1 slot each. htons/ntohs results
//    are stored as words (only ax used).
//  - `push dword ptr [0x476972]` (htons argument) is the high word of the int32 global G.data_476970
//    (_globals.md 0x476970: hi16 = word 0x476972). htons reads only the low 16 bits of its slot, so
//    the slot is passed as hi16u(G.data_476970); the upper 16 bits of the original slot are bytes 0x476974..0x476975
//    of the read-only string "%ld" and do not influence the result (same as free_43d879.js).
//  - `push dword ptr [0x47696c]` is a read-only pointer (file fixup → 0x47695d, _globals.md 0x47696c), passed as
//    the image VA ro_u32(0x47696c).
//  - `mov ecx, 0x4a0cc0; call sub_467000` = the string-table object G.data_4a0cc0 (_globals.md 0x4a0cc0).
//  - Payload dwords pushed to ntohl (`push dword ptr [ebx+N]`) are read literally as rd32(payload (+0x8), N-8). A dword
//    pushed to ntohs is read as rd16u(payload (+0x8), N-8): ntohs reads only the low 16 bits, as in
//    CBuffer256_part1.js / CBuffer256_part3.js.
//  - Scalar out-params written by the readers (`mov ecx, [ebp+K]; mov dword/word [ecx], eax`) are refs; the
//    char* out-params are byte arrays indexed directly.
//  - X8: strcpy into the 0x100-byte payload block or into the caller's buffers is unbounded in the original; an
//    overflow past the end of the JS byte array cannot reproduce the corruption of the neighbouring memory.
//
// CBuffer256 (part 3) — vtable 0x48d6b8, base CRefItem (0x477800), size 0x11c (Network.md §CBuffer256).
// Message-payload readers: each checks the payload length (+0x108, signed jl) and the message type
// (sub_41f040 = ntohs of word +0x8), then copies the record fields out through pointer params.
//
// Representation notes (apply to every function in this file):
//  - The payload +0x8..+0x107 is payload (+0x8), a 256-byte array (Network.md "embedded byte[0x100]");
//    `this + X` inside it is byte offset X-8 of payload (+0x8). Narrow/dword reads go through rd16u/rd32
//; `lea r, [this+X]` passed to a CRT block shim is payload (+0x8).subarray(X-8) (§12b, aliases).
//  - WSOCK32 import thunks are called by API name, as in free_443ae4.js / CCListCommunication_part1.js:
//    `call sub_472c98` (thunk 0x472c98: jmp [0x401e08]) → Ordinal_WSOCK32_15 ntohs, `call sub_472c26` (thunk
// jmp [0x401dbc]) → Ordinal_WSOCK32_14 ntohl (host-layer.md IAT table; host/wsock.js).
//    `push dword [this+X]; call sub_472c98`: ntohs reads only the low 16 bits of the pushed dword, so the
//    argument is the 16-bit read rd16u. ntohl gets the full dword (rd32).
//  - Out-params written with `mov word [ecx], ax` are refs and receive the int16 value (PseudoC types them
//    int16_t*); `mov dword [ecx], eax` refs receive the int32 value. char* destinations are byte views
//    (Int8Array/Uint8Array or subarray of one), written by index (`mov byte [p+n], 0` → p[n] = 0).
//
// CBuffer256 (part 4) — vtable 0x48d6b8, base CRefItem 0x477800, size 0x11c (Network.md "CBuffer256";
// _layouts.json "CBuffer256"): +0x8 u8[0x100] message payload (network byte order, union per message type),
// +0x108 i32 payload length, +0x10c i8[0x10].
// Readers sub_43ff54 / sub_43ffa0, writer sub_43ffe6, the deleting dtor sub_442140 (vtable slot +0x0) and the
// two accessors sub_4421d0 (+0x108 length) / sub_4421f0 (+0x8 payload pointer).
// The payload is a raw byte buffer (Uint8Array payload (+0x8)), so the dword at this+0xa is rd32/wr32(payload (+0x8), 0x2)
// (§12b raw buffers). WSOCK32 import thunks are called by import name (as CCListCommunication_part3.js does):
// sub_472c26 = jmp [0x401dbc] WSOCK32 #14 ntohl; sub_472c2c = jmp [0x401dc0] WSOCK32 #8 htonl (_abi.json notes
// on those thunks; ghidra names them sub.WSOCK32.DLL_ntohl / sub.WSOCK32.DLL_htonl).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { hi16u, i16, lo16s, rd16u, rd32, ult, wr16, wr32 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_14, Ordinal_WSOCK32_15, Ordinal_WSOCK32_8, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { sub_472c26, sub_472c2c, sub_472c6e, sub_472c98 } from "./_stubs.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove, memset, strcmp, strcpy, strlen, strncpy } from "./crt.js";
// </imports>

// vtable 0x48d6b8
export class CBuffer256 extends CRefItem {
    // Original: sub_442140 at 0x442140
    // CBuffer256 deleting dtor (vtable 0x48d6b8 slot +0x0). __thiscall (ecx = this, @0x442144), 1 stack slot (ret 4):
    // s0 = flags.
    destroy(flags: any): any {
        this.destructBuffer256();
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_43e618 at 0x43e618
    // Ctor. __thiscall, no stack params. CRefItem ctor (tag 0), vtable 0x48d6b8, length = 0, payload zeroed. Returns this.
    /** Constructor (CBuffer256). */
    initBuffer256(): any {
      this.initRefItem(0);
      setClass(this, CBuffer256);
      this.payloadLength = 0;
      memset(this.payload, 0, 0x100);
      return this;
    }

    // Original: sub_43e650 at 0x43e650
    // Dtor (non-deleting). __thiscall, no stack params. Restores vtable 0x48d6b8, then the CRefItem dtor; returns its eax.
    /** Destructor (CBuffer256); does not free the object. */
    destructBuffer256(): any {
      setClass(this, CBuffer256);
      return this.destructRefItem();
    }

    // Original: sub_4191e0 at 0x4191e0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = 16-byte source. memmove(this+0x10c, s0, 0x10); returns the
    // memmove result (dst = this+0x10c).
    /** Copies a 16-byte peer address (SOCKADDR_IN) into +0x10c. */
    setPeerAddress(sockAddr: any): any {
      const result = memmove(this.peerAddress, sockAddr, 0x10);
      return result;
    }

    // Original: sub_41f040 at 0x41f040
    // __thiscall, no stack params. Message type: length +0x108 == 0 → -1, else ntohs(word +0x8) & 0xffff.
    /** Returns ntohs of the payload type word, or -1 when the payload is empty. */
    getMessageType(): any {
      if (this.payloadLength === 0) {
        return -1;
      }
      // ntohs; low 16 bits = payload word +0x8, X1
      const r = Ordinal_WSOCK32_15(rd16u(this.payload, 0x0));
      return r & 0xffff;
    }

    // Original: sub_43e670 at 0x43e670
    // __thiscall, 3 stack slots (ret 0xc): s0 = int32 id, s1 = char* name, s2 = int16 port (low word read with movsx).
    // Returns 1 when the message is type 0x7a/0x7b, length >= 0x1e, ntohl(+0x10) == s0, the 16 name bytes (type 0x7a:
    // +0x16, type 0x7b: +0x18) compare equal to s1 and ntohs(type 0x7a: +0x26, 0x7b: +0x28) == s2; else 0.
    /** Returns 1 if a 0x7a/0x7b message carries the given game id, 16-byte host name and port. */
    matchesGameHostKey(gameId: any, hostName: any, port: any): any {
      const nameBuf = new Uint8Array(0x10);                // [ebp-0x10..ebp-0x1]: char[0x10] stack local (fully written before use)
      let value: any;
      if (this.payloadLength < 0x1e) {
        return 0;
      }
      value = this.getMessageType();
      if (value !== 0x7a) {
        value = this.getMessageType();
        if (value !== 0x7b) {
          return 0;
        }
      }
      value = this.getMessageType();
      if (value === 0x7a) {
        value = Ordinal_WSOCK32_14(rd32(this.payload, 0x8));
        if ((value | 0) !== (gameId | 0)) {
          return 0;
        }

        memmove(nameBuf, this.payload.subarray(0xe), 0x10);
        // UNVERIFIED: the 16-byte local has no guaranteed NUL; the original strcmp then reads the stack above it
        // (saved registers); JS has no adjacent memory (cbyte throws there).
        value = strcmp(nameBuf, hostName);
        if (value !== 0) {
          return 0;
        }
        const t = lo16s(port);
        // ntohs; low 16 bits = payload word +0x26, X1
        const msgPort = Ordinal_WSOCK32_15(rd16u(this.payload, 0x1e)) & 0xffff;
        if (t !== msgPort) {
          return 0;
        }
        return 1;
      }
      value = Ordinal_WSOCK32_14(rd32(this.payload, 0x8));
      if ((value | 0) !== (gameId | 0)) {
        return 0;
      }
      memmove(nameBuf, this.payload.subarray(0x10), 0x10);
      // UNVERIFIED: as above, strcmp can read past the 16-byte local in the original.
      value = strcmp(nameBuf, hostName);
      if (value !== 0) {
        return 0;
      }
      const t2 = lo16s(port);
      // ntohs; low 16 bits = payload word +0x28, X1
      const msgPort2 = Ordinal_WSOCK32_15(rd16u(this.payload, 0x20)) & 0xffff;
      if (t2 === msgPort2) {
        return 1;
      }
      return 0;
    }

    // Original: sub_43e760 at 0x43e760
    // __thiscall (ecx per _abi.json Q10), 1 stack slot (ret 4): s0 = int32 id. Returns 1 when length >= 0x5c, the type
    // is 8 and ntohl(+0xa) == s0; else 0.
    /** Returns 1 if this is a type-8 message (len >= 0x5c) whose dword +0xa equals id. */
    isMsg08ForId(id: any): any {
      if (this.payloadLength < 0x5c) {
        return 0;
      }
      let value: any = this.getMessageType();
      if (value !== 0x8) {
        return 0;
      }
      value = Ordinal_WSOCK32_14(rd32(this.payload, 0x2));
      if ((value | 0) === (id | 0)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_43e7a0 at 0x43e7a0
    // Builder, type 0x7e. __thiscall, 1 stack slot (ret 4): s0 = int32 → htonl at +0xa. Length 6.
    /** Builds a type-0x7e message holding one htonl dword; length 6. */
    buildMsg7e(value: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x7e));
      wr32(this.payload, 0x2, Ordinal_WSOCK32_8(value));
      this.payloadLength = 0x6;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;
    }

    // Original: sub_43e7e0 at 0x43e7e0
    // Builder, type 0x80. __thiscall, 3 stack slots (ret 0xc): s0/s1/s2 = int32 → htonl at +0xe/+0x12/+0x16. Length 0x12.
    /** Builds a type-0x80 message with the version word and three htonl dwords; length 0x12. */
    buildMsg80(value0: any, value1: any, value2: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x80));
      wr16(this.payload, 0x2, Ordinal_WSOCK32_9(0));
      // htons; low 16 bits = word 0x476972, X1
      wr16(this.payload, 0x4, Ordinal_WSOCK32_9(hi16u(G.data_476970)));
      wr32(this.payload, 0x6, Ordinal_WSOCK32_8(value0));
      wr32(this.payload, 0xa, Ordinal_WSOCK32_8(value1));
      wr32(this.payload, 0xe, Ordinal_WSOCK32_8(value2));
      this.payloadLength = 0x12;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;
    }

    // Original: sub_43e9e6 at 0x43e9e6
    // Builder, type 0x3e. __thiscall, 4 stack slots (ret 0x10): s0 = int32 (+0xa), s1 = int32 (+0x12), s2 = char* copied
    // to +0x16 (terminator forced at +0x29), s3 = char* copied to +0x2a (terminator forced at +0x33).
    // Length = strlen(+0x2a) + 0x22, also returned.
    /** Builds a type-0x3e message with id, value, player name and location; returns length. */
    buildMsg3ePlayerInfo(playerId: any, value: any, playerName: any, locationName: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x3e));
      wr32(this.payload, 0x2, Ordinal_WSOCK32_8(playerId));
      wr32(this.payload, 0x6, Ordinal_WSOCK32_8(0));
      wr32(this.payload, 0xa, Ordinal_WSOCK32_8(value));
      // UNVERIFIED: decision X8 — the original can overflow the payload (into +0x108 and beyond) here.
      strcpy(this.payload.subarray(0xe), playerName);
      this.payload[0x21] = 0;
      const locationDst = this.payload.subarray(0x22);
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      strcpy(locationDst, locationName);
      this.payload[0x2b] = 0;
      const msgLength = (strlen(locationDst) + 0x22) | 0;
      this.payloadLength = msgLength;
      return msgLength;
    }

    // Original: sub_43ea68 at 0x43ea68
    // Builder, type 0x102. __thiscall, no stack params. Length 2.
    /** Builds an empty type-0x102 message; length 2. */
    buildMsg102(): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x102));
      this.payloadLength = 0x2;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htons result)
      return;
    }

    // Original: sub_43eaa0 at 0x43eaa0
    // Builder, type 0x40. __thiscall, 1 stack slot (ret 4): s0 = int32 → htonl at +0xa. Length 6.
    /** Builds a type-0x40 message holding one htonl dword; length 6. */
    buildMsg40(playerId: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x40));
      wr32(this.payload, 0x2, Ordinal_WSOCK32_8(playerId));
      this.payloadLength = 0x6;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;
    }

    // Original: sub_43eae0 at 0x43eae0
    // Builder, type 0x3f. __thiscall, 5 stack slots (ret 0x14): s0 = int32 (+0xa), s1 = int32 (+0x12), s2 = char* → +0x16
    // (terminator forced at +0x29), s3 = char* → +0x2a (terminator at +0x33), s4 = char* → +0x34 (terminator at +0x83).
    // Length = strlen(+0x34) + 0x2c, also returned.
    /** Builds a type-0x3f message with id, value, player name, location and text; returns length. */
    buildMsg3fPlayerInfo(playerId: any, value: any, playerName: any, locationName: any, text: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x3f));
      wr32(this.payload, 0x2, Ordinal_WSOCK32_8(playerId));
      wr32(this.payload, 0x6, Ordinal_WSOCK32_8(0));
      wr32(this.payload, 0xa, Ordinal_WSOCK32_8(value));
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      strcpy(this.payload.subarray(0xe), playerName);
      this.payload[0x21] = 0;
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      strcpy(this.payload.subarray(0x22), locationName);
      this.payload[0x2b] = 0;
      const textDst = this.payload.subarray(0x2c);
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      strcpy(textDst, text);
      this.payload[0x7b] = 0;
      const msgLength = (strlen(textDst) + 0x2c) | 0;
      this.payloadLength = msgLength;
      return msgLength;
    }

    // Original: sub_43eb75 at 0x43eb75
    // Builder, type 0x104. __thiscall, no stack params. Length 2.
    /** Builds an empty type-0x104 message; length 2. */
    buildMsg104(): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x104));
      this.payloadLength = 0x2;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htons result)
      return;
    }

    // Original: sub_43ebb0 at 0x43ebb0
    // Builder, type 0x18. __thiscall, 2 stack slots (ret 8): s0/s1 = int32 → htonl at +0xa/+0xe. Length 0xa.
    /** Builds a type-0x18 message holding two htonl dwords; length 0xa. */
    buildMsg18(value0: any, value1: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x18));
      wr32(this.payload, 0x2, Ordinal_WSOCK32_8(value0));
      wr32(this.payload, 0x6, Ordinal_WSOCK32_8(value1));
      this.payloadLength = 0xa;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;
    }

    // Original: sub_43ec00 at 0x43ec00
    // Builder, type 0x85. __thiscall, 1 stack slot (ret 4): s0 = int32 → htonl at +0xe. Length 0xa.
    /** Builds a type-0x85 message with the version word and one htonl dword; length 0xa. */
    buildMsg85(value: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x85));
      wr16(this.payload, 0x2, Ordinal_WSOCK32_9(0));
      // htons; low 16 bits = word 0x476972, X1
      wr16(this.payload, 0x4, Ordinal_WSOCK32_9(hi16u(G.data_476970)));
      wr32(this.payload, 0x6, Ordinal_WSOCK32_8(value));
      this.payloadLength = 0xa;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;
    }

    // Original: sub_43ec60 at 0x43ec60
    // Builder, type 0x66. __thiscall, 1 stack slot (ret 4): s0 = dword pushed to htons → word +0xc. Length 6.
    /** Builds a type-0x66 message holding one htons word at +0xc; length 6. */
    buildMsg66(word: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x66));
      wr16(this.payload, 0x2, Ordinal_WSOCK32_9(0));
      wr16(this.payload, 0x4, Ordinal_WSOCK32_9(word));
      this.payloadLength = 0x6;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htons result)
      return;
    }

    // Original: sub_43ed00 at 0x43ed00
    // Builder, type 0x17. __thiscall, 2 stack slots (ret 8): s0 = dword pushed to htons → word +0xa, s1 = int32 → htonl
    // at +0xc. Length 8.
    /** Builds a type-0x17 message with one htons word and one htonl dword; length 8. */
    buildMsg17(word: any, value: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x17));
      wr16(this.payload, 0x2, Ordinal_WSOCK32_9(word));
      wr32(this.payload, 0x4, Ordinal_WSOCK32_8(value));
      this.payloadLength = 0x8;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;
    }

    // Original: sub_43ed50 at 0x43ed50
    // Builder, type 0x3c. __thiscall, 3 stack slots (ret 0xc): s0 = int32 (+0xa), s1 = char* → +0x12 (terminator forced
    // at +0x25), s2 = char* → +0x26 (terminator forced at +0x2f). Length = strlen(+0x26) + 0x1e, also returned.
    /** Builds a type-0x3c message with id, player name and location; returns length. */
    buildMsg3cPlayerInfo(playerId: any, playerName: any, locationName: any): any {
      memset(this.payload, 0, 0x100);
      wr16(this.payload, 0x0, Ordinal_WSOCK32_9(0x3c));
      wr32(this.payload, 0x2, Ordinal_WSOCK32_8(playerId));
      wr32(this.payload, 0x6, Ordinal_WSOCK32_8(0));
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      strcpy(this.payload.subarray(0xa), playerName);
      this.payload[0x1d] = 0;
      const locationDst = this.payload.subarray(0x1e);
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      strcpy(locationDst, locationName);
      this.payload[0x27] = 0;
      const msgLength = (strlen(locationDst) + 0x1e) | 0;
      this.payloadLength = msgLength;
      return msgLength;
    }

    // Original: sub_43edc7 at 0x43edc7
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8). Builds a type-1 packet with two htonl dwords; length 0xa.
    /** Builds a type-1 message holding two htonl dwords; length 0xa. */
    buildMsg01(value0: any, value1: any): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x1));
      wr32(this.payload, 0x2, sub_472c2c(value0));
      wr32(this.payload, 0x6, sub_472c2c(value1));
      this.payloadLength = 0xa;
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
    }

    // Original: sub_43ee10 at 0x43ee10
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8). Builds a type-0x3d packet with three htonl dwords
    // (s0, 0, s1); length 0xe.
    /** Builds a type-0x3d message with dwords (id, 0, value); length 0xe. */
    buildMsg3d(playerId: any, value: any): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x3d));
      wr32(this.payload, 0x2, sub_472c2c(playerId));
      wr32(this.payload, 0x6, sub_472c2c(0x0));
      wr32(this.payload, 0xa, sub_472c2c(value));
      this.payloadLength = 0xe;
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
    }

    // Original: sub_43ee63 at 0x43ee63
    // __thiscall (ecx = CBuffer256 this), 10 stack slots (ret 0x28). Builds a type-0x7d packet: htonl 0, htons 0,
    // htonl s0/s1/s2, htons version word 0x476972, string-table string (0xb, 0), strings s3/s6, version string
    // 0x47696c, htons words s4/s5/s7, s8 (max 0x36 chars) and s9 (max 0x26 chars). Length = strlen(copied s9) + 0xa5.
    /** Builds a type-0x7d game announcement (ids, names, version, texts); returns length. */
    buildMsg7dGameAnnounce(gameId: any, value0: any, value1: any, playerName: any, word0: any, word1: any, locationName: any, word2: any, longText: any, shortText: any): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x7d));
      wr32(this.payload, 0x2, sub_472c2c(0x0));
      wr16(this.payload, 0x6, sub_472c6e(0x0));
      wr32(this.payload, 0x8, sub_472c2c(gameId));
      wr32(this.payload, 0xc, sub_472c2c(value0));
      wr32(this.payload, 0x10, sub_472c2c(value1));
      // X1 narrow read, see header
      wr16(this.payload, 0x14, sub_472c6e(hi16u(G.data_476970)));
      const title = G.data_4a0cc0.getString(0xb, 0x0);
      // UNVERIFIED: original can overflow payload (+0x8) here (unbounded strcpy, X8)
      strcpy(this.payload.subarray(0x16), title);
      // UNVERIFIED: original can overflow payload (+0x8) here (unbounded strcpy, X8)
      strcpy(this.payload.subarray(0x3e), playerName);
      this.payload[0x51] = 0;
      wr16(this.payload, 0x52, sub_472c6e(word0));
      wr16(this.payload, 0x54, sub_472c6e(word1));
      // UNVERIFIED: original can overflow payload (+0x8) here (unbounded strcpy, X8)
      strcpy(this.payload.subarray(0x56), locationName);
      this.payload[0x5f] = 0;
      wr16(this.payload, 0x60, sub_472c6e(word2));
      strcpy(this.payload.subarray(0x62), ro_u32(0x47696c));
      this.payload[0x6b] = 0;
      let len: any = strlen(longText);
      const maxLongLen = 0x36;
      if ((len >>> 0) > (maxLongLen >>> 0)) {
        strncpy(this.payload.subarray(0x6c), longText, maxLongLen);
        this.payload[0xa2] = 0;
      } else {
        strcpy(this.payload.subarray(0x6c), longText);
      }
      len = strlen(shortText);
      if ((len >>> 0) > 0x26) {
        strncpy(this.payload.subarray(0xa3), shortText, 0x26);
        this.payload[0xc9] = 0;
      } else {
        strcpy(this.payload.subarray(0xa3), shortText);
      }
      len = (strlen(this.payload.subarray(0xa3)) + 0xa5) | 0;
      this.payloadLength = len;
      return len;
    }

    // Original: sub_43efd4 at 0x43efd4
    // __thiscall (ecx = CBuffer256 this), 1 stack slot (ret 4). Builds a type-0x79 packet: htonl 0, htons s0; length 8.
    /** Builds a type-0x79 message with a zero dword and one htons word; length 8. */
    buildMsg79(word: any): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x79));
      wr32(this.payload, 0x2, sub_472c2c(0x0));
      wr16(this.payload, 0x6, sub_472c6e(word));
      this.payloadLength = 0x8;
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Original: sub_43f020 at 0x43f020
    // __thiscall (ecx = CBuffer256 this), 12 stack slots (ret 0x30). Builds a type-0x7f packet: htonl 0, htons 0,
    // htonl s0/s1/s2, htons (version word 0x476972 + 1), string s10, htons s11, string-table string (0xb, 0), strings
    // s3/s6, version string 0x47696c, htons words s4/s5/s7, s8 (max 0x36 chars) and s9 (max 0x26 chars).
    // Length = strlen(copied s9) + 0xb7.
    /** Builds a type-0x7f game announcement (0x7d fields plus extra string/word); returns length. */
    buildMsg7fGameAnnounce(gameId: any, value0: any, value1: any, playerName: any, word0: any, word1: any, locationName: any, word2: any, longText: any, shortText: any, extraText: any, extraWord: any): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x7f));
      wr32(this.payload, 0x2, sub_472c2c(0x0));
      wr16(this.payload, 0x6, sub_472c6e(0x0));
      wr32(this.payload, 0x8, sub_472c2c(gameId));
      wr32(this.payload, 0xc, sub_472c2c(value0));
      wr32(this.payload, 0x10, sub_472c2c(value1));
      // only cx is defined; the upper 16 bits of ecx
      // are whatever the htonl import left there (_abi.json sub_472c2c note: "callers read ecx after the call without
      // setting it: sub_43f020@0x43f077"). htons reads only the low 16 bits of its slot (X1), so the slot is passed as
      // the 16-bit cx value.
      // UNVERIFIED: upper 16 bits of the pushed slot are stale ecx (WSOCK32 htonl clobber); not reproduced.
      const cx = (hi16u(G.data_476970) + 1) & 0xffff;
      wr16(this.payload, 0x14, sub_472c6e(cx));
      // UNVERIFIED: original can overflow payload (+0x8) here (unbounded strcpy, X8)
      strcpy(this.payload.subarray(0x16), extraText);
      wr16(this.payload, 0x26, sub_472c6e(extraWord));
      const title = G.data_4a0cc0.getString(0xb, 0x0);
      // UNVERIFIED: original can overflow payload (+0x8) here (unbounded strcpy, X8)
      strcpy(this.payload.subarray(0x28), title);
      // UNVERIFIED: original can overflow payload (+0x8) here (unbounded strcpy, X8)
      strcpy(this.payload.subarray(0x50), playerName);
      this.payload[0x63] = 0;
      wr16(this.payload, 0x64, sub_472c6e(word0));
      wr16(this.payload, 0x66, sub_472c6e(word1));
      // UNVERIFIED: original can overflow payload (+0x8) here (unbounded strcpy, X8)
      strcpy(this.payload.subarray(0x68), locationName);
      this.payload[0x71] = 0;
      wr16(this.payload, 0x72, sub_472c6e(word2));
      strcpy(this.payload.subarray(0x74), ro_u32(0x47696c));
      this.payload[0x7d] = 0;
      let len: any = strlen(longText);
      const maxLongLen = 0x36;
      if ((len >>> 0) > (maxLongLen >>> 0)) {
        strncpy(this.payload.subarray(0x7e), longText, maxLongLen);
        this.payload[0xb4] = 0;
      } else {
        strcpy(this.payload.subarray(0x7e), longText);
      }
      len = strlen(shortText);
      if ((len >>> 0) > 0x26) {
        strncpy(this.payload.subarray(0xb5), shortText, 0x26);
        this.payload[0xdb] = 0;
      } else {
        strcpy(this.payload.subarray(0xb5), shortText);
      }
      len = (strlen(this.payload.subarray(0xb5)) + 0xb7) | 0;
      this.payloadLength = len;
      return len;
    }

    // Original: sub_43f2f4 at 0x43f2f4
    // __fastcall (ecx = CBuffer256 this), plain ret. Builds a type-0x101 packet; length 2.
    /** Builds an empty type-0x101 message; length 2. */
    buildMsg101(): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x101));
      this.payloadLength = 0x2;
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Original: sub_43f328 at 0x43f328
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8). Builds a type-0x7b packet: htonl 0, htons 0,
    // htonl s0/s1; length 0x22.
    /** Builds a type-0x7b message with two htonl dwords; length 0x22. */
    buildMsg7b(value0: any, value1: any): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x7b));
      wr32(this.payload, 0x2, sub_472c2c(0x0));
      wr16(this.payload, 0x6, sub_472c6e(0x0));
      wr32(this.payload, 0x8, sub_472c2c(value0));
      wr32(this.payload, 0xc, sub_472c2c(value1));
      this.payloadLength = 0x22;
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
    }

    // Original: sub_43f386 at 0x43f386
    // __thiscall (ecx = CBuffer256 this), 4 stack slots (ret 0x10). Builds a type-0x78 packet: htonl 0, htons version
    // word 0x476972, htonl s0/s1, htons 0, strings s2/s3, htons 1; length 0x32.
    /** Builds a type-0x78 message with version, two dwords, player name and location; length 0x32. */
    buildMsg78(value0: any, value1: any, playerName: any, locationName: any): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x78));
      wr32(this.payload, 0x2, sub_472c2c(0x0));
      // X1 narrow read, see header
      wr16(this.payload, 0x6, sub_472c6e(hi16u(G.data_476970)));
      wr32(this.payload, 0x8, sub_472c2c(value0));
      wr32(this.payload, 0xc, sub_472c2c(value1));
      wr16(this.payload, 0x10, sub_472c6e(0x0));
      // UNVERIFIED: original can overflow payload (+0x8) here (unbounded strcpy, X8)
      strcpy(this.payload.subarray(0x12), playerName);
      this.payload[0x25] = 0;
      // UNVERIFIED: original can overflow payload (+0x8) here (unbounded strcpy, X8)
      strcpy(this.payload.subarray(0x26), locationName);
      this.payload[0x2f] = 0;
      wr16(this.payload, 0x30, sub_472c6e(0x1));
      this.payloadLength = 0x32;
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Original: sub_43f420 at 0x43f420
    // __fastcall (ecx = CBuffer256 this), plain ret. Builds a type-0x64 packet with htons word 1; length 4.
    /** Builds a type-0x64 message holding htons word 1; length 4. */
    buildMsg64(): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x64));
      wr16(this.payload, 0x2, sub_472c6e(0x1));
      this.payloadLength = 0x4;
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Original: sub_43f460 at 0x43f460
    // __thiscall (ecx = CBuffer256 this), 1 stack slot (ret 4). Builds a type-0x100 packet with htons word s0; length 4.
    /** Builds a type-0x100 message holding one htons word; length 4. */
    buildMsg100(word: any): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x100));
      wr16(this.payload, 0x2, sub_472c6e(word));
      this.payloadLength = 0x4;
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Original: sub_43f4f0 at 0x43f4f0
    // __fastcall (ecx = CBuffer256 this), plain ret. Builds a type-0x28 packet: htons 0, version word 0x476972, the four
    // words sub_442170(obj, 0..3) of the object returned by sub_414b40(app), and the low word of G.data_476970; length 0x10.
    /** Builds a type-0x28 message with version and four words from the app's object; length 0x10. */
    buildMsg28(): any {
      memset(this.payload, 0x0, 0x100);
      wr16(this.payload, 0x0, sub_472c6e(0x28));
      wr16(this.payload, 0x2, sub_472c6e(0x0));
      // X1 narrow read, see header
      wr16(this.payload, 0x4, sub_472c6e(hi16u(G.data_476970)));
      // Stack sharing: 0x43f52c `push 0` is not consumed by sub_414b40 (0 stack slots, _abi.json); it stays on
      // the stack and is popped by the first sub_442170 call (ret 4) as its s0.
      const config = G.data_477994.getConfig();
      // s0 = the 0 pushed @0x43f52c
      wr16(this.payload, 0x6, sub_472c6e(config.getUsageCounter(0x0)));
      wr16(this.payload, 0x8, sub_472c6e(config.getUsageCounter(0x1)));
      wr16(this.payload, 0xa, sub_472c6e(config.getUsageCounter(0x2)));
      wr16(this.payload, 0xc, sub_472c6e(config.getUsageCounter(0x3)));
      // the whole int32 slot is pushed
      // (_globals.md group 0x476970, width-4 read at 0x43f585); htons uses its low 16 bits.
      wr16(this.payload, 0xe, sub_472c6e(G.data_476970));
      this.payloadLength = 0x10;
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Original: sub_43f5a5 at 0x43f5a5
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8): s0 = source bytes, s1 = length. Clears the payload,
    // copies min(s1, 0x100) bytes (signed compare) of s0 into it and stores s1 (unclamped) as the payload length.
    // Returns the memcpy result (eax = dst).
    /** Clears the payload, copies up to 0x100 source bytes and stores the length. */
    loadRawPayload(srcBytes: any, length: any): any {
      const dst = this.payload;
      memset(dst, 0x0, 0x100);
      let copyLen: any = 0x100;
      if (!((length | 0) > copyLen)) {
        copyLen = length;
      }
      const result = memmove(dst, srcBytes, copyLen);
      this.payloadLength = length | 0;
      return result;
    }

    // Original: sub_43f5f0 at 0x43f5f0
    // __thiscall (ecx = CBuffer256 this), 1 stack slot (ret 4): s0 = destination byte buffer. Reader for type 0xb:
    // if length >= 5 and type == 0xb, copies the length-2 bytes after the type word into s0, terminates it and returns 1;
    // otherwise returns 0.
    /** Reads a type-0xb message's bytes after the type word into outText; returns 1 or 0. */
    readMsg0bText(outText: any): any {
      if (this.payloadLength < 0x5 || this.getMessageType() !== 0xb) {
        return 0;
      }
      memmove(outText, this.payload.subarray(0x2), (this.payloadLength + -0x2) | 0);
      outText[(this.payloadLength - 0x2) | 0] = 0;
      return 0x1;
    }

    // Original: sub_43f643 at 0x43f643
    // __thiscall (ecx = CBuffer256 this), 4 stack slots (ret 0x10): s0/s1 = int32 out-params (refs), s2/s3 = byte
    // buffers. Reader for type 0x3e (length >= 0xa): two ntohl dwords, a 0x14-byte block (terminated at [0x13]) and the
    // remaining length-0x1e bytes (terminated). Returns 1, or 0 if the packet does not match.
    /** Reads a type-0x3e message: two dwords, a 20-byte name and trailing text; returns 1 or 0. */
    readMsg3ePlayerInfo(outPlayerId: any, outValue: any, outName: any, outText: any): any {
      if (this.payloadLength < 0xa || this.getMessageType() !== 0x3e) {
        return 0;
      }
      outPlayerId.set(sub_472c26(rd32(this.payload, 0x2)));
      outValue.set(sub_472c26(rd32(this.payload, 0x6)));
      memmove(outName, this.payload.subarray(0xa), 0x14);
      outName[0x13] = 0;
      memmove(outText, this.payload.subarray(0x1e), (this.payloadLength + -0x1e) | 0);
      // UNVERIFIED: a length in 0xa..0x1d gives a negative index (byte before s3) and a huge memmove count; ported literally.
      outText[(this.payloadLength - 0x1e) | 0] = 0;
      return 0x1;
    }

    // Original: sub_43f6c6 at 0x43f6c6
    // __thiscall (ecx = CBuffer256 this), 3 stack slots (ret 0xc): s0 = int16 out-param (ref), s1/s2 = int32
    // out-params (refs). Reader for type 0x15 (length >= 0xb): ntohs word, two ntohl dwords. Returns 1 or 0.
    /** Reads a type-0x15 message: one word and two dwords; returns 1 or 0. */
    readMsg15(outWord: any, outValue0: any, outValue1: any): any {
      if (this.payloadLength < 0xb || this.getMessageType() !== 0x15) {
        return 0;
      }
      // ntohs reads only the low 16 bits of its dword slot, so the slot is the word [ebx+0xa].
      outWord.set(sub_472c98(rd16u(this.payload, 0x2)) & 0xffff);
      outValue0.set(sub_472c26(rd32(this.payload, 0x4)));
      outValue1.set(sub_472c26(rd32(this.payload, 0x8)));
      return 0x1;
    }

    // Original: sub_43f720 at 0x43f720
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8): s0 = int16 out-param (ref), s1 = int32 out-param (ref).
    // Reader for type 0x86 (length >= 8): ntohs word, ntohl dword. Returns 1 or 0.
    /** Reads a type-0x86 message: one word and one dword; returns 1 or 0. */
    readMsg86(outWord: any, outValue: any): any {
      if (this.payloadLength < 0x8 || this.getMessageType() !== 0x86) {
        return 0;
      }
      // ntohs reads only the low 16 bits of its dword slot, so the slot is the word [ebx+0xa].
      outWord.set(sub_472c98(rd16u(this.payload, 0x2)) & 0xffff);
      outValue.set(sub_472c26(rd32(this.payload, 0x4)));
      return 0x1;
    }

    // Original: sub_43f770 at 0x43f770
    // __thiscall (ecx = CBuffer256 this), 1 stack slot (ret 4): s0 = int32 out-param (ref). Reader for type 0x40
    // (length >= 6): one ntohl dword. Returns 1 or 0.
    /** Reads a type-0x40 message's dword; returns 1 or 0. */
    readMsg40(outPlayerId: any): any {
      if (this.payloadLength < 0x6 || this.getMessageType() !== 0x40) {
        return 0;
      }
      outPlayerId.set(sub_472c26(rd32(this.payload, 0x2)));
      return 0x1;
    }

    // Original: sub_43f7b0 at 0x43f7b0
    // __thiscall (ecx = CBuffer256 this), 5 stack slots (ret 0x14): s0/s1 = int32 out-params (refs), s2/s3/s4 = byte
    // buffers. Reader for type 0x3f (length >= 0x1e): two ntohl dwords and three strings (terminated at [0x13], [9],
    // [0x4f]). Returns 1 or 0.
    /** Reads a type-0x3f message: two dwords and three strings; returns 1 or 0. */
    readMsg3fPlayerInfo(outPlayerId: any, outValue: any, outName: any, outLocation: any, outText: any): any {
      if (this.payloadLength < 0x1e || this.getMessageType() !== 0x3f) {
        return 0;
      }
      outPlayerId.set(sub_472c26(rd32(this.payload, 0x2)));
      outValue.set(sub_472c26(rd32(this.payload, 0x6)));
      // UNVERIFIED: original can overflow s2 here (unbounded strcpy from received data, X8)
      strcpy(outName, this.payload.subarray(0xa));
      outName[0x13] = 0;
      // UNVERIFIED: original can overflow s3 here (unbounded strcpy from received data, X8)
      strcpy(outLocation, this.payload.subarray(0x1e));
      outLocation[0x9] = 0;
      // UNVERIFIED: original can overflow s4 here (unbounded strcpy from received data, X8)
      strcpy(outText, this.payload.subarray(0x28));
      outText[0x4f] = 0;
      return 0x1;
    }

    // Original: sub_43f833 at 0x43f833
    // thiscall (ecx = this, s0 = char* dst 0x26, s1 = int16* out, s2 = char* dst 0x50), ret 0xc (0x43f860/0x43f8a6).
    /** Reads two strings and a word from a type-0x7a message with sub-word 1; returns 1 or 0. */
    readMsg7aTexts(outText26: any, outWord: any, outText50: any): any {
      const buf = this.payload;                                  // payload +0x8..+0x107
      if (this.payloadLength < 0x4a) return 0;                       // jl → xor eax,eax
      if ((this.getMessageType() | 0) !== 0x7a) return 0;
      if ((Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8)) & 0xffff) !== 1) return 0;
      memmove(outText26, buf.subarray(0x28 - 8), 0x26);
      outText26[0x25] = 0;
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x50 - 8))));
      memmove(outText50, buf.subarray(0x52 - 8), 0x50);
      outText50[0x4f] = 0;
      return 1;
    }

    // Original: sub_43f8b0 at 0x43f8b0
    // thiscall (ecx = this, s0 = int16* out, s1 = char* dst 0x10), ret 0x8 (0x43f8dd/0x43f90d).
    /** Reads port and 16-byte host name from a type-0x7a message with sub-word 1; returns 1/0. */
    readMsg7aHostPort(outPort: any, outHostName: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x4a) return 0;
      if ((this.getMessageType() | 0) !== 0x7a) return 0;
      if ((Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8)) & 0xffff) !== 1) return 0;
      memmove(outHostName, buf.subarray(0x16 - 8), 0x10);
      outHostName[0xf] = 0;
      outPort.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x26 - 8))));
      return 1;
    }

    // Original: sub_43f910 at 0x43f910
    // thiscall (ecx = this per _abi.json Q10; s0..s9 out-params), ret 0x28 (0x43f93c/0x43f9ca). No direct call site.
    /** Reads a type-8 record (sub-word 0): id, words and five strings; returns 1 or 0. */
    readMsg08Record(outId: any, outWord0: any, outText0: any, outWord1: any, outWord2: any, outText1: any, outText2: any, outWord3: any, outText3: any, outText4: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x62) return 0;
      if ((this.getMessageType() | 0) !== 0x8) return 0;
      if ((Ordinal_WSOCK32_15(rd16u(buf, 0x30 - 8)) & 0xffff) !== 0) return 0;
      outId.set(Ordinal_WSOCK32_14(rd32(buf, 0xa - 8)) | 0);
      outWord0.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8))));
      // UNVERIFIED: original can overflow s2/s5/s6/s8/s9 here (unbounded strcpy from the payload, decision X8).
      strcpy(outText0, buf.subarray(0x10 - 8));
      outWord1.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x24 - 8))));
      outWord2.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x26 - 8))));
      strcpy(outText1, buf.subarray(0x28 - 8));
      strcpy(outText2, buf.subarray(0x34 - 8));
      outWord3.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x3e - 8))));
      strcpy(outText3, buf.subarray(0x40 - 8));
      strcpy(outText4, buf.subarray(0x68 - 8));
      return 1;
    }

    // Original: sub_43f9d0 at 0x43f9d0
    // thiscall (ecx = this per _abi.json Q10; s0, s1 = int16* out), ret 0x8 (0x43f9f7/0x43fa2a). No direct call site.
    /** Reads a type-7 message word, plus a second word when the flag dword is 1; returns 1/0. */
    readMsg07Words(outWord: any, outOptionalWord: any): any {
      const buf = this.payload;
      outOptionalWord.set(0);
      if (this.payloadLength < 0x8) return 0;
      if ((this.getMessageType() | 0) !== 0x7) return 0;                // else xor eax,eax; ret 0x8
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));
      if ((Ordinal_WSOCK32_14(rd32(buf, 0xc - 8)) | 0) === 1) {
        outOptionalWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x10 - 8))));
      }
      return 1;
    }

    // Original: sub_43fa30 at 0x43fa30
    // thiscall (ecx = this per _abi.json Q10; s0 = int16* out), ret 0x4 (0x43fa4f/0x43fa67). No direct call site.
    /** Reads the word at +0x30 of a type-8 message; returns 1 or 0. */
    readMsg08Word(outWord: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x2a) return 0;
      if ((this.getMessageType() | 0) !== 0x8) return 0;
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x30 - 8))));
      return 1;
    }

    // Original: sub_43fa70 at 0x43fa70
    // thiscall (ecx = this, s0 = int16* out), ret 0x4 (0x43fa8f/0x43faa7).
    /** Reads the word of a type-0x16 message; returns 1 or 0. */
    readMsg16Word(outWord: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x4) return 0;
      if ((this.getMessageType() | 0) !== 0x16) return 0;
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));
      return 1;
    }

    // Original: sub_43fab0 at 0x43fab0
    // thiscall (ecx = this, s0 = char* dst, s1 = int16* out), ret 0x8 (0x43fad7/0x43fb0f).
    /** Reads a type-6 message's string and optional word (default 0x2a08); returns 1 or 0. */
    readMsg06TextAndPort(outText: any, outPort: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x6) return 0;
      if ((this.getMessageType() | 0) !== 0x6) return 0;
      // UNVERIFIED: original can overflow s0 here (unbounded strcpy from the payload, decision X8).
      strcpy(outText, buf.subarray(0xa - 8));
      outPort.set(0x2a08);
      if (this.payloadLength > 0x14) {
        outPort.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x1b - 8))));
      }
      return 1;
    }

    // Original: sub_43fb12 at 0x43fb12
    // thiscall (ecx = this, s0 = char* dst (0x11 bytes written), s1 = int32* out), ret 0x8 (0x43fb31/0x43fb65).
    /** Reads a type-0x2b message: 16-char string and a word; returns 1 or 0. */
    readMsg2b(outText: any, outWord: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x14) return 0;
      if ((this.getMessageType() | 0) !== 0x2b) return 0;
      strncpy(outText, buf.subarray(0xa - 8), 0x10);
      outText[0x10] = 0;
      outWord.set(Ordinal_WSOCK32_15(rd16u(buf, 0x1b - 8)) & 0xffff);
      return 1;
    }

    // Original: sub_43fb68 at 0x43fb68
    // thiscall (ecx = this, s0 = char* dst (0x32 bytes written), s1 = char* dst (0x11 bytes written), s2 = int32* out),
    /** Reads a type-0x2a message: two strings and a word; returns 1 or 0. */
    readMsg2a(outText49: any, outText16: any, outWord: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x46) return 0;
      if ((this.getMessageType() | 0) !== 0x2a) return 0;
      strncpy(outText49, buf.subarray(0xa - 8), 0x31);
      outText49[0x31] = 0;
      strncpy(outText16, buf.subarray(0x3c - 8), 0x10);
      outText16[0x10] = 0;
      outWord.set(Ordinal_WSOCK32_15(rd16u(buf, 0x4d - 8)) & 0xffff);
      return 1;
    }

    // Original: sub_43fbd4 at 0x43fbd4
    // thiscall (ecx = this, s0 = int16* out, s1 = int32* out), ret 0x8 (0x43fbf3/0x43fc18).
    /** Reads a type-0x79 message: one word and one dword; returns 1 or 0. */
    readMsg79(outWord: any, outValue: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0xc) return 0;
      if ((this.getMessageType() | 0) !== 0x79) return 0;
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8))));
      outValue.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);
      return 1;
    }

    // Original: sub_43fc20 at 0x43fc20
    // thiscall (ecx = this per _abi.json Q10; s0, s1 = int32* out), ret 0x8 (0x43fc3f/0x43fc63). No direct call site.
    /** Reads a type-5 message's two dwords (+0xe then +0xa); returns 1 or 0. */
    readMsg05(outValueE: any, outValueA: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0xa) return 0;
      if ((this.getMessageType() | 0) !== 0x5) return 0;
      outValueE.set(Ordinal_WSOCK32_14(rd32(buf, 0xe - 8)) | 0);
      outValueA.set(Ordinal_WSOCK32_14(rd32(buf, 0xa - 8)) | 0);
      return 1;
    }

    // Original: sub_43fc66 at 0x43fc66
    // thiscall (ecx = this; s0 = int32* out, s1/s3/s6/s7/s9 = int16* out, s2/s4/s5/s8/s10/s11/s12 = char* dst),
    /** Reads a full type-0x7a game record into thirteen out-params; returns 1 or 0. */
    readMsg7aGameRecord(outGameId: any, outWord0: any, outHostName: any, outPort: any, outText40: any, outPlayerName: any, outWord1: any, outWord2: any, outLocation: any, outWord3: any, outText10: any, outDescription: any, outComment: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x79) return 0;
      if ((this.getMessageType() | 0) !== 0x7a) return 0;               // else xor eax,eax; ret 0x34
      outGameId.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);
      outWord0.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x14 - 8))));
      memmove(outHostName, buf.subarray(0x16 - 8), 0x10);
      outHostName[0xf] = 0;
      outPort.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x26 - 8))));
      memmove(outText40, buf.subarray(0x28 - 8), 0x28);
      outText40[0x27] = 0;
      memmove(outPlayerName, buf.subarray(0x50 - 8), 0x14);
      outPlayerName[0x13] = 0;
      outWord1.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x64 - 8))));
      outWord2.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x66 - 8))));
      memmove(outLocation, buf.subarray(0x68 - 8), 0xa);
      outLocation[0x9] = 0;
      outWord3.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x72 - 8))));
      // UNVERIFIED: original can overflow s10 here (unbounded strcpy from the payload, decision X8).
      strcpy(outText10, buf.subarray(0x74 - 8));
      outText10[0x9] = 0;
      // UNVERIFIED: original can overflow s11 here (unbounded strcpy from the payload, decision X8).
      strcpy(outDescription, buf.subarray(0x7e - 8));
      outDescription[0x35] = 0;
      memmove(outComment, buf.subarray(0xb5 - 8), 0x27);
      outComment[0x27] = 0;
      if (ult(strlen(outComment), 1)) {
        strcpy(outComment, outText40);
      }
      return 1;
    }

    // Original: sub_43fd95 at 0x43fd95
    // thiscall (ecx = this, s0 = int16* out), ret 0x4 (0x43fdc0/0x43fdd8).
    /** Reads the word at +0xe of a type-0x7a/0x7b message; returns 1 or 0. */
    readMsg7aOr7bSubWord(outWord: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x8) return 0;
      if ((this.getMessageType() | 0) !== 0x7a && (this.getMessageType() | 0) !== 0x7b) return 0;
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8))));
      return 1;
    }

    // Original: sub_43fde0 at 0x43fde0
    // thiscall (ecx = this, s0 = int32* out, s1 = char* dst 0x10, s2 = int16* out), ret 0xc (0x43fdff/0x43fe3c).
    /** Reads game id, 16-byte host name and port from a type-0x7b message; returns 1 or 0. */
    readMsg7bHostKey(outGameId: any, outHostName: any, outPort: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x22) return 0;
      if ((this.getMessageType() | 0) !== 0x7b) return 0;
      outGameId.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);
      memmove(outHostName, buf.subarray(0x18 - 8), 0x10);
      outHostName[0xf] = 0;
      outPort.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x28 - 8))));
      return 1;
    }

    // Original: sub_43fe40 at 0x43fe40
    // thiscall (ecx = this, s0 = int32* out), ret 0x4 (0x43fe6b/0x43fe82).
    /** Reads the dword at +0xa of a message typed 0x78..0x7f; returns 1 or 0. */
    readMsg78to7fDword(outValue: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x6) return 0;
      if ((this.getMessageType() | 0) < 0x78) return 0;
      if ((this.getMessageType() | 0) > 0x7f) return 0;                 // else xor eax,eax; ret 0x4
      outValue.set(Ordinal_WSOCK32_14(rd32(buf, 0xa - 8)) | 0);
      return 1;
    }

    // Original: sub_43fe85 at 0x43fe85
    // thiscall (ecx = this, s0, s1 = int32* out), ret 0x8 (0x43fea4/0x43fec8).
    /** Reads a type-0x7c message's two dwords; returns 1 or 0. */
    readMsg7c(outValue0: any, outValue1: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x10) return 0;
      if ((this.getMessageType() | 0) !== 0x7c) return 0;
      outValue0.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);
      outValue1.set(Ordinal_WSOCK32_14(rd32(buf, 0x14 - 8)) | 0);
      return 1;
    }

    // Original: sub_43fed0 at 0x43fed0
    // thiscall (ecx = this, s0, s1 = int16* out), ret 0x8 (0x43feef/0x43ff15).
    /** Reads a type-0x65 message's two words; returns 1 or 0. */
    readMsg65Words(outWord0: any, outWord1: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x6) return 0;
      if ((this.getMessageType() | 0) !== 0x65) return 0;
      outWord0.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));
      outWord1.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xc - 8))));
      return 1;
    }

    // Original: sub_43ff18 at 0x43ff18
    // thiscall (ecx = this, s0 = int16* out), ret 0x4 (0x43ff39/0x43ff51).
    /** Reads the word of a type-0x100 message; returns 1 or 0. */
    readMsg100Word(outWord: any): any {
      const buf = this.payload;
      if (this.payloadLength < 0x4) return 0;
      if ((this.getMessageType() | 0) !== 0x100) return 0;
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));
      return 1;
    }

    // Original: sub_43ff54 at 0x43ff54
    // __thiscall (ecx = this, @0x43ff58), 1 stack slot (ret 4): s0 = int32 out-param.
    // If length >= 4 and the message type (sub_41f040) is in 0x3c..0x40, stores ntohl(dword +0xa) to *s0 and returns 1;
    // otherwise returns 0.
    /** Reads the dword at +0xa of a message typed 0x3c..0x40; returns 1 or 0. */
    readMsg3cTo40PlayerId(outPlayerId: any): any {
      if (this.payloadLength < 0x4) {
        return 0;
      }
      let value: any = this.getMessageType();
      if (value < 0x3c) {
        return 0;
      }
      value = this.getMessageType();
      if (value > 0x40) {
        return 0;
      }
      value = Ordinal_WSOCK32_14(rd32(this.payload, 0x2));
      outPlayerId.set(value);
      return 1;
    }

    // Original: sub_43ffa0 at 0x43ffa0
    // __thiscall (ecx = this, @0x43ffa4), 2 stack slots (ret 8): s0, s1 = int32 out-params.
    // If length >= 0xa and the message type (sub_41f040) is 0x29, stores ntohl(dword +0xa) to *s0 and
    // ntohl(dword +0xe) to *s1 and returns 1; otherwise returns 0.
    /** Reads a type-0x29 message's two dwords; returns 1 or 0. */
    readMsg29(outValue0: any, outValue1: any): any {
      if (this.payloadLength < 0xa) {
        return 0;
      }
      let value: any = this.getMessageType();
      if (value !== 0x29) {
        return 0;
      }
      value = Ordinal_WSOCK32_14(rd32(this.payload, 0x2));
      outValue0.set(value);
      value = Ordinal_WSOCK32_14(rd32(this.payload, 0x6));
      outValue1.set(value);
      return 1;
    }

    // Original: sub_43ffe6 at 0x43ffe6
    // __thiscall (ecx = this, spilled to [ebp-4] @0x43ffea), 1 stack slot (ret 4): s0 = host-order int32.
    // Stores htonl(s0) as the dword at +0xa of the payload.
    /** Overwrites the payload dword at +0xa with htonl(value). */
    patchPayloadDwordAt0a(value: any): any {
      const netValue = Ordinal_WSOCK32_8(value);
      wr32(this.payload, 0x2, netValue);
      // _abi.json returns "none". (At the ret 0x43fffe eax still holds the htonl result from 0x43fff0.)
      return;                                             // eax not set: original returns caller's stale eax
    }

    // Original: sub_4421d0 at 0x4421d0
    // __thiscall (ecx = this, spilled to [ebp-4] @0x4421d4), no stack slots (plain ret). Returns the length +0x108.
    /** Returns the payload length at +0x108. */
    getPayloadLength(): any {
      return this.payloadLength;
    }

    // Original: sub_4421f0 at 0x4421f0
    // __thiscall (ecx = this, spilled to [ebp-4] @0x4421f4), no stack slots (plain ret). Returns this+0x8, the start
    // of the payload byte buffer (§12b: a pointer to the start of a byte buffer is the Uint8Array itself).
    /** Returns the payload byte buffer (+0x8). */
    getPayloadBytes(): any {
      return this.payload;
    }
}

