// Player command to give money to another player, with a message to whichever side is local. Extends CCommand.
// Factory id 0x29. No fields of its own: targetIds[0] is the payee's object id, params[0] the amount.
// Original: vtable 0x483ee8, size 0x28.
// <imports>
import { G } from "../runtime/globals.ts";
import { playGameSound, postGameMessage } from "./app.ts";
import { CCommand, setClass } from "./classes.ts";
import { format } from "./crt.ts";
import { FACTORY_ID, MESSAGE_KIND } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { formatNumberWithSpaces } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CPlayer, CWorld } from "./classes.ts";
// </imports>

// Message position "none" (written 0xffffffff here; the other copies spell it -1, which postGameMessage stores as
// given). TODO(r13): move to app.ts next to postGameMessage (P1's NO_MESSAGE_POS).
const NO_MESSAGE_POS = 0xffffffff;

// vtable 0x483ee8
export class CGiveMoneyCommand extends CCommand {
    // Original: sub_4294b0 at 0x4294b0
    // Execute. The event code is not used.
    onTimerEvent(eventCode: number) {
      const payer = this.getIssuingPlayer();
      const payee = this.world.getObjectById(this.targetId(0)) as CPlayer | 0;
      const amount = this.param(0) | 0;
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
        const amountText = formatNumberWithSpaces(amount);
        const name = payee.getName();
        const fmt = G.stringTable.getString(TEXT_GROUP.COMMANDS, 3);   // "$%s given to %s."
        // UNVERIFIED: the original sprintf into a 0x100-byte stack buffer is unbounded and can overflow.
        const message = format(fmt, name, amountText);
        postGameMessage(MESSAGE_KIND.INFO, msgPos, message);
        playGameSound(SOUND.BUSINESS, 0);
      } else {
        if (this.world.getLocalPlayer() === payee) {
          const msgPos2 = NO_MESSAGE_POS;
          const amountText = formatNumberWithSpaces(amount);
          const name = payer.getName();
          const fmt = G.stringTable.getString(TEXT_GROUP.COMMANDS, 4);   // "$%s received from %s."
          // UNVERIFIED: the original sprintf into a 0x100-byte stack buffer is unbounded and can overflow.
          const message2 = format(fmt, name, amountText);
          postGameMessage(MESSAGE_KIND.INFO, msgPos2, message2);
          playGameSound(SOUND.BUSINESS, 0);
        }
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_429bc0 at 0x429bc0
    getFactoryId() {
      return FACTORY_ID.GIVE_MONEY;
    }

    // Original: sub_429470 at 0x429470
    /** Constructor (CGiveMoneyCommand). */
    initGiveMoneyCommand(world: CWorld, targetObj: CPlayer, amount: number): this {
      this.initCommand(world);
      setClass(this, CGiveMoneyCommand);
      this.allocArgLists(0, 1, 1);              // no actors, 1 target, 1 param
      const targetId = targetObj.getObjectId();
      this.setTargetId(0, targetId);
      this.setParam(0, amount);
      return this;
    }

    // Original: sub_430490 at 0x430490
    // Default constructor used by the command factory.
    /** Default constructor (CGiveMoneyCommand). */
    initGiveMoneyCommandDefault(): this {
      this.initCommand(0);
      setClass(this, CGiveMoneyCommand);
      return this;
    }
}

