// Base of city blocks: keeps one money-collector record per player owning a business in the block (respawning
// collectors weekly) and the cooldown after favours are spent on the block. Base CStaticObject.
// cellRangeX / cellRangeY are packed ranges: low 16 bits min, high 16 bits max.
// Original: vtable 0x47caa8, size 0x64.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { fromDouble, mul, toDouble } from "../runtime/x87.ts";
import { CCharacter, CCollectorCommand, CCollectorList, CCollectorRecord, CStaticObject, FACTORY_EVENT, randomBelow, setClass } from "./classes.ts";
import { crtDoubleToUint32, crtLoadDouble, crtUint32ToDouble } from "./crt.ts";
import { addGameTime, getMinutesPerDay, getMinutesPerWeek } from "./gameTime.ts";
import { BLOCK_COMMAND } from "./hudIds.ts";
import { DISTRICT_CLASS, FAVOUR, KIND, LIST_INSERT, LIST_OP, PLACEMENT_KIND, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { isUnsignedLess } from "./math.ts";
// </imports>
import type { CBusinessBuilding, CHotelHQ, CListNode, CPlayer, CPtr, CWorld } from "./classes.ts";

/** Timer event codes of CBlockBase (onTimerEvent does not read the code). */
const BLOCK_EVENT = {
    /** The weekly collector check. */
    COLLECTOR_CHECK: 1,
} as const;

// Favour cooldown after FAVOUR.BROWNOUT_HALF_WEEK, in days (double 3.5).
const FAVOUR_15_COOLDOWN_DAYS = 3.5;

// The two dwords [lo, hi] of a double, as the original reloads a stored qword.
const qwordView = new DataView(new ArrayBuffer(8));
function qwordHalves(x: number) {
  qwordView.setFloat64(0, x, true);
  return [qwordView.getUint32(0, true) >>> 0, qwordView.getUint32(4, true) >>> 0];
}

// vtable 0x47caa8
export class CBlockBase extends CStaticObject {
    declare cellRangeX: number;
    declare cellRangeY: number;
    declare collectorRecords: CCollectorList;
    declare favourCooldownUntil: CPtr;

    // Original: sub_41fba0 at 0x41fba0
    // Schedules the first collector check at a random time within the next week.
    onAddedToWorld() {
      const minutesPerWeek = getMinutesPerWeek();
      const delay = randomBelow(minutesPerWeek);
      const delayTime = (int16(delay)) >>> 0;
      const now = this.world.getGameTimeValue();
      const wakeTime = addGameTime(now, delayTime);
      const wakeValue = wakeTime >>> 0;
      this.world.scheduleEvent(this, BLOCK_EVENT.COLLECTOR_CHECK, wakeValue);
      this.favourCooldownUntil.setValue(0);     // (the original returns a pointer to a temporary copy of the time; no caller reads it)
    }

    // Original: sub_41fc15 at 0x41fc15
    /** Registers the building owner's money collector, spawning a UNIT_TYPE.COLLECTOR unit from HQ if absent. */
    ensureCollectorFor(building: CBusinessBuilding) {
      if (building.getOwner() === 0) {
        return 0;
      }
      if (this.findHeadquartersOfOwner(building.getOwner()) === 0) {
        return 0;
      }
      const ownerObjectId = (building.getOwner() as CPlayer).getObjectId();
      const ownerId = int16(ownerObjectId);
      const records = this.collectorRecords;
      const existing = records.containsObjectId(ownerObjectId);
      if (existing !== 0) {
        return existing;
      }
      const record = new CCollectorRecord().initCollectorRecord();
      let collector = new CCharacter();
      const owner = building.getOwner() as CPlayer;
      const hqOwner = building.getOwner();
      const hq = this.findHeadquartersOfOwner(hqOwner) as CHotelHQ;
      const spawnCell = this.world.findFreeRoadCellNearObject(hq);
      collector = collector.initCharacter(this.world, spawnCell, UNIT_TYPE.COLLECTOR, owner);
      this.world.registerObject(collector);
      const command = new CCollectorCommand().initCollectorCommand(this.world, this, collector);
      const gameTime = this.world.getGameTimeValue();
      this.world.scheduleEvent(command, FACTORY_EVENT.EXECUTE, gameTime);
      record.ownerId = ownerId;
      record.collectorId = int16(collector.getObjectId());
      record.collectorActive = 1;
      record.unknown14 = 0;
      record.timeStamp.setValue(0);
      return records.insert(LIST_INSERT.BACK, record);
    }

    // Original: sub_41fd70 at 0x41fd70
    /** Removes the player's collector record from the block's list. */
    // The player is the collector's owner; the original reads it without a NULL test.
    removeCollectorEntry(player: CPlayer | 0) {
      const playerId = (player as CPlayer).getObjectId();
      const records = this.collectorRecords;
      let result: number | CListNode | undefined = records.containsObjectId(playerId);
      if (result !== 0) {
        result = records.removeCurrent();       // remove cursor item
      }
      return result;
    }

    // Original: sub_41fda0 at 0x41fda0
    /** Marks the collector record inactive and stamps the time, starting its respawn delay. */
    onCollectorLost(collector: CCharacter) {
      const records = this.collectorRecords;
      // op 4 = first
      let record = records.seek(LIST_OP.FIRST, 0);
      if (record === 0) {
        return record;
      }
      let collectorId;
      for (;;) {
        collectorId = collector.getObjectId();
        if ((collectorId & 0xffff) === (record.collectorId & 0xffff)) {
          break;
        }
        // op 5 = next
        record = records.seek(LIST_OP.NEXT, 0);
        if (record === 0) {
          return record;
        }
      }
      record.collectorActive = 0;
      const now = this.world.getGameTimeValue();
      record.timeStamp.setValue(now);           // (the original returns a pointer to a temporary copy of the time; no caller reads it)
      return;
    }

    // Original: sub_41fe20 at 0x41fe20
    /** Marks the record of this collector unit active (flag = 1). */
    onCollectorStarted(collector: CCharacter) {
      const records = this.collectorRecords;
      // op 4 = first
      let record = records.seek(LIST_OP.FIRST, 0);
      if (record === 0) {
        return record;
      }
      let collectorId;
      for (;;) {
        collectorId = collector.getObjectId();
        if ((collectorId & 0xffff) === (record.collectorId & 0xffff)) {
          break;
        }
        // op 5 = next
        record = records.seek(LIST_OP.NEXT, 0);
        if (record === 0) {
          return record;
        }
      }
      record.collectorActive = 1;
      return collectorId;
    }

    // Original: sub_41fe80 at 0x41fe80
    /** Collector-active flag for the building owner's record (1 when none). */
    getCollectorStatusFor(building: CBusinessBuilding) {
      const owner = building.getOwner();
      if (owner === 0) {
        return 1;
      }
      const records = this.collectorRecords;
      // op 4 = first
      let record = records.seek(LIST_OP.FIRST, 0);
      if (record === 0) {
        return 1;
      }
      for (;;) {
        const ownerId = owner.getObjectId();
        if ((ownerId & 0xffff) === (record.ownerId & 0xffff)) {
          return record.collectorActive;
        }
        // op 5 = next
        record = records.seek(LIST_OP.NEXT, 0);
        if (record === 0) {
          return 1;
        }
      }
    }

    // Original: sub_41ff60 at 0x41ff60
    // Weekly: drops records of dead owners and respawns collectors lost more than a week ago. The event code is
    // never read.
    onTimerEvent(eventCode: number) {
      const records = this.collectorRecords;
      // op 4 = first
      let record = records.seek(LIST_OP.FIRST, 0);
      if (record !== 0) {
        do {
          const owner = this.world.getObjectById(record.ownerId) as CPlayer | 0;
          let collector = this.world.getObjectById(record.collectorId) as CCharacter | 0;
          if (owner === 0 || !owner.isAlive()) {
            records.removeCurrent();         // remove cursor item
          } else {
            let skip = false;
            if (collector !== 0) {
              if (collector.isAlive()) {
                skip = true;
              }
            }
            if (!skip) {
              const now = this.world.getGameTimeValue();
              const minutesPerWeek = getMinutesPerWeek();
              const week = minutesPerWeek >>> 0;
              const lostTime = record.timeStamp.value;
              const dueTime = addGameTime(lostTime, week);
              const due = dueTime >>> 0;
              // unsigned due < now
              if (isUnsignedLess(due, now)) {
                collector = new CCharacter();
                const hq = this.findHeadquartersOfOwner(owner) as CHotelHQ;   // the original assumes the owner still has an HQ
                const spawnCell = this.world.findFreeRoadCellNearObject(hq);
                collector = collector.initCharacter(this.world, spawnCell, UNIT_TYPE.COLLECTOR, owner);
                this.world.registerObject(collector);
                const command = new CCollectorCommand().initCollectorCommand(this.world, this, collector);
                const startTime = this.world.getGameTimeValue();
                this.world.scheduleEvent(command, FACTORY_EVENT.EXECUTE, startTime);
                const collectorId = collector.getObjectId();
                record.collectorId = int16(collectorId);
              }
            }
          }
          // op 5 = next
          record = records.seek(LIST_OP.NEXT, 0);
        } while (record !== 0);
      }
      const nextPeriod = getMinutesPerWeek();
      const nextDelay = nextPeriod >>> 0;
      const nextNow = this.world.getGameTimeValue();
      const nextWake = addGameTime(nextNow, nextDelay);
      const nextWakeValue = nextWake >>> 0;
      this.world.scheduleEvent(this, BLOCK_EVENT.COLLECTOR_CHECK, nextWakeValue);
      return 1;
    }

    // Original: sub_420112 at 0x420112
    // Returns 1 if favourCooldownUntil <= now (unsigned).
    /** True when the block's game-time deadline has passed. */
    isBlockTimerExpired() {
      const cooldownEnd = this.favourCooldownUntil.getValue();
      const now = this.world.getGameTimeValue();
      if ((cooldownEnd >>> 0) <= (now >>> 0)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_420150 at 0x420150
    // On BLOCK_COMMAND.BROWNOUT, once the cooldown has expired, the sender tries to spend the favours
    // BROWNOUT_TWO_WEEKS, BROWNOUT_ONE_WEEK, then BROWNOUT_HALF_WEEK; the first that succeeds sets a cooldown of two
    // weeks, one week or 3.5 days. Returns nothing.
    handleNotification(eventCode: number, sender: CPlayer | 0) {
      if (int16(eventCode) !== BLOCK_COMMAND.BROWNOUT) {
        return;                               // the original returns a stale value
      }
      if (sender === 0) {
        return;                               // the original returns a stale value
      }
      if (!this.isBlockTimerExpired()) {
        return;                               // the original returns a stale value
      }
      if (sender.spendFavoursFor(FAVOUR.BROWNOUT_TWO_WEEKS)) {
        let minutes = getMinutesPerWeek();
        minutes = (minutes + minutes) | 0;
        const duration = minutes >>> 0;
        const now = this.world.getGameTimeValue();
        const v = addGameTime(now, duration) >>> 0;
        this.favourCooldownUntil.setValue(v);
        return;
      }
      if (sender.spendFavoursFor(FAVOUR.BROWNOUT_ONE_WEEK)) {
        const minutes = getMinutesPerWeek();
        const duration = minutes >>> 0;
        const now = this.world.getGameTimeValue();
        const v = addGameTime(now, duration) >>> 0;
        this.favourCooldownUntil.setValue(v);
        return;
      }
      if (sender.spendFavoursFor(FAVOUR.BROWNOUT_HALF_WEEK)) {
        const dayMinutes = getMinutesPerDay();
        // (double)(uint32) dayMinutes, loaded as an X87 value
        const dayMinutesX87 = crtLoadDouble(crtUint32ToDouble(dayMinutes));
        const scaled = toDouble(mul(dayMinutesX87, fromDouble(FAVOUR_15_COOLDOWN_DAYS)));
        const [lo, hi] = qwordHalves(scaled);
        const duration = crtDoubleToUint32(hi, lo) >>> 0;
        const now = this.world.getGameTimeValue();
        const endTime = addGameTime(now, duration);
        const v = endTime >>> 0;
        this.favourCooldownUntil.setValue(v);
      }
      return;                                 // the original returns the last callee's result
    }

    // Original: sub_420960 at 0x420960
    getKind() {
      return KIND.EMPTY_LOT;
    }

    // Original: sub_420970 at 0x420970
    getPlacementKind(): number {
      return PLACEMENT_KIND.NONE;
    }

    // Original: sub_420980 at 0x420980
    getFootprintSize() {
      return 0;
    }

    // Original: sub_420990 at 0x420990
    getSpriteId() {
      return 0;
    }

    // Original: sub_4209a0 at 0x4209a0
    setOwner(owner: CPlayer | 0) {
      this.owner = owner;
      return owner;
    }

    // Original: sub_4209c0 at 0x4209c0
    getDistrictClass(): number {
      return DISTRICT_CLASS.MIDDLE_CLASS;
    }

    // Original: sub_4209d0 at 0x4209d0
    // Returns [cellRangeX, cellRangeY] (a 64-bit return in the original); every caller reads both halves.
    /** Returns the block's cell rectangle {x0,x1,y0,y1} as two packed dwords. */
    getBlockRect() {
      return [this.cellRangeX, this.cellRangeY];
    }

    // Original: sub_4209f0 at 0x4209f0
    /** Ground sprite index for a cell of this block from the block-type table. */
    getCellSpriteIndex(packedCell: number) {
      return 0;
    }

    // Original: sub_41fef0 at 0x41fef0
    /** Returns the first world object of KIND.HQ owned by owner, else 0. */
    findHeadquartersOfOwner(owner: CPlayer | 0): CHotelHQ | 0 {
      const list = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
      let candidate = list.seek(LIST_OP.FIRST, 0);   // op 4 = first
      if (candidate === 0) {
        return 0;
      }
      for (;;) {
        if (candidate.getKind() === KIND.HQ) {
          if (candidate.getOwner() === owner) {
            return candidate as CHotelHQ;
          }
        }
        // op 5 = next
        candidate = list.seek(LIST_OP.NEXT, 0);
        if (candidate === 0) {
          return 0;
        }
      }
    }

    // Original: sub_420b30 at 0x420b30
    // Does not initialise cellRangeX / cellRangeY (the CCityBlock constructor sets them).
    /** Constructor (CBlockBase). */
    initBlockBase(world: CWorld, packedPos: number): this {
      this.initStaticObject(world, packedPos);
      const records = this.collectorRecords;             // embedded CCollectorList
      records.items.initList();              // CList ctor
      setClass(records, CCollectorList);
      this.favourCooldownUntil.clearValue();
      setClass(this, CBlockBase);
      return this;
    }

}

