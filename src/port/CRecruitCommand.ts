// CRecruitCommand — vtable 0x4839d4, base CCommand 0x483830, size 0x38, factory id 0x16
// (ControlsCommands.md §3.14 / §3.1.1). Own fields: +0x28 ptr (target object), +0x2c int32 (unit type),
// +0x30 / +0x34 embedded CPtr (start / end timestamps). Heap buffers: +0x14 int16[1] = target id,
// +0x1c int32[1] = unit type (row of the 0x34-byte unit table at 0x480e38).
// <imports>
import { ro_i16, ro_i32, ro_u32 } from "../runtime/image.js";
import { idiv32, int16 } from "../runtime/mem.js";
import { div, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CCadillac, CCharacter, CCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { playGameSound } from "./free_407e51.js";
// </imports>
import type { CHotelHQ, CWorld } from "./classes.ts";

// vtable 0x4839d4
export class CRecruitCommand extends CCommand {
    // Original: sub_427505 at 0x427505
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4276b2). event is read as a word.
    // Unit table at 0x480e38 (stride 0x34, read-only, _globals.md B.1): +0 (0x480e38) int32 cost,
    // +8 (0x480e40) int16 duration.
    onTimerEvent(eventCode: number) {
      // int16 element, widened push; world vt+4 reads a word
      if (!this.world.getObjectById(this.actorIds[0])) {
        return 1;
      }
      if (!this.getIssuingPlayer()) {
        return 1;
      }
      const code = eventCode & 0xffff;
      if (code === 1) {
        // re-read through it below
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
        const nowPtr = new CPtr();  // [ebp-0x64] stack CPtr (decision X2 / X3)
        const copyPtr = new CPtr();  // [ebp-0x60] stack CPtr
        this.startTime.setValueAndCopyTo(copyPtr, this.world.copyGameTimeTo(nowPtr).value);
        const nowPtr2 = new CPtr();  // [ebp-0x5c] stack CPtr
        const now = this.world.copyGameTimeTo(nowPtr2).getValue();
        const duration = ro_i16(0x480e40 + Math.imul(this.recruitUnitType, 0x34));
        const player2 = this.getIssuingPlayer();
        // no stack slot: both pushes are popped back below
        const baseCount = player2.countBases();
        const bases = int16(baseCount);
        // signed 32-bit division, truncates toward zero
        const scaledDuration = idiv32(duration, bases, 0x42776b);
        const endValue = (now + scaledDuration) | 0;
        const endPtr = new CPtr();  // [ebp-0x58] stack CPtr
        const copyPtr2 = new CPtr();  // [ebp-0x54] stack CPtr
        this.endTime.setValueAndCopyTo(copyPtr2, endPtr.setValue(endValue).value);
        this.recruitSite.setCurrentCommand(this);
        const end = this.endTime.getValue();
        const wakePtr = new CPtr();  // [ebp-0x50] stack CPtr
        this.world.scheduleEvent(this, 0x3e8, wakePtr.setValue(end).value);
        return 1;
      }
      if (code !== 0x3e8) {
        return 1;
      }
      let ebx = this.getIssuingPlayer();
      // [ebp-0x18] = &this->recruitUnitType (+0x2c) (0x427560..0x427575); the type is re-read through it below.
      if (ebx.canAfford(ro_i32(0x480e38 + Math.imul(this.recruitUnitType, 0x34)))) {
        // rep movsd (12-dword table copied to
        // the stack; 0x483790 is read-only: [0x36, 0, 6, 4, 1, 5, 0x36, 0x36, 2, 3, 0x36, 0x13])
        const favourTable = new Int32Array(12);
        for (let i = 0; i < 12; i++) {
          favourTable[i] = ro_i32(0x483790 + i * 4);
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
          ebx.spendMoney(ro_i32(0x480e38 + Math.imul(this.recruitUnitType, 0x34)));
          let unit;
          if (this.recruitUnitType !== 5) {
            let newUnit = new CCharacter();
            const owner = this.getIssuingPlayer();
            // type, read before sub_43b955
            const type_1 = this.recruitUnitType;
            // call sub_43b955 (ret 4: pops only the +0x28 push;
            // _abi.md §8: the player and type pushes are stack args 3 and 2 of sub_42a150)
            const cell = this.world.findFreeRoadCellNearObject(this.recruitSite);
            newUnit = newUnit.initCharacter(this.world, cell, type_1, owner);
            unit = newUnit;
          } else {
            let newUnit = new CCadillac();
            const owner2 = this.getIssuingPlayer();
            // (ret 4: pops only the +0x28 push; _abi.md §8: the player push is stack arg 3 of sub_42edf0)
            const cell2 = this.world.findFreeUnrestrictedRoadCellNearObject(this.recruitSite);
            newUnit = newUnit.initCadillac(this.world, cell2, owner2);
            unit = newUnit;
          }
          this.world.registerObject(unit);
          if (this.world.getLocalPlayer() === ebx) {
            ebx = this.recruitUnitType;
            // Jump table 0x4837c0 (read-only, _globals.md B.2): 0x42767d 0x4277da 0x427824 0x427838 0x427810
            // 0x4277c9 0x42767d 0x42767d 0x4277eb 0x4277ff
            const target = (ebx >>> 0) > 9 ? 0x42767d : ro_u32(0x4837c0 + Math.imul(ebx, 4));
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
    // vtable slot +0x80 (progress); thiscall (this, out float*), ret 4 (0x4278b2).
    // *out = (float)((now - start) / (end - start)), x87 division of two int32 values; returns out.
    getProgress(outProgress: any) {
      const nowPtr = new CPtr();    // [ebp-0x14] stack CPtr
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      // ecx preserved = &+0x30
      const start = this.startTime.getValue();
      const elapsed = (now - start) | 0;
      const elapsedFp = fromInt32(elapsed);     // 0x427886: fstp tbyte [ebp-0x10]
      // = &ebx->startTime (+0x30), left by sub_403430
      const end = this.endTime.getValue();
      const start2 = this.startTime.getValue();
      const total = (end - start2) | 0;
      const st0 = fromInt32(total);
      // fld tbyte [ebp-0x10]; 0x4278a7: fdivp st(1), st → st1 / st0 = var_10 / st0
      const q = div(elapsedFp, st0);
      outProgress.set(toFloat32(q));
      return outProgress;
    }

    // Original: sub_429830 at 0x429830
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x16;
    }

    // Original: sub_429840 at 0x429840
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42986a).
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
    // ctor: thiscall (this, world, obj, type), ret 0xc (0x427502).
    /** Constructor (CRecruitCommand). */
    initRecruitCommand(world: CWorld, obj: CHotelHQ, type: any): any {
      this.initCommand(world);                 // CCommand ctor(world)
      this.startTime.clearValue();            // CPtr init
      this.endTime.clearValue();            // CPtr init
      setClass(this, CRecruitCommand);
      CCommand.prototype.allocArgLists.call(this, 1, 0, 1);              // AllocBuffers n14=1, n18=0, n1c=1
      const id = obj.getObjectId();      // GetId16, returns ax
      this.actorIds[0] = (id << 16) >> 16;
      this.params[0] = type | 0;
      return this;
    }

    // Original: sub_430310 at 0x430310
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430339).
    /** Default constructor (CRecruitCommand). */
    initRecruitCommandDefault(): any {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      this.startTime.clearValue();
      this.endTime.clearValue();
      setClass(this, CRecruitCommand);
      return this;
    }
}

