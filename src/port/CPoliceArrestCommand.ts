// Police arrest (extends CMovementCommand, not created by the command factory): a police car leaves the nearest
// police station, drives to the suspect, picks them up and brings them back, where favours may buy them free.
// arrestPhase: 0xa driving to the suspect, 0xb closing in, 0xc returning to the station.
// Original: vtable 0x48da88, size 0x78.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, ule } from "../runtime/mem.ts";
import { fromDouble, fromInt32, toFloat32, x87Ge, x87Le, x87Lt } from "../runtime/x87.ts";
import { playGameSound, postGameMessage, stopGameSound } from "./app.ts";
import { CMovementCommand, CPoliceCar, FACTORY_EVENT, MOVEMENT_EVENT, setClass } from "./classes.ts";
import { getBaseTimeInterval, readTickCount } from "./gameTime.ts";
import { FACTORY_ID, FAVOUR, LIST_OP, MESSAGE_KIND, WORLD_LIST } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CCharacter, CMapObject, CPoliceStation, CStaticObject, CUnitOrderCommand, CWorld } from "./classes.ts";
// </imports>

// The closing-in phase (arrestPhase 0xb) ends after this many game hours, even if the car has not reached the
// suspect.
const CLOSE_IN_HOURS = 0xc;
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
    /** Returns the police station (WORLD_LIST.POLICE_STATIONS) nearest the target, within 10000. */
    findNearestPoliceStation() {
      let nearest: CPoliceStation | 0 = 0;
      let bestDist = toFloat32(fromDouble(FAR_DISTANCE));
      let dist = 0;                          // float32
      const stations = this.world.getCategoryList(WORLD_LIST.POLICE_STATIONS);
      let station = stations.seek(LIST_OP.FIRST, 0);
      if (station === 0) {
        return nearest;
      }
      do {
        const distance = (this.destination as CMapObject).getDistanceTo(station);
        const distanceFp = fromDouble(distance);
        dist = toFloat32(distanceFp);
        if (x87Lt(distanceFp, fromDouble(bestDist))) {
          bestDist = toFloat32(fromDouble(dist));
          nearest = station;
        }
        station = stations.seek(LIST_OP.NEXT, 0);
      } while (station !== 0);
      return nearest;
    }

    // Original: sub_4461a4 at 0x4461a4
    onTimerEvent(eventCode: number) {
      // Only the low 16 bits of the event are used, also when passed on to the base class.
      const evt = int16(eventCode);
      if (evt === FACTORY_EVENT.EXECUTE) {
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
        return super.onTimerEvent(evt);
      }
      if (evt !== MOVEMENT_EVENT.STEP) {
        return 1;
      }
      if (this.arrestPhase === 0xb) {
        const distance = (this.policeCar as CPoliceCar).getDistanceTo(this.suspect);
        const distanceFp = fromDouble(distance);
        const one = fromInt32(1);
        let doStop = false;
        if (x87Ge(one, distanceFp)) {                // 1.0 >= distance
          doStop = true;
        } else {
          const now = this.world.getGameTimeValue();
          const deadline = (Math.imul(getBaseTimeInterval(), CLOSE_IN_HOURS) + this.phaseStartTime) | 0;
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
        const distanceFp = fromDouble(distance);
        // distance > 5.0, or unordered
        if (!x87Le(distanceFp, fromDouble(ARREST_DISTANCE))) {
          stopGameSound(SOUND.POLICE_S);
          this.arrestPhase = 0xc;
          this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(this.policeStation as CPoliceStation);
          const timeVal2 = this.world.getGameTimeValue();
          const wake2 = timeVal2 >>> 0;
          return this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, wake2);
        }
        this.arrestPhase = 0xb;
        this.destination = this.suspect;
        this.phaseStartTime = this.world.getGameTimeValue() | 0;
        const timeVal = this.world.getGameTimeValue();
        const wake = timeVal >>> 0;
        return this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, wake);
      }
      if (this.arrestPhase === 0xb) {
        stopGameSound(SOUND.POLICE_S);
        const distance2 = (this.policeCar as CPoliceCar).getDistanceTo(this.suspect);
        const distanceFp = fromDouble(distance2);
        const one = fromInt32(1);
        if (x87Ge(one, distanceFp)) {               // 1.0 >= distance
          const suspectOwner = this.suspect.getOwner();
          const localPlayer = this.world.getLocalPlayer();
          if (suspectOwner === localPlayer) {
            // The original tests tick % 2 (signed), which is non-zero exactly when the tick count is odd.
            if ((readTickCount() & 1) !== 0) {
              playGameSound(SOUND.POLICE_ARREST1, 0);
            } else {
              playGameSound(SOUND.POLICE_ARREST2, 0);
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
        return this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, wake3);
      }
      if (this.hasSuspectAboard !== 0) {
        let doArrest = 1;
        const owner = this.suspect.getOwner();
        if (owner && this.bypassFavours === 0) {
          if (owner.hasFavoursFor(FAVOUR.ARREST_RELEASE_HIGH)) {
            owner.spendFavoursFor(FAVOUR.ARREST_RELEASE_HIGH);
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x46)) {
              doArrest = 0;
            }
          } else if (owner.hasFavoursFor(FAVOUR.ARREST_RELEASE_MID)) {
            owner.spendFavoursFor(FAVOUR.ARREST_RELEASE_MID);
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x32)) {
              doArrest = 0;
            }
          } else if (owner.hasFavoursFor(FAVOUR.ARREST_RELEASE_LOW)) {
            owner.spendFavoursFor(FAVOUR.ARREST_RELEASE_LOW);
            if (!(((randomBelow(0x64) << 16) >> 16) > 0x1e)) {
              doArrest = 0;
            }
          }
        }
        if (doArrest !== 0) {
          this.suspect.arrest();
        } else {
          const carHost = (this.policeCar as CPoliceCar).getHostObject();
          this.suspect.setHostObject(carHost);
          const suspect = this.suspect;
          const carHost2 = (this.policeCar as CPoliceCar).getHostObject();
          carHost2.addOccupant(suspect);
          const carPos = (this.policeCar as CPoliceCar).getPosition();
          this.suspect.setCellPosition(carPos);
          if (this.world.getLocalPlayer() === owner) {
            const msg = G.stringTable.getString(TEXT_GROUP.POLICE_COMMANDS, 1);   // "Cops release the gangster."
            const pos = this.suspect.getPosition();
            postGameMessage(MESSAGE_KIND.INFO, pos, msg);
          }
        }
      }
      super.finishCommand();
      this.world.unregisterObject(this.policeCar as CPoliceCar);
      return this.world.addToCategoryList(this.policeCar as CPoliceCar, WORLD_LIST.DELETE_QUEUE);
    }

    // Original: sub_4466d0 at 0x4466d0
    getFactoryId() {
      return FACTORY_ID.POLICE_RAID;              // shared with CPoliceRaidCommand
    }

    // Original: sub_4460c5 at 0x4460c5
    /** Constructor (CPoliceArrestCommand). */
    initPoliceArrestCommand(world: CWorld, suspect: CCharacter, bypassFavours: number): this {
      this.initMovementCommand(world);
      setClass(this, CPoliceArrestCommand);
      const position = suspect.getPosition();
      const cellObjectId = world.getCellObjectId(position);
      const cellObject = world.getObjectById(cellObjectId) as CStaticObject;
      this.destination = this.world.findFreeUnrestrictedRoadCellNearObject(cellObject);
      this.arrestPhase = 0xa;
      this.suspect = suspect;
      this.bypassFavours = bypassFavours | 0;
      this.hasSuspectAboard = 0;
      return this;
    }
}
