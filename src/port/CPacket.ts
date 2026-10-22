// CPacket — vtable 0x48d81c, base CRefItem 0x477800, size 0x10c (Network.md §CPacket; _layouts.json "CPacket").
// Fields: +0x8 u8[0x100] payload (byte +0x8 = text length, text from +0x9), +0x108 i32 payload length.
// The payload is a Uint8Array(256) (zeroInit); `this + 8 + k` is field_0x8.subarray(k) (§12b).
// Text builders all follow one shape: memset(this+8, 0, 0x100); sprintf(this+9, fmt, ...);
// byte +0x8 = strlen(this+9); +0x108 = strlen + 1 (Network.md §CPacket notes).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CPacket (part 2) — vtable 0x48d81c, base CRefItem 0x477800, size 0x10c (Network.md §CPacket; _layouts.json "CPacket").
// Payload +0x8 is a Uint8Array(256); `this + 0xc` is field_0x8.subarray(4) (§12b).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { lo16s } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { sub_469274, sub_469380, sub_46956c, sub_46af0c, sub_46b340, sub_46b37c } from "./crt.js";
// </imports>

// vtable 0x48d81c
export class CPacket extends CRefItem {
    // Port of sub_444740 — PseudoC-result/sub_444740.c; ghidra fcn.00444740.c (absent); disasm 0x444740
    // CPacket deleting dtor (vtable 0x48d81c slot +0). __thiscall (ecx = this), ret 4: s0 = flags.
    destroy(flags: any): any {
            this.destructPacket();                                // 0x44474a..0x44474c: mov ecx, ebx; call sub_442ba4 (CPacket dtor)
            if ((flags & 0x1) !== 0) {                       // 0x444751..0x444755: test byte [ebp+8], 1; je 0x444760
                sub_46af0c(this);                            // 0x444757..0x44475d: push ebx; call sub_46af0c (operator delete); add esp, 4
            }
        return this;                                         // 0x444760: mov eax, ebx
    }

    // Port of sub_442b70 — PseudoC-result/sub_442b70.c; ghidra fcn.00442b70.c; disasm 0x442b70
    // CPacket ctor. __thiscall (ecx = this), plain ret; returns this.
    /** Constructor (CPacket). */
    initPacket(): any {
        this.initRefItem(0);                                 // 0x442b76..0x442b7a: push 0; mov ecx,ebx; call sub_4176c0 (CRefItem ctor, tag 0)
        setClass(this, CPacket);                             // 0x442b7f: mov dword [ebx], 0x48d81c
        this.field_0x108 = 0;                                // 0x442b85..0x442b87: xor eax,eax; mov [ebx+0x108], eax
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x442b8d..0x442b97: push 0x100; push eax(0); lea eax,[ebx+8]; push eax; call memset
        // 0x442b9c: add esp, 0xc
        return this;                                         // 0x442b9f: mov eax, ebx
    }

    // Port of sub_442ba4 — PseudoC-result/sub_442ba4.c; ghidra fcn.00442ba4.c; disasm 0x442ba4
    // CPacket dtor (non-deleting). __thiscall (ecx = this), plain ret; eax = sub_417710's result.
    /** Destructor (CPacket); does not free the object. */
    destructPacket(): any {
        setClass(this, CPacket);                             // 0x442bae: mov dword [eax], 0x48d81c
        return this.destructRefItem();                             // 0x442bb4..0x442bb6: mov ecx,eax; call sub_417710 (CRefItem dtor)
    }

    // Port of sub_405230 — PseudoC-result/sub_405230.c; ghidra fcn.00405230.c; disasm 0x405230
    // Getter of +0x108 (payload length). __thiscall (ecx = this), plain ret.
    /** Returns the packet payload length (+0x108). */
    getPayloadLength(): any {
        return this.field_0x108;                            // 0x405237..0x40523a: mov eax,[ebp-4]; mov eax,[eax+0x108]
    }

    // Port of sub_405250 — PseudoC-result/sub_405250.c; ghidra fcn.00405250.c; disasm 0x405250
    // Returns &this+8 (payload). __thiscall (ecx = this), plain ret.
    /** Returns the packet payload byte buffer (+0x8). */
    getPayloadBuffer(): any {
        return this.field_0x8;                              // 0x405257..0x40525a: mov eax,[ebp-4]; add eax, 0x8
    }

    // Port of sub_442bc0 — PseudoC-result/sub_442bc0.c; ghidra fcn.00442bc0.c; disasm 0x442bc0
    // Append " %d" to a type-9 text packet. __thiscall (ecx = this), ret 4: s0 (callee reads the low word, movsx).
    /** Appends " %d" recipient id to a type-9 chat message if it fits; returns 1 on success. */
    appendChatRecipientId(recipientId: any): any {
        const eax = this.getControlMessageType();                        // 0x442bc9..0x442bcb: mov ecx,esi; call sub_443fd0 (message type)
        // 0x442bd0..0x442bd7: mov ecx, 9; cmp eax, ecx; jne 0x442be6
        if (eax !== 9) {
            return 0;                                       // 0x442be6: xor eax, eax; ret 4
        }
        const len = this.field_0x108;                        // 0x442bd9: mov eax, [esi+0x108]
        if (!(len <= 0xdc)) {                               // 0x442bdf..0x442be4: cmp eax, 0xdc; jle 0x442bef (signed)
            return 0;                                       // 0x442be6: xor eax, eax; ret 4
        }

        // 0x442bef..0x442bf3: movsx edx, word [ebp+8]; push edx
        // 0x442bf4: push 0x48d71c (" %d")
        // 0x442bf9..0x442bfe: add eax, esi; add eax, 0x8; push eax  (= this + 8 + len)
        if (len < 0) {
            // UNVERIFIED: +0x108 < 0 makes the original write before the payload buffer (this + 8 + len);
            // a pointer before the start of a buffer cannot be represented (§12b).
            throw new Error('UNVERIFIED sub_442bc0: negative packet length ' + len);
        }

        sub_46956c(this.field_0x8.subarray(len), 0x48d71c, lo16s(recipientId)); // 0x442bff: call sprintf
        const var_4 = this.field_0x8.subarray(1);            // 0x442c04..0x442c08: lea eax,[esi+9]; push eax; mov [ebp-4], eax
        this.field_0x8[0] = sub_469274(var_4) & 0xff;        // 0x442c0b..0x442c10: call strlen; mov byte [esi+8], al
        // 0x442c13..0x442c1d: mov eax,[ebp-4]; push eax; call strlen; inc eax; mov [esi+0x108], eax
        this.field_0x108 = (sub_469274(var_4) + 1) | 0;
        // 0x442c23: add esp, 0x14
        return 1;                                           // 0x442c26: mov eax, 0x1; ret 4
    }

    // Port of sub_442c91 — PseudoC-result/sub_442c91.c; ghidra fcn.00442c91.c; disasm 0x442c91
    // Build "-1 2 <s0> \n". __thiscall (ecx = this), ret 4: s0 (low word, movsx). Returns the new +0x108.
    /** Fills the payload with control message "-1 2 <id> \n"; returns the new length. */
    writePlayerIdMessage(playerId: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x442c98..0x442ca3: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x442ca8..0x442cac: movsx eax, word [ebp+8]; push eax
        // 0x442cad: push 0x2; 0x442caf: push 0x48d720 ("-1 %ld %d \n")
        const var_4 = this.field_0x8.subarray(1);            // 0x442cb4..0x442cb8: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        sub_46956c(var_4, 0x48d720, 2, lo16s(playerId));        // 0x442cbb: call sprintf
        const al = sub_469274(var_4) & 0xff;                // 0x442cc0..0x442cc4: mov eax,[ebp-4]; push eax; call strlen
        this.field_0x8[0] = al;                              // 0x442cc9: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;           // 0x442ccc..0x442ccf: movsx eax, al; inc eax
        this.field_0x108 = eax;                              // 0x442cd0: mov [ebx+0x108], eax
        // 0x442cd6: add esp, 0x20
        return eax;                                         // eax at ret 4
    }

    // Port of sub_442ce0 — PseudoC-result/sub_442ce0.c; ghidra fcn.00442ce0.c; disasm 0x442ce0
    // Build "-1 4 ..." (fmt 0x48d72c). __thiscall (ecx = this), ret 0x18: s0 (low word, movsx), s1 (char*), s2,
    // s3 (char*), s4 (low word, movsx), s5. Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-4 player-info control message; returns the new length. */
    writePlayerInfoMessage(playerSlot: any, playerName: any, reservedValue: any, extraText: any, shortValue: any, longValue: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x442ce7..0x442cf2: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x442cf7: push dword [ebp+0x1c] (s5)
        // 0x442cfa: push dword [ebp+0x14] (s3)
        const len3 = sub_469274(extraText);                      // 0x442cfd..0x442d08: push [ebp+0x14]; call strlen; add esp,4; push eax
        // 0x442d09: push dword [ebp+0x10] (s2)
        // 0x442d0c: push dword [ebp+0xc] (s1)
        const len1 = sub_469274(playerName);                      // 0x442d0f..0x442d1a: push [ebp+0xc]; call strlen; add esp,4; push eax
        // 0x442d1b..0x442d1f: movsx eax, word [ebp+0x18]; push eax (s4)
        // 0x442d20..0x442d24: movsx eax, word [ebp+0x8]; push eax (s0)
        // 0x442d25: push 0x4; 0x442d27: push 0x48d72c ("-1 %ld %d %d %lu %s %ld %lu %s %ld \n")
        const var_4 = this.field_0x8.subarray(1);            // 0x442d2c..0x442d30: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sub_46956c(var_4, 0x48d72c, 4, lo16s(playerSlot), lo16s(shortValue), len1, playerName, reservedValue, len3, extraText, longValue); // 0x442d33: call sprintf
        this.field_0x8[0] = sub_469274(var_4) & 0xff;        // 0x442d38..0x442d41: push [ebp-4]; call strlen; mov byte [ebx+8], al
        // 0x442d44..0x442d4e: mov eax,[ebp-4]; push eax; call strlen; inc eax
        const eax = (sub_469274(var_4) + 1) | 0;
        this.field_0x108 = eax;                              // 0x442d4e: mov [ebx+0x108], eax
        // 0x442d54: add esp, 0x40
        return eax;                                         // eax at ret 0x18
    }

    // Port of sub_442d60 — PseudoC-result/sub_442d60.c; ghidra fcn.00442d60.c; disasm 0x442d60
    // Build "-1 7 ..." (fmt 0x48d751). __thiscall (ecx = this), ret 0xc: s0 (char*), s1 (char*), s2 (low word, movsx).
    // Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-7 control message (name, text, value); returns new length. */
    writeNoticeMessage(senderName: any, text: any, value: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x442d67..0x442d72: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x442d77..0x442d7b: movsx eax, word [ebp+0x10]; push eax (s2)
        // 0x442d7c: push dword [ebp+0xc] (s1)
        const len1 = sub_469274(text);                      // 0x442d7f..0x442d8a: push [ebp+0xc]; call strlen; add esp,4; push eax
        // 0x442d8b: push dword [ebp+0x8] (s0)
        const len0 = sub_469274(senderName);                      // 0x442d8e..0x442d99: push [ebp+0x8]; call strlen; add esp,4; push eax
        // 0x442d9a: push 0x7; 0x442d9c: push 0x48d751 ("-1 %ld %lu %s %lu %s %d\n")
        const var_4 = this.field_0x8.subarray(1);            // 0x442da1..0x442da5: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sub_46956c(var_4, 0x48d751, 7, len0, senderName, len1, text, lo16s(value)); // 0x442da8: call sprintf
        this.field_0x8[0] = sub_469274(var_4) & 0xff;        // 0x442dad..0x442db6: push [ebp-4]; call strlen; mov byte [ebx+8], al
        // 0x442db9..0x442dc2: mov eax,[ebp-4]; push eax; call strlen; inc eax
        const eax = (sub_469274(var_4) + 1) | 0;
        this.field_0x108 = eax;                              // 0x442dc3: mov [ebx+0x108], eax
        // 0x442dc9: add esp, 0x34
        return eax;                                         // eax at ret 0xc
    }

    // Port of sub_442e77 — PseudoC-result/sub_442e77.c; ghidra fcn.00442e77.c; disasm 0x442e77
    // Build "-1 6 <s0> \n". __thiscall (ecx = this), ret 4: s0 (low word, movsx). Returns the new +0x108.
    /** Fills the payload with control message "-1 6 <id> \n"; returns the new length. */
    writeKickPlayerMessage(playerId: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x442e7e..0x442e89: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x442e8e..0x442e92: movsx eax, word [ebp+8]; push eax
        // 0x442e93: push 0x6; 0x442e95: push 0x48d720 ("-1 %ld %d \n")
        const var_4 = this.field_0x8.subarray(1);            // 0x442e9a..0x442e9e: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        sub_46956c(var_4, 0x48d720, 6, lo16s(playerId));        // 0x442ea1: call sprintf
        const al = sub_469274(var_4) & 0xff;                // 0x442ea6..0x442eaa: mov eax,[ebp-4]; push eax; call strlen
        this.field_0x8[0] = al;                              // 0x442eaf: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;           // 0x442eb2..0x442eb5: movsx eax, al; inc eax
        this.field_0x108 = eax;                              // 0x442eb6: mov [ebx+0x108], eax
        // 0x442ebc: add esp, 0x20
        return eax;                                         // eax at ret 4
    }

    // Port of sub_442ec6 — PseudoC-result/sub_442ec6.c; ghidra fcn.00442ec6.c; disasm 0x442ec6
    // Build "-1 5 ..." (fmt 0x48d779). __thiscall (ecx = this), ret 8: s0 (char*), s1 (char*).
    // Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-5 chat control message (sender, text); returns new length. */
    writeChatMessage(senderName: any, text: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x442ecd..0x442ed8: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x442edd: push dword [ebp+0xc] (s1)
        const len1 = sub_469274(text);                      // 0x442ee0..0x442eeb: push [ebp+0xc]; call strlen; add esp,4; push eax
        // 0x442eec: push dword [ebp+0x8] (s0)
        const len0 = sub_469274(senderName);                      // 0x442eef..0x442efa: push [ebp+0x8]; call strlen; add esp,4; push eax
        // 0x442efb: push 0x5; 0x442efd: push 0x48d779 ("-1 %ld %lu %s %lu %s \n")
        const var_4 = this.field_0x8.subarray(1);            // 0x442f02..0x442f06: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sub_46956c(var_4, 0x48d779, 5, len0, senderName, len1, text); // 0x442f09: call sprintf
        this.field_0x8[0] = sub_469274(var_4) & 0xff;        // 0x442f0e..0x442f17: push [ebp-4]; call strlen; mov byte [ebx+8], al
        // 0x442f1a..0x442f23: mov eax,[ebp-4]; push eax; call strlen; inc eax
        const eax = (sub_469274(var_4) + 1) | 0;
        this.field_0x108 = eax;                              // 0x442f24: mov [ebx+0x108], eax
        // 0x442f2a: add esp, 0x30
        return eax;                                         // eax at ret 8
    }

    // Port of sub_442f34 — PseudoC-result/sub_442f34.c; ghidra fcn.00442f34.c; disasm 0x442f34
    // Build "-1 3 ..." (fmt 0x48d790). __thiscall (ecx = this), ret 0x18: s0, s1, s2 (char*), s3 (char*), s4, s5
    // (all pushed as full dwords). Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-3 game-settings control message; returns the new length. */
    writeGameSettingsMessage(settingsMode: any, firstValue: any, firstText: any, secondText: any, cashAmount: any, lastValue: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x442f3b..0x442f46: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x442f4b: push dword [ebp+0x1c] (s5)
        // 0x442f4e: push dword [ebp+0x18] (s4)
        // 0x442f51: push dword [ebp+0x14] (s3)
        const len3 = sub_469274(secondText);                      // 0x442f54..0x442f5f: push [ebp+0x14]; call strlen; add esp,4; push eax
        // 0x442f60: push dword [ebp+0x10] (s2)
        const len2 = sub_469274(firstText);                      // 0x442f63..0x442f6e: push [ebp+0x10]; call strlen; add esp,4; push eax
        // 0x442f6f: push dword [ebp+0xc] (s1)
        // 0x442f72: push dword [ebp+0x8] (s0)
        // 0x442f75: push 0x3; 0x442f77: push 0x48d790 ("-1 %ld %ld %ld %lu %s %lu %s %ld %ld\n")
        const var_4 = this.field_0x8.subarray(1);            // 0x442f7c..0x442f80: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sub_46956c(var_4, 0x48d790, 3, settingsMode, firstValue, len2, firstText, len3, secondText, cashAmount, lastValue); // 0x442f83: call sprintf
        this.field_0x8[0] = sub_469274(var_4) & 0xff;        // 0x442f88..0x442f91: push [ebp-4]; call strlen; mov byte [ebx+8], al
        // 0x442f94..0x442f9d: mov eax,[ebp-4]; push eax; call strlen; inc eax
        const eax = (sub_469274(var_4) + 1) | 0;
        this.field_0x108 = eax;                              // 0x442f9e: mov [ebx+0x108], eax
        // 0x442fa4: add esp, 0x40
        return eax;                                         // eax at ret 0x18
    }

    // Port of sub_442fb0 — PseudoC-result/sub_442fb0.c; ghidra fcn.00442fb0.c; disasm 0x442fb0
    // Build "-1 9 ..." (fmt 0x48d7b6). __thiscall (ecx = this), ret 8: s0 (char*), s1 (char*).
    // Returns strlen+1 (= the new +0x108).
    /** Fills the payload with type-9 chat header (sender, text) awaiting recipient ids. */
    writeTargetedChatMessage(senderName: any, text: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x442fb7..0x442fc2: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x442fc7: push dword [ebp+0xc] (s1)
        const len1 = sub_469274(text);                      // 0x442fca..0x442fd5: push [ebp+0xc]; call strlen; add esp,4; push eax
        // 0x442fd6: push dword [ebp+0x8] (s0)
        const len0 = sub_469274(senderName);                      // 0x442fd9..0x442fe4: push [ebp+0x8]; call strlen; add esp,4; push eax
        // 0x442fe5: push 0x9; 0x442fe7: push 0x48d7b6 ("-1 %ld %lu %s %lu %s ")
        const var_4 = this.field_0x8.subarray(1);            // 0x442fec..0x442ff0: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        // UNVERIFIED: decision X8 — the original sprintf has no capacity check; long strings can overflow the payload.
        sub_46956c(var_4, 0x48d7b6, 9, len0, senderName, len1, text); // 0x442ff3: call sprintf
        this.field_0x8[0] = sub_469274(var_4) & 0xff;        // 0x442ff8..0x443001: push [ebp-4]; call strlen; mov byte [ebx+8], al
        // 0x443004..0x44300d: mov eax,[ebp-4]; push eax; call strlen; inc eax
        const eax = (sub_469274(var_4) + 1) | 0;
        this.field_0x108 = eax;                              // 0x44300e: mov [ebx+0x108], eax
        // 0x443014: add esp, 0x30
        return eax;                                         // eax at ret 8
    }

    // Port of sub_443020 — PseudoC-result/sub_443020.c; ghidra fcn.00443020.c; disasm 0x443020
    // Build "-1 10 \n". __thiscall (ecx = this), plain ret. Returns the new +0x108.
    /** Fills the payload with argument-less control message "-1 10 \n"; returns new length. */
    writeControlMessage10(): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x443027..0x443032: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x443037: push 0xa; 0x443039: push 0x48d7cc ("-1 %ld \n")
        const var_4 = this.field_0x8.subarray(1);            // 0x44303e..0x443042: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        sub_46956c(var_4, 0x48d7cc, 0xa);                   // 0x443045: call sprintf
        const al = sub_469274(var_4) & 0xff;                // 0x44304a..0x44304e: mov eax,[ebp-4]; push eax; call strlen
        this.field_0x8[0] = al;                              // 0x443053: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;           // 0x443056..0x443059: movsx eax, al; inc eax
        this.field_0x108 = eax;                              // 0x44305a: mov [ebx+0x108], eax
        // 0x443060: add esp, 0x1c
        return eax;                                         // eax at ret
    }

    // Port of sub_443068 — PseudoC-result/sub_443068.c; ghidra fcn.00443068.c; disasm 0x443068
    // Build "-1 1 \n". __thiscall (ecx = this), plain ret. Returns the new +0x108.
    /** Fills the payload with control message "-1 1 \n" (join request); returns new length. */
    writeJoinRequestMessage(): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x44306f..0x44307a: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x44307f: push 0x1; 0x443081: push 0x48d7cc ("-1 %ld \n")
        const var_4 = this.field_0x8.subarray(1);            // 0x443086..0x44308a: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        sub_46956c(var_4, 0x48d7cc, 1);                     // 0x44308d: call sprintf
        const al = sub_469274(var_4) & 0xff;                // 0x443092..0x443096: mov eax,[ebp-4]; push eax; call strlen
        this.field_0x8[0] = al;                              // 0x44309b: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;           // 0x44309e..0x4430a1: movsx eax, al; inc eax
        this.field_0x108 = eax;                              // 0x4430a2: mov [ebx+0x108], eax
        // 0x4430a8: add esp, 0x1c
        return eax;                                         // eax at ret
    }

    // Port of sub_4430b0 — PseudoC-result/sub_4430b0.c; ghidra fcn.004430b0.c; disasm 0x4430b0
    // Build "-1 0 \n". __thiscall (ecx = this), plain ret. Returns the new +0x108.
    /** Fills the payload with control message "-1 0 \n" (leave game); returns new length. */
    writeQuitMessage(): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x4430b7..0x4430c2: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x4430c7: push 0x0; 0x4430c9: push 0x48d7cc ("-1 %ld \n")
        const var_4 = this.field_0x8.subarray(1);            // 0x4430ce..0x4430d2: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        sub_46956c(var_4, 0x48d7cc, 0);                     // 0x4430d5: call sprintf
        const al = sub_469274(var_4) & 0xff;                // 0x4430da..0x4430de: mov eax,[ebp-4]; push eax; call strlen
        this.field_0x8[0] = al;                              // 0x4430e3: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;           // 0x4430e6..0x4430e9: movsx eax, al; inc eax
        this.field_0x108 = eax;                              // 0x4430ea: mov [ebx+0x108], eax
        // 0x4430f0: add esp, 0x1c
        return eax;                                         // eax at ret
    }

    // Port of sub_4430f8 — PseudoC-result/sub_4430f8.c; ghidra fcn.004430f8.c; disasm 0x4430f8
    // Build "-1 8 <s0> <s1>\n". __thiscall (ecx = this), ret 8: s0, s1 (low words, movsx). Returns the new +0x108.
    /** Fills the payload with control message "-1 8 <a> <b>\n"; returns the new length. */
    writeValuePairMessage(firstValue: any, secondValue: any): any {
        sub_46b37c(this.field_0x8, 0, 0x100);                // 0x4430ff..0x44310a: push 0x100; push 0; lea eax,[ebx+8]; push eax; call memset
        // 0x44310f..0x443113: movsx eax, word [ebp+0xc]; push eax (s1)
        // 0x443114..0x443118: movsx eax, word [ebp+0x8]; push eax (s0)
        // 0x443119: push 0x8; 0x44311b: push 0x48d7d5 ("-1 %ld %d %d\n")
        const var_4 = this.field_0x8.subarray(1);            // 0x443120..0x443124: lea eax,[ebx+9]; push eax; mov [ebp-4], eax
        sub_46956c(var_4, 0x48d7d5, 8, lo16s(firstValue), lo16s(secondValue)); // 0x443127: call sprintf
        const al = sub_469274(var_4) & 0xff;                // 0x44312c..0x443130: mov eax,[ebp-4]; push eax; call strlen
        this.field_0x8[0] = al;                              // 0x443135: mov byte [ebx+8], al
        const eax = (((al << 24) >> 24) + 1) | 0;           // 0x443138..0x44313b: movsx eax, al; inc eax
        this.field_0x108 = eax;                              // 0x44313c: mov [ebx+0x108], eax
        // 0x443142: add esp, 0x24
        return eax;                                         // eax at ret 8
    }

    // Port of sub_443150 — PseudoC-result/sub_443150.c; ghidra fcn.00443150.c; disasm 0x443150
    // Raw payload copy. __thiscall (ecx = this), ret 8: s0 = src bytes, s1 = length (int32).
    // Returns memcpy's result (eax = this+8).
    /** Clears the payload, copies up to 256 bytes into it and sets the length. */
    setPayloadBytes(sourceBytes: any, byteCount: any): any {
        const esi = byteCount | 0;                               // 0x443158: mov esi, [ebp+0xc]
        const var_4 = this.field_0x8;                        // 0x443162..0x443166: lea ecx,[ebx+8]; push ecx; mov [ebp-4], ecx
        sub_46b37c(var_4, 0, 0x100);                        // 0x44315b..0x443169: push 0x100; push 0; ...; call memset
        let ecx: any = 0x100;                                    // 0x44316e: mov ecx, 0x100
        if (!(esi > ecx)) {                                 // 0x443173..0x443175: cmp esi, ecx; jg 0x443179 (signed)
            ecx = esi;                                      // 0x443177: mov ecx, esi
        }

        // 0x443179..0x443180: push ecx; push dword [ebp+8]; mov ecx,[ebp-4]; push ecx
        // UNVERIFIED: a negative s1 passes the signed clamp and memmove gets a huge size_t (original overruns
        // the payload; the crt.js shim throws on the first out-of-bounds write).
        const eax = sub_469380(var_4, sourceBytes, ecx);           // 0x443181: call memmove
        this.field_0x108 = esi;                              // 0x443186: mov [ebx+0x108], esi
        // 0x44318c: add esp, 0x18
        return eax;                                         // eax = memmove result at ret 8
    }

    // Port of sub_443197 — PseudoC-result/sub_443197.c; ghidra fcn.00443197.c; disasm 0x443197
    // Validity test of a "-1 ..." text packet. __thiscall (ecx = this), plain ret.
    /** Returns 1 if the payload is a "-1 ..." text control message of length >= 6. */
    isTextControlMessage(): any {
        if (this.field_0x108 < 6) {                         // 0x44319a..0x4431a1: cmp dword [ecx+0x108], 6; jl 0x4431b6 (signed)
            return 0;                                       // 0x4431b6: xor eax, eax
        }
        if (this.field_0x8[1] !== 0x2d) {                   // 0x4431a3..0x4431a7: cmp byte [ecx+9], 0x2d ('-'); jne 0x4431b6
            return 0;                                       // 0x4431b6: xor eax, eax
        }
        if (this.field_0x8[2] !== 0x31) {                   // 0x4431a9..0x4431ad: cmp byte [ecx+0xa], 0x31 ('1'); jne 0x4431b6
            return 0;                                       // 0x4431b6: xor eax, eax
        }
        return 1;                                           // 0x4431af: mov eax, 0x1
    }

    // Port of sub_443fd0 — PseudoC-result/sub_443fd0.c; ghidra fcn.00443fd0.c; disasm 0x443fd0
    // Message type = atoi(this+0xc) (the number after "-1 "). __thiscall (ecx = this), plain ret.
    /** Returns the control message type parsed (atoi) after the "-1 " prefix. */
    getControlMessageType(): any {
        // 0x443fd4..0x443fdd: mov [ebp-4],ecx; mov eax,[ebp-4]; add eax, 0xc; push eax
        const eax = sub_46b340(this.field_0x8.subarray(4)); // 0x443fde: call sub_46b340 (atoi)
        // 0x443fe3: add esp, 0x4
        return eax;                                         // eax = atoi result
    }
}
