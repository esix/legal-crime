// Abstract base of the player commands: issued by a player, written to and read from the network stream, then
// executed by the world. Extends CFactoryObject. Holds the issuing player id and three heap lists sized by
// allocArgLists: actor ids and target ids (Int16Array) and params (Int32Array).
// Lifecycle: a command is created and most often passed to CWorld.issueCommand, which calls onBeforeIssue (the order
// voice), then either runs it at once (executesImmediately) or schedules FACTORY_EVENT.EXECUTE for the next game hour
// (in a network game it is written to the stream instead and arrives back through receiveNetworkCommand, which runs or
// schedules it the same way, without onBeforeIssue). Six paths skip issueCommand and schedule EXECUTE themselves, so
// their commands are never sent, not even in a network game: CBlockBase.spawnCollector (CCollectorCommand),
// issueAttackOrder in character/perception.ts (CUnitOrderCommand), the capture alarm in business/capture.ts and the
// bought arrest in character/commands.ts (CPoliceArrestCommand), CPoliceStation.sendCop (CCopMoveCommand), all at the
// current game time, and CWorld.scheduleDemoTimeout (CDemoTimeoutCommand, at a fixed game time). onTimerEvent
// (FACTORY_EVENT.EXECUTE) resolves the ids and starts the work; a timed or moving command reschedules itself with its
// own event codes (MOVEMENT_EVENT.STEP, ...). When it is done, finishCommand queues it on WORLD_LIST.DELETE_QUEUE
// (see CMovementCommand for finishCommand as the arrival hook), and CTurnSyncTimer deletes the first queued object
// each time its PERIOD event fires in a running game before the next turn has begun: on every frame while the turn
// waits.
// cancelCommand unschedules a running command and finishes it, which in the CMovementCommand family runs the arrival
// action too (the Original quirk in the CMovementCommand.ts header).
// Original: vtable 0x483830, size 0x28 (inferred: fields end at +0x25; direct leaves are 0x28).
// <imports>
import { int16 } from "../runtime/mem.ts";
import { div, fromInt32, toFloat32 } from "../runtime/x87.ts";
import { CFactoryObject, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { WORLD_LIST } from "./ids.ts";
// </imports>
import type { CGameInput, CGameOutput, CGameTimeValue, CLocalPlayer, CMapObject, CPlayer, CWorld } from "./classes.ts";

// Progress reported by commands without a duration (float32; the selection panel shows a default instead).
export const NO_PROGRESS = -1;

// Original: the getProgress of CRepairCommand (sub_428b63), CRecruitCommand (sub_427850) and CUpgradeBusinessCommand
// (sub_427450), which are the same code.
/**
 * The elapsed fraction (now - start) / (end - start) of a timed command.
 *
 * The quotient is an x87 division of two int32 values, rounded to float32.
 */
export function elapsedFraction(world: CWorld, start: CGameTimeValue, end: CGameTimeValue): number {
    const elapsed = (world.getGameTimeValue() - start.getValue()) | 0;
    const elapsedFp = fromInt32(elapsed);       // kept at 80-bit precision
    // (The original reads the start time again.)
    const total = (end.getValue() - start.getValue()) | 0;
    const totalFp = fromInt32(total);
    const q = div(elapsedFp, totalFp);
    return toFloat32(q);
}

/**
 * Writes one argument list: a missing list (0) is written as a 32-bit 0; otherwise its 16-bit count, then each element
 * as a 32-bit number (ids keep their low words).
 *
 * Split from: CCommand.writeToStream (sub_426b50), which has three copies, one per argument list.
 */
function writeArgList(stream: CGameOutput, list: Int16Array | Int32Array | 0, count: number, element: (value: number) => number) {
    if (list === 0) {
        stream.writeInt32(0);
        return;
    }
    stream.writeInt16(count);
    for (let i = 0; i < count; i++) {
        stream.writeInt32(element(list[i]));
    }
}

// vtable 0x483830
export class CCommand extends CFactoryObject {
    // The default constructors (used by the stream reader) pass 0, but the reader sets the world right after
    // creating the command, before any method runs.
    declare world: CWorld;
    issuingPlayerId = 0;             // +0x10 uint16
    actorIds: Int16Array | 0 = 0;    // +0x14 allocated by allocArgLists / readFromStream
    targetIds: Int16Array | 0 = 0;   // +0x18
    params: Int32Array | 0 = 0;      // +0x1c
    actorCount = 0;                  // +0x20 int16
    targetCount = 0;                 // +0x22 int16
    paramCount = 0;                  // +0x24 int16

    // Original: sub_426a90 at 0x426a90
    /** Constructor (CCommand). */
    initCommand(world: CWorld | 0): this {
        this.initFactoryObject();
        setClass(this, CCommand);
        this.world = world as CWorld;                   // 0 only until setWorld (see above)
        if (world && world.getLocalPlayer() !== 0) {
            const localPlayer = this.world.getLocalPlayer() as CLocalPlayer;
            this.issuingPlayerId = localPlayer.getObjectId() & 0xffff;
        } else {
            this.issuingPlayerId = 0;
        }
        this.actorIds = 0;
        this.targetIds = 0;
        this.params = 0;
        this.actorCount = 0;
        this.targetCount = 0;
        this.paramCount = 0;
        return this;
    }

    // Original: sub_424280 at 0x424280
    executesImmediately(): 0 | 1 {
        return 0;
    }

    // Original: sub_4242d0 at 0x4242d0
    /** Returns the elapsed fraction (now-start)/(end-start) of the command; the base returns -1.0. */
    getProgress(): number {
        return NO_PROGRESS;
    }

    // Original: sub_4242f0 at 0x4242f0
    /** Stores the issuing player's id (a word). */
    setIssuingPlayerId(playerId: number) {
        const id16 = playerId & 0xffff;
        this.issuingPlayerId = id16;
    }

    // Original: sub_426b11 at 0x426b11
    /**
     * Frees the actor-id, target-id and param heap buffers; the pointers stay dangling, as in the original.
     */
    freeArgLists(): void {
        const actorIds = this.actorIds;
        if (actorIds !== 0) {
            crtOperatorDelete(actorIds);
        }
        const targetIds = this.targetIds;
        if (targetIds !== 0) {
            crtOperatorDelete(targetIds);
        }
        const params = this.params;
        if (params !== 0) {
            crtOperatorDelete(params);
        }
    }

    // Original: sub_426b50 at 0x426b50
    /** The issuing player, then the actor ids, the target ids and the params (see writeArgList). */
    writeToStream(stream: CGameOutput) {
        stream.writeInt32(this.issuingPlayerId & 0xffff);
        writeArgList(stream, this.actorIds, this.actorCount, (id) => id & 0xffff);
        writeArgList(stream, this.targetIds, this.targetCount, (id) => id & 0xffff);
        writeArgList(stream, this.params, this.paramCount, (value) => value | 0);
    }

    // Original: sub_426c60 at 0x426c60
    /**
     * The issuing player, the actors, the targets and the parameters; each list is a 16-bit count and that many
     * 32-bit numbers (actor and target ids keep their low words).
     *
     * Original bug: a negative count makes the original request a huge size. Its operator new returns NULL on failure
     * instead of throwing, and the size wraps for counts -1/-2, so the result is either NULL or a small block; the
     * fill loop is skipped either way. Here `new Int16Array(negative)` throws a RangeError.
     */
    readFromStream(stream: CGameInput) {
        this.issuingPlayerId = stream.readInt32() & 0xffff;
        this.actorCount = stream.readInt16();
        if (this.actorCount !== 0) {
            this.actorIds = new Int16Array(this.actorCount);
            for (let i = 0; i < this.actorCount; i++) {
                this.actorIds[i] = stream.readInt32();
            }
        }
        this.targetCount = stream.readInt16();
        if (this.targetCount !== 0) {
            this.targetIds = new Int16Array(this.targetCount);
            for (let i = 0; i < this.targetCount; i++) {
                this.targetIds[i] = stream.readInt32();
            }
        }
        this.paramCount = stream.readInt16();
        if (this.paramCount !== 0) {
            this.params = new Int32Array(this.paramCount);
            for (let i = 0; i < this.paramCount; i++) {
                this.params[i] = stream.readInt32();
            }
        }
    }

    // Original: sub_426da4 at 0x426da4
    /**
     * Checks that the issuing player is alive, every actor is alive and owned by that player, and every target is
     * alive.
     *
     * Returns 1 if valid, else 0.
     */
    validateCommand(): 0 | 1 {
        const player = this.world.getObjectById(this.issuingPlayerId) as CPlayer | 0;
        if (!player) {
            return 0;
        }
        if (!player.isAlive()) {
            return 0;
        }
        if (this.actorIds !== 0) {
            const count = this.actorCount;
            for (let i = 0; i < count; i++) {
                const actor = this.world.getObjectById(this.actorIds[i]) as CMapObject | 0;
                if (!actor) {
                    return 0;
                }
                if (!actor.isAlive()) {
                    return 0;
                }
                if (actor.getOwner() !== player) {
                    return 0;
                }
            }
        }
        if (this.targetIds === 0) {
            return 1;
        }
        const count = this.targetCount;
        for (let i = 0; i < count; i++) {
            const target = this.world.getObjectById(this.targetIds[i]);
            if (!target) {
                return 0;
            }
            if (!target.isAlive()) {
                return 0;
            }
        }
        return 1;
    }

    // Original: sub_426ea0 at 0x426ea0
    /** Sets list counts and allocates actor-id, target-id (int16) and param (int32) buffers. */
    allocArgLists(actorCount: number, targetCount: number, paramCount: number) {
        const numActors = int16(actorCount);
        const numTargets = int16(targetCount);
        this.actorCount = numActors;
        this.targetCount = numTargets;
        const numParams = int16(paramCount);
        this.paramCount = numParams;
        if (numActors > 0) {
            this.actorIds = new Int16Array(numActors);
        }
        if (numTargets > 0) {
            this.targetIds = new Int16Array(numTargets);
        }
        const paramLen = int16(paramCount);
        if (paramLen > 0) {
            const buf = new Int32Array(paramLen);
            this.params = buf;
        }
    }

    // Element access to the argument lists (actorId, targetId, param and the setters below). A command only reads and
    // writes the lists it has: its constructor allocates them (allocArgLists) or readFromStream does.

    /** Actor id i. */
    protected actorId(i: number) {
        return (this.actorIds as Int16Array)[i];
    }

    /** Target id i. */
    protected targetId(i: number) {
        return (this.targetIds as Int16Array)[i];
    }

    /** Parameter i. */
    protected param(i: number) {
        return (this.params as Int32Array)[i];
    }

    /** The setters store as the list's element type (int16 ids, int32 params). */
    protected setActorId(i: number, id: number) {
        (this.actorIds as Int16Array)[i] = id;
    }

    protected setTargetId(i: number, id: number) {
        (this.targetIds as Int16Array)[i] = id;
    }

    protected setParam(i: number, value: number) {
        (this.params as Int32Array)[i] = value;
    }

    // Original: sub_426f10 at 0x426f10
    /** Looks up the issuing player object in the world by stored player id. */
    getIssuingPlayer() {
        return this.world.getObjectById(this.issuingPlayerId) as CPlayer | 0;
    }

    // Original: sub_426f24 at 0x426f24
    /** Removes the command from world table/scheduler, then finishes it. */
    cancelCommand(): void {
        this.world.unregisterObject(this);
        this.finishCommand();
    }

    // Original: sub_426f40 at 0x426f40
    /**
     * Completes the command: queues it on the world's delete queue (the unit orders also clear the actor's command).
     */
    finishCommand(): void {
        this.world.addToCategoryList(this, WORLD_LIST.DELETE_QUEUE);
    }

}

