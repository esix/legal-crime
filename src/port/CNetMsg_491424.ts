// CNetMsg_491424 — vtable 0x491424, base CNetMsgBase (0x491370), size 0x4 (docs/specs/structs/Network.md
// §CNetMsg_491424; _layouts.json "CNetMsg_491424"). Built by the episode loader sub_4670a5
// (operator new(0x4) @0x4677cb -> sub_4640f0). No fields beyond the vtable.
// Slots +0x0 sub_464106, +0x4 sub_464140, +0x8 sub_4635e0 (_vtables.json).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CNetMsgBase, setClass, sub_43c184, sub_4635b0 } from "./classes.ts";
// </imports>

// Port of sub_4640f0 — PseudoC-result/sub_4640f0.c; ghidra fcn.004640f0.c; disasm 0x4640f0
// Ctor. __thiscall (ecx = this), no stack slots (plain ret).
export function sub_4640f0(ecx: any) {
  const edx = ecx;                                  // 0x4640f3: mov edx, ecx
  sub_4635b0(edx);                                  // 0x4640f5..0x4640f7: mov ecx, edx; call sub_4635b0 (preserves ecx, edx)
  setClass(edx, CNetMsg_491424);                           // 0x4640fc: mov dword [edx], 0x491424
  return ecx;                                       // 0x464102: mov eax, ecx (ecx = this, unchanged by sub_4635b0); ret
}

// vtable 0x491424
export class CNetMsg_491424 extends CNetMsgBase {
    // Port of sub_464106 — PseudoC-result/sub_464106.c; (no ghidra file); disasm 0x464106
    // Vtable slot +0x0 (0x491424). ecx not read (Q1: takes ecx). 1 stack slot (ret 4): s0 = world.
    // Returns 1 unless world+0x162 (sub_43c184) is non-NULL and its vt[+0x54]() != 0, in which case 0.
    isEpisodeEndMet(world: any): any {
      // 0x46410a..0x46410d: mov ecx, [ebp+0x8]; call sub_43c184; 0x464112: mov ebx, eax
      const ebx = sub_43c184(world);
      let eax: any = 0;                                      // 0x464123..0x464125: xor eax, eax; jmp 0x46412c (default path)
      // 0x464114..0x464116: test ebx, ebx; je 0x464123
      if (ebx !== 0) {
        // 0x464118..0x464121: mov ecx, ebx; mov eax, [ebx]; call [eax+0x54]; test eax, eax; jne 0x464127
        if (ebx.isAlive() !== 0) {
          eax = 0x1;                                    // 0x464127: mov eax, 1
        }
      }
      // 0x46412c..0x464131: cmp eax, 1; sbb eax, eax; and eax, 1  -> (eax == 0) ? 1 : 0
      return (eax >>> 0) < 0x1 ? 0x1 : 0;               // 0x464138: ret 0x4
    }

    // Port of sub_464140 — PseudoC-result/sub_464140.c; (no ghidra file); disasm 0x464140
    // Vtable slot +0x4 (0x491424). ecx not read (Q1: takes ecx). 1 stack slot (ret 4): s0 = object.
    // Returns 1 if s0->vt[+0x54]() != 0, else 0.
    isVictoryFor(player: any): any {
      // 0x464143..0x464148: mov ecx, [ebp+0x8]; mov eax, [ecx]; call [eax+0x54]
      const eax = player.vt54();
      // 0x46414b..0x464150: cmp eax, 1; sbb eax, eax; inc eax  -> (eax == 0) ? 0 : 1
      return (eax >>> 0) < 0x1 ? 0 : 0x1;               // 0x464152: ret 0x4
    }
}
