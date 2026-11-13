// Episode victory condition, VCOND type 7 (VCOND_TYPE.REACH_LOCATION in world/episodeFile.ts): a living unit of a
// given type (or any type) gets within a distance of a map location. Extends CVictoryCondition. The target position
// is packed (x | y << 16); the distance is a float32.
// Original: vtable 0x4913dc, size 0x14.
// <imports>
import { CVictoryCondition, setClass } from "./classes.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// The unitType value that matches any unit type (it is not a UNIT_TYPE).
const ANY_UNIT_TYPE = 0xd;

export class CReachLocationCondition extends CVictoryCondition {
    player: CPlayer | 0 = 0;   // +0x04 0 when the episode file names no such player
    targetPosition: PackedPos = 0;        // +0x08 packed x/y
    maxDistance = 0;           // +0x0c float
    unitType = 0;              // +0x10 UNIT_TYPE, or ANY_UNIT_TYPE (any type)

    // Original: sub_463b93 at 0x463b93
    /**
     * Constructor (CReachLocationCondition).
     *
     * maxDist is a float32.
     */
    initReachLocationCondition(ownerPlayer: CPlayer | 0, targetPos: PackedPos, maxDist: number, unitTypeId: number): this {
        this.initVictoryCondition();
        setClass(this, CReachLocationCondition);
        this.player = ownerPlayer;
        this.targetPosition = targetPos | 0;
        this.maxDistance = Math.fround(maxDist);
        this.unitType = unitTypeId | 0;
        return this;
    }

    // Original: sub_463bc3 at 0x463bc3
    /**
     * Looks up the world object at the target position, then walks the world's unit list: returns 1 for the
     * first living unit of this player whose distance to the target is not above maxDistance
     * and whose type matches (ANY_UNIT_TYPE = any type); else 0.
     */
    isEpisodeEndMet(world: CWorld): 0 | 1 {
        const objList = world.getCategoryList(WORLD_LIST.CHARACTERS);
        let unit = objList.seek(LIST_OP.FIRST, 0);
        const target = world.getStaticObjectAt(this.targetPosition);
        if (unit === 0) {
            return 0;
        }
        while (unit !== 0) {
            if (unit.getOwner() === this.player && unit.isAlive()) {
                const distance = unit.getDistanceTo(target);
                if (this.maxDistance >= distance) {
                    const foundType = unit.getUnitType() | 0;
                    const wantedType = this.unitType;
                    if (foundType === wantedType || wantedType === ANY_UNIT_TYPE) {
                        return 1;
                    }
                }
            }
            unit = objList.seek(LIST_OP.NEXT, 0);
        }
        return 0;
    }

    // Original: sub_463c80 at 0x463c80
    /** Returns 1 if this condition belongs to the given player. */
    isVictoryFor(player: CPlayer | 0): 0 | 1 {
        if (this.player === player) {
            return 1;
        }
        return 0;
    }
}
