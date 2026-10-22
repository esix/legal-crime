// CCommand — vtable 0x483830, base CFactoryObject 0x475f30, abstract, fields +0x10..+0x27
// (ControlsCommands.md §3, §3.1, §3.1.1). Plus a few CCommandEx_480b1c / CCommandEx slots that sit
// next to it in the image (sub_424280, sub_4242d0, sub_4242f0).
// +0x10 u16 issuing player id; +0x14 / +0x18 heap int16 lists (counts +0x20 / +0x22);
// +0x1c heap int32 list (count +0x24). The heap lists are raw `operator new` buffers:
// Int16Array / Int32Array, accessed only at that width.
// <imports>
import { ro_f32 } from "../runtime/image.js";
import { localRef, ref, setLo16 } from "../runtime/mem.js";
import { fromDouble, toFloat32 } from "../runtime/x87.js";
import { CFactoryObject, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483830
export class CCommand extends CFactoryObject {
    // Original: sub_424280 at 0x424280
    // vtable slot +0x64; no inputs; plain `ret` (0x424286). ecx param per §7a Q1 (vtable slot; unused).
    executesImmediately(): any {
      return 0;
    }

    // Original: sub_4242d0 at 0x4242d0
    // vtable slot +0x80; stdcall-like (float* out), `ret 4` (0x4242df). ecx param per §7a Q1 (unused).
    // arg2 is a float out-param ref; the original returns that same pointer.
    /** Writes elapsed fraction (now-start)/(end-start) to out float; base writes -1.0. */
    getProgress(outProgress: any): any {
      const st0 = fromDouble(ro_f32(0x480854)); // read-only float32 -1.0, _globals.md
      outProgress.set(toFloat32(st0));
      return outProgress;
    }

    // Original: sub_4242f0 at 0x4242f0
    // vtable slot +0x84 (SetPlayerId); thiscall (this, int16 id), `ret 4` (0x424305).
    // Returns ax only (the word argument); the upper 16 bits of eax are the caller's stale eax
    // (0x4242f3 `push eax` does not change it) — a caller that uses them needs an UNVERIFIED note there.
    /** Stores the issuing player's id (word at +0x10). */
    setIssuingPlayerId(playerId: any): any {
      const id16 = playerId & 0xffff;
      this.issuingPlayerId = id16;
      return id16;                              // ax-only result
    }

    // Original: sub_426b11 at 0x426b11
    // vtable slot +0x70 (FreeBuffers); fastcall (ecx = this), plain `ret` (0x426b49).
    // The pointers are not cleared after the free (ControlsCommands.md Q9: they stay dangling).
    /** Frees the actor-id, target-id and param heap buffers (pointers left dangling). */
    freeArgLists(): any {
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
        // 0x426b3e..0x426b44. UNVERIFIED: the original eax here is operator delete's leftover (p - 4,
        // crt.js sub_46af0c note); the shim returns undefined. No caller of this path reads it
        // (sub_426af5's callers overwrite eax with `mov eax, ebx`).
        ptr = crtOperatorDelete(ptr);
      }
      return ptr;
    }

    // Original: sub_426b50 at 0x426b50
    // vtable slot +0x4c (Write); thiscall (this, CGameOutput* stream), `ret 4` (0x426be3).
    // Stream slots (ControlsCommands.md "Stream interfaces"): +0x0c int16 writer, +0x10 int32 writer.
    // eax at return is the result of the last stream call.
    writeToStream(stream: any): any {
      let result: any;
      result = stream.writeInt32(this.issuingPlayerId & 0xffff);
      if (this.actorIds !== 0) {
        const count = this.actorCount;
        // stream +0x0c reads only the low word: `movsx word` 0x405457
        result = stream.writeInt16(count);
        let i: any = 0;
        if (count > i) {
          // buffer pointer re-read every iteration
          for (;;) {
            const id = this.actorIds[(i << 16) >> 16] & 0xffff;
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
        let i: any = 0;
        if (count > i) {
          for (;;) {
            const id = this.targetIds[(i << 16) >> 16] & 0xffff;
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
      let i: any = 0;
      if (count > i) {
        for (;;) {
          result = stream.writeInt32(this.params[(i << 16) >> 16] | 0);
          i = ((i + 1) << 16) >> 16;
          if (i >= count) {
            break;
          }
        }
      }
      return result;
    }

    // Original: sub_426c60 at 0x426c60
    // vtable slot +0x48 (Read); thiscall (this, CGameInput* stream), `ret 4` (0x426da1).
    // Stream slots (ControlsCommands.md "Stream interfaces"): +0x10 int16* out, +0x14 int32* out.
    readFromStream(stream: any): any {
      let rv: any;
      let idx: any;
      const playerIdRef = localRef(0);              // [ebp-0xc] int32 local (stack garbage until written by the callee)
      const countRef = localRef(0);             // [ebp-0x10] int16 local (count)
      const actorIdRef = localRef(0);              // [ebp-0x8] int32 local
      const targetIdRef = localRef(0);              // [ebp-0x4] int32 local
      rv = stream.readInt32(playerIdRef);
      this.issuingPlayerId = playerIdRef.get() & 0xffff;
      rv = stream.readInt16(countRef);
      this.actorCount = (countRef.get() << 16) >> 16;
      if (((countRef.get() << 16) >> 16) !== 0) {
        // mov [ecx+0x14], eax. operator new(n*2) @0x426ca9: raw buffer, int16 elements only.
        // UNVERIFIED: a negative count makes the original request a huge size. operator new returns NULL on
        // failure, never throws (crt-library.md §3.4 / sub_46de14), but malloc's `size + 4` (0x46b42e) wraps for
        // counts -1/-2, so the result is either NULL or a small block; the fill loop is skipped either way
        // (jle 0x426cbd). `new Int16Array(negative)` throws RangeError here instead.
        rv = new Int16Array((countRef.get() << 16) >> 16);
        this.actorIds = rv;
        idx = 0;
        if (((countRef.get() << 16) >> 16) > idx) {
          // buffer pointer re-read every iteration
          do {
            rv = stream.readInt32(actorIdRef);
            const id = (actorIdRef.get() << 16) >> 16;
            rv = this.actorIds;
            rv[(idx << 16) >> 16] = id;
            idx = ((idx + 1) << 16) >> 16;
          } while (idx < ((countRef.get() << 16) >> 16));
        }
      }
      rv = stream.readInt16(countRef);
      this.targetCount = (countRef.get() << 16) >> 16;
      if (((countRef.get() << 16) >> 16) !== 0) {
        // mov [ecx+0x18], eax.
        // operator new(n*2) @0x426d08: raw buffer, int16 elements only.
        // UNVERIFIED: negative count, as above.
        rv = new Int16Array((countRef.get() << 16) >> 16);
        this.targetIds = rv;
        idx = 0;
        if (((countRef.get() << 16) >> 16) > idx) {
          do {
            rv = stream.readInt32(targetIdRef);
            const id = (targetIdRef.get() << 16) >> 16;
            rv = this.targetIds;
            rv[(idx << 16) >> 16] = id;
            idx = ((idx + 1) << 16) >> 16;
          } while (idx < ((countRef.get() << 16) >> 16));
        }
      }
      rv = stream.readInt16(countRef);
      const numParams = (countRef.get() << 16) >> 16;
      this.paramCount = numParams;
      if (numParams === 0) {
        // 0x426d4e writes only ax
        return setLo16(rv, numParams);
      }
      // mov [ecx+0x1c], eax.
      // operator new(n*4) @0x426d68: raw buffer, int32 elements only.
      // UNVERIFIED: negative count, as above (`new Int32Array(negative)` throws RangeError).
      rv = new Int32Array(numParams);
      this.params = rv;
      idx = 0;
      if (((countRef.get() << 16) >> 16) > idx) {
        do {
          // &buf[i], scalar out-param §4
          rv = stream.readInt32(ref(this.params, (idx << 16) >> 16));
          idx = ((idx + 1) << 16) >> 16;
        } while (idx < ((countRef.get() << 16) >> 16));
      }
      return rv;
    }

    // Original: sub_426da4 at 0x426da4
    // vtable slot +0x5c (Validate); fastcall (ecx = this), plain `ret` (0x426e85 / 0x426e98).
    validateCommand(): any {
      // push dword [this+0x10] (argument-widening read; world vt+4 = sub_43ab22 reads
      // `word [ebp+8]`, ControlsCommands.md §3.1 overlaps); ecx = [this+8] (world); call [vt+0x4]
      const player = this.world.getObjectById(this.issuingPlayerId);
      if (!player) {
        return 0;
      }
      if (!player.isAlive()) {
        return 0;
      }
      if (this.actorIds !== 0) {
        let i: any = 0;
        const count = this.actorCount;
        if (count > i) {
          // both re-read per iteration
          do {
            // (argument-widening read of the int16 element; sub_43ab22 reads only the low word)
            const obj = this.world.getObjectById(this.actorIds[(i << 16) >> 16]);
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
      let i: any = 0;
      const count = this.targetCount;
      if (count <= i) {
        return 1;
      }
      do {
        const obj = this.world.getObjectById(this.targetIds[(i << 16) >> 16]);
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
    // vtable slot +0x6c (AllocBuffers); thiscall (this, int16 n14, int16 n18, int16 n1c), `ret 0xc` (0x426f0b).
    // Returns ax-only per _abi.json: when the +0x1c buffer is allocated eax is that buffer pointer
    // (0x426efc..0x426f01); otherwise only ax = (int16)arg4 is defined (0x426eec), the upper half being the
    // previous eax (a buffer pointer or the caller's eax). Callers that use the result need an UNVERIFIED note.
    /** Sets list counts and allocates actor-id, target-id (int16) and param (int32) buffers. */
    allocArgLists(actorCount: any, targetCount: any, paramCount: any): any {
      const numActors = (actorCount << 16) >> 16;
      const numTargets = (targetCount << 16) >> 16;
      this.actorCount = numActors;
      this.targetCount = numTargets;
      const numParams = (paramCount << 16) >> 16;
      this.paramCount = numParams;
      if (numActors > 0) {
        this.actorIds = new Int16Array(numActors);  // operator new(n*2) @0x426ecb: raw buffer, int16 elements only
      }
      if (numTargets > 0) {
        this.targetIds = new Int16Array(numTargets);  // operator new(n*2) @0x426ee1: raw buffer, int16 elements only
      }
      const paramLen = (paramCount << 16) >> 16;
      if (paramLen > 0) {
        const buf = new Int32Array(paramLen);       // operator new(n*4) @0x426efc: raw buffer, int32 elements only
        this.params = buf;
        return buf;
      }
      return paramLen;                              // ax-only result
    }

    // Original: sub_426f10 at 0x426f10
    // vtable slot +0x78 (GetPlayer); fastcall (ecx = this), plain `ret` (0x426f23).
    /** Looks up the issuing player object in the world by stored player id. */
    getIssuingPlayer(): any {
      // push dword [ebx+0x10] (argument-widening read; world vt+4 = sub_43ab22 reads
      // `word [ebp+8]`); ecx = [ebx+8] (world); call [vt+0x4]; eax = its result
      return this.world.getObjectById(this.issuingPlayerId);
    }

    // Original: sub_426f24 at 0x426f24
    // vtable slot +0x7c; fastcall (ecx = this), plain `ret` (0x426f3f).
    /** Removes the command from world table/scheduler, then finishes it. */
    cancelCommand(): any {
      this.world.unregisterObject(this);
      return this.finishCommand();
    }

    // Original: sub_426f40 at 0x426f40
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x426f5a).
    /** Completes the command: queues it on world delete list, clears actor's current command. */
    finishCommand(): any {
      return this.world.addToCategoryList(this, 0xf);
    }

    // Original: sub_429780 at 0x429780
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), `ret 4` (0x4297a4).
    /** Deleting destructor: runs command dtor, frees memory when flags bit 0 set. */
    destroyCommand(flags: any): any {
      if (this) {
        this.destructCommand();                     // CCommand dtor
        if (flags & 0x1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_426a90 at 0x426a90
    // ctor: thiscall (this, world), `ret 4` (0x426af2).
    /** Constructor (CCommand). */
    initCommand(world: any): any {
      this.initFactoryObject();                       // CFactoryObject ctor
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
    // dtor: fastcall (ecx = this), plain `ret` (0x426b10). eax = sub_426b11's result.
    /** Destructor (CCommand); does not free the object. */
    destructCommand(): any {
      setClass(this, CCommand);
      this.issuingPlayerId = 0;
      return CCommand.prototype.freeArgLists.call(this);
    }







}

