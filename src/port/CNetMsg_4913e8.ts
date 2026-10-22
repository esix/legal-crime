// CNetMsg_4913e8 — vtable 0x4913e8, base CNetMsgBase (0x491370), size 0x18 (docs/specs/structs/Network.md
// §CNetMsg_4913e8; _layouts.json "CNetMsg_4913e8"). Built by the episode loader sub_4670a5 (ctor call @0x467cbb).
// Slots +0x0 sub_463cd8, +0x4 sub_463db8, +0x8 sub_4635e0 (_vtables.json).
// Overlap groups (Network.md): +0x8 dword = {lo16 +0x8, hi16 +0xa}; +0xc dword = {lo16 +0xc, hi16 +0xe}.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { hi16s, lo16s } from "../runtime/mem.js";
import { CNetMsgBase, setClass } from "./classes.ts";
// </imports>

// vtable 0x4913e8
export class CNetMsg_4913e8 extends CNetMsgBase {
    // Port of sub_463cd8 — PseudoC-result/sub_463cd8.c; (no ghidra file); disasm 0x463cd8
    // Vtable slot +0x0 (0x4913e8). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world.
    // Walks world list 0; counts objects with vt+0x0 == 0, vt+0x78 == this+0x4, vt+0x190 == this+0x10 (or
    // vt+0x190 != 0 and this+0x10 == 6) whose packed vt+0x60 position lies inside the box
    // [lo16(+0x8)..lo16(+0xc)] x [hi16(+0x8)..hi16(+0xc)] (signed words). Returns 1 once the count reaches
    // word +0x14, else 0.
    isEpisodeEndMet(world: any): any {
      let var_c: any = 0;                                    // 0x463ce3: mov word [ebp-0xc], 0 (int16 counter)
      // 0x463ce9..0x463ced: push 0; push 4; push 0; 0x463cef: mov ecx, [ebp+0x8]; 0x463cf2: call sub_43aef0
      // (ret 4: pops only the 0 pushed at 0x463ced). The dwords 4 and 0 (pushed at 0x463ceb/0x463ce9) stay on the
      // stack and are the stack args of the list call [edx] at 0x463cfd (§7a stack-sharing).
      const edi = world.getCategoryList(0);                    // 0x463cf7: mov edi, eax
      let ebx: any = edi.seek(4, 0);             // 0x463cf9..0x463cfd: mov ecx, edi; mov edx, [edi]; call [edx]; 0x463cff: mov ebx, eax
      if (ebx === 0) {                                  // 0x463d01..0x463d03: test ebx, ebx; jne 0x463d10
        return 0;                                       // 0x463d05..0x463d0d: xor eax, eax; ret 0x4
      }
      do {
        // 0x463d16..0x463d1d: mov ecx, ebx; mov edx, [ebx]; call [edx+0x60]; mov [ebp-0x8], eax (packed dword)
        const var_8 = ebx.getPosition();
        // 0x463d20..0x463d28: mov ecx, ebx; mov edx, [ebx]; call [edx]; test eax, eax; jne 0x463d9f
        if (ebx.getKind() === 0) {
          // 0x463d2a..0x463d34: call [edx+0x78]; cmp eax, [esi+0x4]; jne 0x463d9f
          if (ebx.getOwner() === this.field_0x4) {
            let pass: any = 0;
            // 0x463d36..0x463d43: call [edx+0x190]; cmp eax, [esi+0x10]; je 0x463d59
            if (ebx.getIllegalKind() === this.field_0x10) {
              pass = 1;
            } else {
              // 0x463d45..0x463d51: call [edx+0x190]; test eax, eax; je 0x463d9f
              if (ebx.getIllegalKind() !== 0) {
                // 0x463d53..0x463d57: cmp dword [esi+0x10], 6; jne 0x463d9f
                if (this.field_0x10 === 0x6) {
                  pass = 1;
                }
              }
            }
            if (pass) {
              // 0x463d59..0x463d61: mov cx, word [esi+0x8]; cmp cx, word [ebp-0x8]; jg 0x463d9f (signed word)
              if (!(lo16s(this.field_0x8) > lo16s(var_8))) {
                // 0x463d63..0x463d6b: mov cx, word [esi+0xc]; cmp cx, word [ebp-0x8]; jl 0x463d9f (signed word)
                if (!(lo16s(this.field_0xc) < lo16s(var_8))) {
                  // 0x463d6d..0x463d75: mov cx, word [esi+0xa]; cmp cx, word [ebp-0x6]; jg 0x463d9f (signed word)
                  if (!(hi16s(this.field_0x8) > hi16s(var_8))) {
                    // 0x463d77..0x463d7f: mov cx, word [esi+0xe]; cmp cx, word [ebp-0x6]; jl 0x463d9f (signed word)
                    if (!(hi16s(this.field_0xc) < hi16s(var_8))) {
                      var_c = ((var_c + 1) << 16) >> 16; // 0x463d81: inc word [ebp-0xc]
                      // 0x463d85..0x463d8f: mov ecx, [ebp-0x4]; mov cx, word [ecx]; cmp cx, word [ebp-0xc]; jg 0x463d9f
                      if (!(this.field_0x14 > var_c)) {
                        return 0x1;             // 0x463d91..0x463d9c: mov eax, 1; ret 0x4
                      }
                    }
                  }
                }
              }
            }
          }
        }
        // 0x463d9f..0x463da7: push 0; push 5; mov ecx, edi; mov edx, [edi]; call [edx]; 0x463da9: mov ebx, eax
        ebx = edi.seek(5, 0);
      } while (ebx !== 0);                              // 0x463dab..0x463dad: test ebx, ebx; jne 0x463d16
      return 0;                                         // 0x463db3: jmp 0x463d05 -> xor eax, eax; ret 0x4
    }

    // Port of sub_463db8 — PseudoC-result/sub_463db8.c; (no ghidra file); disasm 0x463db8
    // Vtable slot +0x4 (0x4913e8). __thiscall (ecx = this), 1 stack slot (ret 4). Returns this+0x4 == s0.
    isVictoryFor(player: any): any {
      // 0x463dbf..0x463dc5: mov eax, [ebp-0x4]; mov eax, [eax+0x4]; cmp eax, [ebp+0x8]; 0x463dc8: mov eax, 1; je 0x463dd1
      if (this.field_0x4 === player) {
        return 0x1;                                     // 0x463dd1..0x463dd4: ret 0x4 with eax = 1
      }
      return 0;                                         // 0x463dcf: xor eax, eax; ret 0x4
    }

    // Port of sub_463ca0 — PseudoC-result/sub_463ca0.c; ghidra fcn.00463ca0.c; disasm 0x463ca0
    // Ctor. __thiscall (ecx = this), 5 stack slots (ret 0x14): s0 -> +0x4, s1 -> +0x8, s2 -> +0xc, s3 -> +0x10,
    // low word of s4 -> +0x14.
    /** Constructor (CNetMsg_4913e8). */
    initNetMsg4913e8(s0: any, s1: any, s2: any, s3: any, s4: any): any {
      this.initNetMsgBase();                                  // 0x463ca5..0x463ca7: mov ecx, edx; call sub_4635b0 (preserves ecx, edx)
      setClass(this, CNetMsg_4913e8);                           // 0x463cac: mov dword [edx], 0x4913e8
      this.field_0x4 = s0;                               // 0x463cb2..0x463cb5: mov eax, [ebp+0x8]; mov [edx+0x4], eax
      // (s0 is a player object pointer: sub_467050 result @0x467cb8; compared with vt+0x78 owner in sub_463cd8)
      this.field_0x8 = s1 | 0;                           // 0x463cb8..0x463cbb: mov eax, [ebp+0xc]; mov [edx+0x8], eax
      this.field_0xc = s2 | 0;                           // 0x463cbe..0x463cc1: mov eax, [ebp+0x10]; mov [edx+0xc], eax
      this.field_0x10 = s3 | 0;                          // 0x463cc4..0x463cc7: mov eax, [ebp+0x14]; mov [edx+0x10], eax
      this.field_0x14 = (s4 << 16) >> 16;                // 0x463cca..0x463cce: mov ax, word [ebp+0x18]; mov word [edx+0x14], ax
      return this;                                       // 0x463cd2: mov eax, ecx (ecx = this, unchanged by sub_4635b0); ret 0x14
    }
}
