// Abstract base of the player commands: issued by a player, written to and read from the network stream, then
// executed by the world. Extends CFactoryObject. Holds the issuing player id and three heap lists sized by
// allocArgLists: actor ids and target ids (Int16Array) and params (Int32Array).
// Lifecycle: a command is created and passed to CWorld.issueCommand, which calls onBeforeIssue (the order voice),
// then either runs it at once (executesImmediately) or schedules FACTORY_EVENT.EXECUTE for the next game hour (in a
// network game it is written to the stream instead and arrives back through receiveRelayedCommand). onTimerEvent
// (FACTORY_EVENT.EXECUTE) resolves the ids and starts the work; a timed or moving command reschedules itself with its
// own event codes (MOVEMENT_EVENT.STEP, ...). When it is done, finishCommand queues it on WORLD_LIST.DELETE_QUEUE
// (see CMovementCommand for finishCommand as the arrival hook), and CTurnSyncTimer deletes one queued object per
// period. cancelCommand unschedules a running command and finishes it.
// Original: vtable 0x483830, size 0x28.
// <imports>
import { div, fromDouble, fromInt32, toFloat32 } from "../runtime/x87.ts";
import { CFactoryObject, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { WORLD_LIST } from "./ids.ts";
// </imports>
import type { CGameInput, CGameOutput, CLocalPlayer, CMapObject, CPlayer, CPtr, CWorld } from "./classes.ts";

// Progress reported by commands without a duration (float32).
const NO_PROGRESS = -1;

// Original: the getProgress of CRepairCommand (sub_428b63), CRecruitCommand (sub_427850) and CUpgradeBusinessCommand
// (sub_427450), which are the same code. The quotient is an x87 division of two int32 values, rounded to float32.
/** The elapsed fraction (now - start) / (end - start) of a timed command. */
export function elapsedFraction(world: CWorld, start: CPtr, end: CPtr): number {
    const now = world.getGameTimeValue();
    const startValue = start.getValue();
    const elapsed = (now - startValue) | 0;
    const elapsedFp = fromInt32(elapsed);       // kept at 80-bit precision
    const endValue = end.getValue();
    const startAgain = start.getValue();
    const total = (endValue - startAgain) | 0;
    const totalFp = fromInt32(total);
    const q = div(elapsedFp, totalFp);
    return toFloat32(q);
}

// vtable 0x483830
export class CCommand extends CFactoryObject {
    // The default constructors (used by the stream reader) pass 0, but the reader sets the world right after
    // creating the command, before any method runs.
    declare world: CWorld;
    declare issuingPlayerId: number;
    declare actorIds: Int16Array | 0;   // allocated by allocArgLists / readFromStream
    declare targetIds: Int16Array | 0;
    declare params: Int32Array | 0;
    declare actorCount: number;
    declare targetCount: number;
    declare paramCount: number;

    // Original: sub_424280 at 0x424280
    executesImmediately() {
      return 0;
    }

    // Original: sub_4242d0 at 0x4242d0
    /** Returns the elapsed fraction (now-start)/(end-start) of the command; the base returns -1.0. */
    getProgress(): number {
      const value = fromDouble(NO_PROGRESS);
      return toFloat32(value);
    }

    // Original: sub_4242f0 at 0x4242f0
    // Returns the 16-bit id; in the original the upper 16 bits of the return value are stale.
    /** Stores the issuing player's id (a word). */
    setIssuingPlayerId(playerId: number) {
      const id16 = playerId & 0xffff;
      this.issuingPlayerId = id16;
      return id16;
    }

    // Original: sub_426b11 at 0x426b11
    // The pointers are not cleared after the free (the original leaves them dangling).
    /** Frees the actor-id, target-id and param heap buffers (pointers left dangling). */
    freeArgLists() {
      let ptr: any = this.actorIds;
      if (ptr) {
        ptr = crtOperatorDelete(ptr);
      }
      ptr = this.targetIds;
      if (ptr) {
        ptr = crtOperatorDelete(ptr);
      }
      ptr = this.params;
      if (ptr) {
        // UNVERIFIED: the original returns operator delete's leftover value here (p - 4); the shim returns
        // undefined. No caller reads it.
        ptr = crtOperatorDelete(ptr);
      }
      return ptr;
    }

    // Original: sub_426b50 at 0x426b50
    // Returns the result of the last stream call.
    writeToStream(stream: CGameOutput) {
      let result;
      result = stream.writeInt32(this.issuingPlayerId & 0xffff);
      if (this.actorIds !== 0) {
        const count = this.actorCount;
        result = stream.writeInt16(count);
        let i = 0;
        if (count > i) {
          for (;;) {
            const id = this.actorIds[i] & 0xffff;
            result = stream.writeInt32(id);
            i = ((i + 1) << 16) >> 16;
            if (i >= count) {
              break;
            }
          }
        }
      } else {
        result = stream.writeInt32(0);
      }
      if (this.targetIds === 0) {
        result = stream.writeInt32(0);
      } else {
        const count = this.targetCount;
        result = stream.writeInt16(count);
        let i = 0;
        if (count > i) {
          for (;;) {
            const id = this.targetIds[i] & 0xffff;
            result = stream.writeInt32(id);
            i = ((i + 1) << 16) >> 16;
            if (i >= count) {
              break;
            }
          }
        }
      }
      if (this.params === 0) {
        result = stream.writeInt32(0);
        return result;
      }
      const count = this.paramCount;
      result = stream.writeInt16(count);
      let i = 0;
      if (count > i) {
        for (;;) {
          result = stream.writeInt32(this.params[i] | 0);
          i = ((i + 1) << 16) >> 16;
          if (i >= count) {
            break;
          }
        }
      }
      return result;
    }

    // Original: sub_426c60 at 0x426c60
    // The issuing player, the actors, the targets and the parameters; each list is a 16-bit count and that many
    // 32-bit numbers (actor and target ids keep their low words).
    // UNVERIFIED: a negative count makes the original request a huge size. Its operator new returns NULL on failure
    // instead of throwing, and the size wraps for counts -1/-2, so the result is either NULL or a small block; the
    // fill loop is skipped either way. `new Int16Array(negative)` throws RangeError here.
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
    // Checks that the issuing player is alive, every actor is alive and owned by that player, and every target is
    // alive. Returns 1 if valid, else 0.
    validateCommand() {
      const player = this.world.getObjectById(this.issuingPlayerId) as CPlayer | 0;
      if (!player) {
        return 0;
      }
      if (!player.isAlive()) {
        return 0;
      }
      if (this.actorIds !== 0) {
        let i = 0;
        const count = this.actorCount;
        if (count > i) {
          do {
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
            i = ((i + 1) << 16) >> 16;
          } while (i < count);
        }
      }
      if (this.targetIds === 0) {
        return 1;
      }
      let i = 0;
      const count = this.targetCount;
      if (count <= i) {
        return 1;
      }
      do {
        const target = this.world.getObjectById(this.targetIds[i]);
        if (!target) {
          return 0;
        }
        if (!target.isAlive()) {
          return 0;
        }
        i = ((i + 1) << 16) >> 16;
      } while (i < count);
      return 1;
    }

    // Original: sub_426ea0 at 0x426ea0
    // Returns the params buffer when one is allocated; otherwise only the low 16 bits (the param count) are
    // defined in the original, the upper half being stale.
    /** Sets list counts and allocates actor-id, target-id (int16) and param (int32) buffers. */
    allocArgLists(actorCount: number, targetCount: number, paramCount: number) {
      const numActors = (actorCount << 16) >> 16;
      const numTargets = (targetCount << 16) >> 16;
      this.actorCount = numActors;
      this.targetCount = numTargets;
      const numParams = (paramCount << 16) >> 16;
      this.paramCount = numParams;
      if (numActors > 0) {
        this.actorIds = new Int16Array(numActors);
      }
      if (numTargets > 0) {
        this.targetIds = new Int16Array(numTargets);
      }
      const paramLen = (paramCount << 16) >> 16;
      if (paramLen > 0) {
        const buf = new Int32Array(paramLen);
        this.params = buf;
        return buf;
      }
      return paramLen;
    }

    // Element access to the argument lists. A command only reads and writes the lists it has: its constructor
    // allocates them (allocArgLists) or readFromStream does.
    /** Actor id i. */
    actorId(i: number) {
      return (this.actorIds as Int16Array)[i];
    }

    /** Target id i. */
    targetId(i: number) {
      return (this.targetIds as Int16Array)[i];
    }

    /** Parameter i. */
    param(i: number) {
      return (this.params as Int32Array)[i];
    }

    // The setters store as the list's element type (int16 ids, int32 params).
    setActorId(i: number, id: number) {
      (this.actorIds as Int16Array)[i] = id;
    }

    setTargetId(i: number, id: number) {
      (this.targetIds as Int16Array)[i] = id;
    }

    setParam(i: number, value: number) {
      (this.params as Int32Array)[i] = value;
    }

    // Original: sub_426f10 at 0x426f10
    /** Looks up the issuing player object in the world by stored player id. */
    getIssuingPlayer() {
      return this.world.getObjectById(this.issuingPlayerId) as CPlayer | 0;
    }

    // Original: sub_426f24 at 0x426f24
    /** Removes the command from world table/scheduler, then finishes it. */
    // Returns any: subclasses return other values (the original returns whatever the last call left).
    cancelCommand(): any {
      this.world.unregisterObject(this);
      return this.finishCommand();
    }

    // Original: sub_426f40 at 0x426f40
    /** Completes the command: queues it on the world's delete queue (the unit orders also clear the actor's command). */
    // Returns any: subclasses return other values (the original returns whatever the last call left).
    finishCommand(): any {
      return this.world.addToCategoryList(this, WORLD_LIST.DELETE_QUEUE);
    }

    // Original: sub_426a90 at 0x426a90
    /** Constructor (CCommand). */
    initCommand(world: CWorld | 0): this {
      this.initFactoryObject();
      setClass(this, CCommand);
      this.world = world as CWorld;                   // 0 only until setWorld (see above)
      if (world && world.getLocalPlayer()) {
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

}

