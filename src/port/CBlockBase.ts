// CBlockBase — vtable 0x47caa8, base CStaticObject, size 0x64 (StaticBuildings.md "CBlockBase").
// Own fields: cellRangeX (+0x44) (i32: lo16 = min x, hi16 = max x), cellRangeY (+0x48) (i32: lo16 = min y, hi16 = max y),
// collectorRecords (+0x4c) = embedded CCollectorList (vtable 0x47ca98, CList at +0x4), favourCooldownUntil (+0x60) = embedded CPtr { field_0x0 }.
// Strict port of: sub_41fba0, sub_41fc15, sub_41fd70, sub_41fda0, sub_41fe20, sub_41fe80, sub_41fef0,
// sub_41ff60, sub_420112, sub_420150, sub_420960, sub_420970, sub_420980, sub_420990, sub_4209a0,
// sub_4209c0, sub_4209d0, sub_4209f0, sub_420a00, sub_420b30.
// Helper (not an original function): the two dwords of a double stored with `fstp qword [ebp-0x38]`
// and reloaded as `mov edx,[ebp-0x34]; mov eax,[ebp-0x38]` (returns [lo, hi]).
// <imports>
import { ro_f64 } from "../runtime/image.js";
import { int16 } from "../runtime/mem.js";
import { fromDouble, mul, toDouble } from "../runtime/x87.js";
import { CCharacter, CCollectorCommand, CCollectorList, CPtr, CCollectorRecord, CStaticObject, randomBelow, setClass } from "./classes.ts";
import { crtDoubleToUint32, crtLoadDouble, crtUint32ToDouble } from "./crt.js";
import { getMinutesPerWeek } from "./free_402000.js";
import { addGameTime } from "./free_402d20.js";
import { getMinutesPerDay, isUnsignedLess } from "./free_41bf1c.js";
// </imports>
import type { CAIPlayer, CBusinessBuilding, CWorld } from "./classes.ts";

const qwordView = new DataView(new ArrayBuffer(8));
function qwordHalves(x: any) {
  qwordView.setFloat64(0, x, true);
  return [qwordView.getUint32(0, true) >>> 0, qwordView.getUint32(4, true) >>> 0];
}

// vtable 0x47caa8
export class CBlockBase extends CStaticObject {
    // Original: sub_41fba0 at 0x41fba0
    // vtable slot +0x24 (0x47caa8 / 0x47cf28). __thiscall (ecx = this), plain `ret` (0x41fc14), no stack slots.
    onAddedToWorld() {
      const nowBuf = new CPtr();    // [ebp-0x18] stack CPtr (decision X2 / X3)
      const delayBuf = new CPtr();    // [ebp-0x14] stack CPtr
      const wakeBuf = new CPtr();    // [ebp-0x10] stack CPtr
      const zeroBuf = new CPtr();     // [ebp-0xc] stack CPtr
      const resultBuf = new CPtr();     // [ebp-0x8] stack CPtr
      const minutesPerWeek = getMinutesPerWeek();
      // world, not read per _abi.json
      const delay = randomBelow(minutesPerWeek);
      // stays as sub_402d20's 2nd cdecl slot
      const delayTime = delayBuf.setValue(int16(delay)).value;
      const now = this.world.copyGameTimeTo(nowBuf).value;
      const wakeTime = addGameTime(now, delayTime);
      const wakeValue = wakeBuf.setValue(wakeTime).value;
      this.world.scheduleEvent(this, 1, wakeValue);
      const s1b = zeroBuf.setValue(0).value;
      return this.favourCooldownUntil.setValueAndCopyTo(resultBuf, s1b);
    }

    // Original: sub_41fc15 at 0x41fc15
    // vtable slot +0x178. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41fd6c): s0 = object (esi).
    /** Registers the building owner's money collector, spawning a type-7 unit from HQ if absent. */
    ensureCollectorFor(building: CBusinessBuilding) {
      const timeBuf = new CPtr();    // [ebp-0x14] stack CPtr (decision X2 / X3)
      const zeroBuf = new CPtr();    // [ebp-0x10] stack CPtr
      const copyBuf = new CPtr();     // [ebp-0xc] stack CPtr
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
      // CCollectorList contains, ret 4
      rc = records.containsObjectId(rc);
      if (rc !== 0) {
        return rc;
      }
      edi = new CCollectorRecord().initCollectorRecord();
      let collector = new CCharacter();
      const owner = building.getOwner();     // sub_42a150 4th slot
      // sub_42a150 3rd slot
      const hqOwner = building.getOwner();
      const hq = this.findHeadquartersOfOwner(hqOwner);
      const spawnCell = this.world.findFreeRoadCellNearObject(hq);
      collector = collector.initCharacter(this.world, spawnCell, 7, owner);
      this.world.registerObject(collector);
      let command = new CCollectorCommand().initCollectorCommand(this.world, this, collector);
      const gameTime = this.world.copyGameTimeTo(timeBuf).value;
      this.world.scheduleEvent(command, 1, gameTime);
      // (X9: if operator new(0x18) returned NULL the original writes through NULL here)
      edi.ownerId = ownerId;
      rc = collector.getObjectId();
      edi.collectorId = int16(rc);
      edi.collectorActive = 1;
      edi.unknown14 = 0;
      const zeroTime = zeroBuf.setValue(0).value;
      edi.timeStamp.setValueAndCopyTo(copyBuf, zeroTime);
      // CCollectorList insert, ret 8
      return records.insert(8, edi);
    }

    // Original: sub_41fd70 at 0x41fd70
    // vtable slot +0x17c. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41fd9b): s0 = object.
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
    // vtable slot +0x180. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41fdec / 0x41fe19): s0 = object (edi).
    /** Marks the collector record inactive and stamps the time, starting its respawn delay. */
    onCollectorLost(collector: CCharacter) {
      const nowBuf = new CPtr();     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const resultBuf = new CPtr();     // [ebp-0x8] stack CPtr
      const records = this.collectorRecords;
      // CCollectorList iterate, op 4 = first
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
        // iterate, op 5 = next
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
    // vtable slot +0x184. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41fe6c / 0x41fe7c): s0 = object (edi).
    /** Marks the record of this collector unit active (flag = 1). */
    onCollectorStarted(collector: CCharacter) {
      const records = this.collectorRecords;
      // CCollectorList iterate, op 4 = first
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
        // iterate, op 5 = next
        record = records.seek(5, 0);
        if (record === 0) {
          return record;
        }
      }
      record.collectorActive = 1;
      return collectorId;
    }

    // Original: sub_41fe80 at 0x41fe80
    // vtable slot +0x188. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = object.
    /** Collector-active flag for the building owner's record (1 when none). */
    getCollectorStatusFor(building: CBusinessBuilding) {
      const owner = building.getOwner();
      if (owner === 0) {
        return 1;
      }
      const records = this.collectorRecords;
      // CCollectorList iterate, op 4 = first
      let record = records.seek(4, 0);
      if (record === 0) {
        return 1;
      }
      for (;;) {
        const ownerId = owner.getObjectId();
        if ((ownerId & 0xffff) === (record.ownerId & 0xffff)) {
          return record.collectorActive;
        }
        // iterate, op 5 = next
        record = records.seek(5, 0);
        if (record === 0) {
          return 1;                           // mov eax, 1; ret 4
        }
      }
    }

    // Original: sub_41ff60 at 0x41ff60
    // vtable slot +0x2c. __thiscall (ecx = this), 1 stack slot (ret 4 @0x41ffc7); s0 is never read.
    onTimerEvent(eventCode: number) {
      const periodBuf = new CPtr();    // [ebp-0x28] stack CPtr (decision X2 / X3)
      const nowBuf = new CPtr();    // [ebp-0x24] stack CPtr
      const dueBuf = new CPtr();    // [ebp-0x20] stack CPtr
      const schedNowBuf = new CPtr();    // [ebp-0x18] stack CPtr
      const nextNowBuf = new CPtr();    // [ebp-0x14] stack CPtr
      const nextPeriodBuf = new CPtr();    // [ebp-0x10] stack CPtr
      const nextWakeBuf = new CPtr();     // [ebp-0xc] stack CPtr
      const records = this.collectorRecords;
      // CCollectorList iterate, op 4 = first
      let record = records.seek(4, 0);
      if (record !== 0) {
        do {
          // X1: dword push of the 16-bit item field (i32-arg16 in _layouts.json); passed as the narrow field.
          const owner = this.world.getObjectById(record.ownerId);
          // X1: dword push of the 16-bit item field (i32-arg16 in _layouts.json); passed as the narrow field.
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
              // sub_420b10's 2nd cdecl slot
              const t1 = this.world.copyGameTimeTo(nowBuf).field_0x0;
              const minutesPerWeek = getMinutesPerWeek();
              // (sub_402d20's 2nd cdecl slot)
              const u1 = periodBuf.setValue(minutesPerWeek).field_0x0;
              // item CPtr value, sub_402d20's 1st slot
              const u0 = record.timeStamp.field_0x0;
              const dueTime = addGameTime(u0, u1);
              const t0 = dueBuf.setValue(dueTime).field_0x0;
              // cdecl: (t0 <u t1)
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
          // iterate, op 5 = next
          record = records.seek(5, 0);
        } while (record !== 0);
      }
      const nextPeriod = getMinutesPerWeek();
      // sub_402d20 2nd slot
      const nextDelay = nextPeriodBuf.setValue(nextPeriod).value;
      const nextNow = this.world.copyGameTimeTo(nextNowBuf).value;
      const nextWake = addGameTime(nextNow, nextDelay);
      const s2b = nextWakeBuf.setValue(nextWake).value;
      this.world.scheduleEvent(this, 1, s2b);
      return 1;
    }

    // Original: sub_420112 at 0x420112
    // vtable slot +0x18c. __thiscall (ecx = this), plain `ret` (0x42014e). Returns 1 if this->favourCooldownUntil (+0x60) <= now (unsigned).
    /** True when the block's game-time deadline (+0x60) has passed. */
    isBlockTimerExpired() {
      const nowBuf = new CPtr();     // [ebp-0x4] stack CPtr (decision X2 / X3)
      const cooldownEnd = this.favourCooldownUntil.getValue();
      const nowPtr = this.world.copyGameTimeTo(nowBuf);
      const now = nowPtr.getValue();
      if ((cooldownEnd >>> 0) <= (now >>> 0)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_420150 at 0x420150
    // vtable slot +0x98. __thiscall (ecx = this), 2 stack slots (ret 8 @0x420298): s0 = event code (read as int16),
    // s1 = object (esi). _abi.json returns: none (every path ends at 0x420293 without a final eax write of its own).
    handleNotification(eventCode: any, sender: any) {
      if (int16(eventCode) !== 1) {
        return;                               // eax not set: original returns caller's stale eax
      }
      if (sender === 0) {
        return;                               // eax not set: original returns caller's stale eax
      }
      if (!this.isBlockTimerExpired()) {
        return;                               // eax not set: original returns caller's stale eax (_abi.json none)
      }
      if (sender.spendFavoursFor(0x1c)) {
        const nowPtr1 = new CPtr();  // [ebp-0x30] stack CPtr (decision X2 / X3)
        const durPtr1 = new CPtr();  // [ebp-0x2c] stack CPtr
        const endPtr1 = new CPtr();  // [ebp-0x28] stack CPtr
        const outPtr1 = new CPtr();  // [ebp-0x24] stack CPtr
        let minutes = getMinutesPerWeek();
        minutes = (minutes + minutes) | 0;
        // sub_402d20 2nd slot
        const duration = durPtr1.setValue(minutes).field_0x0;
        const now = this.world.copyGameTimeTo(nowPtr1).field_0x0;
        const eax_2 = addGameTime(now, duration);
        const v = endPtr1.setValue(eax_2).field_0x0;
        this.favourCooldownUntil.setValueAndCopyTo(outPtr1, v);
        return;
      }
      if (sender.spendFavoursFor(0x19)) {
        const nowPtr2 = new CPtr();  // [ebp-0x20] stack CPtr (decision X2 / X3)
        const durPtr2 = new CPtr();  // [ebp-0x1c] stack CPtr
        const endPtr2 = new CPtr();  // [ebp-0x18] stack CPtr
        const outPtr2 = new CPtr();  // [ebp-0x14] stack CPtr
        const minutes = getMinutesPerWeek();
        // sub_402d20 2nd slot
        const duration = durPtr2.setValue(minutes).field_0x0;
        const now = this.world.copyGameTimeTo(nowPtr2).field_0x0;
        const eax_2 = addGameTime(now, duration);
        const v = endPtr2.setValue(eax_2).field_0x0;
        this.favourCooldownUntil.setValueAndCopyTo(outPtr2, v);
        return;
      }
      if (sender.spendFavoursFor(0x15)) {
        const nowPtr3 = new CPtr();  // [ebp-0x10] stack CPtr (decision X2 / X3)
        const durPtr3 = new CPtr();   // [ebp-0xc] stack CPtr
        const endPtr3 = new CPtr();   // [ebp-0x8] stack CPtr
        const outPtr3 = new CPtr();   // [ebp-0x4] stack CPtr
        const dayMinutes = getMinutesPerDay();
        // (double)(uint32)eax in EDX:EAX; fld qword EDX:EAX -> ST0
        const st0 = crtLoadDouble(crtUint32ToDouble(dayMinutes));
        // read-only float64 3.5, _globals.md B.1
        const scaled = toDouble(mul(st0, fromDouble(ro_f64(0x47b654))));
        const [lo, hi] = qwordHalves(scaled);
        const eax_2 = crtDoubleToUint32(hi, lo);
        // sub_402d20 2nd slot
        const duration = durPtr3.setValue(eax_2).field_0x0;
        const now = this.world.copyGameTimeTo(nowPtr3).field_0x0;
        const endTime = addGameTime(now, duration);
        const v = endPtr3.setValue(endTime).field_0x0;
        this.favourCooldownUntil.setValueAndCopyTo(outPtr3, v);
      }
      return;                                 // _abi.json returns none: eax = last callee's result
    }

    // Original: sub_420960 at 0x420960
    // vtable slot +0x0 (GetKind); no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getKind() {
      return 3;
    }

    // Original: sub_420970 at 0x420970
    // vtable slot +0xc; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getPlacementKind() {
      return 0;
    }

    // Original: sub_420980 at 0x420980
    // vtable slot +0x64; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getFootprintSize() {
      return 0;
    }

    // Original: sub_420990 at 0x420990
    // vtable slot +0x68; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getSpriteId() {
      return 0;
    }

    // Original: sub_4209a0 at 0x4209a0
    // vtable slot +0x74. __thiscall (ecx = this), 1 stack slot (ret 4 @0x4209b3). this->owner (+0x14) = s0.
    setOwner(owner: any) {
      this.owner = owner;
      return owner;
    }

    // Original: sub_4209c0 at 0x4209c0
    // vtable slot +0x16c; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getDistrictClass() {
      return 1;
    }

    // Original: sub_4209d0 at 0x4209d0
    // vtable slot +0x170 (0x47caa8, 0x47cf28). __thiscall (ecx = this), plain `ret` (0x4209e3). _abi.json returns
    // edx:eax → [eax, edx]: edx = [this+0x48] (0x4209da), eax = [this+0x44] (0x4209dd), rect {x0,x1,y0,y1}.
    // vt+0x170 sites that reach it (receiver always a CCityBlock; proofs there) read both halves: sub_429146 @0x42915a,
    // sub_42d8d0 @0x42d99c/0x42ddd8/0x42de91/0x42e036/0x42e11a/0x42e2e9, sub_42f540 @0x42f659, sub_445a10 @0x445b2e.
    // No other vt+0x170 site can reach a CBlockBase/CCityBlock: 0x4024a9 (this = CResidentialBuilding, sub_402490 is
    // slot +0x2c of 0x475790 only), 0x40256a (world list 0 = CHotelHQ 0x41511f / CBusinessBuilding 0x420e15 only),
    // 0x40b6dc/0x40b6ee (only via 0x40b387 when vt+0x94 != 0; block +0x94 = sub_4029d0 returns 0), 0x423be4..0x423e02
    // (CCop +0x40 = the CPoliceStation this pushed @0x429c88/0x429caf), 0x429ce1/0x429cf0 (this = CPoliceStation),
    // 0x430e7a/0x430e87, 0x461ff7 (world list 1 = CCharacter/CCadillac only, CGameScreen_part6.js @0x410a56), 0x43bae9
    // (grid-cell occupant: vt+0xc == 1 classes only; blocks return 0 via sub_420970), 0x402f56/0x40300e (dead, X6).
    /** Returns the block's cell rectangle {x0,x1,y0,y1} as two packed dwords. */
    getBlockRect() {
      let eax = this;
      const rangeY = eax.cellRangeY;
      eax = eax.cellRangeX;
      return [eax, rangeY];
    }

    // Original: sub_4209f0 at 0x4209f0
    // vtable slot +0x174; 1 stack slot (ret 4 @0x4209f6), unread; Q1: vtable-slot target, takes ecx (arg1, unread).
    /** Ground sprite index for a cell of this block from the block-type table. */
    getCellSpriteIndex(packedCell: any) {
      return 0;
    }

    // Original: sub_420a00 at 0x420a00
    // vtable slot +0x190; no inputs; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    /** Returns the city block type index 0..37 (0 for the base class). */
    getBlockType() {
      return 0;
    }

    // Original: sub_41fef0 at 0x41fef0
    // Non-slot method (thiscall-inferred). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = owner (edi).
    // Returns the first world object of kind 9 whose [vt+0x78] equals s0, else 0.
    /** Returns the first world object of kind 9 (HQ) owned by owner, else 0. */
    findHeadquartersOfOwner(owner: CAIPlayer) {
      // call sub_43aef0 (ret 4: consumes only the
      // last push 0). Stack sharing: the push 4 (0x41feff) and push 0 (0x41fefd) stay on the stack and become
      // the two slots of the [vt+0x0] call at 0x41ff14.
      const list = this.world.getCategoryList(0);
      let obj = list.seek(4, 0);   // iterate, op 4 = first
      if (obj === 0) {
        return 0;
      }
      for (;;) {
        if (obj.getKind() === 9) {
          if (obj.getOwner() === owner) {
            return obj;
          }
        }
        // iterate, op 5 = next
        obj = list.seek(5, 0);
        if (obj === 0) {
          return 0;                           // xor eax, eax; ret 4
        }
      }
    }

    // Original: sub_420b30 at 0x420b30
    // Ctor (world, packedPos). __thiscall (ecx = this), 2 stack slots (ret 8 @0x420b6a).
    // Does not initialise cellRangeX (+0x44) / cellRangeY (+0x48) (StaticBuildings.md; set by the CCityBlock ctor sub_420312).
    /** Constructor (CBlockBase). */
    initBlockBase(world: CWorld, packedPos: number): any {
      // CStaticObject ctor, ret 8
      this.initStaticObject(world, packedPos);
      const records = this.collectorRecords;             // embedded CCollectorList
      records.items.initList();              // CList ctor
      setClass(records, CCollectorList);
      this.favourCooldownUntil.clearValue();
      setClass(this, CBlockBase);
      return this;
    }






}

