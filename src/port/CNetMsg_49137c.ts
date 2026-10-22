// CNetMsg_49137c — vtable 0x49137c, base CNetMsgBase (0x491370), size 0xc (docs/specs/structs/Network.md
// §CNetMsg_49137c; _layouts.json "CNetMsg_49137c"). Built only by the episode loader sub_4670a5
// (operator new(0xc) @0x46790a -> sub_4635e7). Slots +0x0 sub_463610, +0x4 sub_463650, +0x8 sub_4635e0.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CNetMsgBase, setClass, sub_43aef0, sub_4635b0 } from "./classes.ts";
// </imports>

// Port of sub_4635e7 — PseudoC-result/sub_4635e7.c; ghidra fcn.004635e7.c; disasm 0x4635e7
// Ctor. __thiscall (ecx = this), 2 stack slots (ret 8): s0 -> +0x4, s1 -> +0x8.
export function sub_4635e7(ecx: any, s0: any, s1: any) {
  const edx = ecx;                                  // 0x4635ea: mov edx, ecx
  sub_4635b0(edx);                                  // 0x4635ec..0x4635ee: mov ecx, edx; call sub_4635b0 (preserves ecx, edx)
  setClass(edx, CNetMsg_49137c);                           // 0x4635f3: mov dword [edx], 0x49137c
  edx.field_0x4 = s0;                               // 0x4635f9..0x4635fc: mov eax, [ebp+0x8]; mov [edx+0x4], eax
  edx.field_0x8 = s1 | 0;                           // 0x4635ff..0x463602: mov eax, [ebp+0xc]; mov [edx+0x8], eax
  return ecx;                                       // 0x463605: mov eax, ecx (ecx = this, unchanged by sub_4635b0); ret 0x8
}

// vtable 0x49137c
export class CNetMsg_49137c extends CNetMsgBase {
    // Port of sub_463610 — PseudoC-result/sub_463610.c; ghidra fcn.00463610.c; disasm 0x463610
    // Vtable slot +0x0 (0x49137c). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world.
    // Returns 1 if the first object of world list 2 has vt+0x64 value > this+0x8 (signed), else 0.
    isEpisodeEndMet(world: any): any {
      // 0x463619..0x46361d: push 0; push 4; push 2; 0x46361f: mov ecx, [ebp+0x8]; 0x463622: call sub_43aef0
      // (ret 4: pops only the 2). The dwords 4 and 0 (pushed at 0x46361b/0x463619) stay on the stack and are the
      // stack args of the list call [edx] at 0x46362d (§7a stack-sharing).
      const esi = sub_43aef0(world, 2);                    // 0x463627: mov esi, eax
      const ebx = esi.vt0(4, 0);           // 0x463629..0x46362d: mov ecx, esi; mov edx, [esi]; call [edx]; 0x46362f: mov ebx, eax
      // 0x463631..0x463635: mov ecx, ebx; mov edx, [ebx]; call [edx+0x64] (no NULL test on ebx in the original)
      const eax = ebx.vt64();
      // 0x463638..0x46363b: mov ecx, [ebp-0x4]; cmp eax, [ecx+0x8]; 0x46363e: mov eax, 0x1; 0x463643: jg 0x463647 (signed)
      if ((eax | 0) > (this.field_0x8 | 0)) {
        return 0x1;                                     // 0x463647..0x46364c: ret 0x4 with eax = 1
      }
      return 0;                                         // 0x463645: xor eax, eax; 0x46364c: ret 0x4
    }

    // Port of sub_463650 — PseudoC-result/sub_463650.c; ghidra fcn.00463650.c; disasm 0x463650
    // Vtable slot +0x4 (0x49137c). ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    isVictoryFor(player: any): any {
      return 0x1;                                       // 0x463653: mov eax, 0x1; 0x463659: ret 0x4
    }
}
