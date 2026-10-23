// Order for a cop to walk to a destination (base CMovementCommand); adds no fields of its own.
// Original: vtable 0x480b1c, size 0x5c.
// <imports>
import { CMovementCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x480b1c
export class CCopMoveCommand extends CMovementCommand {
    // Original: sub_423ee0 at 0x423ee0
    // Execute.
    onTimerEvent(eventCode: any) {
      if (((eventCode << 16) >> 16) === 1) {
        // replace the actor's current command
        if (this.actor.getCurrentCommand()) {
          const cmd = this.actor.getCurrentCommand();
          // cancelCommand is an empty method in the original command classes
          cmd.cancelCommand();
        }
        // assign this command
        this.actor.setCurrentCommand(this);
      }
      if (this.destination.isAlive()) {
        return super.onTimerEvent(eventCode);
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_423f50 at 0x423f50
    finishCommand() {
      this.world.addToCategoryList(this, 0xf);
      return this.actor.setCurrentCommand(0);
    }

    // Original: sub_424270 at 0x424270
    getFactoryId() {
      return 0x1c;
    }

    // Original: sub_424290 at 0x424290
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CCopMoveCommand);
        setClass(this, CMovementCommand);              // CMovementCommand, inlined
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_423eb0 at 0x423eb0
    /** Constructor (CCopMoveCommand). */
    initCopMoveCommand(world: any, dest: any, actor: any): any {
      this.initMovementCommand(world);                 // CMovementCommand ctor
      setClass(this, CCopMoveCommand);
      this.actor = actor;
      this.destination = dest;
      return this;
    }
}
