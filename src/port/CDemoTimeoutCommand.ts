// Command that ends the demo for a player: announces the loss and removes the player from the game.
// Extends CCommand, no fields of its own; the target player's id is targetIds[0]. Factory id 0x2a.
// Original: vtable 0x483f74, size 0x28.
// <imports>
import { G } from "../runtime/globals.ts";
import { postGameMessage } from "./app.ts";
import { CCommand, setClass } from "./classes.ts";
import { format } from "./crt.ts";
import { FACTORY_ID, MESSAGE_KIND, NOTIFY } from "./ids.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CPlayer, CWorld } from "./classes.ts";
// </imports>

// Message position "none" (written 0xffffffff here; the other copies spell it -1, which postGameMessage stores as
// given). TODO(r13): move to app.ts next to postGameMessage (P1's NO_MESSAGE_POS).
const NO_MESSAGE_POS = 0xffffffff;

// vtable 0x483f74
export class CDemoTimeoutCommand extends CCommand {
    // Original: sub_429658 at 0x429658
    // Execute. The event code is not used.
    onTimerEvent(eventCode: number) {
      const loser = this.world.getObjectById(this.targetId(0)) as CPlayer | 0;
      if (loser) {
        const msgPos = NO_MESSAGE_POS;
        this.world.invokeNotifyCallback(loser, NOTIFY.PLAYER_ELIMINATED);
        if (this.world.getLocalPlayer() === loser) {
          postGameMessage(MESSAGE_KIND.DEFEAT, msgPos, G.stringTable.getString(TEXT_GROUP.COMMANDS, 5));   // "Game over. Your demo time ..."
          postGameMessage(MESSAGE_KIND.DEFEAT, msgPos, G.stringTable.getString(TEXT_GROUP.COMMANDS, 6));   // "Register Legal Crime ..."
          postGameMessage(MESSAGE_KIND.DEFEAT, msgPos, G.stringTable.getString(TEXT_GROUP.COMMANDS, 7));   // "More details at ..."
        } else {
          const name1 = loser.getName();
          const fmt1 = G.stringTable.getString(TEXT_GROUP.COMMANDS, 8);   // "%s's demo limit is up !"
          // UNVERIFIED: the original's unbounded sprintf can overflow its 0x100-byte stack buffer here.
          let message = format(fmt1, name1);
          postGameMessage(MESSAGE_KIND.ELIMINATED, msgPos, message);
          const name2 = loser.getName();
          const fmt2 = G.stringTable.getString(TEXT_GROUP.COMMANDS, 9);   // "%s has been eliminated."
          // same buffer
          // UNVERIFIED: the original's unbounded sprintf can overflow its 0x100-byte stack buffer here.
          message = format(fmt2, name2);
          postGameMessage(MESSAGE_KIND.ELIMINATED, msgPos, message);
        }
        this.world.removePlayerAndCheckVictory(loser);
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_429c00 at 0x429c00
    getFactoryId() {
      return FACTORY_ID.DEMO_TIMEOUT;
    }

    // Original: sub_429620 at 0x429620
    /** Constructor (CDemoTimeoutCommand). */
    initDemoTimeoutCommand(world: CWorld, targetObj: CPlayer): this {
      this.initCommand(world);
      setClass(this, CDemoTimeoutCommand);
      this.allocArgLists(0, 1, 0);              // one target id
      const targetId = targetObj.getObjectId();
      this.setTargetId(0, targetId);
      return this;
    }

    // Original: sub_4304b0 at 0x4304b0
    // Default constructor used by the command factory.
    /** Default constructor (CDemoTimeoutCommand). */
    initDemoTimeoutCommandDefault(): this {
      this.initCommand(0);
      setClass(this, CDemoTimeoutCommand);
      return this;
    }
}

