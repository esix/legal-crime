// Player command to build a hotel HQ on a building for $1,000,000; extends CCommand. Factory id 0x1b.
// No fields of its own: targetIds[0] is the building's object id, params[0] the mode (Execute acts only
// when it is 1).
// Original: vtable 0x483c0c, size 0x28.
// <imports>
import { int16 } from "../runtime/mem.js";
import { CCommand, CHotelHQ, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483c0c
export class CBuildHQCommand extends CCommand {
    // Original: sub_428901 at 0x428901
    // Execute. The event code is not used.
    onTimerEvent(eventCode: any) {
      if (this.params[0] === 1) {
        const player = this.getIssuingPlayer();
        const building = this.world.getObjectById(this.targetIds[0]);
        if (player.canAfford(0xf4240)) {
          player.spendMoney(0xf4240);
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
      return 0x1b;
    }

    // Original: sub_4299e0 at 0x4299e0
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CBuildHQCommand);
        this.destructCommand();
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4288c0 at 0x4288c0
    /** Constructor (CBuildHQCommand). */
    initBuildHQCommand(world: any, target: any, mode: any): any {
      this.initCommand(world);
      setClass(this, CBuildHQCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);               // no actors, 1 target, 1 param
      const id = target.getObjectId();
      this.targetIds[0] = (id << 16) >> 16;
      this.params[0] = int16(mode);
      return this;
    }

    // Original: sub_430380 at 0x430380
    // Default constructor used by the command factory.
    /** Default constructor (CBuildHQCommand). */
    initBuildHQCommandDefault(): any {
      this.initCommand(0);                     // no world
      setClass(this, CBuildHQCommand);
      return this;
    }
}

