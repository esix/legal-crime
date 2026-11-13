// Unit order to extort (capture) a business: the unit walks to the building and keeps attacking until the
// capture succeeds, counting failed attempts. Extends CUnitOrderCommand (ORDER_ACTION.MOVE_ENGAGE). Factory id 0x22.
// Original: vtable 0x483d24, size 0x64.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CUnitOrderCommand, MOVEMENT_EVENT, ORDER_ACTION, isWithinOneCell, setClass } from "./classes.ts";
import { getMinutesPerHour } from "./gameTime.ts";
import { FACTORY_ID } from "./ids.ts";
import { scheduleFrom } from "./schedule.ts";
// </imports>
import type { CBusinessBuilding, CCharacter, CWorld } from "./classes.ts";

// vtable 0x483d24
export class CExtortCommand extends CUnitOrderCommand {
    attemptCount = 0;   // +0x60 int16, failed capture attempts
    // Original: sub_428bc8 at 0x428bc8
    /** Constructor (CExtortCommand). */
    initExtortCommand(world: CWorld, target: CBusinessBuilding, actor: CCharacter): this {
        this.initUnitOrderCommand(world, target, actor, ORDER_ACTION.MOVE_ENGAGE);
        setClass(this, CExtortCommand);
        this.attemptCount = 0;
        return this;
    }

    // Original: sub_428bf3 at 0x428bf3
    /**
     * Default constructor (CExtortCommand).
     *
     * Used by the command factory.
     */
    initExtortCommandDefault(): this {
        this.initUnitOrderCommandDefault();
        setClass(this, CExtortCommand);
        this.attemptCount = 0;
        return this;
    }

    // Original: sub_428c11 at 0x428c11
    /**
     * Called when the unit arrives: if within one cell of the building it attempts the capture, and on a failed
     * attempt attacks and reschedules itself.
     */
    finishCommand() {
        const actor = this.actor as CCharacter;
        if (!actor.isAlive()) {
            super.finishCommand();
            return;
        }
        const target = this.destination;
        if (!target) {
            super.finishCommand();
            return;
        }
        if (!isWithinOneCell(actor, target)) {
            super.finishCommand();
            return;
        }
        if ((this.destination as CBusinessBuilding).attemptCapture(actor, this.attemptCount)) {
            super.finishCommand();
            return;
        }
        this.attemptCount = int16(this.attemptCount + 1);
        actor.attack(this.destination as CBusinessBuilding);
        if (!actor.isAlive()) {
            return;
        }
        const now = this.world.getGameTimeValue();
        scheduleFrom(this.world, this, MOVEMENT_EVENT.STEP, now, getMinutesPerHour());
    }

    // Original: sub_428cd5 at 0x428cd5
    /**
     * Deliberately skips this class's finishCommand (the capture attempt): it calls CUnitOrderCommand's directly,
     * where the inherited cancelCommand would run the virtual one.
     *
     * Do not simplify it to the inherited version.
     */
    cancelCommand() {
        this.world.unregisterObject(this);
        super.finishCommand();
    }

    // Original: sub_429a50 at 0x429a50
    getFactoryId() {
        return FACTORY_ID.EXTORT;
    }

    // Original: sub_429aa0 at 0x429aa0
    /** Returns the failed-attempt counter. */
    getAttemptCount() {
        return this.attemptCount;
    }

    // Original: sub_429ac0 at 0x429ac0
    /** Sets the failed-attempt counter. */
    setAttemptCount(count: number) {
        this.attemptCount = int16(count);
    }

}
