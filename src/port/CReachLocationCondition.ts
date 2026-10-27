// Episode goal condition: a living unit of a given type (or any type) gets within a distance of a map
// location (base CVictoryCondition). Episode condition type 7. The target position is packed
// (x | y << 16); the distance is a float32.
// Original: vtable 0x4913dc, size 0x14.
// <imports>
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.ts";
import { CVictoryCondition, setClass } from "./classes.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

export class CReachLocationCondition extends CVictoryCondition {
    declare player: CPlayer | 0;        // 0 when the episode file names no such player
    declare targetPosition: number;     // packed x/y
    declare maxDistance: number;        // float32
    declare unitType: number;           // 0xd = any type

    // Original: sub_463bc3 at 0x463bc3
    // Looks up the world object at the target position, then walks the world's unit list: returns 1 for the
    // first living unit of this player whose distance to the target is not above maxDistance (an unordered
    // compare also fails) and whose type matches (0xd = any type); else 0.
    isEpisodeEndMet(world: CWorld) {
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
            const distance = unit.getDistanceTo(target);
            const st1 = fromDouble(distance);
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
    isVictoryFor(player: CPlayer | 0) {
      if (this.player === player) {
        return 1;
      }
      return 0;
    }

    // Original: sub_463b93 at 0x463b93
    // maxDist is a float32. Returns this.
    /** Constructor (CReachLocationCondition). */
    initReachLocationCondition(ownerPlayer: CPlayer | 0, targetPos: number, maxDist: number, unitTypeId: number): this {
      this.initVictoryCondition();                                    // CVictoryCondition ctor
      setClass(this, CReachLocationCondition);
      this.player = ownerPlayer;
      this.targetPosition = targetPos | 0;
      this.maxDistance = toFloat32(fromDouble(maxDist));
      this.unitType = unitTypeId | 0;
      return this;
    }
}
