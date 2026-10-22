// CNetMsg_491400 — vtable 0x491400, base CNetMsgBase (0x491370), size 0x8 (docs/specs/structs/Network.md
// §CNetMsg_491400; _layouts.json "CNetMsg_491400"). Created in sub_4043d0 (operator new(0x8) @0x404551).
// Slots +0x0 sub_463f00, +0x4 sub_463f62, +0x8 sub_4635e0 (_vtables.json).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CNetMsgBase, setClass, sub_43aef0, sub_4635b0 } from "./classes.ts";
// </imports>

// Port of sub_463ee0 — PseudoC-result/sub_463ee0.c; ghidra fcn.00463ee0.c; disasm 0x463ee0
// Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 -> +0x4.
export function sub_463ee0(ecx: any, s0: any) {
  const edx = ecx;                                  // 0x463ee3: mov edx, ecx
  sub_4635b0(edx);                                  // 0x463ee5..0x463ee7: mov ecx, edx; call sub_4635b0 (preserves ecx, edx)
  setClass(edx, CNetMsg_491400);                           // 0x463eec: mov dword [edx], 0x491400
  edx.field_0x4 = s0;                               // 0x463ef2..0x463ef5: mov eax, [ebp+0x8]; mov [edx+0x4], eax
  // (s0 is a player object pointer: esi pushed @0x40455f in sub_4043d0; compared with vt+0x78 owner in sub_463f00)
  return ecx;                                       // 0x463ef8: mov eax, ecx (ecx = this, unchanged by sub_4635b0); ret 0x4
}

// vtable 0x491400
export class CNetMsg_491400 extends CNetMsgBase {
    // Port of sub_463f00 — PseudoC-result/sub_463f00.c; (no ghidra file); disasm 0x463f00
    // Vtable slot +0x0 (0x491400). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world.
    // Returns 0 if some object of world list 1 has vt+0x78 == this+0x4, else 1.
    isEpisodeEndMet(world: any): any {
      // 0x463f0a..0x463f0e: push 0; push 4; push 1; 0x463f10: mov ecx, [ebp+0x8]; 0x463f13: call sub_43aef0
      // (ret 4: pops only the 1 pushed at 0x463f0e). The dwords 4 and 0 (pushed at 0x463f0c/0x463f0a) stay on the
      // stack and are the stack args of the list call [edx] at 0x463f1e (§7a stack-sharing).
      const esi = sub_43aef0(world, 1);                    // 0x463f18: mov esi, eax
      let ebx: any = esi.seek(4, 0);             // 0x463f1a..0x463f1e: mov ecx, esi; mov edx, [esi]; call [edx]; 0x463f20: mov ebx, eax
      if (ebx === 0) {                                  // 0x463f22..0x463f24: test ebx, ebx; jne 0x463f34
        return 0x1;                                     // 0x463f26..0x463f31: mov eax, 1; ret 0x4
      }
      do {
        // 0x463f3a..0x463f43: mov ecx, ebx; mov edx, [ebx]; call [edx+0x78]; cmp eax, [edi]; jne 0x463f50
        if (ebx.getOwner() === this.field_0x4) {
          return 0;                                     // 0x463f45..0x463f4d: xor eax, eax; ret 0x4
        }
        // 0x463f50..0x463f58: push 0; push 5; mov ecx, esi; mov edx, [esi]; call [edx]; 0x463f5a: mov ebx, eax
        ebx = esi.seek(5, 0);
      } while (ebx !== 0);                              // 0x463f5c..0x463f5e: test ebx, ebx; jne 0x463f3a
      return 0x1;                                       // 0x463f60: jmp 0x463f26 -> mov eax, 1; ret 0x4
    }

    // Port of sub_463f62 — PseudoC-result/sub_463f62.c; (no ghidra file); disasm 0x463f62
    // Vtable slot +0x4 (0x491400). __thiscall (ecx = this), 1 stack slot (ret 4). Returns this+0x4 != s0.
    isVictoryFor(player: any): any {
      // 0x463f69..0x463f6f: mov eax, [ebp-0x4]; mov eax, [eax+0x4]; cmp eax, [ebp+0x8]; 0x463f72: mov eax, 1; jne 0x463f7b
      if (this.field_0x4 !== player) {
        return 0x1;                                     // 0x463f7b..0x463f7e: ret 0x4 with eax = 1
      }
      return 0;                                         // 0x463f79: xor eax, eax; ret 0x4
    }
}
