// CMarketShareCondition — vtable 0x4913b8, base CVictoryCondition (0x491370), size 0x10 (docs/specs/structs/Network.md
// §CMarketShareCondition). Episode goal condition (VCOND 5, created by sub_4670a5 @0x467aa4). +0x8 is a float32.
// Slots: +0x0 sub_4639b0, +0x4 sub_463a07, +0x8 sub_4635e0 (inherited).
// <imports>
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.js";
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>
import type { CLocalPlayer, CWorld } from "./classes.ts";

// vtable 0x4913b8
export class CMarketShareCondition extends CVictoryCondition {
    // Original: sub_4639b0 at 0x4639b0
    // vtable 0x4913b8 slot +0x0. __thiscall (ecx = this, spilled [ebp-0x8] @0x4639b8), 1 stack slot (ret 4): s0 = CWorld*.
    // Takes the FIRST object of world list 2 (no NULL check), calls its vt+0xa4(&local, this->+0xc) and returns 1 if
    // this->+0x8 < *result (ordered), else 0.
    isEpisodeEndMet(world: CWorld) {
      // The dwords 4 and 0 (pushed at 0x4639bd/0x4639bb) stay on the stack as the args of [edx] (§7a stack-sharing).
      const objList = world.getCategoryList(2);
      const playerObj = objList.seek(4, 0);
      // [ebp-0x4]: float local written by the callee (slot +0xa4 stores through s0 and returns s0)
      const shareRef = localRef(0);
      // (the original does not test ebx for NULL here; an empty list 2 dereferences NULL, ported literally)
      const shareOut = playerObj.getMarketShare(shareRef, this.marketIndex);
      const st1 = fromDouble(shareOut.get());
      const st0 = fromDouble(this.marketShareThreshold);
      const sw = fcomSW(st0, st1);                        // st0 vs st1
      // PF = C2, unordered -> 0; CF = C0 -> 1
      if ((sw & 0x400) === 0) {
        if ((sw & 0x100) !== 0) {
          return 1;
        }
      }
      return 0;
    }

    // Original: sub_463a07 at 0x463a07
    // vtable 0x4913b8 slot +0x4. ecx unread (Q1: vtable-slot target takes ecx), 1 stack slot never read (ret 4 @0x463a10).
    isVictoryFor(player: any) {
      return 1;
    }

    // Original: sub_463980 at 0x463980
    // Ctor. __thiscall (ecx = this, kept in edx), 3 stack slots (ret 0xc @0x4639a7): s0 -> +0x4, s1 = float32 -> +0x8,
    // s2 -> +0xc. Returns this (0x4639a4: mov eax, ecx — sub_4635b0 leaves ecx unchanged, disasm 0x4635b0..0x4635c3).
    /** Constructor (CMarketShareCondition). */
    initMarketShareCondition(ownerPlayer: CLocalPlayer, threshold: number, market: number): any {
      this.initVictoryCondition();                                    // CVictoryCondition ctor
      setClass(this, CMarketShareCondition);
      this.player = ownerPlayer;
      // s1 is the float32 value of the slot
      this.marketShareThreshold = toFloat32(fromDouble(threshold));
      this.marketIndex = market | 0;
      return this;
    }
}
