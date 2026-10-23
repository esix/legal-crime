// Player command to buy a business building at its asking price. Extends CCommand. Factory id 0x14.
// No fields of its own: targetIds[0] is the building's object id.
// Original: vtable 0x4838bc, size 0x28.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x4838bc
export class CBuyBusinessCommand extends CCommand {
    // Original: sub_426f98 at 0x426f98
    // Execute. The event code is not used.
    onTimerEvent(eventCode: any) {
      const player = this.getIssuingPlayer();
      const building = this.world.getObjectById(this.targetIds[0]);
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

    // Original: sub_4297c0 at 0x4297c0
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CBuyBusinessCommand);
        this.destructCommand();
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_426f60 at 0x426f60
    /** Constructor (CBuyBusinessCommand). */
    initBuyBusinessCommand(world: any, target: any): any {
      this.initCommand(world);
      setClass(this, CBuyBusinessCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 0);              // no actors, 1 target, no params
      const id = target.getObjectId();
      this.targetIds[0] = (id << 16) >> 16;
      return this;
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

