// Episode goal condition: a living unit of a given type (or any type) gets within a distance of a map
// location (base CVictoryCondition). Episode condition type 7. The target position is packed
// (x | y << 16); the distance is a float32.
// Original: vtable 0x4913dc, size 0x14.
// <imports>
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.js";
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>

export class CReachLocationCondition extends CVictoryCondition {
    // Original: sub_463bc3 at 0x463bc3
    // Looks up the world object at the target position, then walks the world's unit list: returns 1 for the
    // first living unit of this player whose distance to the target is not above maxDistance (an unordered
    // compare also fails) and whose type matches (0xd = any type); else 0.
    isEpisodeEndMet(world: any) {
      const objList = world.getCategoryList(1);
      let unit = objList.seek(4, 0);
      const targetId = world.getCellObjectId(this.targetPosition);
      const target = world.getObjectById(targetId);
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit.getOwner() === this.player) {
          if (unit.isAlive() !== 0) {
            // Float out-parameter written by getDistanceTo, which also returns it.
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
    // Returns 1 if this condition belongs to the given player.
    isVictoryFor(player: any) {
      if (this.player === player) {
        return 1;
      }
      return 0;
    }

    // Original: sub_463b93 at 0x463b93
    // maxDist is a float32. Returns this.
    /** Constructor (CReachLocationCondition). */
    initReachLocationCondition(ownerPlayer: any, targetPos: any, maxDist: any, unitTypeId: any): any {
      this.initVictoryCondition();                                    // CVictoryCondition ctor
      setClass(this, CReachLocationCondition);
      this.player = ownerPlayer;
      this.targetPosition = targetPos | 0;
      this.maxDistance = toFloat32(fromDouble(maxDist));
      this.unitType = unitTypeId | 0;
      return this;
    }
}
