// Player command to build a hotel HQ on a building for $1,000,000; extends CCommand. Factory id 0x1b.
// No fields of its own: targetIds[0] is the building's object id, params[0] the mode (Execute acts only
// when it is 1).
// Only created from a received packet (objectFactory); nothing in the game issues it.
// Original: vtable 0x483c0c, size 0x28.
// <imports>
import { CCommand, CHotelHQ, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CMapObject, CPlayer } from "./classes.ts";
// </imports>

// The price of a hotel HQ.
const HQ_PRICE = 1000000;

// vtable 0x483c0c
export class CBuildHQCommand extends CCommand {
    // Original: sub_430380 at 0x430380
    /**
     * Default constructor (CBuildHQCommand).
     *
     * Used by the command factory.
     */
    initBuildHQCommandDefault(): this {
        this.initCommand(0);
        setClass(this, CBuildHQCommand);
        return this;
    }

    // Original: sub_428901 at 0x428901
    /**
     * Execute.
     *
     * The event code is not used.
     */
    onTimerEvent(eventCode: number) {
        if (this.param(0) === 1) {
            const player = this.getIssuingPlayer() as CPlayer;
            const building = this.world.getObjectById(this.targetId(0)) as CMapObject;
            if (player.canAfford(HQ_PRICE)) {
                player.spendMoney(HQ_PRICE);
                let hq = new CHotelHQ();
                const pos = building.getPosition();
                hq = hq.initHotelHQ(this.world, pos, player);
                this.world.registerObject(hq);
            }
        }
        this.finishCommand();
        return 1;
    }

    // Original: sub_4299d0 at 0x4299d0
    getFactoryId() {
        return FACTORY_ID.BUILD_HQ;
    }
}

