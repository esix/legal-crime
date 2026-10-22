// CRefItem_48d620 — vtable 0x48d620, size 0x11c (docs/specs/structs/Network.md §CRefItem_48d620;
// _layouts.json "CRefItem_48d620"). Base CRefItem (0x477800). Built from a received CBuffer256 by sub_43e332
// (new 0x11c @0x43e3fc -> sub_43dee0). Also holds the shared accessors sub_426a70 / sub_436e40 / sub_436e60 /
// sub_436e80 / sub_436ee0 / sub_436f00 (Network.md "Owner refinements"; open question 6: some of their call sites
// are on objects the tracker did not type).
// <imports>
import { fieldPtr, i16, ref } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass, sub_43e670, sub_43fc66 } from "./classes.ts";
import { sub_469380, sub_46af0c } from "./crt.js";
// </imports>

// Port of sub_426a70 — PseudoC-result/sub_426a70.c; ghidra fcn.00426a70.c; disasm 0x426a70
// Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x64 (char[0x28]).
export function sub_426a70(ecx: any) {
  const eax = ecx;                                  // 0x426a74..0x426a77: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x64;                            // 0x426a7a: add eax, 0x64 (pointer to the embedded char[0x28])
}

// Port of sub_436e40 — PseudoC-result/sub_436e40.c; ghidra fcn.00436e40.c; disasm 0x436e40
// Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0xe (char[0x14]).
export function sub_436e40(ecx: any) {
  const eax = ecx;                                  // 0x436e44..0x436e47: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0xe;                             // 0x436e4a: add eax, 0xe (pointer to the embedded char[0x14])
}

// Port of sub_436e60 — PseudoC-result/sub_436e60.c; ghidra fcn.00436e60.c; disasm 0x436e60
// Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x58 (char[0xa]).
export function sub_436e60(ecx: any) {
  const eax = ecx;                                  // 0x436e64..0x436e67: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x58;                            // 0x436e6a: add eax, 0x58 (pointer to the embedded char[0xa])
}

// Port of sub_436e80 — PseudoC-result/sub_436e80.c; ghidra fcn.00436e80.c; disasm 0x436e80
// Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x8c (char[0x36]).
export function sub_436e80(ecx: any) {
  const eax = ecx;                                  // 0x436e84..0x436e87: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x8c;                            // 0x436e8a: add eax, 0x8c (pointer to the embedded char[0x36])
}

// Port of sub_436ee0 — PseudoC-result/sub_436ee0.c; ghidra fcn.00436ee0.c; disasm 0x436ee0
// Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns the int16 at +0x62 in ax.
export function sub_436ee0(ecx: any) {
  const eax = ecx;                                  // 0x436ee4..0x436ee7: mov [ebp-4], ecx; mov eax, [ebp-4]
  // 0x436eea: mov ax, word [eax+0x62]. Only ax is loaded; the upper 16 bits of eax are the high half of the object
  // pointer. UNVERIFIED: not modelled; every caller (0x435900.., 0x43e2a2, 0x43e2b1) uses ax only (_abi.json
  // caller_use "ax").
  return eax.field_0x62;
}

// Port of sub_436f00 — PseudoC-result/sub_436f00.c; ghidra fcn.00436f00.c; disasm 0x436f00
// Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns &this->field_0x4e (char[0xa]).
export function sub_436f00(ecx: any) {
  const eax = ecx;                                  // 0x436f04..0x436f07: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x4e;                            // 0x436f0a: add eax, 0x4e (pointer to the embedded char[0xa])
}

// Port of sub_43e080 — PseudoC-result/sub_43e080.c; ghidra fcn.0043e080.c; disasm 0x43e080
// __thiscall (ecx = this), 1 stack slot (ret 4): s0 = destination object (ecx of sub_43e670).
// Returns 1 if sub_43e670(s0, +0x8, &+0x108, +0x118) is nonzero, else 0.
export function sub_43e080(ecx: any, s0: any) {
  const ebx = ecx;                                  // 0x43e084: mov ebx, ecx
  // 0x43e086: push dword [ebx+0x118] (s2; dword push of the int16 field, decision X1: callee uses the low 16 bits)
  // 0x43e08c..0x43e092: lea eax, [ebx+0x108]; push eax (s1)
  // 0x43e093: push dword [ebx+0x8] (s0)
  // 0x43e096..0x43e099: mov ecx, [ebp+8]; call sub_43e670
  const eax = sub_43e670(s0, ebx.field_0x8, ebx.field_0x108, ebx.field_0x118);
  // 0x43e09e..0x43e0a3: cmp eax, 1; sbb eax, eax; inc eax -> (eax !== 0) ? 1 : 0
  return eax !== 0 ? 1 : 0;
}

// vtable 0x48d620
export class CRefItem_48d620 extends CRefItem {
    // Port of sub_43e510 — PseudoC-result/sub_43e510.c; ghidra (absent); disasm 0x43e510
    // Deleting dtor (vtable 0x48d620 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        setClass(this, CRefItem_48d620);                         // 0x43e51a: mov dword [ebx], 0x48d620
        this.destructRefItem();                                // 0x43e520..0x43e522: mov ecx, ebx; call sub_417710
        if ((flags & 0x1) !== 0) {                         // 0x43e527..0x43e52b: test byte [ebp+8], 1; je 0x43e536
          sub_46af0c(this);                              // 0x43e52d..0x43e533: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      return this;                                       // 0x43e536: mov eax, ebx; 0x43e53a: ret 0x4
    }

    // Port of sub_43dee0 — PseudoC-result/sub_43dee0.c; ghidra fcn.0043dee0.c; disasm 0x43dee0
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = received CBuffer256 (esi). Parses the record into the
    // fields (sub_43fc66), resolves the host string at +0x108 into the SOCKADDR_IN at +0xf8, deletes the buffer.
    /** Constructor (CRefItem_48d620). */
    initRefItem48d620(s0: any): any {
      this.initRefItem(0);                               // 0x43deec..0x43def0: push 0; mov ecx, ebx; call sub_4176c0
      setClass(this, CRefItem_48d620);                           // 0x43def5: mov dword [ebx], 0x48d620
      // 0x43defb..0x43df37: push &+0x64, &+0x8c, &+0x4e, &+0x62, &+0x58, &+0x24, &+0x22, &+0xe, &+0x26, &+0x118,
      // &+0x108, &+0xc, &+0x8 (last pushed = s0). 0x43df38: mov [ebp-4], ecx (ecx = &+0x108).
      // 0x43df3b..0x43df3d: mov ecx, esi; call sub_43fc66
      const eax = sub_43fc66(s0, ref(this, 'field_0x8'), ref(this, 'field_0xc'), this.field_0x108,
        ref(this, 'field_0x118'), this.field_0x26, this.field_0xe, ref(this, 'field_0x22'), ref(this, 'field_0x24'),
        this.field_0x58, ref(this, 'field_0x62'), this.field_0x4e, this.field_0x8c, this.field_0x64);
      this.field_0xf4 = eax | 0;                         // 0x43df42: mov dword [ebx+0xf4], eax
      // edi is loaded only by the gethostbyname path (0x43df5d); it is read only at 0x43dfd6, which is reached only when
      // the same byte +0x108 is again not a digit, i.e. after that path ran.
      let edi: any = 0;
      const dl = this.field_0x108[0];                    // 0x43df48..0x43df4b: mov ecx, [ebp-4]; mov dl, byte [ecx]
      if (dl < 0x30 || dl > 0x39) {                     // 0x43df4d..0x43df55: cmp dl, 0x30; jl 0x43df57; cmp dl, 0x39; jle 0x43df78
        // 0x43df57..0x43df5d: push ecx (&+0x108); call 0x472c68 (WSOCK32 #52 gethostbyname); mov edi, eax
        edi = Ordinal_WSOCK32_52(this.field_0x108);
        if (edi === 0) {                                // 0x43df5f..0x43df61: test edi, edi; jne 0x43df78
          this.field_0xf4 = 0;                           // 0x43df63: mov dword [ebx+0xf4], 0x0
          return this;                                   // 0x43df6d: mov eax, ebx; 0x43df75: ret 0x4
        }
      }
      this.field_0xf8.field_0x0 = 2;                     // 0x43df78: mov word [ebx+0xf8], 0x2 (sin_family)
      const cl = this.field_0x108[0];                    // 0x43df81: mov cl, byte [ebx+0x108]
      if (cl < 0x30 || cl > 0x39) {                     // 0x43df87..0x43df8f: cmp cl, 0x30; jl 0x43dfd6; cmp cl, 0x39; jg 0x43dfd6
        // 0x43dfd6..0x43dfec: movsx ecx, word [edi+0xa] (h_length); push ecx; mov ecx, [edi+0xc]; push dword [ecx]
        // (h_addr_list[0]); lea ecx, [ebx+0xfc]; push ecx; call sub_469380 (memmove); add esp, 0xc; jmp 0x43dfa3
        // Destination is &sin_addr (struct field) and source a host byte buffer: deserialized by the sub_469380
        // struct<->bytes rule (_conventions.md §12b). UNVERIFIED: the hostent shape comes from the WSOCK32 host stub
        // (same form as sub_440c90 @0x440dd3).
        sub_469380(fieldPtr(this.field_0xf8, 0x4), edi.field_0xc[0], i16(edi.field_0xa));
      } else {
        // 0x43df91..0x43df98: lea ecx, [ebx+0x108]; push ecx; call 0x472c50 (WSOCK32 #10 inet_addr)
        this.field_0xf8.field_0x4 = Ordinal_WSOCK32_10(this.field_0x108) >>> 0; // 0x43df9d: mov dword [ebx+0xfc], eax
      }
      // 0x43dfa3..0x43dfa9: push dword [ebx+0x118]; call 0x472c6e (WSOCK32 #9 htons). The dword push covers +0x118..+0x11b;
      // htons reads only the low 16 bits (decision X1; _layouts.json 0x118:i32-arg16).
      this.field_0xf8.field_0x2 = Ordinal_WSOCK32_9(this.field_0x118) & 0xffff; // 0x43dfae: mov word [ebx+0xfa], ax
      if (s0 !== 0) {                                  // 0x43dfb5..0x43dfb7: test esi, esi; je 0x43dfc1
        s0.vt0(1);                        // 0x43dfb9..0x43dfbf: push 1; mov ecx, esi; mov edx, [esi]; call [edx]
      }
      this.field_0xf0 = 0;                               // 0x43dfc1: mov dword [ebx+0xf0], 0x0
      return this;                                       // 0x43dfcb: mov eax, ebx; 0x43dfd3: ret 0x4
    }
}
