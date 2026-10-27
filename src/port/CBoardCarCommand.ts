// Order for a unit to get into a car. Extends CUnitOrderCommand, no fields of its own; Execute is inherited.
// Factory id 0x26.
// Original: vtable 0x485514, size 0x60.
// <imports>
import { CUnitOrderCommand, setClass } from "./classes.ts";
import type { CCharacter, CMapObject, CWorld } from "./classes.ts";
// </imports>

// vtable 0x485514
export class CBoardCarCommand extends CUnitOrderCommand {
    // Original: sub_42ed10 at 0x42ed10
    // Boards the actor into the first car among its host's occupants that accepts it, then finishes the command.
    finishCommand() {
      const mover = this.actor;
      if (mover) {
        if (mover.isAlive()) {
          let obj: any = (this.actor as CCharacter).getHostObject();
          if (obj.getKind() !== 5) {
            obj = (this.actor as CCharacter).getHostObject();
            const occupants = obj.getOccupantList();
            if (occupants) {
              let boarded = 0;
              obj = occupants.seek(4, boarded);
              if (obj) {
                do {
                  if (obj.getKind() === 5) {
                    if (obj.getUnitType() === 5) {
                      // Kind 5 with unit type 5 is always a CCadillac, the only class with boardPassenger.
                      if (obj.boardPassenger(this.actor)) {
                        boarded = 1;
                      }
                    }
                  }
                  obj = occupants.seek(5, 0);
                  if (!obj) {
                    break;
                  }
                } while (boarded === 0);
              }
            }
          }
        }
      }
      return super.finishCommand();
    }

    // Original: sub_42fc90 at 0x42fc90
    getFactoryId() {
      return 0x26;
    }

    // Original: sub_42fc30 at 0x42fc30
    /** Constructor (CBoardCarCommand). */
    initBoardCarCommand(world: CWorld, target: CMapObject, actor: CCharacter, mode: number): this {
      this.initUnitOrderCommand(world, target, actor, mode);
      setClass(this, CBoardCarCommand);
      return this;
    }

    // Original: sub_430430 at 0x430430
    // Default constructor used by the command factory.
    /** Default constructor (CBoardCarCommand). */
    initBoardCarCommandDefault(): this {
      this.initUnitOrderCommandDefault();
      setClass(this, CBoardCarCommand);
      return this;
    }
}

