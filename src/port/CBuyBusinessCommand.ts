// Player command to buy a business building at its asking price. Extends CCommand. Factory id 0x14.
// No fields of its own: targetIds[0] is the building's object id.
// Original: vtable 0x4838bc, size 0x28.
// <imports>
import { CCommand, setClass } from "./classes.ts";
// </imports>

// vtable 0x4838bc
export class CBuyBusinessCommand extends CCommand {
    [key: string]: any;   // fields are not declared yet
    declare world: any;   // untyped here until then
    // Original: sub_426f98 at 0x426f98
    // Execute. The event code is not used.
    onTimerEvent(eventCode: any) {
      const player = this.getIssuingPlayer();
      const building = this.world.getObjectById(this.targetId(0));
      const price = building.getBusinessPrice();
      if (player.canAfford(price)) {
        building.setOwner(player);
        const price2 = building.getBusinessPrice();
        player.spendMoney(price2);
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_4297b0 at 0x4297b0
    getFactoryId() {
      return 0x14;
    }

    // Original: sub_4302c0 at 0x4302c0
    // Default constructor used by the command factory.
    /** Default constructor (CBuyBusinessCommand). */
    initBuyBusinessCommandDefault(): any {
      this.initCommand(0);                    // no world
      setClass(this, CBuyBusinessCommand);
      return this;
    }
}

