// Order for a cop to walk to a destination (base CMovementCommand); adds no fields of its own.
// Original: vtable 0x480b1c, size 0x5c.
// <imports>
import { CMovementCommand, FACTORY_EVENT, setClass } from "./classes.ts";
import { FACTORY_ID, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CCop, CMapObject, CWorld } from "./classes.ts";

// vtable 0x480b1c
export class CCopMoveCommand extends CMovementCommand {
    declare actor: CCop;                    // set by the constructor, never cleared
    declare destination: CMapObject;        // set by the constructor, never changed
    // Original: sub_423ee0 at 0x423ee0
    // Execute.
    onTimerEvent(eventCode: number) {
      if (((eventCode << 16) >> 16) === FACTORY_EVENT.EXECUTE) {
        // replace the actor's current command
        if (this.actor.getCurrentCommand()) {
          const cmd = this.actor.getCurrentCommand() as CCopMoveCommand;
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
      this.world.addToCategoryList(this, WORLD_LIST.DELETE_QUEUE);
      return this.actor.setCurrentCommand(0);
    }

    // Original: sub_424270 at 0x424270
    getFactoryId() {
      return FACTORY_ID.COP_MOVE;
    }

    // Original: sub_423eb0 at 0x423eb0
    /** Constructor (CCopMoveCommand). */
    initCopMoveCommand(world: CWorld, dest: CMapObject, actor: CCop): this {
      this.initMovementCommand(world);                 // CMovementCommand ctor
      setClass(this, CCopMoveCommand);
      this.actor = actor;
      this.destination = dest;
      return this;
    }
}
