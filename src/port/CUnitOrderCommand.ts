// Player order sending a unit to a target object, in one of several action modes; extends CMovementCommand.
// Factory id 0x17. actorIds[0], targetIds[0] and params[0] hold the actor id, target id and mode; on the first
// Execute the mode is copied into actionMode.
// Original: vtable 0x483a60, size 0x60.
// <imports>
import { ugt } from "../runtime/mem.js";
import { CCommand, CMovementCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CPtr, CWorld } from "./classes.ts";

// vtable 0x483a60
export class CUnitOrderCommand extends CMovementCommand {
    // Original: sub_428500 at 0x428500
    // Execute. Event 1 resolves the ids, replaces the actor's current command with this one and sets its
    // order target and mode; then the movement runs until the target or actor dies.
    onTimerEvent(eventCode: number) {
      if (((eventCode << 16) >> 16) === 1) {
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
            case 1:
              this.actor.setOrderTarget(this.destination);
              this.actor.setOrderMode(1);
              break;
            case 0:
            case 2:
              this.actor.setOrderTarget(0);
              this.actor.setOrderMode(1);
              break;
            case 3:
              this.actor.setOrderTarget(this.destination);
              this.actor.setOrderMode(2);
              break;
            case 4:
              this.actor.setOrderTarget(this.destination);
              this.actor.setOrderMode(4);
              break;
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
    finishCommand() {
      this.world.addToCategoryList(this, 0xf);
      return this.actor.setCurrentCommand(0);
    }

    // Original: sub_428711 at 0x428711
    // Plays the actor's sound event 2 when the actor belongs to the local player.
    onBeforeIssue() {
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
    getFactoryId() {
      return 0x17;
    }

    // Original: sub_4298f0 at 0x4298f0
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);               // CMovementCommand dtor inlined
        this.destructCommand();
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_429930 at 0x429930
    /** Returns the action mode copied from the param list at execute. */
    getActionMode() {
      return this.actionMode;
    }

    // Original: sub_4298b0 at 0x4298b0
    /** Copies the command's timestamp CPtr (moveStartTime) into outTime and returns it. */
    getTimestamp(outTime: CPtr) {
        const time = this.moveStartTime.value;
        outTime.value = time >>> 0;
        return outTime;
    }

    // Original: sub_4284b0 at 0x4284b0
    /** Constructor (CUnitOrderCommand). */
    initUnitOrderCommand(world: CWorld, target: any, actor: any, mode: number): any {
      this.initMovementCommand(world);
      setClass(this, CUnitOrderCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 1, 1);               // 1 actor, 1 target, 1 param
      const actorId = actor.getObjectId();
      this.actorIds[0] = (actorId << 16) >> 16;
      const targetId = target.getObjectId();
      this.targetIds[0] = (targetId << 16) >> 16;
      this.params[0] = mode | 0;
      return this;
    }

    // Original: sub_429ae0 at 0x429ae0
    // Default constructor used by the command factory.
    /** Default constructor (CUnitOrderCommand). */
    initUnitOrderCommandDefault(): any {
      this.initMovementCommandDefault();
      setClass(this, CUnitOrderCommand);
      return this;
    }
}

