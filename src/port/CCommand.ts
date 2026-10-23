// Abstract base of the player commands: issued by a player, written to and read from the network stream, then
// executed by the world. Extends CFactoryObject. Holds the issuing player id and three heap lists sized by
// allocArgLists: actor ids and target ids (Int16Array) and params (Int32Array).
// Original: vtable 0x483830, size 0x28.
// <imports>
import { localRef, ref, setLo16 } from "../runtime/mem.js";
import { fromDouble, toFloat32 } from "../runtime/x87.js";
import { CFactoryObject, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// Progress reported by commands without a duration (float32).
const NO_PROGRESS = -1;

// vtable 0x483830
export class CCommand extends CFactoryObject {
    // Original: sub_424280 at 0x424280
    executesImmediately() {
      return 0;
    }

    // Original: sub_4242d0 at 0x4242d0
    // Returns the out-param it was given.
    /** Writes elapsed fraction (now-start)/(end-start) to out float; base writes -1.0. */
    getProgress(outProgress: any) {
      const st0 = fromDouble(NO_PROGRESS);
      outProgress.set(toFloat32(st0));
      return outProgress;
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
      let ptr = this.actorIds;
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
    writeToStream(stream: any) {
      let result;
      result = stream.writeInt32(this.issuingPlayerId & 0xffff);
      if (this.actorIds !== 0) {
        const count = this.actorCount;
        result = stream.writeInt16(count);
        let i = 0;
        if (count > i) {
          // buffer pointer re-read every iteration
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
    readFromStream(stream: any) {
      let rv;
      let idx;
      const playerIdRef = localRef(0);              // int32 (uninitialised in the original until the stream writes it)
      const countRef = localRef(0);             // int16
      const actorIdRef = localRef(0);              // int32
      const targetIdRef = localRef(0);              // int32
      rv = stream.readInt32(playerIdRef);
      this.issuingPlayerId = playerIdRef.get() & 0xffff;
      rv = stream.readInt16(countRef);
      this.actorCount = (countRef.get() << 16) >> 16;
      if (((countRef.get() << 16) >> 16) !== 0) {
        // UNVERIFIED: a negative count makes the original request a huge size. Its operator new returns NULL on
        // failure instead of throwing, and the size wraps for counts -1/-2, so the result is either NULL or a
        // small block; the fill loop is skipped either way. `new Int16Array(negative)` throws RangeError here.
        rv = new Int16Array((countRef.get() << 16) >> 16);
        this.actorIds = rv;
        idx = 0;
        if (((countRef.get() << 16) >> 16) > idx) {
          // buffer pointer re-read every iteration
          do {
            rv = stream.readInt32(actorIdRef);
            const id = (actorIdRef.get() << 16) >> 16;
            rv = this.actorIds;
            rv[idx] = id;
            idx = ((idx + 1) << 16) >> 16;
          } while (idx < ((countRef.get() << 16) >> 16));
        }
      }
      rv = stream.readInt16(countRef);
      this.targetCount = (countRef.get() << 16) >> 16;
      if (((countRef.get() << 16) >> 16) !== 0) {
        // UNVERIFIED: negative count, as above.
        rv = new Int16Array((countRef.get() << 16) >> 16);
        this.targetIds = rv;
        idx = 0;
        if (((countRef.get() << 16) >> 16) > idx) {
          do {
            rv = stream.readInt32(targetIdRef);
            const id = (targetIdRef.get() << 16) >> 16;
            rv = this.targetIds;
            rv[idx] = id;
            idx = ((idx + 1) << 16) >> 16;
          } while (idx < ((countRef.get() << 16) >> 16));
        }
      }
      rv = stream.readInt16(countRef);
      const numParams = (countRef.get() << 16) >> 16;
      this.paramCount = numParams;
      if (numParams === 0) {
        // the original sets only the low 16 bits of the return value
        return setLo16(rv, numParams);
      }
      // UNVERIFIED: negative count, as above (`new Int32Array(negative)` throws RangeError).
      rv = new Int32Array(numParams);
      this.params = rv;
      idx = 0;
      if (((countRef.get() << 16) >> 16) > idx) {
        do {
          // out-param: element i of params
          rv = stream.readInt32(ref(this.params, idx));
          idx = ((idx + 1) << 16) >> 16;
        } while (idx < ((countRef.get() << 16) >> 16));
      }
      return rv;
    }

    // Original: sub_426da4 at 0x426da4
    // Checks that the issuing player is alive, every actor is alive and owned by that player, and every target is
    // alive. Returns 1 if valid, else 0.
    validateCommand() {
      const player = this.world.getObjectById(this.issuingPlayerId);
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
          // both re-read per iteration
          do {
            const obj = this.world.getObjectById(this.actorIds[i]);
            if (!obj) {
              return 0;
            }
            if (!obj.isAlive()) {
              return 0;
            }
            if (obj.getOwner() !== player) {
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
        const obj = this.world.getObjectById(this.targetIds[i]);
        if (!obj) {
          return 0;
        }
        if (!obj.isAlive()) {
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

    // Original: sub_426f10 at 0x426f10
    /** Looks up the issuing player object in the world by stored player id. */
    getIssuingPlayer() {
      return this.world.getObjectById(this.issuingPlayerId);
    }

    // Original: sub_426f24 at 0x426f24
    /** Removes the command from world table/scheduler, then finishes it. */
    cancelCommand() {
      this.world.unregisterObject(this);
      return this.finishCommand();
    }

    // Original: sub_426f40 at 0x426f40
    /** Completes the command: queues it on world delete list, clears actor's current command. */
    finishCommand() {
      return this.world.addToCategoryList(this, 0xf);
    }

    // Original: sub_429780 at 0x429780
    /** Deleting destructor: runs command dtor, frees memory when flags bit 0 set. */
    destroyCommand(flags: any) {
      if (this) {
        this.destructCommand();
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_426a90 at 0x426a90
    /** Constructor (CCommand). */
    initCommand(world: any): any {
      this.initFactoryObject();                       // base constructor
      setClass(this, CCommand);
      this.world = world;
      if (world && world.getLocalPlayer()) {
        const localPlayer = this.world.getLocalPlayer();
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

    // Original: sub_426af5 at 0x426af5
    // Returns freeArgLists' result.
    /** Destructor (CCommand); does not free the object. */
    destructCommand(): any {
      setClass(this, CCommand);
      this.issuingPlayerId = 0;
      return CCommand.prototype.freeArgLists.call(this);
    }

}

