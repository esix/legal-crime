// Order for a unit to steal money: at another player's business or HQ (an ally's too) the unit takes the money; at its
// own HQ (or own collection centre) it hands the carried money to its owner. Extends CUnitOrderCommand, no fields of
// its own; Execute is inherited. Factory id 0x28.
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
    // Original: sub_42fc60 at 0x42fc60
    /**
     * Constructor (CStealCommand).
     *
     * The fourth argument is never read.
     */
    initStealCommand(world: CWorld, target: CMapObject, actor: CCharacter, unused: number): this {
        this.initUnitOrderCommand(world, target, actor, ORDER_ACTION.MOVE);
        setClass(this, CStealCommand);
        return this;
    }

    // Original: sub_430470 at 0x430470
    /**
     * Default constructor (CStealCommand).
     *
     * Used by the command factory.
     */
    initStealCommandDefault(): this {
        this.initUnitOrderCommandDefault();
        setClass(this, CStealCommand);
        return this;
    }

    // Original: sub_42f6e0 at 0x42f6e0
    /**
     * Acts only when the actor is alive and within one cell of the destination; always finishes the command.
     *
     * The inherited cancelCommand runs it too (see CMovementCommand).
     */
    finishCommand() {
        const actor = this.actor as CCharacter;
        if (actor.isAlive()) {
            const dest = this.destination;
            if (dest && isWithinOneCell(actor, dest)) {
                // A destination owned by another player is robbed. One with the thief's own owner gets the carried
                // money (if it is a depot); an ownerless destination does nothing for an owned thief.
                if ((this.destination as CMapObject).getOwner() &&
                    (this.destination as CMapObject).getOwner() !== actor.getOwner()) {
                    this.stealFromDestination();
                } else if ((this.destination as CMapObject).getOwner() === actor.getOwner()) {
                    this.depositCarriedMoney();
                }
            }
        }
        super.finishCommand();
    }

    /**
     * At its owner's HQ or collection centre: hands the carried money to the owner (with a message for the local
     * player).
     *
     * Split from: CStealCommand.finishCommand (sub_42f6e0).
     */
    private depositCarriedMoney() {
        const destination = this.destination as CMapObject;
        if (destination.getKind() !== KIND.HQ) {
            if (destination.getKind() !== KIND.BUSINESS) {
                return;
            }
            if ((destination as CBusinessBuilding).getBusinessCategory() !== BUSINESS_CATEGORY.COLLECTION_CENTER) {
                return;
            }
        }
        const actor = this.actor as CCharacter;
        const carried = actor.getCarriedMoney();
        const owner = actor.getOwner() as CPlayer;
        owner.addIncome(carried);
        actor.clearCarriedMoney();
        if (actor.getOwner() !== this.world.getLocalPlayer()) {
            return;
        }
        if (carried <= 0) {
            return;
        }
        const typeName = actor.getTypeName();
        const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x16);   // "%s brought $%ld."
        const message = format(fmt, typeName, carried);
        const pos = destination.getPosition();
        postGameMessage(MESSAGE_KIND.INFO, pos, message);
    }

    /**
     * At another player's business or HQ: takes the business's income or all the HQ owner's cash and carries it,
     * telling the local player when its thief stole or it was robbed.
     *
     * Split from: CStealCommand.finishCommand (sub_42f6e0).
     */
    private stealFromDestination() {
        let amount = 0;
        const destination = this.destination as CMapObject;
        if (destination.getKind() === KIND.BUSINESS) {
            amount = (destination as CBusinessBuilding).collectIncome();
        } else if (destination.getKind() === KIND.HQ) {
            let victim = destination.getOwner() as CPlayer;
            amount = victim.getCash();
            if (amount > 0) {
                victim = destination.getOwner() as CPlayer;
                victim.spendMoney(amount);
            } else {
                amount = 0;
            }
        }
        if (!amount) {
            return;
        }
        const actor = this.actor as CCharacter;
        actor.addCarriedMoney(amount);
        if (actor.getOwner() !== this.world.getLocalPlayer()) {
            // a rival's thief: a message only when the local player is the victim
            if (destination.getOwner() !== this.world.getLocalPlayer()) {
                return;
            }
            const amountText = formatNumberWithSpaces(amount);
            const thiefOwner = actor.getOwner() as CPlayer;
            const thiefOwnerName = thiefOwner.getName();
            const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x15);   // "%s stole $%s."
            const message = format(fmt, thiefOwnerName, amountText);
            playGameSound(SOUND.THIEF_STEAL, 0);
            const pos = destination.getPosition();
            postGameMessage(MESSAGE_KIND.WARNING, pos, message);
            return;
        }
        const amountText = formatNumberWithSpaces(amount);
        const victimOwner = destination.getOwner() as CPlayer;
        const victimName = victimOwner.getName();
        // "%s потерял $%s." (<name> lost $<amount>)
        const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x14);
        const message = format(fmt, victimName, amountText);
        playGameSound(SOUND.THIEF_STEAL, 0);
        const pos = destination.getPosition();
        postGameMessage(MESSAGE_KIND.INFO, pos, message);
    }

    // Original: sub_42fce0 at 0x42fce0
    getFactoryId() {
        return FACTORY_ID.STEAL;
    }
}

