// Player command to buy a business building at its asking price. Extends CCommand. Factory id 0x14.
// No fields of its own: targetIds[0] is the building's object id.
// Only created from a received packet (objectFactory); nothing in the game issues it.
// Original: vtable 0x4838bc, size 0x28.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CBusinessBuilding, CPlayer } from "./classes.ts";
// </imports>

// vtable 0x4838bc
export class CBuyBusinessCommand extends CCommand {
    // Original: sub_4302c0 at 0x4302c0
    /**
     * Default constructor (CBuyBusinessCommand).
     *
     * Used by the command factory.
     */
    initBuyBusinessCommandDefault(): this {
        this.initCommand(0);
        setClass(this, CBuyBusinessCommand);
        return this;
    }

    // Original: sub_426f98 at 0x426f98
    /**
     * Execute.
     *
     * The event code is not used.
     */
    onTimerEvent(eventCode: number) {
        const player = this.getIssuingPlayer() as CPlayer;
        const building = this.world.getObjectById(this.targetId(0)) as CBusinessBuilding;
        const price = building.getBusinessPrice();
        if (player.canAfford(price)) {
            building.setOwner(player);
            // (The original asks for the price again, after the owner change.)
            player.spendMoney(building.getBusinessPrice());
        }
        this.finishCommand();
        return 1;
    }

    // Original: sub_4297b0 at 0x4297b0
    getFactoryId() {
        return FACTORY_ID.BUY_BUSINESS;
    }
}

