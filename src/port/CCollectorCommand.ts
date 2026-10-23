// The order driving a money collector: it walks the owned income businesses of one city block
// (collectionBlock), collects their income, and carries the money to the nearest HQ or category-3 business.
// Extends CUnitOrderCommand. Not created by the command factory; getFactoryId reports 0x17 like its base.
// Original: vtable 0x483dc0, size 0x70.
// <imports>
import { highInt16, idiv32, int16, irem32, localRef, pack16 } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CMovementCommand, CPtr, CUnitOrderCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { BUSINESS_TYPES } from "./gameData.js";
import { addGameTime, getBaseTimeInterval, getMinutesPerWeek } from "./gameTime.js";
import { isUnsignedGreater } from "./math.js";
// </imports>
import type { CCharacter, CWorld } from "./classes.ts";

// Initial "nearest so far" distance of findNearestCashDepot (float32).
const FAR_DISTANCE = 10000;

// vtable 0x483dc0
export class CCollectorCommand extends CUnitOrderCommand {
    // Original: sub_428d62 at 0x428d62
    // Returns the result of the last call on each path.
    // Control flow follows the original's code blocks (pc = address of the next block).
    finishCommand() {
      this.resetPositionHistory();
      let pc;
      if (!this.actor.isAlive()) {
        pc = 0x428fcc;
      } else if (this.destination === 0) {
        pc = 0x428f20;
      } else {
        // getDistanceTo writes the float32 distance into distBuf and returns it.
        const distBuf = localRef(0);
        const distPtr = this.actor.getDistanceTo(distBuf, this.destination);
        const st1 = fromDouble(distPtr.get());  // float32 value, exact
        const st0 = fromInt32(1);
        // compare 1.0 with the distance
        const sw = fcomSW(st0, st1);
        if ((sw & 0x100) !== 0) {             // 1.0 < distance, or unordered
          pc = 0x428f20;
        } else if (this.destination.getKind() === 9) {
          pc = 0x428fe6;
        } else if (this.destination.getKind() === 0 &&
                   this.destination.getBusinessCategory() === 3) {
          pc = 0x428fe6;
        } else if (this.destination.getKind() !== 0) {
          pc = 0x428ec2;
        } else {
          const targetOwner = this.destination.getOwner();
          const actorOwner = this.actor.getOwner();
          if (targetOwner !== actorOwner) {
            pc = 0x428ec2;
          } else {
            const income = this.destination.collectIncome();
            this.actor.addCarriedMoney(income);
            if (this.isCollectorStarted === 0) {
              this.isCollectorStarted = 1;
              this.collectionBlock.onCollectorStarted(this.actor);
            }
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination === 0) {
              this.destination = this.findNearestCashDepot();
            }
            // Detach the actor from the map object hosting it.
            const actor_4 = this.actor;
            const host = actor_4.getHostObject();
            host.removeOccupant(actor_4);
            const nowPtr1 = new CPtr();
            const wakePtr1 = new CPtr();
            const now1 = this.world.copyGameTimeTo(nowPtr1).getValue();
            const interval1 = getBaseTimeInterval();
            const wakeTime1 = (now1 + interval1) | 0;
            return this.world.scheduleEvent(this, 0x3ea, wakePtr1.setValue(wakeTime1).value);
          }
        }
      }
      for (;;) {
        switch (pc) {
          case 0x428ec2: {
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination === 0) {
              this.blockScanIndex = 0;
              this.destination = this.findNextIncomeBusinessInBlock();
              if (this.destination === 0) {
                pc = 0x428f42;
                continue;
              }
            }
            const nowPtr2 = new CPtr();
            const wakePtr2 = new CPtr();
            const now2 = this.world.copyGameTimeTo(nowPtr2).getValue();
            const interval2 = getBaseTimeInterval();
            const wakeTime2 = (now2 + interval2) | 0;
            return this.world.scheduleEvent(this, 0x3ea, wakePtr2.setValue(wakeTime2).value);
          }
          case 0x428f20:
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination !== 0) {
              pc = 0x428f90;
              continue;
            }
            this.blockScanIndex = 0;
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination !== 0) {
              pc = 0x428f90;
              continue;
            }
            pc = 0x428f42;
            continue;
          case 0x428f42: {
            const owner = this.actor.getOwner();
            this.collectionBlock.removeCollectorEntry(owner);
            super.finishCommand();
            this.actor.markForRemoval();
            this.world.addToCategoryList(this.actor, 0xf);
            return this.world.unregisterObject(this.actor);
          }
          case 0x428f90: {
            const nowPtr3 = new CPtr();
            const wakePtr3 = new CPtr();
            const now3 = this.world.copyGameTimeTo(nowPtr3).getValue();
            const interval3 = getBaseTimeInterval();
            const wakeTime3 = (now3 + interval3) | 0;
            return this.world.scheduleEvent(this, 0x3ea, wakePtr3.setValue(wakeTime3).field_0x0);
          }
          case 0x428fcc:
            this.collectionBlock.onCollectorLost(this.actor);
            return super.finishCommand();
          case 0x428fe6: {
            const money = this.actor.getCarriedMoney();
            const player = this.actor.getOwner();
            player.addIncome(money);
            this.actor.clearCarriedMoney();
            const maxHp = this.actor.getMaxHitPoints();
            this.actor.setCurrentHp(maxHp);
            this.blockScanIndex = 0;
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination === 0) {
              pc = 0x428f42;
              continue;
            }
            const nextRound = new CPtr();
            nextRound.clearValue();
            // Detach the actor from the map object hosting it.
            const actor_15 = this.actor;
            const host2 = actor_15.getHostObject();
            host2.removeOccupant(actor_15);
            const nowPtr4 = new CPtr();
            const quarterPtr = new CPtr();
            const roundEndPtr = new CPtr();
            const now_1 = this.world.copyGameTimeTo(nowPtr4).value;
            const quarterWeek = getMinutesPerWeek() >>> 2;
            const q_1 = quarterPtr.setValue(quarterWeek).value;
            // The next round starts a quarter week after the current one, or one base interval from now if
            // that moment has already passed.
            const roundEnd = addGameTime(this.collectionRoundTime.value, q_1);
            if (isUnsignedGreater(roundEndPtr.setValue(roundEnd).value, now_1) === 0) {
              const interval4 = getBaseTimeInterval();
              const intervalPtr = new CPtr();
              const nowPtr5 = new CPtr();
              const nextPtr = new CPtr();
              const copyPtr2 = new CPtr();
              const p_1 = intervalPtr.setValue(interval4).value;
              const p_2 = this.world.copyGameTimeTo(nowPtr5).value;
              const nextTime = addGameTime(p_2, p_1);
              nextRound.setValueAndCopyTo(copyPtr2, nextPtr.setValue(nextTime).value);
            } else {
              const quarterWeek2 = getMinutesPerWeek() >>> 2;
              const quarterPtr2 = new CPtr();
              const roundEndPtr2 = new CPtr();
              const copyPtr3 = new CPtr();
              const q_2 = quarterPtr2.setValue(quarterWeek2).value;
              const roundEnd2 = addGameTime(this.collectionRoundTime.value, q_2);
              nextRound.setValueAndCopyTo(copyPtr3, roundEndPtr2.setValue(roundEnd2).value);
            }
            const copyPtr = new CPtr();
            this.collectionRoundTime.setValueAndCopyTo(copyPtr, nextRound.value);
            return this.world.scheduleEvent(this, 0x3ea, nextRound.value);
          }
          default:
            throw new Error('sub_428d62: bad pc 0x' + pc.toString(16));
        }
      }
    }

    // Original: sub_429b00 at 0x429b00
    getFactoryId() {
      return 0x17;
    }

    // Original: sub_429b10 at 0x429b10
    // Deleting destructor. The inlined destructor chain sets the CCollectorCommand, CUnitOrderCommand and
    // CMovementCommand classes in turn.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CCollectorCommand);
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);
        this.destructCommand();
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_429146 at 0x429146
    // Scans the block's cells starting at blockScanIndex for a business (kind 0) owned by the actor's owner whose
    // business type has a non-zero entry in the business table at 0x4817f4 (stride 0x30). Returns it or 0.
    /** Scans block cells from the scan index for the next owned business with income; returns it or 0. */
    findNextIncomeBusinessInBlock() {
      // rectX packs x0 (low 16 bits) and x1 (high 16 bits); rectY likewise packs y0 and y1.
      const [rectX, rectY] = this.collectionBlock.getBlockRect();
      // Only the low 16 bits of the cell count are used below.
      const widthRaw = (((highInt16(rectX) - rectX) | 0) + 1) | 0;
      const width = int16(widthRaw);
      const height = int16((((highInt16(rectY) - rectY) | 0) + 1) | 0);
      const cellCount = width * height;
      const rowLen = int16(widthRaw);
      for (;;) {
        if (!(this.blockScanIndex < cellCount)) {
          return 0;
        }
        const index = this.blockScanIndex;
        const cellX = (irem32(index, rowLen, 0x4291ab) + rectX) | 0;
        const cellY = (idiv32(index, rowLen, 0x4291b9) + rectY) | 0;
        const cellPos = pack16(cellX, cellY);        // x in the low 16 bits, y in the high 16 bits
        const objId = this.world.getCellObjectId(cellPos);
        const obj = this.world.getObjectById(objId);
        this.blockScanIndex = ((this.blockScanIndex + 1) << 16) >> 16;
        if (obj.getKind()) {
          continue;
        }
        const objOwner = obj.getOwner();
        const actorOwner = this.actor.getOwner();
        if (objOwner !== actorOwner) {
          continue;
        }
        const bizType = obj.getBusinessType();
        if (BUSINESS_TYPES[bizType].income === 0) {
          continue;
        }
        return obj;
      }
    }

    // Original: sub_429221 at 0x429221
    // Iterates world list 0 and returns the object nearest to the actor among those owned by the actor's owner
    // whose kind is 9, or kind 0 with business category 3. Returns 0 if none is nearer than 10000.0.
    /** Returns the owner's HQ or category-3 business nearest the actor (under 10000), or 0. */
    findNearestCashDepot() {
      let bestDist = toFloat32(fromDouble(FAR_DISTANCE));
      let best = 0;
      const list = this.world.getCategoryList(0);
      let obj = list.seek(4, 0);
      if (!obj) {
        return best;
      }
      do {
        const objOwner = obj.getOwner();
        const actorOwner = this.actor.getOwner();
        if (objOwner === actorOwner) {
          let match = false;
          if (obj.getKind() === 9) {
            match = true;
          } else if (obj.getKind() === 0) {
            if (obj.getBusinessCategory() === 3) {
              match = true;
            }
          }
          if (match) {
            // getDistanceTo writes the float32 distance into distRef and returns it.
            const distRef = localRef(0);
            const distPtr = this.actor.getDistanceTo(distRef, obj);
            const st0 = fromDouble(distPtr.get());
            const dist = toFloat32(st0);
            const sw = fcomSW(st0, fromDouble(bestDist));
            // dist < bestDist and not unordered
            if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
              bestDist = toFloat32(fromDouble(dist));
              best = obj;
            }
          }
        }
        obj = list.seek(5, 0);
      } while (obj);
      return best;
    }

    // Original: sub_428cf0 at 0x428cf0
    /** Constructor (CCollectorCommand). */
    initCollectorCommand(world: CWorld, area: any, actor: CCharacter): any {
      // The order's initial target is the map object hosting the actor; mode 0.
      const host = actor.getHostObject();
      this.initUnitOrderCommand(world, host, actor, 0);
      this.collectionRoundTime.clearValue();
      setClass(this, CCollectorCommand);
      this.blockScanIndex = 0;
      this.collectionBlock = area;
      this.world = world;
      this.actor = actor;
      const nowPtr = new CPtr();
      const copyPtr = new CPtr();
      this.collectionRoundTime.setValueAndCopyTo(copyPtr, this.world.copyGameTimeTo(nowPtr).value);
      this.isCollectorStarted = 0;
      return this;
    }
}

