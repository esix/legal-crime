// Order for a unit to get into a car. Extends CUnitOrderCommand, no fields of its own; Execute is inherited.
// Factory id 0x26.
// Original: vtable 0x485514, size 0x60.
// <imports>
import { CUnitOrderCommand, setClass } from "./classes.ts";
import { FACTORY_ID, KIND, LIST_OP, UNIT_TYPE } from "./ids.ts";
import type { CCadillac, CCharacter, CMapObject, CWorld } from "./classes.ts";
// </imports>

// vtable 0x485514
export class CBoardCarCommand extends CUnitOrderCommand {
    // Original: sub_42fc30 at 0x42fc30
    /** Constructor (CBoardCarCommand). */
    initBoardCarCommand(world: CWorld, target: CMapObject, actor: CCharacter, mode: number): this {
        this.initUnitOrderCommand(world, target, actor, mode);
        setClass(this, CBoardCarCommand);
        return this;
    }

    // Original: sub_430430 at 0x430430
    /**
     * Default constructor (CBoardCarCommand).
     *
     * Used by the command factory.
     */
    initBoardCarCommandDefault(): this {
        this.initUnitOrderCommandDefault();
        setClass(this, CBoardCarCommand);
        return this;
    }

    // Original: sub_42ed10 at 0x42ed10
    /**
     * Boards the actor into the first car among its host's occupants that accepts it, then finishes the command.
     *
     * The inherited cancelCommand runs it too (see CMovementCommand).
     */
    finishCommand() {
        const mover = this.actor;
        if (mover && mover.isAlive()) {
            const host = (this.actor as CCharacter).getHostObject();
            if (host.getKind() !== KIND.CHARACTER) {
                const occupants = (this.actor as CCharacter).getHostObject().getOccupantList();
                if (occupants !== 0) {
                    let boarded = false;
                    let occupant = occupants.seek(LIST_OP.FIRST, 0);
                    if (occupant) {
                        do {
                            // A UNIT_TYPE.CADILLAC character is always a CCadillac, the only class with boardPassenger.
                            if (occupant.getKind() === KIND.CHARACTER &&
                                (occupant as CCharacter).getUnitType() === UNIT_TYPE.CADILLAC &&
                                (occupant as CCadillac).boardPassenger(this.actor as CCharacter)) {
                                boarded = true;
                            }
                            occupant = occupants.seek(LIST_OP.NEXT, 0);
                            if (!occupant) {
                                break;
                            }
                        } while (!boarded);
                    }
                }
            }
        }
        super.finishCommand();
    }

    // Original: sub_42fc90 at 0x42fc90
    getFactoryId() {
        return FACTORY_ID.BOARD_CAR;
    }
}

