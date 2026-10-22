// CRefItem_48e228 — vtable 0x48e228, size 0x18 (docs/specs/structs/Network.md §CRefItem_48e228).
// Base CRefItem (0x477800, WorldScheduler.md §K), tag 0. +0x8 = object pointer (sub_45b736 calls its vtable +0x74),
// +0xc = object pointer (ecx of sub_43aef0), +0x10 = 0x190, +0x14 = 0x12c.
// <imports>
import { CRefItem, setClass, sub_4176c0, sub_417710, sub_43aef0 } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
// </imports>

// Port of sub_45b700 — PseudoC-result/sub_45b700.c; ghidra fcn.0045b700.c; disasm 0x45b700
// Ctor. __thiscall (ecx = this), 2 stack slots (ret 8): s0 -> +0x8, s1 -> +0xc.
export function sub_45b700(ecx: any, s0: any, s1: any) {
  const ebx = ecx;                                    // 0x45b704: mov ebx, ecx
  sub_4176c0(ebx, 0x0);                               // 0x45b706..0x45b70a: push 0; mov ecx, ebx; call sub_4176c0
  setClass(ebx, CRefItem_48e228);                             // 0x45b70f: mov dword [ebx], 0x48e228
  // 0x45b715..0x45b71e: +0x8 = [ebp+0x8]; +0xc = [ebp+0xc]. Both are object pointers (sub_45b736 dereferences
  // them as `this` of sub_43aef0 and of a virtual call), kept as references.
  ebx.field_0x8 = s0;                                 // 0x45b715..0x45b718: mov eax, [ebp+0x8]; mov [ebx+0x8], eax
  ebx.field_0xc = s1;                                 // 0x45b71b..0x45b71e: mov eax, [ebp+0xc]; mov [ebx+0xc], eax
  ebx.field_0x10 = 0x190;                             // 0x45b721: mov dword [ebx+0x10], 0x190
  ebx.field_0x14 = 0x12c;                             // 0x45b728: mov dword [ebx+0x14], 0x12c
  return ebx;                                         // 0x45b72f: mov eax, ebx
}

// Port of sub_45b736 — PseudoC-result/sub_45b736.c; ghidra fcn.0045b736.c; disasm 0x45b736
// __thiscall (ecx = this), plain ret. Iterates the collection returned by sub_43aef0(+0xc, 2) (iterator vtable
// slot 0: first with (4, 0), next with (5, 0)) looking for the object +0x8; if found returns its vtable +0x74
// result, else 0.
export function sub_45b736(ecx: any) {
  const edi = ecx;                                    // 0x45b73c: mov edi, ecx
  if (edi.field_0x8 === 0) {                          // 0x45b73e..0x45b742: cmp dword [edi+0x8], 0; je 0x45b78f
    return 0;                                         // 0x45b78f: xor eax, eax
  }
  // 0x45b744..0x45b74d: push 0; push 4; push 2; mov ecx, [edi+0xc]; call sub_43aef0. sub_43aef0 pops one slot
  // (ret 4); the leftover pushes 4, 0 (@0x45b746, @0x45b744) are the arguments of the next call (stack sharing,
  // _abi.md §8).
  const esi = sub_43aef0(edi.field_0xc, 0x2);
  let ebx: any = esi.seek(0x4, 0x0);           // 0x45b752..0x45b75a: mov esi, eax; mov ecx, esi; mov edx, [esi]; call [edx]; mov ebx, eax
  if (ebx !== 0 && edi.field_0x8 !== ebx) {           // 0x45b75c..0x45b765: test ebx, ebx; je 0x45b77e; cmp [edi+0x8], ebx; je 0x45b77e
    do {
      ebx = esi.seek(0x5, 0x0);           // 0x45b767..0x45b771: push 0; push 5; mov ecx, esi; mov edx, [esi]; call [edx]; mov ebx, eax
    } while (ebx !== 0 && edi.field_0x8 !== ebx);     // 0x45b773..0x45b77c: test ebx, ebx; je 0x45b77e; cmp [edi+0x8], ebx; jne 0x45b767
  }
  const ecx_1 = edi.field_0x8;                        // 0x45b77e: mov ecx, [edi+0x8]
  if (ecx_1 !== ebx) {                                // 0x45b781..0x45b783: cmp ecx, ebx; jne 0x45b78f
    return 0;                                         // 0x45b78f: xor eax, eax
  }
  return ecx_1.getName();                   // 0x45b785..0x45b787: mov eax, [ecx]; call [eax+0x74]
}

// vtable 0x48e228
export class CRefItem_48e228 extends CRefItem {
    // Port of sub_45c210 — PseudoC-result/sub_45c210.c; ghidra (absent); disasm 0x45c210
    // Deleting dtor (vtable 0x48e228 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        setClass(this, CRefItem_48e228);                           // 0x45c21a: mov dword [ebx], 0x48e228
        sub_417710(this);                                  // 0x45c220..0x45c222: mov ecx, ebx; call sub_417710
        if ((flags & 0x1) !== 0) {                           // 0x45c227..0x45c22b: test byte [ebp+0x8], 1; je 0x45c236
          sub_46af0c(this);                                // 0x45c22d..0x45c233: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      return this;                                         // 0x45c236: mov eax, ebx
    }
}

// Port of sub_45c240 — PseudoC-result/sub_45c240.c; ghidra fcn.0045c240.c; disasm 0x45c240
// __thiscall (ecx = this), 2 stack slots (ret 8): +0x10 = s0, +0x14 = s1. eax = s1 on return.
export function sub_45c240(ecx: any, s0: any, s1: any) {
  const var_4 = ecx;                                  // 0x45c244: mov [ebp-0x4], ecx
  var_4.field_0x10 = s0 | 0;                          // 0x45c247..0x45c24d: mov eax, [ebp+0x8]; mov ecx, [ebp-0x4]; mov [ecx+0x10], eax
  const eax = s1;                                     // 0x45c250: mov eax, [ebp+0xc]
  var_4.field_0x14 = eax | 0;                         // 0x45c253: mov [ecx+0x14], eax
  return eax;                                         // 0x45c259: ret 8
}

// Port of sub_45c260 — PseudoC-result/sub_45c260.c; ghidra fcn.0045c260.c; disasm 0x45c260
// __thiscall (ecx = this), plain ret. Returns +0x14.
export function sub_45c260(ecx: any) {
  const var_4 = ecx;                                  // 0x45c264: mov [ebp-0x4], ecx
  return var_4.field_0x14;                            // 0x45c267..0x45c26a: mov eax, [ebp-0x4]; mov eax, [eax+0x14]
}

// Port of sub_45c280 — PseudoC-result/sub_45c280.c; ghidra fcn.0045c280.c; disasm 0x45c280
// __thiscall (ecx = this), plain ret. Returns +0x10.
export function sub_45c280(ecx: any) {
  const var_4 = ecx;                                  // 0x45c284: mov [ebp-0x4], ecx
  return var_4.field_0x10;                            // 0x45c287..0x45c28a: mov eax, [ebp-0x4]; mov eax, [eax+0x10]
}

// Port of sub_45c2a0 — PseudoC-result/sub_45c2a0.c; ghidra fcn.0045c2a0.c; disasm 0x45c2a0
// __thiscall (ecx = this), plain ret. Returns +0x8.
export function sub_45c2a0(ecx: any) {
  const var_4 = ecx;                                  // 0x45c2a4: mov [ebp-0x4], ecx
  return var_4.field_0x8;                             // 0x45c2a7..0x45c2aa: mov eax, [ebp-0x4]; mov eax, [eax+0x8]
}
