// CUnitOrderCommand — vtable 0x483a60, base CMovementCommand 0x480bac, size 0x60, factory id 0x17
// (ControlsCommands.md §3.4 / §3.1.1). Own field: +0x5c int32 = mode (copied from +0x1c[0] in Execute(1)).
// Heap buffers (sub_4284b0): +0x14 int16[1] = actor id, +0x18 int16[1] = target id, +0x1c int32[1] = mode.
// <imports>
import { ugt } from "../runtime/mem.js";
import { CCommand, CMovementCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CPtr, CWorld } from "./classes.ts";

// vtable 0x483a60
export class CUnitOrderCommand extends CMovementCommand {
    // Original: sub_428500 at 0x428500
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x428598 / 0x4286d2 / 0x4286e9).
    // Jump table 0x483808 (reko Capone_CRT_XIA_0000.asm l.4212-4213): 0x42864d, 0x428630, 0x42864d, 0x428669, 0x428686.
    onTimerEvent(eventCode: number) {
      if (((eventCode << 16) >> 16) === 1) {
        // int16 element, argument-widening read
        this.actor = this.world.getObjectById(this.actorIds[0]);
        this.destination = this.world.getObjectById(this.targetIds[0]);
        this.actionMode = this.params[0] | 0;
        if (!this.actor) {
          return 1;
        }
        if (!this.destination) {
          return 1;
        }
        if (this.world.isCommandRelayEnabled() === 0) {
          const ebx = this.actor.getHostObject();
          if (ebx) {
            if (ebx.getKind() === 0xc) {
              return 1;
            }
            if (ebx.getKind() === 5) {
              return 1;
            }
          }
        }
        if (this.actor.getCurrentCommand()) {
          let ebx = this.actor.getCurrentCommand();
          if ((ebx.getFactoryId() & 0xff) === 0x22) {
            if ((this.getFactoryId() & 0xff) === 0x22) {
              if (ebx.getTargetObject() === this.destination) {
                const attempts = ebx.getAttemptCount();
                this.setAttemptCount(attempts);
              }
            }
          }
          ebx = this.actor.getCurrentCommand();
          ebx.cancelCommand();
          this.resumeStepPending = 1;
        }
        this.actor.setCurrentCommand(this);
        const mode = this.actionMode;
        if (!ugt(mode, 4)) {
          switch (mode) {
            case 1:                           // table[1] = 0x428630
              this.actor.setOrderTarget(this.destination);
              this.actor.setOrderMode(1);
              break;
            case 0:                           // table[0] = 0x42864d
            case 2:                           // table[2] = 0x42864d
              this.actor.setOrderTarget(0);
              this.actor.setOrderMode(1);
              break;
            case 3:                           // table[3] = 0x428669
              this.actor.setOrderTarget(this.destination);
              this.actor.setOrderMode(2);
              break;
            case 4:                           // table[4] = 0x428686
              this.actor.setOrderTarget(this.destination);
              this.actor.setOrderMode(4);
              break;                          // falls through to 0x4286a5
          }
        }
      }
      const target = this.destination;
      if (target) {
        if (target.isAlive()) {
          if (this.actor.isAlive()) {
            return super.onTimerEvent(eventCode);
          }
        }
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_4286f0 at 0x4286f0
    // vtable slot +0x88; fastcall (ecx = this), plain ret (0x428710).
    finishCommand() {
      this.world.addToCategoryList(this, 0xf);
      return this.actor.setCurrentCommand(0);
    }

    // Original: sub_428711 at 0x428711
    // vtable slot +0x60; fastcall (ecx = this), plain ret (0x428751).
    onBeforeIssue() {
      // int16 element, argument-widening read
      const actor = this.world.getObjectById(this.actorIds[0]);
      if (!actor) {
        return actor;
      }
      const owner = actor.getOwner();
      const localPlayer = this.world.getLocalPlayer();
      if (owner !== localPlayer) {
        return owner;
      }
      return actor.playEventSound(2);
    }

    // Original: sub_4298e0 at 0x4298e0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x17;
    }

    // Original: sub_4298f0 at 0x4298f0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429920).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);               // CMovementCommand dtor inlined
        this.destructCommand();                      // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_429930 at 0x429930
    // vtable slot +0x90; fastcall (ecx = this), plain ret (0x429940). Returns +0x5c (mode).
    /** Returns the action mode (+0x5c) copied from the param list at execute. */
    getActionMode() {
      return this.actionMode;
    }

    // Original: sub_4298b0 at 0x4298b0
    // __thiscall (ecx = this, a CMovementCommand-derived object; moveStartTime (+0x54) is a CPtr), ret 4: s0 = out CPtr.
    // *out = this->moveStartTime (+0x54); returns out.
    /** Copies the command's timestamp CPtr (+0x54) into outTime and returns it. */
    getTimestamp(outTime: CPtr) {
        const time = this.moveStartTime.value;              // CPtr dword
        outTime.value = time >>> 0;
        return outTime;
    }

    // Original: sub_4284b0 at 0x4284b0
    // ctor: thiscall (this, world, target, actor, mode), ret 0x10 (0x4284fb).
    /** Constructor (CUnitOrderCommand). */
    initUnitOrderCommand(world: CWorld, target: any, actor: any, mode: number): any {
      this.initMovementCommand(world);                  // CMovementCommand ctor, ret 4
      setClass(this, CUnitOrderCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 1, 1);               // AllocBuffers n14=1, n18=1, n1c=1
      // id, returns ax
      const actorId = actor.getObjectId();
      this.actorIds[0] = (actorId << 16) >> 16;
      const targetId = target.getObjectId();
      this.targetIds[0] = (targetId << 16) >> 16;
      this.params[0] = mode | 0;
      return this;
    }

    // Original: sub_429ae0 at 0x429ae0
    // factory default ctor (fastcall, ecx = this), plain ret (0x429af7).
    /** Default constructor (CUnitOrderCommand). */
    initUnitOrderCommandDefault(): any {
      this.initMovementCommandDefault();                        // CMovementCommand default ctor
      setClass(this, CUnitOrderCommand);
      return this;
    }
}

