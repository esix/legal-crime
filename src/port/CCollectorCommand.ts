// The order driving a money collector: it walks the owned income businesses of one city block
// (collectionBlock), collects their income, and carries the money to the nearest HQ or collection centre.
// Extends CUnitOrderCommand. Not created by the command factory; getFactoryId reports 0x17 like its base.
// Original: vtable 0x483dc0, size 0x70.
// <imports>
import { highInt16, idiv32, int16, irem32, pack16 } from "../runtime/mem.ts";
import { fromDouble, fromInt32, toFloat32, x87Lt, x87LtOrUnordered } from "../runtime/x87.ts";
import { CUnitOrderCommand, MOVEMENT_EVENT, ORDER_ACTION, setClass } from "./classes.ts";
import { BUSINESS_TYPES } from "./gameData.ts";
import { addGameTime, getBaseTimeInterval, getMinutesPerWeek } from "./gameTime.ts";
import { BUSINESS_CATEGORY, FACTORY_ID, KIND, LIST_OP, WORLD_LIST } from "./ids.ts";
import { isUnsignedGreater } from "./math.ts";
// </imports>
import type { CBlockBase, CBusinessBuilding, CCharacter, CHotelHQ, CPlayer, CPtr, CStaticObject, CWorld } from "./classes.ts";

// Initial "nearest so far" distance of findNearestCashDepot (float32). TODO(r13): move to ids.ts (P2's FAR_DISTANCE).
const FAR_DISTANCE = 10000;

// vtable 0x483dc0
export class CCollectorCommand extends CUnitOrderCommand {
    declare collectionBlock: CBlockBase;    // set by the constructor, never cleared
    declare blockScanIndex: number;         // next cell of the block to look at
    declare collectionRoundTime: CPtr;
    declare isCollectorStarted: number;
    // Original: sub_428d62 at 0x428d62
    // The arrival hook (see CMovementCommand); the inherited cancelCommand runs it too. At an owned income business
    // the collector takes its income and moves on to the next one of the block, or to the nearest cash depot when
    // there is none; at a depot (an HQ or a collection centre) it hands the money over and starts the next round;
    // otherwise it heads for the next business of the block. A dead collector is reported lost; one with no business
    // left to visit retires. Returns the result of the last call on each path.
    finishCommand() {
      this.resetPositionHistory();
      if (!(this.actor as CCharacter).isAlive()) {
        return this.reportCollectorLost();
      }
      if (this.destination === 0) {
        return this.scheduleNextBusinessOrRetire();
      }
      const distance = (this.actor as CCharacter).getDistanceTo(this.destination);
      const distanceFp = fromDouble(distance);  // float32 value, exact
      const one = fromInt32(1);
      // 1.0 < distance, or unordered: not there
      if (x87LtOrUnordered(one, distanceFp)) {
        return this.scheduleNextBusinessOrRetire();
      }
      if (this.destination.getKind() === KIND.HQ) {
        return this.depositAndStartNextRound();
      }
      if (this.destination.getKind() === KIND.BUSINESS &&
          (this.destination as CBusinessBuilding).getBusinessCategory() === BUSINESS_CATEGORY.COLLECTION_CENTER) {
        return this.depositAndStartNextRound();
      }
      if (this.destination.getKind() !== KIND.BUSINESS) {
        return this.scheduleNextBusinessOrRetire();
      }
      const targetOwner = this.destination.getOwner();
      const actorOwner = (this.actor as CCharacter).getOwner();
      if (targetOwner !== actorOwner) {
        return this.scheduleNextBusinessOrRetire();
      }
      const income = (this.destination as CBusinessBuilding).collectIncome();
      (this.actor as CCharacter).addCarriedMoney(income);
      if (this.isCollectorStarted === 0) {
        this.isCollectorStarted = 1;
        this.collectionBlock.onCollectorStarted(this.actor as CCharacter);
      }
      this.destination = this.findNextIncomeBusinessInBlock();
      if (this.destination === 0) {
        this.destination = this.findNearestCashDepot();
      }
      // Detach the actor from the map object hosting it.
      const actor = this.actor as CCharacter;
      actor.getHostObject().removeOccupant(actor);
      return this.scheduleNextStep();
    }

    // Part of finishCommand in the original (the blocks at 0x428ec2 and 0x428f20, which do the same).
    /** Heads for the next income business of the block, rescanning it from the start once; retires if none is left. */
    scheduleNextBusinessOrRetire() {
      this.destination = this.findNextIncomeBusinessInBlock();
      if (this.destination === 0) {
        this.blockScanIndex = 0;
        this.destination = this.findNextIncomeBusinessInBlock();
        if (this.destination === 0) {
          return this.retire();
        }
      }
      return this.scheduleNextStep();
    }

    // Part of finishCommand in the original (0x428f90 and its inline copies).
    /** Schedules the next movement step one game hour (getBaseTimeInterval()) from now. */
    scheduleNextStep() {
      const now = this.world.getGameTimeValue();
      const interval = getBaseTimeInterval();
      const wakeTime = (now + interval) | 0;
      return this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, (wakeTime >>> 0));
    }

    // Part of finishCommand in the original (0x428f42).
    /** Retires the collector: frees its record in the block, finishes the order and removes the unit. */
    retire() {
      const owner = (this.actor as CCharacter).getOwner();
      this.collectionBlock.removeCollectorEntry(owner);
      super.finishCommand();
      (this.actor as CCharacter).markForRemoval();
      this.world.addToCategoryList(this.actor as CCharacter, WORLD_LIST.DELETE_QUEUE);
      return this.world.unregisterObject(this.actor as CCharacter);
    }

    // Part of finishCommand in the original (0x428fcc).
    /** The collector died: tells the block, then finishes the order. */
    reportCollectorLost() {
      this.collectionBlock.onCollectorLost(this.actor as CCharacter);
      return super.finishCommand();
    }

    // Part of finishCommand in the original (0x428fe6).
    /**
     * At a cash depot: hands the carried money to the owner, heals the collector fully and starts the next round
     * at the first income business of the block (or retires if there is none).
     */
    depositAndStartNextRound() {
      const money = (this.actor as CCharacter).getCarriedMoney();
      const player = (this.actor as CCharacter).getOwner() as CPlayer;
      player.addIncome(money);
      (this.actor as CCharacter).clearCarriedMoney();
      const maxHp = (this.actor as CCharacter).getMaxHitPoints();
      (this.actor as CCharacter).setCurrentHp(maxHp);
      this.blockScanIndex = 0;
      this.destination = this.findNextIncomeBusinessInBlock();
      if (this.destination === 0) {
        return this.retire();
      }
      let nextRound = 0;
      // Detach the actor from the map object hosting it.
      const actor = this.actor as CCharacter;
      actor.getHostObject().removeOccupant(actor);
      const now = this.world.getGameTimeValue();
      const quarterWeek = getMinutesPerWeek() >>> 2;
      // The next round starts a quarter week after the current one, or one game hour (getBaseTimeInterval())
      // from now if that moment has already passed.
      const roundEnd = addGameTime(this.collectionRoundTime.value, quarterWeek >>> 0);
      if (isUnsignedGreater((roundEnd >>> 0), now) === 0) {
        const interval = getBaseTimeInterval() >>> 0;
        nextRound = addGameTime(this.world.getGameTimeValue(), interval) >>> 0;
      } else {
        const quarterWeekAgain = getMinutesPerWeek() >>> 2;
        nextRound = addGameTime(this.collectionRoundTime.value, quarterWeekAgain >>> 0) >>> 0;
      }
      this.collectionRoundTime.setValue(nextRound);
      return this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, nextRound);
    }

    // Original: sub_429b00 at 0x429b00
    getFactoryId() {
      return FACTORY_ID.UNIT_ORDER;               // its base CUnitOrderCommand's id
    }

    // Original: sub_429146 at 0x429146
    // Scans the block's cells starting at blockScanIndex for a business (KIND.BUSINESS) owned by the actor's owner
    // whose business type has a non-zero income (BUSINESS_TYPES[type].income). Returns it or 0.
    /** Scans block cells from the scan index for the next owned business with income; returns it or 0. */
    findNextIncomeBusinessInBlock(): CBusinessBuilding | 0 {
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
        const obj = this.world.getObjectById(objId) as CStaticObject;
        this.blockScanIndex = ((this.blockScanIndex + 1) << 16) >> 16;
        if (obj.getKind() !== KIND.BUSINESS) {
          continue;
        }
        const business = obj as CBusinessBuilding;
        const objOwner = business.getOwner();
        const actorOwner = (this.actor as CCharacter).getOwner();
        if (objOwner !== actorOwner) {
          continue;
        }
        const bizType = business.getBusinessType();
        if (BUSINESS_TYPES[bizType].income === 0) {
          continue;
        }
        return business;
      }
    }

    // Original: sub_429221 at 0x429221
    // Iterates WORLD_LIST.BUILDINGS and returns the object nearest to the actor among those owned by the actor's owner
    // whose kind is KIND.HQ, or KIND.BUSINESS with business category COLLECTION_CENTER. Returns 0 if none is nearer
    // than 10000.0.
    /** Returns the owner's HQ or collection centre nearest the actor (under 10000), or 0. */
    findNearestCashDepot() {
      let bestDist = toFloat32(fromDouble(FAR_DISTANCE));
      let best: CBusinessBuilding | CHotelHQ | 0 = 0;
      const list = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
      let obj = list.seek(LIST_OP.FIRST, 0);
      if (!obj) {
        return best;
      }
      do {
        const objOwner = obj.getOwner();
        const actorOwner = (this.actor as CCharacter).getOwner();
        if (objOwner === actorOwner) {
          let match = false;
          if (obj.getKind() === KIND.HQ) {
            match = true;
          } else if (obj.getKind() === KIND.BUSINESS) {
            if ((obj as CBusinessBuilding).getBusinessCategory() === BUSINESS_CATEGORY.COLLECTION_CENTER) {
              match = true;
            }
          }
          if (match) {
            const distance = (this.actor as CCharacter).getDistanceTo(obj);
            const distanceFp = fromDouble(distance);
            const dist = toFloat32(distanceFp);
            if (x87Lt(distanceFp, fromDouble(bestDist))) {
              bestDist = toFloat32(fromDouble(dist));
              best = obj;
            }
          }
        }
        obj = list.seek(LIST_OP.NEXT, 0);
      } while (obj);
      return best;
    }

    // Original: sub_428cf0 at 0x428cf0
    /** Constructor (CCollectorCommand). */
    initCollectorCommand(world: CWorld, area: CBlockBase, actor: CCharacter): this {
      // The order's initial target is the map object hosting the actor; mode 0.
      const host = actor.getHostObject();
      this.initUnitOrderCommand(world, host, actor, ORDER_ACTION.MOVE);
      this.collectionRoundTime.clearValue();
      setClass(this, CCollectorCommand);
      this.blockScanIndex = 0;
      this.collectionBlock = area;
      this.world = world;
      this.actor = actor;
      this.collectionRoundTime.setValue(this.world.getGameTimeValue());
      this.isCollectorStarted = 0;
      return this;
    }
}

