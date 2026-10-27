// Police arrest (extends CMovementCommand, not created by the command factory): a police car leaves the nearest
// police station, drives to the suspect, picks them up and brings them back, where favours may buy them free.
// arrestPhase: 0xa driving to the suspect, 0xb closing in, 0xc returning to the station.
// Original: vtable 0x48da88, size 0x78.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, ule } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32, toFloat32 } from "../runtime/x87.js";
import { playGameSound, postGameMessage, stopGameSound } from "./app.js";
import { CMovementCommand, CPoliceCar, randomBelow, setClass } from "./classes.ts";
import { getBaseTimeInterval, readTickCount } from "./gameTime.js";
import type { CCharacter, CMapObject, CPoliceStation, CUnitOrderCommand, CWorld } from "./classes.ts";
// </imports>

// Initial "nearest so far" distance of the police station search (float32).
const FAR_DISTANCE = 10000;
// The arrest goes on while the police car is within this distance of the suspect (float32).
const ARREST_DISTANCE = 5;

export class CPoliceArrestCommand extends CMovementCommand {
    declare suspect: CCharacter;            // set by the constructor, never cleared
    declare policeCar: CPoliceCar | 0;      // created at the start
    declare policeStation: CPoliceStation | 0;  // found at the start (0 when there is none)
    declare bypassFavours: number;
    declare hasSuspectAboard: number;
    declare arrestPhase: number;            // 0xa, 0xb or 0xc
    declare phaseStartTime: number;
    // Original: sub_446123 at 0x446123
    /** Returns the police station (world list 0xd) nearest the target, within 10000. */
    findNearestPoliceStation() {
      let nearest: CPoliceStation | 0 = 0;
      let bestDist = toFloat32(fromDouble(FAR_DISTANCE));
      let dist = 0;                          // float32
      const stations = this.world.getCategoryList(0xd);
      let station = stations.seek(4, 0);
      if (station === 0) {
        return nearest;
      }
      do {
        const distance = (this.destination as CMapObject).getDistanceTo(station);
        const st0 = fromDouble(distance);
        dist = toFloat32(st0);
        const sw = fcomSW(st0, fromDouble(bestDist));
        // dist < bestDist (C0 set) and not unordered (C2 clear)
        if (!((sw & 0x100) === 0) && !((sw & 0x400) !== 0)) {
          bestDist = toFloat32(fromDouble(dist));
          nearest = station;
        }
        station = stations.seek(5, 0);
      } while (station !== 0);
      return nearest;
    }

    // Original: sub_4461a4 at 0x4461a4
    onTimerEvent(eventCode: any) {
      // Only the low 16 bits of the event are used, also when passed on to the base class.
      const evt = int16(eventCode);
      if (evt === 1) {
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
        return super.onTimerEvent(evt);
      }
      if (evt !== 0x3ea) {
        return 1;
      }
      if (this.arrestPhase === 0xb) {
        const distance = (this.policeCar as CPoliceCar).getDistanceTo(this.suspect);
        const st1 = fromDouble(distance);
        const st0 = fromInt32(1);
        // compare 1.0 with the distance
        const sw = fcomSW(st0, st1);
        let doStop = false;
        if ((sw & 0x100) === 0) {             // C0 clear: distance <= 1.0
          doStop = true;
        } else {
          const now = this.world.getGameTimeValue();
          const deadline = (Math.imul(getBaseTimeInterval(), 0xc) + this.phaseStartTime) | 0;
          if (!ule(now, deadline)) {
            doStop = true;
          }
        }
        if (doStop) {
          this.finishCommand();
          return 1;
        }
      }
      return super.onTimerEvent(evt);
    }

    // Original: sub_4462b4 at 0x4462b4
    // State machine on arrestPhase. 0xa: head for the suspect (or give up if they are more than 5.0 away);
    // 0xb: load the suspect into the police car; otherwise: arrest (or release) the suspect and remove the car.
    finishCommand() {
      this.resetPositionHistory();
      if (this.arrestPhase === 0xa) {
        const distance = (this.policeCar as CPoliceCar).getDistanceTo(this.suspect);
        const st0 = fromDouble(distance);
        const sw = fcomSW(st0, fromDouble(ARREST_DISTANCE));
        // distance > 5.0 (C0 and C3 clear) or unordered (C2 set)
        if ((sw & 0x4100) === 0 || (sw & 0x400) !== 0) {
          stopGameSound(8);
          this.arrestPhase = 0xc;
          this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation as CPoliceStation);
          const timeVal2 = this.world.getGameTimeValue();
          const wake2 = timeVal2 >>> 0;
          return this.world.scheduleEvent(this, 0x3ea, wake2);
        }
        this.arrestPhase = 0xb;
        this.destination = this.suspect;
        this.phaseStartTime = this.world.getGameTimeValue() | 0;
        const timeVal = this.world.getGameTimeValue();
        const wake = timeVal >>> 0;
        return this.world.scheduleEvent(this, 0x3ea, wake);
      }
      if (this.arrestPhase === 0xb) {
        stopGameSound(8);
        const distance2 = (this.policeCar as CPoliceCar).getDistanceTo(this.suspect);
        const st1 = fromDouble(distance2);
        const st0b = fromInt32(1);
        // compare 1.0 with the distance
        const sw2 = fcomSW(st0b, st1);
        if ((sw2 & 0x100) === 0) {            // C0 clear: distance <= 1.0
          const suspectOwner = this.suspect.getOwner();
          const localPlayer = this.world.getLocalPlayer();
          if (suspectOwner === localPlayer) {
            let tick = readTickCount();
            let sign = tick >> 31;
            tick = (tick ^ sign) & 1;
            sign = (sign + tick) | 0;
            if (sign !== 0) {
              playGameSound(0x1b, 0);
            } else {
              playGameSound(0x1c, 0);
            }
          }
          const captive = this.suspect;
          const host = captive.getHostObject();
          host.removeOccupant(captive);
          this.suspect.setHostObject(this.policeCar as CPoliceCar);
          if (this.suspect.getCurrentCommand()) {
            const cmd = this.suspect.getCurrentCommand() as CUnitOrderCommand;
            cmd.cancelCommand();
          }
          this.hasSuspectAboard = 1;
        }
        this.arrestPhase = 0xc;
        this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation as CPoliceStation);
        const timeVal3 = this.world.getGameTimeValue();
        const wake3 = timeVal3 >>> 0;
        return this.world.scheduleEvent(this, 0x3ea, wake3);
      }
      if (this.hasSuspectAboard !== 0) {
        let doArrest = 1;
        const owner = this.suspect.getOwner();
        if (owner && this.bypassFavours === 0) {
          if (owner.hasFavoursFor(0x29)) {
            owner.spendFavoursFor(0x29);
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x46)) {
              doArrest = 0;
            }
          } else if (owner.hasFavoursFor(0x27)) {
            owner.spendFavoursFor(0x27);
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x32)) {
              doArrest = 0;
            }
          } else if (owner.hasFavoursFor(0x24)) {
            owner.spendFavoursFor(0x24);
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x1e)) {
              doArrest = 0;
            }
          }
        }
        if ((doArrest) !== 0) {
          this.suspect.arrest();
        } else {
          const carHost = (this.policeCar as CPoliceCar).getHostObject();
          this.suspect.setHostObject(carHost);
          const s_5c = this.suspect;
          const carHost2 = (this.policeCar as CPoliceCar).getHostObject();
          carHost2.addOccupant(s_5c);
          const carPos = (this.policeCar as CPoliceCar).getPosition();
          this.suspect.setCellPosition(carPos);
          if (this.world.getLocalPlayer() === owner) {
            const msg = G.stringTable.getString(0x1c, 1);
            const pos = this.suspect.getPosition();
            postGameMessage(0, pos, msg);
          }
        }
      }
      super.finishCommand();
      this.world.unregisterObject(this.policeCar as CPoliceCar);
      return this.world.addToCategoryList(this.policeCar, 0xf);
    }

    // Original: sub_4466d0 at 0x4466d0
    getFactoryId() {
      return 0x21;
    }

    // Original: sub_4460c5 at 0x4460c5
    /** Constructor (CPoliceArrestCommand). */
    initPoliceArrestCommand(world: CWorld, obj: CCharacter, a3: number): any {
      this.initMovementCommand(world);
      setClass(this, CPoliceArrestCommand);
      let cell: any = obj.getPosition();
      cell = world.getCellObjectId(cell);
      cell = world.getObjectById(cell);
      this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(cell);
      this.arrestPhase = 0xa;
      this.suspect = obj;
      this.bypassFavours = a3 | 0;
      this.hasSuspectAboard = 0;
      return this;
    }
}
