// CNetMsg_4913d0 — vtable 0x4913d0, base CNetMsgBase (0x491370), size 0xc (docs/specs/structs/Network.md
// §CNetMsg_4913d0). Episode goal condition (VCOND 3, created by sub_4670a5 @0x4679d3).
// Slots: +0x0 sub_463b04, +0x4 sub_463b74, +0x8 sub_4635e0 (inherited).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CNetMsgBase, setClass, sub_43aef0, sub_4635b0 } from "./classes.ts";
// </imports>

// Port of sub_463ae0 — PseudoC-result/sub_463ae0.c; ghidra fcn.00463ae0.c; disasm 0x463ae0
// Ctor. __thiscall (ecx = this, kept in edx), 2 stack slots (ret 8 @0x463b01): s0 -> +0x4, s1 -> +0x8.
// Returns this (0x463afe: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
export function sub_463ae0(arg1: any, s0: any, s1: any) {
  const edx = arg1;                                   // 0x463ae3: mov edx, ecx
  sub_4635b0(edx);                                    // 0x463ae5..0x463ae7: mov ecx, edx; call sub_4635b0 (CNetMsgBase ctor)
  setClass(edx, CNetMsg_4913d0);                             // 0x463aec: mov dword [edx], 0x4913d0
  edx.field_0x4 = s0;                                 // 0x463af2..0x463af5: mov eax, [ebp+0x8]; mov [edx+0x4], eax
  edx.field_0x8 = s1 | 0;                             // 0x463af8..0x463afb: mov eax, [ebp+0xc]; mov [edx+0x8], eax
  return arg1;                                        // 0x463afe: mov eax, ecx
}

// vtable 0x4913d0
export class CNetMsg_4913d0 extends CNetMsgBase {
    // Port of sub_463b04 — PseudoC-result/sub_463b04.c; ghidra (absent); disasm 0x463b04
    // vtable 0x4913d0 slot +0x0. __thiscall (ecx = this, spilled [ebp-0x4] @0x463b0b), 1 stack slot (ret 4): s0 = CWorld*.
    // Walks world list 1; returns 0 as soon as an object has vt+0x18c == this->+0x8 and vt+0x54 != 0, else 1.
    isEpisodeEndMet(world: any): any {
      // 0x463b0e..0x463b17: push 0; push 4; push 1; ecx = [ebp+0x8]; call sub_43aef0 (ret 4: pops only the 1).
      // The dwords 4 and 0 (pushed at 0x463b10/0x463b0e) stay on the stack as the args of [edx] (§7a stack-sharing).
      const esi = sub_43aef0(world, 1);                      // 0x463b1c: mov esi, eax
      let ebx: any = esi.seek(4, 0);               // 0x463b1e..0x463b24: mov ecx, esi; mov edx, [esi]; call [edx]; mov ebx, eax
      if (ebx === 0) {                                    // 0x463b26..0x463b28: test ebx, ebx; jne 0x463b38
        return 1;                                         // 0x463b2a: mov eax, 0x1; ret 0x4
      }
      // 0x463b38..0x463b3b: mov edi, [ebp-0x4]; add edi, 0x8 (edi = &this->+0x8)
      do {
        // 0x463b3e..0x463b4a: ecx = ebx; call [[ebx]+0x18c]; cmp eax, [edi]; jne 0x463b62
        if ((ebx.getUnitType() | 0) === this.field_0x8) {
          // 0x463b4c..0x463b55: call [[ebx]+0x54]; test eax, eax; je 0x463b62
          if (ebx.isAlive() !== 0) {
            return 0;                                     // 0x463b57: xor eax, eax; ret 0x4
          }
        }
        ebx = esi.seek(5, 0);                 // 0x463b62..0x463b6c: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
      } while (ebx !== 0);                                // 0x463b6e..0x463b70: test ebx, ebx; jne 0x463b3e
      return 1;                                           // 0x463b72: jmp 0x463b2a (mov eax, 0x1)
    }

    // Port of sub_463b74 — PseudoC-result/sub_463b74.c; ghidra (absent); disasm 0x463b74
    // vtable 0x4913d0 slot +0x4. __thiscall (ecx = this), 1 stack slot (ret 4): returns this->+0x4 == s0 ? 1 : 0.
    isVictoryFor(player: any): any {
      // 0x463b7b..0x463b8b: mov eax, [eax+0x4]; cmp eax, [ebp+0x8]; mov eax, 1; je 0x463b8d; xor eax, eax
      if (this.field_0x4 === player) {                       // pointer compare (+0x4 holds a player object, §4)
        return 1;
      }
      return 0;
    }
}
