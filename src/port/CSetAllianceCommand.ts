// Command that sets a player's relation (alliance) towards another player, a CCommand with factory id 0x25.
// No fields of its own; the target object id is in targetIds[0] and the relation in params[0].
// Original: vtable 0x485af0, size 0x28.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CPlayer, CWorld } from "./classes.ts";
// </imports>

// vtable 0x485af0
export class CSetAllianceCommand extends CCommand {
    // Original: sub_430410 at 0x430410
    /**
     * Default constructor (CSetAllianceCommand).
     *
     * Used by the command factory.
     */
    initSetAllianceCommandDefault(): this {
        this.initCommand(0);
        setClass(this, CSetAllianceCommand);
        return this;
    }

    // Original: sub_432aa0 at 0x432aa0
    /** Constructor (CSetAllianceCommand). */
    initSetAllianceCommand(world: CWorld, targetPlayer: CPlayer, relation: number): this {
        this.initCommand(world);
        setClass(this, CSetAllianceCommand);
        this.allocArgLists(0, 1, 1);               // no actors, one target id, one param
        const id = targetPlayer.getObjectId();
        this.setTargetId(0, id);
        this.setParam(0, relation);
        return this;
    }

    // Original: sub_430560 at 0x430560
    /** The original sets only the low byte of the return value. */
    getFactoryId() {
        return FACTORY_ID.SET_ALLIANCE;
    }

    // Original: sub_432ae0 at 0x432ae0
    /**
     * Execute.
     *
     * eventCode is never read. Original quirk: it never calls finishCommand, so the command never reaches the delete
     * queue.
     */
    onTimerEvent(eventCode: number) {
        const player = this.getIssuingPlayer();
        const target = this.world.getObjectById(this.targetId(0)) as CPlayer | 0;
        if (!player || !target || !player.isAlive() || !target.isAlive()) {
            return 1;
        }
        player.setRelation(target, this.param(0));
        return 1;
    }
}

