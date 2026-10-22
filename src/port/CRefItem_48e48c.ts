// CRefItem_48e48c — vtable 0x48e48c, size 0xcc (docs/specs/structs/Network.md §CRefItem_48e48c).
// Base CRefItem (tag 0). field_0x8 = char[0x26] (Int8Array), field_0x59 = char[0x50] (Int8Array), int32 +0xac/+0xb0/
// +0xb4/+0xb8, field_0xbc = embedded SOCKADDR_IN (decision X4): +0xbe = field_0xbc.field_0x2 (sin_port),
// +0xc0 = field_0xbc.field_0x4 (sin_addr).
// sub_436d30 / sub_436d50 / sub_436d70 are shared accessors (Network.md open question 6): typed callers pass a
// CRefItem_48e48c (0x45f00d.., in sub_45efb3); the untyped callers in sub_434720 are ported against the same layout.
// WSOCK32 imports are called by their import names (crt-library.md import table): thunk 0x472c68 = #52 gethostbyname,
// 0x472c50 = #10 inet_addr, 0x472c6e = #9 htons.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { csbyte, fieldPtr, i16, localRef } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { strcpy, memmove, crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48e48c
export class CRefItem_48e48c extends CRefItem {
    // Port of sub_45f290 — PseudoC-result/sub_45f290.c; ghidra fcn.0045f290.c; disasm 0x45f290
    // Deleting dtor (vtable 0x48e48c slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48e48c);         // 0x45f29a: mov dword [ebx], 0x48e48c
            this.destructRefItem();                // 0x45f2a0..0x45f2a2: mov ecx, ebx; call sub_417710
            if ((flags & 0x1) !== 0) {         // 0x45f2a7..0x45f2ab: test byte [ebp+0x8], 0x1; je 0x45f2b6
                crtOperatorDelete(this);            // 0x45f2ad..0x45f2b3: push ebx; call sub_46af0c (operator delete); add esp, 0x4
            }
        return this;                         // 0x45f2b6: mov eax, ebx; 0x45f2ba: ret 0x4
    }

    // Port of sub_45ec80 — PseudoC-result/sub_45ec80.c; ghidra fcn.0045ec80.c; disasm 0x45ec80
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256* (record type 0x7a). The buffer is
    // deleted only when sub_43f833 succeeds (the early-out at 0x45ecf2 keeps it).
    /** Constructor (CRefItem_48e48c). */
    initRefItem48e48c(s0: any): any {
        this.initRefItem(0);                 // 0x45ec8e..0x45ec92: push 0x0; mov ecx, esi; call sub_4176c0 (CRefItem tag 0)
        setClass(this, CRefItem_48e48c);             // 0x45ec97: mov dword [esi], 0x48e48c
        const var_24 = localRef(0);         // 0x45ec9d: mov word [ebp-0x24], 0x0 (int16 port, out-param)
        // [ebp-0x20..-0xd]: host string buffer (0x14 bytes, frame layout; next slot is [ebp-0xc])
        // Uninitialised stack in the original, but always written before it is read: sub_43f8b0 fails (and writes
        // nothing) only if +0x108 < 0x4a, type != 0x7a or ntohs(+0xe) != 1 (0x43f8b6..0x43f8d9), exactly the checks
        // sub_43f833 already passed (0x43f839..0x43f85c) on the same unchanged buffer to reach 0x45ed02; on success it
        // copies 0x10 bytes and NUL-terminates at [0xf] (0x43f8e0..0x43f8f1), so bytes 0x10..0x13 are never reached.
        const var_20 = new Int8Array(0x14);
        let edi: any = 0;                        // edi: HOSTENT* (gethostbyname result); read only on the path that sets it
        this.field_0xb0 = 0x1;               // 0x45eca3: mov dword [esi+0xb0], 0x1
        // 0x45ecad..0x45ecb9: push 0x48e47e ("No name given"); lea ecx, [esi+0x8]; push ecx; mov [ebp-0xc], ecx;
        //                     call sub_469210 (strcpy)
        const var_c = this.field_0x8;
        strcpy(var_c, 0x48e47e);
        // 0x45ecbe..0x45ecca: push 0x48e474 ("Have fun!"); lea ecx, [esi+0x59]; push ecx; mov [ebp-0x8], ecx;
        //                     call sub_469210 (strcpy); 0x45eccf: add esp, 0x10
        const var_8 = this.field_0x59;
        strcpy(var_8, 0x48e474);
        // 0x45ecd2..0x45ece0: push [ebp-0x8]; lea ecx, [ebp-0x24]; push ecx; push [ebp-0xc]; mov ecx, ebx; call sub_43f833
        const eax = s0.readMsg7aTexts(var_c, var_24, var_8);
        this.field_0xb8 = eax | 0;         // 0x45eceb: mov [ecx], eax
        if (eax === 0) {                    // 0x45eced..0x45ecf2: test eax, eax; je 0x45ed90
            return this;                     // 0x45ed90: mov eax, esi; 0x45ed98: ret 0x4
        }
        this.field_0xac = i16(var_24.get()); // 0x45ecf8..0x45ecfc: movsx edx, word [ebp-0x24]; mov [esi+0xac], edx
        // 0x45ed02..0x45ed0c: lea edx, [ebp-0x20]; push edx; lea eax, [ebp-0x24]; push eax; mov ecx, ebx; call sub_43f8b0
        const eax2 = s0.readMsg7aHostPort(var_24, var_20);
        this.field_0xb8 = eax2 | 0;        // 0x45ed11..0x45ed14: mov ecx, [ebp-0x4]; mov [ecx], eax
        if (s0 !== 0) {                    // 0x45ed16..0x45ed18: test ebx, ebx; je 0x45ed22
            s0.destroy(0x1);      // 0x45ed1a..0x45ed20: push 0x1; mov ecx, ebx; mov edx, [ebx]; call [edx] (deleting dtor)
        }
        let cl: any = csbyte(var_20, 0);         // 0x45ed22: mov cl, byte [ebp-0x20]
        if (cl < 0x30 || cl > 0x39) {       // 0x45ed25..0x45ed2d: cmp cl, 0x30; jl 0x45ed2f; cmp cl, 0x39; jle 0x45ed52 (signed)
            // 0x45ed2f..0x45ed38: lea ecx, [ebp-0x20]; push ecx; call 0x472c68 (gethostbyname); mov edi, eax
            edi = Ordinal_WSOCK32_52(var_20);
            if (edi === 0) {                // 0x45ed3a..0x45ed3c: test edi, edi; jne 0x45ed52
                this.field_0xb8 = 0;       // 0x45ed3e..0x45ed41: mov eax, [ebp-0x4]; mov dword [eax], 0x0
                return this;                 // 0x45ed47: mov eax, esi; 0x45ed4f: ret 0x4
            }
        }
        this.field_0xbc.field_0x0 = 0x2;     // 0x45ed52: mov word [esi+0xbc], 0x2 (sin_family = AF_INET)
        cl = csbyte(var_20, 0);             // 0x45ed5b: mov cl, byte [ebp-0x20]
        if (cl < 0x30 || cl > 0x39) {       // 0x45ed5e..0x45ed66: cmp cl, 0x30; jl 0x45ed9b; cmp cl, 0x39; jg 0x45ed9b (signed)
            // 0x45ed9b..0x45edb1: movsx ecx, word [edi+0xa] (h_length); push ecx; mov ecx, [edi+0xc]; push dword [ecx]
            // (h_addr_list[0]); lea ecx, [esi+0xc0]; push ecx; call sub_469380 (memmove); add esp, 0xc
            // UNVERIFIED: no W32_HOSTENT layout exists; as in free_433b20.js the gethostbyname host shim's HOSTENT is
            // assumed to be a struct with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
            // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
            // sub_469380 struct<->bytes rule (_conventions.md §12b).
            memmove(fieldPtr(this.field_0xbc, 0x4), edi.field_0xc[0], i16(edi.field_0xa));
            // 0x45edb4: jmp 0x45ed77
        } else {
            // 0x45ed68..0x45ed71: lea eax, [ebp-0x20]; push eax; call 0x472c50 (inet_addr); mov [esi+0xc0], eax
            this.field_0xbc.field_0x4 = Ordinal_WSOCK32_10(var_20) >>> 0;
        }
        // 0x45ed77..0x45ed7f: push dword [ebp-0x24]; call 0x472c6e (htons; reads the low word); mov word [esi+0xbe], ax
        // (the upper word of the pushed dword, [ebp-0x22], is never written: stack garbage, not read by htons)
        this.field_0xbc.field_0x2 = Ordinal_WSOCK32_9(var_24.get()) & 0xffff;
        this.field_0xb4 = 0;                 // 0x45ed86: mov dword [esi+0xb4], 0x0
        return this;                         // 0x45ed90: mov eax, esi; 0x45ed98: ret 0x4
    }

    // Port of sub_436d30 — PseudoC-result/sub_436d30.c; ghidra fcn.00436d30.c; disasm 0x436d30
    // Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0x8 (the char[0x26] array itself, §12b).
    /** Returns the entry's name text buffer at +0x8 (default "No name given"). */
    getEntryName(): any {
        return this.field_0x8;             // 0x436d37..0x436d3a: mov eax, [ebp-0x4]; add eax, 0x8
    }

    // Port of sub_436d50 — PseudoC-result/sub_436d50.c; ghidra fcn.00436d50.c; disasm 0x436d50
    // Getter. __thiscall (ecx = this), plain `ret`. Returns the int32 at +0xac.
    /** Returns the int16 value from the type-0x7a record stored at +0xac (shown as %ld). */
    getEntryNumber(): any {
        return this.field_0xac;            // 0x436d57..0x436d5a: mov eax, [ebp-0x4]; mov eax, [eax+0xac]
    }

    // Port of sub_436d70 — PseudoC-result/sub_436d70.c; ghidra fcn.00436d70.c; disasm 0x436d70
    // Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0x59 (the char[0x50] array itself, §12b).
    /** Returns the entry's comment text buffer at +0x59 (default "Have fun!"). */
    getEntryComment(): any {
        return this.field_0x59;            // 0x436d77..0x436d7a: mov eax, [ebp-0x4]; add eax, 0x59
    }
}
