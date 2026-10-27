// A police raid on a business (base CMovementCommand): spawns a police car at the nearest police station,
// drives it to the business, rerolls the business type, then drives back. When paid for with favours
// (params[0] != 0) the cost depends on the district and the business value tier.
// Original: vtable 0x4859d0, size 0x6c, factory id 0x21.
// <imports>
import { G } from "../runtime/globals.ts";
import { ult } from "../runtime/mem.js";
import { fcomSW, fromDouble, toFloat32 } from "../runtime/x87.js";
import { playGameSound, postGameMessage, stopGameSound } from "./app.js";
import { getBusinessValueTier } from "./cityMap.js";
import { CCommand, CMovementCommand, CPoliceCar, setClass } from "./classes.ts";
import { getBaseTimeInterval } from "./gameTime.js";
import type { CBusinessBuilding, CPoliceStation, CWorld } from "./classes.ts";
// </imports>

// Initial "nearest so far" distance of the police station search (float32).
const FAR_DISTANCE = 10000;

// vtable 0x4859d0
export class CPoliceRaidCommand extends CMovementCommand {
    declare policeCar: CPoliceCar | 0;      // created at the start
    declare policeStation: CPoliceStation | 0;  // found at the start (0 when there is none)
    declare raidTarget: CBusinessBuilding | 0;  // the target business, from the start
    declare raidPhase: number;              // 1..3
    // Original: sub_4304d0 at 0x4304d0
    getFactoryId() {
      return 0x21;
    }

    // Original: sub_445cf1 at 0x445cf1
    // Returns the object of world list 0xd with the smallest distance to the raid target (strictly below
    // 10000.0f), or 0.
    /** Returns the police station (world list 0xd) nearest the actor, within 10000. */
    findNearestPoliceStation() {
      let best: CPoliceStation | 0 = 0;
      let bestDist = toFloat32(fromDouble(FAR_DISTANCE));
      const list = this.world.getCategoryList(0xd);
      let station = list.seek(4, 0);
      if (station === 0) {
        return best;
      }
      do {
        const distance = (this.raidTarget as CBusinessBuilding).getDistanceTo(station);
        const st0 = fromDouble(distance);  // float32 value, exact
        const dist = toFloat32(st0);
        const sw = fcomSW(st0, fromDouble(bestDist));
        // dist < bestDist (C0 set, not unordered)
        if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
          bestDist = toFloat32(fromDouble(dist));
          best = station;
        }
        station = list.seek(5, 0);
      } while (station !== 0);
      return best;
    }

    // Original: sub_445d72 at 0x445d72
    // Execute. Event 1 starts the raid, 3 = the car arrived at the business, 4 = reroll the business type
    // and drive back to the police station.
    onTimerEvent(eventCode: any) {
      const code = (eventCode << 16) >> 16;
      if (code === 1) {
        const target = this.world.getObjectById(this.targetId(0));
        this.destination = target;
        if (!target) {
          return 1;
        }
        if (!target.isAlive()) {
          return 1;
        }
        if (this.param(0) !== 0) {
          const district = (this.destination as CBusinessBuilding).getDistrictClass();
          const bizType = (this.destination as CBusinessBuilding).getBusinessType();
          const tier = getBusinessValueTier(bizType);
          const player = this.getIssuingPlayer();
          if (!player) {
            return 1;
          }
          const isLowDistrict = ult(district, 1) ? 1 : 0;
          if (isLowDistrict !== 0) {
            if (tier === 0) {
              if (!player.spendFavoursFor(0x26)) {
                return 1;
              }
            }
          }
          if (isLowDistrict !== 0) {
            if (tier === 1) {
              if (!player.spendFavoursFor(0x2b)) {
                return 1;
              }
            }
          }
          if (isLowDistrict !== 0) {
            if (tier === 2) {
              if (!player.spendFavoursFor(0x2f)) {
                return 1;
              }
            }
          }
          if (district === 1) {
            if (tier === 0) {
              if (!player.spendFavoursFor(0x32)) {
                return 1;
              }
            }
          }
          if (district === 1) {
            if (tier === 1) {
              if (!player.spendFavoursFor(0x35)) {
                return 1;
              }
            }
          }
        }
        if (this.param(0) !== 0) {
          playGameSound(0x1d, 0);
        }
        const business = this.destination as CBusinessBuilding;
        this.raidTarget = business;
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(business);
        this.raidPhase = 1;
        // The original assumes a station exists (every map has one); with none, the next call throws.
        const station = this.findNearestPoliceStation() as CPoliceStation;
        this.policeStation = station;
        const spawnCell = this.world.findFreeUnrestrictedRoadCellNearObject(station);
        let car = new CPoliceCar().initPoliceCar(this.world, spawnCell);
        this.policeCar = car;
        this.world.registerObject(car);
        (this.policeCar as CPoliceCar).setMinimapFlash(1);
        playGameSound(8, 1);
        this.actor = this.policeCar;
        return super.onTimerEvent(eventCode);
      }
      if (code === 0x3ea) {
        return super.onTimerEvent(eventCode);
      }
      if (code === 3) {
        stopGameSound(8);
        const owner = (this.raidTarget as CBusinessBuilding).getOwner();
        const localPlayer = this.world.getLocalPlayer();
        if (owner === localPlayer) {
          playGameSound(0x1a, 0);
          const msg = G.stringTable.getString(0x1c, 0);
          const pos = (this.raidTarget as CBusinessBuilding).getPosition();
          postGameMessage(1, pos, msg);
        }
        const now = this.world.getGameTimeValue();
        const interval = getBaseTimeInterval();
        const delay = Math.imul(interval, 0xf);
        const wakeTime = (now + delay) | 0;
        const wake = wakeTime >>> 0;
        this.world.scheduleEvent(this, 4, wake);
        return 1;
      }
      if (code !== 4) {
        return 1;
      }
      (this.raidTarget as CBusinessBuilding).rerollBusinessType();
      this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation as CPoliceStation);
      this.raidPhase = 3;
      (this.policeCar as CPoliceCar).setMinimapFlash(0);
      return super.onTimerEvent(eventCode);
    }

    // Original: sub_446060 at 0x446060
    finishCommand() {
      if (this.raidPhase === 1) {
        this.raidPhase = 2;
        const now = this.world.getGameTimeValue();
        const wake = now >>> 0;
        return this.world.scheduleEvent(this, 3, wake);
      }
      super.finishCommand();
      this.world.unregisterObject(this.policeCar as CPoliceCar);
      return this.world.addToCategoryList(this.policeCar, 0xf);
    }

    // Original: sub_4303d0 at 0x4303d0
    // Default constructor, used by the object factory.
    /** Default constructor (CPoliceRaidCommand). */
    initPoliceRaidCommandDefault(): any {
      this.initMovementCommandDefault();                        // CMovementCommand default ctor
      setClass(this, CPoliceRaidCommand);
      return this;
    }

    // Original: sub_445ca4 at 0x445ca4
    /** Constructor (CPoliceRaidCommand). */
    initPoliceRaidCommand(world: CWorld, target: CBusinessBuilding, a3: number): any {
      this.initMovementCommand(world);                  // CMovementCommand ctor
      setClass(this, CPoliceRaidCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);               // one target id, one param
      this.destination = target;
      this.raidPhase = 1;
      const id = target.getObjectId();
      this.setTargetId(0, id);
      this.setParam(0, a3);
      return this;
    }
}

