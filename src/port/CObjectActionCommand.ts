// Command that sends an action code to one object on behalf of the issuing player (the object's onObjectAction).
// Extends CCommand and adds no fields: the target object id is targetIds[0] and the action code is params[0].
// Original: vtable 0x483af4, size 0x28, factory id 0x18.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CCommand, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CGameObject, CMapObject, CWorld } from "./classes.ts";
// </imports>

// vtable 0x483af4
export class CObjectActionCommand extends CCommand {
    // Original: sub_428752 at 0x428752
    /** Constructor (CObjectActionCommand). */
    initObjectActionCommand(world: CWorld, target: CGameObject, actionCode: number): this {
        this.initCommand(world);
        setClass(this, CObjectActionCommand);
        this.allocArgLists(0, 1, 1);              // no actors, one target id, one param
        const id = target.getObjectId();      // 16-bit id
        this.setTargetId(0, id);
        this.setParam(0, int16(actionCode));
        return this;
    }

    // Original: sub_430340 at 0x430340
    /**
     * Default constructor (CObjectActionCommand).
     *
     * Used by the command factory.
     */
    initObjectActionCommandDefault(): this {
        this.initCommand(0);
        setClass(this, CObjectActionCommand);
        return this;
    }

    // Original: sub_428793 at 0x428793
    /**
     * Execute.
     *
     * The event code is never read.
     */
    onTimerEvent(eventCode: number) {
        const object = this.world.getObjectById(this.targetId(0)) as CMapObject | 0;
        if (!object) {
            return 1;
        }
        const player = this.getIssuingPlayer();
        object.onObjectAction(this.param(0), player);
        this.finishCommand();
        return 1;
    }

    // Original: sub_4287e4 at 0x4287e4
    onBeforeIssue() {
        return;
    }

    // Original: sub_429950 at 0x429950
    getFactoryId() {
        return FACTORY_ID.OBJECT_ACTION;
    }
}

