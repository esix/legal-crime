// CSetAllianceCommand — vtable 0x485af0, base CCommand 0x483830, size 0x28, factory id 0x25
// (ControlsCommands.md §0 row 37 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = object id (s2->vt[+8]()), +0x1c int32[1] = s3.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x485af0
export class CSetAllianceCommand extends CCommand {
    // Original: sub_430560 at 0x430560
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x25;
    }

    // Original: sub_430570 at 0x430570
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x43059a).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CSetAllianceCommand);
        this.destructCommand();                      // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_432ae0 at 0x432ae0
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x432b27 / 0x432b43). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any) {
      const player = this.getIssuingPlayer();
      // push dword [[ebx+0x18]] (argument-widening read of int16 element [0]: the 2-byte
      // buffer is read as a dword; world vt+4 = sub_43ab22 reads `word [ebp+8]`, decision X1);
      const target = this.world.getObjectById(this.targetIds[0]);
      // je | test edi; je | esi->vt[0x54](); je | edi->vt[0x54]()
      if (!player || !target || !player.isAlive() || !target.isAlive()) {
        return 1;
      }
      // (CPlayer sub_431142, ret 8)
      player.setRelation(target, this.params[0]);
      return 1;
    }

    // Original: sub_430410 at 0x430410
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430429).
    /** Default constructor (CSetAllianceCommand). */
    initSetAllianceCommandDefault(): any {
      this.initCommand(0);                     // CCommand ctor(world = 0)
      setClass(this, CSetAllianceCommand);
      return this;
    }

    // Original: sub_432aa0 at 0x432aa0
    // ctor: thiscall (this, world, object, value), ret 0xc (0x432add).
    /** Constructor (CSetAllianceCommand). */
    initSetAllianceCommand(world: any, object: any, relation: any): any {
      this.initCommand(world);                  // CCommand ctor(world)
      setClass(this, CSetAllianceCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);               // n14=0, n18=1, n1c=1
      const id = object.getObjectId();
      this.targetIds[0] = (id << 16) >> 16;
      this.params[0] = relation | 0;
      return this;
    }
}

