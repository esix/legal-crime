// Order for a unit to steal money: at an enemy business or HQ the unit takes the money; at its own HQ (or own
// category-3 business) it hands the carried money to its owner. Extends CUnitOrderCommand, no fields of its own;
// Execute is inherited. Factory id 0x28.
// Original: vtable 0x4855a8, size 0x60.
// <imports>
import { G } from "../runtime/globals.ts";
import { fromDouble, fromInt32, x87LtOrUnordered } from "../runtime/x87.ts";
import { playGameSound, postGameMessage } from "./app.ts";
import { CUnitOrderCommand, setClass } from "./classes.ts";
import { format } from "./crt.ts";
import { formatNumberWithSpaces } from "./text.ts";
// </imports>
import type { CBusinessBuilding, CCharacter, CMapObject, CPlayer, CWorld } from "./classes.ts";

// vtable 0x4855a8
export class CStealCommand extends CUnitOrderCommand {
    // Original: sub_42f6e0 at 0x42f6e0
    // Acts only when the actor is alive and within distance 1 of the destination; always finishes the command.
    finishCommand() {
      end: {
        if (!(this.actor as CCharacter).isAlive()) {
          break end;
        }
        const dest = this.destination;
        if (!dest) {
          break end;
        }
        const distance = (this.actor as CCharacter).getDistanceTo(dest);
        const distanceFp = fromDouble(distance);  // float32 value, exact
        const one = fromInt32(1);
        // 1.0 < distance, or unordered
        if (x87LtOrUnordered(one, distanceFp)) {
          break end;
        }
        // Leaving this block early means the destination belongs to someone else: steal from it.
        depositAtOwnDepot: {
          if ((this.destination as CMapObject).getOwner()) {
            const destOwner = (this.destination as CMapObject).getOwner();
            const actorOwner = (this.actor as CCharacter).getOwner();
            if (destOwner !== actorOwner) {
              break depositAtOwnDepot;
            }
          }
          const destOwner2 = (this.destination as CMapObject).getOwner();
          const actorOwner2 = (this.actor as CCharacter).getOwner();
          if (destOwner2 !== actorOwner2) {
            break end;
          }
          if ((this.destination as CMapObject).getKind() !== 9) {
            if ((this.destination as CMapObject).getKind()) {
              break end;
            }
            if ((this.destination as CBusinessBuilding).getBusinessCategory() !== 3) {
              break end;
            }
          }
          const carried = (this.actor as CCharacter).getCarriedMoney();
          const owner = (this.actor as CCharacter).getOwner() as CPlayer;
          owner.addIncome(carried);
          (this.actor as CCharacter).clearCarriedMoney();
          const owner2 = (this.actor as CCharacter).getOwner();
          const localPlayer = this.world.getLocalPlayer();
          if (owner2 !== localPlayer) {
            break end;
          }
          if (carried <= 0) {
            break end;
          }
          // format: string group 0x1d entry 0x16 ("%s ... $%ld")
          const typeName = (this.actor as CCharacter).getTypeName();
          const fmtStr = G.stringTable.getString(0x1d, 0x16);
          const message = format(fmtStr, typeName, carried);
          const pos = (this.destination as CMapObject).getPosition();
          postGameMessage(0, pos, message);
          break end;
        }
        let amount = 0;
        if (!(this.destination as CMapObject).getKind()) {
          amount = (this.destination as CBusinessBuilding).collectIncome();
        } else if ((this.destination as CMapObject).getKind() === 9) {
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
          break end;
        }
        (this.actor as CCharacter).addCarriedMoney(amount);
        const owner3 = (this.actor as CCharacter).getOwner();
        const localPlayer2 = this.world.getLocalPlayer();
        if (owner3 !== localPlayer2) {
          const destOwner3 = (this.destination as CMapObject).getOwner();
          const localPlayer3 = this.world.getLocalPlayer();
          if (destOwner3 !== localPlayer3) {
            break end;
          }
          const amountStr = formatNumberWithSpaces(amount);
          const owner4 = (this.actor as CCharacter).getOwner() as CPlayer;
          const ownerName = owner4.getName();
          const fmtStr2 = G.stringTable.getString(0x1d, 0x15);
          const message2 = format(fmtStr2, ownerName, amountStr);
          playGameSound(0x35, 0);
          const pos2 = (this.destination as CMapObject).getPosition();
          postGameMessage(1, pos2, message2);
          break end;
        }
        const amountStr2 = formatNumberWithSpaces(amount);
        const destOwner4 = (this.destination as CMapObject).getOwner() as CPlayer;
        const ownerName2 = destOwner4.getName();
        const fmtStr3 = G.stringTable.getString(0x1d, 0x14);
        const message3 = format(fmtStr3, ownerName2, amountStr2);
        playGameSound(0x35, 0);
        const pos3 = (this.destination as CMapObject).getPosition();
        postGameMessage(0, pos3, message3);
      }
      return super.finishCommand();
    }

    // Original: sub_42fce0 at 0x42fce0
    getFactoryId() {
      return 0x28;
    }

    // Original: sub_42fc60 at 0x42fc60
    // The fourth argument is never read.
    /** Constructor (CStealCommand). */
    initStealCommand(world: CWorld, target: CMapObject, actor: CCharacter, unused: number): this {
      // mode 0
      this.initUnitOrderCommand(world, target, actor, 0);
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

