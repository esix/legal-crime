// Police arrest (extends CMovementCommand, not created by the command factory): a police car leaves the nearest
// police station, drives to the suspect, picks them up and brings them back, where favours may buy them free.
// arrestPhase (ARREST_PHASE): driving to the suspect, closing in, returning to the station.
// Original: vtable 0x48da88, size 0x78.
// <imports>
import { G } from "../runtime/globals.ts";
import { NULL, int16, ule } from "../runtime/mem.ts";
import { playGameSound, postGameMessage, stopGameSound } from "./app.ts";
import {
    CMovementCommand, CPoliceCar, FACTORY_EVENT, MOVEMENT_EVENT, findNearestPoliceStation, setClass
} from "./classes.ts";
import { getMinutesPerHour, readTickCount } from "./gameTime.ts";
import { FACTORY_ID, FAVOUR, MESSAGE_KIND, WORLD_LIST } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CCharacter, CMapObject, CPoliceStation, CUnitOrderCommand, CWorld } from "./classes.ts";
// </imports>

/** Values of arrestPhase. */
const ARREST_PHASE = {
    /** The car drives to a road cell next to the suspect. */
    DRIVE_TO_SUSPECT: 0xa,
    /** The car follows the suspect until it is within one cell or CLOSE_IN_HOURS have passed. */
    CLOSE_IN: 0xb,
    /** The car drives back to the police station (with or without the suspect). */
    RETURN: 0xc,
} as const;

// The favours that may buy an arrested gangster free at the station, tried in this order: the owner spends the first
// one it has, and the gangster goes free when randomBelow(100) is at most releaseMax (71%, 51% and 31%).
const ARREST_RELEASE_TIERS = [
    { favour: FAVOUR.ARREST_RELEASE_HIGH, releaseMax: 70 },
    { favour: FAVOUR.ARREST_RELEASE_MID, releaseMax: 50 },
    { favour: FAVOUR.ARREST_RELEASE_LOW, releaseMax: 30 },
];

// The closing-in phase (ARREST_PHASE.CLOSE_IN) ends after this many game hours, even if the car has not reached the
// suspect.
const CLOSE_IN_HOURS = 12;
// The arrest goes on while the police car is within this distance of the suspect (float32).
const ARREST_DISTANCE = 5;

export class CPoliceArrestCommand extends CMovementCommand {
    suspect: CCharacter = NULL;              // +0x5c set by the constructor, never cleared
    policeCar: CPoliceCar | 0 = 0;           // +0x60 created at the start
    policeStation: CPoliceStation | 0 = 0;   // +0x64 found at the start (0 when there is none)
    bypassFavours = 0;                       // +0x68
    hasSuspectAboard = 0;                    // +0x6c
    arrestPhase = 0;                         // +0x70 int16, ARREST_PHASE
    phaseStartTime = 0;                      // +0x74
    // Original: sub_4460c5 at 0x4460c5
    /** Constructor (CPoliceArrestCommand). */
    initPoliceArrestCommand(world: CWorld, suspect: CCharacter, bypassFavours: number): this {
        this.initMovementCommand(world);
        setClass(this, CPoliceArrestCommand);
        const position = suspect.getPosition();
        const cellObject = world.getStaticObjectAt(position);
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(cellObject);
        this.arrestPhase = ARREST_PHASE.DRIVE_TO_SUSPECT;
        this.suspect = suspect;
        this.bypassFavours = bypassFavours | 0;
        this.hasSuspectAboard = 0;
        return this;
    }

    // Original: sub_446123 at 0x446123
    /**
     * Returns the police station (WORLD_LIST.POLICE_STATIONS) nearest the command's destination (below FAR_DISTANCE),
     * or 0.
     *
     * Its only caller, FACTORY_EVENT.EXECUTE, runs while the destination is the road cell the constructor picked near
     * the suspect.
     */
    findNearestPoliceStation() {
        return findNearestPoliceStation(this.world, this.destination as CMapObject);
    }

    // Original: sub_4461a4 at 0x4461a4
    /** Execute: EXECUTE sends a police car; a CLOSE_IN step finishes within 1 of the suspect or past CLOSE_IN_HOURS. */
    onTimerEvent(eventCode: number) {
        // Only the low 16 bits of the event are used, also when passed on to the base class.
        const evt = int16(eventCode);
        if (evt === FACTORY_EVENT.EXECUTE) {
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
            return super.onTimerEvent(evt);
        }
        if (evt !== MOVEMENT_EVENT.STEP) {
            return 1;
        }
        if (this.arrestPhase === ARREST_PHASE.CLOSE_IN) {
            const distance = (this.policeCar as CPoliceCar).getDistanceTo(this.suspect);
            let doStop = false;
            if (1 >= distance) {
                doStop = true;
            } else {
                const now = this.world.getGameTimeValue();
                const deadline = (Math.imul(getMinutesPerHour(), CLOSE_IN_HOURS) + this.phaseStartTime) | 0;
                if (!ule(now, deadline)) {
                    doStop = true;
                }
            }
            if (doStop) {
                this.finishCommand();
                return 1;
            }
        }
        return super.onTimerEvent(evt);
    }

    // Original: sub_4462b4 at 0x4462b4
    /**
     * State machine on arrestPhase.
     *
     * DRIVE_TO_SUSPECT: close in on the suspect (or give up if they are more than 5.0 away); CLOSE_IN: load the suspect
     * into the police car; RETURN: arrest (or release) the suspect and remove the car.
     */
    finishCommand() {
        this.resetPositionHistory();
        if (this.arrestPhase === ARREST_PHASE.DRIVE_TO_SUSPECT) {
            this.finishDriveToSuspect();
            return;
        }
        if (this.arrestPhase === ARREST_PHASE.CLOSE_IN) {
            this.finishCloseIn();
            return;
        }
        if (this.hasSuspectAboard !== 0) {
            this.arrestOrReleaseSuspect();
        }
        super.finishCommand();
        this.world.unregisterObject(this.policeCar as CPoliceCar);
        this.world.addToCategoryList(this.policeCar as CPoliceCar, WORLD_LIST.DELETE_QUEUE);
    }

    /**
     * End of DRIVE_TO_SUSPECT: within ARREST_DISTANCE of the suspect the car closes in on them (CLOSE_IN), else it
     * gives up, stops the POLICE_S sound and returns to the station (RETURN).
     *
     * Split from: CPoliceArrestCommand.finishCommand (sub_4462b4).
     */
    private finishDriveToSuspect() {
        const distance = (this.policeCar as CPoliceCar).getDistanceTo(this.suspect);
        if (distance > ARREST_DISTANCE) {
            stopGameSound(SOUND.POLICE_S);
            this.arrestPhase = ARREST_PHASE.RETURN;
            this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation as CPoliceStation);
            this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, this.world.getGameTimeValue());
            return;
        }
        this.arrestPhase = ARREST_PHASE.CLOSE_IN;
        this.destination = this.suspect;
        this.phaseStartTime = this.world.getGameTimeValue() | 0;
        this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, this.world.getGameTimeValue());
    }

    /**
     * End of CLOSE_IN: stops the POLICE_S sound; within 1 of the suspect the car takes them aboard (with an arrest
     * sound for the local player's suspect; their command is cancelled); either way it returns to the station (RETURN).
     *
     * Split from: CPoliceArrestCommand.finishCommand (sub_4462b4).
     */
    private finishCloseIn() {
        stopGameSound(SOUND.POLICE_S);
        const distance = (this.policeCar as CPoliceCar).getDistanceTo(this.suspect);
        if (1 >= distance) {
            const suspectOwner = this.suspect.getOwner();
            const localPlayer = this.world.getLocalPlayer();
            if (suspectOwner === localPlayer) {
                // The original tests tick % 2 (signed), which is non-zero exactly when the tick count is odd.
                if ((readTickCount() & 1) !== 0) {
                    playGameSound(SOUND.POLICE_ARREST1, 0);
                } else {
                    playGameSound(SOUND.POLICE_ARREST2, 0);
                }
            }
            const host = this.suspect.getHostObject();
            host.removeOccupant(this.suspect);
            this.suspect.setHostObject(this.policeCar as CPoliceCar);
            if (this.suspect.getCurrentCommand() !== 0) {
                const cmd = this.suspect.getCurrentCommand() as CUnitOrderCommand;
                cmd.cancelCommand();
            }
            this.hasSuspectAboard = 1;
        }
        this.arrestPhase = ARREST_PHASE.RETURN;
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation as CPoliceStation);
        this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, this.world.getGameTimeValue());
    }

    /**
     * At the end of the RETURN phase, with the suspect aboard: the suspect's owner may spend a favour
     * (ARREST_RELEASE_TIERS, unless bypassFavours) for a chance to buy them free, and a freed suspect gets out onto the
     * car's cell; otherwise the suspect is arrested.
     *
     * The RETURN phase ends wherever the car is: when the step loop (CMovementCommand.onTimerEvent) ends the movement,
     * on arrival at the road cell near the station or when stuck (blocked while detouring, blocked at a cell that is
     * more than once in its position history, or blocked with no detour waypoint found) or when a step returns 0, and
     * when the command is cancelled (cancelCommand).
     *
     * Split from: CPoliceArrestCommand.finishCommand (sub_4462b4).
     */
    private arrestOrReleaseSuspect() {
        let doArrest = true;
        const owner = this.suspect.getOwner();
        if (owner && this.bypassFavours === 0) {
            // (The original has an if / else-if chain over the three tiers.)
            for (const tier of ARREST_RELEASE_TIERS) {
                if (owner.hasFavoursFor(tier.favour)) {
                    owner.spendFavoursFor(tier.favour);
                    if (int16(randomBelow(100)) <= tier.releaseMax) {
                        doArrest = false;
                    }
                    break;
                }
            }
        }
        if (doArrest) {
            this.suspect.arrest();
        } else {
            // the gangster gets out of the car onto the car's cell (the original asks for the car's host twice)
            this.suspect.setHostObject((this.policeCar as CPoliceCar).getHostObject());
            (this.policeCar as CPoliceCar).getHostObject().addOccupant(this.suspect);
            const carPos = (this.policeCar as CPoliceCar).getPosition();
            this.suspect.setCellPosition(carPos);
            if (this.world.getLocalPlayer() === owner) {
                // "Cops release the gangster."
                const msg = G.stringTable.getString(TEXT_GROUP.POLICE_COMMANDS, 1);
                const pos = this.suspect.getPosition();
                postGameMessage(MESSAGE_KIND.INFO, pos, msg);
            }
        }
    }

    // Original: sub_4466d0 at 0x4466d0
    getFactoryId() {
        return FACTORY_ID.POLICE_RAID;              // shared with CPoliceRaidCommand
    }
}
