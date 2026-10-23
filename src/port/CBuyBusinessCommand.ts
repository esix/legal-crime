// CBuyBusinessCommand — vtable 0x4838bc, base CCommand 0x483830, size 0x28, factory id 0x14
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = target object id.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x4838bc
export class CBuyBusinessCommand extends CCommand {
    // Original: sub_426f98 at 0x426f98
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x426ffb). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any) {
      const player = this.getIssuingPlayer();
      // int16 element, widened push; callee reads word
      const building = this.world.getObjectById(this.targetIds[0]);
      // no stack args
      const price = building.getBusinessPrice();
      if (player.canAfford(price)) {
        building.setOwner(player);
        const price2 = building.getBusinessPrice();
        player.spendMoney(price2);
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_4297b0 at 0x4297b0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x14;
    }

    // Original: sub_4297c0 at 0x4297c0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x4297ea).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CBuyBusinessCommand);
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_426f60 at 0x426f60
    // ctor: thiscall (this, world, target), ret 8 (0x426f95). ecx is taken per _abi.json.
    /** Constructor (CBuyBusinessCommand). */
    initBuyBusinessCommand(world: any, target: any): any {
      this.initCommand(world);                 // CCommand ctor(world)
      setClass(this, CBuyBusinessCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 0);              // AllocBuffers n14=0, n18=1, n1c=0
      const id = target.getObjectId();      // GetId16, returns ax
      this.targetIds[0] = (id << 16) >> 16;
      return this;
    }

    // Original: sub_4302c0 at 0x4302c0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x4302d9).
    /** Default constructor (CBuyBusinessCommand). */
    initBuyBusinessCommandDefault(): any {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      setClass(this, CBuyBusinessCommand);
      return this;
    }
}

