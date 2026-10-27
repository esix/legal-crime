// Episode goal condition: a living unit of a given type (or any type) gets within a distance of a map
// location (base CVictoryCondition). Episode condition type 7. The target position is packed
// (x | y << 16); the distance is a float32.
// Original: vtable 0x4913dc, size 0x14.
// <imports>
import { fromDouble, toFloat32, x87Ge } from "../runtime/x87.ts";
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CStaticObject, CWorld } from "./classes.ts";

// The unitType value that matches any unit type (it is not a UNIT_TYPE).
const ANY_UNIT_TYPE = 0xd;

export class CReachLocationCondition extends CVictoryCondition {
    declare player: CPlayer | 0;        // 0 when the episode file names no such player
    declare targetPosition: number;     // packed x/y
    declare maxDistance: number;        // float32
    declare unitType: number;           // ANY_UNIT_TYPE = any type

    // Original: sub_463bc3 at 0x463bc3
    // Looks up the world object at the target position, then walks the world's unit list: returns 1 for the
    // first living unit of this player whose distance to the target is not above maxDistance (an unordered
    // compare also fails) and whose type matches (ANY_UNIT_TYPE = any type); else 0.
    isEpisodeEndMet(world: CWorld) {
      const objList = world.getCategoryList(WORLD_LIST.CHARACTERS);
      let unit = objList.seek(LIST_OP.FIRST, 0);
      const targetId = world.getCellObjectId(this.targetPosition);
      const target = world.getObjectById(targetId) as CStaticObject;
      if (unit === 0) {
        return 0;
      }
      do {
        if (unit.getOwner() === this.player) {
          if (unit.isAlive() !== 0) {
            const distance = unit.getDistanceTo(target);
            const distanceFp = fromDouble(distance);
            const maxDistanceFp = fromDouble(this.maxDistance);
            if (x87Ge(maxDistanceFp, distanceFp)) {                        // maxDistance >= distance
              const foundType = unit.getUnitType() | 0;
              const wantedType = this.unitType;
              if (foundType === wantedType || wantedType === ANY_UNIT_TYPE) {
                return 1;
              }
            }
          }
        }
        unit = objList.seek(LIST_OP.NEXT, 0);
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
