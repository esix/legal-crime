// CNetMsg_4913b8 — vtable 0x4913b8, base CNetMsgBase (0x491370), size 0x10 (docs/specs/structs/Network.md
// §CNetMsg_4913b8). Episode goal condition (VCOND 5, created by sub_4670a5 @0x467aa4). +0x8 is a float32.
// Slots: +0x0 sub_4639b0, +0x4 sub_463a07, +0x8 sub_4635e0 (inherited).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.js";
import { CNetMsgBase, setClass } from "./classes.ts";
// </imports>

// vtable 0x4913b8
export class CNetMsg_4913b8 extends CNetMsgBase {
    // Port of sub_4639b0 — PseudoC-result/sub_4639b0.c; ghidra (absent); disasm 0x4639b0
    // vtable 0x4913b8 slot +0x0. __thiscall (ecx = this, spilled [ebp-0x8] @0x4639b8), 1 stack slot (ret 4): s0 = CWorld*.
    // Takes the FIRST object of world list 2 (no NULL check), calls its vt+0xa4(&local, this->+0xc) and returns 1 if
    // this->+0x8 < *result (ordered), else 0.
    isEpisodeEndMet(world: any): any {
      // 0x4639bb..0x4639c4: push 0; push 4; push 2; ecx = [ebp+0x8]; call sub_43aef0 (ret 4: pops only the 2).
      // The dwords 4 and 0 (pushed at 0x4639bd/0x4639bb) stay on the stack as the args of [edx] (§7a stack-sharing).
      const esi = world.getCategoryList(2);                      // 0x4639c9: mov esi, eax
      const ebx = esi.seek(4, 0);             // 0x4639cb..0x4639d1: mov ecx, esi; mov edx, [esi]; call [edx]; mov ebx, eax
      // [ebp-0x4]: float local written by the callee (slot +0xa4 stores through s0 and returns s0)
      const var_4 = localRef(0);
      // 0x4639d3..0x4639e1: ecx = [ebp-0x8]; push [ecx+0xc]; lea edx, [ebp-0x4]; push edx; ecx = ebx; call [[ebx]+0xa4]
      // (the original does not test ebx for NULL here; an empty list 2 dereferences NULL, ported literally)
      const eax = ebx.getMarketShare(var_4, this.marketIndex);
      const st1 = fromDouble(eax.get());                  // 0x4639e7: fld dword [eax] (float32, exact)
      const st0 = fromDouble(this.marketShareThreshold);            // 0x4639e9..0x4639ec: ecx = [ebp-0x8]; fld dword [ecx+0x8]
      const sw = fcomSW(st0, st1);                        // 0x4639ef..0x4639f3: fcompp (st0 vs st1); fnstsw ax; sahf
      // 0x4639f4..0x4639fd: mov eax, 1; jp 0x4639fd (PF = C2, unordered -> 0); jb 0x4639ff (CF = C0 -> 1); xor eax, eax
      if ((sw & 0x400) === 0) {
        if ((sw & 0x100) !== 0) {
          return 1;
        }
      }
      return 0;
    }

    // Port of sub_463a07 — PseudoC-result/sub_463a07.c; ghidra (absent); disasm 0x463a07
    // vtable 0x4913b8 slot +0x4. ecx unread (Q1: vtable-slot target takes ecx), 1 stack slot never read (ret 4 @0x463a10).
    isVictoryFor(player: any): any {
      return 1;                                           // 0x463a0a: mov eax, 0x1
    }

    // Port of sub_463980 — PseudoC-result/sub_463980.c; ghidra fcn.00463980.c; disasm 0x463980
    // Ctor. __thiscall (ecx = this, kept in edx), 3 stack slots (ret 0xc @0x4639a7): s0 -> +0x4, s1 = float32 -> +0x8,
    // s2 -> +0xc. Returns this (0x4639a4: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
    /** Constructor (CNetMsg_4913b8). */
    initNetMsg4913b8(s0: any, s1: any, s2: any): any {
      this.initNetMsgBase();                                    // 0x463985..0x463987: mov ecx, edx; call sub_4635b0 (CNetMsgBase ctor)
      setClass(this, CNetMsg_4913b8);                             // 0x46398c: mov dword [edx], 0x4913b8
      this.player = s0;                                 // 0x463992..0x463995: mov eax, [ebp+0x8]; mov [edx+0x4], eax
      // 0x463998..0x46399b: fld dword [ebp+0xc]; fstp dword [edx+0x8] (s1 is the float32 value of the slot)
      this.marketShareThreshold = toFloat32(fromDouble(s1));
      this.marketIndex = s2 | 0;                             // 0x46399e..0x4639a1: mov eax, [ebp+0x10]; mov [edx+0xc], eax
      return this;                                        // 0x4639a4: mov eax, ecx
    }
}
