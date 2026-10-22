// CNetMsg_49140c — vtable 0x49140c, base CNetMsgBase (0x491370), size 0x4 (docs/specs/structs/Network.md
// §CNetMsg_49140c; _layouts.json "CNetMsg_49140c"). Built by the episode loader sub_4670a5
// (operator new(0x4) @0x4677aa -> sub_463f81). No fields beyond the vtable.
// Slots +0x0 sub_463f97, +0x4 sub_464010, +0x8 sub_4635e0 (_vtables.json).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { lo16s } from "../runtime/mem.js";
import { sub_414d80 } from "./CList.js";
import { CNetMsgBase, setClass, sub_43aef0, sub_4635b0 } from "./classes.ts";
// </imports>

// Port of sub_463f81 — PseudoC-result/sub_463f81.c; ghidra fcn.00463f81.c; disasm 0x463f81
// Ctor. __thiscall (ecx = this), no stack slots (plain ret).
export function sub_463f81(ecx: any) {
  const edx = ecx;                                  // 0x463f84: mov edx, ecx
  sub_4635b0(edx);                                  // 0x463f86..0x463f88: mov ecx, edx; call sub_4635b0 (preserves ecx, edx)
  setClass(edx, CNetMsg_49140c);                           // 0x463f8d: mov dword [edx], 0x49140c
  return ecx;                                       // 0x463f93: mov eax, ecx (ecx = this, unchanged by sub_4635b0); ret
}

// vtable 0x49140c
export class CNetMsg_49140c extends CNetMsgBase {
    // Port of sub_463f97 — PseudoC-result/sub_463f97.c; (no ghidra file); disasm 0x463f97
    // Vtable slot +0x0 (0x49140c). ecx not read (Q1: takes ecx). 1 stack slot (ret 4): s0 = world.
    // Counts (int16, di) the objects of world list 2 with vt+0x54 != 0. Returns 1 if the count is 0, or if it is
    // 1 and the list's CList count (sub_414d80) is > 1 (signed word); else 0.
    isEpisodeEndMet(world: any): any {
      let edi: any = 0;                                      // 0x463f9d: xor edi, edi (only di is used afterwards)
      // 0x463f9f..0x463fa2: push edi (0); push 4; push 2; 0x463fa4: mov ecx, [ebp+0x8]; 0x463fa7: call sub_43aef0
      // (ret 4: pops only the 2 pushed at 0x463fa2). The dwords 4 and 0 (pushed at 0x463fa0/0x463f9f) stay on the
      // stack and are the stack args of the list call [edx] at 0x463fb2 (§7a stack-sharing).
      const esi = sub_43aef0(world, 2);                    // 0x463fac: mov esi, eax
      let ebx: any = esi.seek(4, 0);             // 0x463fae..0x463fb2: mov ecx, esi; mov edx, [esi]; call [edx]; 0x463fb4: mov ebx, eax
      // 0x463fb6..0x463fb8: test ebx, ebx; jne 0x463ff0
      while (ebx !== 0) {
        // 0x463ff0..0x463ff9: mov ecx, ebx; mov edx, [ebx]; call [edx+0x54]; test eax, eax; je 0x463ffd
        if (ebx.isAlive() !== 0) {
          edi = ((edi + 1) << 16) >> 16;                // 0x463ffb: inc di
        }
        // 0x463ffd..0x464005: push 0; push 5; mov ecx, esi; mov edx, [esi]; call [edx]; 0x464007: mov ebx, eax
        ebx = esi.seek(5, 0);
        // 0x464009..0x46400d: test ebx, ebx; jne 0x463ff0; jmp 0x463fba
      }
      // 0x463fba..0x463fbd: test di, di; je 0x463fdb
      if (lo16s(edi) !== 0) {
        // 0x463fbf..0x463fc7: mov ecx, 1; cmp di, cx; jne 0x463fe7
        if (lo16s(edi) !== 0x1) {
          return 0;                                     // 0x463fe7..0x463fed: xor eax, eax; ret 0x4
        }
        // 0x463fc9..0x463fcc: lea ecx, [esi+0x4]; call sub_414d80 (the CObList's embedded CList)
        const ax = sub_414d80(esi.field_0x4);
        // 0x463fd1..0x463fd9: mov ecx, 1; cmp ax, cx; jle 0x463fe7 (signed word)
        if (lo16s(ax) <= 0x1) {
          return 0;                                     // 0x463fe7..0x463fed: xor eax, eax; ret 0x4
        }
      }
      return 0x1;                                       // 0x463fdb..0x463fe4: mov eax, 1; ret 0x4
    }

    // Port of sub_464010 — PseudoC-result/sub_464010.c; (no ghidra file); disasm 0x464010
    // Vtable slot +0x4 (0x49140c). ecx not read (Q1: takes ecx). 1 stack slot (ret 4): s0 = object.
    // Returns 1 if s0->vt[+0x54]() != 0, else 0.
    isVictoryFor(player: any): any {
      // 0x464013..0x464018: mov ecx, [ebp+0x8]; mov eax, [ecx]; call [eax+0x54]
      const eax = player.vt54();
      // 0x46401b..0x464020: cmp eax, 1; sbb eax, eax; inc eax  -> (eax == 0) ? 0 : 1
      return (eax >>> 0) < 0x1 ? 0 : 0x1;               // 0x464022: ret 0x4
    }
}
