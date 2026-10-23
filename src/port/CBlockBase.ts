// Base of city blocks: keeps one money-collector record per player owning a business in the block (respawning
// collectors weekly) and the cooldown after favours are spent on the block. Base CStaticObject.
// cellRangeX / cellRangeY are packed ranges: low 16 bits min, high 16 bits max.
// Original: vtable 0x47caa8, size 0x64.
// <imports>
import { int16 } from "../runtime/mem.js";
import { fromDouble, mul, toDouble } from "../runtime/x87.js";
import { CCharacter, CCollectorCommand, CCollectorList, CCollectorRecord, CPtr, CStaticObject, randomBelow, setClass } from "./classes.ts";
import { crtDoubleToUint32, crtLoadDouble, crtUint32ToDouble } from "./crt.js";
import { addGameTime, getMinutesPerDay, getMinutesPerWeek } from "./gameTime.js";
import { isUnsignedLess } from "./math.js";
// </imports>
import type { CAIPlayer, CBusinessBuilding, CWorld } from "./classes.ts";

// Favour cooldown after favour action 0x15, in days (double 3.5).
const FAVOUR_15_COOLDOWN_DAYS = 3.5;

// The two dwords [lo, hi] of a double, as the original reloads a stored qword.
const qwordView = new DataView(new ArrayBuffer(8));
function qwordHalves(x: any) {
  qwordView.setFloat64(0, x, true);
  return [qwordView.getUint32(0, true) >>> 0, qwordView.getUint32(4, true) >>> 0];
}

// vtable 0x47caa8
export class CBlockBase extends CStaticObject {
    // Original: sub_41fba0 at 0x41fba0
    // Schedules the first collector check at a random time within the next week.
    onAddedToWorld() {
      const nowBuf = new CPtr();
      const delayBuf = new CPtr();
      const wakeBuf = new CPtr();
      const zeroBuf = new CPtr();
      const resultBuf = new CPtr();
      const minutesPerWeek = getMinutesPerWeek();
      const delay = randomBelow(minutesPerWeek);
      const delayTime = delayBuf.setValue(int16(delay)).value;
      const now = this.world.copyGameTimeTo(nowBuf).value;
      const wakeTime = addGameTime(now, delayTime);
      const wakeValue = wakeBuf.setValue(wakeTime).value;
      this.world.scheduleEvent(this, 1, wakeValue);
      const s1b = zeroBuf.setValue(0).value;
      return this.favourCooldownUntil.setValueAndCopyTo(resultBuf, s1b);
    }

    // Original: sub_41fc15 at 0x41fc15
    /** Registers the building owner's money collector, spawning a type-7 unit from HQ if absent. */
    ensureCollectorFor(building: CBusinessBuilding) {
      const timeBuf = new CPtr();
      const zeroBuf = new CPtr();
      const copyBuf = new CPtr();
      let rc = building.getOwner();
      if (rc === 0) {
        return rc;
      }
      rc = building.getOwner();
      rc = this.findHeadquartersOfOwner(rc);
      if (rc === 0) {
        return rc;
      }
      let edi = building.getOwner();
      rc = edi.getObjectId();
      const ownerId = int16(rc);
      const records = this.collectorRecords;
      rc = records.containsObjectId(rc);
      if (rc !== 0) {
        return rc;
      }
      edi = new CCollectorRecord().initCollectorRecord();
      let collector = new CCharacter();
      const owner = building.getOwner();
      const hqOwner = building.getOwner();
      const hq = this.findHeadquartersOfOwner(hqOwner);
      const spawnCell = this.world.findFreeRoadCellNearObject(hq);
      collector = collector.initCharacter(this.world, spawnCell, 7, owner);
      this.world.registerObject(collector);
      let command = new CCollectorCommand().initCollectorCommand(this.world, this, collector);
      const gameTime = this.world.copyGameTimeTo(timeBuf).value;
      this.world.scheduleEvent(command, 1, gameTime);
      edi.ownerId = ownerId;
      rc = collector.getObjectId();
      edi.collectorId = int16(rc);
      edi.collectorActive = 1;
      edi.unknown14 = 0;
      const zeroTime = zeroBuf.setValue(0).value;
      edi.timeStamp.setValueAndCopyTo(copyBuf, zeroTime);
      return records.insert(8, edi);
    }

    // Original: sub_41fd70 at 0x41fd70
    /** Removes the player's collector record from the block's list. */
    removeCollectorEntry(player: any) {
      let result = player.getObjectId();
      const records = this.collectorRecords;
      result = records.containsObjectId(result);
      if (result !== 0) {
        result = records.removeCurrent();       // remove cursor item
      }
      return result;
    }

    // Original: sub_41fda0 at 0x41fda0
    /** Marks the collector record inactive and stamps the time, starting its respawn delay. */
    onCollectorLost(collector: CCharacter) {
      const nowBuf = new CPtr();
      const resultBuf = new CPtr();
      const records = this.collectorRecords;
      // op 4 = first
      let record = records.seek(4, 0);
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
        record = records.seek(5, 0);
        if (record === 0) {
          return record;
        }
      }
      record.collectorActive = 0;
      const now = this.world.copyGameTimeTo(nowBuf).value;
      return record.timeStamp.setValueAndCopyTo(resultBuf, now);
    }

    // Original: sub_41fe20 at 0x41fe20
    /** Marks the record of this collector unit active (flag = 1). */
    onCollectorStarted(collector: CCharacter) {
      const records = this.collectorRecords;
      // op 4 = first
      let record = records.seek(4, 0);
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
        record = records.seek(5, 0);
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
      let record = records.seek(4, 0);
      if (record === 0) {
        return 1;
      }
      for (;;) {
        const ownerId = owner.getObjectId();
        if ((ownerId & 0xffff) === (record.ownerId & 0xffff)) {
          return record.collectorActive;
        }
        // op 5 = next
        record = records.seek(5, 0);
        if (record === 0) {
          return 1;
        }
      }
    }

    // Original: sub_41ff60 at 0x41ff60
    // Weekly: drops records of dead owners and respawns collectors lost more than a week ago. The event code is
    // never read.
    onTimerEvent(eventCode: number) {
      const periodBuf = new CPtr();
      const nowBuf = new CPtr();
      const dueBuf = new CPtr();
      const schedNowBuf = new CPtr();
      const nextNowBuf = new CPtr();
      const nextPeriodBuf = new CPtr();
      const nextWakeBuf = new CPtr();
      const records = this.collectorRecords;
      // op 4 = first
      let record = records.seek(4, 0);
      if (record !== 0) {
        do {
          const owner = this.world.getObjectById(record.ownerId);
          let collector = this.world.getObjectById(record.collectorId);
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
              const t1 = this.world.copyGameTimeTo(nowBuf).field_0x0;
              const minutesPerWeek = getMinutesPerWeek();
              const u1 = periodBuf.setValue(minutesPerWeek).field_0x0;
              const u0 = record.timeStamp.field_0x0;
              const dueTime = addGameTime(u0, u1);
              const t0 = dueBuf.setValue(dueTime).field_0x0;
              // unsigned t0 < t1
              if (isUnsignedLess(t0, t1)) {
                collector = new CCharacter();
                const hq = this.findHeadquartersOfOwner(owner);
                const spawnCell = this.world.findFreeRoadCellNearObject(hq);
                collector = collector.initCharacter(this.world, spawnCell, 7, owner);
                this.world.registerObject(collector);
                let command = new CCollectorCommand().initCollectorCommand(this.world, this, collector);
                const now = this.world.copyGameTimeTo(schedNowBuf).field_0x0;
                this.world.scheduleEvent(command, 1, now);
                const collectorId = collector.getObjectId();
                record.collectorId = int16(collectorId);
              }
            }
          }
          // op 5 = next
          record = records.seek(5, 0);
        } while (record !== 0);
      }
      const nextPeriod = getMinutesPerWeek();
      const nextDelay = nextPeriodBuf.setValue(nextPeriod).value;
      const nextNow = this.world.copyGameTimeTo(nextNowBuf).value;
      const nextWake = addGameTime(nextNow, nextDelay);
      const s2b = nextWakeBuf.setValue(nextWake).value;
      this.world.scheduleEvent(this, 1, s2b);
      return 1;
    }

    // Original: sub_420112 at 0x420112
    // Returns 1 if favourCooldownUntil <= now (unsigned).
    /** True when the block's game-time deadline has passed. */
    isBlockTimerExpired() {
      const nowBuf = new CPtr();
      const cooldownEnd = this.favourCooldownUntil.getValue();
      const nowPtr = this.world.copyGameTimeTo(nowBuf);
      const now = nowPtr.getValue();
      if ((cooldownEnd >>> 0) <= (now >>> 0)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_420150 at 0x420150
    // On event 1, once the cooldown has expired, the sender tries to spend favours 0x1c, 0x19, then 0x15; the first
    // that succeeds sets a cooldown of two weeks, one week or 3.5 days. Returns nothing.
    handleNotification(eventCode: any, sender: any) {
      if (int16(eventCode) !== 1) {
        return;                               // the original returns a stale value
      }
      if (sender === 0) {
        return;                               // the original returns a stale value
      }
      if (!this.isBlockTimerExpired()) {
        return;                               // the original returns a stale value
      }
      if (sender.spendFavoursFor(0x1c)) {
        const nowPtr1 = new CPtr();
        const durPtr1 = new CPtr();
        const endPtr1 = new CPtr();
        const outPtr1 = new CPtr();
        let minutes = getMinutesPerWeek();
        minutes = (minutes + minutes) | 0;
        const duration = durPtr1.setValue(minutes).field_0x0;
        const now = this.world.copyGameTimeTo(nowPtr1).field_0x0;
        const eax_2 = addGameTime(now, duration);
        const v = endPtr1.setValue(eax_2).field_0x0;
        this.favourCooldownUntil.setValueAndCopyTo(outPtr1, v);
        return;
      }
      if (sender.spendFavoursFor(0x19)) {
        const nowPtr2 = new CPtr();
        const durPtr2 = new CPtr();
        const endPtr2 = new CPtr();
        const outPtr2 = new CPtr();
        const minutes = getMinutesPerWeek();
        const duration = durPtr2.setValue(minutes).field_0x0;
        const now = this.world.copyGameTimeTo(nowPtr2).field_0x0;
        const eax_2 = addGameTime(now, duration);
        const v = endPtr2.setValue(eax_2).field_0x0;
        this.favourCooldownUntil.setValueAndCopyTo(outPtr2, v);
        return;
      }
      if (sender.spendFavoursFor(0x15)) {
        const nowPtr3 = new CPtr();
        const durPtr3 = new CPtr();
        const endPtr3 = new CPtr();
        const outPtr3 = new CPtr();
        const dayMinutes = getMinutesPerDay();
        // (double)(uint32) dayMinutes, loaded as an X87 value
        const st0 = crtLoadDouble(crtUint32ToDouble(dayMinutes));
        const scaled = toDouble(mul(st0, fromDouble(FAVOUR_15_COOLDOWN_DAYS)));
        const [lo, hi] = qwordHalves(scaled);
        const eax_2 = crtDoubleToUint32(hi, lo);
        const duration = durPtr3.setValue(eax_2).field_0x0;
        const now = this.world.copyGameTimeTo(nowPtr3).field_0x0;
        const endTime = addGameTime(now, duration);
        const v = endPtr3.setValue(endTime).field_0x0;
        this.favourCooldownUntil.setValueAndCopyTo(outPtr3, v);
      }
      return;                                 // the original returns the last callee's result
    }

    // Original: sub_420960 at 0x420960
    getKind() {
      return 3;
    }

    // Original: sub_420970 at 0x420970
    getPlacementKind() {
      return 0;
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
    setOwner(owner: any) {
      this.owner = owner;
      return owner;
    }

    // Original: sub_4209c0 at 0x4209c0
    getDistrictClass() {
      return 1;
    }

    // Original: sub_4209d0 at 0x4209d0
    // Returns [cellRangeX, cellRangeY] (a 64-bit return in the original); every caller reads both halves.
    /** Returns the block's cell rectangle {x0,x1,y0,y1} as two packed dwords. */
    getBlockRect() {
      let eax = this;
      const rangeY = eax.cellRangeY;
      eax = eax.cellRangeX;
      return [eax, rangeY];
    }

    // Original: sub_4209f0 at 0x4209f0
    /** Ground sprite index for a cell of this block from the block-type table. */
    getCellSpriteIndex(packedCell: any) {
      return 0;
    }

    // Original: sub_420a00 at 0x420a00
    /** Returns the city block type index 0..37 (0 for the base class). */
    getBlockType() {
      return 0;
    }

    // Original: sub_41fef0 at 0x41fef0
    /** Returns the first world object of kind 9 (HQ) owned by owner, else 0. */
    findHeadquartersOfOwner(owner: CAIPlayer) {
      const list = this.world.getCategoryList(0);
      let obj = list.seek(4, 0);   // op 4 = first
      if (obj === 0) {
        return 0;
      }
      for (;;) {
        if (obj.getKind() === 9) {
          if (obj.getOwner() === owner) {
            return obj;
          }
        }
        // op 5 = next
        obj = list.seek(5, 0);
        if (obj === 0) {
          return 0;
        }
      }
    }

    // Original: sub_420b30 at 0x420b30
    // Does not initialise cellRangeX / cellRangeY (the CCityBlock constructor sets them).
    /** Constructor (CBlockBase). */
    initBlockBase(world: CWorld, packedPos: number): any {
      this.initStaticObject(world, packedPos);
      const records = this.collectorRecords;             // embedded CCollectorList
      records.items.initList();              // CList ctor
      setClass(records, CCollectorList);
      this.favourCooldownUntil.clearValue();
      setClass(this, CBlockBase);
      return this;
    }

}

