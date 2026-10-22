// CNetMsg_4913dc — vtable 0x4913dc, base CNetMsgBase (0x491370), size 0x14 (docs/specs/structs/Network.md
// §CNetMsg_4913dc). Episode goal condition (VCOND 7, created by sub_4670a5 @0x467bab). +0xc is a float32,
// +0x8 is a packed (x | y << 16) map position passed whole to sub_43ab00.
// Slots: +0x0 sub_463bc3, +0x4 sub_463c80, +0x8 sub_4635e0 (inherited).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.js";
import { CNetMsgBase, setClass } from "./classes.ts";
// </imports>

// vtable 0x4913dc
export class CNetMsg_4913dc extends CNetMsgBase {
    // Port of sub_463bc3 — PseudoC-result/sub_463bc3.c; ghidra (absent); disasm 0x463bc3
    // vtable 0x4913dc slot +0x0. __thiscall (ecx = this, kept in esi @0x463bcc), 1 stack slot (ret 4): s0 = CWorld*.
    // Looks up the world object at map position this->+0x8 (sub_43ab00 -> world vt+0x4), then walks world list 1:
    // returns 1 for the first object with vt+0x78 == this->+0x4, vt+0x54 != 0, this->+0xc not below
    // *vt+0x100(&local, target) (jb skips on "below" and on unordered) and (vt+0x18c == this->+0x10 or this->+0x10 == 0xd);
    // else 0.
    isEpisodeEndMet(world: any): any {
      // 0x463bce..0x463bd7: push 0; push 4; push 1; ecx = [ebp+0x8]; call sub_43aef0 (ret 4: pops only the 1).
      // The dwords 4 and 0 (pushed at 0x463bd0/0x463bce) stay on the stack as the args of [edx] (§7a stack-sharing).
      const edi = world.getCategoryList(1);                      // 0x463bdc: mov edi, eax
      let ebx: any = edi.seek(4, 0);               // 0x463bde..0x463be4: mov ecx, edi; mov edx, [edi]; call [edx]; mov ebx, eax
      // 0x463be6..0x463bec: push [esi+0x8]; ecx = [ebp+0x8]; call sub_43ab00 (ret 4; packed x|y<<16 slot passed
      // whole; returns eax per _abi.json)
      const eax_1 = world.getCellObjectId(this.targetPosition);
      // 0x463bf1..0x463bfa: push eax; ecx = [ebp+0x8]; mov edx, [ecx]; call [edx+0x4]; mov [ebp-0xc], eax
      const var_c = world.getObjectById(eax_1);
      if (ebx === 0) {                                    // 0x463bfd..0x463bff: test ebx, ebx; jne 0x463c0c
        return 0;                                         // 0x463c01: xor eax, eax; ret 0x4
      }
      // 0x463c0c..0x463c0f: lea ecx, [esi+0x4]; mov [ebp-0x4], ecx (var_4 = &this->+0x4)
      do {
        // 0x463c12..0x463c1e: ecx = ebx; call [[ebx]+0x78]; ecx = [ebp-0x4]; cmp eax, [ecx]; jne 0x463c6c
        if (ebx.getOwner() === this.player) {   // owner object pointer compare (§4: pointer equality is ===)
          // 0x463c20..0x463c29: call [[ebx]+0x54]; test eax, eax; je 0x463c6c
          if (ebx.isAlive() !== 0) {
            // [ebp-0x8]: float local written by the callee (slot +0x100 stores through s0 and returns s0)
            const var_8 = localRef(0);
            // 0x463c2b..0x463c36: push [ebp-0xc]; lea ecx, [ebp-0x8]; push ecx; ecx = ebx; call [[ebx]+0x100]
            const eax_p = ebx.getDistanceTo(var_8, var_c);
            const st1 = fromDouble(eax_p.get());          // 0x463c3c: fld dword [eax] (float32, exact)
            const st0 = fromDouble(this.maxDistance);        // 0x463c3e: fld dword [esi+0xc]
            const sw = fcomSW(st0, st1);                  // 0x463c41..0x463c45: fcompp (st0 vs st1); fnstsw ax; sahf
            if ((sw & 0x100) === 0) {                     // 0x463c46: jb 0x463c6c (CF = C0: less or unordered)
              // 0x463c48..0x463c4c: ecx = ebx; call [[ebx]+0x18c]
              const eax_2 = ebx.getUnitType() | 0;
              const ecx_1 = this.unitType;               // 0x463c52: mov ecx, [esi+0x10]
              // 0x463c55..0x463c5c: cmp eax, ecx; je 0x463c5e; cmp ecx, 0xd; jne 0x463c6c
              if (eax_2 === ecx_1 || ecx_1 === 0xd) {
                return 1;                                 // 0x463c5e: mov eax, 0x1; ret 0x4
              }
            }
          }
        }
        ebx = edi.seek(5, 0);                 // 0x463c6c..0x463c76: push 0; push 5; ecx = edi; call [[edi]]; mov ebx, eax
      } while (ebx !== 0);                                // 0x463c78..0x463c7a: test ebx, ebx; jne 0x463c12
      return 0;                                           // 0x463c7c: jmp 0x463c01 (xor eax, eax)
    }

    // Port of sub_463c80 — PseudoC-result/sub_463c80.c; ghidra (absent); disasm 0x463c80
    // vtable 0x4913dc slot +0x4. __thiscall (ecx = this), 1 stack slot (ret 4): returns this->+0x4 == s0 ? 1 : 0.
    isVictoryFor(player: any): any {
      // 0x463c87..0x463c97: mov eax, [eax+0x4]; cmp eax, [ebp+0x8]; mov eax, 1; je 0x463c99; xor eax, eax
      if (this.player === player) {                       // pointer compare (+0x4 holds a player object, §4)
        return 1;
      }
      return 0;
    }

    // Port of sub_463b93 — PseudoC-result/sub_463b93.c; ghidra fcn.00463b93.c; disasm 0x463b93
    // Ctor. __thiscall (ecx = this, kept in edx), 4 stack slots (ret 0x10 @0x463bc0): s0 -> +0x4, s1 -> +0x8,
    // s2 = float32 -> +0xc, s3 -> +0x10. Returns this (0x463bbd: mov eax, ecx — sub_4635b0 leaves ecx unchanged,
    // disasm 0x4635b0..0x4635c3).
    /** Constructor (CNetMsg_4913dc). */
    initNetMsg4913dc(s0: any, s1: any, s2: any, s3: any): any {
      this.initNetMsgBase();                                    // 0x463b98..0x463b9a: mov ecx, edx; call sub_4635b0 (CNetMsgBase ctor)
      setClass(this, CNetMsg_4913dc);                             // 0x463b9f: mov dword [edx], 0x4913dc
      this.player = s0;                                 // 0x463ba5..0x463ba8: mov eax, [ebp+0x8]; mov [edx+0x4], eax
      this.targetPosition = s1 | 0;                             // 0x463bab..0x463bae: mov eax, [ebp+0xc]; mov [edx+0x8], eax
      // 0x463bb1..0x463bb4: fld dword [ebp+0x10]; fstp dword [edx+0xc] (s2 is the float32 value of the slot)
      this.maxDistance = toFloat32(fromDouble(s2));
      this.unitType = s3 | 0;                            // 0x463bb7..0x463bba: mov eax, [ebp+0x14]; mov [edx+0x10], eax
      return this;                                        // 0x463bbd: mov eax, ecx
    }
}
