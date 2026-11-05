// The order driving a money collector: it walks the owned income businesses of one city block
// (collectionBlock), collects their income, and carries the money to the nearest HQ or collection centre.
// Extends CUnitOrderCommand. Not created by the command factory; getFactoryId reports 0x17 like its base.
// Original: vtable 0x483dc0, size 0x70.
// <imports>
import { NULL, highInt16, idiv32, int16, irem32, pack16 } from "../runtime/mem.ts";
import { fromDouble, toFloat32, x87Lt } from "../runtime/x87.ts";
import { CPtr, CUnitOrderCommand, MOVEMENT_EVENT, ORDER_ACTION, isWithinOneCell, setClass } from "./classes.ts";
import { BUSINESS_TYPES } from "./gameData.ts";
import { addGameTime, getMinutesPerHour, getMinutesPerWeek } from "./gameTime.ts";
import { BUSINESS_CATEGORY, FACTORY_ID, FAR_DISTANCE, KIND, LIST_OP, WORLD_LIST } from "./ids.ts";
import { isUnsignedGreater } from "./math.ts";
// </imports>
import type { CBlockBase, CBusinessBuilding, CCharacter, CHotelHQ, CPlayer, CStaticObject, CWorld } from "./classes.ts";

// vtable 0x483dc0
export class CCollectorCommand extends CUnitOrderCommand {
    collectionBlock: CBlockBase = NULL;   // +0x60 set by the constructor, never cleared
    blockScanIndex = 0;                   // +0x64 int16, next cell of the block to look at
    collectionRoundTime = new CPtr();     // +0x68 CPtr
    isCollectorStarted = 0;               // +0x6c int16
    // Original: sub_428d62 at 0x428d62
    // The arrival hook (see CMovementCommand); the inherited cancelCommand runs it too. At an owned income business
    // the collector takes its income and moves on to the next one of the block, or to the nearest cash depot when
    // there is none; at a depot (an HQ or a collection centre) it hands the money over and starts the next round;
    // otherwise it heads for the next business of the block. A dead collector is reported lost; one with no business
    // left to visit retires.
    finishCommand() {
      this.resetPositionHistory();
      if (!(this.actor as CCharacter).isAlive()) {
        this.reportCollectorLost();
        return;
      }
      if (this.destination === 0) {
        this.scheduleNextBusinessOrRetire();
        return;
      }
      if (!isWithinOneCell(this.actor as CCharacter, this.destination)) {
        this.scheduleNextBusinessOrRetire();
        return;
      }
      if (this.destination.getKind() === KIND.HQ) {
        this.depositAndStartNextRound();
        return;
      }
      if (this.destination.getKind() === KIND.BUSINESS &&
          (this.destination as CBusinessBuilding).getBusinessCategory() === BUSINESS_CATEGORY.COLLECTION_CENTER) {
        this.depositAndStartNextRound();
        return;
      }
      if (this.destination.getKind() !== KIND.BUSINESS) {
        this.scheduleNextBusinessOrRetire();
        return;
      }
      const targetOwner = this.destination.getOwner();
      const actorOwner = (this.actor as CCharacter).getOwner();
      if (targetOwner !== actorOwner) {
        this.scheduleNextBusinessOrRetire();
        return;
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
      this.scheduleNextStep();
    }

    // Part of finishCommand in the original (the blocks at 0x428ec2 and 0x428f20, which do the same).
    /** Heads for the next income business of the block, rescanning it from the start once; retires if none is left. */
    scheduleNextBusinessOrRetire() {
      this.destination = this.findNextIncomeBusinessInBlock();
      if (this.destination === 0) {
        this.blockScanIndex = 0;
        this.destination = this.findNextIncomeBusinessInBlock();
        if (this.destination === 0) {
          this.retire();
          return;
        }
      }
      this.scheduleNextStep();
    }

    // Part of finishCommand in the original (0x428f90 and its inline copies).
    /** Schedules the next movement step one game hour (getMinutesPerHour()) from now. */
    scheduleNextStep() {
      const now = this.world.getGameTimeValue();
      const interval = getMinutesPerHour();
      const wakeTime = (now + interval) | 0;
      this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, (wakeTime >>> 0));
    }

    // Part of finishCommand in the original (0x428f42).
    /** Retires the collector: frees its record in the block, finishes the order and removes the unit. */
    retire() {
      const owner = (this.actor as CCharacter).getOwner();
      this.collectionBlock.removeCollectorEntry(owner);
      super.finishCommand();
      (this.actor as CCharacter).markForRemoval();
      this.world.addToCategoryList(this.actor as CCharacter, WORLD_LIST.DELETE_QUEUE);
      this.world.unregisterObject(this.actor as CCharacter);
    }

    // Part of finishCommand in the original (0x428fcc).
    /** The collector died: tells the block, then finishes the order. */
    reportCollectorLost() {
      this.collectionBlock.onCollectorLost(this.actor as CCharacter);
      super.finishCommand();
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
        this.retire();
        return;
      }
      let nextRound = 0;
      // Detach the actor from the map object hosting it.
      const actor = this.actor as CCharacter;
      actor.getHostObject().removeOccupant(actor);
      const now = this.world.getGameTimeValue();
      const quarterWeek = getMinutesPerWeek() >>> 2;
      // The next round starts a quarter week after the current one, or one game hour (getMinutesPerHour())
      // from now if that moment has already passed.
      const roundEnd = addGameTime(this.collectionRoundTime.value, quarterWeek >>> 0);
      if (isUnsignedGreater((roundEnd >>> 0), now) === 0) {
        const interval = getMinutesPerHour() >>> 0;
        nextRound = addGameTime(this.world.getGameTimeValue(), interval) >>> 0;
      } else {
        const quarterWeekAgain = getMinutesPerWeek() >>> 2;
        nextRound = addGameTime(this.collectionRoundTime.value, quarterWeekAgain >>> 0) >>> 0;
      }
      this.collectionRoundTime.setValue(nextRound);
      this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, nextRound);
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
      const x0 = int16(rectX);
      const y0 = int16(rectY);
      const width = int16(highInt16(rectX) - x0 + 1);
      const height = int16(highInt16(rectY) - y0 + 1);
      const cellCount = width * height;
      for (;;) {
        if (!(this.blockScanIndex < cellCount)) {
          return 0;
        }
        const index = this.blockScanIndex;
        const cellX = irem32(index, width, 0x4291ab) + x0;
        const cellY = idiv32(index, width, 0x4291b9) + y0;
        const cellPos = pack16(cellX, cellY);        // x in the low 16 bits, y in the high 16 bits
        const objId = this.world.getCellObjectId(cellPos);
        const obj = this.world.getObjectById(objId) as CStaticObject;
        this.blockScanIndex = int16(this.blockScanIndex + 1);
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
    // than 10000.0. The same nearest-object search as findNearestPoliceStation (CPoliceStation.ts), with its own
    // filter.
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
      // The order's initial target is the map object hosting the actor.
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

