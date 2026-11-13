// Base of the movement / path-following commands: steps an actor toward a destination object, taking a detour
// waypoint when blocked and remembering the last 6 positions to avoid loops. Extends CCommand.
// Positions are packed: low 16 bits x, high 16 bits y.
// finishCommand() is the arrival hook: the step loop calls it when the actor arrives or gets stuck. The subclasses
// do their real work there (steal, board a car, extort, collect, patrol, raid, arrest) and then call
// super.finishCommand() to really finish (queue the command for deletion). Original quirk: cancelCommand() calls
// finishCommand() virtually too, so cancelling a subclass runs its arrival action: a new order cancels the unit's
// current one (CUnitOrderCommand), so a thief next to a business steals, a unit next to a car boards it and a
// collector acts. CExtortCommand and CPatrolCommand override cancelCommand to skip their own finishCommand.
// Original: vtable 0x480bac, size 0x5c (inferred: fields end at +0x5b; CCopMoveCommand is 0x5c).
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CCommand, CGameTimeValue, FACTORY_EVENT, setClass } from "./classes.ts";
import { KIND, WORLD_LIST } from "./ids.ts";
import { scheduleAfter } from "./schedule.ts";
import { posX, posY, posYu } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CCharacter, CMapObject, CMobileObject, CWorld } from "./classes.ts";

/** One entry of a movement command's position history (-1, -1 when empty). No vtable, size 0x4. */
export class PositionHistoryEntry {
    x = 0;   // +0x00 int16
    y = 0;   // +0x02 int16
}

/**
 * CWorld.chooseStepDirectionTowardGoal's results besides a DIRECTION (0..3).
 *
 * Source of truth: CWorld.chooseStepDirectionTowardGoal (world/pathfinding.ts) and onTimerEvent below.
 */
export const STEP_RESULT = {
    /** At the goal, or next to it but the goal cell cannot be entered: the movement ends (or a detour does). */
    AT_GOAL: 4,
    /** No cell toward the goal can be entered: the movement looks for a detour waypoint. */
    BLOCKED: 5,
} as const;

/** Timer event codes of the movement commands. */
export const MOVEMENT_EVENT = {
    /** The next step: the commands reschedule themselves with it (any code but FACTORY_EVENT.EXECUTE steps). */
    STEP: 0x3ea,
} as const;

// The number of positionHistory entries.
const POSITION_HISTORY_LENGTH = 6;

// vtable 0x480bac
export class CMovementCommand extends CCommand {
    actor: CMobileObject | 0 = 0;           // +0x28
    destination: CMapObject | 0 = 0;        // +0x2c
    actorStartPos: PackedPos = 0;           // +0x30 packed x | y << 16
    isDetouring = 0;                        // +0x34
    detourWaypoint: PackedPos = 0;          // +0x38 packed x | y << 16
    // The last 6 positions, newest first
    positionHistory = Array.from({ length: 6 }, () => new PositionHistoryEntry());   // +0x3c PositionHistoryEntry[6]
    moveStartTime = new CGameTimeValue();   // +0x54 CGameTimeValue
    resumeStepPending = 0;                  // +0x58
    // Original: sub_4278b5 at 0x4278b5
    /**
     * Constructor (CMovementCommand).
     *
     * It takes no world.
     */
    initMovementCommandDefault(): this {
        this.initCommand(0);
        this.moveStartTime.clearValue();
        setClass(this, CMovementCommand);
        this.resetPositionHistory();
        return this;
    }

    // Original: sub_4278e0 at 0x4278e0
    /** Constructor (CMovementCommand). */
    initMovementCommand(world: CWorld): this {
        this.initCommand(world);
        this.moveStartTime.clearValue();
        setClass(this, CMovementCommand);
        this.resetPositionHistory();
        return this;
    }

    // Original: sub_424310 at 0x424310
    /** Returns the destination/target object. */
    getTargetObject() {
        return this.destination;
    }

    // Original: sub_4279e7 at 0x4279e7
    /**
     * Execute: one path-following step.
     *
     * Asks the world for the move direction toward the destination, looks for a detour waypoint when blocked, then
     * issues the step to the actor and reschedules itself.
     */
    onTimerEvent(eventCode: number) {
        if (int16(eventCode) === FACTORY_EVENT.EXECUTE) {
            this.actorStartPos = (this.actor as CMobileObject).getPosition() | 0;
        }
        const now = this.world.getGameTimeValue();
        this.moveStartTime.setValue(now);
        const curPos = (this.actor as CMobileObject).getPosition();
        // The cell to head for: the detour waypoint while detouring, else the destination.
        let goalPos;
        if (this.isDetouring !== 0) {
            goalPos = this.detourWaypoint;
        } else {
            goalPos = (this.destination as CMapObject).getPosition();
        }
        // The direction search also gets the line from the start position to the destination.
        let lineEnd = (this.destination as CMapObject).getPosition();
        let step = this.world.chooseStepDirectionTowardGoal(this.actor as CMobileObject, curPos, goalPos, this.actorStartPos, lineEnd);
        let dir = int16(step);     // a DIRECTION or a STEP_RESULT
        // Leaving this block early ends the movement: the actor has arrived or is stuck.
        move: {
            if (dir === STEP_RESULT.AT_GOAL) {
                if (this.isDetouring === 0) {
                    break move;
                }
                // Reached the detour waypoint: head for the destination again.
                this.isDetouring = 0;
                goalPos = (this.destination as CMapObject).getPosition();
                lineEnd = (this.destination as CMapObject).getPosition();
                step = this.world.chooseStepDirectionTowardGoal(this.actor as CMobileObject, curPos, goalPos, this.actorStartPos, lineEnd);
                dir = int16(step);
            }
            if (dir === STEP_RESULT.BLOCKED) {
                if (this.isDetouring !== 0) {
                    break move;
                }
                const visits = this.countPositionInHistory(curPos);
                if (int16(visits) > 1) {
                    break move;
                }
                const waypoint = this.world.findDetourWaypoint(this.actor as CMobileObject, curPos, goalPos, this);
                if (waypoint === null) {
                    break move;
                }
                this.detourWaypoint = waypoint;
                this.isDetouring = 1;
                goalPos = this.detourWaypoint;
                this.pushPositionHistory(goalPos);
                this.pushPositionHistory(curPos);
                lineEnd = (this.destination as CMapObject).getPosition();
                step = this.world.chooseStepDirectionTowardGoal(this.actor as CMobileObject, curPos, goalPos, this.actorStartPos, lineEnd);
                dir = int16(step);
            }
            // Divergence: the original passes the int16 direction to stepInDirection as a dword whose upper 16 bits are
            // stack garbage (the callee forwards the whole dword); the port passes the int16 value.
            // Every branch below sets stepTime (the step's duration; 0 ends the movement).
            let stepTime;
            if (this.resumeStepPending !== 0) {
                if ((this.actor as CMobileObject).getKind() === KIND.CHARACTER) {
                    stepTime = (this.actor as CCharacter).getStepDuration();   // KIND.CHARACTER is a CCharacter
                } else {
                    stepTime = (this.actor as CMobileObject).stepInDirection(dir, 0);
                }
                this.resumeStepPending = 0;
            } else {
                stepTime = (this.actor as CMobileObject).stepInDirection(dir, 0);
            }
            if (int16(stepTime) === 0) {
                this.finishCommand();
            } else {
                scheduleAfter(this.world, this, MOVEMENT_EVENT.STEP, int16(stepTime));
            }
            return 1;
        }
        this.resetPositionHistory();
        this.finishCommand();
        return 1;
    }

    // Original: sub_428470 at 0x428470
    /** Unschedules the command, then runs the virtual finishCommand: the subclass's arrival action, if it has one. */
    cancelCommand(): void {
        this.world.unregisterObject(this);
        this.finishCommand();
    }

    // Original: sub_428490 at 0x428490
    /** Queues the command for deletion (WORLD_LIST.DELETE_QUEUE). */
    finishCommand(): void {
        this.world.addToCategoryList(this, WORLD_LIST.DELETE_QUEUE);
    }

    // Original: sub_427910 at 0x427910
    /** Clears the detour/one-shot flags and fills the 6-entry position history with -1. */
    resetPositionHistory() {
        this.resumeStepPending = 0;
        this.isDetouring = 0;
        for (let i = 0; i < POSITION_HISTORY_LENGTH; i++) {
            this.positionHistory[i].x = -1;
            this.positionHistory[i].y = -1;
        }
    }

    // Original: sub_427940 at 0x427940
    /**
     * Shifts the position history down and stores the new packed position at entry 0.
     *
     * Returns the y word of the new point (only the low 16 bits are meaningful in the original).
     */
    pushPositionHistory(packedPos: PackedPos) {
        const h = this.positionHistory;               // 6 entries of {x, y}
        h[5].x = h[4].x;
        h[5].y = h[4].y;
        h[4].x = h[3].x;
        h[4].y = h[3].y;
        h[3].x = h[2].x;
        h[3].y = h[2].y;
        h[2].x = h[1].x;
        h[2].y = h[1].y;
        h[1].x = h[0].x;
        h[1].y = h[0].y;
        h[0].x = posX(packedPos);
        h[0].y = posY(packedPos);
        return posYu(packedPos);
    }

    // Original: sub_4279b0 at 0x4279b0
    /** Counts how many position-history entries equal the given packed position. */
    countPositionInHistory(packedPos: PackedPos) {
        let count = 0;
        for (let i = 0; i < POSITION_HISTORY_LENGTH; i++) {
            const e = this.positionHistory[i];
            if (e.x === posX(packedPos) && e.y === posY(packedPos)) {
                count++;                          // at most 6, so the original's 16-bit increment never wraps
            }
        }
        return count;
    }
}

