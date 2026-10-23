// CReachLocationCondition — vtable 0x4913dc, base CVictoryCondition (0x491370), size 0x14 (docs/specs/structs/Network.md
// §CReachLocationCondition). Episode goal condition (VCOND 7, created by sub_4670a5 @0x467bab). +0xc is a float32,
// +0x8 is a packed (x | y << 16) map position passed whole to sub_43ab00.
// Slots: +0x0 sub_463bc3, +0x4 sub_463c80, +0x8 sub_4635e0 (inherited).
// <imports>
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.js";
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>

// vtable 0x4913dc
export class CReachLocationCondition extends CVictoryCondition {
    // Original: sub_463bc3 at 0x463bc3
    // vtable 0x4913dc slot +0x0. __thiscall (ecx = this, kept in esi @0x463bcc), 1 stack slot (ret 4): s0 = CWorld*.
    // Looks up the world object at map position this->+0x8 (sub_43ab00 -> world vt+0x4), then walks world list 1:
    // returns 1 for the first object with vt+0x78 == this->+0x4, vt+0x54 != 0, this->+0xc not below
    // *vt+0x100(&local, target) (jb skips on "below" and on unordered) and (vt+0x18c == this->+0x10 or this->+0x10 == 0xd);
    // else 0.
    isEpisodeEndMet(world: any) {
      // The dwords 4 and 0 (pushed at 0x463bd0/0x463bce) stay on the stack as the args of [edx] (§7a stack-sharing).
      const objList = world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      // call sub_43ab00 (ret 4; packed x|y<<16 slot passed
      // whole; returns eax per _abi.json)
      const targetId = world.getCellObjectId(this.targetPosition);
      const target = world.getObjectById(targetId);
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit.getOwner() === this.player) {   // owner object pointer compare (§4: pointer equality is ===)
          if (unit.isAlive() !== 0) {
            // [ebp-0x8]: float local written by the callee (slot +0x100 stores through s0 and returns s0)
            const distanceRef = localRef(0);
            const distanceOut = unit.getDistanceTo(distanceRef, target);
            const st1 = fromDouble(distanceOut.get());
            const st0 = fromDouble(this.maxDistance);
            const sw = fcomSW(st0, st1);                  // st0 vs st1
            if ((sw & 0x100) === 0) {                     // CF = C0: less or unordered
              const foundType = unit.getUnitType() | 0;
              const wantedType = this.unitType;
              if (foundType === wantedType || wantedType === 0xd) {
                return 1;
              }
            }
          }
        }
        unit = objList.seek(5, 0);
      } while (unit !== 0);
      return 0;
    }

    // Original: sub_463c80 at 0x463c80
    // vtable 0x4913dc slot +0x4. __thiscall (ecx = this), 1 stack slot (ret 4): returns this->+0x4 == s0 ? 1 : 0.
    isVictoryFor(player: any) {
      if (this.player === player) {                       // pointer compare (+0x4 holds a player object, §4)
        return 1;
      }
      return 0;
    }

    // Original: sub_463b93 at 0x463b93
    // Ctor. __thiscall (ecx = this, kept in edx), 4 stack slots (ret 0x10 @0x463bc0): s0 -> +0x4, s1 -> +0x8,
    // s2 = float32 -> +0xc, s3 -> +0x10. Returns this (0x463bbd: mov eax, ecx — sub_4635b0 leaves ecx unchanged,
    // disasm 0x4635b0..0x4635c3).
    /** Constructor (CReachLocationCondition). */
    initReachLocationCondition(ownerPlayer: any, targetPos: any, maxDist: any, unitTypeId: any): any {
      this.initVictoryCondition();                                    // CVictoryCondition ctor
      setClass(this, CReachLocationCondition);
      this.player = ownerPlayer;
      this.targetPosition = targetPos | 0;
      // s2 is the float32 value of the slot
      this.maxDistance = toFloat32(fromDouble(maxDist));
      this.unitType = unitTypeId | 0;
      return this;
    }
}
