// Command that recruits a unit at a HQ: waits the unit type's recruit time, then pays and creates the unit.
// Factory id 0x16. Base CCommand. actorIds[0] is the recruit site's id, params[0] the unit type
// (an index into UNIT_TYPES).
// Original: vtable 0x4839d4, size 0x38.
// <imports>
import { idiv32, int16 } from "../runtime/mem.ts";
import { div, fromInt32, toFloat32 } from "../runtime/x87.ts";
import { playGameSound } from "./app.ts";
import { CCadillac, CCharacter, CCommand, CPtr, FACTORY_EVENT, setClass } from "./classes.ts";
import { RECRUIT_VOICE_JUMP_TABLE, UNIT_TYPES } from "./gameData.ts";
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

// Timer event: the recruit time is over; pay and create the unit.
const RECRUIT_READY_EVENT = 0x3e8;

// vtable 0x4839d4
export class CRecruitCommand extends CCommand {
    declare recruitSite: CHotelHQ | CBusinessBuilding | 0;   // the HQ or a training centre, resolved from actorIds[0] at the start
    declare recruitUnitType: number;        // index into UNIT_TYPES
    declare startTime: CPtr;
    declare endTime: CPtr;
    // Original: sub_427505 at 0x427505
    // Execute. The event code is read as a word.
    // Unit table at 0x480e38 (stride 0x34): +0 int32 cost, +8 int16 duration.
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
        const player2 = this.getIssuingPlayer() as CPlayer;
        const baseCount = player2.countRecruitSlots();
        const bases = int16(baseCount);
        // signed 32-bit division, truncates toward zero
        const scaledDuration = idiv32(duration, bases, 0x42776b);
        const endValue = (now + scaledDuration) | 0;
        this.endTime.setValue(endValue >>> 0);
        this.recruitSite.setCurrentCommand(this);
        const end = this.endTime.getValue();
        this.world.scheduleEvent(this, RECRUIT_READY_EVENT, (end >>> 0));
        return 1;
      }
      if (code !== RECRUIT_READY_EVENT) {
        return 1;
      }
      const player = this.getIssuingPlayer() as CPlayer;
      if (player.canAfford(UNIT_TYPES[this.recruitUnitType].cost)) {
        // Favour required per unit type, copied to the stack from RECRUIT_FAVOURS; FAVOUR.NONE = none
        const favourTable = new Int32Array(12);
        for (let i = 0; i < 12; i++) {
          favourTable[i] = RECRUIT_FAVOURS[i];
        }
        // UNVERIFIED: no bounds check in the original; a type >= 12 reads past the stack copy.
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
            const owner2 = this.getIssuingPlayer() as CPlayer;
            const cell2 = this.world.findFreeUnrestrictedRoadCellNearObject(this.recruitSite as CHotelHQ | CBusinessBuilding);
            newUnit = newUnit.initCadillac(this.world, cell2, owner2);
            unit = newUnit;
          }
          this.world.registerObject(unit);
          if (this.world.getLocalPlayer() === player) {
            const type = this.recruitUnitType;
            // Recruit sound per unit type, through the original's jump table
            const target = (type >>> 0) > 9 ? 0x42767d : RECRUIT_VOICE_JUMP_TABLE[type];
            switch (target) {
              case 0x42767d:
                playGameSound(SOUND.THUG_ARRIVE, 0);
                break;
              case 0x4277c9:
                playGameSound(SOUND.NEW_CAR, 0);
                break;
              case 0x4277da:
                playGameSound(SOUND.PISTOL_ARRIVE, 0);
                break;
              case 0x4277eb:
                playGameSound(SOUND.SHOTGUN_ARRIVE, 0);
                break;
              case 0x4277ff:
                playGameSound(SOUND.HITMAN_ARRIVE, 0);
                break;
              case 0x427810:
                playGameSound(SOUND.SNIPER_ARRIVE, 0);
                break;
              case 0x427824:
                playGameSound(SOUND.THOMPSON_ARRIVE, 0);
                break;
              case 0x427838:
                playGameSound(SOUND.BOMBMAN_ARRIVE, 0);
                break;
              default:
                throw new Error('sub_427505: unexpected jump-table target 0x' + target.toString(16));
            }
          }
        }
      }
      this.finishCommand();
      (this.recruitSite as CHotelHQ | CBusinessBuilding).setCurrentCommand(0);
      return 1;
    }

    // Original: sub_427850 at 0x427850
    // Progress: (float)((now - start) / (end - start)), an x87 division of two int32 values.
    getProgress(): number {
      const now = this.world.getGameTimeValue();
      const start = this.startTime.getValue();
      const elapsed = (now - start) | 0;
      const elapsedFp = fromInt32(elapsed);     // kept at 80-bit precision
      const end = this.endTime.getValue();
      const start2 = this.startTime.getValue();
      const total = (end - start2) | 0;
      const totalFp = fromInt32(total);
      const q = div(elapsedFp, totalFp);
      return toFloat32(q);
    }

    // Original: sub_429830 at 0x429830
    // Factory type id.
    getFactoryId() {
      return FACTORY_ID.RECRUIT;
    }

    // Original: sub_4274b5 at 0x4274b5
    /** Constructor (CRecruitCommand). */
    initRecruitCommand(world: CWorld, site: CHotelHQ | CBusinessBuilding, unitType: number): this {
      this.initCommand(world);                 // CCommand ctor(world)
      this.startTime.clearValue();            // CPtr init
      this.endTime.clearValue();            // CPtr init
      setClass(this, CRecruitCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 0, 1);              // 1 actor id, 0 target ids, 1 param
      const id = site.getObjectId();      // 16-bit id
      this.setActorId(0, id);
      this.setParam(0, unitType);
      return this;
    }

    // Original: sub_430310 at 0x430310
    // Used by the object factory.
    /** Default constructor (CRecruitCommand). */
    initRecruitCommandDefault(): this {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CRecruitCommand);
      return this;
    }
}

