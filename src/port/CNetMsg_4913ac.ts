// CNetMsg_4913ac — vtable 0x4913ac, base CNetMsgBase (0x491370), size 0xc (docs/specs/structs/Network.md
// §CNetMsg_4913ac). Episode goal condition (VCOND 6, created by sub_4670a5 @0x467b12).
// Slots: +0x0 sub_4638d0, +0x4 sub_463960, +0x8 sub_4635e0 (inherited).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CNetMsgBase, setClass } from "./classes.ts";
// </imports>

// vtable 0x4913ac
export class CNetMsg_4913ac extends CNetMsgBase {
    // Port of sub_4638d0 — PseudoC-result/sub_4638d0.c; ghidra (absent); disasm 0x4638d0
    // vtable 0x4913ac slot +0x0. __thiscall (ecx = this, kept in edi @0x4638d6), 1 stack slot (ret 4): s0 = CWorld*.
    // Walks world list 0; returns 1 for the first object with vt+0x0 == 0, vt+0x78 == this->+0x4, vt+0x190 != 0,
    // vt+0x190 != 5 and vt+0x16c == this->+0x8; else 0.
    isEpisodeEndMet(world: any): any {
      // 0x4638d8..0x4638e1: push 0; push 4; push 0; ecx = [ebp+0x8]; call sub_43aef0 (ret 4: pops only the 0).
      // The dwords 4 and 0 (pushed at 0x4638da/0x4638d8) stay on the stack as the args of [edx] (§7a stack-sharing).
      const esi = world.getCategoryList(0);                      // 0x4638e6: mov esi, eax
      let ebx: any = esi.seek(4, 0);               // 0x4638e8..0x4638ee: mov ecx, esi; mov edx, [esi]; call [edx]; mov ebx, eax
      if (ebx === 0) {                                    // 0x4638f0..0x4638f2: test ebx, ebx; jne 0x4638fd
        return 0;                                         // 0x4638f4: xor eax, eax; ret 0x4
      }
      do {
        // 0x4638fd..0x463905: ecx = ebx; call [[ebx]]; test eax, eax; jne 0x46394b
        if (ebx.getKind() === 0) {
          // 0x463907..0x463911: call [[ebx]+0x78]; cmp eax, [edi+0x4]; jne 0x46394b
          if (ebx.getOwner() === this.field_0x4) {   // owner object pointer compare (§4: pointer equality is ===)
            // 0x463913..0x46391f: call [[ebx]+0x190]; test eax, eax; je 0x46394b
            if (ebx.getIllegalKind() !== 0) {
              // 0x463921..0x46392e: call [[ebx]+0x190]; cmp eax, 0x5; je 0x46394b
              if ((ebx.getIllegalKind() | 0) !== 5) {
                // 0x463930..0x46393d: call [[ebx]+0x16c]; cmp eax, [edi+0x8]; jne 0x46394b
                if ((ebx.getDistrictClass() | 0) === this.field_0x8) {
                  return 1;                               // 0x46393f: mov eax, 0x1; ret 0x4
                }
              }
            }
          }
        }
        ebx = esi.seek(5, 0);                 // 0x46394b..0x463955: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
      } while (ebx !== 0);                                // 0x463957..0x463959: test ebx, ebx; jne 0x4638fd
      return 0;                                           // 0x46395b: jmp 0x4638f4 (xor eax, eax)
    }

    // Port of sub_463960 — PseudoC-result/sub_463960.c; ghidra (absent); disasm 0x463960
    // vtable 0x4913ac slot +0x4. __thiscall (ecx = this), 1 stack slot (ret 4): returns this->+0x4 == s0 ? 1 : 0.
    isVictoryFor(player: any): any {
      // 0x463967..0x463977: mov eax, [eax+0x4]; cmp eax, [ebp+0x8]; mov eax, 1; je 0x463979; xor eax, eax
      if (this.field_0x4 === player) {                       // pointer compare (+0x4 holds a player object)
        return 1;
      }
      return 0;
    }

    // Port of sub_4638a6 — PseudoC-result/sub_4638a6.c; ghidra fcn.004638a6.c; disasm 0x4638a6
    // Ctor. __thiscall (ecx = this, kept in edx), 2 stack slots (ret 8 @0x4638c7): s0 -> +0x4, s1 -> +0x8.
    // Returns this (0x4638c4: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
    /** Constructor (CNetMsg_4913ac). */
    initNetMsg4913ac(s0: any, s1: any): any {
      this.initNetMsgBase();                                    // 0x4638ab..0x4638ad: mov ecx, edx; call sub_4635b0 (CNetMsgBase ctor)
      setClass(this, CNetMsg_4913ac);                             // 0x4638b2: mov dword [edx], 0x4913ac
      this.field_0x4 = s0;                                 // 0x4638b8..0x4638bb: mov eax, [ebp+0x8]; mov [edx+0x4], eax
      // (s0 is a player object pointer: sub_467050 result @0x467b37; compared with the vt+0x78 owner in sub_4638d0)
      this.field_0x8 = s1 | 0;                             // 0x4638be..0x4638c1: mov eax, [ebp+0xc]; mov [edx+0x8], eax
      return this;                                        // 0x4638c4: mov eax, ecx
    }
}
