// CNetMsg_491394 — vtable 0x491394, base CNetMsgBase (0x491370), size 0xc (docs/specs/structs/Network.md
// §CNetMsg_491394). Episode goal condition (VCOND 4, created by sub_4670a5 @0x467a32).
// Slots: +0x0 sub_463774, +0x4 sub_4637e0, +0x8 sub_4635e0 (inherited).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CNetMsgBase, setClass, sub_43aef0, sub_4635b0 } from "./classes.ts";
// </imports>

// Port of sub_463750 — PseudoC-result/sub_463750.c; ghidra fcn.00463750.c; disasm 0x463750
// Ctor. __thiscall (ecx = this, kept in edx), 2 stack slots (ret 8 @0x463771): s0 -> +0x4, s1 -> +0x8.
// Returns this (0x46376e: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
export function sub_463750(arg1: any, s0: any, s1: any) {
  const edx = arg1;                                   // 0x463753: mov edx, ecx
  sub_4635b0(edx);                                    // 0x463755..0x463757: mov ecx, edx; call sub_4635b0 (CNetMsgBase ctor)
  setClass(edx, CNetMsg_491394);                             // 0x46375c: mov dword [edx], 0x491394
  edx.field_0x4 = s0;                                 // 0x463762..0x463765: mov eax, [ebp+0x8]; mov [edx+0x4], eax
  edx.field_0x8 = s1 | 0;                             // 0x463768..0x46376b: mov eax, [ebp+0xc]; mov [edx+0x8], eax
  return arg1;                                        // 0x46376e: mov eax, ecx
}

// vtable 0x491394
export class CNetMsg_491394 extends CNetMsgBase {
    // Port of sub_463774 — PseudoC-result/sub_463774.c; ghidra (absent); disasm 0x463774
    // vtable 0x491394 slot +0x0. __thiscall (ecx = this, spilled [ebp-0x4] @0x46377b), 1 stack slot (ret 4): s0 = CWorld*.
    // Walks world list 1; returns 1 as soon as an object's vt+0x18c equals this->+0x8, else 0.
    isEpisodeEndMet(world: any): any {
      // 0x46377e..0x463787: push 0; push 4; push 1; ecx = [ebp+0x8]; call sub_43aef0 (ret 4: pops only the 1).
      // The dwords 4 and 0 (pushed at 0x463780/0x46377e) stay on the stack as the args of [edx] (§7a stack-sharing).
      const esi = sub_43aef0(world, 1);                      // 0x46378c: mov esi, eax
      let ebx: any = esi.vt0(4, 0);               // 0x46378e..0x463794: mov ecx, esi; mov edx, [esi]; call [edx]; mov ebx, eax
      if (ebx === 0) {                                    // 0x463796..0x463798: test ebx, ebx; jne 0x4637a5
        return 0;                                         // 0x46379a: xor eax, eax; ret 0x4
      }
      // 0x4637a5..0x4637a8: mov edi, [ebp-0x4]; add edi, 0x8 (edi = &this->+0x8)
      do {
        // 0x4637ab..0x4637b7: ecx = ebx; call [[ebx]+0x18c]; cmp eax, [edi]; jne 0x4637c7
        if ((ebx.vt18c() | 0) === this.field_0x8) {
          return 1;                                       // 0x4637b9: mov eax, 0x1; ret 0x4
        }
        ebx = esi.vt0(5, 0);                 // 0x4637c7..0x4637d1: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
      } while (ebx !== 0);                                // 0x4637d3..0x4637d5: test ebx, ebx; jne 0x4637ab
      return 0;                                           // 0x4637d7: jmp 0x46379a (xor eax, eax)
    }

    // Port of sub_4637e0 — PseudoC-result/sub_4637e0.c; ghidra (absent); disasm 0x4637e0
    // vtable 0x491394 slot +0x4. ecx unread (Q1: vtable-slot target takes ecx), 1 stack slot never read (ret 4 @0x4637e9).
    isVictoryFor(player: any): any {
      return 1;                                           // 0x4637e3: mov eax, 0x1
    }
}
