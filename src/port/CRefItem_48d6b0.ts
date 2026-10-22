// CRefItem_48d6b0 — vtable 0x48d6b0, size 0x1c (docs/specs/structs/Network.md §CRefItem_48d6b0;
// _layouts.json "CRefItem_48d6b0"). Base CRefItem (0x477800). A host address item: word +0x8 = sin_family,
// word +0xa = sin_port, dword +0xc = sin_addr (flat fields per _layouts.json), dword +0x18.
// Allocated in sub_4401e1, sub_4402e0, sub_440c90.
// <imports>
import { csbyte, fieldPtr, i16 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { memmove, crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48d6b0
export class CRefItem_48d6b0 extends CRefItem {
    // Port of sub_442110 — PseudoC-result/sub_442110.c; ghidra (absent); disasm 0x442110
    // Deleting dtor (vtable 0x48d6b0 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        setClass(this, CRefItem_48d6b0);                         // 0x44211a: mov dword [ebx], 0x48d6b0
        this.destructRefItem();                                // 0x442120..0x442122: mov ecx, ebx; call sub_417710
        if ((flags & 0x1) !== 0) {                         // 0x442127..0x44212b: test byte [ebp+8], 1; je 0x442136
          crtOperatorDelete(this);                              // 0x44212d..0x442133: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      return this;                                       // 0x442136: mov eax, ebx; 0x44213a: ret 0x4
    }

    // Port of sub_43e580 — PseudoC-result/sub_43e580.c; ghidra fcn.0043e580.c; disasm 0x43e580
    // Ctor. __thiscall (ecx = this), no stack slots (plain ret).
    /** Constructor (CRefItem_48d6b0). */
    initRefItem48d6b0(): any {
      this.initRefItem(0);                               // 0x43e586..0x43e58a: push 0; mov ecx, ebx; call sub_4176c0
      setClass(this, CRefItem_48d6b0);                           // 0x43e58f: mov dword [ebx], 0x48d6b0
      this.field_0x18 = 0;                               // 0x43e595: mov dword [ebx+0x18], 0x0
      return this;                                       // 0x43e59c: mov eax, ebx; 0x43e5a0: ret
    }

    // Port of sub_43e5a1 — PseudoC-result/sub_43e5a1.c; ghidra fcn.0043e5a1.c; disasm 0x43e5a1
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = char* host (dotted digits or a host name), s1 = port.
    // Fills family/addr/port. Returns 0 if gethostbyname fails, else 1.
    /** Fills the socket address from a dotted IP or host name and port; 0 if lookup fails. */
    resolveAddress(host: any, port: any): any {
      // edi is loaded only by the gethostbyname path (0x43e5be); it is read only at 0x43e600, which is reached only when
      // the same byte [ebx] is again not a digit, i.e. after that path ran (_abi.json: edi not a parameter).
      let edi: any = 0;
      let cl: any = csbyte(host, 0);                          // 0x43e5ac: mov cl, byte [ebx]
      if (cl < 0x30 || cl > 0x39) {                     // 0x43e5ae..0x43e5b6: cmp cl, 0x30; jl 0x43e5b8; cmp cl, 0x39; jle 0x43e5cd
        edi = Ordinal_WSOCK32_52(host);                  // 0x43e5b8..0x43e5be: push ebx; call 0x472c68 (WSOCK32 #52 gethostbyname); mov edi, eax
        if (edi === 0) {                                // 0x43e5c0..0x43e5c2: test edi, edi; jne 0x43e5cd
          return 0;                                     // 0x43e5c4: xor eax, eax; 0x43e5ca: ret 0x8
        }
      }
      this.field_0x8 = 2;                                // 0x43e5cd: mov word [esi+0x8], 0x2 (sin_family)
      cl = csbyte(host, 0);                              // 0x43e5d3: mov cl, byte [ebx]
      if (cl < 0x30 || cl > 0x39) {                     // 0x43e5d5..0x43e5dd: cmp cl, 0x30; jl 0x43e600; cmp cl, 0x39; jg 0x43e600
        // 0x43e600..0x43e613: movsx ecx, word [edi+0xa] (h_length); push ecx; mov ecx, [edi+0xc]; push dword [ecx]
        // (h_addr_list[0]); lea ecx, [esi+0xc]; push ecx; call sub_469380 (memmove); add esp, 0xc; jmp 0x43e5e8
        // Destination is &this->field_0xc (a scalar int32 field) and source a host byte buffer: deserialized by the
        // sub_469380 struct<->bytes rule (_conventions.md §12b). UNVERIFIED: the hostent shape comes from the WSOCK32
        // host stub (same form as sub_440c90 @0x440dd3).
        memmove(fieldPtr(this, 0xc), edi.field_0xc[0], i16(edi.field_0xa));
      } else {
        // 0x43e5df..0x43e5e0: push ebx; call 0x472c50 (WSOCK32 #10 inet_addr)
        this.field_0xc = Ordinal_WSOCK32_10(host) | 0;    // 0x43e5e5: mov dword [esi+0xc], eax
      }
      // 0x43e5e8..0x43e5eb: push dword [ebp+0xc]; call 0x472c6e (WSOCK32 #9 htons)
      this.field_0xa = (Ordinal_WSOCK32_9(port) << 16) >> 16; // 0x43e5f0: mov word [esi+0xa], ax
      return 1;                                         // 0x43e5f4: mov eax, 0x1; 0x43e5fd: ret 0x8
    }
}
