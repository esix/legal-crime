// CNetMsg_491418 — vtable 0x491418, base CNetMsgBase (0x491370), size 0x10 (docs/specs/structs/Network.md
// §CNetMsg_491418; _layouts.json "CNetMsg_491418"). Built by the episode loader sub_4670a5
// (operator new(0x10) @0x46748d -> sub_464025 @0x4674bb).
// Slots +0x0 sub_464051, +0x4 sub_4640d0, +0x8 sub_4635e0 (_vtables.json).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { lo16s } from "../runtime/mem.js";
import { CNetMsgBase, setClass, sub_43aef0, sub_4635b0 } from "./classes.ts";
// </imports>

// Port of sub_464025 — PseudoC-result/sub_464025.c; ghidra fcn.00464025.c; disasm 0x464025
// Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 -> +0x4, s1 -> +0x8, low word of s2 -> +0xc.
export function sub_464025(ecx: any, s0: any, s1: any, s2: any) {
  const edx = ecx;                                  // 0x464028: mov edx, ecx
  sub_4635b0(edx);                                  // 0x46402a..0x46402c: mov ecx, edx; call sub_4635b0 (preserves ecx, edx)
  setClass(edx, CNetMsg_491418);                           // 0x464031: mov dword [edx], 0x491418
  edx.field_0x4 = s0;                               // 0x464037..0x46403a: mov eax, [ebp+0x8]; mov [edx+0x4], eax
  // (s0 is a player object pointer: sub_467050 result @0x4674b8)
  edx.field_0x8 = s1 | 0;                           // 0x46403d..0x464040: mov eax, [ebp+0xc]; mov [edx+0x8], eax
  edx.field_0xc = (s2 << 16) >> 16;                 // 0x464043..0x464047: mov ax, word [ebp+0x10]; mov word [edx+0xc], ax
  return ecx;                                       // 0x46404b: mov eax, ecx (ecx = this, unchanged by sub_4635b0); ret 0xc
}

// vtable 0x491418
export class CNetMsg_491418 extends CNetMsgBase {
    // Port of sub_464051 — PseudoC-result/sub_464051.c; (no ghidra file); disasm 0x464051
    // Vtable slot +0x0 (0x491418). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world.
    // Counts (int16, di) the objects of world list 1 with vt+0x18c == this+0x8 and vt+0x54 != 0.
    // Returns 1 if word +0xc > count (signed), else 0.
    isEpisodeEndMet(world: any): any {
      let edi: any = 0;                                      // 0x46405d: xor edi, edi (only di is used afterwards)
      // 0x46405f..0x464062: push edi (0); push 4; push 1; 0x464064: mov ecx, [ebp+0x8]; 0x464067: call sub_43aef0
      // (ret 4: pops only the 1 pushed at 0x464062). The dwords 4 and 0 (pushed at 0x464060/0x46405f) stay on the
      // stack and are the stack args of the list call [edx] at 0x464072 (§7a stack-sharing).
      const esi = sub_43aef0(world, 1);                    // 0x46406c: mov esi, eax
      let ebx: any = esi.vt0(4, 0);             // 0x46406e..0x464072: mov ecx, esi; mov edx, [esi]; call [edx]; 0x464074: mov ebx, eax
      // 0x464076..0x464078: test ebx, ebx; jne 0x464096
      if (ebx !== 0) {
        do {
          // 0x46409f..0x4640ae: mov ecx, ebx; mov edx, [ebx]; call [edx+0x18c]; mov ecx, [ebp-0x4]; cmp eax, [ecx]; jne 0x4640bd
          if (ebx.vt18c() === this.field_0x8) {
            // 0x4640b0..0x4640b9: mov ecx, ebx; mov edx, [ebx]; call [edx+0x54]; test eax, eax; je 0x4640bd
            if (ebx.vt54() !== 0) {
              edi = ((edi + 1) << 16) >> 16;            // 0x4640bb: inc di
            }
          }
          // 0x4640bd..0x4640c5: push 0; push 5; mov ecx, esi; mov edx, [esi]; call [edx]; 0x4640c7: mov ebx, eax
          ebx = esi.vt0(5, 0);
        } while (ebx !== 0);                            // 0x4640c9..0x4640cb: test ebx, ebx; jne 0x46409f
        // 0x4640cd: jmp 0x46407a
      }
      // 0x46407a..0x464081: mov eax, [ebp-0x8]; mov ax, word [eax+0xc]; cmp ax, di; 0x464084: mov eax, 1; jg 0x46408d (signed word)
      if (this.field_0xc > lo16s(edi)) {
        return 0x1;                                     // 0x46408d..0x464093: ret 0x4 with eax = 1
      }
      return 0;                                         // 0x46408b: xor eax, eax; ret 0x4
    }

    // Port of sub_4640d0 — PseudoC-result/sub_4640d0.c; (no ghidra file); disasm 0x4640d0
    // Vtable slot +0x4 (0x491418). __thiscall (ecx = this), 1 stack slot (ret 4). Returns this+0x4 == s0.
    isVictoryFor(player: any): any {
      // 0x4640d7..0x4640dd: mov eax, [ebp-0x4]; mov eax, [eax+0x4]; cmp eax, [ebp+0x8]; 0x4640e0: mov eax, 1; je 0x4640e9
      if (this.field_0x4 === player) {
        return 0x1;                                     // 0x4640e9..0x4640ec: ret 0x4 with eax = 1
      }
      return 0;                                         // 0x4640e7: xor eax, eax; ret 0x4
    }
}
