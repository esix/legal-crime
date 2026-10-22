// CNetMsg_4913c4 — vtable 0x4913c4, base CNetMsgBase (0x491370), size 0x10 (docs/specs/structs/Network.md
// §CNetMsg_4913c4). Episode goal condition (VCOND 2, created by sub_4670a5 @0x46796e). +0x8 is a word.
// Slots: +0x0 sub_463a40, +0x4 sub_463ac0, +0x8 sub_4635e0 (inherited).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { lo16s } from "../runtime/mem.js";
import { CNetMsgBase, setClass } from "./classes.ts";
// </imports>

// vtable 0x4913c4
export class CNetMsg_4913c4 extends CNetMsgBase {
    // Port of sub_463a40 — PseudoC-result/sub_463a40.c; ghidra (absent); disasm 0x463a40
    // vtable 0x4913c4 slot +0x0. __thiscall (ecx = this, kept in edi @0x463a47), 1 stack slot (ret 4): s0 = CWorld*.
    // Counts (16-bit) the objects of world list 0 with vt+0x0 == 0, vt+0x78 == this->+0x4 and vt+0x190 == this->+0xc;
    // returns 1 if (int16) this->+0x8 <= count (signed), else 0.
    isEpisodeEndMet(world: any): any {
      let var_4: any = 0;                                      // 0x463a49: mov word [ebp-0x4], 0x0
      // 0x463a4f..0x463a58: push 0; push 4; push 0; ecx = [ebp+0x8]; call sub_43aef0 (ret 4: pops only the 0).
      // The dwords 4 and 0 (pushed at 0x463a51/0x463a4f) stay on the stack as the args of [edx] (§7a stack-sharing).
      const esi = world.getCategoryList(0);                      // 0x463a5d: mov esi, eax
      let ebx: any = esi.seek(4, 0);               // 0x463a5f..0x463a65: mov ecx, esi; mov edx, [esi]; call [edx]; mov ebx, eax
      if (ebx !== 0) {                                    // 0x463a67..0x463a69: test ebx, ebx; jne 0x463a85
        do {
          // 0x463a85..0x463a8d: ecx = ebx; call [[ebx]]; test eax, eax; jne 0x463aae
          if (ebx.getKind() === 0) {
            // 0x463a8f..0x463a99: call [[ebx]+0x78]; cmp eax, [edi+0x4]; jne 0x463aae
            if (ebx.getOwner() === this.player) {   // owner object pointer compare (§4: pointer equality is ===)
              // 0x463a9b..0x463aa8: call [[ebx]+0x190]; cmp eax, [edi+0xc]; jne 0x463aae
              if ((ebx.getIllegalKind() | 0) === this.illegalKind) {
                var_4 = ((var_4 + 1) << 16) >> 16;        // 0x463aaa: inc word [ebp-0x4]
              }
            }
          }
          ebx = esi.seek(5, 0);               // 0x463aae..0x463ab8: push 0; push 5; ecx = esi; call [[esi]]; mov ebx, eax
        } while (ebx !== 0);                              // 0x463aba..0x463abc: test ebx, ebx; jne 0x463a85
        // 0x463abe: jmp 0x463a6b
      }
      // 0x463a6b..0x463a7a: mov ax, word [edi+0x8]; cmp ax, word [ebp-0x4]; mov eax, 1; jle 0x463a7c; xor eax, eax
      if (lo16s(this.requiredCount) <= var_4) {
        return 1;
      }
      return 0;
    }

    // Port of sub_463ac0 — PseudoC-result/sub_463ac0.c; ghidra (absent); disasm 0x463ac0
    // vtable 0x4913c4 slot +0x4. __thiscall (ecx = this), 1 stack slot (ret 4): returns this->+0x4 == s0 ? 1 : 0.
    isVictoryFor(player: any): any {
      // 0x463ac7..0x463ad7: mov eax, [eax+0x4]; cmp eax, [ebp+0x8]; mov eax, 1; je 0x463ad9; xor eax, eax
      if (this.player === player) {                       // pointer compare (+0x4 holds a player object, §4)
        return 1;
      }
      return 0;
    }

    // Port of sub_463a13 — PseudoC-result/sub_463a13.c; ghidra fcn.00463a13.c; disasm 0x463a13
    // Ctor. __thiscall (ecx = this, kept in edx), 3 stack slots (ret 0xc @0x463a3c): s0 -> +0x4, s1 (low word) -> +0x8,
    // s2 -> +0xc. Returns this (0x463a39: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
    /** Constructor (CNetMsg_4913c4). */
    initNetMsg4913c4(s0: any, s1: any, s2: any): any {
      this.initNetMsgBase();                                    // 0x463a18..0x463a1a: mov ecx, edx; call sub_4635b0 (CNetMsgBase ctor)
      setClass(this, CNetMsg_4913c4);                             // 0x463a1f: mov dword [edx], 0x4913c4
      this.player = s0;                                 // 0x463a25..0x463a28: mov eax, [ebp+0x8]; mov [edx+0x4], eax
      this.requiredCount = lo16s(s1);                          // 0x463a2b..0x463a2f: mov ax, word [ebp+0xc]; mov word [edx+0x8], ax
      this.illegalKind = s2 | 0;                             // 0x463a33..0x463a36: mov eax, [ebp+0x10]; mov [edx+0xc], eax
      return this;                                        // 0x463a39: mov eax, ecx
    }
}
