// CRefItem_48d8c4 — vtable 0x48d8c4, size 0x64 (docs/specs/structs/Network.md §CRefItem_48d8c4;
// _layouts.json "CRefItem_48d8c4"). Base CRefItem (0x477800). Built from a text CPacket (sub_444aa0: new 0x64 ->
// sub_444860). Also holds the shared accessors sub_419080 / sub_4190e0 (Network.md open question 6: most of their
// call sites are on objects the tracker did not type).
//
// Layout note: _layouts.json makes +0x24 one char[0x3c] block (+0x24..+0x5f), but the original also accesses the
// dwords +0x58 (sub_444860, sub_4448c0, sub_444d50, sub_444d70) and +0x5c (sub_444860) inside that range. Those
// dword accesses are ported as rd32/wr32 on field_0x24 at offsets 0x34 / 0x38 (§12b), so they alias the bytes
// exactly as in the original. UNVERIFIED: spec gap reported (the string at +0x24 is copied with a length taken
// from the packet, so its real capacity is not determinable from sub_443271).
// <imports>
import { rd32, ref, wr32 } from "../runtime/mem.js";
import { CRefItem, setClass, sub_4176c0, sub_417710 } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
import { sub_442c32 } from "./free_4427a0.js";
import { sub_443271 } from "./free_4431c0.js";
// </imports>

// Port of sub_419080 — PseudoC-result/sub_419080.c; ghidra fcn.00419080.c; disasm 0x419080
// Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns the int16 at +0x8 in ax.
export function sub_419080(ecx: any) {
  const eax = ecx;                                  // 0x419084..0x419087: mov [ebp-4], ecx; mov eax, [ebp-4]
  // 0x41908a: mov ax, word [eax+0x8]. Only ax is loaded; the upper 16 bits of eax are the high half of the object
  // pointer. UNVERIFIED: not modelled (_abi.json says returns eax; the call sites seen compare ax or push eax to
  // callees that read a word).
  return eax.field_0x8;
}

// Port of sub_4190e0 — PseudoC-result/sub_4190e0.c; ghidra fcn.004190e0.c; disasm 0x4190e0
// Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns the int16 at +0xa in ax.
export function sub_4190e0(ecx: any) {
  const eax = ecx;                                  // 0x4190e4..0x4190e7: mov [ebp-4], ecx; mov eax, [ebp-4]
  // 0x4190ea: mov ax, word [eax+0xa]. Only ax is loaded; the upper 16 bits of eax are the high half of the object
  // pointer. UNVERIFIED: not modelled; every caller uses ax only (_abi.json caller_use "ax").
  return eax.field_0xa;
}

// Port of sub_444860 — PseudoC-result/sub_444860.c; ghidra fcn.00444860.c; disasm 0x444860
// Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = CPacket (esi), parsed by sub_443271 and then deleted.
export function sub_444860(ecx: any, s0: any) {
  const ebx = ecx;                                  // 0x444865: mov ebx, ecx
  const esi = s0;                                   // 0x444867: mov esi, [ebp+8]
  sub_4176c0(ebx, 0);                               // 0x44486a..0x44486e: push 0; mov ecx, ebx; call sub_4176c0
  setClass(ebx, CRefItem_48d8c4);                           // 0x444873: mov dword [ebx], 0x48d8c4
  wr32(ebx.field_0x24, 0x34, 1);                    // 0x444879: mov dword [ebx+0x58], 0x1 (inside the +0x24 block, see header)
  wr32(ebx.field_0x24, 0x38, 0);                    // 0x444880: mov dword [ebx+0x5c], 0x0 (inside the +0x24 block, see header)
  // 0x444887..0x44489e: push &+0x60, &+0x24, &+0x20, &+0xc, &+0xa, &+0x8 (last pushed = s0)
  // 0x44489f..0x4448a1: mov ecx, esi; call sub_443271
  sub_443271(esi, ref(ebx, 'field_0x8'), ref(ebx, 'field_0xa'), ebx.field_0xc, ref(ebx, 'field_0x20'),
    ebx.field_0x24, ref(ebx, 'field_0x60'));
  if (esi !== 0) {                                  // 0x4448a6..0x4448a8: test esi, esi; je 0x4448b2
    esi.vt0(1);                        // 0x4448aa..0x4448b0: push 1; mov ecx, esi; mov edx, [esi]; call [edx]
  }
  return ebx;                                       // 0x4448b2: mov eax, ebx; 0x4448b7: ret 0x4
}

// Port of sub_4448c0 — PseudoC-result/sub_4448c0.c; ghidra fcn.004448c0.c; disasm 0x4448c0
// __thiscall (ecx = this), 1 stack slot (ret 4): s0 = CPacket (esi). If the packet's number field matches the word
// at +0x8 (sub_442c32), sets +0x58 = 1, re-parses the packet into the fields, deletes it and returns 1; else 0.
export function sub_4448c0(ecx: any, s0: any) {
  const ebx = ecx;                                  // 0x4448c5: mov ebx, ecx
  const esi = s0;                                   // 0x4448c7: mov esi, [ebp+8]
  // 0x4448ca: push dword [ebx+0x8] (dword push of the int16 field; sub_442c32 reads the low word, decision X1;
  // _layouts.json 0x8:i32-arg16). 0x4448cd..0x4448cf: mov ecx, esi; call sub_442c32
  const eax = sub_442c32(esi, ebx.field_0x8);
  if (eax === 0) {                                  // 0x4448d4..0x4448d6: test eax, eax; je 0x444916
    return 0;                                       // 0x444916: xor eax, eax; 0x44491b: ret 0x4
  }
  const ecx1 = 0x1;                                 // 0x4448d8: mov ecx, 0x1
  wr32(ebx.field_0x24, 0x34, ecx1);                 // 0x4448dd: mov dword [ebx+0x58], ecx (inside the +0x24 block, see header)
  // 0x4448e0..0x4448f7: push &+0x60, &+0x24, &+0x20, &+0xc, &+0xa, &+0x8 (last pushed = s0)
  // 0x4448f8..0x4448fa: mov ecx, esi; call sub_443271
  sub_443271(esi, ref(ebx, 'field_0x8'), ref(ebx, 'field_0xa'), ebx.field_0xc, ref(ebx, 'field_0x20'),
    ebx.field_0x24, ref(ebx, 'field_0x60'));
  if (esi !== 0) {                                  // 0x4448ff..0x444901: test esi, esi; je 0x44490b
    esi.vt0(1);                        // 0x444903..0x444909: push 1; mov ecx, esi; mov edx, [esi]; call [edx]
  }
  return 1;                                         // 0x44490b: mov eax, 0x1; 0x444913: ret 0x4
}

// vtable 0x48d8c4
export class CRefItem_48d8c4 extends CRefItem {
    // Port of sub_444d20 — PseudoC-result/sub_444d20.c; ghidra (absent); disasm 0x444d20
    // Deleting dtor (vtable 0x48d8c4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        setClass(this, CRefItem_48d8c4);                         // 0x444d2a: mov dword [ebx], 0x48d8c4
        sub_417710(this);                                // 0x444d30..0x444d32: mov ecx, ebx; call sub_417710
        if ((flags & 0x1) !== 0) {                         // 0x444d37..0x444d3b: test byte [ebp+8], 1; je 0x444d46
          sub_46af0c(this);                              // 0x444d3d..0x444d43: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      return this;                                       // 0x444d46: mov eax, ebx; 0x444d4a: ret 0x4
    }
}

// Port of sub_444d50 — PseudoC-result/sub_444d50.c; ghidra fcn.00444d50.c; disasm 0x444d50
// __thiscall (ecx = this), no stack slots (plain ret). Returns the dword at +0x58.
export function sub_444d50(ecx: any) {
  const eax = ecx;                                  // 0x444d54..0x444d57: mov [ebp-4], ecx; mov eax, [ebp-4]
  return rd32(eax.field_0x24, 0x34);                // 0x444d5a: mov eax, dword [eax+0x58] (inside the +0x24 block, see header)
}

// Port of sub_444d70 — PseudoC-result/sub_444d70.c; ghidra fcn.00444d70.c; disasm 0x444d70
// __thiscall (ecx = this), no stack slots (plain ret). Clears the dword at +0x58.
export function sub_444d70(ecx: any) {
  const eax = ecx;                                  // 0x444d74..0x444d77: mov [ebp-4], ecx; mov eax, [ebp-4]
  wr32(eax.field_0x24, 0x34, 0);                    // 0x444d7a: mov dword [eax+0x58], 0x0 (inside the +0x24 block, see header)
  return eax;                                       // eax = this (0x444d77) at 0x444d84: ret
}
