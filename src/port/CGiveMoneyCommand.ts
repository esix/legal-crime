// Player command to give money to another player, with a message to whichever side is local. Extends CCommand.
// Factory id 0x29. No fields of its own: targetIds[0] is the payee's object id, params[0] the amount.
// Original: vtable 0x483ee8, size 0x28.
// <imports>
import { G } from "../runtime/globals.ts";
import { NO_MESSAGE_POS_U32, playGameSound, postGameMessage } from "./app.ts";
import { CCommand, setClass } from "./classes.ts";
import { format } from "./crt.ts";
import { FACTORY_ID, MESSAGE_KIND } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { formatNumberWithSpaces } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CPlayer, CWorld } from "./classes.ts";
// </imports>

// vtable 0x483ee8
export class CGiveMoneyCommand extends CCommand {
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
    /**
     * Default constructor (CGiveMoneyCommand).
     *
     * Used by the command factory.
     */
    initGiveMoneyCommandDefault(): this {
        this.initCommand(0);
        setClass(this, CGiveMoneyCommand);
        return this;
    }

    // Original: sub_4294b0 at 0x4294b0
    /**
     * Execute.
     *
     * The event code is not used.
     */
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
            const msgPos = NO_MESSAGE_POS_U32;
            const amountText = formatNumberWithSpaces(amount);
            const name = payee.getName();
            // "%s получил $%s." (<name> got $<amount>)
            const fmt = G.stringTable.getString(TEXT_GROUP.COMMANDS, 3);
            // Original bug: the unbounded sprintf can overflow the 0x100-byte stack buffer here; the port formats into
            // a JS string, so nothing is overwritten.
            const message = format(fmt, name, amountText);
            postGameMessage(MESSAGE_KIND.INFO, msgPos, message);
            playGameSound(SOUND.BUSINESS, 0);
        } else {
            if (this.world.getLocalPlayer() === payee) {
                const msgPos = NO_MESSAGE_POS_U32;
                const amountText = formatNumberWithSpaces(amount);
                const name = payer.getName();
                // "%s передал вам $%s." (<name> gave you $<amount>)
                const fmt = G.stringTable.getString(TEXT_GROUP.COMMANDS, 4);
                // Original bug: the same unbounded sprintf as above.
                const message = format(fmt, name, amountText);
                postGameMessage(MESSAGE_KIND.INFO, msgPos, message);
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
}

