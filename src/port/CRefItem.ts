// CRefItem — vtable 0x477800, size 8 (docs/specs/structs/WorldScheduler.md §K; _layouts.json "CRefItem").
// Fields: vtable (+0x0), field_0x4 int16 tag, field_0x6 int16 reference count.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { csbyte, fieldPtr, i16, lo16s, localRef, ref } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { setClass } from "./classes.ts";
import { memmove, crtOperatorNew, crtOperatorDelete } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { copyPacketPeerAddress } from "./free_41bf1c.js";
// </imports>

// vtable 0x477800
export class CRefItem {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_417590 — PseudoC-result/sub_417590.c; ghidra (absent); disasm 0x417590
    // Vtable slot +0x4 shared by 26 vtables (WorldScheduler.md §K). Reads no register and no stack slot
    // (plain ret). As a vtable-slot target it still takes ecx first (_conventions.md §7a Q1; _abi.json
    // vslot_ecx_added); virtual callers pass the object, which is ignored.
    /** Return the key used for ordered list insertion (always 0) */
    getSortKey(): any {
        return 0;                           // 0x417593: xor eax, eax
    }

    // Port of sub_417730 — PseudoC-result/sub_417730.c; ghidra (absent); disasm 0x417730
    // CRefItem deleting dtor (vtable 0x477800 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Scalar deleting destructor; frees memory when flags bit 0 set */
    destroy(flags: any): any {
            this.destructRefItem();               // 0x41773a..0x41773c: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {       // 0x417741..0x417745: test byte [ebp+8], 1; je 0x417750
                // 0x417747..0x41774d: push ecx; call sub_46af0c (operator delete); add esp, 4.
                // ecx is still this here: sub_417710 does not modify ecx (it only spills it to [ebp-4]).
                crtOperatorDelete(this);
            }
        return this;                        // 0x417750: mov eax, ebx
    }

    // Port of sub_417710 — PseudoC-result/sub_417710.c; ghidra fcn.00417710.c; disasm 0x417710
    // CRefItem dtor. __thiscall (ecx = this), no stack slots (plain ret).
    /** Non-deleting destructor: resets vtable to CRefItem and clears the tag. */
    destructRefItem(): any {
        setClass(this, CRefItem);            // 0x41771a: mov dword [eax], 0x477800
        this.field_0x4 = 0;                 // 0x417720: mov word [eax+4], 0
        return this;                        // eax = this (0x417717: mov eax, [ebp-4]) at ret
    }

    // Port of sub_41f7a0 — PseudoC-result/sub_41f7a0.c; ghidra fcn.0041f7a0.c; disasm 0x41f7a0
    // AddRef. __thiscall (ecx = this), no stack slots (plain ret).
    /** Increments the reference count (+0x6). */
    addRef(): any {
        this.field_0x6 = ((this.field_0x6 + 1) << 16) >> 16;  // 0x41f7aa: inc word [eax+6]
        return this;                        // eax = this (0x41f7a7: mov eax, [ebp-4]) at ret
    }

    // Port of sub_41f7f0 — PseudoC-result/sub_41f7f0.c; ghidra fcn.0041f7f0.c; disasm 0x41f7f0
    // Release. __thiscall (ecx = this), no stack slots (plain ret). Nothing frees the object at 0.
    /** Decrements the reference count (+0x6) without freeing. */
    release(): any {
        this.field_0x6 = ((this.field_0x6 - 1) << 16) >> 16;  // 0x41f7fa: dec word [eax+6]
        return this;                        // eax = this (0x41f7f7: mov eax, [ebp-4]) at ret
    }

    // Port of sub_4176c0 — PseudoC-result/sub_4176c0.c; ghidra fcn.004176c0.c; disasm 0x4176c0
    // CRefItem ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = tag (callee reads only the low word).
    /** Constructor (CRefItem). */
    initRefItem(arg2: any): any {
        setClass(this, CRefItem);            // 0x4176c3..0x4176c5: mov edx, ecx; mov dword [edx], 0x477800
        this.field_0x4 = lo16s(arg2);       // 0x4176cb..0x4176cf: mov ax, word [ebp+8]; mov word [edx+4], ax
        this.field_0x6 = 0;                 // 0x4176d3: mov word [edx+6], 0
        return this;                        // 0x4176d9: mov eax, edx
    }

    // Port of sub_436ea0 — PseudoC-result/sub_436ea0.c; ghidra fcn.00436ea0.c; disasm 0x436ea0
    // Returns the word at +0x24 (CRefItem_48d620 field_0x24; only caller 0x43589f, followed by cwde).
    /** Returns the 16-bit max player count (+0x24) of this game-session record. */
    getSessionMaxPlayers(): any {
        // 0x436ea4..0x436eaa: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov ax, word [eax+0x24]
        // Only ax is written: the upper 16 bits of eax are the high half of the `this` pointer.
        // UNVERIFIED: upper 16 bits of eax not representable; the only caller (0x4358a4: cwde) uses ax alone.
        return this.field_0x24;                              // 0x436eb1: ret
    }

    // Port of sub_436ec0 — PseudoC-result/sub_436ec0.c; ghidra fcn.00436ec0.c; disasm 0x436ec0
    // Returns the word at +0x22 (CRefItem_48d620 field_0x22; only caller 0x4358a8, followed by cwde).
    /** Returns the 16-bit current player count (+0x22) of this game-session record. */
    getSessionPlayerCount(): any {
        // 0x436ec4..0x436eca: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov ax, word [eax+0x22]
        // Only ax is written: the upper 16 bits of eax are the high half of the `this` pointer.
        // UNVERIFIED: upper 16 bits of eax not representable; the only caller (0x4358ad: cwde) uses ax alone.
        return this.field_0x22;                              // 0x436ed1: ret
    }

    // Port of sub_436f60 — PseudoC-result/sub_436f60.c; ghidra fcn.00436f60.c; disasm 0x436f60
    // __thiscall, ret 4: stores s0 to the dword at +0xf0 (CRefItem_48d620 field_0xf0).
    /** Sets the chosen-session flag (+0xf0) of this game-session record; returns it. */
    setSessionChosen(chosen: any): any {
        // 0x436f64..0x436f6d: mov [ebp-0x4], ecx; mov eax, [ebp+8]; mov ecx, [ebp-0x4]; mov [ecx+0xf0], eax
        this.field_0xf0 = chosen | 0;
        return chosen;                                          // eax = s0 (loaded @0x436f67); 0x436f76: ret 4
    }

    // Port of sub_43c770 — PseudoC-result/sub_43c770.c; ghidra fcn.0043c770.c; disasm 0x43c770
    // __thiscall (ecx = this), plain ret. Returns dword +0x10c (both words).
    /** Returns the packed map location (+0x10c) stored with a message-log entry. */
    getMessageLocation(): any {
        return this.field_0x10c;                                 // 0x43c777..0x43c77a: mov eax, [ebp-4]; mov eax, dword [eax+0x10c]
    }

    // Port of sub_43dff1 — PseudoC-result/sub_43dff1.c; ghidra fcn.0043dff1.c; disasm 0x43dff1
    // __thiscall (ecx = CRefItem_48d620 this), 1 stack slot (ret 4): s0 = received packet (CBuffer256).
    // If the packet matches this item (sub_43e670), re-parse it into this item's fields (sub_43fc66), delete the
    // packet and return 1; otherwise return 0.
    /** If the packet matches this session, re-parses its fields from it, deletes it, returns 1. */
    refreshSessionFromPacket(packet: any): any {
      // 0x43dffc: push dword [ebx+0x118] — int16 field; sub_43e670 reads this slot as a word (movsx word [ebp+0x10]
      // @0x43e6e4), so it is a narrow read (decision X1).
      // 0x43e002..0x43e00c: lea ecx, [ebx+0x108]; push ecx; push dword [ebx+8]; mov [ebp-4], ecx
      const var_4 = this.field_0x108;          // &this->field_0x108 (char[0x10], pointer to offset 0 = the array)
      // 0x43e00f..0x43e011: mov ecx, esi; call sub_43e670 (ret 0xc)
      const eax = packet.matchesGameHostKey(this.field_0x8, var_4, this.field_0x118);
      if (eax === 0) {                        // 0x43e016..0x43e018: test eax, eax; je 0x43e074
        return 0;                             // 0x43e074..0x43e07b: xor eax, eax; ret 4
      }
      // 0x43e01a..0x43e056: push &+0x64, &+0x8c, &+0x4e, &+0x62, &+0x58, &+0x24, &+0x22, &+0xe, &+0x26, &+0x118,
      // [ebp-4] (= &+0x108), &+0xc, &+0x8; mov ecx, esi; call sub_43fc66 (ret 0x34). Result ignored.
      packet.readMsg7aGameRecord(ref(this, 'field_0x8'),                // 0x43e050: lea ecx, [ebx+8]       (s0, int32 out)
        ref(this, 'field_0xc'),                // 0x43e04c: lea ecx, [ebx+0xc]     (s1, int16 out)
        var_4,                                // 0x43e048: mov ecx, [ebp-4]       (s2, char[0x10] at +0x108)
        ref(this, 'field_0x118'),              // 0x43e041: lea ecx, [ebx+0x118]   (s3, int16 out)
        this.field_0x26,                       // 0x43e03d: lea ecx, [ebx+0x26]    (s4, char[0x28])
        this.field_0xe,                        // 0x43e039: lea ecx, [ebx+0xe]     (s5, char[0x14])
        ref(this, 'field_0x22'),               // 0x43e035: lea ecx, [ebx+0x22]    (s6, int16 out)
        ref(this, 'field_0x24'),               // 0x43e031: lea ecx, [ebx+0x24]    (s7, int16 out)
        this.field_0x58,                       // 0x43e02d: lea ecx, [ebx+0x58]    (s8, char[0xa])
        ref(this, 'field_0x62'),               // 0x43e029: lea ecx, [ebx+0x62]    (s9, int16 out)
        this.field_0x4e,                       // 0x43e025: lea ecx, [ebx+0x4e]    (s10, char[0xa])
        this.field_0x8c,                       // 0x43e01e: lea ecx, [ebx+0x8c]    (s11, char[0x36])
        this.field_0x64);                      // 0x43e01a: lea ecx, [ebx+0x64]    (s12, char[0x28])
      if (packet !== 0) {                        // 0x43e05b..0x43e05d: test esi, esi; je 0x43e067
        packet.vt0(0x1);            // 0x43e05f..0x43e065: push 1; mov ecx, esi; call [vt+0] (deleting dtor)
      }
      return 0x1;                             // 0x43e067..0x43e071: mov eax, 1; ret 4
    }

    // Port of sub_43e080 — PseudoC-result/sub_43e080.c; ghidra fcn.0043e080.c; disasm 0x43e080
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = destination object (ecx of sub_43e670).
    // Returns 1 if sub_43e670(s0, +0x8, &+0x108, +0x118) is nonzero, else 0.
    /** Returns 1 if the packet's session id, host name and port match this game-session record. */
    matchesSessionPacket(packet: any): any {
      // 0x43e086: push dword [ebx+0x118] (s2; dword push of the int16 field, decision X1: callee uses the low 16 bits)
      // 0x43e08c..0x43e092: lea eax, [ebx+0x108]; push eax (s1)
      // 0x43e093: push dword [ebx+0x8] (s0)
      // 0x43e096..0x43e099: mov ecx, [ebp+8]; call sub_43e670
      const eax = packet.matchesGameHostKey(this.field_0x8, this.field_0x108, this.field_0x118);
      // 0x43e09e..0x43e0a3: cmp eax, 1; sbb eax, eax; inc eax -> (eax !== 0) ? 1 : 0
      return eax !== 0 ? 1 : 0;
    }

    // Port of sub_45c2a0 — PseudoC-result/sub_45c2a0.c; ghidra fcn.0045c2a0.c; disasm 0x45c2a0
    // __thiscall (ecx = this), plain ret. Returns +0x8.
    /** Returns the player object (+0x8) represented by this alliance-window icon. */
    getAllianceIconPlayer(): any {
      return this.field_0x8;                             // 0x45c2a7..0x45c2aa: mov eax, [ebp-0x4]; mov eax, [eax+0x8]
    }

    // Port of sub_45dd30 — PseudoC-result/sub_45dd30.c; ghidra fcn.0045dd30.c; disasm 0x45dd30
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x8.
    /** Returns the player object (+0x8) of this dragged message-send recipient icon. */
    getDraggedRecipientPlayer(): any {
        return this.field_0x8;             // 0x45dd37..0x45dd3a: mov eax, [ebp-0x4]; mov eax, [eax+0x8]
    }

    // Port of sub_45edb6 — PseudoC-result/sub_45edb6.c; ghidra fcn.0045edb6.c; disasm 0x45edb6
    // __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256* (record type 0x7b; not deleted here).
    // Returns 1 when the buffer's host/port resolves to this item's SOCKADDR_IN address and port, else 0.
    /** Returns 1 if the packet's host/port resolves to this host record's socket address. */
    isPacketFromHostAddress(packet: any): any {
        // UNVERIFIED: [ebp-0x1c], [ebp-0x18] and [ebp-0x14..-0x1] are uninitialised stack until sub_43fde0 writes them
        // (nothing is written when it fails); they start as 0 here.
        const var_1c = localRef(0);         // [ebp-0x1c] int32 (out-param s0 of sub_43fde0, never read here)
        const var_18 = localRef(0);         // [ebp-0x18] int16 port (out-param s2 of sub_43fde0)
        const var_14 = new Int8Array(0x14); // [ebp-0x14..-0x1] host string buffer (frame layout)
        const var_2c = zeroInit({}, 'SOCKADDR_IN'); // [ebp-0x2c..-0x1d] SOCKADDR_IN (decision X4)
        let ebx: any = 0;                        // ebx: HOSTENT* (gethostbyname result); read only on the path that sets it
        // 0x45edc0..0x45edcf: lea eax, [ebp-0x18]; push eax; lea eax, [ebp-0x14]; push eax; lea ecx, [ebp-0x1c]; push ecx;
        //                     mov ecx, [ebp+0x8]; call sub_43fde0
        packet.readMsg7bHostKey(var_1c, var_14, var_18);
        let al: any = csbyte(var_14, 0);         // 0x45edd4: mov al, byte [ebp-0x14]
        if (al < 0x30 || al > 0x39) {       // 0x45edd7..0x45eddd: cmp al, 0x30; jl 0x45eddf; cmp al, 0x39; jle 0x45edee (signed)
            // 0x45eddf..0x45ede8: lea eax, [ebp-0x14]; push eax; call 0x472c68 (gethostbyname); mov ebx, eax
            ebx = Ordinal_WSOCK32_52(var_14);
            if (ebx === 0) {                // 0x45edea..0x45edec: test ebx, ebx; je 0x45ee3d
                return 0;                   // 0x45ee3d: xor eax, eax; 0x45ee43: ret 0x4
            }
        }
        var_2c.field_0x0 = 0x2;             // 0x45edee: mov word [ebp-0x2c], 0x2 (sin_family = AF_INET)
        al = csbyte(var_14, 0);             // 0x45edf4: mov al, byte [ebp-0x14]
        if (al < 0x30 || al > 0x39) {       // 0x45edf7..0x45edfd: cmp al, 0x30; jl 0x45ee46; cmp al, 0x39; jg 0x45ee46 (signed)
            // 0x45ee46..0x45ee59: movsx eax, word [ebx+0xa] (h_length); push eax; mov eax, [ebx+0xc]; push dword [eax]
            // (h_addr_list[0]); lea eax, [ebp-0x28]; push eax; call sub_469380 (memmove); add esp, 0xc
            // UNVERIFIED: no W32_HOSTENT layout exists; as in free_433b20.js the gethostbyname host shim's HOSTENT is
            // assumed to be a struct with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
            // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
            // sub_469380 struct<->bytes rule (_conventions.md §12b).
            memmove(fieldPtr(var_2c, 0x4), ebx.field_0xc[0], i16(ebx.field_0xa));
            // 0x45ee5c: jmp 0x45ee0b
        } else {
            // 0x45edff..0x45ee08: lea eax, [ebp-0x14]; push eax; call 0x472c50 (inet_addr); mov [ebp-0x28], eax
            var_2c.field_0x4 = Ordinal_WSOCK32_10(var_14) >>> 0;
        }

        // 0x45ee0b..0x45ee13: push dword [ebp-0x18]; call 0x472c6e (htons; reads the low word); mov word [ebp-0x2a], ax
        const eax = Ordinal_WSOCK32_9(var_18.get());
        var_2c.field_0x2 = eax & 0xffff;
        // 0x45ee1a..0x45ee23: mov edx, [ecx+0xc0]; cmp edx, [ebp-0x28]; jne 0x45ee3d
        if ((this.field_0xbc.field_0x4 >>> 0) !== (var_2c.field_0x4 >>> 0)) {
            return 0;                       // 0x45ee3d: xor eax, eax; 0x45ee43: ret 0x4
        }

        // 0x45ee25..0x45ee2f: mov cx, word [ecx+0xbe]; cmp cx, ax; jne 0x45ee3d
        if ((this.field_0xbc.field_0x2 & 0xffff) !== (eax & 0xffff)) {
            return 0;                       // 0x45ee3d: xor eax, eax; 0x45ee43: ret 0x4
        }
        return 1;                           // 0x45ee31: mov eax, 0x1; 0x45ee3a: ret 0x4
    }

    // Port of sub_45ee60 — PseudoC-result/sub_45ee60.c; ghidra fcn.0045ee60.c; disasm 0x45ee60
    // Update a CRefItem_48e48c from a 0x7a packet if the packet's host/port matches the item's SOCKADDR_IN.
    // __thiscall (ecx = CRefItem_48e48c), 1 stack slot (ret 0x4): s0 = packet (CBuffer256).
    // Returns 0 when the host lookup fails or the address does not match (packet kept), else +0xb0 after
    // deleting the packet.
    /** If the packet comes from this host's address, re-parses host info, deletes packet. */
    refreshHostFromPacket(packet: any): any {
      // UNVERIFIED: [ebp-0x18] and [ebp-0x14..-0x1] are uninitialised stack slots until sub_43f8b0 writes them (it
      // writes nothing when it fails); they start as 0 here.
      const var_18 = localRef(0);                         // [ebp-0x18] int16 port (out-param of sub_43f8b0 / sub_43f833)
      const var_14 = new Int8Array(0x14);                 // [ebp-0x14..-0x1] host string buffer (frame layout)
      const var_28 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x28..-0x19] SOCKADDR_IN (decision X4)
      let edi: any = 0;                                        // edi: HOSTENT* (gethostbyname result); read only on the path that sets it
      // 0x45ee6e..0x45ee78: lea ecx, [ebp-0x14]; push ecx; lea edx, [ebp-0x18]; push edx; ecx = esi; call sub_43f8b0
      packet.readMsg7aHostPort(var_18, var_14);
      let cl: any = csbyte(var_14, 0);                         // 0x45ee7d: mov cl, byte [ebp-0x14]
      if (cl < 0x30 || cl > 0x39) {                       // 0x45ee80..0x45ee88: cmp cl, 0x30; jl; cmp cl, 0x39; jle 0x45ee9d (signed)
        // 0x45ee8a..0x45ee93: lea ecx, [ebp-0x14]; push ecx; call 0x472c68 (gethostbyname); mov edi, eax
        edi = Ordinal_WSOCK32_52(var_14);
        if (edi === 0) {                                  // 0x45ee95..0x45ee97: test edi, edi; je 0x45ef25
          return 0;                                       // 0x45ef25: xor eax, eax; 0x45ef2d: ret 0x4
        }
      }
      var_28.field_0x0 = 0x2;                             // 0x45ee9d: mov word [ebp-0x28], 0x2 (sin_family = AF_INET)
      cl = csbyte(var_14, 0);                             // 0x45eea3: mov cl, byte [ebp-0x14]
      if (cl < 0x30 || cl > 0x39) {                       // 0x45eea6..0x45eeb2: cmp cl, 0x30; jl 0x45ef30; cmp cl, 0x39; jg 0x45ef30 (signed)
        // 0x45ef30..0x45ef43: movsx ecx, word [edi+0xa] (h_length); push ecx; mov ecx, [edi+0xc]; push dword [ecx]
        // (h_addr_list[0]); lea ecx, [ebp-0x24]; push ecx; call sub_469380 (memmove); add esp, 0xc
        // UNVERIFIED: no W32_HOSTENT layout exists; as in free_433b20.js the gethostbyname host shim's HOSTENT is assumed
        // to be a struct with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
        // sub_469380 struct<->bytes rule (_conventions.md §12b).
        memmove(fieldPtr(var_28, 0x4), edi.field_0xc[0], i16(edi.field_0xa));
        // 0x45ef46: jmp 0x45eec0
      } else {
        // 0x45eeb4..0x45eebd: lea ecx, [ebp-0x14]; push ecx; call 0x472c50 (inet_addr); mov [ebp-0x24], eax
        var_28.field_0x4 = Ordinal_WSOCK32_10(var_14) >>> 0;
      }
      // 0x45eec0..0x45eec8: push dword [ebp-0x18]; call 0x472c6e (htons; reads the low word); mov word [ebp-0x26], ax
      const eax = Ordinal_WSOCK32_9(var_18.get());
      var_28.field_0x2 = eax & 0xffff;
      // 0x45eecc..0x45eed5: mov ecx, [ebx+0xc0]; cmp ecx, [ebp-0x24]; jne 0x45ef25
      if ((this.field_0xbc.field_0x4 >>> 0) !== (var_28.field_0x4 >>> 0)) {
        return 0;                                         // 0x45ef25: xor eax, eax; 0x45ef2d: ret 0x4
      }
      // 0x45eed7..0x45eee1: mov cx, word [ebx+0xbe]; cmp cx, ax; jne 0x45ef25
      if ((this.field_0xbc.field_0x2 & 0xffff) !== (eax & 0xffff)) {
        return 0;                                         // 0x45ef25: xor eax, eax; 0x45ef2d: ret 0x4
      }
      // 0x45eee3..0x45eef1: lea ecx, [ebx+0x59]; push ecx; lea ecx, [ebp-0x18]; push ecx; lea ecx, [ebx+0x8]; push ecx;
      //                     ecx = esi; call sub_43f833
      const r = packet.readMsg7aTexts(this.field_0x8, var_18, this.field_0x59);
      this.field_0xb0 = r | 0;                             // 0x45eef6: mov [ebx+0xb0], eax
      if (r !== 0) {                                      // 0x45eefc..0x45eefe: test eax, eax; je 0x45ef0a
        this.field_0xac = i16(var_18.get());               // 0x45ef00..0x45ef04: movsx ecx, word [ebp-0x18]; mov [ebx+0xac], ecx
      }
      if (packet !== 0) {                                    // 0x45ef0a..0x45ef0c: test esi, esi; je 0x45ef16
        packet.vt0(0x1);                        // 0x45ef0e..0x45ef14: push 0x1; ecx = esi; edx = [esi]; call [edx] (deleting dtor)
      }
      return this.field_0xb0;                              // 0x45ef16: mov eax, [ebx+0xb0]; 0x45ef22: ret 0x4
    }

    // Port of sub_461085 — PseudoC-result/sub_461085.c; ghidra fcn.00461085.c; disasm 0x461085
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
        const var_8 = localRef(0);
        // [ebp-0x4]: only compared after the second sub_43fe40 returned nonzero (it is then written)
        const var_4 = localRef(0);
        // 0x46108e..0x461098: lea eax, [ebp-0x8]; push eax; mov eax, [ebp-0xc]; mov ecx, [eax+0xc]; call sub_43fe40 (result unused)
        this.field_0xc.readMsg78to7fDword(var_8);
        // 0x46109d..0x4610a4: lea eax, [ebp-0x4]; push eax; mov ecx, [ebp+0x8]; call sub_43fe40
        if (packet.readMsg78to7fDword(var_4) !== 0) {                  // 0x4610a9..0x4610ab: test eax, eax; je 0x4610c0
            if (var_8.get() === var_4.get()) {              // 0x4610ad..0x4610b3: mov eax, [ebp-0x8]; cmp eax, [ebp-0x4]; jne 0x4610c0
                return 0x1;                                 // 0x4610b5: mov eax, 0x1; 0x4610bd: ret 0x4
            }
        }
        return 0;                                           // 0x4610c0: xor eax, eax; 0x4610c5: ret 0x4
    }

    // Port of sub_4610c8 — PseudoC-result/sub_4610c8.c; ghidra fcn.004610c8.c; disasm 0x4610c8
    // __fastcall (ecx = CRefItem_48e7f4 pending-packet record: +0x8 last send tick, +0xc packet,
    // +0x10 send count). Resends the packet when >2000 ms have passed: builds a CBuffer256 copy and
    // submits it to the app's communication object (sub_419160). Plain ret.
    /** Resends a copy of the pending packet if over 2000 ms passed; bumps the send count. */
    resendPendingPacketIfDue(): any {
        let eax: any = G.data_477994.getListCommunication();                // 0x4610d3..0x4610d9: mov ecx, [0x477994]; call 0x419160
        const edi = eax;                                    // 0x4610de: mov edi, eax
        if (edi === 0) {                                    // 0x4610e0..0x4610e2: test edi, edi; je 0x461178
            return eax;                                     // 0x461178..0x46117e: ret
        }
        eax = readTickCount();                                 // 0x4610e8: call 0x408b87 (GetTickCount)
        const lim = (this.field_0x8 + 0x7d0) | 0;            // 0x4610ed..0x4610f0: mov ecx, [esi+0x8]; add ecx, 0x7d0
        if ((eax | 0) <= lim) {                             // 0x4610f6..0x4610f8: cmp eax, ecx; jle 0x461178 (signed)
            return eax;                                     // 0x461178..0x46117e: ret
        }
        let ebx: any = crtOperatorNew(0x11c);                        // 0x4610fa..0x461107: push 0x11c; call operator new; mov ebx, eax
        zeroInit(ebx, 'CBuffer256');                        // decision X2: new memory is zero-filled (ctor sub_43e618, _owners_final.json)
        eax = ebx;
        if (ebx !== 0) {                                    // 0x461109..0x46110b: test ebx, ebx; je 0x461116
            eax = ebx.initBuffer256();                          // 0x46110d..0x46110f: mov ecx, ebx; call 0x43e618
            ebx = eax;                                      // 0x461114: mov ebx, eax
        }
        if (ebx === 0) {                                    // 0x461116..0x461118: test ebx, ebx; je 0x461178
            return eax;                                     // 0x461178..0x46117e: ret
        }
        // 0x46111a..0x46111d: lea ecx, [esi+0xc]; mov [ebp-0x4], ecx (var_4 = &esi->field_0xc, only dereferenced)
        const a = this.field_0xc.getPayloadLength();                // 0x461120..0x461122: mov ecx, [ecx]; call 0x4421d0; 0x461127: push eax
        const b = this.field_0xc.getPayloadBytes();                // 0x461128..0x46112d: mov ecx, [ebp-0x4]; mov ecx, [ecx]; call 0x4421f0; 0x461132: push eax
        ebx.loadRawPayload(b, a);                              // 0x461133..0x461135: mov ecx, ebx; call 0x43f5a5
        const var_14 = new Int8Array(0x10);                 // [ebp-0x14..ebp-0x5]: 16-byte stack buffer (memcpy'd by sub_41f0b0 from the packet's +0x10c)
        copyPacketPeerAddress(this.field_0xc, var_14);                  // 0x46113a..0x461143: lea ecx, [ebp-0x14]; push ecx; mov edx, [ebp-0x4]; mov ecx, [edx]; call 0x41f0b0
        ebx.setPeerAddress(var_14);                            // 0x461148..0x46114e: lea ecx, [ebp-0x14]; push ecx; mov ecx, ebx; call 0x4191e0
        eax = edi.queueOutgoingMessage(ebx);                         // 0x461153..0x461156: push ebx; mov ecx, edi; call 0x4420a5
        if (eax === 0) {                                    // 0x46115b..0x46115d: test eax, eax; jne 0x46116d
            if (ebx !== 0) {                                // 0x46115f..0x461161: test ebx, ebx; je 0x461178
                eax = ebx.destroy(1);              // 0x461163..0x461169: push 0x1; mov ecx, ebx; call [[ebx]] (deleting dtor)
            }
            return eax;                                     // 0x46116b -> 0x461178..0x46117e: ret
        }
        eax = readTickCount();                                 // 0x46116d: call 0x408b87 (GetTickCount)
        this.field_0x8 = eax | 0;                            // 0x461172: mov [esi+0x8], eax
        this.field_0x10 = (this.field_0x10 + 1) | 0;          // 0x461175: inc dword [esi+0x10]
        return eax;                                         // 0x461178..0x46117e: ret
    }

    // Port of sub_4614f0 — PseudoC-result/sub_4614f0.c; ghidra fcn.004614f0.c; disasm 0x4614f0
    // __fastcall getter: CRefItem_48e7f4 +0x10 (send count; caller sub_461350 0x46149c compares with 5).
    /** Returns how many times this pending packet has been resent (+0x10). */
    getPendingResendCount(): any {
        // 0x4614f4..0x4614fa: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov eax, [eax+0x10]
        return this.field_0x10;
    }

    // Port of sub_463570 — PseudoC-result/sub_463570.c; ghidra fcn.00463570.c; disasm 0x463570
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x8.
    /** Returns the recipient player object (+0x8) of this money-transfer list entry. */
    getRecipientPlayer(): any {
        return this.field_0x8;             // 0x463577..0x46357a: mov eax, [ebp-0x4]; mov eax, [eax+0x8]; 0x463580: ret
    }

    // Port of sub_463590 — PseudoC-result/sub_463590.c; ghidra fcn.00463590.c; disasm 0x463590
    // Setter. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 → +0xc. Returns s0 (eax = [ebp+0x8]).
    /** Sets the recipient's checked flag (+0xc) in the money-transfer window; returns it. */
    setRecipientChecked(checked: any): any {
        // 0x463597..0x46359d: mov eax, [ebp+0x8]; mov ecx, [ebp-0x4]; mov [ecx+0xc], eax
        this.field_0xc = checked | 0;
        return checked | 0;                      // eax = [ebp+0x8] (0x463597); 0x4635a3: ret 0x4
    }

    // Port of sub_4643a0 — PseudoC-result/sub_4643a0.c; ghidra fcn.004643a0.c; disasm 0x4643a0
    // __fastcall getter: CRefItem_48d620 +0x118 (16-bit).
    /** Returns the 16-bit port (+0x118) of this game-session record. */
    getSessionPort(): any {
        // 0x4643a4..0x4643aa: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov ax, word [eax+0x118]
        // UNVERIFIED: only ax is written; the upper 16 bits of eax are the high half of the `this` pointer
        // (not representable). _abi.json lists returns: eax; the caller sub_464213 (0x464236) pushes the full
        // eax to sub_464160. The stored 16-bit value is returned.
        return this.field_0x118;
    }

    // Port of sub_4643c0 — PseudoC-result/sub_4643c0.c; ghidra fcn.004643c0.c; disasm 0x4643c0
    // __fastcall: returns &this->field_0x108 (CRefItem_48d620 16-byte char array, Network.md:1229).
    /** Returns the host name buffer (+0x108) of this game-session record. */
    getSessionHostName(): any {
        // 0x4643c4..0x4643ca: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; add eax, 0x108
        return this.field_0x108;                             // pointer to the start of the embedded array (§12b)
    }

    // Port of sub_4643e0 — PseudoC-result/sub_4643e0.c; ghidra fcn.004643e0.c; disasm 0x4643e0
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x8.
    /** Returns the session id (+0x8) stored in this message-history record. */
    getHistorySessionId(): any {
        return this.field_0x8;             // 0x4643e7..0x4643ea: mov eax, [ebp-0x4]; mov eax, [eax+0x8]; 0x4643f0: ret
    }

    // Port of sub_464400 — PseudoC-result/sub_464400.c; ghidra fcn.00464400.c; disasm 0x464400
    // Getter. __thiscall (ecx = this), plain `ret`. Writes only ax (word +0x1c); the upper half of eax keeps the
    // high word of `this` (stale, 0x464407: mov eax, [ebp-0x4]). The 16-bit value is returned; the only caller
    // (sub_464280 0x4642bb) compares it as a word (_abi.json caller_use: ax).
    /** Returns the 16-bit port (+0x1c) stored in this message-history record. */
    getHistorySessionPort(): any {
        return this.field_0x1c;            // 0x464407..0x46440a: mov eax, [ebp-0x4]; mov ax, word [eax+0x1c]; 0x464411: ret
    }

    // Port of sub_464420 — PseudoC-result/sub_464420.c; ghidra fcn.00464420.c; disasm 0x464420
    // Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0xc (the embedded char[0x10]).
    /** Returns the host name buffer (+0xc) stored in this message-history record. */
    getHistoryHostName(): any {
        return this.field_0xc;             // 0x464427..0x46442a: mov eax, [ebp-0x4]; add eax, 0xc; 0x464430: ret
    }

    // Port of sub_464440 — PseudoC-result/sub_464440.c; ghidra fcn.00464440.c; disasm 0x464440
    // __fastcall getter: CRefItem_491440 +0x20 (timestamp; caller sub_464307 0x464350 adds 0x927c0).
    /** Returns the GetTickCount time (+0x20) when this message-history record was made. */
    getHistoryTimestamp(): any {
        // 0x464444..0x46444a: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov eax, [eax+0x20]
        return this.field_0x20;
    }

    // Port of sub_419140 — PseudoC-result/sub_419140.c; ghidra fcn.00419140.c; disasm 0x419140
    // __thiscall, plain ret. Getter of dword +0xf0.
    /** Returns the game-session record's chosen flag (+0xf0). */
    isSessionChosen(): any {
        // 0x419144..0x41914a: mov [ebp-4], ecx; mov eax, [ebp-4]; mov eax, dword [eax+0xf0]
        return this.field_0xf0;
    }

    // Port of sub_426a70 — PseudoC-result/sub_426a70.c; ghidra fcn.00426a70.c; disasm 0x426a70
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x64 (char[0x28]).
    /** Returns the game-session record's comment string buffer (+0x64). */
    getSessionComment(): any {
      return this.field_0x64;                            // 0x426a7a: add eax, 0x64 (pointer to the embedded char[0x28])
    }

    // Port of sub_436e40 — PseudoC-result/sub_436e40.c; ghidra fcn.00436e40.c; disasm 0x436e40
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0xe (char[0x14]).
    /** Returns the game-session record's host player name buffer (+0xe). */
    getHostPlayerName(): any {
      return this.field_0xe;                             // 0x436e4a: add eax, 0xe (pointer to the embedded char[0x14])
    }

    // Port of sub_436e60 — PseudoC-result/sub_436e60.c; ghidra fcn.00436e60.c; disasm 0x436e60
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x58 (char[0xa]).
    /** Returns the game-session record's host location string buffer (+0x58). */
    getHostLocation(): any {
      return this.field_0x58;                            // 0x436e6a: add eax, 0x58 (pointer to the embedded char[0xa])
    }

    // Port of sub_436e80 — PseudoC-result/sub_436e80.c; ghidra fcn.00436e80.c; disasm 0x436e80
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x8c (char[0x36]).
    /** Returns the game-session record's description string buffer (+0x8c). */
    getSessionDescription(): any {
      return this.field_0x8c;                            // 0x436e8a: add eax, 0x8c (pointer to the embedded char[0x36])
    }

    // Port of sub_436ee0 — PseudoC-result/sub_436ee0.c; ghidra fcn.00436ee0.c; disasm 0x436ee0
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns the int16 at +0x62 in ax.
    /** Returns the game-session record's int16 game option index (+0x62). */
    getSessionGameOption(): any {
      // 0x436eea: mov ax, word [eax+0x62]. Only ax is loaded; the upper 16 bits of eax are the high half of the object
      // pointer. UNVERIFIED: not modelled; every caller (0x435900.., 0x43e2a2, 0x43e2b1) uses ax only (_abi.json
      // caller_use "ax").
      return this.field_0x62;
    }

    // Port of sub_436f00 — PseudoC-result/sub_436f00.c; ghidra fcn.00436f00.c; disasm 0x436f00
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x4e (char[0xa]).
    /** Returns the game-session record's short text (+0x4e) shown on version mismatch. */
    getSessionVersionText(): any {
      return this.field_0x4e;                            // 0x436f0a: add eax, 0x4e (pointer to the embedded char[0xa])
    }

    vt0(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).getSortKey(...args); }   // call sites not yet resolved
}

