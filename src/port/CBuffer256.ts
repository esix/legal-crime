// CBuffer256 (part 1) — vtable 0x48d6b8, base CRefItem (0x477800), size 0x11c (Network.md "CBuffer256";
// _layouts.json "CBuffer256"). Fields: +0x8 u8[0x100] message payload (network byte order, union per message
// type, Network.md open question 1 → byte array), +0x108 i32 payload length, +0x10c i8[0x10] address copy.
// Payload accesses go through rd16u/rd32/wr16/wr32 on field_0x8 at (original offset - 8) (§12b).
// WSOCK32 import thunks are called by import name (_abi.json notes on the thunks, as CCListCommunication_part3.js):
// sub_472c98 = WSOCK32 #15 ntohs, sub_472c26 = #14 ntohl, sub_472c6e = #9 htons, sub_472c2c = #8 htonl.
// A `push dword` whose low 16 bits are the only part ntohs/htons uses is ported as the 16-bit read (decision X1).
// The word at 0x476972 is the high half of the int32 property G.data_476970 (_globals.md 0x476970).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CBuffer256_part2.js — CBuffer256 (vtable 0x48d6b8) message builders / readers, batch N_43edc7.
// Strict port of: sub_43edc7, sub_43ee10, sub_43ee63, sub_43efd4, sub_43f020, sub_43f2f4, sub_43f328, sub_43f386,
// sub_43f420, sub_43f460, sub_43f4f0, sub_43f5a5, sub_43f5f0, sub_43f643, sub_43f6c6, sub_43f720, sub_43f770,
// sub_43f7b0.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Representations used in this file (Network.md §CBuffer256; _layouts.json CBuffer256):
//  - `this` (ecx) is a CBuffer256: field_0x8 = u8[0x100] payload block (Uint8Array), field_0x108 = int32 payload
//    length. Every access at this+N with 8 <= N < 0x108 is the byte offset N-8 of field_0x8; word/dword stores and
//    loads go through wr16/wr32/rd32 (§12b). `lea r, [this+N]` passed as a char* is field_0x8.subarray(N-8).
//  - sub_472c6e = WSOCK32 ordinal 9 (htons), sub_472c2c = ordinal 8 (htonl), sub_472c26 = ordinal 14 (ntohl),
//    sub_472c98 = ordinal 15 (ntohs): import thunks (_abi.json notes), stdcall, 1 slot each. htons/ntohs results
//    are stored as words (only ax used).
//  - `push dword ptr [0x476972]` (htons argument) is the high word of the int32 global G.data_476970
//    (_globals.md 0x476970: hi16 = word 0x476972). htons reads only the low 16 bits of its slot (decision X1), so
//    the slot is passed as hi16u(G.data_476970); the upper 16 bits of the original slot are bytes 0x476974..0x476975
//    of the read-only string "%ld" and do not influence the result (same as free_43d879.js).
//  - `push dword ptr [0x47696c]` is a read-only pointer (file fixup → 0x47695d, _globals.md 0x47696c), passed as
//    the image VA ro_u32(0x47696c) (§4).
//  - `mov ecx, 0x4a0cc0; call sub_467000` = the string-table object G.data_4a0cc0 (_globals.md 0x4a0cc0).
//  - Payload dwords pushed to ntohl (`push dword ptr [ebx+N]`) are read literally as rd32(field_0x8, N-8). A dword
//    pushed to ntohs is read as rd16u(field_0x8, N-8): ntohs reads only the low 16 bits (decision X1), as in
//    CBuffer256_part1.js / CBuffer256_part3.js.
//  - Scalar out-params written by the readers (`mov ecx, [ebp+K]; mov dword/word [ecx], eax`) are refs (§4); the
//    char* out-params are byte arrays indexed directly.
//  - X8: strcpy into the 0x100-byte payload block or into the caller's buffers is unbounded in the original; an
//    overflow past the end of the JS byte array cannot reproduce the corruption of the neighbouring memory.
//
// CBuffer256 (part 3) — vtable 0x48d6b8, base CRefItem (0x477800), size 0x11c (Network.md §CBuffer256).
// Message-payload readers: each checks the payload length (+0x108, signed jl) and the message type
// (sub_41f040 = ntohs of word +0x8), then copies the record fields out through pointer params.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Representation notes (apply to every function in this file):
//  - The payload +0x8..+0x107 is field_0x8, a 256-byte array (Network.md "embedded byte[0x100]");
//    `this + X` inside it is byte offset X-8 of field_0x8. Narrow/dword reads go through rd16u/rd32
//    (§12b); `lea r, [this+X]` passed to a CRT block shim is field_0x8.subarray(X-8) (§12b, aliases).
//  - WSOCK32 import thunks are called by API name, as in free_443ae4.js / CCListCommunication_part1.js:
//    `call sub_472c98` (thunk 0x472c98: jmp [0x401e08]) → Ordinal_WSOCK32_15 ntohs, `call sub_472c26` (thunk
//    0x472c26: jmp [0x401dbc]) → Ordinal_WSOCK32_14 ntohl (host-layer.md IAT table; host/wsock.js).
//    `push dword [this+X]; call sub_472c98`: ntohs reads only the low 16 bits of the pushed dword, so the
//    argument is the 16-bit read rd16u (decision X1). ntohl gets the full dword (rd32).
//  - Out-params written with `mov word [ecx], ax` are refs (§4) and receive the int16 value (PseudoC types them
//    int16_t*); `mov dword [ecx], eax` refs receive the int32 value. char* destinations are byte views
//    (Int8Array/Uint8Array or subarray of one), written by index (`mov byte [p+n], 0` → p[n] = 0).
//
// CBuffer256 (part 4) — vtable 0x48d6b8, base CRefItem 0x477800, size 0x11c (Network.md "CBuffer256";
// _layouts.json "CBuffer256"): +0x8 u8[0x100] message payload (network byte order, union per message type),
// +0x108 i32 payload length, +0x10c i8[0x10].
// Readers sub_43ff54 / sub_43ffa0, writer sub_43ffe6, the deleting dtor sub_442140 (vtable slot +0x0) and the
// two accessors sub_4421d0 (+0x108 length) / sub_4421f0 (+0x8 payload pointer).
// The payload is a raw byte buffer (Uint8Array field_0x8), so the dword at this+0xa is rd32/wr32(field_0x8, 0x2)
// (§12b raw buffers). WSOCK32 import thunks are called by import name (as CCListCommunication_part3.js does):
// sub_472c26 = jmp [0x401dbc] WSOCK32 #14 ntohl; sub_472c2c = jmp [0x401dc0] WSOCK32 #8 htonl (_abi.json notes
// on those thunks; ghidra names them sub.WSOCK32.DLL_ntohl / sub.WSOCK32.DLL_htonl).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { hi16u, i16, lo16s, rd16u, rd32, ult, wr16, wr32 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_14, Ordinal_WSOCK32_15, Ordinal_WSOCK32_8, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { sub_472c26, sub_472c2c, sub_472c6e, sub_472c98 } from "./_stubs.js";
import { CRefItem, setClass } from "./classes.ts";
import { sub_469170, sub_4691c0, sub_469210, sub_469274, sub_469380, sub_46af0c, sub_46b37c } from "./crt.js";
// </imports>

// vtable 0x48d6b8
export class CBuffer256 extends CRefItem {
    // Port of sub_442140 — PseudoC-result/sub_442140.c; ghidra (absent); disasm 0x442140
    // CBuffer256 deleting dtor (vtable 0x48d6b8 slot +0x0). __thiscall (ecx = this, @0x442144), 1 stack slot (ret 4):
    // s0 = flags.
    destroy(flags: any): any {
        this.destructBuffer256();                                  // 0x44214a..0x44214c: mov ecx, ebx; call sub_43e650 (dtor)
        if ((flags & 0x1) !== 0) {                           // 0x442151..0x442155: test byte [ebp+8], 1; je 0x442160
          sub_46af0c(this);                                // 0x442157..0x44215d: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      return this;                                         // 0x442160: mov eax, ebx; ret 4
    }

    // Port of sub_43e618 — PseudoC-result/sub_43e618.c; ghidra fcn.0043e618.c; disasm 0x43e618
    // Ctor. __thiscall, no stack params. CRefItem ctor (tag 0), vtable 0x48d6b8, length = 0, payload zeroed. Returns this.
    /** Constructor (CBuffer256). */
    initBuffer256(): any {
      this.initRefItem(0);                                 // 0x43e61e..0x43e622: push 0; mov ecx, ebx; call sub_4176c0
      setClass(this, CBuffer256);                             // 0x43e627: mov dword [ebx], 0x48d6b8
      this.field_0x108 = 0;                                // 0x43e62d..0x43e62f: xor eax, eax; mov [ebx+0x108], eax
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43e635..0x43e63f: push 0x100; push eax; lea eax, [ebx+8]; push eax; call sub_46b37c
      return this;                                         // 0x43e647: mov eax, ebx
    }

    // Port of sub_43e650 — PseudoC-result/sub_43e650.c; ghidra fcn.0043e650.c; disasm 0x43e650
    // Dtor (non-deleting). __thiscall, no stack params. Restores vtable 0x48d6b8, then the CRefItem dtor; returns its eax.
    /** Destructor (CBuffer256); does not free the object. */
    destructBuffer256(): any {
      setClass(this, CBuffer256);                             // 0x43e65a: mov dword [eax], 0x48d6b8
      return this.destructRefItem();                             // 0x43e660..0x43e662: mov ecx, eax; call sub_417710
    }

    // Port of sub_4191e0 — PseudoC-result/sub_4191e0.c; ghidra fcn.004191e0.c; disasm 0x4191e0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = 16-byte source. memmove(this+0x10c, s0, 0x10); returns the
    // memmove result (dst = this+0x10c).
    /** Copies a 16-byte peer address (SOCKADDR_IN) into +0x10c. */
    setPeerAddress(sockAddr: any): any {
      // 0x4191e7..0x4191f5: push 0x10; push [ebp+0x8]; eax = [ebp-0x4] + 0x10c; push eax; call sub_469380
      const eax = sub_469380(this.field_0x10c, sockAddr, 0x10);
      return eax;                                         // 0x4191fa..0x419200: add esp, 0xc; ret 4 (eax = dst)
    }

    // Port of sub_41f040 — PseudoC-result/sub_41f040.c; ghidra fcn.0041f040.c; disasm 0x41f040
    // __thiscall, no stack params. Message type: length +0x108 == 0 → -1, else ntohs(word +0x8) & 0xffff.
    /** Returns ntohs of the payload type word, or -1 when the payload is empty. */
    getMessageType(): any {
      if (this.field_0x108 === 0) {                        // 0x41f04a..0x41f051: cmp dword [eax+0x108], 0; jne 0x41f05a
        return -1;                                        // 0x41f053..0x41f058: mov eax, 0xffffffff; jmp 0x41f067
      }
      // 0x41f05a..0x41f05d: push dword [eax+0x8]; call sub_472c98 (ntohs; low 16 bits = payload word +0x8, X1)
      const r = Ordinal_WSOCK32_15(rd16u(this.field_0x8, 0x0));
      return r & 0xffff;                                  // 0x41f062: and eax, 0xffff
    }

    // Port of sub_43e670 — PseudoC-result/sub_43e670.c; ghidra fcn.0043e670.c; disasm 0x43e670
    // __thiscall, 3 stack slots (ret 0xc): s0 = int32 id, s1 = char* name, s2 = int16 port (low word read with movsx).
    // Returns 1 when the message is type 0x7a/0x7b, length >= 0x1e, ntohl(+0x10) == s0, the 16 name bytes (type 0x7a:
    // +0x16, type 0x7b: +0x18) compare equal to s1 and ntohs(type 0x7a: +0x26, 0x7b: +0x28) == s2; else 0.
    /** Returns 1 if a 0x7a/0x7b message carries the given game id, 16-byte host name and port. */
    matchesGameHostKey(gameId: any, hostName: any, port: any): any {
      const var_10 = new Uint8Array(0x10);                // [ebp-0x10..ebp-0x1]: char[0x10] stack local (fully written before use)
      let eax: any;
      if (this.field_0x108 < 0x1e) {                       // 0x43e679..0x43e680: cmp dword [ebx+0x108], 0x1e; jl 0x43e756 (signed)
        return 0;                                         // 0x43e756..0x43e75c: xor eax, eax; ret 0xc
      }
      eax = this.getMessageType();                              // 0x43e686..0x43e688: mov ecx, ebx; call sub_41f040
      if (eax !== 0x7a) {                                 // 0x43e68d..0x43e690: cmp eax, 0x7a; je 0x43e6a2
        eax = this.getMessageType();                            // 0x43e692..0x43e694: mov ecx, ebx; call sub_41f040
        if (eax !== 0x7b) {                               // 0x43e699..0x43e69c: cmp eax, 0x7b; jne 0x43e756
          return 0;
        }
      }
      eax = this.getMessageType();                              // 0x43e6a2..0x43e6a4: mov ecx, ebx; call sub_41f040
      if (eax === 0x7a) {                                 // 0x43e6a9..0x43e6ac: cmp eax, 0x7a; jne 0x43e70a
        // 0x43e6ae..0x43e6b1: push dword [ebx+0x10]; call sub_472c26 (ntohl)
        eax = Ordinal_WSOCK32_14(rd32(this.field_0x8, 0x8));
        if ((eax | 0) !== (gameId | 0)) {                     // 0x43e6b6..0x43e6b9: cmp eax, [ebp+0x8]; jne 0x43e756
          return 0;
        }

        // 0x43e6bf..0x43e6c9: push 0x10; lea eax, [ebx+0x16]; push eax; lea eax, [ebp-0x10]; push eax; call sub_469380
        sub_469380(var_10, this.field_0x8.subarray(0xe), 0x10);
        // 0x43e6d1..0x43e6d8: push [ebp+0xc]; lea eax, [ebp-0x10]; push eax; call sub_4691c0 (strcmp)
        // UNVERIFIED: the 16-byte local has no guaranteed NUL; the original strcmp then reads the stack above it
        // (saved registers); JS has no adjacent memory (cbyte throws there).
        eax = sub_4691c0(var_10, hostName);
        if (eax !== 0) {                                  // 0x43e6e0..0x43e6e2: test eax, eax; jne 0x43e756
          return 0;
        }
        const t = lo16s(port);                              // 0x43e6e4..0x43e6e8: movsx eax, word [ebp+0x10]; push eax
        // 0x43e6e9..0x43e6ec: push dword [ebx+0x26]; call sub_472c98 (ntohs; low 16 bits = payload word +0x26, X1)
        const ecx_1 = Ordinal_WSOCK32_15(rd16u(this.field_0x8, 0x1e)) & 0xffff; // 0x43e6f1..0x43e6f3: mov ecx, eax; and ecx, 0xffff
        if (t !== ecx_1) {                                // 0x43e6f9..0x43e6fc: pop eax; cmp eax, ecx; jne 0x43e756
          return 0;
        }
        return 1;                                         // 0x43e6fe..0x43e707: mov eax, 1; ret 0xc
      }
      // 0x43e70a..0x43e70d: push dword [ebx+0x10]; call sub_472c26 (ntohl)
      eax = Ordinal_WSOCK32_14(rd32(this.field_0x8, 0x8));
      if ((eax | 0) !== (gameId | 0)) {                       // 0x43e712..0x43e715: cmp eax, [ebp+0x8]; jne 0x43e756
        return 0;
      }
      // 0x43e717..0x43e721: push 0x10; lea eax, [ebx+0x18]; push eax; lea eax, [ebp-0x10]; push eax; call sub_469380
      sub_469380(var_10, this.field_0x8.subarray(0x10), 0x10);
      // 0x43e729..0x43e730: push [ebp+0xc]; lea eax, [ebp-0x10]; push eax; call sub_4691c0 (strcmp)
      // UNVERIFIED: as above, strcmp can read past the 16-byte local in the original.
      eax = sub_4691c0(var_10, hostName);
      if (eax !== 0) {                                    // 0x43e738..0x43e73a: test eax, eax; jne 0x43e756
        return 0;
      }
      const t2 = lo16s(port);                               // 0x43e73c..0x43e740: movsx eax, word [ebp+0x10]; push eax
      // 0x43e741..0x43e744: push dword [ebx+0x28]; call sub_472c98 (ntohs; low 16 bits = payload word +0x28, X1)
      const ecx_2 = Ordinal_WSOCK32_15(rd16u(this.field_0x8, 0x20)) & 0xffff; // 0x43e749..0x43e74b: mov ecx, eax; and ecx, 0xffff
      if (t2 === ecx_2) {                                 // 0x43e751..0x43e754: pop eax; cmp eax, ecx; je 0x43e6fe
        return 1;                                         // 0x43e6fe..0x43e707: mov eax, 1; ret 0xc
      }
      return 0;                                           // 0x43e756..0x43e75c: xor eax, eax; ret 0xc
    }

    // Port of sub_43e760 — PseudoC-result/sub_43e760.c; ghidra: no fcn.0043e760.c (not decompiled); disasm 0x43e760
    // __thiscall (ecx per _abi.json Q10), 1 stack slot (ret 4): s0 = int32 id. Returns 1 when length >= 0x5c, the type
    // is 8 and ntohl(+0xa) == s0; else 0.
    /** Returns 1 if this is a type-8 message (len >= 0x5c) whose dword +0xa equals id. */
    isMsg08ForId(id: any): any {
      if (this.field_0x108 < 0x5c) {                       // 0x43e766..0x43e76d: cmp dword [ebx+0x108], 0x5c; jl 0x43e788 (signed)
        return 0;                                         // 0x43e788..0x43e78c: xor eax, eax; ret 4
      }
      let eax: any = this.getMessageType();                          // 0x43e76f..0x43e771: mov ecx, ebx; call sub_41f040
      if (eax !== 0x8) {                                  // 0x43e776..0x43e779: cmp eax, 0x8; jne 0x43e788
        return 0;
      }
      // 0x43e77b..0x43e77e: push dword [ebx+0xa]; call sub_472c26 (ntohl)
      eax = Ordinal_WSOCK32_14(rd32(this.field_0x8, 0x2));
      if ((eax | 0) === (id | 0)) {                       // 0x43e783..0x43e786: cmp eax, [ebp+0x8]; je 0x43e78f
        return 1;                                         // 0x43e78f..0x43e796: mov eax, 1; ret 4
      }
      return 0;                                           // 0x43e788..0x43e78c: xor eax, eax; ret 4
    }

    // Port of sub_43e7a0 — PseudoC-result/sub_43e7a0.c; ghidra fcn.0043e7a0.c; disasm 0x43e7a0
    // Builder, type 0x7e. __thiscall, 1 stack slot (ret 4): s0 = int32 → htonl at +0xa. Length 6.
    /** Builds a type-0x7e message holding one htonl dword; length 6. */
    buildMsg7e(value: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43e7a6..0x43e7b1: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x7e));  // 0x43e7b6..0x43e7bd: push 0x7e; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr32(this.field_0x8, 0x2, Ordinal_WSOCK32_8(value));    // 0x43e7c1..0x43e7c9: push [ebp+0x8]; call sub_472c2c (htonl); mov dword [ebx+0xa], eax
      this.field_0x108 = 0x6;                              // 0x43e7cc: mov dword [ebx+0x108], 0x6
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;                                             // 0x43e7d6..0x43e7db: add esp, 0xc; ret 4
    }

    // Port of sub_43e7e0 — PseudoC-result/sub_43e7e0.c; ghidra fcn.0043e7e0.c; disasm 0x43e7e0
    // Builder, type 0x80. __thiscall, 3 stack slots (ret 0xc): s0/s1/s2 = int32 → htonl at +0xe/+0x12/+0x16. Length 0x12.
    /** Builds a type-0x80 message with the version word and three htonl dwords; length 0x12. */
    buildMsg80(value0: any, value1: any, value2: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43e7e6..0x43e7f1: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x80));  // 0x43e7f6..0x43e800: push 0x80; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr16(this.field_0x8, 0x2, Ordinal_WSOCK32_9(0));     // 0x43e804..0x43e80b: push 0; call sub_472c6e (htons); mov word [ebx+0xa], ax
      // 0x43e80f..0x43e81a: push dword [0x476972]; call sub_472c6e (htons; low 16 bits = word 0x476972, X1); mov word [ebx+0xc], ax
      wr16(this.field_0x8, 0x4, Ordinal_WSOCK32_9(hi16u(G.data_476970)));
      wr32(this.field_0x8, 0x6, Ordinal_WSOCK32_8(value0));    // 0x43e81e..0x43e826: push [ebp+0x8]; call sub_472c2c (htonl); mov dword [ebx+0xe], eax
      wr32(this.field_0x8, 0xa, Ordinal_WSOCK32_8(value1));    // 0x43e829..0x43e831: push [ebp+0xc]; call sub_472c2c (htonl); mov dword [ebx+0x12], eax
      wr32(this.field_0x8, 0xe, Ordinal_WSOCK32_8(value2));    // 0x43e834..0x43e83c: push [ebp+0x10]; call sub_472c2c (htonl); mov dword [ebx+0x16], eax
      this.field_0x108 = 0x12;                             // 0x43e83f: mov dword [ebx+0x108], 0x12
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;                                             // 0x43e849..0x43e84e: add esp, 0xc; ret 0xc
    }

    // Port of sub_43e9e6 — PseudoC-result/sub_43e9e6.c; ghidra fcn.0043e9e6.c; disasm 0x43e9e6
    // Builder, type 0x3e. __thiscall, 4 stack slots (ret 0x10): s0 = int32 (+0xa), s1 = int32 (+0x12), s2 = char* copied
    // to +0x16 (terminator forced at +0x29), s3 = char* copied to +0x2a (terminator forced at +0x33).
    // Length = strlen(+0x2a) + 0x22, also returned.
    /** Builds a type-0x3e message with id, value, player name and location; returns length. */
    buildMsg3ePlayerInfo(playerId: any, value: any, playerName: any, locationName: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43e9ed..0x43e9f8: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x3e));  // 0x43e9fd..0x43ea04: push 0x3e; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr32(this.field_0x8, 0x2, Ordinal_WSOCK32_8(playerId));    // 0x43ea08..0x43ea10: push [ebp+0x8]; call sub_472c2c (htonl); mov dword [ebx+0xa], eax
      wr32(this.field_0x8, 0x6, Ordinal_WSOCK32_8(0));     // 0x43ea13..0x43ea1a: push 0; call sub_472c2c (htonl); mov dword [ebx+0xe], eax
      wr32(this.field_0x8, 0xa, Ordinal_WSOCK32_8(value));    // 0x43ea1d..0x43ea25: push [ebp+0xc]; call sub_472c2c (htonl); mov dword [ebx+0x12], eax
      // 0x43ea28..0x43ea2f: push [ebp+0x10]; lea eax, [ebx+0x16]; push eax; call sub_469210 (strcpy)
      // UNVERIFIED: decision X8 — the original can overflow the payload (into +0x108 and beyond) here.
      sub_469210(this.field_0x8.subarray(0xe), playerName);
      this.field_0x8[0x21] = 0;                            // 0x43ea34..0x43ea36: xor eax, eax; mov byte [ebx+0x29], al
      const var_4 = this.field_0x8.subarray(0x22);         // 0x43ea3c..0x43ea40: lea ecx, [ebx+0x2a]; mov [ebp-0x4], ecx
      // 0x43ea39..0x43ea43: push [ebp+0x14]; push ecx; call sub_469210 (strcpy)
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      sub_469210(var_4, locationName);
      this.field_0x8[0x2b] = 0;                            // 0x43ea48: mov byte [ebx+0x33], 0x0
      const eax = (sub_469274(var_4) + 0x22) | 0;         // 0x43ea4c..0x43ea55: push [ebp-0x4]; call sub_469274 (strlen); add eax, 0x22
      this.field_0x108 = eax;                              // 0x43ea58: mov [ebx+0x108], eax
      return eax;                                         // 0x43ea5e..0x43ea65: add esp, 0x20; ret 0x10
    }

    // Port of sub_43ea68 — PseudoC-result/sub_43ea68.c; ghidra fcn.0043ea68.c; disasm 0x43ea68
    // Builder, type 0x102. __thiscall, no stack params. Length 2.
    /** Builds an empty type-0x102 message; length 2. */
    buildMsg102(): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43ea6e..0x43ea79: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x102)); // 0x43ea7e..0x43ea88: push 0x102; call sub_472c6e (htons); mov word [ebx+0x8], ax
      this.field_0x108 = 0x2;                              // 0x43ea8c: mov dword [ebx+0x108], 0x2
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htons result)
      return;                                             // 0x43ea96..0x43ea9b: add esp, 0xc; ret
    }

    // Port of sub_43eaa0 — PseudoC-result/sub_43eaa0.c; ghidra fcn.0043eaa0.c; disasm 0x43eaa0
    // Builder, type 0x40. __thiscall, 1 stack slot (ret 4): s0 = int32 → htonl at +0xa. Length 6.
    /** Builds a type-0x40 message holding one htonl dword; length 6. */
    buildMsg40(playerId: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43eaa6..0x43eab1: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x40));  // 0x43eab6..0x43eabd: push 0x40; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr32(this.field_0x8, 0x2, Ordinal_WSOCK32_8(playerId));    // 0x43eac1..0x43eac9: push [ebp+0x8]; call sub_472c2c (htonl); mov dword [ebx+0xa], eax
      this.field_0x108 = 0x6;                              // 0x43eacc: mov dword [ebx+0x108], 0x6
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;                                             // 0x43ead6..0x43eadb: add esp, 0xc; ret 4
    }

    // Port of sub_43eae0 — PseudoC-result/sub_43eae0.c; ghidra fcn.0043eae0.c; disasm 0x43eae0
    // Builder, type 0x3f. __thiscall, 5 stack slots (ret 0x14): s0 = int32 (+0xa), s1 = int32 (+0x12), s2 = char* → +0x16
    // (terminator forced at +0x29), s3 = char* → +0x2a (terminator at +0x33), s4 = char* → +0x34 (terminator at +0x83).
    // Length = strlen(+0x34) + 0x2c, also returned.
    /** Builds a type-0x3f message with id, value, player name, location and text; returns length. */
    buildMsg3fPlayerInfo(playerId: any, value: any, playerName: any, locationName: any, text: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43eae7..0x43eaf2: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x3f));  // 0x43eaf7..0x43eafe: push 0x3f; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr32(this.field_0x8, 0x2, Ordinal_WSOCK32_8(playerId));    // 0x43eb02..0x43eb0a: push [ebp+0x8]; call sub_472c2c (htonl); mov dword [ebx+0xa], eax
      wr32(this.field_0x8, 0x6, Ordinal_WSOCK32_8(0));     // 0x43eb0d..0x43eb14: push 0; call sub_472c2c (htonl); mov dword [ebx+0xe], eax
      wr32(this.field_0x8, 0xa, Ordinal_WSOCK32_8(value));    // 0x43eb17..0x43eb1f: push [ebp+0xc]; call sub_472c2c (htonl); mov dword [ebx+0x12], eax
      // 0x43eb22..0x43eb29: push [ebp+0x10]; lea eax, [ebx+0x16]; push eax; call sub_469210 (strcpy)
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      sub_469210(this.field_0x8.subarray(0xe), playerName);
      this.field_0x8[0x21] = 0;                            // 0x43eb2e..0x43eb30: xor eax, eax; mov byte [ebx+0x29], al
      // 0x43eb33..0x43eb3a: push [ebp+0x14]; lea ecx, [ebx+0x2a]; push ecx; call sub_469210 (strcpy)
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      sub_469210(this.field_0x8.subarray(0x22), locationName);
      this.field_0x8[0x2b] = 0;                            // 0x43eb3f: mov byte [ebx+0x33], 0x0
      const var_4 = this.field_0x8.subarray(0x2c);         // 0x43eb46..0x43eb4a: lea eax, [ebx+0x34]; mov [ebp-0x4], eax
      // 0x43eb43..0x43eb4d: push [ebp+0x18]; push eax; call sub_469210 (strcpy)
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      sub_469210(var_4, text);
      this.field_0x8[0x7b] = 0;                            // 0x43eb52: mov byte [ebx+0x83], 0x0
      const eax = (sub_469274(var_4) + 0x2c) | 0;         // 0x43eb59..0x43eb62: push [ebp-0x4]; call sub_469274 (strlen); add eax, 0x2c
      this.field_0x108 = eax;                              // 0x43eb65: mov [ebx+0x108], eax
      return eax;                                         // 0x43eb6b..0x43eb72: add esp, 0x28; ret 0x14
    }

    // Port of sub_43eb75 — PseudoC-result/sub_43eb75.c; ghidra fcn.0043eb75.c; disasm 0x43eb75
    // Builder, type 0x104. __thiscall, no stack params. Length 2.
    /** Builds an empty type-0x104 message; length 2. */
    buildMsg104(): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43eb7b..0x43eb86: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x104)); // 0x43eb8b..0x43eb95: push 0x104; call sub_472c6e (htons); mov word [ebx+0x8], ax
      this.field_0x108 = 0x2;                              // 0x43eb99: mov dword [ebx+0x108], 0x2
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htons result)
      return;                                             // 0x43eba3..0x43eba8: add esp, 0xc; ret
    }

    // Port of sub_43ebb0 — PseudoC-result/sub_43ebb0.c; ghidra fcn.0043ebb0.c; disasm 0x43ebb0
    // Builder, type 0x18. __thiscall, 2 stack slots (ret 8): s0/s1 = int32 → htonl at +0xa/+0xe. Length 0xa.
    /** Builds a type-0x18 message holding two htonl dwords; length 0xa. */
    buildMsg18(value0: any, value1: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43ebb6..0x43ebc1: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x18));  // 0x43ebc6..0x43ebcd: push 0x18; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr32(this.field_0x8, 0x2, Ordinal_WSOCK32_8(value0));    // 0x43ebd1..0x43ebd9: push [ebp+0x8]; call sub_472c2c (htonl); mov dword [ebx+0xa], eax
      wr32(this.field_0x8, 0x6, Ordinal_WSOCK32_8(value1));    // 0x43ebdc..0x43ebe4: push [ebp+0xc]; call sub_472c2c (htonl); mov dword [ebx+0xe], eax
      this.field_0x108 = 0xa;                              // 0x43ebe7: mov dword [ebx+0x108], 0xa
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;                                             // 0x43ebf1..0x43ebf6: add esp, 0xc; ret 8
    }

    // Port of sub_43ec00 — PseudoC-result/sub_43ec00.c; ghidra fcn.0043ec00.c; disasm 0x43ec00
    // Builder, type 0x85. __thiscall, 1 stack slot (ret 4): s0 = int32 → htonl at +0xe. Length 0xa.
    /** Builds a type-0x85 message with the version word and one htonl dword; length 0xa. */
    buildMsg85(value: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43ec06..0x43ec11: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x85));  // 0x43ec16..0x43ec20: push 0x85; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr16(this.field_0x8, 0x2, Ordinal_WSOCK32_9(0));     // 0x43ec24..0x43ec2b: push 0; call sub_472c6e (htons); mov word [ebx+0xa], ax
      // 0x43ec2f..0x43ec3a: push dword [0x476972]; call sub_472c6e (htons; low 16 bits = word 0x476972, X1); mov word [ebx+0xc], ax
      wr16(this.field_0x8, 0x4, Ordinal_WSOCK32_9(hi16u(G.data_476970)));
      wr32(this.field_0x8, 0x6, Ordinal_WSOCK32_8(value));    // 0x43ec3e..0x43ec46: push [ebp+0x8]; call sub_472c2c (htonl); mov dword [ebx+0xe], eax
      this.field_0x108 = 0xa;                              // 0x43ec49: mov dword [ebx+0x108], 0xa
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;                                             // 0x43ec53..0x43ec58: add esp, 0xc; ret 4
    }

    // Port of sub_43ec60 — PseudoC-result/sub_43ec60.c; ghidra fcn.0043ec60.c; disasm 0x43ec60
    // Builder, type 0x66. __thiscall, 1 stack slot (ret 4): s0 = dword pushed to htons → word +0xc. Length 6.
    /** Builds a type-0x66 message holding one htons word at +0xc; length 6. */
    buildMsg66(word: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43ec66..0x43ec71: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x66));  // 0x43ec76..0x43ec7d: push 0x66; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr16(this.field_0x8, 0x2, Ordinal_WSOCK32_9(0));     // 0x43ec81..0x43ec88: push 0; call sub_472c6e (htons); mov word [ebx+0xa], ax
      wr16(this.field_0x8, 0x4, Ordinal_WSOCK32_9(word));    // 0x43ec8c..0x43ec94: push [ebp+0x8]; call sub_472c6e (htons); mov word [ebx+0xc], ax
      this.field_0x108 = 0x6;                              // 0x43ec98: mov dword [ebx+0x108], 0x6
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htons result)
      return;                                             // 0x43eca2..0x43eca7: add esp, 0xc; ret 4
    }

    // Port of sub_43ed00 — PseudoC-result/sub_43ed00.c; ghidra fcn.0043ed00.c; disasm 0x43ed00
    // Builder, type 0x17. __thiscall, 2 stack slots (ret 8): s0 = dword pushed to htons → word +0xa, s1 = int32 → htonl
    // at +0xc. Length 8.
    /** Builds a type-0x17 message with one htons word and one htonl dword; length 8. */
    buildMsg17(word: any, value: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43ed06..0x43ed11: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x17));  // 0x43ed16..0x43ed1d: push 0x17; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr16(this.field_0x8, 0x2, Ordinal_WSOCK32_9(word));    // 0x43ed21..0x43ed29: push [ebp+0x8]; call sub_472c6e (htons); mov word [ebx+0xa], ax
      wr32(this.field_0x8, 0x4, Ordinal_WSOCK32_8(value));    // 0x43ed2d..0x43ed35: push [ebp+0xc]; call sub_472c2c (htonl); mov dword [ebx+0xc], eax
      this.field_0x108 = 0x8;                              // 0x43ed38: mov dword [ebx+0x108], 0x8
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax actually holds the htonl result)
      return;                                             // 0x43ed42..0x43ed47: add esp, 0xc; ret 8
    }

    // Port of sub_43ed50 — PseudoC-result/sub_43ed50.c; ghidra fcn.0043ed50.c; disasm 0x43ed50
    // Builder, type 0x3c. __thiscall, 3 stack slots (ret 0xc): s0 = int32 (+0xa), s1 = char* → +0x12 (terminator forced
    // at +0x25), s2 = char* → +0x26 (terminator forced at +0x2f). Length = strlen(+0x26) + 0x1e, also returned.
    /** Builds a type-0x3c message with id, player name and location; returns length. */
    buildMsg3cPlayerInfo(playerId: any, playerName: any, locationName: any): any {
      sub_46b37c(this.field_0x8, 0, 0x100);                // 0x43ed57..0x43ed62: push 0x100; push 0; lea eax, [ebx+8]; push eax; call sub_46b37c
      wr16(this.field_0x8, 0x0, Ordinal_WSOCK32_9(0x3c));  // 0x43ed67..0x43ed6e: push 0x3c; call sub_472c6e (htons); mov word [ebx+0x8], ax
      wr32(this.field_0x8, 0x2, Ordinal_WSOCK32_8(playerId));    // 0x43ed72..0x43ed7a: push [ebp+0x8]; call sub_472c2c (htonl); mov dword [ebx+0xa], eax
      wr32(this.field_0x8, 0x6, Ordinal_WSOCK32_8(0));     // 0x43ed7d..0x43ed84: push 0; call sub_472c2c (htonl); mov dword [ebx+0xe], eax
      // 0x43ed87..0x43ed8e: push [ebp+0xc]; lea eax, [ebx+0x12]; push eax; call sub_469210 (strcpy)
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      sub_469210(this.field_0x8.subarray(0xa), playerName);
      this.field_0x8[0x1d] = 0;                            // 0x43ed93..0x43ed95: xor eax, eax; mov byte [ebx+0x25], al
      const var_4 = this.field_0x8.subarray(0x1e);         // 0x43ed9b..0x43ed9f: lea ecx, [ebx+0x26]; mov [ebp-0x4], ecx
      // 0x43ed98..0x43eda2: push [ebp+0x10]; push ecx; call sub_469210 (strcpy)
      // UNVERIFIED: decision X8 — the original can overflow the payload here.
      sub_469210(var_4, locationName);
      this.field_0x8[0x27] = 0;                            // 0x43eda7: mov byte [ebx+0x2f], 0x0
      const eax = (sub_469274(var_4) + 0x1e) | 0;         // 0x43edab..0x43edb4: push [ebp-0x4]; call sub_469274 (strlen); add eax, 0x1e
      this.field_0x108 = eax;                              // 0x43edb7: mov [ebx+0x108], eax
      return eax;                                         // 0x43edbd..0x43edc4: add esp, 0x20; ret 0xc
    }

    // Port of sub_43edc7 — PseudoC-result/sub_43edc7.c; ghidra fcn.0043edc7.c; disasm 0x43edc7
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8). Builds a type-1 packet with two htonl dwords; length 0xa.
    /** Builds a type-1 message holding two htonl dwords; length 0xa. */
    buildMsg01(value0: any, value1: any): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43edcd..0x43edd8: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x1));    // 0x43eddd..0x43ede4: push 1; call htons; mov word [ebx+8], ax
      wr32(this.field_0x8, 0x2, sub_472c2c(value0));   // 0x43ede8..0x43edf0: push [ebp+8]; call htonl; mov dword [ebx+0xa], eax
      wr32(this.field_0x8, 0x6, sub_472c2c(value1));   // 0x43edf3..0x43edfb: push [ebp+0xc]; call htonl; mov dword [ebx+0xe], eax
      this.field_0x108 = 0xa;                  // 0x43edfe: mov dword [ebx+0x108], 0xa
      // 0x43ee08..0x43ee0d: add esp, 0xc; pop ebx; pop ebp; ret 8
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
    }

    // Port of sub_43ee10 — PseudoC-result/sub_43ee10.c; ghidra fcn.0043ee10.c; disasm 0x43ee10
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8). Builds a type-0x3d packet with three htonl dwords
    // (s0, 0, s1); length 0xe.
    /** Builds a type-0x3d message with dwords (id, 0, value); length 0xe. */
    buildMsg3d(playerId: any, value: any): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43ee16..0x43ee21: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x3d));   // 0x43ee26..0x43ee2d: push 0x3d; call htons; mov word [ebx+8], ax
      wr32(this.field_0x8, 0x2, sub_472c2c(playerId));   // 0x43ee31..0x43ee39: push [ebp+8]; call htonl; mov dword [ebx+0xa], eax
      wr32(this.field_0x8, 0x6, sub_472c2c(0x0));    // 0x43ee3c..0x43ee43: push 0; call htonl; mov dword [ebx+0xe], eax
      wr32(this.field_0x8, 0xa, sub_472c2c(value));   // 0x43ee46..0x43ee4e: push [ebp+0xc]; call htonl; mov dword [ebx+0x12], eax
      this.field_0x108 = 0xe;                  // 0x43ee51: mov dword [ebx+0x108], 0xe
      // 0x43ee5b..0x43ee60: add esp, 0xc; pop ebx; pop ebp; ret 8
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
    }

    // Port of sub_43ee63 — PseudoC-result/sub_43ee63.c; ghidra fcn.0043ee63.c; disasm 0x43ee63
    // __thiscall (ecx = CBuffer256 this), 10 stack slots (ret 0x28). Builds a type-0x7d packet: htonl 0, htons 0,
    // htonl s0/s1/s2, htons version word 0x476972, string-table string (0xb, 0), strings s3/s6, version string
    // 0x47696c, htons words s4/s5/s7, s8 (max 0x36 chars) and s9 (max 0x26 chars). Length = strlen(copied s9) + 0xa5.
    /** Builds a type-0x7d game announcement (ids, names, version, texts); returns length. */
    buildMsg7dGameAnnounce(gameId: any, value0: any, value1: any, playerName: any, word0: any, word1: any, locationName: any, word2: any, longText: any, shortText: any): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43ee71..0x43ee7c: push 0x100; push 0; lea ecx, [ebx+8]; push ecx; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x7d));   // 0x43ee81..0x43ee88: push 0x7d; call htons; mov word [ebx+8], ax
      wr32(this.field_0x8, 0x2, sub_472c2c(0x0));    // 0x43ee8c..0x43ee93: push 0; call htonl; mov dword [ebx+0xa], eax
      wr16(this.field_0x8, 0x6, sub_472c6e(0x0));    // 0x43ee96..0x43ee9d: push 0; call htons; mov word [ebx+0xe], ax
      wr32(this.field_0x8, 0x8, sub_472c2c(gameId));   // 0x43eea1..0x43eea9: push [ebp+8]; call htonl; mov dword [ebx+0x10], eax
      wr32(this.field_0x8, 0xc, sub_472c2c(value0));   // 0x43eeac..0x43eeb4: push [ebp+0xc]; call htonl; mov dword [ebx+0x14], eax
      wr32(this.field_0x8, 0x10, sub_472c2c(value1));  // 0x43eeb7..0x43eebf: push [ebp+0x10]; call htonl; mov dword [ebx+0x18], eax
      // 0x43eec2..0x43eecd: push dword [0x476972]; call htons; mov word [ebx+0x1c], ax (X1 narrow read, see header)
      wr16(this.field_0x8, 0x14, sub_472c6e(hi16u(G.data_476970)));
      // 0x43eed1..0x43eeda: push 0; push 0xb; mov ecx, 0x4a0cc0; call sub_467000
      const eax_str = G.data_4a0cc0.getString(0xb, 0x0);
      // 0x43eedf..0x43eee4: push eax; lea ecx, [ebx+0x1e]; push ecx; call strcpy
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      sub_469210(this.field_0x8.subarray(0x16), eax_str);
      // 0x43eee9..0x43eef0: push [ebp+0x14]; lea ecx, [ebx+0x46]; push ecx; call strcpy
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      sub_469210(this.field_0x8.subarray(0x3e), playerName);
      this.field_0x8[0x51] = 0;                // 0x43eef5..0x43eef7: xor ecx, ecx; mov byte [ebx+0x59], cl
      wr16(this.field_0x8, 0x52, sub_472c6e(word0));  // 0x43eefa..0x43ef02: push [ebp+0x18]; call htons; mov word [ebx+0x5a], ax
      wr16(this.field_0x8, 0x54, sub_472c6e(word1));  // 0x43ef06..0x43ef0e: push [ebp+0x1c]; call htons; mov word [ebx+0x5c], ax
      // 0x43ef12..0x43ef19: push [ebp+0x20]; lea ecx, [ebx+0x5e]; push ecx; call strcpy
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      sub_469210(this.field_0x8.subarray(0x56), locationName);
      this.field_0x8[0x5f] = 0;                // 0x43ef1e: mov byte [ebx+0x67], 0
      wr16(this.field_0x8, 0x60, sub_472c6e(word2));  // 0x43ef22..0x43ef2a: push [ebp+0x24]; call htons; mov word [ebx+0x68], ax
      // 0x43ef2e..0x43ef38: push dword [0x47696c]; lea ecx, [ebx+0x6a]; push ecx; call strcpy
      sub_469210(this.field_0x8.subarray(0x62), ro_u32(0x47696c));
      this.field_0x8[0x6b] = 0;                // 0x43ef3d: mov byte [ebx+0x73], 0
      // 0x43ef41: add esp, 0x2c
      let eax: any = sub_469274(longText);              // 0x43ef44..0x43ef4a: push esi; call strlen; add esp, 4
      const ecx = 0x36;                       // 0x43ef4d: mov ecx, 0x36
      if ((eax >>> 0) > (ecx >>> 0)) {        // 0x43ef52..0x43ef54: cmp eax, ecx; jbe 0x43ef6d (unsigned)
        sub_469170(this.field_0x8.subarray(0x6c), longText, ecx); // 0x43ef56..0x43ef5c: push ecx; push esi; lea ecx, [ebx+0x74]; push ecx; call strncpy
        this.field_0x8[0xa2] = 0;              // 0x43ef61: mov byte [ebx+0xaa], 0
        // 0x43ef68..0x43ef6b: add esp, 0xc; jmp 0x43ef7a
      } else {
        sub_469210(this.field_0x8.subarray(0x6c), longText); // 0x43ef6d..0x43ef72: push esi; lea ecx, [ebx+0x74]; push ecx; call strcpy
        // 0x43ef77: add esp, 8
      }
      eax = sub_469274(shortText);                  // 0x43ef7a..0x43ef80: push edi; call strlen; add esp, 4
      if ((eax >>> 0) > 0x26) {               // 0x43ef83..0x43ef86: cmp eax, 0x26; ja 0x43efb9 (unsigned)
        sub_469170(this.field_0x8.subarray(0xa3), shortText, 0x26); // 0x43efb9..0x43efc3: push 0x26; push edi; lea ecx, [ebx+0xab]; push ecx; call strncpy
        this.field_0x8[0xc9] = 0;              // 0x43efc8: mov byte [ebx+0xd1], 0
        // 0x43efcf..0x43efd2: add esp, 0xc; jmp 0x43ef98
      } else {
        sub_469210(this.field_0x8.subarray(0xa3), shortText); // 0x43ef88..0x43ef90: push edi; lea ecx, [ebx+0xab]; push ecx; call strcpy
        // 0x43ef95: add esp, 8
      }
      // 0x43ef98..0x43efa4: lea eax, [ebx+0xab]; push eax; call strlen; add eax, 0xa5
      eax = (sub_469274(this.field_0x8.subarray(0xa3)) + 0xa5) | 0;
      this.field_0x108 = eax;                  // 0x43efa9: mov dword [ebx+0x108], eax
      return eax;                             // 0x43efaf..0x43efb6: add esp, 4; pop edi; pop esi; pop ebx; pop ebp; ret 0x28
    }

    // Port of sub_43efd4 — PseudoC-result/sub_43efd4.c; ghidra fcn.0043efd4.c; disasm 0x43efd4
    // __thiscall (ecx = CBuffer256 this), 1 stack slot (ret 4). Builds a type-0x79 packet: htonl 0, htons s0; length 8.
    /** Builds a type-0x79 message with a zero dword and one htons word; length 8. */
    buildMsg79(word: any): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43efda..0x43efe5: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x79));   // 0x43efea..0x43eff1: push 0x79; call htons; mov word [ebx+8], ax
      wr32(this.field_0x8, 0x2, sub_472c2c(0x0));    // 0x43eff5..0x43effc: push 0; call htonl; mov dword [ebx+0xa], eax
      wr16(this.field_0x8, 0x6, sub_472c6e(word));   // 0x43efff..0x43f007: push [ebp+8]; call htons; mov word [ebx+0xe], ax
      this.field_0x108 = 0x8;                  // 0x43f00b: mov dword [ebx+0x108], 8
      // 0x43f015..0x43f01a: add esp, 0xc; pop ebx; pop ebp; ret 4
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Port of sub_43f020 — PseudoC-result/sub_43f020.c; ghidra fcn.0043f020.c; disasm 0x43f020
    // __thiscall (ecx = CBuffer256 this), 12 stack slots (ret 0x30). Builds a type-0x7f packet: htonl 0, htons 0,
    // htonl s0/s1/s2, htons (version word 0x476972 + 1), string s10, htons s11, string-table string (0xb, 0), strings
    // s3/s6, version string 0x47696c, htons words s4/s5/s7, s8 (max 0x36 chars) and s9 (max 0x26 chars).
    // Length = strlen(copied s9) + 0xb7.
    /** Builds a type-0x7f game announcement (0x7d fields plus extra string/word); returns length. */
    buildMsg7fGameAnnounce(gameId: any, value0: any, value1: any, playerName: any, word0: any, word1: any, locationName: any, word2: any, longText: any, shortText: any, extraText: any, extraWord: any): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43f02e..0x43f039: push 0x100; push 0; lea ecx, [ebx+8]; push ecx; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x7f));   // 0x43f03e..0x43f045: push 0x7f; call htons; mov word [ebx+8], ax
      wr32(this.field_0x8, 0x2, sub_472c2c(0x0));    // 0x43f049..0x43f050: push 0; call htonl; mov dword [ebx+0xa], eax
      wr16(this.field_0x8, 0x6, sub_472c6e(0x0));    // 0x43f053..0x43f05a: push 0; call htons; mov word [ebx+0xe], ax
      wr32(this.field_0x8, 0x8, sub_472c2c(gameId));   // 0x43f05e..0x43f066: push [ebp+8]; call htonl; mov dword [ebx+0x10], eax
      wr32(this.field_0x8, 0xc, sub_472c2c(value0));   // 0x43f069..0x43f071: push [ebp+0xc]; call htonl; mov dword [ebx+0x14], eax
      wr32(this.field_0x8, 0x10, sub_472c2c(value1));  // 0x43f074..0x43f07c: push [ebp+0x10]; call htonl; mov dword [ebx+0x18], eax
      // 0x43f07f..0x43f088: mov cx, word [0x476972]; inc cx; push ecx — only cx is defined; the upper 16 bits of ecx
      // are whatever the htonl import left there (_abi.json sub_472c2c note: "callers read ecx after the call without
      // setting it: sub_43f020@0x43f077"). htons reads only the low 16 bits of its slot (X1), so the slot is passed as
      // the 16-bit cx value.
      // UNVERIFIED: upper 16 bits of the pushed slot are stale ecx (WSOCK32 htonl clobber); not reproduced.
      const cx = (hi16u(G.data_476970) + 1) & 0xffff;
      wr16(this.field_0x8, 0x14, sub_472c6e(cx));    // 0x43f089..0x43f08e: call htons; mov word [ebx+0x1c], ax
      // 0x43f092..0x43f099: push [ebp+0x30]; lea ecx, [ebx+0x1e]; push ecx; call strcpy
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      sub_469210(this.field_0x8.subarray(0x16), extraText);
      wr16(this.field_0x8, 0x26, sub_472c6e(extraWord)); // 0x43f09e..0x43f0a6: push [ebp+0x34]; call htons; mov word [ebx+0x2e], ax
      // 0x43f0aa..0x43f0b3: push 0; push 0xb; mov ecx, 0x4a0cc0; call sub_467000
      const eax_str = G.data_4a0cc0.getString(0xb, 0x0);
      // 0x43f0b8..0x43f0bd: push eax; lea ecx, [ebx+0x30]; push ecx; call strcpy
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      sub_469210(this.field_0x8.subarray(0x28), eax_str);
      // 0x43f0c2..0x43f0c9: push [ebp+0x14]; lea ecx, [ebx+0x58]; push ecx; call strcpy
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      sub_469210(this.field_0x8.subarray(0x50), playerName);
      this.field_0x8[0x63] = 0;                // 0x43f0ce..0x43f0d0: xor ecx, ecx; mov byte [ebx+0x6b], cl
      wr16(this.field_0x8, 0x64, sub_472c6e(word0));  // 0x43f0d3..0x43f0db: push [ebp+0x18]; call htons; mov word [ebx+0x6c], ax
      wr16(this.field_0x8, 0x66, sub_472c6e(word1));  // 0x43f0df..0x43f0e7: push [ebp+0x1c]; call htons; mov word [ebx+0x6e], ax
      // 0x43f0eb..0x43f0f2: push [ebp+0x20]; lea ecx, [ebx+0x70]; push ecx; call strcpy
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      sub_469210(this.field_0x8.subarray(0x68), locationName);
      this.field_0x8[0x71] = 0;                // 0x43f0f7: mov byte [ebx+0x79], 0
      wr16(this.field_0x8, 0x72, sub_472c6e(word2));  // 0x43f0fb..0x43f103: push [ebp+0x24]; call htons; mov word [ebx+0x7a], ax
      // 0x43f107..0x43f111: push dword [0x47696c]; lea ecx, [ebx+0x7c]; push ecx; call strcpy
      sub_469210(this.field_0x8.subarray(0x74), ro_u32(0x47696c));
      this.field_0x8[0x7d] = 0;                // 0x43f116: mov byte [ebx+0x85], 0
      // 0x43f11d: add esp, 0x34
      let eax: any = sub_469274(longText);              // 0x43f120..0x43f126: push esi; call strlen; add esp, 4
      const ecx = 0x36;                       // 0x43f129: mov ecx, 0x36
      if ((eax >>> 0) > (ecx >>> 0)) {        // 0x43f12e..0x43f130: cmp eax, ecx; jbe 0x43f14c (unsigned)
        sub_469170(this.field_0x8.subarray(0x7e), longText, ecx); // 0x43f132..0x43f13b: push ecx; push esi; lea ecx, [ebx+0x86]; push ecx; call strncpy
        this.field_0x8[0xb4] = 0;              // 0x43f140: mov byte [ebx+0xbc], 0
        // 0x43f147..0x43f14a: add esp, 0xc; jmp 0x43f15c
      } else {
        sub_469210(this.field_0x8.subarray(0x7e), longText); // 0x43f14c..0x43f154: push esi; lea ecx, [ebx+0x86]; push ecx; call strcpy
        // 0x43f159: add esp, 8
      }
      eax = sub_469274(shortText);                  // 0x43f15c..0x43f162: push edi; call strlen; add esp, 4
      if ((eax >>> 0) > 0x26) {               // 0x43f165..0x43f168: cmp eax, 0x26; ja 0x43f19b (unsigned)
        sub_469170(this.field_0x8.subarray(0xb5), shortText, 0x26); // 0x43f19b..0x43f1a5: push 0x26; push edi; lea ecx, [ebx+0xbd]; push ecx; call strncpy
        this.field_0x8[0xdb] = 0;              // 0x43f1aa: mov byte [ebx+0xe3], 0
        // 0x43f1b1..0x43f1b4: add esp, 0xc; jmp 0x43f17a
      } else {
        sub_469210(this.field_0x8.subarray(0xb5), shortText); // 0x43f16a..0x43f172: push edi; lea ecx, [ebx+0xbd]; push ecx; call strcpy
        // 0x43f177: add esp, 8
      }
      // 0x43f17a..0x43f186: lea eax, [ebx+0xbd]; push eax; call strlen; add eax, 0xb7
      eax = (sub_469274(this.field_0x8.subarray(0xb5)) + 0xb7) | 0;
      this.field_0x108 = eax;                  // 0x43f18b: mov dword [ebx+0x108], eax
      return eax;                             // 0x43f191..0x43f198: add esp, 4; pop edi; pop esi; pop ebx; pop ebp; ret 0x30
    }

    // Port of sub_43f2f4 — PseudoC-result/sub_43f2f4.c; ghidra fcn.0043f2f4.c; disasm 0x43f2f4
    // __fastcall (ecx = CBuffer256 this), plain ret. Builds a type-0x101 packet; length 2.
    /** Builds an empty type-0x101 message; length 2. */
    buildMsg101(): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43f2fa..0x43f305: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x101));  // 0x43f30a..0x43f314: push 0x101; call htons; mov word [ebx+8], ax
      this.field_0x108 = 0x2;                  // 0x43f318: mov dword [ebx+0x108], 2
      // 0x43f322..0x43f327: add esp, 0xc; pop ebx; pop ebp; ret
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Port of sub_43f328 — PseudoC-result/sub_43f328.c; ghidra fcn.0043f328.c; disasm 0x43f328
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8). Builds a type-0x7b packet: htonl 0, htons 0,
    // htonl s0/s1; length 0x22.
    /** Builds a type-0x7b message with two htonl dwords; length 0x22. */
    buildMsg7b(value0: any, value1: any): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43f32e..0x43f339: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x7b));   // 0x43f33e..0x43f345: push 0x7b; call htons; mov word [ebx+8], ax
      wr32(this.field_0x8, 0x2, sub_472c2c(0x0));    // 0x43f349..0x43f350: push 0; call htonl; mov dword [ebx+0xa], eax
      wr16(this.field_0x8, 0x6, sub_472c6e(0x0));    // 0x43f353..0x43f35a: push 0; call htons; mov word [ebx+0xe], ax
      wr32(this.field_0x8, 0x8, sub_472c2c(value0));   // 0x43f35e..0x43f366: push [ebp+8]; call htonl; mov dword [ebx+0x10], eax
      wr32(this.field_0x8, 0xc, sub_472c2c(value1));   // 0x43f369..0x43f371: push [ebp+0xc]; call htonl; mov dword [ebx+0x14], eax
      this.field_0x108 = 0x22;                 // 0x43f374: mov dword [ebx+0x108], 0x22
      // 0x43f37e..0x43f383: add esp, 0xc; pop ebx; pop ebp; ret 8
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the last htonl result)
    }

    // Port of sub_43f386 — PseudoC-result/sub_43f386.c; ghidra fcn.0043f386.c; disasm 0x43f386
    // __thiscall (ecx = CBuffer256 this), 4 stack slots (ret 0x10). Builds a type-0x78 packet: htonl 0, htons version
    // word 0x476972, htonl s0/s1, htons 0, strings s2/s3, htons 1; length 0x32.
    /** Builds a type-0x78 message with version, two dwords, player name and location; length 0x32. */
    buildMsg78(value0: any, value1: any, playerName: any, locationName: any): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43f38c..0x43f397: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x78));   // 0x43f39c..0x43f3a3: push 0x78; call htons; mov word [ebx+8], ax
      wr32(this.field_0x8, 0x2, sub_472c2c(0x0));    // 0x43f3a7..0x43f3ae: push 0; call htonl; mov dword [ebx+0xa], eax
      // 0x43f3b1..0x43f3bc: push dword [0x476972]; call htons; mov word [ebx+0xe], ax (X1 narrow read, see header)
      wr16(this.field_0x8, 0x6, sub_472c6e(hi16u(G.data_476970)));
      wr32(this.field_0x8, 0x8, sub_472c2c(value0));   // 0x43f3c0..0x43f3c8: push [ebp+8]; call htonl; mov dword [ebx+0x10], eax
      wr32(this.field_0x8, 0xc, sub_472c2c(value1));   // 0x43f3cb..0x43f3d3: push [ebp+0xc]; call htonl; mov dword [ebx+0x14], eax
      wr16(this.field_0x8, 0x10, sub_472c6e(0x0));   // 0x43f3d6..0x43f3dd: push 0; call htons; mov word [ebx+0x18], ax
      // 0x43f3e1..0x43f3e8: push [ebp+0x10]; lea eax, [ebx+0x1a]; push eax; call strcpy
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      sub_469210(this.field_0x8.subarray(0x12), playerName);
      this.field_0x8[0x25] = 0;                // 0x43f3ed..0x43f3ef: xor eax, eax; mov byte [ebx+0x2d], al
      // 0x43f3f2..0x43f3f9: push [ebp+0x14]; lea ecx, [ebx+0x2e]; push ecx; call strcpy
      // UNVERIFIED: original can overflow field_0x8 here (unbounded strcpy, X8)
      sub_469210(this.field_0x8.subarray(0x26), locationName);
      this.field_0x8[0x2f] = 0;                // 0x43f3fe: mov byte [ebx+0x37], 0
      wr16(this.field_0x8, 0x30, sub_472c6e(0x1));   // 0x43f402..0x43f409: push 1; call htons; mov word [ebx+0x38], ax
      this.field_0x108 = 0x32;                 // 0x43f40d: mov dword [ebx+0x108], 0x32
      // 0x43f417..0x43f41c: add esp, 0x1c; pop ebx; pop ebp; ret 0x10
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Port of sub_43f420 — PseudoC-result/sub_43f420.c; ghidra fcn.0043f420.c; disasm 0x43f420
    // __fastcall (ecx = CBuffer256 this), plain ret. Builds a type-0x64 packet with htons word 1; length 4.
    /** Builds a type-0x64 message holding htons word 1; length 4. */
    buildMsg64(): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43f426..0x43f431: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x64));   // 0x43f436..0x43f43d: push 0x64; call htons; mov word [ebx+8], ax
      wr16(this.field_0x8, 0x2, sub_472c6e(0x1));    // 0x43f441..0x43f448: push 1; call htons; mov word [ebx+0xa], ax
      this.field_0x108 = 0x4;                  // 0x43f44c: mov dword [ebx+0x108], 4
      // 0x43f456..0x43f45b: add esp, 0xc; pop ebx; pop ebp; ret
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Port of sub_43f460 — PseudoC-result/sub_43f460.c; ghidra fcn.0043f460.c; disasm 0x43f460
    // __thiscall (ecx = CBuffer256 this), 1 stack slot (ret 4). Builds a type-0x100 packet with htons word s0; length 4.
    /** Builds a type-0x100 message holding one htons word; length 4. */
    buildMsg100(word: any): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43f466..0x43f471: push 0x100; push 0; lea eax, [ebx+8]; push eax; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x100));  // 0x43f476..0x43f480: push 0x100; call htons; mov word [ebx+8], ax
      wr16(this.field_0x8, 0x2, sub_472c6e(word));   // 0x43f484..0x43f48c: push [ebp+8]; call htons; mov word [ebx+0xa], ax
      this.field_0x108 = 0x4;                  // 0x43f490: mov dword [ebx+0x108], 4
      // 0x43f49a..0x43f49f: add esp, 0xc; pop ebx; pop ebp; ret 4
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Port of sub_43f4f0 — PseudoC-result/sub_43f4f0.c; ghidra fcn.0043f4f0.c; disasm 0x43f4f0
    // __fastcall (ecx = CBuffer256 this), plain ret. Builds a type-0x28 packet: htons 0, version word 0x476972, the four
    // words sub_442170(obj, 0..3) of the object returned by sub_414b40(app), and the low word of G.data_476970; length 0x10.
    /** Builds a type-0x28 message with version and four words from the app's object; length 0x10. */
    buildMsg28(): any {
      sub_46b37c(this.field_0x8, 0x0, 0x100);  // 0x43f4f7..0x43f502: push 0x100; push 0; lea ecx, [ebx+8]; push ecx; call memset
      wr16(this.field_0x8, 0x0, sub_472c6e(0x28));   // 0x43f507..0x43f50e: push 0x28; call htons; mov word [ebx+8], ax
      wr16(this.field_0x8, 0x2, sub_472c6e(0x0));    // 0x43f512..0x43f519: push 0; call htons; mov word [ebx+0xa], ax
      // 0x43f51d..0x43f528: push dword [0x476972]; call htons; mov word [ebx+0xc], ax (X1 narrow read, see header)
      wr16(this.field_0x8, 0x4, sub_472c6e(hi16u(G.data_476970)));
      // Stack sharing (§7a): 0x43f52c `push 0` is not consumed by sub_414b40 (0 stack slots, _abi.json); it stays on
      // the stack and is popped by the first sub_442170 call (ret 4) as its s0.
      // 0x43f52e..0x43f534: mov ecx, [0x477994]; call sub_414b40
      const esi = G.data_477994.getConfig();  // 0x43f539: mov esi, eax
      // 0x43f53b..0x43f548: mov ecx, esi; call sub_442170 (s0 = the 0 pushed @0x43f52c); push eax; call htons; mov word [ebx+0xe], ax
      wr16(this.field_0x8, 0x6, sub_472c6e(esi.getUsageCounter(0x0)));
      // 0x43f54c..0x43f55b: push 1; mov ecx, esi; call sub_442170; push eax; call htons; mov word [ebx+0x10], ax
      wr16(this.field_0x8, 0x8, sub_472c6e(esi.getUsageCounter(0x1)));
      // 0x43f55f..0x43f56e: push 2; mov ecx, esi; call sub_442170; push eax; call htons; mov word [ebx+0x12], ax
      wr16(this.field_0x8, 0xa, sub_472c6e(esi.getUsageCounter(0x2)));
      // 0x43f572..0x43f581: push 3; mov ecx, esi; call sub_442170; push eax; call htons; mov word [ebx+0x14], ax
      wr16(this.field_0x8, 0xc, sub_472c6e(esi.getUsageCounter(0x3)));
      // 0x43f585..0x43f590: push dword [0x476970]; call htons; mov word [ebx+0x16], ax — the whole int32 slot is pushed
      // (_globals.md group 0x476970, width-4 read at 0x43f585); htons uses its low 16 bits.
      wr16(this.field_0x8, 0xe, sub_472c6e(G.data_476970));
      this.field_0x108 = 0x10;                 // 0x43f594: mov dword [ebx+0x108], 0x10
      // 0x43f59e..0x43f5a4: add esp, 0xc; pop esi; pop ebx; pop ebp; ret
      return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax holds the htons result)
    }

    // Port of sub_43f5a5 — PseudoC-result/sub_43f5a5.c; ghidra fcn.0043f5a5.c; disasm 0x43f5a5
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8): s0 = source bytes, s1 = length. Clears the payload,
    // copies min(s1, 0x100) bytes (signed compare) of s0 into it and stores s1 (unclamped) as the payload length.
    // Returns the memcpy result (eax = dst).
    /** Clears the payload, copies up to 0x100 source bytes and stores the length. */
    loadRawPayload(srcBytes: any, length: any): any {
      const var_4 = this.field_0x8;            // 0x43f5b7..0x43f5bb: lea ecx, [ebx+8]; mov [ebp-4], ecx
      sub_46b37c(var_4, 0x0, 0x100);          // 0x43f5b0..0x43f5be: push 0x100; push 0; push ecx; call memset
      let ecx: any = 0x100;                        // 0x43f5c3: mov ecx, 0x100
      if (!((length | 0) > ecx)) {               // 0x43f5c8..0x43f5ca: cmp esi, ecx; jg 0x43f5ce (signed)
        ecx = length;                            // 0x43f5cc: mov ecx, esi
      }
      // 0x43f5ce..0x43f5d6: push ecx; push [ebp+8]; mov ecx, [ebp-4]; push ecx; call memmove
      const eax = sub_469380(var_4, srcBytes, ecx);
      this.field_0x108 = length | 0;              // 0x43f5db: mov dword [ebx+0x108], esi
      return eax;                             // 0x43f5e1..0x43f5e9: add esp, 0x18; pop esi; pop ebx; mov esp, ebp; pop ebp; ret 8
    }

    // Port of sub_43f5f0 — PseudoC-result/sub_43f5f0.c; ghidra fcn.0043f5f0.c; disasm 0x43f5f0
    // __thiscall (ecx = CBuffer256 this), 1 stack slot (ret 4): s0 = destination byte buffer. Reader for type 0xb:
    // if length >= 5 and type == 0xb, copies the length-2 bytes after the type word into s0, terminates it and returns 1;
    // otherwise returns 0.
    /** Reads a type-0xb message's bytes after the type word into outText; returns 1 or 0. */
    readMsg0bText(outText: any): any {
      // 0x43f5f6..0x43f5fd: cmp dword [ebx+0x108], 5; jl 0x43f60b (signed)
      // 0x43f5ff..0x43f609: mov ecx, ebx; call sub_41f040; cmp eax, 0xb; je 0x43f612
      if (this.field_0x108 < 0x5 || this.getMessageType() !== 0xb) {
        return 0;                             // 0x43f60b..0x43f60f: xor eax, eax; pop ebx; pop ebp; ret 4
      }
      // 0x43f612..0x43f623: mov eax, [ebx+0x108]; add eax, -2; push eax; lea eax, [ebx+0xa]; push eax; push [ebp+8]; call memmove
      sub_469380(outText, this.field_0x8.subarray(0x2), (this.field_0x108 + -0x2) | 0);
      // 0x43f628..0x43f631: mov eax, [ebx+0x108]; mov ecx, [ebp+8]; mov byte [eax+ecx-2], 0
      outText[(this.field_0x108 - 0x2) | 0] = 0;
      return 0x1;                             // 0x43f636..0x43f640: add esp, 0xc; mov eax, 1; pop ebx; pop ebp; ret 4
    }

    // Port of sub_43f643 — PseudoC-result/sub_43f643.c; ghidra fcn.0043f643.c; disasm 0x43f643
    // __thiscall (ecx = CBuffer256 this), 4 stack slots (ret 0x10): s0/s1 = int32 out-params (refs), s2/s3 = byte
    // buffers. Reader for type 0x3e (length >= 0xa): two ntohl dwords, a 0x14-byte block (terminated at [0x13]) and the
    // remaining length-0x1e bytes (terminated). Returns 1, or 0 if the packet does not match.
    /** Reads a type-0x3e message: two dwords, a 20-byte name and trailing text; returns 1 or 0. */
    readMsg3ePlayerInfo(outPlayerId: any, outValue: any, outName: any, outText: any): any {
      // 0x43f649..0x43f650: cmp dword [ebx+0x108], 0xa; jl 0x43f65e (signed)
      // 0x43f652..0x43f65c: mov ecx, ebx; call sub_41f040; cmp eax, 0x3e; je 0x43f665
      if (this.field_0x108 < 0xa || this.getMessageType() !== 0x3e) {
        return 0;                             // 0x43f65e..0x43f662: xor eax, eax; pop ebx; pop ebp; ret 0x10
      }
      // 0x43f665..0x43f670: push dword [ebx+0xa]; call ntohl; mov ecx, [ebp+8]; mov dword [ecx], eax
      outPlayerId.set(sub_472c26(rd32(this.field_0x8, 0x2)));
      // 0x43f672..0x43f67d: push dword [ebx+0xe]; call ntohl; mov ecx, [ebp+0xc]; mov dword [ecx], eax
      outValue.set(sub_472c26(rd32(this.field_0x8, 0x6)));
      // 0x43f67f..0x43f688: push 0x14; lea eax, [ebx+0x12]; push eax; push [ebp+0x10]; call memmove
      sub_469380(outName, this.field_0x8.subarray(0xa), 0x14);
      outName[0x13] = 0;                         // 0x43f68d..0x43f692: xor eax, eax; mov ecx, [ebp+0x10]; mov byte [ecx+0x13], al
      // 0x43f695..0x43f6a6: mov ecx, [ebx+0x108]; add ecx, -0x1e; push ecx; lea ecx, [ebx+0x26]; push ecx; push [ebp+0x14]; call memmove
      sub_469380(outText, this.field_0x8.subarray(0x1e), (this.field_0x108 + -0x1e) | 0);
      // 0x43f6ab..0x43f6b4: mov eax, [ebx+0x108]; mov ecx, [ebp+0x14]; mov byte [eax+ecx-0x1e], 0
      // UNVERIFIED: a length in 0xa..0x1d gives a negative index (byte before s3) and a huge memmove count; ported literally.
      outText[(this.field_0x108 - 0x1e) | 0] = 0;
      return 0x1;                             // 0x43f6b9..0x43f6c3: add esp, 0x18; mov eax, 1; pop ebx; pop ebp; ret 0x10
    }

    // Port of sub_43f6c6 — PseudoC-result/sub_43f6c6.c; ghidra fcn.0043f6c6.c; disasm 0x43f6c6
    // __thiscall (ecx = CBuffer256 this), 3 stack slots (ret 0xc): s0 = int16 out-param (ref), s1/s2 = int32
    // out-params (refs). Reader for type 0x15 (length >= 0xb): ntohs word, two ntohl dwords. Returns 1 or 0.
    /** Reads a type-0x15 message: one word and two dwords; returns 1 or 0. */
    readMsg15(outWord: any, outValue0: any, outValue1: any): any {
      // 0x43f6cc..0x43f6d3: cmp dword [ebx+0x108], 0xb; jl 0x43f6e1 (signed)
      // 0x43f6d5..0x43f6df: mov ecx, ebx; call sub_41f040; cmp eax, 0x15; je 0x43f6e8
      if (this.field_0x108 < 0xb || this.getMessageType() !== 0x15) {
        return 0;                             // 0x43f6e1..0x43f6e5: xor eax, eax; pop ebx; pop ebp; ret 0xc
      }
      // 0x43f6e8..0x43f6f3: push dword [ebx+0xa]; call ntohs; mov ecx, [ebp+8]; mov word [ecx], ax (16-bit store)
      // ntohs reads only the low 16 bits of its dword slot (decision X1), so the slot is the word [ebx+0xa].
      outWord.set(sub_472c98(rd16u(this.field_0x8, 0x2)) & 0xffff);
      // 0x43f6f6..0x43f701: push dword [ebx+0xc]; call ntohl; mov ecx, [ebp+0xc]; mov dword [ecx], eax
      outValue0.set(sub_472c26(rd32(this.field_0x8, 0x4)));
      // 0x43f703..0x43f70e: push dword [ebx+0x10]; call ntohl; mov ecx, [ebp+0x10]; mov dword [ecx], eax
      outValue1.set(sub_472c26(rd32(this.field_0x8, 0x8)));
      return 0x1;                             // 0x43f710..0x43f717: mov eax, 1; pop ebx; pop ebp; ret 0xc
    }

    // Port of sub_43f720 — PseudoC-result/sub_43f720.c; ghidra fcn.0043f720.c; disasm 0x43f720
    // __thiscall (ecx = CBuffer256 this), 2 stack slots (ret 8): s0 = int16 out-param (ref), s1 = int32 out-param (ref).
    // Reader for type 0x86 (length >= 8): ntohs word, ntohl dword. Returns 1 or 0.
    /** Reads a type-0x86 message: one word and one dword; returns 1 or 0. */
    readMsg86(outWord: any, outValue: any): any {
      // 0x43f726..0x43f72d: cmp dword [ebx+0x108], 8; jl 0x43f73d (signed)
      // 0x43f72f..0x43f73b: mov ecx, ebx; call sub_41f040; cmp eax, 0x86; je 0x43f744
      if (this.field_0x108 < 0x8 || this.getMessageType() !== 0x86) {
        return 0;                             // 0x43f73d..0x43f741: xor eax, eax; pop ebx; pop ebp; ret 8
      }
      // 0x43f744..0x43f74f: push dword [ebx+0xa]; call ntohs; mov ecx, [ebp+8]; mov word [ecx], ax (16-bit store)
      // ntohs reads only the low 16 bits of its dword slot (decision X1), so the slot is the word [ebx+0xa].
      outWord.set(sub_472c98(rd16u(this.field_0x8, 0x2)) & 0xffff);
      // 0x43f752..0x43f75d: push dword [ebx+0xc]; call ntohl; mov ecx, [ebp+0xc]; mov dword [ecx], eax
      outValue.set(sub_472c26(rd32(this.field_0x8, 0x4)));
      return 0x1;                             // 0x43f75f..0x43f766: mov eax, 1; pop ebx; pop ebp; ret 8
    }

    // Port of sub_43f770 — PseudoC-result/sub_43f770.c; ghidra fcn.0043f770.c; disasm 0x43f770
    // __thiscall (ecx = CBuffer256 this), 1 stack slot (ret 4): s0 = int32 out-param (ref). Reader for type 0x40
    // (length >= 6): one ntohl dword. Returns 1 or 0.
    /** Reads a type-0x40 message's dword; returns 1 or 0. */
    readMsg40(outPlayerId: any): any {
      // 0x43f776..0x43f77d: cmp dword [ebx+0x108], 6; jl 0x43f78b (signed)
      // 0x43f77f..0x43f789: mov ecx, ebx; call sub_41f040; cmp eax, 0x40; je 0x43f792
      if (this.field_0x108 < 0x6 || this.getMessageType() !== 0x40) {
        return 0;                             // 0x43f78b..0x43f78f: xor eax, eax; pop ebx; pop ebp; ret 4
      }
      // 0x43f792..0x43f79d: push dword [ebx+0xa]; call ntohl; mov ecx, [ebp+8]; mov dword [ecx], eax
      outPlayerId.set(sub_472c26(rd32(this.field_0x8, 0x2)));
      return 0x1;                             // 0x43f79f..0x43f7a6: mov eax, 1; pop ebx; pop ebp; ret 4
    }

    // Port of sub_43f7b0 — PseudoC-result/sub_43f7b0.c; ghidra fcn.0043f7b0.c; disasm 0x43f7b0
    // __thiscall (ecx = CBuffer256 this), 5 stack slots (ret 0x14): s0/s1 = int32 out-params (refs), s2/s3/s4 = byte
    // buffers. Reader for type 0x3f (length >= 0x1e): two ntohl dwords and three strings (terminated at [0x13], [9],
    // [0x4f]). Returns 1 or 0.
    /** Reads a type-0x3f message: two dwords and three strings; returns 1 or 0. */
    readMsg3fPlayerInfo(outPlayerId: any, outValue: any, outName: any, outLocation: any, outText: any): any {
      // 0x43f7b6..0x43f7bd: cmp dword [ebx+0x108], 0x1e; jl 0x43f7cb (signed)
      // 0x43f7bf..0x43f7c9: mov ecx, ebx; call sub_41f040; cmp eax, 0x3f; je 0x43f7d2
      if (this.field_0x108 < 0x1e || this.getMessageType() !== 0x3f) {
        return 0;                             // 0x43f7cb..0x43f7cf: xor eax, eax; pop ebx; pop ebp; ret 0x14
      }
      // 0x43f7d2..0x43f7dd: push dword [ebx+0xa]; call ntohl; mov ecx, [ebp+8]; mov dword [ecx], eax
      outPlayerId.set(sub_472c26(rd32(this.field_0x8, 0x2)));
      // 0x43f7df..0x43f7ea: push dword [ebx+0xe]; call ntohl; mov ecx, [ebp+0xc]; mov dword [ecx], eax
      outValue.set(sub_472c26(rd32(this.field_0x8, 0x6)));
      // 0x43f7ec..0x43f7f3: lea eax, [ebx+0x12]; push eax; push [ebp+0x10]; call strcpy
      // UNVERIFIED: original can overflow s2 here (unbounded strcpy from received data, X8)
      sub_469210(outName, this.field_0x8.subarray(0xa));
      outName[0x13] = 0;                         // 0x43f7f8..0x43f7fd: xor eax, eax; mov ecx, [ebp+0x10]; mov byte [ecx+0x13], al
      // 0x43f800..0x43f807: lea ecx, [ebx+0x26]; push ecx; push [ebp+0x14]; call strcpy
      // UNVERIFIED: original can overflow s3 here (unbounded strcpy from received data, X8)
      sub_469210(outLocation, this.field_0x8.subarray(0x1e));
      outLocation[0x9] = 0;                          // 0x43f80c..0x43f80f: mov eax, [ebp+0x14]; mov byte [eax+9], 0
      // 0x43f813..0x43f81a: lea eax, [ebx+0x30]; push eax; push [ebp+0x18]; call strcpy
      // UNVERIFIED: original can overflow s4 here (unbounded strcpy from received data, X8)
      sub_469210(outText, this.field_0x8.subarray(0x28));
      outText[0x4f] = 0;                         // 0x43f81f..0x43f822: mov eax, [ebp+0x18]; mov byte [eax+0x4f], 0
      return 0x1;                             // 0x43f826..0x43f830: add esp, 0x18; mov eax, 1; pop ebx; pop ebp; ret 0x14
    }

    // Port of sub_43f833 — PseudoC-result/sub_43f833.c; ghidra fcn.0043f833.c; disasm 0x43f833
    // thiscall (ecx = this, s0 = char* dst 0x26, s1 = int16* out, s2 = char* dst 0x50), ret 0xc (0x43f860/0x43f8a6).
    /** Reads two strings and a word from a type-0x7a message with sub-word 1; returns 1 or 0. */
    readMsg7aTexts(outText26: any, outWord: any, outText50: any): any {
      const buf = this.field_0x8;                                  // payload +0x8..+0x107
      if (this.field_0x108 < 0x4a) return 0;                       // 0x43f839..0x43f840: cmp dword [ebx+0x108], 0x4a; jl → xor eax,eax
      if ((this.getMessageType() | 0) !== 0x7a) return 0;               // 0x43f842..0x43f84c: call sub_41f040; cmp eax, 0x7a; jne
      // 0x43f84e..0x43f85a: push dword [ebx+0xe]; call sub_472c98 (ntohs); cmp ax, 0x1; je 0x43f863
      if ((Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8)) & 0xffff) !== 1) return 0; // 0x43f85c: xor eax, eax; ret 0xc
      sub_469380(outText26, buf.subarray(0x28 - 8), 0x26);               // 0x43f863..0x43f86c: push 0x26; lea eax,[ebx+0x28]; push eax; push [ebp+8]; call sub_469380
      outText26[0x25] = 0;                                               // 0x43f871..0x43f876: xor eax,eax; mov ecx,[ebp+8]; mov byte [ecx+0x25], al
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x50 - 8))));              // 0x43f879..0x43f884: push dword [ebx+0x50]; call sub_472c98; mov ecx,[ebp+0xc]; mov word [ecx], ax
      sub_469380(outText50, buf.subarray(0x52 - 8), 0x50);               // 0x43f887..0x43f890: push 0x50; lea eax,[ebx+0x52]; push eax; push [ebp+0x10]; call sub_469380
      outText50[0x4f] = 0;                                               // 0x43f895..0x43f898: mov eax,[ebp+0x10]; mov byte [eax+0x4f], 0x0
      return 1;                                                   // 0x43f89f: mov eax, 0x1; 0x43f8a6: ret 0xc
    }

    // Port of sub_43f8b0 — PseudoC-result/sub_43f8b0.c; ghidra fcn.0043f8b0.c; disasm 0x43f8b0
    // thiscall (ecx = this, s0 = int16* out, s1 = char* dst 0x10), ret 0x8 (0x43f8dd/0x43f90d).
    /** Reads port and 16-byte host name from a type-0x7a message with sub-word 1; returns 1/0. */
    readMsg7aHostPort(outPort: any, outHostName: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x4a) return 0;                       // 0x43f8b6..0x43f8bd: cmp dword [ebx+0x108], 0x4a; jl
      if ((this.getMessageType() | 0) !== 0x7a) return 0;               // 0x43f8bf..0x43f8c9: call sub_41f040; cmp eax, 0x7a; jne
      // 0x43f8cb..0x43f8d7: push dword [ebx+0xe]; call sub_472c98 (ntohs); cmp ax, 0x1; je 0x43f8e0
      if ((Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8)) & 0xffff) !== 1) return 0; // 0x43f8d9: xor eax, eax; ret 0x8
      sub_469380(outHostName, buf.subarray(0x16 - 8), 0x10);               // 0x43f8e0..0x43f8e9: push 0x10; lea eax,[ebx+0x16]; push eax; push [ebp+0xc]; call sub_469380
      outHostName[0xf] = 0;                                                // 0x43f8ee..0x43f8f1: mov eax,[ebp+0xc]; mov byte [eax+0xf], 0x0
      outPort.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x26 - 8))));              // 0x43f8f5..0x43f900: push dword [ebx+0x26]; call sub_472c98; mov ecx,[ebp+8]; mov word [ecx], ax
      return 1;                                                   // 0x43f906: mov eax, 0x1; 0x43f90d: ret 0x8
    }

    // Port of sub_43f910 — PseudoC-result/sub_43f910.c; ghidra fcn.0043f910.c; disasm 0x43f910
    // thiscall (ecx = this per _abi.json Q10; s0..s9 out-params), ret 0x28 (0x43f93c/0x43f9ca). No direct call site.
    /** Reads a type-8 record (sub-word 0): id, words and five strings; returns 1 or 0. */
    readMsg08Record(outId: any, outWord0: any, outText0: any, outWord1: any, outWord2: any, outText1: any, outText2: any, outWord3: any, outText3: any, outText4: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x62) return 0;                       // 0x43f916..0x43f91d: cmp dword [ebx+0x108], 0x62; jl
      if ((this.getMessageType() | 0) !== 0x8) return 0;                // 0x43f91f..0x43f929: call sub_41f040; cmp eax, 0x8; jne
      // 0x43f92b..0x43f936: push dword [ebx+0x30]; call sub_472c98 (ntohs); test ax, ax; je 0x43f93f
      if ((Ordinal_WSOCK32_15(rd16u(buf, 0x30 - 8)) & 0xffff) !== 0) return 0; // 0x43f938: xor eax, eax; ret 0x28
      outId.set(Ordinal_WSOCK32_14(rd32(buf, 0xa - 8)) | 0);                 // 0x43f93f..0x43f94a: push dword [ebx+0xa]; call sub_472c26 (ntohl); mov ecx,[ebp+8]; mov dword [ecx], eax
      outWord0.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8))));               // 0x43f94c..0x43f957: push dword [ebx+0xe]; call sub_472c98; mov ecx,[ebp+0xc]; mov word [ecx], ax
      // UNVERIFIED: original can overflow s2/s5/s6/s8/s9 here (unbounded strcpy from the payload, decision X8).
      sub_469210(outText0, buf.subarray(0x10 - 8));                     // 0x43f95a..0x43f961: lea eax,[ebx+0x10]; push eax; push [ebp+0x10]; call sub_469210 (strcpy)
      outWord1.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x24 - 8))));              // 0x43f966..0x43f971: push dword [ebx+0x24]; call sub_472c98; mov ecx,[ebp+0x14]; mov word [ecx], ax
      outWord2.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x26 - 8))));              // 0x43f974..0x43f97f: push dword [ebx+0x26]; call sub_472c98; mov ecx,[ebp+0x18]; mov word [ecx], ax
      sub_469210(outText1, buf.subarray(0x28 - 8));                     // 0x43f982..0x43f989: lea eax,[ebx+0x28]; push eax; push [ebp+0x1c]; call sub_469210
      sub_469210(outText2, buf.subarray(0x34 - 8));                     // 0x43f98e..0x43f995: lea eax,[ebx+0x34]; push eax; push [ebp+0x20]; call sub_469210
      outWord3.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x3e - 8))));              // 0x43f99a..0x43f9a5: push dword [ebx+0x3e]; call sub_472c98; mov ecx,[ebp+0x24]; mov word [ecx], ax
      sub_469210(outText3, buf.subarray(0x40 - 8));                     // 0x43f9a8..0x43f9af: lea eax,[ebx+0x40]; push eax; push [ebp+0x28]; call sub_469210
      sub_469210(outText4, buf.subarray(0x68 - 8));                     // 0x43f9b4..0x43f9bb: lea eax,[ebx+0x68]; push eax; push [ebp+0x2c]; call sub_469210
      return 1;                                                   // 0x43f9c3: mov eax, 0x1; 0x43f9ca: ret 0x28
    }

    // Port of sub_43f9d0 — PseudoC-result/sub_43f9d0.c; ghidra fcn.0043f9d0.c; disasm 0x43f9d0
    // thiscall (ecx = this per _abi.json Q10; s0, s1 = int16* out), ret 0x8 (0x43f9f7/0x43fa2a). No direct call site.
    /** Reads a type-7 message word, plus a second word when the flag dword is 1; returns 1/0. */
    readMsg07Words(outWord: any, outOptionalWord: any): any {
      const buf = this.field_0x8;
      outOptionalWord.set(0);                                                  // 0x43f9d6..0x43f9d9: mov eax,[ebp+0xc]; mov word [eax], 0x0
      if (this.field_0x108 < 0x8) return 0;                        // 0x43f9de..0x43f9e5: cmp dword [ebx+0x108], 0x8; jl
      if ((this.getMessageType() | 0) !== 0x7) return 0;                // 0x43f9e7..0x43f9f1: call sub_41f040; cmp eax, 0x7; je 0x43f9fa (else xor eax,eax; ret 0x8)
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));               // 0x43f9fa..0x43fa05: push dword [ebx+0xa]; call sub_472c98; mov ecx,[ebp+8]; mov word [ecx], ax
      // 0x43fa08..0x43fa13: push dword [ebx+0xc]; call sub_472c26 (ntohl); cmp eax, 0x1; jne 0x43fa23
      if ((Ordinal_WSOCK32_14(rd32(buf, 0xc - 8)) | 0) === 1) {
        outOptionalWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x10 - 8))));            // 0x43fa15..0x43fa20: push dword [ebx+0x10]; call sub_472c98; mov ecx,[ebp+0xc]; mov word [ecx], ax
      }
      return 1;                                                   // 0x43fa23: mov eax, 0x1; 0x43fa2a: ret 0x8
    }

    // Port of sub_43fa30 — PseudoC-result/sub_43fa30.c; ghidra fcn.0043fa30.c; disasm 0x43fa30
    // thiscall (ecx = this per _abi.json Q10; s0 = int16* out), ret 0x4 (0x43fa4f/0x43fa67). No direct call site.
    /** Reads the word at +0x30 of a type-8 message; returns 1 or 0. */
    readMsg08Word(outWord: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x2a) return 0;                       // 0x43fa36..0x43fa3d: cmp dword [ebx+0x108], 0x2a; jl
      if ((this.getMessageType() | 0) !== 0x8) return 0;                // 0x43fa3f..0x43fa49: call sub_41f040; cmp eax, 0x8; je 0x43fa52
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x30 - 8))));              // 0x43fa52..0x43fa5d: push dword [ebx+0x30]; call sub_472c98; mov ecx,[ebp+8]; mov word [ecx], ax
      return 1;                                                   // 0x43fa60: mov eax, 0x1; 0x43fa67: ret 0x4
    }

    // Port of sub_43fa70 — PseudoC-result/sub_43fa70.c; ghidra fcn.0043fa70.c; disasm 0x43fa70
    // thiscall (ecx = this, s0 = int16* out), ret 0x4 (0x43fa8f/0x43faa7).
    /** Reads the word of a type-0x16 message; returns 1 or 0. */
    readMsg16Word(outWord: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x4) return 0;                        // 0x43fa76..0x43fa7d: cmp dword [ebx+0x108], 0x4; jl
      if ((this.getMessageType() | 0) !== 0x16) return 0;               // 0x43fa7f..0x43fa89: call sub_41f040; cmp eax, 0x16; je 0x43fa92
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));               // 0x43fa92..0x43fa9d: push dword [ebx+0xa]; call sub_472c98; mov ecx,[ebp+8]; mov word [ecx], ax
      return 1;                                                   // 0x43faa0: mov eax, 0x1; 0x43faa7: ret 0x4
    }

    // Port of sub_43fab0 — PseudoC-result/sub_43fab0.c; ghidra fcn.0043fab0.c; disasm 0x43fab0
    // thiscall (ecx = this, s0 = char* dst, s1 = int16* out), ret 0x8 (0x43fad7/0x43fb0f).
    /** Reads a type-6 message's string and optional word (default 0x2a08); returns 1 or 0. */
    readMsg06TextAndPort(outText: any, outPort: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x6) return 0;                        // 0x43fab6..0x43fac1: mov eax, 0x6; cmp dword [ebx+0x108], eax; jl
      if ((this.getMessageType() | 0) !== 0x6) return 0;                // 0x43fac3..0x43fad1: call sub_41f040; mov ecx, 0x6; cmp eax, ecx; je 0x43fada
      // UNVERIFIED: original can overflow s0 here (unbounded strcpy from the payload, decision X8).
      sub_469210(outText, buf.subarray(0xa - 8));                      // 0x43fada..0x43fae1: lea eax,[ebx+0xa]; push eax; push [ebp+8]; call sub_469210 (strcpy)
      outPort.set(0x2a08);                                             // 0x43fae6..0x43fae9: mov eax,[ebp+0xc]; mov word [eax], 0x2a08
      if (this.field_0x108 > 0x14) {                               // 0x43faf1..0x43faf8: cmp dword [ebx+0x108], 0x14; jle 0x43fb08
        outPort.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x1b - 8))));            // 0x43fafa..0x43fb05: push dword [ebx+0x1b]; call sub_472c98; mov ecx,[ebp+0xc]; mov word [ecx], ax
      }
      return 1;                                                   // 0x43fb08: mov eax, 0x1; 0x43fb0f: ret 0x8
    }

    // Port of sub_43fb12 — PseudoC-result/sub_43fb12.c; ghidra fcn.0043fb12.c; disasm 0x43fb12
    // thiscall (ecx = this, s0 = char* dst (0x11 bytes written), s1 = int32* out), ret 0x8 (0x43fb31/0x43fb65).
    /** Reads a type-0x2b message: 16-char string and a word; returns 1 or 0. */
    readMsg2b(outText: any, outWord: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x14) return 0;                       // 0x43fb18..0x43fb1f: cmp dword [ebx+0x108], 0x14; jl
      if ((this.getMessageType() | 0) !== 0x2b) return 0;               // 0x43fb21..0x43fb2b: call sub_41f040; cmp eax, 0x2b; je 0x43fb34
      sub_469170(outText, buf.subarray(0xa - 8), 0x10);                // 0x43fb34..0x43fb3d: push 0x10; lea eax,[ebx+0xa]; push eax; push [ebp+8]; call sub_469170 (strncpy)
      outText[0x10] = 0;                                               // 0x43fb42..0x43fb45: mov eax,[ebp+8]; mov byte [eax+0x10], 0x0
      // 0x43fb49..0x43fb59: push dword [ebx+0x1b]; call sub_472c98; and eax, 0xffff; mov ecx,[ebp+0xc]; mov dword [ecx], eax
      outWord.set(Ordinal_WSOCK32_15(rd16u(buf, 0x1b - 8)) & 0xffff);
      return 1;                                                   // 0x43fb5e: mov eax, 0x1; 0x43fb65: ret 0x8
    }

    // Port of sub_43fb68 — PseudoC-result/sub_43fb68.c; ghidra fcn.0043fb68.c; disasm 0x43fb68
    // thiscall (ecx = this, s0 = char* dst (0x32 bytes written), s1 = char* dst (0x11 bytes written), s2 = int32* out),
    // ret 0xc (0x43fb87/0x43fbd1).
    /** Reads a type-0x2a message: two strings and a word; returns 1 or 0. */
    readMsg2a(outText49: any, outText16: any, outWord: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x46) return 0;                       // 0x43fb6e..0x43fb75: cmp dword [ebx+0x108], 0x46; jl
      if ((this.getMessageType() | 0) !== 0x2a) return 0;               // 0x43fb77..0x43fb81: call sub_41f040; cmp eax, 0x2a; je 0x43fb8a
      sub_469170(outText49, buf.subarray(0xa - 8), 0x31);                // 0x43fb8a..0x43fb93: push 0x31; lea eax,[ebx+0xa]; push eax; push [ebp+8]; call sub_469170 (strncpy)
      outText49[0x31] = 0;                                               // 0x43fb98..0x43fb9d: xor eax,eax; mov ecx,[ebp+8]; mov byte [ecx+0x31], al
      sub_469170(outText16, buf.subarray(0x3c - 8), 0x10);               // 0x43fba0..0x43fba9: push 0x10; lea ecx,[ebx+0x3c]; push ecx; push [ebp+0xc]; call sub_469170
      outText16[0x10] = 0;                                               // 0x43fbae..0x43fbb1: mov eax,[ebp+0xc]; mov byte [eax+0x10], 0x0
      // 0x43fbb5..0x43fbc5: push dword [ebx+0x4d]; call sub_472c98; and eax, 0xffff; mov ecx,[ebp+0x10]; mov dword [ecx], eax
      outWord.set(Ordinal_WSOCK32_15(rd16u(buf, 0x4d - 8)) & 0xffff);
      return 1;                                                   // 0x43fbca: mov eax, 0x1; 0x43fbd1: ret 0xc
    }

    // Port of sub_43fbd4 — PseudoC-result/sub_43fbd4.c; ghidra fcn.0043fbd4.c; disasm 0x43fbd4
    // thiscall (ecx = this, s0 = int16* out, s1 = int32* out), ret 0x8 (0x43fbf3/0x43fc18).
    /** Reads a type-0x79 message: one word and one dword; returns 1 or 0. */
    readMsg79(outWord: any, outValue: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0xc) return 0;                        // 0x43fbda..0x43fbe1: cmp dword [ebx+0x108], 0xc; jl
      if ((this.getMessageType() | 0) !== 0x79) return 0;               // 0x43fbe3..0x43fbed: call sub_41f040; cmp eax, 0x79; je 0x43fbf6
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8))));               // 0x43fbf6..0x43fc01: push dword [ebx+0xe]; call sub_472c98; mov ecx,[ebp+8]; mov word [ecx], ax
      outValue.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);                // 0x43fc04..0x43fc0f: push dword [ebx+0x10]; call sub_472c26 (ntohl); mov ecx,[ebp+0xc]; mov dword [ecx], eax
      return 1;                                                   // 0x43fc11: mov eax, 0x1; 0x43fc18: ret 0x8
    }

    // Port of sub_43fc20 — PseudoC-result/sub_43fc20.c; ghidra fcn.0043fc20.c; disasm 0x43fc20
    // thiscall (ecx = this per _abi.json Q10; s0, s1 = int32* out), ret 0x8 (0x43fc3f/0x43fc63). No direct call site.
    /** Reads a type-5 message's two dwords (+0xe then +0xa); returns 1 or 0. */
    readMsg05(outValueE: any, outValueA: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0xa) return 0;                        // 0x43fc26..0x43fc2d: cmp dword [ebx+0x108], 0xa; jl
      if ((this.getMessageType() | 0) !== 0x5) return 0;                // 0x43fc2f..0x43fc39: call sub_41f040; cmp eax, 0x5; je 0x43fc42
      outValueE.set(Ordinal_WSOCK32_14(rd32(buf, 0xe - 8)) | 0);                 // 0x43fc42..0x43fc4d: push dword [ebx+0xe]; call sub_472c26 (ntohl); mov ecx,[ebp+8]; mov dword [ecx], eax
      outValueA.set(Ordinal_WSOCK32_14(rd32(buf, 0xa - 8)) | 0);                 // 0x43fc4f..0x43fc5a: push dword [ebx+0xa]; call sub_472c26; mov ecx,[ebp+0xc]; mov dword [ecx], eax
      return 1;                                                   // 0x43fc5c: mov eax, 0x1; 0x43fc63: ret 0x8
    }

    // Port of sub_43fc66 — PseudoC-result/sub_43fc66.c; ghidra fcn.0043fc66.c; disasm 0x43fc66
    // thiscall (ecx = this; s0 = int32* out, s1/s3/s6/s7/s9 = int16* out, s2/s4/s5/s8/s10/s11/s12 = char* dst),
    // ret 0x34 (0x43fc8f/0x43fd92).
    /** Reads a full type-0x7a game record into thirteen out-params; returns 1 or 0. */
    readMsg7aGameRecord(outGameId: any, outWord0: any, outHostName: any, outPort: any, outText40: any, outPlayerName: any, outWord1: any, outWord2: any, outLocation: any, outWord3: any, outText10: any, outDescription: any, outComment: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x79) return 0;                       // 0x43fc74..0x43fc7b: cmp dword [ebx+0x108], 0x79; jl
      if ((this.getMessageType() | 0) !== 0x7a) return 0;               // 0x43fc7d..0x43fc87: call sub_41f040; cmp eax, 0x7a; je 0x43fc92 (else xor eax,eax; ret 0x34)
      outGameId.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);                // 0x43fc92..0x43fc9d: push dword [ebx+0x10]; call sub_472c26 (ntohl); mov ecx,[ebp+8]; mov dword [ecx], eax
      outWord0.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x14 - 8))));              // 0x43fc9f..0x43fcaa: push dword [ebx+0x14]; call sub_472c98; mov ecx,[ebp+0xc]; mov word [ecx], ax
      sub_469380(outHostName, buf.subarray(0x16 - 8), 0x10);               // 0x43fcad..0x43fcb6: push 0x10; lea ecx,[ebx+0x16]; push ecx; push [ebp+0x10]; call sub_469380
      outHostName[0xf] = 0;                                                // 0x43fcbb..0x43fcc0: xor ecx,ecx; mov edx,[ebp+0x10]; mov byte [edx+0xf], cl
      outPort.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x26 - 8))));              // 0x43fcc3..0x43fcce: push dword [ebx+0x26]; call sub_472c98; mov ecx,[ebp+0x14]; mov word [ecx], ax
      sub_469380(outText40, buf.subarray(0x28 - 8), 0x28);              // 0x43fcd1..0x43fcd8: push 0x28; lea ecx,[ebx+0x28]; push ecx; push edi; call sub_469380
      outText40[0x27] = 0;                                              // 0x43fcdd: mov byte [edi+0x27], 0x0
      sub_469380(outPlayerName, buf.subarray(0x50 - 8), 0x14);               // 0x43fce1..0x43fcea: push 0x14; lea ecx,[ebx+0x50]; push ecx; push [ebp+0x1c]; call sub_469380
      outPlayerName[0x13] = 0;                                               // 0x43fcef..0x43fcf2: mov ecx,[ebp+0x1c]; mov byte [ecx+0x13], 0x0
      outWord1.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x64 - 8))));              // 0x43fcf6..0x43fd01: push dword [ebx+0x64]; call sub_472c98; mov ecx,[ebp+0x20]; mov word [ecx], ax
      outWord2.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x66 - 8))));              // 0x43fd04..0x43fd0f: push dword [ebx+0x66]; call sub_472c98; mov ecx,[ebp+0x24]; mov word [ecx], ax
      sub_469380(outLocation, buf.subarray(0x68 - 8), 0xa);                // 0x43fd12..0x43fd1b: push 0xa; lea ecx,[ebx+0x68]; push ecx; push [ebp+0x28]; call sub_469380
      outLocation[0x9] = 0;                                                // 0x43fd20..0x43fd23: mov ecx,[ebp+0x28]; mov byte [ecx+0x9], 0x0
      outWord3.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x72 - 8))));              // 0x43fd27..0x43fd32: push dword [ebx+0x72]; call sub_472c98; mov ecx,[ebp+0x2c]; mov word [ecx], ax
      // UNVERIFIED: original can overflow s10 here (unbounded strcpy from the payload, decision X8).
      sub_469210(outText10, buf.subarray(0x74 - 8));                    // 0x43fd35..0x43fd3c: lea ecx,[ebx+0x74]; push ecx; push [ebp+0x30]; call sub_469210 (strcpy)
      outText10[0x9] = 0;                                               // 0x43fd41..0x43fd44: mov ecx,[ebp+0x30]; mov byte [ecx+0x9], 0x0
      // UNVERIFIED: original can overflow s11 here (unbounded strcpy from the payload, decision X8).
      sub_469210(outDescription, buf.subarray(0x7e - 8));                    // 0x43fd48..0x43fd4f: lea ecx,[ebx+0x7e]; push ecx; push [ebp+0x34]; call sub_469210
      outDescription[0x35] = 0;                                              // 0x43fd54..0x43fd57: mov ecx,[ebp+0x34]; mov byte [ecx+0x35], 0x0
      sub_469380(outComment, buf.subarray(0xb5 - 8), 0x27);              // 0x43fd5b..0x43fd65: push 0x27; lea ecx,[ebx+0xb5]; push ecx; push esi; call sub_469380
      outComment[0x27] = 0;                                              // 0x43fd6a: mov byte [esi+0x27], 0x0
      // 0x43fd71..0x43fd7d: push esi; call sub_469274 (strlen); cmp eax, 0x1; jae 0x43fd89 (unsigned)
      if (ult(sub_469274(outComment), 1)) {
        sub_469210(outComment, outText40);                                     // 0x43fd7f..0x43fd81: push edi; push esi; call sub_469210 (strcpy(s12, s4))
      }
      return 1;                                                   // 0x43fd89: mov eax, 0x1; 0x43fd92: ret 0x34
    }

    // Port of sub_43fd95 — PseudoC-result/sub_43fd95.c; ghidra fcn.0043fd95.c; disasm 0x43fd95
    // thiscall (ecx = this, s0 = int16* out), ret 0x4 (0x43fdc0/0x43fdd8).
    /** Reads the word at +0xe of a type-0x7a/0x7b message; returns 1 or 0. */
    readMsg7aOr7bSubWord(outWord: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x8) return 0;                        // 0x43fd9b..0x43fda2: cmp dword [ebx+0x108], 0x8; jl 0x43fdbc
      // 0x43fda4..0x43fdae: call sub_41f040; cmp eax, 0x7a; je 0x43fdc3
      // 0x43fdb0..0x43fdba: call sub_41f040; cmp eax, 0x7b; je 0x43fdc3
      if ((this.getMessageType() | 0) !== 0x7a && (this.getMessageType() | 0) !== 0x7b) return 0; // 0x43fdbc: xor eax, eax; ret 0x4
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xe - 8))));               // 0x43fdc3..0x43fdce: push dword [ebx+0xe]; call sub_472c98; mov ecx,[ebp+8]; mov word [ecx], ax
      return 1;                                                   // 0x43fdd1: mov eax, 0x1; 0x43fdd8: ret 0x4
    }

    // Port of sub_43fde0 — PseudoC-result/sub_43fde0.c; ghidra fcn.0043fde0.c; disasm 0x43fde0
    // thiscall (ecx = this, s0 = int32* out, s1 = char* dst 0x10, s2 = int16* out), ret 0xc (0x43fdff/0x43fe3c).
    /** Reads game id, 16-byte host name and port from a type-0x7b message; returns 1 or 0. */
    readMsg7bHostKey(outGameId: any, outHostName: any, outPort: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x22) return 0;                       // 0x43fde6..0x43fded: cmp dword [ebx+0x108], 0x22; jl
      if ((this.getMessageType() | 0) !== 0x7b) return 0;               // 0x43fdef..0x43fdf9: call sub_41f040; cmp eax, 0x7b; je 0x43fe02
      outGameId.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);                // 0x43fe02..0x43fe0d: push dword [ebx+0x10]; call sub_472c26 (ntohl); mov ecx,[ebp+8]; mov dword [ecx], eax
      sub_469380(outHostName, buf.subarray(0x18 - 8), 0x10);               // 0x43fe0f..0x43fe18: push 0x10; lea eax,[ebx+0x18]; push eax; push [ebp+0xc]; call sub_469380
      outHostName[0xf] = 0;                                                // 0x43fe1d..0x43fe20: mov eax,[ebp+0xc]; mov byte [eax+0xf], 0x0
      outPort.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0x28 - 8))));              // 0x43fe24..0x43fe2f: push dword [ebx+0x28]; call sub_472c98; mov ecx,[ebp+0x10]; mov word [ecx], ax
      return 1;                                                   // 0x43fe35: mov eax, 0x1; 0x43fe3c: ret 0xc
    }

    // Port of sub_43fe40 — PseudoC-result/sub_43fe40.c; ghidra fcn.0043fe40.c; disasm 0x43fe40
    // thiscall (ecx = this, s0 = int32* out), ret 0x4 (0x43fe6b/0x43fe82).
    /** Reads the dword at +0xa of a message typed 0x78..0x7f; returns 1 or 0. */
    readMsg78to7fDword(outValue: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x6) return 0;                        // 0x43fe46..0x43fe4d: cmp dword [ebx+0x108], 0x6; jl 0x43fe67
      if ((this.getMessageType() | 0) < 0x78) return 0;                 // 0x43fe4f..0x43fe59: call sub_41f040; cmp eax, 0x78; jl 0x43fe67
      if ((this.getMessageType() | 0) > 0x7f) return 0;                 // 0x43fe5b..0x43fe65: call sub_41f040; cmp eax, 0x7f; jle 0x43fe6e (else xor eax,eax; ret 0x4)
      outValue.set(Ordinal_WSOCK32_14(rd32(buf, 0xa - 8)) | 0);                 // 0x43fe6e..0x43fe79: push dword [ebx+0xa]; call sub_472c26 (ntohl); mov ecx,[ebp+8]; mov dword [ecx], eax
      return 1;                                                   // 0x43fe7b: mov eax, 0x1; 0x43fe82: ret 0x4
    }

    // Port of sub_43fe85 — PseudoC-result/sub_43fe85.c; ghidra fcn.0043fe85.c; disasm 0x43fe85
    // thiscall (ecx = this, s0, s1 = int32* out), ret 0x8 (0x43fea4/0x43fec8).
    /** Reads a type-0x7c message's two dwords; returns 1 or 0. */
    readMsg7c(outValue0: any, outValue1: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x10) return 0;                       // 0x43fe8b..0x43fe92: cmp dword [ebx+0x108], 0x10; jl
      if ((this.getMessageType() | 0) !== 0x7c) return 0;               // 0x43fe94..0x43fe9e: call sub_41f040; cmp eax, 0x7c; je 0x43fea7
      outValue0.set(Ordinal_WSOCK32_14(rd32(buf, 0x10 - 8)) | 0);                // 0x43fea7..0x43feb2: push dword [ebx+0x10]; call sub_472c26 (ntohl); mov ecx,[ebp+8]; mov dword [ecx], eax
      outValue1.set(Ordinal_WSOCK32_14(rd32(buf, 0x14 - 8)) | 0);                // 0x43feb4..0x43febf: push dword [ebx+0x14]; call sub_472c26; mov ecx,[ebp+0xc]; mov dword [ecx], eax
      return 1;                                                   // 0x43fec1: mov eax, 0x1; 0x43fec8: ret 0x8
    }

    // Port of sub_43fed0 — PseudoC-result/sub_43fed0.c; ghidra fcn.0043fed0.c; disasm 0x43fed0
    // thiscall (ecx = this, s0, s1 = int16* out), ret 0x8 (0x43feef/0x43ff15).
    /** Reads a type-0x65 message's two words; returns 1 or 0. */
    readMsg65Words(outWord0: any, outWord1: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x6) return 0;                        // 0x43fed6..0x43fedd: cmp dword [ebx+0x108], 0x6; jl
      if ((this.getMessageType() | 0) !== 0x65) return 0;               // 0x43fedf..0x43fee9: call sub_41f040; cmp eax, 0x65; je 0x43fef2
      outWord0.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));               // 0x43fef2..0x43fefd: push dword [ebx+0xa]; call sub_472c98; mov ecx,[ebp+8]; mov word [ecx], ax
      outWord1.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xc - 8))));               // 0x43ff00..0x43ff0b: push dword [ebx+0xc]; call sub_472c98; mov ecx,[ebp+0xc]; mov word [ecx], ax
      return 1;                                                   // 0x43ff0e: mov eax, 0x1; 0x43ff15: ret 0x8
    }

    // Port of sub_43ff18 — PseudoC-result/sub_43ff18.c; ghidra fcn.0043ff18.c; disasm 0x43ff18
    // thiscall (ecx = this, s0 = int16* out), ret 0x4 (0x43ff39/0x43ff51).
    /** Reads the word of a type-0x100 message; returns 1 or 0. */
    readMsg100Word(outWord: any): any {
      const buf = this.field_0x8;
      if (this.field_0x108 < 0x4) return 0;                        // 0x43ff1e..0x43ff25: cmp dword [ebx+0x108], 0x4; jl
      if ((this.getMessageType() | 0) !== 0x100) return 0;              // 0x43ff27..0x43ff33: call sub_41f040; cmp eax, 0x100; je 0x43ff3c
      outWord.set(i16(Ordinal_WSOCK32_15(rd16u(buf, 0xa - 8))));               // 0x43ff3c..0x43ff47: push dword [ebx+0xa]; call sub_472c98; mov ecx,[ebp+8]; mov word [ecx], ax
      return 1;                                                   // 0x43ff4a: mov eax, 0x1; 0x43ff51: ret 0x4
    }

    // Port of sub_43ff54 — PseudoC-result/sub_43ff54.c; ghidra fcn.0043ff54.c; disasm 0x43ff54
    // __thiscall (ecx = this, @0x43ff58), 1 stack slot (ret 4): s0 = int32 out-param.
    // If length >= 4 and the message type (sub_41f040) is in 0x3c..0x40, stores ntohl(dword +0xa) to *s0 and returns 1;
    // otherwise returns 0.
    /** Reads the dword at +0xa of a message typed 0x3c..0x40; returns 1 or 0. */
    readMsg3cTo40PlayerId(outPlayerId: any): any {
      // 0x43ff5a..0x43ff61: cmp dword [ebx+0x108], 4; jl 0x43ff7b (signed)
      if (this.field_0x108 < 0x4) {
        return 0;                                         // 0x43ff7b: xor eax, eax; ret 4
      }
      let eax: any = this.getMessageType();                          // 0x43ff63..0x43ff65: mov ecx, ebx; call sub_41f040
      if (eax < 0x3c) {                                   // 0x43ff6a..0x43ff6d: cmp eax, 0x3c; jl 0x43ff7b (signed)
        return 0;                                         // 0x43ff7b: xor eax, eax; ret 4
      }
      eax = this.getMessageType();                              // 0x43ff6f..0x43ff71: mov ecx, ebx; call sub_41f040
      if (eax > 0x40) {                                   // 0x43ff76..0x43ff79: cmp eax, 0x40; jle 0x43ff82 (signed)
        return 0;                                         // 0x43ff7b: xor eax, eax; ret 4
      }
      // 0x43ff82..0x43ff85: push dword [ebx+0xa]; call sub_472c26 (WSOCK32 #14 ntohl)
      eax = Ordinal_WSOCK32_14(rd32(this.field_0x8, 0x2));
      outPlayerId.set(eax);                                        // 0x43ff8a..0x43ff8d: mov ecx, [ebp+8]; mov dword [ecx], eax
      return 1;                                           // 0x43ff8f: mov eax, 1; ret 4
    }

    // Port of sub_43ffa0 — PseudoC-result/sub_43ffa0.c; ghidra fcn.0043ffa0.c; disasm 0x43ffa0
    // __thiscall (ecx = this, @0x43ffa4), 2 stack slots (ret 8): s0, s1 = int32 out-params.
    // If length >= 0xa and the message type (sub_41f040) is 0x29, stores ntohl(dword +0xa) to *s0 and
    // ntohl(dword +0xe) to *s1 and returns 1; otherwise returns 0.
    /** Reads a type-0x29 message's two dwords; returns 1 or 0. */
    readMsg29(outValue0: any, outValue1: any): any {
      // 0x43ffa6..0x43ffad: cmp dword [ebx+0x108], 0xa; jl 0x43ffbb (signed)
      if (this.field_0x108 < 0xa) {
        return 0;                                         // 0x43ffbb: xor eax, eax; ret 8
      }
      let eax: any = this.getMessageType();                          // 0x43ffaf..0x43ffb1: mov ecx, ebx; call sub_41f040
      if (eax !== 0x29) {                                 // 0x43ffb6..0x43ffb9: cmp eax, 0x29; je 0x43ffc2
        return 0;                                         // 0x43ffbb: xor eax, eax; ret 8
      }
      // 0x43ffc2..0x43ffc5: push dword [ebx+0xa]; call sub_472c26 (WSOCK32 #14 ntohl)
      eax = Ordinal_WSOCK32_14(rd32(this.field_0x8, 0x2));
      outValue0.set(eax);                                        // 0x43ffca..0x43ffcd: mov ecx, [ebp+8]; mov dword [ecx], eax
      // 0x43ffcf..0x43ffd2: push dword [ebx+0xe]; call sub_472c26 (WSOCK32 #14 ntohl)
      eax = Ordinal_WSOCK32_14(rd32(this.field_0x8, 0x6));
      outValue1.set(eax);                                        // 0x43ffd7..0x43ffda: mov ecx, [ebp+0xc]; mov dword [ecx], eax
      return 1;                                           // 0x43ffdc: mov eax, 1; ret 8
    }

    // Port of sub_43ffe6 — PseudoC-result/sub_43ffe6.c; ghidra fcn.0043ffe6.c; disasm 0x43ffe6
    // __thiscall (ecx = this, spilled to [ebp-4] @0x43ffea), 1 stack slot (ret 4): s0 = host-order int32.
    // Stores htonl(s0) as the dword at +0xa of the payload.
    /** Overwrites the payload dword at +0xa with htonl(value). */
    patchPayloadDwordAt0a(value: any): any {
      // 0x43ffed..0x43fff0: push dword [ebp+8]; call sub_472c2c (WSOCK32 #8 htonl)
      const eax = Ordinal_WSOCK32_8(value);
      wr32(this.field_0x8, 0x2, eax);                    // 0x43fff5..0x43fff8: mov ecx, [ebp-4]; mov dword [ecx+0xa], eax
      // _abi.json returns "none". (At the ret 0x43fffe eax still holds the htonl result from 0x43fff0.)
      return;                                             // eax not set: original returns caller's stale eax
    }

    // Port of sub_4421d0 — PseudoC-result/sub_4421d0.c; ghidra fcn.004421d0.c; disasm 0x4421d0
    // __thiscall (ecx = this, spilled to [ebp-4] @0x4421d4), no stack slots (plain ret). Returns the length +0x108.
    /** Returns the payload length at +0x108. */
    getPayloadLength(): any {
      return this.field_0x108;                           // 0x4421d7..0x4421da: mov eax, [ebp-4]; mov eax, [eax+0x108]
    }

    // Port of sub_4421f0 — PseudoC-result/sub_4421f0.c; ghidra fcn.004421f0.c; disasm 0x4421f0
    // __thiscall (ecx = this, spilled to [ebp-4] @0x4421f4), no stack slots (plain ret). Returns this+0x8, the start
    // of the payload byte buffer (§12b: a pointer to the start of a byte buffer is the Uint8Array itself).
    /** Returns the payload byte buffer (+0x8). */
    getPayloadBytes(): any {
      return this.field_0x8;                             // 0x4421f7..0x4421fa: mov eax, [ebp-4]; add eax, 0x8
    }
}

