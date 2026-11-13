// The human player on this machine (extends CPlayer): periodically issues a bribe allocation command.
// Original: vtable 0x488f5c, size 0x1d4.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CBribeAllocationCommand, CPlayer, setClass } from "./classes.ts";
import { getMinutesPerHour } from "./gameTime.ts";
import { scheduleAfter, scheduleFrom } from "./schedule.ts";
// </imports>
import type { CWorld } from "./classes.ts";

/** Timer event codes of CLocalPlayer. */
const LOCAL_PLAYER_EVENT = {
    /** Issue a bribe allocation command, every BRIBE_ALLOCATION_HOURS. */
    BRIBE_ALLOCATION: 0x65,
} as const;
// Game hours between two bribe allocation commands.
const BRIBE_ALLOCATION_HOURS = 30;

export class CLocalPlayer extends CPlayer {

    // Original: sub_4383e0 at 0x4383e0
    /** Constructor (CLocalPlayer). */
    initLocalPlayer(cash: number, world: CWorld, index: number): this {
        this.initPlayer(cash, world, index);
        setClass(this, CLocalPlayer);
        this.auxFlag = 1;                     // written, never read (getAuxFlag has no caller)
        return this;
    }

    // Original: sub_438437 at 0x438437
    /**
     * Schedules the first bribe allocation, then runs the CPlayer base.
     *
     * vtable slot +0x24. Schedules the first bribe allocation within the first BRIBE_ALLOCATION_HOURS.
     */
    onAddedToWorld() {
        const now = this.world.getGameTimeValue();
        // Divergence: the dividend is (uint32)this, the heap address of the object. JS objects have no address; 0 is
        // used as a stand-in, so the remainder below is always 0.
        const thisAddr = 0;
        const baseInterval = getMinutesPerHour();           // returns 60
        const period = Math.imul(baseInterval, BRIBE_ALLOCATION_HOURS);
        const phase = thisAddr % period;
        scheduleFrom(this.world, this, LOCAL_PLAYER_EVENT.BRIBE_ALLOCATION, now, phase);
        super.onAddedToWorld();
    }

    // Original: sub_438490 at 0x438490
    /**
     * Issues the periodic bribe allocation (LOCAL_PLAYER_EVENT.BRIBE_ALLOCATION); other events go to the CPlayer base.
     *
     * vtable slot +0x2c. eventCode is compared as a 16-bit value.
     */
    onTimerEvent(eventCode: number) {
        if (int16(eventCode) !== LOCAL_PLAYER_EVENT.BRIBE_ALLOCATION) {
            // the base class result is returned (not 1)
            return super.onTimerEvent(eventCode);
        }
        let command = new CBribeAllocationCommand();
        const bribeShares = this.world.getBribeSharePercents();
        command = command.initBribeAllocationCommand(this.world, bribeShares);
        this.world.issueCommand(command);
        const period = Math.imul(getMinutesPerHour(), BRIBE_ALLOCATION_HOURS);
        scheduleAfter(this.world, this, LOCAL_PLAYER_EVENT.BRIBE_ALLOCATION, period >>> 0);
        return 1;
    }
}
