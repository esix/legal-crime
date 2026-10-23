// Player command to give money to another player, with a message to whichever side is local. Extends CCommand.
// Factory id 0x29. No fields of its own: targetIds[0] is the payee's object id, params[0] the amount.
// Original: vtable 0x483ee8, size 0x28.
// <imports>
import { G } from "../runtime/globals.js";
import { playGameSound, postGameMessage } from "./app.js";
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete, sprintf } from "./crt.js";
import { formatNumberWithSpaces } from "./text.js";
// </imports>

// Message position "none".
const NO_MESSAGE_POS = 0xffffffff;

// vtable 0x483ee8
export class CGiveMoneyCommand extends CCommand {
    // Original: sub_4294b0 at 0x4294b0
    // Execute. The event code is not used.
    onTimerEvent(eventCode: any) {
      const payer = this.getIssuingPlayer();
      const payee = this.world.getObjectById(this.targetIds[0]);
      const amount = this.params[0] | 0;
      if (!payer) {
        return 1;
      }
      if (!payee) {
        return 1;
      }
      if (!payer.isAlive()) {
        return 1;
      }
      if (!payee.isAlive()) {
        return 1;
      }
      if (!payer.canAfford(amount)) {
        return 1;
      }
      payer.spendMoney(amount);
      payee.addIncome(amount);
      if (this.world.getLocalPlayer() === payer) {
        const msgPos = NO_MESSAGE_POS;
        const s_408ad0 = formatNumberWithSpaces(amount);
        const s_name = payee.getName();
        const fmt = G.data_4a0cc0.getString(0x19, 3);
        // UNVERIFIED: the original sprintf into a 0x100-byte stack buffer is unbounded and can overflow.
        const msgBuffer = new Int8Array(0x100);
        sprintf(msgBuffer, fmt, s_name, s_408ad0);
        postGameMessage(0, msgPos, msgBuffer);
        playGameSound(4, 0);
      } else {
        if (this.world.getLocalPlayer() === payee) {
          const msgPos2 = NO_MESSAGE_POS;
          const s_408ad0 = formatNumberWithSpaces(amount);
          const s_name = payer.getName();
          const fmt = G.data_4a0cc0.getString(0x19, 4);
          // UNVERIFIED: the original sprintf into a 0x100-byte stack buffer is unbounded and can overflow.
          const msgBuffer2 = new Int8Array(0x100);
          sprintf(msgBuffer2, fmt, s_name, s_408ad0);
          postGameMessage(0, msgPos2, msgBuffer2);
          playGameSound(4, 0);
        }
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_429bc0 at 0x429bc0
    getFactoryId() {
      return 0x29;
    }

    // Original: sub_429bd0 at 0x429bd0
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CGiveMoneyCommand);
        this.destructCommand();
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_429470 at 0x429470
    /** Constructor (CGiveMoneyCommand). */
    initGiveMoneyCommand(world: any, targetObj: any, amount: any): any {
      this.initCommand(world);
      setClass(this, CGiveMoneyCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);              // no actors, 1 target, 1 param
      const targetId = targetObj.getObjectId();
      this.targetIds[0] = (targetId << 16) >> 16;
      this.params[0] = amount | 0;
      return this;
    }

    // Original: sub_430490 at 0x430490
    // Default constructor used by the command factory.
    /** Default constructor (CGiveMoneyCommand). */
    initGiveMoneyCommandDefault(): any {
      this.initCommand(0);                    // no world
      setClass(this, CGiveMoneyCommand);
      return this;
    }
}

