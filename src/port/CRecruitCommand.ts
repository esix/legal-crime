// Command that recruits a unit at a HQ: waits the unit type's recruit time, then pays and creates the unit.
// Factory id 0x16. Base CCommand. actorIds[0] is the recruit site's id, params[0] the unit type
// (an index into UNIT_TYPES).
// Original: vtable 0x4839d4, size 0x38.
// <imports>
import { idiv32, int16 } from "../runtime/mem.ts";
import { playGameSound } from "./app.ts";
import { CCadillac, CCharacter, CCommand, CPtr, FACTORY_EVENT, elapsedFraction, setClass } from "./classes.ts";
import { UNIT_TYPES } from "./gameData.ts";
import { FACTORY_ID, FAVOUR, UNIT_TYPE } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
// </imports>
import type { CBusinessBuilding, CHotelHQ, CPlayer, CWorld } from "./classes.ts";

// Favour action required to recruit each unit type 0..11 (table at 0x483790); FAVOUR.NONE = none.
const RECRUIT_FAVOURS = [
    FAVOUR.NONE,                    // THUG
    FAVOUR.RECRUIT_PISTOL_MAN,      // PISTOL_MAN
    FAVOUR.RECRUIT_THOMPSON_MAN,    // THOMPSON_MAN
    FAVOUR.RECRUIT_TERRORIST,       // TERRORIST
    FAVOUR.RECRUIT_SNIPER,          // SNIPER
    FAVOUR.RECRUIT_CADILLAC,        // CADILLAC
    FAVOUR.NONE,                    // 6
    FAVOUR.NONE,                    // COLLECTOR
    FAVOUR.RECRUIT_SHOTGUN_MAN,     // SHOTGUN_MAN
    FAVOUR.RECRUIT_HITMAN,          // HITMAN
    FAVOUR.NONE,                    // 10
    FAVOUR.RECRUIT_THIEF            // THIEF
];

/** Timer event codes of CRecruitCommand. */
const RECRUIT_EVENT = {
    /** The recruit time is over: pay and create the unit. */
    READY: 0x3e8,
} as const;

// vtable 0x4839d4
export class CRecruitCommand extends CCommand {
    declare recruitSite: CHotelHQ | CBusinessBuilding | 0;   // the HQ or a training centre, resolved from actorIds[0] at the start
    declare recruitUnitType: number;        // index into UNIT_TYPES
    declare startTime: CPtr;
    declare endTime: CPtr;
    // Original: sub_427505 at 0x427505
    // Execute. The event code is read as a word. The recruit time and the price are the unit type's recruitTime and
    // cost (UNIT_TYPES).
    onTimerEvent(eventCode: number) {
      // getObjectById reads only the low word of the id
      if (!this.world.getObjectById(this.actorId(0))) {
        return 1;
      }
      if (!this.getIssuingPlayer()) {
        return 1;
      }
      const code = eventCode & 0xffff;
      if (code === FACTORY_EVENT.EXECUTE) {
        this.recruitSite = this.world.getObjectById(this.actorId(0)) as CHotelHQ | CBusinessBuilding | 0;
        const player = this.getIssuingPlayer() as CPlayer;   // tested above
        if (!player.isAlive()) {
          return 1;
        }
        if (!this.recruitSite) {
          return 1;
        }
        if (this.recruitSite.getCurrentCommand()) {
          return 1;
        }
        this.recruitUnitType = this.param(0) | 0;
        this.startTime.setValue(this.world.getGameTimeValue());
        const now = this.world.getGameTimeValue();
        const duration = UNIT_TYPES[this.recruitUnitType].recruitTime;
        // (The original asks for the issuing player again.)
        const bases = int16((this.getIssuingPlayer() as CPlayer).countRecruitSlots());
        // signed 32-bit division, truncates toward zero
        const scaledDuration = idiv32(duration, bases, 0x42776b);
        const endValue = (now + scaledDuration) | 0;
        this.endTime.setValue(endValue >>> 0);
        this.recruitSite.setCurrentCommand(this);
        const end = this.endTime.getValue();
        this.world.scheduleEvent(this, RECRUIT_EVENT.READY, (end >>> 0));
        return 1;
      }
      if (code !== RECRUIT_EVENT.READY) {
        return 1;
      }
      const player = this.getIssuingPlayer() as CPlayer;
      if (player.canAfford(UNIT_TYPES[this.recruitUnitType].cost)) {
        // Favour required per unit type, copied to the stack from RECRUIT_FAVOURS; FAVOUR.NONE = none
        const favourTable = new Int32Array(12);
        for (let i = 0; i < 12; i++) {
          favourTable[i] = RECRUIT_FAVOURS[i];
        }
        // Original bug: no bounds check; a type >= 12 reads past the stack copy (here the typed array yields
        // undefined).
        const favourId = favourTable[this.recruitUnitType];
        let ok = true;
        if (favourId !== FAVOUR.NONE) {
          if (!player.spendFavoursFor(favourId)) {
            ok = false;
          }
        }
        if (ok) {
          player.spendMoney(UNIT_TYPES[this.recruitUnitType].cost);
          let unit;
          if (this.recruitUnitType !== UNIT_TYPE.CADILLAC) {
            let newUnit = new CCharacter();
            const owner = this.getIssuingPlayer() as CPlayer;
            // type, read before the cell search
            const type = this.recruitUnitType;
            const cell = this.world.findFreeRoadCellNearObject(this.recruitSite as CHotelHQ | CBusinessBuilding);
            newUnit = newUnit.initCharacter(this.world, cell, type, owner);
            unit = newUnit;
          } else {
            let newUnit = new CCadillac();
            const owner = this.getIssuingPlayer() as CPlayer;
            const cell = this.world.findFreeUnrestrictedRoadCellNearObject(this.recruitSite as CHotelHQ | CBusinessBuilding);
            newUnit = newUnit.initCadillac(this.world, cell, owner);
            unit = newUnit;
          }
          this.world.registerObject(unit);
          if (this.world.getLocalPlayer() === player) {
            const type = this.recruitUnitType;
            // Recruit sound per unit type; the thug's for types above HITMAN.
            if ((type >>> 0) > UNIT_TYPE.HITMAN) {
              playGameSound(SOUND.THUG_ARRIVE, 0);
            } else {
              switch (type) {
                case UNIT_TYPE.THUG:
                case 6:                   // a type without a name
                case UNIT_TYPE.COLLECTOR:
                  playGameSound(SOUND.THUG_ARRIVE, 0);
                  break;
                case UNIT_TYPE.PISTOL_MAN:
                  playGameSound(SOUND.PISTOL_ARRIVE, 0);
                  break;
                case UNIT_TYPE.THOMPSON_MAN:
                  playGameSound(SOUND.THOMPSON_ARRIVE, 0);
                  break;
                case UNIT_TYPE.TERRORIST:
                  playGameSound(SOUND.BOMBMAN_ARRIVE, 0);
                  break;
                case UNIT_TYPE.SNIPER:
                  playGameSound(SOUND.SNIPER_ARRIVE, 0);
                  break;
                case UNIT_TYPE.CADILLAC:
                  playGameSound(SOUND.NEW_CAR, 0);
                  break;
                case UNIT_TYPE.SHOTGUN_MAN:
                  playGameSound(SOUND.SHOTGUN_ARRIVE, 0);
                  break;
                case UNIT_TYPE.HITMAN:
                  playGameSound(SOUND.HITMAN_ARRIVE, 0);
                  break;
                default:                  // not an int32 (never stored: recruitUnitType is param(0) | 0)
                  throw new Error('CRecruitCommand: bad unit type ' + type);
              }
            }
          }
        }
      }
      this.finishCommand();
      (this.recruitSite as CHotelHQ | CBusinessBuilding).setCurrentCommand(0);
      return 1;
    }

    // Original: sub_427850 at 0x427850
    getProgress(): number {
      return elapsedFraction(this.world, this.startTime, this.endTime);
    }

    // Original: sub_429830 at 0x429830
    getFactoryId() {
      return FACTORY_ID.RECRUIT;
    }

    // Original: sub_4274b5 at 0x4274b5
    /** Constructor (CRecruitCommand). */
    initRecruitCommand(world: CWorld, site: CHotelHQ | CBusinessBuilding, unitType: number): this {
      this.initCommand(world);
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CRecruitCommand);
      this.allocArgLists(1, 0, 1);              // 1 actor id, 0 target ids, 1 param
      const id = site.getObjectId();      // 16-bit id
      this.setActorId(0, id);
      this.setParam(0, unitType);
      return this;
    }

    // Original: sub_430310 at 0x430310
    // Used by the object factory.
    /** Default constructor (CRecruitCommand). */
    initRecruitCommandDefault(): this {
      this.initCommand(0);
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CRecruitCommand);
      return this;
    }
}

