// A police raid on a business (base CMovementCommand): spawns a police car at the nearest police station,
// drives it to the business, rerolls the business type, then drives back. Only the raid button
// (CBusinessBuilding.issueHudCommand) constructs it, with payWithFavours 1 (params[0]; a network copy carries the
// same), so the raid spends the favour of the RAID_FAVOURS rung of the target's district and value tier. The
// params[0] == 0 path never runs, and the raid is free only when no rung matches: the button rules that out unless
// the business changes type before the command runs (issueCommand does not run this command at once).
// Original: vtable 0x4859d0, size 0x6c, factory id 0x21.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { playGameSound, postGameMessage, stopGameSound } from "./app.ts";
import {
    CMovementCommand, CPoliceCar, FACTORY_EVENT, MOVEMENT_EVENT, findNearestPoliceStation, setClass
} from "./classes.ts";
import { RAID_FAVOURS, getBusinessValueTier } from "./favours.ts";
import { getMinutesPerHour } from "./gameTime.ts";
import { FACTORY_ID, MESSAGE_KIND, WORLD_LIST } from "./ids.ts";
import { scheduleFrom } from "./schedule.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CBusinessBuilding, CPoliceStation, CWorld } from "./classes.ts";
// </imports>

/** Values of raidPhase. */
const RAID_PHASE = {
    /** The car drives to the business. */
    DRIVE_TO_TARGET: 1,
    /** The car is at the business: finishCommand moved to this phase and scheduled POLICE_RAID_EVENT.ARRIVED. */
    AT_TARGET: 2,
    /** The car drives back to the police station; its arrival ends the raid. */
    RETURN: 3,
} as const;

// Game hours the car waits at the raided business before the business type is rerolled.
const RAID_WAIT_HOURS = 15;

/** Timer event codes of CPoliceRaidCommand (besides FACTORY_EVENT.EXECUTE and MOVEMENT_EVENT.STEP). */
const POLICE_RAID_EVENT = {
    /** The car has arrived at the business: announce the raid and wait. */
    ARRIVED: 3,
    /** Reroll the business type and drive back to the police station. */
    REROLL: 4,
} as const;

// vtable 0x4859d0
export class CPoliceRaidCommand extends CMovementCommand {
    policeCar: CPoliceCar | 0 = 0;           // +0x5c created at the start
    policeStation: CPoliceStation | 0 = 0;   // +0x60 found at the start (0 when there is none)
    raidTarget: CBusinessBuilding | 0 = 0;   // +0x64 the target business, from the start
    raidPhase = 0;                           // +0x68 int16, RAID_PHASE
    // Original: sub_4303d0 at 0x4303d0
    /**
     * Default constructor (CPoliceRaidCommand).
     *
     * Used by the object factory.
     */
    initPoliceRaidCommandDefault(): this {
        this.initMovementCommandDefault();
        setClass(this, CPoliceRaidCommand);
        return this;
    }

    // Original: sub_445ca4 at 0x445ca4
    /** Constructor (CPoliceRaidCommand). */
    initPoliceRaidCommand(world: CWorld, target: CBusinessBuilding, payWithFavours: number): this {
        this.initMovementCommand(world);
        setClass(this, CPoliceRaidCommand);
        this.allocArgLists(0, 1, 1);               // one target id, one param
        this.destination = target;
        this.raidPhase = RAID_PHASE.DRIVE_TO_TARGET;
        const id = target.getObjectId();
        this.setTargetId(0, id);
        this.setParam(0, payWithFavours);
        return this;
    }

    // Original: sub_4304d0 at 0x4304d0
    getFactoryId() {
        return FACTORY_ID.POLICE_RAID;
    }

    // Original: sub_445cf1 at 0x445cf1
    /**
     * Returns the object of WORLD_LIST.POLICE_STATIONS with the smallest distance to the raid target (strictly
     * below 10000.0f), or 0.
     */
    findNearestPoliceStation() {
        return findNearestPoliceStation(this.world, this.raidTarget as CBusinessBuilding);
    }

    // Original: sub_445d72 at 0x445d72
    /**
     * Execute.
     *
     * FACTORY_EVENT.EXECUTE starts the raid, POLICE_RAID_EVENT.ARRIVED = the car arrived at the business,
     * POLICE_RAID_EVENT.REROLL = reroll the business type and drive back to the police station.
     */
    onTimerEvent(eventCode: number) {
        const code = int16(eventCode);
        if (code === FACTORY_EVENT.EXECUTE) {
            const target = this.world.getObjectById(this.targetId(0)) as CBusinessBuilding | 0;
            this.destination = target;
            if (!target) {
                return 1;
            }
            if (!target.isAlive()) {
                return 1;
            }
            if (!this.payRaidFavours()) {
                return 1;
            }
            if (this.param(0) !== 0) {
                playGameSound(0x1d, 0);                    // slot 0x1d has no wave file, so this is silent
            }
            this.startRaid();
            return super.onTimerEvent(eventCode);
        }
        if (code === MOVEMENT_EVENT.STEP) {
            return super.onTimerEvent(eventCode);
        }
        if (code === POLICE_RAID_EVENT.ARRIVED) {
            stopGameSound(SOUND.POLICE_S);
            const owner = (this.raidTarget as CBusinessBuilding).getOwner();
            const localPlayer = this.world.getLocalPlayer();
            if (owner === localPlayer) {
                playGameSound(SOUND.POLICE_RAID, 0);
                const msg = G.stringTable.getString(TEXT_GROUP.POLICE_COMMANDS, 0);   // "Cops raid your business !"
                const pos = (this.raidTarget as CBusinessBuilding).getPosition();
                postGameMessage(MESSAGE_KIND.WARNING, pos, msg);
            }
            const now = this.world.getGameTimeValue();
            const interval = getMinutesPerHour();
            const delay = Math.imul(interval, RAID_WAIT_HOURS);
            scheduleFrom(this.world, this, POLICE_RAID_EVENT.REROLL, now, delay);
            return 1;
        }
        if (code !== POLICE_RAID_EVENT.REROLL) {
            return 1;
        }
        (this.raidTarget as CBusinessBuilding).rerollBusinessType();
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation as CPoliceStation);
        this.raidPhase = RAID_PHASE.RETURN;
        (this.policeCar as CPoliceCar).setMinimapFlash(0);
        return super.onTimerEvent(eventCode);
    }

    /**
     * With params[0] set, spends the favour of the target's RAID_FAVOURS rung; false when the raid is refused.
     *
     * Split from: CPoliceRaidCommand.onTimerEvent (sub_445d72), the FACTORY_EVENT.EXECUTE case.
     */
    private payRaidFavours(): boolean {
        if (this.param(0) !== 0) {
            const district = (this.destination as CBusinessBuilding).getDistrictClass();
            const bizType = (this.destination as CBusinessBuilding).getBusinessType();
            const tier = getBusinessValueTier(bizType);
            const player = this.getIssuingPlayer();
            if (!player) {
                return false;
            }
            // The rung of the district class and tier read above, if any (the original tests each district and tier in
            // turn, the slums as district < MIDDLE_CLASS unsigned; at most one test matches). Unlike the button's
            // findFavourLadderStep walk, the district and tier are read once, before the issuing player.
            const step = RAID_FAVOURS.find((rung) => rung.districtClass === district && rung.tier === tier);
            if (step !== undefined && !player.spendFavoursFor(step.favour)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Sends the raid to the target business and spawns its police car at the nearest station, siren on.
     *
     * Split from: CPoliceRaidCommand.onTimerEvent (sub_445d72), the FACTORY_EVENT.EXECUTE case.
     */
    private startRaid() {
        const business = this.destination as CBusinessBuilding;
        this.raidTarget = business;
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(business);
        this.raidPhase = RAID_PHASE.DRIVE_TO_TARGET;
        // The original assumes a station exists; with none, the next call throws.
        const station = this.findNearestPoliceStation() as CPoliceStation;
        this.policeStation = station;
        const spawnRoad = this.world.findFreeUnrestrictedRoadCellNearObject(station);
        const car = new CPoliceCar().initPoliceCar(this.world, spawnRoad);
        this.policeCar = car;
        this.world.registerObject(car);
        (this.policeCar as CPoliceCar).setMinimapFlash(1);
        playGameSound(SOUND.POLICE_S, 1);
        this.actor = this.policeCar;
    }

    // Original: sub_446060 at 0x446060
    /** Arrival hook: at the target schedules POLICE_RAID_EVENT.ARRIVED; else finishes and removes the police car. */
    finishCommand() {
        if (this.raidPhase === RAID_PHASE.DRIVE_TO_TARGET) {
            this.raidPhase = RAID_PHASE.AT_TARGET;
            const now = this.world.getGameTimeValue();
            this.world.scheduleEvent(this, POLICE_RAID_EVENT.ARRIVED, now >>> 0);
            return;
        }
        super.finishCommand();
        this.world.unregisterObject(this.policeCar as CPoliceCar);
        this.world.addToCategoryList(this.policeCar as CPoliceCar, WORLD_LIST.DELETE_QUEUE);
    }
}

