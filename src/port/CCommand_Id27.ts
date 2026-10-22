// CCommand_Id27 — vtable 0x483c0c, base CCommand 0x483830, size 0x28, factory id 0x1b
// (ControlsCommands.md §0 row 27 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = target object id, +0x1c int32[1] = (int16)s3 (mode; Execute acts when it is 1).
// <imports>
import { lo16s } from "../runtime/mem.js";
import { CCommand, CHotelHQ, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483c0c
export class CCommand_Id27 extends CCommand {
    // Original: sub_428901 at 0x428901
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x428996). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any): any {
      if (this.params[0] === 1) {
        const player = this.getIssuingPlayer();
        // push dword [[ebx+0x18]] (argument-widening read of int16 element [0]: the 2-byte
        // buffer is read as a dword; world vt+4 = sub_43ab22 reads `word [ebp+8]`, decision X1);
        // &this->world (+0x8), only dereferenced below
        const building = this.world.getObjectById(this.targetIds[0]);
        // CPlayer sub_430951, ret 4
        if (player.canAfford(0xf4240)) {
          player.spendMoney(0xf4240);     // CPlayer sub_430860, ret 4
          let hq: any = new CHotelHQ();
          const pos = building.getPosition();
          hq = hq.initHotelHQ(this.world, pos, player);
          this.world.registerObject(hq);
        }
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_4299d0 at 0x4299d0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x1b;
    }

    // Original: sub_4299e0 at 0x4299e0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429a0a).
    destroyCommand(flags: any): any {
      if (this) {
        setClass(this, CCommand_Id27);
        this.destructCommand();                      // CCommand dtor
        if (flags & 0x1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4288c0 at 0x4288c0
    // ctor: thiscall (this, world, target, int16 mode), ret 0xc (0x4288fe). _abi.json: (ecx, s0, s1, s2)
    // (ecx taken per Q10).
    /** Constructor (CCommand_Id27). */
    initCommandId27(world: any, target: any, mode: any): any {
      this.initCommand(world);                  // CCommand ctor(world)
      setClass(this, CCommand_Id27);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);               // n14=0, n18=1, n1c=1
      const id = target.getObjectId();
      this.targetIds[0] = (id << 16) >> 16;
      this.params[0] = lo16s(mode);
      return this;
    }

    // Original: sub_430380 at 0x430380
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430399).
    /** Default constructor (CCommand_Id27). */
    initCommandId27Default(): any {
      this.initCommand(0);                     // CCommand ctor(world = 0)
      setClass(this, CCommand_Id27);
      return this;
    }
}

