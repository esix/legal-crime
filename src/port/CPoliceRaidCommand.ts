// A police raid on a business (base CMovementCommand): spawns a police car at the nearest police station,
// drives it to the business, rerolls the business type, then drives back. When paid for with favours
// (params[0] != 0) the cost depends on the district and the business value tier.
// Original: vtable 0x4859d0, size 0x6c, factory id 0x21.
// <imports>
import { G } from "../runtime/globals.ts";
import { ult } from "../runtime/mem.ts";
import { fromDouble, toFloat32, x87Lt } from "../runtime/x87.ts";
import { playGameSound, postGameMessage, stopGameSound } from "./app.ts";
import { getBusinessValueTier } from "./cityMap.ts";
import { CMovementCommand, CPoliceCar, FACTORY_EVENT, MOVEMENT_EVENT, setClass } from "./classes.ts";
import { getBaseTimeInterval } from "./gameTime.ts";
import { DISTRICT_CLASS, FACTORY_ID, FAR_DISTANCE, FAVOUR, LIST_OP, MESSAGE_KIND, WORLD_LIST } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CBusinessBuilding, CPoliceStation, CWorld } from "./classes.ts";
// </imports>

// The favour a raid paid with favours costs, by business value tier (getBusinessValueTier), for a business in the
// slums and in the middle-class district. Other districts and tiers cost nothing.
const RAID_FAVOURS_SLUM = [FAVOUR.RAID_SLUM_TIER0, FAVOUR.RAID_SLUM_TIER1, FAVOUR.RAID_SLUM_TIER2];
const RAID_FAVOURS_MIDDLE_CLASS = [FAVOUR.RAID_MIDDLE_TIER0, FAVOUR.RAID_MIDDLE_TIER1];

/** Values of raidPhase. */
const RAID_PHASE = {
    /** The car drives to the business. */
    DRIVE_TO_TARGET: 1,
    /** The car is at the business: finishCommand moved to this phase and scheduled POLICE_RAID_EVENT.ARRIVED. */
    AT_TARGET: 2,
    /** The car drives back to the police station; its arrival ends the raid. */
    RETURN: 3,
} as const;

/** Timer event codes of CPoliceRaidCommand (besides FACTORY_EVENT.EXECUTE and MOVEMENT_EVENT.STEP). */
const POLICE_RAID_EVENT = {
    /** The car has arrived at the business: announce the raid and wait. */
    ARRIVED: 3,
    /** Reroll the business type and drive back to the police station. */
    REROLL: 4,
} as const;

// vtable 0x4859d0
export class CPoliceRaidCommand extends CMovementCommand {
    declare policeCar: CPoliceCar | 0;      // created at the start
    declare policeStation: CPoliceStation | 0;  // found at the start (0 when there is none)
    declare raidTarget: CBusinessBuilding | 0;  // the target business, from the start
    declare raidPhase: number;              // RAID_PHASE
    // Original: sub_4304d0 at 0x4304d0
    getFactoryId() {
      return FACTORY_ID.POLICE_RAID;
    }

    // Original: sub_445cf1 at 0x445cf1
    // Returns the object of WORLD_LIST.POLICE_STATIONS with the smallest distance to the raid target (strictly
    // below 10000.0f), or 0.
    /** Returns the police station nearest the raid target, within 10000. */
    findNearestPoliceStation() {
      let best: CPoliceStation | 0 = 0;
      let bestDist = toFloat32(fromDouble(FAR_DISTANCE));
      const list = this.world.getCategoryList(WORLD_LIST.POLICE_STATIONS);
      let station = list.seek(LIST_OP.FIRST, 0);
      if (station === 0) {
        return best;
      }
      do {
        const distance = (this.raidTarget as CBusinessBuilding).getDistanceTo(station);
        const distanceFp = fromDouble(distance);  // float32 value, exact
        const dist = toFloat32(distanceFp);
        if (x87Lt(distanceFp, fromDouble(bestDist))) {
          bestDist = toFloat32(fromDouble(dist));
          best = station;
        }
        station = list.seek(LIST_OP.NEXT, 0);
      } while (station !== 0);
      return best;
    }

    // Original: sub_445d72 at 0x445d72
    // Execute. FACTORY_EVENT.EXECUTE starts the raid, POLICE_RAID_EVENT.ARRIVED = the car arrived at the business,
    // POLICE_RAID_EVENT.REROLL = reroll the business type and drive back to the police station.
    onTimerEvent(eventCode: number) {
      const code = (eventCode << 16) >> 16;
      if (code === FACTORY_EVENT.EXECUTE) {
        const target = this.world.getObjectById(this.targetId(0)) as CBusinessBuilding | 0;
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
          const isLowDistrict = ult(district, DISTRICT_CLASS.MIDDLE_CLASS) ? 1 : 0;   // SLUM
          // (The original tests each district and tier in turn; at most one of the tests matches.)
          let favour: number | undefined;
          if (isLowDistrict !== 0) {
            favour = RAID_FAVOURS_SLUM[tier];
          } else if (district === DISTRICT_CLASS.MIDDLE_CLASS) {
            favour = RAID_FAVOURS_MIDDLE_CLASS[tier];
          }
          if (favour !== undefined) {
            if (!player.spendFavoursFor(favour)) {
              return 1;
            }
          }
        }
        if (this.param(0) !== 0) {
          playGameSound(0x1d, 0);                    // slot 0x1d has no wave file, so this is silent
        }
        const business = this.destination as CBusinessBuilding;
        this.raidTarget = business;
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(business);
        this.raidPhase = RAID_PHASE.DRIVE_TO_TARGET;
        // The original assumes a station exists; with none, the next call throws.
        const station = this.findNearestPoliceStation() as CPoliceStation;
        this.policeStation = station;
        const spawnCell = this.world.findFreeUnrestrictedRoadCellNearObject(station);
        const car = new CPoliceCar().initPoliceCar(this.world, spawnCell);
        this.policeCar = car;
        this.world.registerObject(car);
        (this.policeCar as CPoliceCar).setMinimapFlash(1);
        playGameSound(SOUND.POLICE_S, 1);
        this.actor = this.policeCar;
        return super.onTimerEvent(eventCode);
      }
      if (code === MOVEMENT_EVENT.STEP) {
        return super.onTimerEvent(eventCode);
      }
      if (code === POLICE_RAID_EVENT.ARRIVED) {
        stopGameSound(SOUND.POLICE_S);
        const owner = (this.raidTarget as CBusinessBuilding).getOwner();
        const localPlayer = this.world.getLocalPlayer();
        if (owner === localPlayer) {
          playGameSound(SOUND.POLICE_RAID, 0);
          const msg = G.stringTable.getString(TEXT_GROUP.POLICE_COMMANDS, 0);   // "Cops raid your business !"
          const pos = (this.raidTarget as CBusinessBuilding).getPosition();
          postGameMessage(MESSAGE_KIND.WARNING, pos, msg);
        }
        const now = this.world.getGameTimeValue();
        const interval = getBaseTimeInterval();
        const delay = Math.imul(interval, 0xf);
        const wakeTime = (now + delay) | 0;
        const wake = wakeTime >>> 0;
        this.world.scheduleEvent(this, POLICE_RAID_EVENT.REROLL, wake);
        return 1;
      }
      if (code !== POLICE_RAID_EVENT.REROLL) {
        return 1;
      }
      (this.raidTarget as CBusinessBuilding).rerollBusinessType();
      this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation as CPoliceStation);
      this.raidPhase = RAID_PHASE.RETURN;
      (this.policeCar as CPoliceCar).setMinimapFlash(0);
      return super.onTimerEvent(eventCode);
    }

    // Original: sub_446060 at 0x446060
    finishCommand() {
      if (this.raidPhase === RAID_PHASE.DRIVE_TO_TARGET) {
        this.raidPhase = RAID_PHASE.AT_TARGET;
        const now = this.world.getGameTimeValue();
        const wake = now >>> 0;
        return this.world.scheduleEvent(this, POLICE_RAID_EVENT.ARRIVED, wake);
      }
      super.finishCommand();
      this.world.unregisterObject(this.policeCar as CPoliceCar);
      return this.world.addToCategoryList(this.policeCar as CPoliceCar, WORLD_LIST.DELETE_QUEUE);
    }

    // Original: sub_4303d0 at 0x4303d0
    // Default constructor, used by the object factory.
    /** Default constructor (CPoliceRaidCommand). */
    initPoliceRaidCommandDefault(): this {
      this.initMovementCommandDefault();
      setClass(this, CPoliceRaidCommand);
      return this;
    }

    // Original: sub_445ca4 at 0x445ca4
    /** Constructor (CPoliceRaidCommand). */
    initPoliceRaidCommand(world: CWorld, target: CBusinessBuilding, payWithFavours: number): this {
      this.initMovementCommand(world);
      setClass(this, CPoliceRaidCommand);
      this.allocArgLists(0, 1, 1);               // one target id, one param
      this.destination = target;
      this.raidPhase = RAID_PHASE.DRIVE_TO_TARGET;
      const id = target.getObjectId();
      this.setTargetId(0, id);
      this.setParam(0, payWithFavours);
      return this;
    }
}

