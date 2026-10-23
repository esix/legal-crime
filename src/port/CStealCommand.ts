// Order for a unit to steal money: at an enemy business or HQ the unit takes the money; at its own HQ (or own
// category-3 business) it hands the carried money to its owner. Extends CUnitOrderCommand, no fields of its own;
// Execute is inherited. Factory id 0x28.
// Original: vtable 0x4855a8, size 0x60.
// <imports>
import { G } from "../runtime/globals.js";
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32 } from "../runtime/x87.js";
import { playGameSound, postGameMessage } from "./app.js";
import { CMovementCommand, CUnitOrderCommand, setClass } from "./classes.ts";
import { crtOperatorDelete, sprintf } from "./crt.js";
import { formatNumberWithSpaces } from "./text.js";
// </imports>
import type { CCharacter, CRoad_S, CWorld } from "./classes.ts";

// vtable 0x4855a8
export class CStealCommand extends CUnitOrderCommand {
    // Original: sub_42f6e0 at 0x42f6e0
    // Acts only when the actor is alive and within distance 1 of the destination; always finishes the command.
    finishCommand() {
      end: {
        if (!this.actor.isAlive()) {
          break end;
        }
        const dest = this.destination;
        if (!dest) {
          break end;
        }
        // out-param for the distance
        const distRef = localRef(0);
        const distPtr = this.actor.getDistanceTo(distRef, dest);
        const st1 = fromDouble(distPtr.get());  // float32 value, exact
        const st0 = fromInt32(1);
        // compare 1.0 with the distance
        const sw = fcomSW(st0, st1);
        // C0 is set when 1.0 < distance or unordered.
        if ((sw & 0x100) !== 0) {
          break end;
        }
        l857: {
          if (this.destination.getOwner()) {
            const destOwner = this.destination.getOwner();
            const actorOwner = this.actor.getOwner();
            if (destOwner !== actorOwner) {
              break l857;
            }
          }
          const destOwner2 = this.destination.getOwner();
          const actorOwner2 = this.actor.getOwner();
          if (destOwner2 !== actorOwner2) {
            break end;
          }
          if (this.destination.getKind() !== 9) {
            if (this.destination.getKind()) {
              break end;
            }
            if (this.destination.getBusinessCategory() !== 3) {
              break end;
            }
          }
          const carried = this.actor.getCarriedMoney();
          const owner = this.actor.getOwner();
          owner.addIncome(carried);
          this.actor.clearCarriedMoney();
          const owner2 = this.actor.getOwner();
          const localPlayer = this.world.getLocalPlayer();
          if (owner2 !== localPlayer) {
            break end;
          }
          if (carried <= 0) {
            break end;
          }
          // format: string group 0x1d entry 0x16 ("%s ... $%ld")
          const typeName = this.actor.getTypeName();
          const fmtStr = G.data_4a0cc0.getString(0x1d, 0x16);
          const msgBuffer = new Int8Array(0x100);
          sprintf(msgBuffer, fmtStr, typeName, carried);
          const pos = this.destination.getPosition();
          postGameMessage(0, pos, msgBuffer);
          break end;
        }
        let amount = 0;
        if (!this.destination.getKind()) {
          amount = this.destination.collectIncome();
        } else if (this.destination.getKind() === 9) {
          let victim = this.destination.getOwner();
          amount = victim.getCash();
          const zero = 0;
          if (amount > zero) {
            victim = this.destination.getOwner();
            victim.spendMoney(amount);
          } else {
            amount = zero;
          }
        }
        if (!amount) {
          break end;
        }
        this.actor.addCarriedMoney(amount);
        const owner3 = this.actor.getOwner();
        const localPlayer2 = this.world.getLocalPlayer();
        if (owner3 !== localPlayer2) {
          const destOwner3 = this.destination.getOwner();
          const localPlayer3 = this.world.getLocalPlayer();
          if (destOwner3 !== localPlayer3) {
            break end;
          }
          const amountStr = formatNumberWithSpaces(amount);
          const owner4 = this.actor.getOwner();
          const ownerName = owner4.getName();
          const fmtStr2 = G.data_4a0cc0.getString(0x1d, 0x15);
          const msgBuffer2 = new Int8Array(0x100);
          sprintf(msgBuffer2, fmtStr2, ownerName, amountStr);
          playGameSound(0x35, 0);
          const pos2 = this.destination.getPosition();
          postGameMessage(1, pos2, msgBuffer2);
          break end;
        }
        const amountStr2 = formatNumberWithSpaces(amount);
        const destOwner4 = this.destination.getOwner();
        const ownerName2 = destOwner4.getName();
        const fmtStr3 = G.data_4a0cc0.getString(0x1d, 0x14);
        const msgBuffer3 = new Int8Array(0x100);
        sprintf(msgBuffer3, fmtStr3, ownerName2, amountStr2);
        playGameSound(0x35, 0);
        const pos3 = this.destination.getPosition();
        postGameMessage(0, pos3, msgBuffer3);
      }
      return super.finishCommand();
    }

    // Original: sub_42fce0 at 0x42fce0
    getFactoryId() {
      return 0x28;
    }

    // Original: sub_42fcf0 at 0x42fcf0
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CStealCommand);
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);
        this.destructCommand();
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_42fc60 at 0x42fc60
    // The fourth argument is never read.
    /** Constructor (CStealCommand). */
    initStealCommand(world: CWorld, target: CRoad_S, actor: CCharacter, arg5: number): any {
      // mode 0
      this.initUnitOrderCommand(world, target, actor, 0);
      setClass(this, CStealCommand);
      return this;
    }

    // Original: sub_430470 at 0x430470
    // Default constructor used by the command factory.
    /** Default constructor (CStealCommand). */
    initStealCommandDefault(): any {
      this.initUnitOrderCommandDefault();
      setClass(this, CStealCommand);
      return this;
    }
}

