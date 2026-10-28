// Order for a unit to steal money: at an enemy business or HQ the unit takes the money; at its own HQ (or own
// collection centre) it hands the carried money to its owner. Extends CUnitOrderCommand, no fields of its own;
// Execute is inherited. Factory id 0x28.
// Original: vtable 0x4855a8, size 0x60.
// <imports>
import { G } from "../runtime/globals.ts";
import { playGameSound, postGameMessage } from "./app.ts";
import { CUnitOrderCommand, ORDER_ACTION, isWithinOneCell, setClass } from "./classes.ts";
import { format } from "./crt.ts";
import { BUSINESS_CATEGORY, FACTORY_ID, KIND, MESSAGE_KIND } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { formatNumberWithSpaces } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CBusinessBuilding, CCharacter, CMapObject, CPlayer, CWorld } from "./classes.ts";

// vtable 0x4855a8
export class CStealCommand extends CUnitOrderCommand {
    // Original: sub_42f6e0 at 0x42f6e0
    // Acts only when the actor is alive and within one cell of the destination; always finishes the command.
    // The inherited cancelCommand runs it too (see CMovementCommand).
    finishCommand() {
      if ((this.actor as CCharacter).isAlive()) {
        const dest = this.destination;
        if (dest && isWithinOneCell(this.actor as CCharacter, dest)) {
          // A destination owned by another player is robbed. One with the thief's own owner gets the carried money
          // (if it is a depot); an ownerless destination does nothing for an owned thief.
          if ((this.destination as CMapObject).getOwner() &&
              (this.destination as CMapObject).getOwner() !== (this.actor as CCharacter).getOwner()) {
            this.stealFromDestination();
          } else if ((this.destination as CMapObject).getOwner() === (this.actor as CCharacter).getOwner()) {
            this.depositCarriedMoney();
          }
        }
      }
      return super.finishCommand();
    }

    // Part of finishCommand in the original.
    /** At its owner's HQ or collection centre: hands the carried money to the owner (with a message for the local player). */
    depositCarriedMoney() {
      if ((this.destination as CMapObject).getKind() !== KIND.HQ) {
        if ((this.destination as CMapObject).getKind() !== KIND.BUSINESS) {
          return;
        }
        if ((this.destination as CBusinessBuilding).getBusinessCategory() !== BUSINESS_CATEGORY.COLLECTION_CENTER) {
          return;
        }
      }
      const carried = (this.actor as CCharacter).getCarriedMoney();
      const owner = (this.actor as CCharacter).getOwner() as CPlayer;
      owner.addIncome(carried);
      (this.actor as CCharacter).clearCarriedMoney();
      if ((this.actor as CCharacter).getOwner() !== this.world.getLocalPlayer()) {
        return;
      }
      if (carried <= 0) {
        return;
      }
      const typeName = (this.actor as CCharacter).getTypeName();
      const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x16);   // "%s brought $%ld."
      const message = format(fmt, typeName, carried);
      const pos = (this.destination as CMapObject).getPosition();
      postGameMessage(MESSAGE_KIND.INFO, pos, message);
    }

    // Part of finishCommand in the original.
    /**
     * At another player's business or HQ: takes the business's income or all the HQ owner's cash and carries it,
     * telling the local player when its thief stole or it was robbed.
     */
    stealFromDestination() {
      let amount = 0;
      if ((this.destination as CMapObject).getKind() === KIND.BUSINESS) {
        amount = (this.destination as CBusinessBuilding).collectIncome();
      } else if ((this.destination as CMapObject).getKind() === KIND.HQ) {
        let victim = (this.destination as CMapObject).getOwner() as CPlayer;
        amount = victim.getCash();
        if (amount > 0) {
          victim = (this.destination as CMapObject).getOwner() as CPlayer;
          victim.spendMoney(amount);
        } else {
          amount = 0;
        }
      }
      if (!amount) {
        return;
      }
      (this.actor as CCharacter).addCarriedMoney(amount);
      if ((this.actor as CCharacter).getOwner() !== this.world.getLocalPlayer()) {
        // a rival's thief: a message only when the local player is the victim
        if ((this.destination as CMapObject).getOwner() !== this.world.getLocalPlayer()) {
          return;
        }
        const amountText = formatNumberWithSpaces(amount);
        const thiefOwner = (this.actor as CCharacter).getOwner() as CPlayer;
        const thiefOwnerName = thiefOwner.getName();
        const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x15);   // "%s stole $%s."
        const message = format(fmt, thiefOwnerName, amountText);
        playGameSound(SOUND.THIEF_STEAL, 0);
        const pos = (this.destination as CMapObject).getPosition();
        postGameMessage(MESSAGE_KIND.WARNING, pos, message);
        return;
      }
      const amountText = formatNumberWithSpaces(amount);
      const victimOwner = (this.destination as CMapObject).getOwner() as CPlayer;
      const victimName = victimOwner.getName();
      const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x14);   // "$%s stolen from %s."
      const message = format(fmt, victimName, amountText);
      playGameSound(SOUND.THIEF_STEAL, 0);
      const pos = (this.destination as CMapObject).getPosition();
      postGameMessage(MESSAGE_KIND.INFO, pos, message);
    }

    // Original: sub_42fce0 at 0x42fce0
    getFactoryId() {
      return FACTORY_ID.STEAL;
    }

    // Original: sub_42fc60 at 0x42fc60
    // The fourth argument is never read.
    /** Constructor (CStealCommand). */
    initStealCommand(world: CWorld, target: CMapObject, actor: CCharacter, unused: number): this {
      // mode 0
      this.initUnitOrderCommand(world, target, actor, ORDER_ACTION.MOVE);
      setClass(this, CStealCommand);
      return this;
    }

    // Original: sub_430470 at 0x430470
    // Default constructor used by the command factory.
    /** Default constructor (CStealCommand). */
    initStealCommandDefault(): this {
      this.initUnitOrderCommandDefault();
      setClass(this, CStealCommand);
      return this;
    }
}

