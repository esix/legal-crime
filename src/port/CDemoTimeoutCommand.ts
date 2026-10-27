// Command that ends the demo for a player: announces the loss and removes the player from the game.
// Extends CCommand, no fields of its own; the target player's id is targetIds[0]. Factory id 0x2a.
// Original: vtable 0x483f74, size 0x28.
// <imports>
import { G } from "../runtime/globals.ts";
import { postGameMessage } from "./app.js";
import { CCommand, setClass } from "./classes.ts";
import { format } from "./crt.js";
// </imports>

// Message position "none".
const NO_MESSAGE_POS = 0xffffffff;

// vtable 0x483f74
export class CDemoTimeoutCommand extends CCommand {
    [key: string]: any;   // fields are not declared yet
    declare world: any;   // untyped here until then
    // Original: sub_429658 at 0x429658
    // Execute. The event code is not used.
    onTimerEvent(eventCode: any) {
      const loser = this.world.getObjectById(this.targetId(0));
      if (loser) {
        const msgPos = NO_MESSAGE_POS;
        this.world.invokeNotifyCallback(loser, 0x1000);
        if (this.world.getLocalPlayer() === loser) {
          postGameMessage(2, msgPos, G.stringTable.getString(0x19, 5));
          postGameMessage(2, msgPos, G.stringTable.getString(0x19, 6));
          postGameMessage(2, msgPos, G.stringTable.getString(0x19, 7));
        } else {
          const name1 = loser.getName();
          const fmt1 = G.stringTable.getString(0x19, 8);
          // UNVERIFIED: the original's unbounded sprintf can overflow its 0x100-byte stack buffer here.
          let message = "";
          message = format(fmt1, name1);
          postGameMessage(5, msgPos, message);
          const name2 = loser.getName();
          const fmt2 = G.stringTable.getString(0x19, 9);
          // same buffer
          // UNVERIFIED: the original's unbounded sprintf can overflow its 0x100-byte stack buffer here.
          message = format(fmt2, name2);
          postGameMessage(5, msgPos, message);
        }
        this.world.removePlayerAndCheckVictory(loser);
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_429c00 at 0x429c00
    getFactoryId() {
      return 0x2a;
    }

    // Original: sub_429620 at 0x429620
    /** Constructor (CDemoTimeoutCommand). */
    initDemoTimeoutCommand(world: any, targetObj: any): any {
      this.initCommand(world);
      setClass(this, CDemoTimeoutCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 0);              // one target id
      const targetId = targetObj.getObjectId();
      this.setTargetId(0, targetId);
      return this;
    }

    // Original: sub_4304b0 at 0x4304b0
    // Default constructor used by the command factory.
    /** Default constructor (CDemoTimeoutCommand). */
    initDemoTimeoutCommandDefault(): any {
      this.initCommand(0);                    // no world
      setClass(this, CDemoTimeoutCommand);
      return this;
    }
}

