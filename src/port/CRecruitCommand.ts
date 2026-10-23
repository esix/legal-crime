// Command that recruits a unit at a HQ: waits the unit type's recruit time, then pays and creates the unit.
// Factory id 0x16. Base CCommand. actorIds[0] is the recruit site's id, params[0] the unit type
// (an index into UNIT_TYPES).
// Original: vtable 0x4839d4, size 0x38.
// <imports>
import { idiv32, int16 } from "../runtime/mem.js";
import { div, fromInt32, toFloat32 } from "../runtime/x87.js";
import { playGameSound } from "./app.js";
import { CCadillac, CCharacter, CCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { RECRUIT_VOICE_JUMP_TABLE, UNIT_TYPES } from "./gameData.js";
// </imports>
import type { CHotelHQ, CWorld } from "./classes.ts";

// Favour action required to recruit each unit type 0..11 (table at 0x483790); 0x36 = none.
const RECRUIT_FAVOURS = [0x36, 0, 6, 4, 1, 5, 0x36, 0x36, 2, 3, 0x36, 0x13];

// vtable 0x4839d4
export class CRecruitCommand extends CCommand {
    // Original: sub_427505 at 0x427505
    // Execute. The event code is read as a word.
    // Unit table at 0x480e38 (stride 0x34): +0 int32 cost, +8 int16 duration.
    onTimerEvent(eventCode: number) {
      // getObjectById reads only the low word of the id
      if (!this.world.getObjectById(this.actorIds[0])) {
        return 1;
      }
      if (!this.getIssuingPlayer()) {
        return 1;
      }
      const code = eventCode & 0xffff;
      if (code === 1) {
        this.recruitSite = this.world.getObjectById(this.actorIds[0]);
        const player = this.getIssuingPlayer();
        if (!player.isAlive()) {
          return 1;
        }
        if (!this.recruitSite) {
          return 1;
        }
        if (this.recruitSite.getCurrentCommand()) {
          return 1;
        }
        this.recruitUnitType = this.params[0] | 0;
        const nowPtr = new CPtr();  // stack CPtr temporaries
        const copyPtr = new CPtr();
        this.startTime.setValueAndCopyTo(copyPtr, this.world.copyGameTimeTo(nowPtr).value);
        const nowPtr2 = new CPtr();
        const now = this.world.copyGameTimeTo(nowPtr2).getValue();
        const duration = UNIT_TYPES[this.recruitUnitType].recruitTime;
        const player2 = this.getIssuingPlayer();
        const baseCount = player2.countBases();
        const bases = int16(baseCount);
        // signed 32-bit division, truncates toward zero
        const scaledDuration = idiv32(duration, bases, 0x42776b);
        const endValue = (now + scaledDuration) | 0;
        const endPtr = new CPtr();
        const copyPtr2 = new CPtr();
        this.endTime.setValueAndCopyTo(copyPtr2, endPtr.setValue(endValue).value);
        this.recruitSite.setCurrentCommand(this);
        const end = this.endTime.getValue();
        const wakePtr = new CPtr();
        this.world.scheduleEvent(this, 0x3e8, wakePtr.setValue(end).value);
        return 1;
      }
      if (code !== 0x3e8) {
        return 1;
      }
      let ebx = this.getIssuingPlayer();
      if (ebx.canAfford(UNIT_TYPES[this.recruitUnitType].cost)) {
        // Favour required per unit type, copied to the stack from RECRUIT_FAVOURS; 0x36 = none
        const favourTable = new Int32Array(12);
        for (let i = 0; i < 12; i++) {
          favourTable[i] = RECRUIT_FAVOURS[i];
        }
        // UNVERIFIED: no bounds check in the original; a type >= 12 reads past the stack copy.
        const favourId = favourTable[this.recruitUnitType];
        let ok = true;
        if (favourId !== 0x36) {
          if (!ebx.spendFavoursFor(favourId)) {
            ok = false;
          }
        }
        if (ok) {
          ebx.spendMoney(UNIT_TYPES[this.recruitUnitType].cost);
          let unit;
          if (this.recruitUnitType !== 5) {
            let newUnit = new CCharacter();
            const owner = this.getIssuingPlayer();
            // type, read before the cell search
            const type_1 = this.recruitUnitType;
            const cell = this.world.findFreeRoadCellNearObject(this.recruitSite);
            newUnit = newUnit.initCharacter(this.world, cell, type_1, owner);
            unit = newUnit;
          } else {
            let newUnit = new CCadillac();
            const owner2 = this.getIssuingPlayer();
            const cell2 = this.world.findFreeUnrestrictedRoadCellNearObject(this.recruitSite);
            newUnit = newUnit.initCadillac(this.world, cell2, owner2);
            unit = newUnit;
          }
          this.world.registerObject(unit);
          if (this.world.getLocalPlayer() === ebx) {
            ebx = this.recruitUnitType;
            // Recruit sound per unit type, through the original's jump table
            const target = (ebx >>> 0) > 9 ? 0x42767d : RECRUIT_VOICE_JUMP_TABLE[ebx];
            switch (target) {
              case 0x42767d:
                playGameSound(0xc1, 0);
                break;
              case 0x4277c9:
                playGameSound(0x38, 0);
                break;
              case 0x4277da:
                playGameSound(0x7c, 0);
                break;
              case 0x4277eb:
                playGameSound(0x91, 0);
                break;
              case 0x4277ff:
                playGameSound(0x70, 0);
                break;
              case 0x427810:
                playGameSound(0x9d, 0);
                break;
              case 0x427824:
                playGameSound(0xb5, 0);
                break;
              case 0x427838:
                playGameSound(0x5c, 0);
                break;
              default:
                throw new Error('sub_427505: unexpected jump-table target 0x' + target.toString(16));
            }
          }
        }
      }
      this.finishCommand();
      this.recruitSite.setCurrentCommand(0);
      return 1;
    }

    // Original: sub_427850 at 0x427850
    // Progress: *out = (float)((now - start) / (end - start)), x87 division of two int32 values; returns out.
    getProgress(outProgress: any) {
      const nowPtr = new CPtr();
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      const start = this.startTime.getValue();
      const elapsed = (now - start) | 0;
      const elapsedFp = fromInt32(elapsed);     // kept at 80-bit precision
      const end = this.endTime.getValue();
      const start2 = this.startTime.getValue();
      const total = (end - start2) | 0;
      const st0 = fromInt32(total);
      // elapsed / total
      const q = div(elapsedFp, st0);
      outProgress.set(toFloat32(q));
      return outProgress;
    }

    // Original: sub_429830 at 0x429830
    // Factory type id.
    getFactoryId() {
      return 0x16;
    }

    // Original: sub_429840 at 0x429840
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CRecruitCommand);
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4274b5 at 0x4274b5
    /** Constructor (CRecruitCommand). */
    initRecruitCommand(world: CWorld, obj: CHotelHQ, type: any): any {
      this.initCommand(world);                 // CCommand ctor(world)
      this.startTime.clearValue();            // CPtr init
      this.endTime.clearValue();            // CPtr init
      setClass(this, CRecruitCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 0, 1);              // 1 actor id, 0 target ids, 1 param
      const id = obj.getObjectId();      // 16-bit id
      this.actorIds[0] = (id << 16) >> 16;
      this.params[0] = type | 0;
      return this;
    }

    // Original: sub_430310 at 0x430310
    // Used by the object factory.
    /** Default constructor (CRecruitCommand). */
    initRecruitCommandDefault(): any {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CRecruitCommand);
      return this;
    }
}

